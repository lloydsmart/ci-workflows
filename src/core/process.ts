// Internal contract between reviewed platform callers and a host adapter.
// Candidate policy, discovery and plans have no command-bearing field.
export interface ProcessRequest {
  readonly executable: string;
  readonly args: readonly string[];
  readonly cwd: string;
  readonly environment: {
    readonly home: string;
    readonly temporary: string;
  };
  readonly stdin?: Uint8Array;
  readonly timeoutMs: number;
  readonly stdoutBytes: number;
  readonly stderrBytes: number;
  readonly combinedBytes: number;
}

export const processLimits = Object.freeze({
  timeoutMs: 30_000,
  stdinBytes: 256 * 1024,
  stdoutBytes: 1024 * 1024,
  stderrBytes: 1024 * 1024,
  combinedBytes: 1536 * 1024,
  concurrent: 4,
  aggregateCaptureBytes: 4 * 1024 * 1024,
  arguments: 1024,
  requestStringBytes: 128 * 1024,
});

export interface ProcessCancellation {
  readonly aborted: boolean;
  addEventListener(type: "abort", listener: () => void): void;
  removeEventListener(type: "abort", listener: () => void): void;
}

// Borrowed complete byte views. A reviewed parser consumes them synchronously.
export interface ProcessOutput {
  readonly exitCode: number;
  readonly stdout: Uint8Array;
  readonly stderr: Uint8Array;
}

export interface ProcessOptions {
  readonly signal?: ProcessCancellation;
  readonly consumeOutput?: (output: ProcessOutput) => undefined;
}

export type ProcessCode =
  | "exited"
  | "signalled"
  | "preparation-failed"
  | "admission-refused"
  | "setup-failed"
  | "exec-failed"
  | "observation-incomplete"
  | "invalid-request"
  | "unsupported-host"
  | "termination-unavailable"
  | "capacity"
  | "spawn-error"
  | "cancelled"
  | "timeout"
  | "input-error"
  | "output-error"
  | "resource-limit"
  | "output-limit"
  | "descendants"
  | "cleanup-error"
  | "consumer-error";

export interface ProcessOutcome {
  readonly code: ProcessCode;
  readonly exitCode: number | null;
  readonly signal: string | null;
  readonly cleanup: "not-started" | "confirmed" | "unconfirmed";
  readonly stdoutBytes: number;
  readonly stderrBytes: number;
}
