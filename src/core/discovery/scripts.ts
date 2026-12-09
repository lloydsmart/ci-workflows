import type { Basis, Detector, Dialect } from "./model.ts";

const dialects = new Set<Dialect>([
  "sh",
  "bash",
  "dash",
  "ksh",
  "mksh",
  "ash",
  "bats",
  "zsh",
]);
function dialect(value: string): Dialect | undefined {
  return dialects.has(value as Dialect) ? (value as Dialect) : undefined;
}

// Interpret only a simple interpreter token. Never expand env arguments,
// assignments, quotes or variables, or search the host's PATH.
function interpreter(line: string): string | undefined {
  if (/[^\t\x20-\x7e]/.test(line)) return undefined;
  const [path, ...args] = line
    .slice(2)
    .trim()
    .split(/[ \t]+/);
  if (!path || !/^\/(?:[A-Za-z0-9._+-]+\/)*[A-Za-z0-9._+-]+$/.test(path))
    return undefined;
  const name = path.slice(path.lastIndexOf("/") + 1);
  if (name !== "env") return name;
  if (args[0] === "-S") args.shift();
  else if (args.length !== 1) return undefined;
  if (!args.every((arg) => /^[A-Za-z0-9._+-]+$/.test(arg))) return undefined;
  return args[0];
}

export const scriptHeader: Detector = {
  id: "script-header",
  inspect({ name, executable, size, read, observe, issue }) {
    const suffix = /\.(sh|bash|dash|ksh|mksh|ash|bats|zsh)$/i
      .exec(name)?.[1]
      ?.toLowerCase();
    const pythonSuffix = /\.py[iw]?$/i.test(name);
    if (!suffix && !pythonSuffix && !executable && name.slice(1).includes("."))
      return;
    const declared = new Set<Dialect>();
    let shell = false;
    let python = pythonSuffix;
    let otherInterpreter = false;
    function addShell(value: Dialect | undefined, basis: Basis) {
      shell = true;
      observe({ kind: "language", value: "shell" }, basis);
      if (value) {
        declared.add(value);
        observe({ kind: "dialect", value }, basis);
      }
    }
    if (suffix)
      addShell(suffix === "sh" ? undefined : dialect(suffix), "suffix");
    const bytes = read(2048);
    if (bytes?.includes(0)) {
      issue("binary-header");
    } else if (bytes) {
      // Header tokens are ASCII. Non-ASCII bytes cannot form an interpreter
      // or directive. Only complete lines can supply positive evidence.
      const lines = String.fromCharCode(...bytes).split("\n");
      const truncated = bytes.length < size;
      if (truncated || lines.at(-1) === "") lines.pop();
      let inHeader = true;
      for (const [index, raw] of lines.slice(0, 8).entries()) {
        const line = raw.replace(/\r$/, "");
        if (index === 0 && line.startsWith("#!")) {
          const command = interpreter(line);
          if (command && /^python(?:[23](?:\.[0-9]+)?)?$/.test(command)) {
            python = true;
            observe({ kind: "language", value: "python" }, "shebang");
          } else if (command && dialect(command)) {
            addShell(dialect(command), "shebang");
          } else {
            otherInterpreter = true;
            issue("unsupported-interpreter");
          }
        } else if (/^[ \t]*#[ \t]*shellcheck[ \t]+/.test(line)) {
          const options = line
            .replace(/^[ \t]*#[ \t]*shellcheck[ \t]+/, "")
            .trim()
            .split(/[ \t]+/);
          if (
            !options.every((token) =>
              /^[A-Za-z-]+=[a-zA-Z0-9_,.-]+$/.test(token),
            )
          ) {
            issue("unsupported-directive");
            continue;
          }
          for (const token of options) {
            if (!token.startsWith("shell=")) continue;
            const value = dialect(token.slice(6));
            if (
              value &&
              ["sh", "bash", "dash", "ksh", "ash", "bats"].includes(value)
            )
              addShell(value, "directive");
            else issue("unsupported-directive");
          }
        } else if (!/^[ \t]*(?:#|$)/.test(line)) {
          inHeader = false;
          break;
        }
      }
      if (inHeader && (lines.length > 8 || truncated)) issue("header-limit");
    }
    if (shell && declared.size !== 1) issue("ambiguous-dialect");
    if (
      (shell && python) ||
      (otherInterpreter && (shell || python)) ||
      declared.size > 1
    )
      issue("conflicting-script-evidence");
  },
};
