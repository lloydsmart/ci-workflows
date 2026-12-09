import assert from "node:assert/strict";
import { lstat, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { isBuiltin } from "node:module";
import { basename } from "node:path";
import { build } from "esbuild";

const args = process.argv.slice(2);
const check = args.length === 1 && args[0] === "--check";
assert(check || args.length === 0, "Usage: node scripts/bundle.ts [--check]");

const { outputFiles, metafile } = await build({
  entryPoints: ["src/adapters/cli.ts", "src/adapters/actions.ts"],
  outdir: "dist",
  outExtension: { ".js": ".mjs" },
  bundle: true,
  platform: "node",
  target: "node24",
  format: "esm",
  write: false,
  metafile: true,
});

// A new runtime dependency requires a distribution and licence review.
assert(
  Object.keys(metafile.inputs).every((path) => path.startsWith("src/")),
  "Bundle contains code outside src/",
);
assert(
  Object.values(metafile.outputs).every((output) =>
    output.imports.every((entry) => isBuiltin(entry.path)),
  ),
  "Foundation bundles must be self-contained",
);

if (!check) {
  await mkdir("dist", { recursive: true });
}
assert((await lstat("dist")).isDirectory(), "Expected a dist/ directory");

if (check) {
  const files = await readdir("dist", { withFileTypes: true });
  assert(
    files.every((file) => file.isFile()),
    "Unexpected non-file in dist/",
  );
  assert.deepEqual(
    files.map((file) => file.name).sort(),
    outputFiles.map((file) => basename(file.path)).sort(),
    "Unexpected dist/ contents",
  );
}

for (const file of outputFiles) {
  if (check) {
    assert(
      (await readFile(file.path)).equals(file.contents),
      `Stale dist/${basename(file.path)}. Run npm run build and review the diff.`,
    );
  } else {
    await writeFile(file.path, file.contents);
  }
}
