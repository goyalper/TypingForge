// Builds public/articles: the 200 most-read India articles for each language,
// each with one practice passage per difficulty level. Run rarely; output is committed.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { TOPICS } from './india-topics.mjs';
import { LEVELS, passagesForArticle } from './passage-picker.mjs';

const LANGUAGES = [{ code: 'en', locale: 'en-IN' }, { code: 'hi', locale: 'hi-IN' }];
const PER_LANGUAGE = 200;
const OUT = 'public/articles';
const CACHE = '.corpus-cache';
const VIEW_DAYS = 60;

async function get(url, read) {
  const file = CACHE + '/' + createHash('sha1').update(url).digest('hex') + '.json';
  if (existsSync(file)) return JSON.parse(await readFile(file, 'utf8'));
  for (let attempt = 0; ; attempt += 1) {
    let response;
    let data;
    try {
      response = await fetch(url, { headers: { 'User-Agent': 'typing-corpus-builder/1.0' } });
      if (response.ok || response.status === 404) {
        data = response.ok ? await read(response) : null;
        await writeFile(file, JSON.stringify(data));
        return data;
      }
    } catch (error) { if (attempt > 6) throw error; }
    if (response && response.status !== 429 && response.status < 500) throw new Error(response.status + ' ' + url);
    if (attempt > 6 && response?.status !== 429) throw new Error('Gave up on ' + url);
    await delay((Number(response?.headers.get('retry-after')) || Math.min(60, 2 ** attempt)) * 1000 + 500);
  }
}
const getJson = (url) => get(url, (response) => response.json());

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (text) => text.replace(/&(#x[\da-f]+|#\d+|\w+);/giu, (match, name) => (name[0] === '#'
  ? String.fromCodePoint(name[1] === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1)))
  : ENTITIES[name] ?? match));
const TAG = /<(?:"[^"]*"|'[^']*'|[^'">])*>/gu;

async function getArticle(code, title) {
  const url = 'https://' + code + '.wikipedia.org/api/rest_v1/page/html/' + encodeURIComponent(title.replaceAll(' ', '_'));
  return get(url, async (response) => {
    const html = await response.text();
    const lines = [...html.matchAll(/<p[ >][\s\S]*?<\/p>/gu)]
      .map((match) => match[0])
      .filter((paragraph) => !paragraph.includes('<math'))
      .map((paragraph) => decode(paragraph.replace(/<style[\s\S]*?<\/style>/gu, '').replace(/<sup[ >][\s\S]*?<\/sup>/gu, '').replace(TAG, '')).trim())
      .filter((line) => line.length > 60);
    return { revision: html.match(/Redirect\/revision\/(\d+)/u)?.[1] || '', lines };
  });
}

// Introductions come twenty to a request; they are also the best-edited part of most articles.
async function getIntros(code, titles) {
  const intros = new Map();
  let next = {};
  do {
    const data = await getJson('https://' + code + '.wikipedia.org/w/api.php?' + new URLSearchParams({
      action: 'query', format: 'json', formatversion: '2', prop: 'extracts|info', exintro: '1', explaintext: '1', exlimit: '20', titles: titles.join('|'), ...next,
    }));
    for (const page of data.query.pages) {
      if (page.extract) intros.set(page.title, { revision: String(page.lastrevid || ''), lines: page.extract.split(/\n+/u).filter((line) => line.length > 60) });
    }
    next = data.continue;
  } while (next);
  return intros;
}

async function pool(items, size, work) {
  const results = [];
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < items.length) { const index = next; next += 1; results[index] = await work(items[index]); }
  }));
  return results;
}
const label = (title) => title.replace(/\s*\([^)]*\)\s*$/u, '');
const slug = (title) => title.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/gu, '-').replace(/^-|-$/gu, '');

async function resolveTopics() {
  const resolved = new Map();
  for (let start = 0; start < TOPICS.length; start += 50) {
    const batch = TOPICS.slice(start, start + 50);
    const names = batch.map((topic) => topic.title).join('|');
    const redirects = (await getJson('https://en.wikipedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', titles: names, redirects: '1', prop: 'pageprops', ppprop: 'wikibase_item|disambiguation' }))).query;
    const alias = new Map([...(redirects.normalized || []), ...(redirects.redirects || [])].map((item) => [item.from, item.to]));
    const pages = new Map(redirects.pages.map((page) => [page.title, page.pageprops]));
    const ids = redirects.pages.map((page) => page.pageprops?.wikibase_item).filter(Boolean);
    const { entities } = await getJson('https://www.wikidata.org/w/api.php?' + new URLSearchParams({ action: 'wbgetentities', format: 'json', ids: ids.join('|'), props: 'sitelinks', sitefilter: LANGUAGES.map((item) => item.code + 'wiki').join('|') }));
    for (const topic of batch) {
      let title = topic.title;
      while (alias.has(title)) title = alias.get(title);
      const props = pages.get(title);
      if (!props?.wikibase_item || props.disambiguation !== undefined) { console.warn('No article for ' + topic.title); continue; }
      const links = entities[props.wikibase_item]?.sitelinks || {};
      if (!resolved.has(title)) resolved.set(title, { id: slug(title), theme: topic.theme, titles: Object.fromEntries(Object.entries(links).map(([site, link]) => [site.slice(0, -4), link.title])) });
    }
  }
  return [...resolved.values()];
}

