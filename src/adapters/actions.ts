import { foundationInfo } from "../core/foundation.ts";

const message = foundationInfo(process.env.INPUT_OPERATION);
if (message === undefined) {
  console.error("The foundation action requires operation 'about'.");
  process.exitCode = 2;
} else {
  console.log(message);
}
