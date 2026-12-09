// 每支 tests/*.py 都必須列在 browser-suites.json（避免新增瀏覽器測試後忘了接上）；清單不得指向不存在的檔案。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const cfg = JSON.parse(readFileSync(new URL('./browser-suites.json', import.meta.url), 'utf8')).groups;
const listed = Object.values(cfg).flatMap(g => g.tests);
const onDisk = readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.py') && f !== 'run-browser.py').map(f => f.slice(0, -3));
test('every tests/*.py is classified in browser-suites.json', () => {
  assert.deepEqual(onDisk.filter(t => !listed.includes(t)), [], '未分類的 .py 測試');
});
test('browser-suites.json has no missing or duplicate entries', () => {
  assert.deepEqual(listed.filter(t => !existsSync(new URL(`./${t}.py`, import.meta.url))), []);
  assert.equal(new Set(listed).size, listed.length);
});
