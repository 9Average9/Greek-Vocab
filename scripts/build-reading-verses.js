// Builds js/data/reading-verses.js from the MSB text: how many verses each
// chapter has and where a reading can stop well. Reading plans use it to split
// chapters by verses. Run: node scripts/build-reading-verses.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

// Our reading-plan book codes → the MSB file's codes, where they differ.
const MSB_CODE = { MRK: 'MAR', JHN: 'JOH', JAS: 'JAM', '1JN': '1JO', '2JN': '2JO', '3JN': '3JO' };
const CODES = ('GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL ' +
  'MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV').split(' ');
// A verse opening with one of these carries on from the one before it.
const CARRIES_ON = /^[“‘"']*(?:For|But|And|Or|Nor|Yet|So|Therefore|Because|Then|Thus|Moreover|Furthermore|Indeed|However|Instead|Otherwise|Likewise|He|She|They|It|This|These|Those|His|Her|Their)\b/;
const DIGITS = 'abcdefghijklmnopqrstuvwxyz_';

function build() {
  global.window = global.window || {};
  require(path.join(root, 'rhema-msb.js'));
  const M = global.window.RhemaMSB;
  const lines = CODES.map(code => {
    const book = M[MSB_CODE[code] || code];
    const chapters = Object.keys(book).map(Number).sort((a, b) => a - b).map(c => {
      const nums = Object.keys(book[c]).map(Number).sort((a, b) => a - b);
      let speech = false; // inside “ … ”
      const stops = nums.map((v, i) => {
        const t = book[c][v].trim();
        const q = Math.max(t.lastIndexOf('“'), t.lastIndexOf('”'));
        if (q >= 0) speech = t[q] === '“';
        if (!/[.!?][”’)\]]*$/.test(t)) return 0;                     // mid-sentence
        const next = book[c][nums[i + 1]];
        return speech || !next || CARRIES_ON.test(next.trim()) ? 1 : 2; // end of a sentence / of a thought
      });
      let packed = '';
      for (let i = 0; i < stops.length; i += 3) packed += DIGITS[stops[i] * 9 + (stops[i + 1] || 0) * 3 + (stops[i + 2] || 0)];
      // Verse numbers the MSB leaves out (Luke 17:36 …) follow a "-".
      const max = nums[nums.length - 1];
      const missing = Array.from({ length: max }, (_, i) => i + 1).filter(v => !nums.includes(v));
      return [max, ...missing].join('-') + packed;
    });
    return `  "${code}": "${chapters.join(' ')}"`;
  });
  return `// Verses in each chapter of the MSB and where a reading can stop well, for reading
// plans that split chapters. Built by scripts/build-reading-verses.js; don't edit.
// Per chapter: last verse number (then "-n" for each number the MSB leaves out),
// then three verses to a letter in base 3: 0 mid-sentence, 1 sentence ends,
// 2 thought ends.
const RP_VERSES = {
${lines.join(',\n')}
};
`;
}
module.exports = { build };
if (require.main === module) {
  fs.writeFileSync(path.join(root, 'js/data/reading-verses.js'), build());
  console.log('js/data/reading-verses.js written');
}
