import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

const files = ["capture.mjs", "detector.mjs", "THIRD_PARTY_NOTICES.txt", "tuner.mjs", "tuner.wasm"];
const manifest = (await readFile(new URL("./web-tuner.SHA256SUMS.txt", import.meta.url), "ascii")).trim().split(/\r?\n/);
assert.equal(manifest.length, files.length, "manifest must list exactly five runtime files");
for (const [index, line] of manifest.entries()) {
  const match = /^([a-f0-9]{64})  ([A-Za-z0-9._-]+)$/.exec(line);
  assert.ok(match, `invalid SHA-256 line ${line}`);
  assert.equal(match[2], files[index], "manifest order and names must match the M7 contract");
  const bytes = await readFile(new URL(`../site/web-tuner/${match[2]}`, import.meta.url));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), match[1], `${match[2]} hash mismatch`);
}
console.log(`PASS: ${files.length} M7 web tuner files match the pinned SHA-256 manifest`);
