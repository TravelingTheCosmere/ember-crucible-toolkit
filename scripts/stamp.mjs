import { readFileSync, writeFileSync } from "node:fs";

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:[-+][0-9A-Za-z.-]+)?$/;
const MANIFESTS = [
  new URL("../packages/command-dock/module.json", import.meta.url),
  new URL("../packages/command-dock-ember/module.json", import.meta.url)
];

export function versionFromTag(tag) {
  const raw = String(tag ?? "").trim();
  const version = raw.startsWith("v") ? raw.slice(1) : raw;
  if (!SEMVER.test(version)) {
    throw new Error(`Tag "${raw}" is not a valid semver version`);
  }
  return version;
}

export function stampManifest(manifestPath, tag) {
  const version = versionFromTag(tag);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const repo = "https://github.com/TravelingTheCosmere/ember-crucible-toolkit";
  const base = repo + "/releases/download";
  manifest.version = version;
  // Compatibility releases keep the published Foundry hosts, including the
  // Ember manifest URL already listed for existing worlds.
  manifest.url = repo;
  manifest.manifest = `${repo}/releases/latest/download/${manifest.id}.json`;
  manifest.download = `${base}/v${version}/${manifest.id}.zip`;
  manifest.readme = `${repo}/blob/main/README.md`;
  manifest.changelog = `${repo}/blob/main/CHANGELOG.md`;
  manifest.bugs = `${repo}/issues`;
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  return version;
}

if (process.argv[1]?.endsWith("stamp.mjs")) {
  const tag = process.argv[2] || process.env.VERSION || process.env.TAG_NAME;
  const only = process.argv[3];
  const paths = only ? [only] : MANIFESTS.map((url) => url.pathname);
  for (const manifestPath of paths) {
    const version = stampManifest(manifestPath, tag);
    console.log(`stamped ${manifestPath} -> ${version}`);
  }
}
