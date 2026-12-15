// Every genealogy passage the reader lays out, and how.
//
// style 'list'  — "The sons of X: A, B, C" family lists. The verse stays a
//                 paragraph; names become chips; a rail in the family's color
//                 ties the family's verses together, indented by generation.
// style 'chain' — straight lines ("A was the father of B, B the father of C",
//                 "the son of X, the son of Y"). Each link gets its own row,
//                 like Matthew 1. Inside a list passage, a verse that holds two
//                 or more links is drawn as a chain too.
// flat: true    — one generation after another down a single line (Genesis 5,
//                 11), or a roster (Ezra 2): no indenting.
//
// sections: [firstVerse, root] — a new family (and color) starts at that verse.
// root is the name whose family it is ("The sons of <root>"), or null for a
// verse that belongs to no one family (an intro or a total). Verses are English
// (MSB) numbering. Ranges leave out stretches that are not genealogy (the city
// lists of 1 Chronicles 6:54-81, the land rules of Numbers 26:52-56, …).
module.exports = [
  { book: 'GEN', ch: 4, from: 17, to: 26, sections: [[17, 'Cain'], [25, 'Seth']] },
  { book: 'GEN', ch: 5, from: 1, to: 32, flat: true, sections: [[1, 'Adam']] },
  { book: 'GEN', ch: 10, from: 1, to: 32, sections: [[1, null], [2, 'Japheth'], [6, 'Ham'], [21, 'Shem'], [32, null]] },
  { book: 'GEN', ch: 11, from: 10, to: 32, flat: true, sections: [[10, 'Shem'], [27, 'Terah']] },
  { book: 'GEN', ch: 22, from: 20, to: 24, sections: [[20, 'Nahor']] },
  { book: 'GEN', ch: 25, from: 1, to: 4, sections: [[1, 'Keturah']] },
  { book: 'GEN', ch: 25, from: 12, to: 18, sections: [[12, 'Ishmael']] },
  { book: 'GEN', ch: 35, from: 22, to: 26, sections: [[22, null], [23, 'Leah'], [24, 'Rachel'], [25, 'Bilhah'], [26, 'Zilpah']] },
  { book: 'GEN', ch: 36, from: 1, to: 43, sections: [[1, 'Esau'], [20, 'Seir'], [31, 'Edom'], [40, 'Esau']] },
  { book: 'GEN', ch: 46, from: 8, to: 27, sections: [[8, 'Leah'], [16, 'Zilpah'], [19, 'Rachel'], [23, 'Bilhah'], [26, null]] },
  { book: 'EXO', ch: 6, from: 14, to: 25, sections: [[14, 'Reuben'], [15, 'Simeon'], [16, 'Levi']] },
  { book: 'NUM', ch: 3, from: 17, to: 39, sections: [[17, 'Levi'], [21, 'Gershon'], [27, 'Kohath'], [33, 'Merari'], [38, null]] },
  { book: 'NUM', ch: 26, from: 5, to: 51, sections: [[5, 'Reuben'], [12, 'Simeon'], [15, 'Gad'], [19, 'Judah'], [23, 'Issachar'], [26, 'Zebulun'], [28, 'Joseph'], [38, 'Benjamin'], [42, 'Dan'], [44, 'Asher'], [48, 'Naphtali'], [51, null]] },
  { book: 'NUM', ch: 26, from: 57, to: 62, sections: [[57, 'Levi'], [62, null]] },
  { book: 'RUT', ch: 4, from: 18, to: 22, style: 'chain' },
  { book: '1CH', ch: 1, from: 1, to: 54, sections: [[1, 'Adam'], [5, 'Japheth'], [8, 'Ham'], [17, 'Shem'], [24, 'Shem'], [28, 'Ishmael'], [32, 'Keturah'], [34, 'Esau'], [38, 'Seir'], [43, 'Edom']], flatSections: [1, 24] },
  { book: '1CH', ch: 2, from: 1, to: 55, sections: [[1, 'Israel'], [3, 'Judah'], [9, 'Hezron'], [18, 'Caleb'], [25, 'Jerahmeel'], [42, 'Caleb']] },
  { book: '1CH', ch: 3, from: 1, to: 24, sections: [[1, 'David'], [10, 'Solomon'], [15, 'Josiah'], [17, 'Jeconiah']] },
  { book: '1CH', ch: 4, from: 1, to: 43, sections: [[1, 'Judah'], [24, 'Simeon']] },
  { book: '1CH', ch: 5, from: 1, to: 26, sections: [[1, 'Reuben'], [11, 'Gad'], [23, 'Manasseh']] },
  { book: '1CH', ch: 6, from: 1, to: 53, sections: [[1, 'Levi'], [16, 'Levi'], [31, null], [33, 'Heman'], [39, 'Asaph'], [44, 'Ethan'], [48, null], [49, 'Aaron']] },
  { book: '1CH', ch: 7, from: 1, to: 40, sections: [[1, 'Issachar'], [6, 'Benjamin'], [13, 'Naphtali'], [14, 'Manasseh'], [20, 'Ephraim'], [30, 'Asher']] },
  { book: '1CH', ch: 8, from: 1, to: 40, sections: [[1, 'Benjamin']] },
  { book: '1CH', ch: 9, from: 1, to: 21, sections: [[1, null], [3, null], [4, 'Judah'], [7, 'Benjamin'], [10, 'priests'], [14, 'Levites'], [17, 'gatekeepers']] },
  { book: '1CH', ch: 9, from: 35, to: 44, sections: [[35, 'Jeiel']] },
  { book: '1CH', ch: 23, from: 6, to: 23, sections: [[6, 'Levi'], [7, 'Gershon'], [12, 'Kohath'], [21, 'Merari']] },
  { book: '1CH', ch: 24, from: 20, to: 31, sections: [[20, 'Levi']] },
  { book: 'EZR', ch: 2, from: 2, to: 63, flat: true, sections: [[2, null], [3, 'Israel'], [36, 'priests'], [40, 'Levites'], [43, 'servants'], [59, null]] },
  { book: 'EZR', ch: 7, from: 1, to: 5, style: 'chain' },
  { book: 'NEH', ch: 7, from: 7, to: 65, flat: true, sections: [[7, null], [8, 'Israel'], [39, 'priests'], [43, 'Levites'], [46, 'servants'], [61, null]] },
  { book: 'NEH', ch: 11, from: 4, to: 19, sections: [[4, 'Judah'], [7, 'Benjamin'], [10, 'priests'], [15, 'Levites'], [19, 'gatekeepers']] },
  { book: 'NEH', ch: 12, from: 10, to: 21, flat: true, sections: [[10, 'Jeshua'], [12, 'priests']] },
  { book: 'MAT', ch: 1, from: 1, to: 17, style: 'chain' },
  { book: 'LUK', ch: 3, from: 23, to: 38, style: 'chain' },
];
