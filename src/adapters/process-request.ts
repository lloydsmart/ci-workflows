import { types } from "node:util";
import { processLimits, type ProcessRequest } from "../core/process.ts";

export interface PreparedProcess {
  readonly executable: string;
  readonly args: readonly string[];
  readonly cwd: string;
  readonly env: NodeJS.ProcessEnv;
  readonly stdin: Uint8Array;
  readonly timeoutMs: number;
  readonly stdoutBytes: number;
  readonly stderrBytes: number;
  readonly combinedBytes: number;
}

function invalid(): never {
  throw new Error("Invalid process request");
}

// Only platform code constructs these objects. Reject extension fields and
// accessors, including attempts to add an arbitrary environment or spawn option.
export function checkFields(
  object: object,
  required: readonly string[],
  optional: readonly string[] = [],
) {
  if (!object || typeof object !== "object") invalid();
  const proto = Object.getPrototypeOf(object);
  if (proto !== null && proto !== Object.prototype) invalid();
  for (const key of Reflect.ownKeys(object)) {
    const field = Object.getOwnPropertyDescriptor(object, key);
    if (
      typeof key !== "string" ||
      (!required.includes(key) && !optional.includes(key)) ||
      !field?.enumerable ||
      !Object.hasOwn(field, "value")
    )
      invalid();
  }
  if (!required.every((key) => Object.hasOwn(object, key))) invalid();
}

function bounded(value: number, max: number, minimum = 0): number {
  if (!Number.isSafeInteger(value) || value < minimum || value > max) invalid();
  return value;
}

export function prepareProcess(request: ProcessRequest): PreparedProcess {
  checkFields(
    request,
    [
      "executable",
      "args",
      "cwd",
      "environment",
      "timeoutMs",
      "stdoutBytes",
      "stderrBytes",
      "combinedBytes",
    ],
    ["stdin"],
  );
  checkFields(request.environment, ["home", "temporary"]);
  let remaining: number = processLimits.requestStringBytes;
  function string(value: string, absolute = false): string {
    if (
      typeof value !== "string" ||
      value.length >= remaining ||
      value.includes("\0") ||
      !value.isWellFormed() ||
      (absolute && !value.startsWith("/"))
    )
      invalid();
    remaining -= Buffer.byteLength(value) + 1;
    if (remaining < 0) invalid();
    return value;
  }
  const executable = string(request.executable, true);
  const cwd = string(request.cwd, true);
  const home = string(request.environment.home, true);
  const temporary = string(request.environment.temporary, true);
  const input = Object.hasOwn(request, "stdin") ? request.stdin : undefined;
  if (input !== undefined) {
    const typedArray = Object.getPrototypeOf(Uint8Array.prototype);
    if (
      !types.isUint8Array(input) ||
      Reflect.get(typedArray, "byteLength", input) > processLimits.stdinBytes ||
      types.isSharedArrayBuffer(Reflect.get(typedArray, "buffer", input))
    )
      invalid();
  }
  if (
    !Array.isArray(request.args) ||
    request.args.length > processLimits.arguments
  )
    invalid();
  const args = [];
  for (let i = 0; i < request.args.length; i++) {
    const field = Object.getOwnPropertyDescriptor(request.args, i);
    if (!field || !Object.hasOwn(field, "value")) invalid();
    args.push(string(field.value));
  }
  const under = (root: string, child: string) =>
    root.endsWith("/") ? root + child : `${root}/${child}`;
  const env: NodeJS.ProcessEnv = Object.assign(Object.create(null), {
    PATH: "/dev/null",
    LC_ALL: "C",
    TZ: "UTC",
    HOME: home,
    TMPDIR: temporary,
    XDG_CONFIG_HOME: under(home, ".config"),
    XDG_CACHE_HOME: under(home, ".cache"),
    XDG_DATA_HOME: under(home, ".local/share"),
    XDG_STATE_HOME: under(home, ".local/state"),
    XDG_RUNTIME_DIR: under(temporary, "runtime"),
    XDG_CONFIG_DIRS: "/dev/null",
    XDG_DATA_DIRS: "/dev/null",
    // Node 24 copies this ambient variable unless env has its own key.
    // An undefined value is omitted from the native environment.
    NODE_V8_COVERAGE: undefined,
  });
  return {
    executable,
    args,
    cwd,
    env,
    stdin: input ? new Uint8Array(input) : new Uint8Array(),
    timeoutMs: bounded(request.timeoutMs, processLimits.timeoutMs, 1),
    stdoutBytes: bounded(request.stdoutBytes, processLimits.stdoutBytes),
    stderrBytes: bounded(request.stderrBytes, processLimits.stderrBytes),
    combinedBytes: bounded(request.combinedBytes, processLimits.combinedBytes),
  };
}
