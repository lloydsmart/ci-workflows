// src/core/foundation.ts
function foundationInfo(operation) {
  if (operation === "about") {
    return "CI Workflows development foundation. No validation was run.";
  }
  return void 0;
}

// src/adapters/cli.ts
var args = process.argv.slice(2);
var message = args.length === 1 ? foundationInfo(args[0]) : void 0;
if (message === void 0) {
  console.error("Usage: node dist/cli.mjs about");
  process.exitCode = 2;
} else {
  console.log(message);
}
