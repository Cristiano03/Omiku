// Recent searches: on this device only, newest first.
const KEY = "omiku.recentSearches";
const MAX = 5;

export function readRecent(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function addRecent(query: string): string[] {
  const q = query.trim();
  if (!q) return readRecent();
  const list = [q, ...readRecent().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, MAX);
  localStorage.setItem(KEY, JSON.stringify(list));
  return list;
}

export function clearRecent() {
  localStorage.removeItem(KEY);
}
