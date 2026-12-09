import assert from "node:assert/strict";
import { test } from "node:test";
import { foundationInfo } from "../src/core/foundation.ts";

test("about describes the foundation without issuing a validation result", () => {
  assert.match(foundationInfo("about") ?? "", /No validation was run\./);
});

test("missing and unsupported operations have no result", () => {
  for (const operation of [undefined, "", "validate", "About"]) {
    assert.equal(foundationInfo(operation), undefined);
  }
});
