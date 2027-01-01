import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { stampManifest, versionFromTag } from "../scripts/stamp.mjs";

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const manifests = [
  new URL("../packages/command-dock/module.json", import.meta.url),
  new URL("../packages/command-dock-ember/module.json", import.meta.url)
];

test("versionFromTag strips a leading v and rejects empty values", () => {
  assert.equal(versionFromTag("v0.1.1"), "0.1.1");
  assert.equal(versionFromTag("0.1.1"), "0.1.1");
  assert.throws(() => versionFromTag(""));
  assert.throws(() => versionFromTag("v"));
});

test("stamp writes a non-empty semver into both manifests and zips", () => {
  const originals = manifests.map((url) => readFileSync(url, "utf8"));
  const dir = mkdtempSync(join(tmpdir(), "cmd-stamp-"));
  const manifestPath = join(dir, "module.json");
  writeFileSync(manifestPath, originals[0]);
  assert.equal(stampManifest(manifestPath, "v0.4.1"), "0.4.1");

  try {
    execFileSync(process.execPath, ["scripts/stamp.mjs", "v0.4.1"], {
      cwd: new URL("..", import.meta.url),
      stdio: "pipe"
    });
    execFileSync(process.execPath, ["scripts/package.mjs"], {
      cwd: new URL("..", import.meta.url),
      stdio: "pipe"
    });
    for (const id of ["command-dock", "command-dock-ember"]) {
      const standalone = JSON.parse(readFileSync(new URL(`../packages/${id}/module.json`, import.meta.url), "utf8"));
      assert.equal(standalone.version, "0.4.1");
      assert.match(standalone.version, SEMVER);
      assert.equal(standalone.manifest, `https://github.com/TravelingTheCosmere/ember-crucible-toolkit/releases/latest/download/${id}.json`);
      assert.equal(standalone.download, `https://github.com/TravelingTheCosmere/ember-crucible-toolkit/releases/download/v0.4.1/${id}.zip`);
      const published = JSON.parse(readFileSync(new URL(`../dist/${id}.json`, import.meta.url), "utf8"));
      assert.equal(published.manifest, standalone.manifest);
      assert.equal(published.download, standalone.download);
      const zipManifest = execFileSync(
        "python3",
        ["-c", "import zipfile,sys; print(zipfile.ZipFile(sys.argv[1]).read('module.json').decode())", new URL(`../dist/${id}.zip`, import.meta.url).pathname],
        { encoding: "utf8" }
      );
      assert.equal(JSON.parse(zipManifest).version, "0.4.1");
    }
  } finally {
    manifests.forEach((url, index) => writeFileSync(url, originals[index]));
  }
});
