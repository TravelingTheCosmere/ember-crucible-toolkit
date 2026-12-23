export const DEFAULT_ACTOR_IMG = "icons/svg/mystery-man.svg";

const MISSING_ART = /(^|\/)(unnamed-hero-token\.png|mystery-man\.svg)(\?.*)?$/i;

export function mountTarget(doc = globalThis.document) {
  return doc?.getElementById?.("interface") ?? doc?.body ?? null;
}

export function clampFlyout({
  left,
  top,
  width,
  height,
  viewportWidth,
  viewportHeight,
  margin = 8
} = {}) {
  const maxLeft = Math.max(margin, viewportWidth - width - margin);
  const maxTop = Math.max(margin, viewportHeight - height - margin);
  return {
    left: Math.min(Math.max(margin, left), maxLeft),
    top: Math.min(Math.max(margin, top), maxTop)
  };
}

export function actorImageSources(actor) {
  const sources = [
    actor?.img,
    actor?.prototypeToken?.texture?.src,
    DEFAULT_ACTOR_IMG
  ].filter((src) => typeof src === "string" && src.trim() && !MISSING_ART.test(src));
  if (!sources.includes(DEFAULT_ACTOR_IMG)) sources.push(DEFAULT_ACTOR_IMG);
  return [...new Set(sources)];
}

export function safePool(pool) {
  const value = Number(pool?.value);
  const max = Number(pool?.max);
  const safeValue = Number.isFinite(value) ? value : 0;
  const safeMax = Number.isFinite(max) && max > 0 ? max : 0;
  const pct = safeMax ? Math.max(0, Math.min(100, Math.round((safeValue / safeMax) * 100))) : 0;
  return { value: safeValue, max: safeMax, pct };
}
