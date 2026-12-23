export const DEFAULT_HEALTH_WORDS = [
  { min: 100, label: "Unhurt" },
  { min: 75, label: "Barely Hurt" },
  { min: 50, label: "Wounded" },
  { min: 25, label: "Badly Hurt" },
  { min: 0, label: "Near Death" }
];

export function parseHealthWords(raw) {
  if (Array.isArray(raw) && raw.length) return raw;
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch {
      // Fall through to defaults.
    }
  }
  return DEFAULT_HEALTH_WORDS;
}

export function healthWord(value, max, words = DEFAULT_HEALTH_WORDS) {
  const ceiling = Number(max);
  const current = Number(value) || 0;
  const pct = Number.isFinite(ceiling) && ceiling > 0 ? (current / ceiling) * 100 : 0;
  const ordered = [...words].sort((a, b) => Number(b.min) - Number(a.min));
  const match = ordered.find((entry) => pct >= Number(entry.min));
  return match?.label ?? ordered.at(-1)?.label ?? "";
}

export function statusForViewer({ value, max, owned, words }) {
  if (owned) return `${value}/${max}`;
  return healthWord(value, max, words);
}
