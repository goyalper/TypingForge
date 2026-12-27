const STORE_KEY = 'typingforge-article-use-v1';
const RECENT_WINDOW = 30;
const indexCache = new Map();
const articleCache = new Map();

function readStore() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; }
}
function writeStore(value) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(value)); } catch { /* Articles still work without browser storage. */ }
}

function loadJson(cache, path) {
  if (!cache.has(path)) {
    const promise = fetch((import.meta.env.BASE_URL || '/') + 'articles/' + path).then((response) => {
      if (!response.ok) throw new Error('Article files could not be loaded.');
      return response.json();
    });
    cache.set(path, promise);
    promise.catch(() => cache.delete(path));
  }
  return cache.get(path);
}
export function loadIndex(language) { return loadJson(indexCache, language + '.json'); }

export function chooseNextArticle(catalog, usedIds = [], recentIds = [], random = Math.random) {
  const used = new Set(usedIds);
  const recent = new Set(recentIds);
  let available = catalog.filter((item) => !used.has(item.id));
  if (!available.length) available = catalog.filter((item) => !recent.has(item.id));
  if (!available.length) available = catalog;
  return available[Math.min(available.length - 1, Math.floor(random() * available.length))];
}

function remember(language, id, catalog) {
  const store = readStore();
  const { used = [], recent = [] } = store[language] || {};
  const nextRecent = [...recent.filter((value) => value !== id), id].slice(-RECENT_WINDOW);
  const nextUsed = [...new Set([...used, id])];
  // Once every article has been typed, start a new cycle but hold back the last 30.
  store[language] = { used: nextUsed.length >= catalog.length ? nextRecent : nextUsed, recent: nextRecent };
  writeStore(store);
}

async function passage(catalog, language, item, level) {
  const article = await loadJson(articleCache, language + '/' + item.id + '.json');
  const { passages, ...details } = article;
  remember(language, item.id, catalog);
  return { ...details, ...passages[level], level, rank: catalog.indexOf(item) + 1, total: catalog.length };
}
export async function getNextPassage(language, level) {
  const catalog = await loadIndex(language);
  const { used, recent } = readStore()[language] || {};
  return passage(catalog, language, chooseNextArticle(catalog, used, recent), level);
}
// Resolves to null when the article is no longer in the library.
export async function getPassage(language, id, level) {
  const catalog = await loadIndex(language);
  const item = catalog.find((entry) => entry.id === id);
  return item ? passage(catalog, language, item, level) : null;
}
export function resetArticleHistory() {
  try { localStorage.removeItem(STORE_KEY); } catch { /* Best effort. */ }
}
