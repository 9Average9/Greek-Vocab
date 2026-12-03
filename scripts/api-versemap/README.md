# Verse numbering for Douay-Rheims, Brenton LXX and the Orthodox Jewish Bible

These three api.bible versions number many Old Testament verses differently
from English Bibles (Vulgate, Septuagint and Hebrew numbering). The reader asks
for every verse by English chapter:verse, so `rhema-api-versemap.js` records
where each of their verses belongs. Rebuild it from this folder (the work files
go in `raw/`, which is not committed):

    node fetchall.js          # whole OT of each version, ~120 api.bible calls per version
    node refetchlast.js DRA LXXEN TOJB   # re-fetch book-final chapters the API cut short
    node align.js DRA && node align.js LXXEN && node align.js TOJB
    node emit.js              # writes ../../rhema-api-versemap.js
    node score.js             # before/after: how many English verses get matching text

`align.js` starts from the reader's own numbering rules
(`js/reader/ot-numbering.js`), then aligns each book verse by verse against the
MSB by shared words, which settles places where the rules can only guess
(Vulgate verse splits, Septuagint additions and omissions).
