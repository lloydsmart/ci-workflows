// src/core/foundation.ts
function foundationInfo(operation) {
  if (operation === "about") {
    return "CI Workflows development foundation. No validation was run.";
  }
  return void 0;
}

// src/adapters/actions.ts
var message = foundationInfo(process.env.INPUT_OPERATION);
if (message === void 0) {
  console.error("The foundation action requires operation 'about'.");
  process.exitCode = 2;
} else {
  console.log(message);
}
