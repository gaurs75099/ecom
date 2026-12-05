const STORAGE_KEY = 'practice_api_cache_v1';
const MAX_ENTRIES = 40;

function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(map) {
  try {
    const entries = Object.entries(map);
    if (entries.length > MAX_ENTRIES) {
      entries.sort((a, b) => (b[1]?.savedAt ?? 0) - (a[1]?.savedAt ?? 0));
      map = Object.fromEntries(entries.slice(0, MAX_ENTRIES));
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function readCache(key) {
  const all = readAll();
  return all[key] ?? null;
}

export function writeCache(key, data) {
  const all = readAll();
  all[key] = { data, savedAt: Date.now() };
  writeAll(all);
}

export function clearProductCache() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
