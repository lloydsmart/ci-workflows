import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const helper = fileURLToPath(import.meta.url);
const [stopFile, mode, ...args] = process.argv.slice(2);
if (stopFile === undefined) throw new Error("Missing fixture stop file");

// Every family member reads the same per-invocation file and signals itself.
// Read one instruction per turn so an installed TERM handler can run before KILL.
let nextSignal = 0;
setInterval(() => {
  let action: string | undefined;
  try {
    action = readFileSync(stopFile, "utf8").split("\n")[nextSignal];
  } catch {
    process.exit(98);
  }
  if (action === "SIGTERM" || action === "SIGKILL") {
    nextSignal++;
    process.kill(process.pid, action);
  }
}, 10).unref();

function ready(name: string) {
  writeFileSync(`pid-${name}`, String(process.pid));
}

// A broken runner must not leave a fixture doing work indefinitely.
function watchdog() {
  return setTimeout(() => process.exit(98), 25_000);
}

switch (mode) {
  case "inspect": {
    const { HOME, TMPDIR, PATH, LC_ALL, TZ } = process.env;
    process.stdout.write(
      JSON.stringify({
        args,
        cwd: process.cwd(),
        HOME,
        TMPDIR,
        PATH,
        LC_ALL,
        TZ,
        xdg: [
          "CONFIG_HOME",
          "CACHE_HOME",
          "DATA_HOME",
          "STATE_HOME",
          "RUNTIME_DIR",
        ].map((suffix) => process.env[`XDG_${suffix}`]),
        configDirs: process.env.XDG_CONFIG_DIRS,
        dataDirs: process.env.XDG_DATA_DIRS,
        inherited: [
          "CI_WORKFLOWS_AMBIENT_PROBE",
          "NODE_OPTIONS",
          "LD_LIBRARY_PATH",
          "SSH_AUTH_SOCK",
          "NODE_V8_COVERAGE",
        ].filter((name) => Boolean(process.env[name])),
      }),
    );
    break;
  }
  case "echo": {
    for await (const chunk of process.stdin) process.stdout.write(chunk);
    process.stderr.write("fixture stderr");
    process.exitCode = Number(args[0]);
    break;
  }
  case "output": {
    process.stdout.write(Buffer.alloc(Number(args[0]), 0x61));
    process.stderr.write(Buffer.alloc(Number(args[1]), 0x62));
    break;
  }
  case "signal": {
    process.kill(process.pid, "SIGTERM");
    break;
  }
  case "wait":
  case "ignore-term": {
    watchdog();
    if (mode === "ignore-term") {
      process.on("SIGTERM", () => writeFileSync("received-term", ""));
    }
    ready(args[0] ?? mode);
    break;
  }
  case "tree": {
    const depth = Number(args[0]);
    const timer = watchdog();
    if (depth === 0) {
      process.on("SIGTERM", () => clearTimeout(timer));
    } else {
      // Let each parent reap its child after every fixture requests its own TERM.
      process.on("SIGTERM", () => {});
      const child = spawn(
        process.execPath,
        [helper, stopFile, "tree", String(depth - 1)],
        {
          stdio: "inherit",
        },
      );
      child.once("exit", () => clearTimeout(timer));
    }
    ready(`tree-${depth}`);
    break;
  }
  case "leave-pipes": {
    const child = spawn(process.execPath, [helper, stopFile, "hold-pipes"], {
      stdio: ["ignore", "inherit", "inherit", "ipc"],
    });
    child.once("message", () => {
      child.disconnect();
      child.unref();
    });
    break;
  }
  case "hold-pipes": {
    watchdog();
    ready(mode);
    process.send?.("ready");
    break;
  }
  default:
    process.exitCode = 97;
}
