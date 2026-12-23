/**
 * Feature registry for the dock HUD, extras, and Ember Builder Importer.
 */
const features = new Map();

export function registerFeature(id, feature) {
  if (!id || typeof id !== "string") throw new Error("Feature id is required");
  features.set(id, { id, enabled: true, ...feature });
  return features.get(id);
}

export function getFeature(id) {
  return features.get(id) ?? null;
}

export function listFeatures() {
  return [...features.values()];
}

export function setFeatureEnabled(id, enabled) {
  const feature = features.get(id);
  if (!feature) return null;
  feature.enabled = Boolean(enabled);
  return feature;
}

export function clearFeatures() {
  features.clear();
}
