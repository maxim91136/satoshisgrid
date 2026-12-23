// Die Bauskripte an einer Kopie des Repos: erkennen Veraltetes, schreiben es neu, danach ist Ruhe.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const wurzel = join(dirname(fileURLToPath(import.meta.url)), '..');
const ort = mkdtempSync(join(tmpdir(), 'sg-'));
after(() => rmSync(ort, { recursive: true, force: true }));
for (const d of ['index.html', 'de.html', 'parents.html', 'eltern.html', 'worksheet.html', 'arbeitsblatt.html', 'feed.xml', 'feed-de.xml', 'package.json', 'data', 'js', 'scripts', 'voice-scripts']) cpSync(join(wurzel, d), join(ort, d), { recursive: true });
const lauf = (skript, ...o) => { const r = spawnSync(process.execPath, [join(ort, 'scripts', skript), ...o], { encoding: 'utf8' }); return { code: r.status, text: r.stdout + r.stderr }; };
const lies = (f) => readFileSync(join(ort, f), 'utf8');

for (const [skript, dateien] of [['news.mjs', ['feed.xml', 'feed-de.xml']], ['build-pages.mjs', ['parents.html', 'eltern.html']], ['build-worksheet.mjs', ['worksheet.html', 'arbeitsblatt.html']], ['build-de.mjs', ['de.html']]]) {
  test(`${skript}: --check schlägt bei Veraltetem an, ein Lauf bringt es in Ordnung`, () => {
    for (const f of dateien) writeFileSync(join(ort, f), 'alt');
    const alt = lauf(skript, '--check');
    assert.equal(alt.code, 1); assert.match(alt.text, /stale|out of date/);
    assert.equal(lauf(skript).code, 0);
    assert.equal(lauf(skript, '--check').code, 0);
    for (const f of dateien) assert.equal(lies(f), readFileSync(join(wurzel, f), 'utf8'));
  });
}

test('build-de.mjs: fehlt in index.html ein Text, bricht es ab statt halb zu übersetzen', () => {
  const vorher = lies('index.html');
  writeFileSync(join(ort, 'index.html'), vorher.replaceAll('"audienceType"', '"zielgruppe"'));
  const r = lauf('build-de.mjs');
  assert.notEqual(r.code, 0); assert.match(r.text, /build-de: expected/);
  writeFileSync(join(ort, 'index.html'), vorher);
});
