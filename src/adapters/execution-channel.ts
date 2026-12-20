import type { ChildProcessByStdio } from "node:child_process";
import type { Readable, Writable } from "node:stream";

type Client = ChildProcessByStdio<Writable, Readable, null>;
export interface HostReply {
  terminal: string;
  selection: "none" | "attempted" | "write-error";
}
export type HostExchange = (
  prepare: string,
  decide: (held: string) => string,
  deadline: number,
  signal: AbortSignal,
  image?: Buffer,
) => Promise<HostReply>;

// The trusted experiment driver supplies a fresh, privately connected client.
// The workload never inherits either pipe. Require one terminal frame and EOF
// plus the client disposition. Neither command exit nor a frame alone suffices.
export function privateHostExchange(connect: () => Client): HostExchange {
  return (prepare, decide, deadline, signal, image) =>
    new Promise((resolve, reject) => {
      const client = connect();
      const limit =
        prepare.startsWith("shfmt ") || prepare.startsWith("gitleaks ")
          ? 2048
          : 1024;
      let pending = "";
      let terminal: string | undefined;
      let selection: HostReply["selection"] = "none";
      let withdrawn = false;
      let failed = false;
      let held = false;
      let ended = false;
      let total = 0;
      const fail = () => {
        if (failed) return;
        // Ordinary withdrawal still needs late evidence. Failure is terminal
        // even if tearing down the client synchronously emits more events.
        failed = true;
        withdrawn = true;
        client.unref();
        clearTimeout(timer);
        clearTimeout(cleanupTimer);
        signal.removeEventListener("abort", withdraw);
        client.stdin.destroy();
        client.stdout.destroy();
        reject(new Error("host-observation-incomplete"));
      };
      const withdraw = () => {
        if (withdrawn) return;
        withdrawn = true;
        if (client.stdin.writable) client.stdin.end();
      };
      const delay = Math.max(0, deadline - performance.now());
      const timer = setTimeout(withdraw, delay);
      const cleanupTimer = setTimeout(fail, delay + 5000);
      signal.addEventListener("abort", withdraw, { once: true });
      client.on("error", fail);
      client.stdin.on("error", fail);
      client.stdout.on("error", fail);
      client.stdout.on("end", () => {
        ended = true;
      });
      client.stdout.on("data", (bytes: Buffer) => {
        if (failed) return;
        total += bytes.length;
        if (
          total > limit ||
          bytes.some((b) => b !== 10 && (b < 32 || b > 126))
        ) {
          fail();
          return;
        }
        pending += bytes.toString("ascii");
        for (let i = pending.indexOf("\n"); i >= 0; i = pending.indexOf("\n")) {
          const line = pending.slice(0, i);
          pending = pending.slice(i + 1);
          if (terminal !== undefined) {
            fail();
            return;
          }
          if (!held && line.startsWith("held ")) {
            held = true;
            try {
              // Even after withdrawal the caller needs the held identities.
              const decision = decide(line);
              const frame = `${decision}\n`;
              if (withdrawn || signal.aborted || !client.stdin.writable)
                withdraw();
              else if (decision === "withdraw") client.stdin.write(frame);
              else if (performance.now() < deadline) {
                // A false return can mean buffered data. Never retry or
                // revert to an unassigned reservation after this point.
                selection = "attempted";
                client.stdin.write(frame);
              } else withdraw();
            } catch {
              if (selection === "attempted") selection = "write-error";
              withdraw();
            }
          } else {
            terminal = line;
            withdraw();
          }
        }
      });
      client.once("close", (code, sig) => {
        if (failed) return;
        clearTimeout(timer);
        clearTimeout(cleanupTimer);
        signal.removeEventListener("abort", withdraw);
        if (
          (code !== 0 && !terminal?.startsWith("incomplete ")) ||
          sig ||
          !ended ||
          pending ||
          terminal === undefined
        )
          fail();
        else resolve({ terminal, selection });
      });
      if (signal.aborted || performance.now() >= deadline) withdraw();
      else {
        try {
          client.stdin.write(`${prepare}\n`);
          if (image && !withdrawn) client.stdin.write(image);
        } catch {
          fail();
        }
      }
    });
}
