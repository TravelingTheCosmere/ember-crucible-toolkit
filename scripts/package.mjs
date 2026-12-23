import { cpSync, mkdirSync, rmSync, existsSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const root = new URL("..", import.meta.url).pathname;
const dist = join(root, "dist");

const packages = [
  {
    id: "command-dock",
    dir: join(root, "packages", "command-dock"),
    manifestName: "command-dock.json",
    zipName: "command-dock.zip"
  },
  {
    id: "command-dock-ember",
    dir: join(root, "packages", "command-dock-ember"),
    manifestName: "command-dock-ember.json",
    zipName: "command-dock-ember.zip"
  }
];

function zipStage(stage, zipPath) {
  const packed = spawnSync("python3", ["-c", `
import os, zipfile
stage = ${JSON.stringify(stage)}
zip_path = ${JSON.stringify(zipPath)}
with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
    for folder, _, files in os.walk(stage):
        for name in files:
            full = os.path.join(folder, name)
            rel = os.path.relpath(full, stage)
            zf.write(full, rel)
`], { encoding: "utf8" });
  if (packed.status !== 0) {
    console.error(packed.stderr);
    process.exit(packed.status ?? 1);
  }
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

for (const entry of packages) {
  const stage = join(dist, entry.id);
  mkdirSync(stage, { recursive: true });
  for (const name of ["module.json", "LICENSE", "THIRD_PARTY_NOTICES.md", "README.md", "scripts", "styles", "templates", "lang"]) {
    const from = join(entry.dir, name);
    if (!existsSync(from)) {
      if (name === "README.md" || name === "THIRD_PARTY_NOTICES.md" || name === "templates") continue;
      throw new Error(`Missing package path: ${entry.id}/${name}`);
    }
    cpSync(from, join(stage, name), { recursive: true });
  }
  if (entry.id === "command-dock-ember") {
    mkdirSync(join(stage, "scripts", "crucible"), { recursive: true });
    copyFileSync(
      join(root, "packages", "command-dock", "scripts", "crucible", "catalog.mjs"),
      join(stage, "scripts", "crucible", "catalog.mjs")
    );
  }
  zipStage(stage, join(dist, entry.zipName));
  cpSync(join(entry.dir, "module.json"), join(dist, entry.manifestName));
  console.log(`packed ${entry.zipName}`);
}
