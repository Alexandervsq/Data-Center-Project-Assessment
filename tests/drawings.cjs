/* Run from website/ with node tests/drawings.cjs. No external dependencies. */
'use strict';
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const { inflateSync } = require('node:zlib');
global.window = global;
for (const [, path] of fs.readFileSync('index.html', 'utf8').matchAll(/<script src="(assets\/(?:data\/(?:eq-|kb-)|vendor\/dc-drawing-font|js\/(?:engine|propose|pdfw|dwgw|sld))[^?]+)\?/g)) {
  vm.runInThisContext(fs.readFileSync(path, 'utf8'), { filename: path });
}
const refs = DCDB.references.filter(r => r.kind === 'arch');
assert.ok(refs.length >= 12);
const examples = refs.concat([20, 70, 150, 230, 275, 500].map((v, i) => ({
  id: 'grid' + v, input: { ...refs[i + 2].input, hvKV: v, ov: { hvKV: true } }
})));
for (const tier of [1, 2, 3, 4]) for (const txArch of ['N1', 'DR', '2N']) {
  const ref = refs[tier === 1 ? 0 : tier === 2 ? 2 : 8];
  examples.push({ id: ref.id + '-' + tier + txArch, input: { ...ref.input, tier, txArch, lvV: 690, ov: { tier: true, txArch: true, lvV: true } } });
}
let total = 0;
for (const ref of examples) {
  const x = DCPropose.resolve(structuredClone(ref.input)), el = x.R.el;
  if (ref.id.startsWith('grid')) assert.equal(el.hv.kv, +ref.id.slice(4));
  for (const lang of ['en', 'zh']) {
    const opts = { name: ref[lang] || ref.id, lang }, tag = ref.id + ' ' + lang;
    const { pages } = DCSLD.buildSVG(x, opts);
    assert.equal(pages.length, 3, tag);
    for (const page of pages) {
      assert.ok(page.title && page.w > page.h && page.h > 0, tag);
      assert.doesNotMatch(page.svg, /\b(?:NaN|undefined|Infinity)\b|�|\[object Object\]/, tag);
    }
    const drawing = pages[0].svg;
    if (lang === 'en') {
      const tx = [...drawing.matchAll(/>TX ([ABC1-9]|R \(reserve\))</g)].map(m => m[1]);
      assert.equal(tx.length, new Set(tx).size, 'duplicate transformer in ' + tag);
      assert.ok(tx.length > 0 && tx.length <= el.txTotal, tag);
      if (ref.id === 'A01') assert.deepEqual(tx, ['1']);
      if (ref.id === 'A02') assert.deepEqual(tx, ['1', 'R (reserve)']);
      if (el.txArch === 'DR') assert.deepEqual(tx, ['A', 'B', 'C']);
      if (el.txArch === '2N') assert.deepEqual(tx, ['A', 'B']);
      const common = el.txArch === 'N1' && el.txBlk.per - (el.txR ? 1 : 0) === 1;
      assert.equal(drawing.includes('share one critical bus'), common && el.feedsPerRack === 2, tag);
      assert.equal(drawing.includes('>feed B<'), el.feedsPerRack === 2, tag);
      const hd = x.R.hdP?.cat === 'AI' && x.R.cap.hdR > 0 || !x.R.cap.stdR;
      assert.equal(drawing.includes('>Power shelves'), (hd && el.rHd || el.rStd)[2] === 0, tag);
      if (el.useBusway) assert.ok(drawing.includes('>Busway'), tag);
    }
    const pdf = DCSLD.build(x, opts).output();
    assert.ok(pdf.startsWith('%PDF-') && pdf.trim().endsWith('%%EOF'), tag);
    assert.equal((pdf.match(/\/Type \/Page\b/g) || []).length, 3, tag);
    assert.doesNotMatch(pdf, /\/STSong-Light|\/BaseFont \/Symbol|\([^()]*?\?[^()]*?\) Tj|[^\x00-\x7f]/, tag);
    assert.ok(pdf.includes('/ToUnicode') && pdf.includes('/FontFile2'), tag);
    if (!total) {
      const font = pdf.match(/\/Length1 (\d+) \/Filter \[\/ASCIIHexDecode \/FlateDecode\] >>\nstream\n([0-9a-f]+)>/);
      assert.ok(font, 'embedded drawing font');
      const raw = inflateSync(Buffer.from(font[2], 'hex'));
      assert.equal(raw.length, +font[1]);
      assert.equal(raw.readUInt32BE(), 0x00010000);
    }
    const dwg = Buffer.from(DCSLD.buildDWG(x, opts).output());
    assert.ok(dwg.length > 10000 && dwg.subarray(0, 6).toString() === 'AC1015', tag);
    total++;
  }
}
console.log(total + ' bilingual drawing sets checked in SVG, PDF and DWG (' + total * 3 + ' sheets per format).');
