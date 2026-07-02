/** Compact unique id: timestamp + random suffix. Sufficient for a local, single-device DB. */
export function uid(): string {
  const time = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `${time}-${rand}`;
}
