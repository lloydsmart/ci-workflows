import { foundationInfo } from "../core/foundation.ts";

const args = process.argv.slice(2);
const message = args.length === 1 ? foundationInfo(args[0]) : undefined;
if (message === undefined) {
  console.error("Usage: node dist/cli.mjs about");
  process.exitCode = 2;
} else {
  console.log(message);
}
