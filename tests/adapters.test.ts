import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { foundationInfo } from "../src/core/foundation.ts";

for (const adapter of ["cli", "actions"]) {
  test(`${adapter} bundle runs in isolation and rejects unsupported requests`, async (t) => {
    const cwd = await mkdtemp(join(tmpdir(), "ci-workflows-test-"));
    t.after(() => rm(cwd, { recursive: true, force: true }));
    const file = `${adapter}.mjs`;
    await copyFile(
      new URL(`../dist/${file}`, import.meta.url),
      join(cwd, file),
    );
    const requests = [[], ["about"], ["validate"], [""]];
    if (adapter === "cli") requests.push(["about", "validate"]);
    for (const request of requests) {
      const result = spawnSync(
        process.execPath,
        [file, ...(adapter === "cli" ? request : [])],
        {
          cwd,
          env:
            adapter === "actions" && request[0] !== undefined
              ? { INPUT_OPERATION: request[0] }
              : {},
          encoding: "utf8",
          timeout: 5000,
        },
      );
      assert.ifError(result.error);
      if (request.length === 1 && request[0] === "about") {
        assert.equal(result.status, 0);
        assert.equal(result.stdout.trim(), foundationInfo("about"));
        assert.equal(result.stderr, "");
      } else {
        assert.equal(result.status, 2);
        assert.equal(result.stdout, "");
        assert.match(result.stderr, /about/);
      }
    }
  });
}
