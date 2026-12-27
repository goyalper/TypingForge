import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { toKruti } from '@kovapdf/krutidev-unicode';
import { chooseNextArticle } from './articles.js';

test('all 200 articles appear before any repeats', () => {
  const catalog = Array.from({ length: 200 }, (_, index) => ({ id: 'article-' + index }));
  const used = [];
  for (let index = 0; index < 200; index += 1) {
    const next = chooseNextArticle(catalog, used, used.slice(-30));
    assert.ok(!used.includes(next.id));
    used.push(next.id);
  }
  const recent = used.slice(-30);
  for (let index = 0; index < 100; index += 1) assert.ok(!recent.includes(chooseNextArticle(catalog, used, recent).id));
});

const read = async (path) => JSON.parse(await readFile(new URL('../../public/articles/' + path, import.meta.url), 'utf8'));
const ALLOWED = {
  en: /^[A-Za-z0-9 ,.;:!?'"%/&-]+$/u,
  hi: /^[\u0900-\u0965\u0970-\u097F\u200d0-9 ,.;:!?'"%/&-]+$/u,
};
for (const language of ['en', 'hi']) {
  test(language + ' library has 200 articles with five typeable passages each', async () => {
    const index = await read(language + '.json');
    assert.equal(index.length, 200);
    assert.equal(new Set(index.map((item) => item.id)).size, 200);
    for (const item of index) {
      const article = await read(language + '/' + item.id + '.json');
      assert.match(article.sourceUrl, new RegExp('^https://' + language + '\\.wikipedia\\.org/'));
      for (const level of [1, 2, 3, 4, 5]) {
        const { text } = article.passages[level];
        assert.match(text, ALLOWED[language], item.id + ' level ' + level);
        assert.equal(text, text.replace(/\s+/gu, ' ').trim());
        assert.doesNotMatch(text, /।\s*।/u);
        if (language === 'hi') assert.ok(!/[\u0900-\u0963\u0970-\u097F]/u.test(toKruti(text)), item.id + ' has letters Kruti Dev cannot type');
      }
    }
  });
}