async function buildLanguage(language, topics) {
  const available = topics.filter((topic) => topic.titles[language.code]);
  const views = new Map();
  for (let start = 0; start < available.length; start += 50) {
    let next = {};
    do {
      const data = await getJson('https://' + language.code + '.wikipedia.org/w/api.php?' + new URLSearchParams({
        action: 'query', format: 'json', formatversion: '2', prop: 'pageviews', pvipdays: String(VIEW_DAYS),
        titles: available.slice(start, start + 50).map((topic) => topic.titles[language.code]).join('|'), ...next,
      }));
      for (const page of data.query.pages) {
        if (page.pageviews) views.set(page.title, Object.values(page.pageviews).reduce((sum, day) => sum + (day || 0), 0));
      }
      next = data.continue;
    } while (next);
  }
  console.log(language.code + ': readership found for ' + views.size + ' of ' + available.length);
  const ranked = available.map((topic) => ({ ...topic, title: topic.titles[language.code], views: views.get(topic.titles[language.code]) || 0 }))
    .sort((a, b) => b.views - a.views);
  const chosen = [];
  let fullPages = 0;
  const skipped = [];
  for (let start = 0; start < ranked.length && chosen.length < PER_LANGUAGE; start += 20) {
    const group = ranked.slice(start, start + 20);
    const intros = await getIntros(language.code, group.map((topic) => topic.title));
    const batch = await pool(group, 2, async (topic) => {
      const intro = intros.get(topic.title);
      const short = intro && passagesForArticle(intro.lines, language);
      if (short) return { topic, page: intro, passages: short };
      fullPages += 1;
      const page = await getArticle(language.code, topic.title);
      return { topic, page, passages: page && passagesForArticle(page.lines, language) };
    });
    for (const { topic, page, passages } of batch) {
      if (!passages) { skipped.push(topic.title); continue; }
      if (chosen.length % 25 === 0) console.log(language.code + ': ' + chosen.length + ' ready, ' + fullPages + ' full pages needed');
      if (chosen.length < PER_LANGUAGE) chosen.push({ topic, page, passages });
    }
  }
  console.log(language.code + ': ' + chosen.length + ' chosen from ' + available.length + '; too short or unsuitable: ' + skipped.length + ' ' + skipped.slice(0, 12).join(', '));
  if (chosen.length < PER_LANGUAGE) throw new Error(language.code + ' has only ' + chosen.length + ' usable articles.');
  await rm(OUT + '/' + language.code, { recursive: true, force: true });
  await mkdir(OUT + '/' + language.code, { recursive: true });
  for (const { topic, page, passages } of chosen) {
    const base = 'https://' + language.code + '.wikipedia.org/w/index.php?title=' + encodeURIComponent(topic.title.replaceAll(' ', '_'));
    await writeFile(OUT + '/' + language.code + '/' + topic.id + '.json', JSON.stringify({
      id: topic.id, language: language.code, title: label(topic.title), theme: topic.theme,
      names: { en: label(topic.titles.en), hi: label(topic.titles.hi || '') },
      sourceUrl: base + (page.revision ? '&oldid=' + page.revision : ''), historyUrl: base + '&action=history',
      sourceName: 'Wikipedia contributors', license: 'CC BY-SA 4.0', passages,
    }) + '\n');
  }
  await writeFile(OUT + '/' + language.code + '.json', JSON.stringify(chosen.map(({ topic }) => ({ id: topic.id, title: label(topic.title), other: label((language.code === 'en' ? topic.titles.hi : topic.titles.en) || ''), theme: topic.theme }))) + '\n');
}

await mkdir(CACHE, { recursive: true });
const topics = await resolveTopics();
console.log(topics.length + ' India topics');
const only = process.argv.slice(2);
for (const language of LANGUAGES) if (!only.length || only.includes(language.code)) await buildLanguage(language, topics);
await writeFile(OUT + '/manifest.json', JSON.stringify({ perLanguage: PER_LANGUAGE, levels: LEVELS.length, languages: LANGUAGES.map((item) => item.code), readershipDays: VIEW_DAYS, builtAt: new Date().toISOString().slice(0, 10) }, null, 2) + '\n');
