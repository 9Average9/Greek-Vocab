// Advanced Greek lessons: knowledge-check feedback and quiz questions.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── KC and Quiz data ────────────────────────────────────────────────────────

const ADV_KC_DATA = {
  kc_adv_history_1: [
    { feedback: 'Close — but κοινή actually means "common." It was the everyday, widely-spoken form of Greek, not a sacred or holy dialect.' },
    { correct: true, feedback: 'Correct! κοινή means "common." It was the universal, everyday language of the ancient Mediterranean world — the Greek everyone spoke.' },
    { feedback: 'Not quite — κοινή means "common." It refers to how widespread and shared this form of Greek was, not to whether it was written.' },
    { feedback: 'κοινή means "common," not ancient. In fact, it was a relatively late development compared to Classical Greek — it was the living, everyday language of its time.' }
  ],
  kc_adv_history_2: [
    { feedback: "Rome's expansion was significant, but Romans actually adopted Greek — they didn't spread it. The spread of Greek came earlier, through Alexander." },
    { correct: true, feedback: "Exactly right. Alexander's conquests from 334–323 BC imposed Greek across a massive territory, turning it into the lingua franca of the ancient world." },
    { feedback: "The Septuagint was an important use of Greek, but it was itself a product of Greek already being the dominant language — not the cause of that dominance." },
    { feedback: "The Athenian empire was regional and ended before Koine began. It was Alexander — not Athens — who spread Greek across the entire known world." }
  ],
  kc_adv_history_3: [
    { feedback: "The Hebrew Masoretic Text is what modern English OT translations are based on — but NT authors writing in Greek almost always quoted the Greek Septuagint (LXX) instead." },
    { feedback: "The Latin Vulgate was Jerome's 4th-century translation — centuries after the NT was written. NT authors had no access to it." },
    { correct: true, feedback: "Correct! NT authors overwhelmingly quoted the Septuagint (LXX) — the Greek translation of the OT. This is the Bible the early church used and the text that shaped NT theology." },
    { feedback: "Aramaic Targums were paraphrases used in synagogue readings, but NT authors wrote in Greek and quoted the Greek OT (LXX), not Aramaic paraphrases." }
  ],
  kc_adv_history_4: [
    { feedback: "That number is closer to the manuscript count for Caesar's Gallic Wars or Plato's works — impressive for ancient literature, but far fewer than the NT's 5,800+." },
    { feedback: "Homer's Iliad has roughly 1,800 manuscripts — the second-best attested ancient work. But the NT far surpasses even that." },
    { feedback: "Close — but the actual number exceeds even 3,000. There are over 5,800 Greek NT manuscripts, plus thousands more in Latin, Syriac, Coptic, and other languages." },
    { correct: true, feedback: "Correct! There are over 5,800 Greek NT manuscripts — more than any other ancient document by far. This gives scholars exceptional ability to verify the text." }
  ],
  kc_adv_history_5: [
    { feedback: "In English, word position determines function — but Greek works differently. In Greek, the ending (inflection) on a word shows its grammatical role, regardless of where it sits in the sentence." },
    { correct: true, feedback: "Exactly right! Greek is an inflected language — the ending attached to a word shows whether it is a subject, object, possessive, etc. This frees Greek word order to carry emphasis instead of grammar." },
    { feedback: "Unlike English prepositions, Greek case endings are attached directly to words. The word before it doesn't determine the function — the ending does." },
    { feedback: "Accents affect pronunciation and can occasionally distinguish meaning, but they don't determine the grammatical function (subject vs. object). Endings do that." }
  ],
  kc_adv_alphabet_1: [
    { feedback: "The Phoenician alphabet had 22 symbols — but the Greeks expanded and reorganized that to 24 letters, including new vowel letters the Greeks introduced themselves." },
    { correct: true, feedback: "Correct! The Greek alphabet has 24 letters — from Alpha (Α) to Omega (Ω). The Phoenician script they adapted had 22, but the Greeks added dedicated letters for vowels, making it the first fully phonetic alphabet." },
    { feedback: "26 is the English alphabet. Greek has 24 — two fewer than English, but covers everything needed for a fully phonetic writing system." },
    { feedback: "28 is too many. Greek has exactly 24 letters — a count that has remained consistent through the ancient, Byzantine, and modern periods." }
  ],
  kc_adv_alphabet_2: [
    { feedback: "α and ι can be either short or long — their length depends on the specific word form. Only η and ω are locked into always being long, with no exceptions." },
    { feedback: "ε and ο are the opposite — they are ALWAYS short. Their long partners are η (for ε) and ω (for ο). The very names reflect this: omicron = 'small o' (short), omega = 'great o' (long)." },
    { correct: true, feedback: "Correct! η (eta) and ω (omega) are always long — never short. Their names encode this: 'omicron' means small o (short), 'omega' means great o (long). They are the dedicated long versions of ε and ο." },
    { feedback: "υ (upsilon) and α (alpha) can be either short or long — their length shifts depending on the grammatical form. Only η and ω are always long without any exception." }
  ],
  kc_adv_alphabet_3: [
    { feedback: "Sigma at the beginning of a word always uses the standard form σ. The final form ς is reserved specifically for the last position in a word." },
    { feedback: "The position after a vowel doesn't determine which sigma form to use. What matters is whether sigma is at the very END of the word — that's when ς is used, regardless of what comes before it." },
    { correct: true, feedback: "Correct! The final sigma (ς) is used only at the very end of a word — no exceptions. σ is used everywhere else. You can see both in a single word like κόσμος (world): σ in the middle, ς at the end." },
    { feedback: "Sigma form has nothing to do with whether a word is a proper name. The rule is purely positional: ς at the end of any word, σ everywhere else." }
  ],
  kc_adv_alphabet_4: [
    { feedback: "Vowel length is indicated by which vowel letter is used — ε is always short, η is always long. Breathing marks are a separate system indicating aspiration (an 'h' sound), not length." },
    { correct: true, feedback: "Correct! A rough breathing mark (῾) indicates that an 'h' sound is added before the vowel. So ἁμαρτία (sin) is pronounced 'hamartia' — the rough breathing on the α contributes the initial 'h.' Smooth breathing (᾿) means no 'h.'" },
    { feedback: "Accents and breathing marks are different systems. The circumflex (˜) is an accent mark indicating pitch/stress. The rough breathing is a separate mark that specifically signals aspiration — an 'h' sound before the vowel." },
    { feedback: "Breathing marks appear on all words beginning with a vowel — not just questions. Interrogative words often begin with vowels, but the breathing mark reflects pronunciation, not sentence type." }
  ],
  kc_adv_alphabet_5: [
    { feedback: "Π π (pi) actually makes a 'p' sound — its appearance and sound are consistent. Pi looks like a gate or goalpost (Π), not quite like a printed English 'P.' The dangerous look-alike is Ρ ρ (rho)." },
    { correct: true, feedback: "Correct! Ρ ρ (rho) looks exactly like an English capital 'P' and lowercase 'p' — but it makes the 'r' sound, not 'p.' This is one of the most dangerous recognition traps for English speakers. Ρ = 'r,' always." },
    { feedback: "Φ φ (phi) doesn't look like an English 'P' — it has a distinctive circle-with-a-vertical-line shape. The letter that looks like 'P' but isn't is Ρ ρ (rho), which makes an 'r' sound." },
    { feedback: "Β β (beta) looks like an English 'B' and makes a 'b' sound — it's one of the safer letters. The 'P' look-alike trap is Ρ ρ (rho), which actually makes an 'r' sound." }
  ],
  kc_adv_pronunciation_1: [
    { feedback: "Count the vowels and diphthongs: ἀ-πό-στο-λος has four separate vowel sounds (α, ο, ο, ο) → 4 syllables. Remember: one vowel or diphthong = one syllable." },
    { feedback: "Three syllables would mean three vowel sounds. ἀπόστολος has four: ἀ-πό-στο-λος — each of those four segments has its own vowel." },
    { correct: true, feedback: "Correct! ἀπόστολος divides into 4 syllables: ἀ-πό-στο-λος. Count the vowels: α, ο, ο, ο — four vowel sounds, four syllables. This is where the English word 'apostle' comes from." },
    { feedback: "Five syllables would require five separate vowel sounds or diphthongs. ἀπόστολος has four: ἀ-πό-στο-λος." }
  ],
  kc_adv_pronunciation_2: [
    { feedback: "Stress (loudness/prominence) is how modern Greek and English use accent marks — but ancient Greek accents originally marked something different. The pitch system predates the stress system by centuries." },
    { correct: true, feedback: "Correct! Ancient Greek was a pitch-accent language — the marks indicated rising and falling musical pitch, not stress. The acute raised the pitch, the circumflex rose then fell. The pitch system collapsed into a stress system around the Byzantine period (AD 300–600)." },
    { feedback: "Vowel length is indicated by which vowel letter is used (ε always short, η always long) — that's separate from the accent marks. The accent marks indicated pitch, not length." },
    { feedback: "Accent marks don't indicate part of speech. What they historically indicated was musical pitch — the rise and fall of the voice on a syllable." }
  ],
  kc_adv_pronunciation_3: [
    { feedback: "The acute can appear on any of the last three syllables — but the circumflex is more restricted. It can only appear on the last two syllables (penult or ultima), and only on long vowels or diphthongs." },
    { feedback: "The circumflex has a strict requirement: it can only appear on long vowels or long diphthongs. Short vowels physically cannot carry a circumflex, because the circumflex represents a rise-then-fall of pitch that requires a long syllable." },
    { correct: true, feedback: "Correct! The circumflex can only appear on long vowels or diphthongs, and only on the last two syllables (penult or ultima). Both conditions must be met. This is stricter than the acute, which can sit on any of the last three syllables regardless of length." },
    { feedback: "While a circumflex on the ultima -ων does often signal genitive plural, the circumflex appears in many other contexts too (contracted verbs, certain noun cases). The defining feature is that it requires a long vowel in the last two syllables." }
  ],
  kc_adv_pronunciation_4: [
    { feedback: "Persistent accent (staying on the same syllable as the dictionary form) is the rule for nouns, not verbs. Finite verbs follow the opposite principle — they recede." },
    { correct: true, feedback: "Correct! Greek finite verbs follow the recessive accent rule — the accent moves as far back toward the beginning of the word as the rules allow. If the ultima is short, the accent lands on the antepenult; if the ultima is long, it's forced to the penult." },
    { feedback: "Accenting the ultima is not a standard verb rule. Some specific verb forms (like the second aorist imperatives εἰπέ, ἐλθέ, εὑρέ, ἰδέ, λαβέ) have accent on the ultima, but as a general rule verbs are recessive — the accent moves back as far as possible." },
    { feedback: "Verbs don't always use the circumflex. The recessive rule determines the syllable; whether that syllable gets an acute or circumflex depends on the length of the vowel and the rules for each accent type." }
  ],
  kc_adv_pronunciation_5: [
    { feedback: "Erasmian is almost certainly not a perfect reconstruction of 1st-century Koine — some sound mergers had already begun by that period. The honest reason for using Erasmian is pedagogical, not historical accuracy." },
    { feedback: "Erasmian is actually quite different from modern Greek. Modern Greek has merged η, ι, υ, ει, οι all into one 'ee' sound — Erasmian keeps them distinct precisely because modern Greek pronunciation obscures differences students need to see." },
    { correct: true, feedback: "Correct! Erasmian preserves distinct sounds for letters that have merged in modern Greek (like η vs. ι, or ει vs. υ vs. οι). This lets students hear and distinguish different endings when listening and reading aloud — which is crucial for learning grammar." },
    { feedback: "There's no evidence the apostles used anything like Erasmian pronunciation — that system was developed in the 16th century by Erasmus. The practical reason for Erasmian is that it keeps letter sounds distinct in ways that help students learn endings and vocabulary." }
  ],
  kc_adv_nouns_1: [
    { feedback: "Grammatical neuter gender in Greek has nothing to do with personhood or theology. πνεῦμα is neuter because it belongs to the neuter declension — the same way 'child' (τέκνον) and 'boat' (πλοῖον) are neuter. The NT authors used masculine pronouns for the Spirit when referring back to him personally, which is the theologically significant move." },
    { feedback: "Grammatical gender has no ranking or hierarchy — masculine, feminine, and neuter are simply three organizational categories. The neuter gender of πνεῦμα tells us nothing about the Spirit's status relative to the Father." },
    { correct: true, feedback: "Correct! Grammatical gender is a classification system, not a statement about biology or personhood. πνεῦμα is neuter simply because that is its grammatical category — the same as τέκνον (child) and πλοῖον (boat). When John 16:13 uses the masculine pronoun ἐκεῖνος to refer back to the Spirit, that is the theologically weighty choice." },
    { feedback: "While the Hebrew word for spirit (רוּחַ, ruach) is actually feminine — not neuter — grammatical gender transfer between languages doesn't work that way, and the neuter gender of πνεῦμα is not derived from Hebrew." }
  ],
  kc_adv_nouns_2: [
    { feedback: "Position matters in English, but not in Greek grammar. Greek uses case endings to signal function, not word order. τὸν κόσμον could appear anywhere in the Greek sentence and still be the direct object — the accusative ending (-ον) and article (τόν) tell you that, not the position." },
    { correct: true, feedback: "Correct! The accusative case ending (-ον on κόσμον) and the accusative article (τόν) mark it as the direct object. In Greek, endings carry grammar; word order carries emphasis. You could rearrange the Greek words and κόσμον would still be the object — its accusative form doesn't change." },
    { feedback: "Following the verb is an English signal for direct objects, but Greek doesn't work this way. The object could just as easily precede the verb. Only the accusative ending reliably marks it as the direct object." },
    { feedback: "Accent marks indicate pitch/stress, not grammatical function. They can occasionally distinguish two otherwise identical word forms, but they don't identify a word as subject or object — case endings do that." }
  ],
  kc_adv_nouns_3: [
    { feedback: "The indirect object receives the action indirectly — it is the one to or for whom something is done. In Eph 2:8, grace is not receiving the saving; it is the means by which saving happens. The implied indirect object would be 'you' (ἐστε)." },
    { correct: true, feedback: "Correct! This is the dative of means (or instrument) — grace is the means or instrument through which salvation is accomplished. 'By grace you have been saved' identifies grace as the operative agent. This is one of the most theologically important datives in the entire NT." },
    { feedback: "A locative dative would place the action in a sphere or location — 'in grace you have been saved.' While that's a possible rendering, the standard interpretation of this phrase is instrumental: grace as the means of salvation, not simply its context." },
    { feedback: "Possession is expressed by the genitive case, not the dative. The dative here functions as a means/instrument marker, not a possessive." }
  ],
  kc_adv_nouns_4: [
    { feedback: "Greek has no indefinite article — there is no word for 'a.' An anarthrous noun (without the article) does not mean 'a lesser version' of the thing. In predicate nominative constructions that precede the verb, the anarthrous form is actually the grammatically expected pattern (Colwell's Rule). The focus is on the nature of the Word, not on quantity." },
    { feedback: "The absence of the article before θεός in John 1:1c is grammatically significant, not an oversight. When a predicate nominative precedes the verb in Greek, it commonly appears without the article — this is a well-documented pattern. The question is what that anarthrous form communicates, not whether it was intentional." },
    { correct: true, feedback: "Correct! This is a grammatical point, not a theological one: when a predicate nominative precedes the verb and lacks the article, Greek grammar foregrounds the nature or quality of the subject rather than asserting full identity. The structure of John 1:1c (θεὸς ἦν ὁ λόγος) distinguishes the Word from 'the God' (ὁ θεός = the Father, v.1b) while affirming that he shares that divine nature. This is Colwell's Rule applied." },
    { feedback: "θεός consistently means God throughout the Prologue. The grammatical issue here is specifically the function of the anarthrous predicate nominative — it concerns how the Word's relationship to divinity is framed grammatically, not a change in the word's meaning." }
  ],
  kc_adv_nouns_5: [
    { feedback: "Dative feminine singular would be τῇ, not τῆς. The dative article carries an iota subscript (τῇ for feminine, τῷ for masculine/neuter). τῆς is the genitive feminine singular form." },
    { feedback: "Nominative feminine plural would be αἱ. τῆς is singular and genitive, not plural or nominative. The plural feminine article forms are αἱ (nom.), τῶν (gen.), ταῖς (dat.), τάς (acc.)." },
    { feedback: "Genitive masculine singular is τοῦ — which also doubles as genitive neuter singular. τῆς is exclusively feminine genitive singular. The η in τῆς is the marker that signals feminine (compare τοῦ with ου vs. τῆς with η)." },
    { correct: true, feedback: "Correct! τῆς is the genitive feminine singular article. So τῆς ἀγαθῆς καρδίας = 'of the good heart' — article, adjective, and noun all agree: genitive, feminine, singular. The agreement across all three words is what holds the phrase together." }
  ],
  kc_adv_cases_1: [
    { feedback: "The -ος ending marks nominative singular in the 2nd declension — that would make it the subject. λόγου has a different ending with a different function." },
    { correct: true, feedback: "Correct! The ending -ου marks the genitive singular in the 2nd declension — it expresses 'of the word' (possession or relationship). λόγου appears constantly in phrases like 'the word of God' (λόγου θεοῦ)." },
    { feedback: "Accusative singular in the 2nd declension masculine ends in -ον (λόγον), not -ου. These endings are distinct and signal different grammatical roles." },
    { feedback: "Dative plural ends in -οις (λόγοις), not -ου. And -ου is singular, not plural." }
  ],
  kc_adv_cases_2: [
    { feedback: "Nominative singular feminine in the 1st declension (η-stem) ends in -η (ἀγάπη), not -ῃ. The iota subscript makes all the difference — it signals the dative." },
    { feedback: "Genitive singular feminine ends in -ης (ἀγάπης), not -ῃ. Notice: -ης has a plain η, while -ῃ has an iota subscript beneath it." },
    { correct: true, feedback: "Correct! The iota subscript is the universal dative signal. -ῃ is the dative singular ending for 1st declension feminine nouns, just as -ῳ is the dative singular for 2nd declension masculine/neuter. If you see an iota subscript, it's dative singular — no exceptions in these declensions." },
    { feedback: "Accusative plural feminine ends in -ας (ἀγάπας), not -ῃ. The iota subscript on -ῃ always signals dative singular, not plural." }
  ],
  kc_adv_cases_3: [
    { correct: true, feedback: "Correct! Masculine 1st declension nouns like μαθητής borrow the genitive singular -ου from the 2nd declension masculine pattern. This is the key signal that tells you the noun is masculine despite living in the 1st declension family. The article confirms it: ὁ μαθητής, not ἡ." },
    { feedback: "If μαθητής were feminine 1st declension, the genitive singular would be -ης (like ἀγάπης), not -ου. The -ου genitive is the masculine tell — it follows the 2nd declension masculine pattern even though μαθητής belongs to the 1st declension family." },
    { feedback: "The 3rd declension is a separate family with consonant stems. μαθητής is a 1st declension noun — its nominative -ης ending and 1st declension case forms confirm this. It is masculine, not belonging to the 3rd declension." },
    { feedback: "-ου is not a marker of neuter gender. Neuter 2nd declension nouns also use -ου in the genitive (like ἔργου), but the ending alone doesn't mark gender — the article does. μαθητοῦ with ὁ = masculine." }
  ],
  kc_adv_cases_4: [
    { feedback: "Nominative plural in the 2nd declension masculine ends in -οι, with no iota subscript. The iota subscript is the exclusive marker of dative singular in 1st and 2nd declension nouns." },
    { feedback: "Genitive singular ends in -ου (2nd decl.) or -ης (1st decl. fem.). Neither has an iota subscript. The iota subscript appears only in the dative singular: -ῳ for masculine/neuter, -ῃ for feminine." },
    { correct: true, feedback: "Correct! The iota subscript is the most reliable dative signal in Greek. Whether you see -ῳ (2nd declension) or -ῃ (1st declension feminine) or -ᾳ (1st declension alpha-stem), the iota subscript means dative singular — every time, no exceptions in these declensions." },
    { feedback: "Accusative plural in the 2nd declension ends in -ους, and in the 1st declension feminine in -ας. Neither uses an iota subscript. The iota subscript is dative singular only." }
  ],
  kc_adv_cases_5: [
    { correct: true, feedback: "Correct! For 3rd declension nouns, always use the genitive singular to find the stem: drop the -ος ending. σαρκός → drop -ος → stem is σαρκ-. All other case endings attach to this stem. This is why Greek lexicons always give the genitive form alongside the nominative." },
    { feedback: "The nominative form (σάρξ) is NOT the stem in the 3rd declension — this is exactly why the nominative alone is insufficient. The stem is found from the genitive, not the nominative. σάρξ → σαρκός → drop -ος → σαρκ-." },
    { feedback: "The full genitive form σαρκός is NOT the stem — you must remove the genitive ending -ος to get the bare stem σαρκ-. The stem is what remains after dropping -ος." },
    { feedback: "The stem is found from the genitive singular, not by manipulating the nominative. σάρξ has ξ as a combined consonant (κ + σ) — the genitive σαρκός reveals the true stem σαρκ-." }
  ],
  kc_adv_adjectives_1: [
    { feedback: "ἀγαθός is the masculine form — it follows the 2nd declension (-ος ending)." },
    { correct: true, feedback: "Correct! ἀγαθή is the feminine form — it follows the 1st declension pattern, just like ἀρχή or ἀγάπη. The stem ἀγαθ- stays the same; only the ending changes to mark feminine gender." },
    { feedback: "ἀγαθόν is the neuter form — also 2nd declension, with the characteristic -ον ending." },
    { feedback: "ἀγαθᾶς is not a real form of ἀγαθός (the feminine genitive singular is ἀγαθῆς, like ἀγάπης) — and it is not the nominative. The nominative feminine is ἀγαθή." }
  ],
  kc_adv_adjectives_2: [
    { feedback: "ὁ ἀγαθὸς λόγος is the first attributive position — article, adjective, noun. Both are attributive, but this is the first pattern." },
    { correct: true, feedback: "Correct! ὁ λόγος ὁ ἀγαθός is the second attributive position — article, noun, then article + adjective. Both patterns mean 'the good word.' The repeated article is the key marker of this position." },
    { feedback: "ὁ λόγος ἀγαθός is predicate position — there is no article immediately before ἀγαθός, so it means 'the word is good,' not 'the good word.'" },
    { feedback: "ἀγαθὸς ὁ λόγος is also predicate position — the adjective is outside the article-noun unit without its own article." }
  ],
  kc_adv_adjectives_3: [
    { feedback: "Attributive position requires an article immediately before the adjective. τὸ ἀγαθόν has an article, but with no noun following, the adjective is functioning as a noun — not attributing to another noun." },
    { feedback: "Predicate adjectives stand in relation to an article-noun unit without their own article. τὸ ἀγαθόν has its own article and no noun — this is substantive use, not predicate." },
    { correct: true, feedback: "Correct! τὸ ἀγαθόν — article + neuter adjective with no noun — is a substantive adjective meaning 'the good thing.' The neuter article τό signals neuter gender; the adjective stands alone as a noun." },
    { feedback: "The article τό marks it as neuter, not feminine. The feminine substantive would be ἡ ἀγαθή ('the good woman/one')." }
  ],
  kc_adv_adjectives_4: [
    { correct: true, feedback: "Correct! In μακάριοι οἱ πτωχοί, μακάριοι is a 2-1-2 adjective in the nominative masculine plural (-οι ending). The article οἱ before πτωχοί is nominative plural masculine — so both adjectives are nominative plural, identifying them as the two parts of a subject-predicate structure: 'the poor [are] blessed.'" },
    { feedback: "πτωχοί is the subject (substantive adjective: 'the poor ones'), and μακάριοι is the predicate adjective. But they agree in case (nominative) because predicate adjectives match the subject's case." },
    { feedback: "Word order in Greek does not determine grammatical agreement — case endings and articles do." },
    { feedback: "πτωχοί ends in -οί which is nominative plural masculine — not genitive. The genitive plural would be πτωχῶν." }
  ],
  kc_adv_adjectives_5: [
    { feedback: "Grammatical gender in Greek is not primarily about biological sex or theological identity — it is a grammatical classification system. πνεῦμα is neuter not because of any statement about the Spirit's nature but because of how Greek grammar works." },
    { correct: true, feedback: "Correct! πνεῦμα is a grammatically neuter noun. Any adjective modifying it must take the neuter form to agree. So ἅγιος (masc.) becomes ἅγιον (neut.) to match πνεῦμα's gender. This is pure grammatical agreement — not a theological statement." },
    { feedback: "The adjective follows the noun's grammatical gender — not the adjective's own declension family. ἅγιος is a 2-1-2 adjective and does have a neuter form: ἅγιον." },
    { feedback: "Position doesn't determine the adjective's form — the noun's gender, case, and number do. ἅγιον is neuter because πνεῦμα is neuter, regardless of where the adjective appears." }
  ],
  kc_adv_conjunctions_1: [
    { feedback: "Postpositive doesn't mean negation — that's οὐ and μή. Postpositive is about position: these words cannot stand first in their clause." },
    { correct: true, feedback: "Correct! 'Postpositive' means these words always appear second (or later) in their clause — never first. This is why you see ὁ δέ, εἶπεν γάρ, and τί οὖν — the conjunction is tucked into second position, with the first word of the clause preceding it." },
    { feedback: "Postpositive words appear in second position within their clause — not necessarily at the sentence end. Many more words can follow them." },
    { feedback: "Postpositive words appear in both independent and dependent clauses. The rule is about position (second), not clause type." }
  ],
  kc_adv_conjunctions_2: [
    { feedback: "ἵνα introduces a subjunctive clause, not an indicative statement of fact. Facts are stated without ἵνα." },
    { correct: true, feedback: "Correct! ἵνα always introduces a purpose or result clause and always takes the subjunctive mood. 'In order that' (purpose) or 'so that' (result). You saw this in John 3:16: ἵνα...μὴ ἀπόληται ἀλλ' ἔχῃ — both verbs (ἀπόληται, ἔχῃ) are subjunctive, following ἵνα." },
    { feedback: "ἵνα uses the subjunctive, not the imperative. Direct commands use the imperative independently without ἵνα." },
    { feedback: "Indirect questions use ὅτι or interrogative pronouns (τίς), not ἵνα. ἵνα specifically signals purpose or result." }
  ],
  kc_adv_conjunctions_3: [
    { feedback: "The tense of the action doesn't determine the negative particle — the mood of the verb does." },
    { feedback: "Future actions can take either negative depending on the mood. An indicative future uses οὐ; a subjunctive future uses μή." },
    { correct: true, feedback: "Correct! μή negates non-indicative verb forms: subjunctive, imperative, infinitive, and participle. οὐ negates indicative verbs. So ἵνα μή (purpose clause, subjunctive) uses μή; οὐ λέγει ('he does not say,' indicative) uses οὐ. This rule has almost no exceptions in the NT." },
    { feedback: "The subject has nothing to do with which negative is used. It's the verb's mood that determines οὐ vs. μή." }
  ],
  kc_adv_conjunctions_4: [
    { feedback: "οὖν draws a conclusion FROM the previous argument — inferential. Contrast is δέ or ἀλλά, not οὖν." },
    { correct: true, feedback: "Correct! οὖν is inferential — 'therefore, then, so.' In Romans 5:1, δικαιωθέντες οὖν ἐκ πίστεως ('therefore, having been justified by faith') uses οὖν to draw a conclusion from chapters 1–4's argument about justification. It's a logical hinge — always ask: what is Paul concluding from what came before?" },
    { feedback: "γάρ signals explanation ('for, because'). οὖν signals conclusion ('therefore, then'). They have different directional logic: γάρ looks backward to explain; οὖν looks backward to conclude." },
    { feedback: "οὖν is a transitional particle — but it signals a conclusion from what came before, not a break from it. When you see οὖν, the argument is building forward, not changing topic." }
  ],
  kc_adv_conjunctions_5: [
    { feedback: "δέ is postpositive (always second), ἀλλά is not. But the main functional difference is strength of contrast, not position." },
    { correct: true, feedback: "Correct! ἀλλά is a strong adversative — a sharp contrast or correction ('but, rather, on the contrary'). δέ is milder — often just a transition ('and, now') or a gentle contrast ('but'). Both can be translated 'but' in English, but ἀλλά signals a more emphatic shift. Not...ἀλλά is the standard correction formula: 'not X, but rather Y.'" },
    { feedback: "Both ἀλλά and δέ appear in main clauses. ἀλλά doesn't specifically introduce subordinate clauses." },
    { feedback: "ἀλλά and δέ are not interchangeable — their strengths of contrast differ meaningfully. Greek uses both precisely; translating both simply as 'but' loses the distinction." }
  ],
  kc_adv_pronouns_1: [
    { feedback: "αὐτός is the masculine nominative singular form — 'he.' The feminine would need a different ending." },
    { correct: true, feedback: "Correct! αὐτή is the feminine nominative singular — 'she.' It follows the 1st declension pattern for the feminine, just like the 2-1-2 adjectives you learned. αὐτός (masc.), αὐτή (fem.), αὐτό (neut.)." },
    { feedback: "αὐτό is the neuter nominative singular — 'it.' Both nominative and accusative neuter forms are αὐτό." },
    { feedback: "αὐτῆς is the genitive feminine singular — 'of her / her (possession).' Not the nominative." }
  ],
  kc_adv_pronouns_2: [
    { feedback: "οὗτος is neuter only when it appears as τοῦτο. The form οὗτος itself is masculine nominative singular." },
    { feedback: "The feminine nominative singular of οὗτος is αὕτη — not οὗτος. The masculine and feminine differ in form." },
    { correct: true, feedback: "Correct! οὗτος is masculine nominative singular — so it refers back to a masculine noun. In Matthew 3:17 it refers back to 'my Son' (υἱός, masculine). The pronoun's gender tracks the antecedent's grammatical gender." },
    { feedback: "While pronouns often agree with nearby subjects, it's the grammatical gender of the antecedent — not its clause position — that determines the pronoun's gender." }
  ],
  kc_adv_pronouns_3: [
    { feedback: "The verb in the relative clause determines the pronoun's CASE — not its gender and number. Gender and number come from the antecedent." },
    { feedback: "The case of the antecedent in the main clause does not determine the relative pronoun's case — the relative pronoun gets its case from its own role inside the relative clause." },
    { correct: true, feedback: "Correct! The relative pronoun gets its gender and number from its antecedent — the noun it refers back to. Its case, however, comes from its grammatical role inside the relative clause (subject = nominative, object = accusative, etc.)." },
    { feedback: "Word order is free in Greek and does not determine the form of a relative pronoun. Gender/number from antecedent, case from role — that's the rule." }
  ],
  kc_adv_pronouns_4: [
    { feedback: "τίς and τις are not distinguished by gender — both have masculine/feminine forms that look the same, and both have neuter forms (τί / τι). The distinction is interrogative vs. indefinite." },
    { correct: true, feedback: "Correct! τίς (with the acute accent on the iota) is interrogative — 'who?' or 'what?' τις (enclitic, no accent or diminished accent) is indefinite — 'someone,' 'something,' 'a certain.' The accent is everything." },
    { feedback: "τίς and τις are not distinguished by number. Both have singular and plural forms. The distinction is interrogative vs. indefinite, marked by the accent." },
    { feedback: "Both τίς and τις are pronouns (or adjectives). Neither is a conjunction. The distinction is the accent, which marks interrogative vs. indefinite meaning." }
  ],
  kc_adv_pronouns_5: [
    { feedback: "Greek uses grammatical gender for agreement, not theological category. The masculine ἐκεῖνος here agrees with παράκλητος — a grammatical decision, not a theological statement about the Spirit's personhood." },
    { correct: true, feedback: "Correct! In John 14:26, ἐκεῖνος is masculine because it primarily agrees with παράκλητος (masculine noun), even though the Holy Spirit is also identified as τὸ πνεῦμα (neuter). Greek pronouns track the grammatical gender of the antecedent — and when two antecedents are in apposition, the pronoun can agree with either. Here the masculine emphasizes the Counselor's personal agency." },
    { feedback: "ἐκεῖνος does refer to the Holy Spirit — the whole verse identifies the παράκλητος as τὸ πνεῦμα τὸ ἅγιον. The masculine agreement is a grammatical feature, not a denial of the identification." },
    { feedback: "While the masculine pronoun is consistent with the Spirit's personal nature, the grammatical reason is agreement with παράκλητος. Greek grammar here doesn't itself make a theological argument — it follows agreement rules." }
  ],
  kc_adv_howToRead_1: [
    { feedback: "The accusative is governed by εἰς (into/toward) — not ἐν. These two are frequently confused: ἐν + dative = 'in' (location), εἰς + accusative = 'into' (direction). They are not interchangeable." },
    { feedback: "The genitive is governed by ἐκ (out of) and ἀπό (from) — not ἐν. ἐν expresses location inside something, which matches the dative case." },
    { correct: true, feedback: "Correct! ἐν always takes the dative — without exception. ἐν ἀρχῇ (John 1:1), ἐν Χριστῷ (in Christ), ἐν τῷ κόσμῳ (in the world) — every occurrence of ἐν in the NT is followed by the dative. The iota subscript on the noun is your confirmation signal." },
    { feedback: "No preposition in Greek governs the nominative. The nominative is for subjects only. Prepositions govern genitive, dative, or accusative." }
  ],
  kc_adv_howToRead_2: [
    { feedback: "Nominative plural articles are οἱ (masculine) and αἱ (feminine) — not τῶν. τῶν always signals the genitive, not the nominative." },
    { feedback: "Dative singular articles are τῷ and τῇ — both have the iota subscript. τῶν has no iota subscript and is plural, not singular." },
    { correct: true, feedback: "Correct! τῶν is the genitive plural article for all genders. Whenever you see τῶν before a noun, you know immediately: genitive plural, regardless of the noun's declension or gender. τῶν ἀνθρώπων (of the people), τῶν ἔργων (of the works), τῶν ἐκκλησιῶν (of the churches) — all genitive plural, all signaled by τῶν." },
    { feedback: "Accusative plural articles are τούς (masculine) and τάς (feminine) — not τῶν. τῶν is specifically and exclusively the genitive plural article." }
  ],
  kc_adv_howToRead_3: [
    { feedback: "Word order does not determine subject vs. predicate in Greek — case endings and articles do. Greek word order signals emphasis, not grammatical function. θεός appears first for emphasis, but that does not make it the subject." },
    { correct: true, feedback: "Correct! The article is the key. ὁ marks nominative masculine singular — so ὁ λόγος is the grammatical subject. θεός has no article, which is part of why it functions as a predicate nominative here. The article-first reading strategy gives you the answer instantly: find ὁ, and you've found the subject." },
    { feedback: "Theological importance has nothing to do with grammatical function. Greek grammar is determined by endings and articles — not by the weight of the words theologically. ὁ identifies the subject regardless of what word it precedes." },
    { feedback: "This overstates the case. An anarthrous noun can be a subject in Greek — what matters is context and verb agreement. The reason ὁ λόγος is the subject here is specifically because it carries the nominative article ὁ, not because θεός without an article is always a predicate." }
  ],
  kc_adv_howToRead_4: [
    { feedback: "Both τόν articles mark accusative masculine singular — the same case and role. They are not marking two different grammatical roles; they are marking one noun (υἱόν) and one adjective (μονογενῆ) that agree with each other." },
    { correct: true, feedback: "Correct! When an adjective has its own article that matches the noun's article in case, gender, and number, it is agreeing with the noun — describing it. τὸν υἱὸν τὸν μονογενῆ = 'the Son, the unique/only one' → 'his only/one-of-a-kind Son.' This emphatic pattern (article–noun–article–adjective) is John's way of highlighting the adjective." },
    { feedback: "There is one Son being referred to, not two. The repeated article links adjective to noun — it does not introduce a second entity. This is a Greek stylistic device for emphasis, not for listing multiple referents." },
    { feedback: "Both articles are τόν — accusative, not genitive. Genitive articles are τοῦ/τῆς/τῶν. τόν marks accusative masculine singular both times." }
  ],
  kc_adv_howToRead_5: [
    { feedback: "οὖν is a conjunction/particle — not a case-marked noun or pronoun. Accusative case marks nouns and pronouns that function as direct objects. οὖν has no case; it signals logical relationship between clauses." },
    { correct: true, feedback: "Correct! οὖν is a postpositive conjunction meaning 'therefore / so / then.' It appears second in its clause (after Δικαιωθέντες) because postpositive particles cannot stand first — the rule you learned in Lesson 9. Seeing οὖν tells you immediately: Paul is drawing a conclusion. Ask yourself what he just argued in Romans 1–4, and then this conclusion (peace with God through Christ) lands with its full logical weight." },
    { feedback: "οὖν is a conjunction, not an adverb modifying a participle. It operates at the clause level — connecting this sentence to the prior argument — not at the word level modifying Δικαιωθέντες." },
    { feedback: "Greek prepositions are standalone words (ἐν, εἰς, ἐκ, πρός, διά, etc.) and govern noun phrases. οὖν is a conjunction that connects clauses — it signals argument direction, not spatial or relational meaning. The preposition in this clause is ἐκ, not οὖν." }
  ],
  kc_adv_prepositions_1: [
    { feedback: "ἐν never takes the genitive. Genitive prepositions include ἐκ (out of) and ἀπό (from). ἐν governs one case only — no exceptions in the NT." },
    { feedback: "ἐν never takes the accusative. Accusative prepositions include εἰς (into/toward) and πρός (to/toward). ἐν always signals location or sphere." },
    { correct: true, feedback: "Correct! ἐν always and only governs the dative — without a single exception in the entire NT. ἐν ἀρχῇ (John 1:1), ἐν Χριστῷ (in Christ), ἐν τῷ πνεύματι (in the Spirit) — every occurrence is dative. The iota subscript on a noun or article is often your visual confirmation." },
    { feedback: "No preposition in Greek governs the nominative. The nominative is for subjects only. Prepositions govern genitive, dative, or accusative." }
  ],
  kc_adv_prepositions_2: [
    { feedback: "That's the meaning of διά + genitive — δι᾽ αὐτοῦ means 'through him' (agency or means). When διά takes the accusative, the meaning shifts entirely to reason or cause." },
    { correct: true, feedback: "Correct! When διά takes the accusative, it shifts from agency/means ('through') to reason/cause ('because of'). διὰ τοῦτο is one of the most common prepositional phrases in the NT — Paul uses it frequently to draw inferences. The pronoun τοῦτο (accusative neuter singular) is your signal that διά is expressing reason here." },
    { feedback: "That's μετά + genitive — μετὰ αὐτοῦ = 'with him.' διά does not mean 'with' in any case." },
    { feedback: "That's κατά + genitive — καθ᾽ ἡμῶν = 'against us.' διά + accusative specifically means 'because of' or 'on account of.'" }
  ],
  kc_adv_prepositions_3: [
    { feedback: "The verb ἦν (was) is intransitive — it does not take a direct object. τὸν θεόν is accusative not as a direct object but because πρός governs the accusative. The preposition, not the verb, determines the case here." },
    { correct: true, feedback: "Correct! πρός + accusative expresses direction toward or relational nearness. In John 1:1, πρὸς τὸν θεόν describes the Word's face-to-face relationship with God — a relational proximity, not mere location. The accusative article τόν confirms that πρός is governing this phrase in its 'with/toward' sense." },
    { feedback: "κατά + accusative means 'according to' — a completely different preposition with a different meaning. πρός expresses direction and relational nearness, not standard or norm." },
    { feedback: "τόν is the accusative masculine singular article — not genitive. Genitive articles are τοῦ (masculine/neuter) and τῆς (feminine). τόν unambiguously marks accusative masculine singular." }
  ],
  kc_adv_prepositions_4: [
    { feedback: "That's ὑπό + accusative — ὑπὸ νόμον means 'under law' (physical or metaphorical location). But with the genitive, ὑπό shifts to agency. The case change completely changes the meaning." },
    { correct: true, feedback: "Correct! ὑπό + genitive marks the agent of a passive verb — the one actually performing the action. ὑπὸ τοῦ θεοῦ = 'by God'; ὑπὸ τοῦ πνεύματος = 'by the Spirit.' Whenever you see a passive verb followed by ὑπό + genitive, you've found who is doing the action behind the passive construction." },
    { feedback: "Motion toward is εἰς + accusative. ὑπό + genitive specifically identifies the agent behind a passive verb — not direction of movement." },
    { feedback: "Separation from a source is ἐκ or ἀπό + genitive. ὑπό + genitive has a distinct and specific role: it marks the agent of a passive verb construction." }
  ],
  kc_adv_prepositions_5: [
    { feedback: "ἐκ does require the genitive, so seeing it tells you what case to expect — but ἐκ itself is not in any case. It's the article τοῦ that actually marks the genitive in this phrase. Train yourself to reach for the article first." },
    { correct: true, feedback: "Correct! τοῦ is the genitive singular article for masculine and neuter nouns — it signals genitive instantly, before you even process the noun. In ἐκ τοῦ θεοῦ, τοῦ tells you: genitive, masculine or neuter, singular. The noun ending -οῦ on θεοῦ confirms it, but τοῦ is the fastest signal available to you." },
    { feedback: "θεοῦ does confirm the genitive through its -οῦ ending — but it's the slower signal. The article τοῦ comes first in the phrase and locks in the case before you process the noun. Always read the article first." },
    { feedback: "You only need one signal to confirm the case, and τοῦ is faster because it appears before the noun. The article is always the primary case marker — the noun ending is confirmation, not discovery." }
  ]
};

const ADV_QUIZ_DATA = {
  adv_history: {
    title: "NT Greek Overview",
    passMark: 5,
    questions: [
      {
        text: "What does the Greek word κοινή mean?",
        options: ["Sacred", "Common", "Written", "Ancient"],
        correct: 1
      },
      {
        text: "Who was primarily responsible for spreading Greek across the ancient world?",
        options: ["Julius Caesar", "Ptolemy II Philadelphus", "Alexander the Great", "The Apostle Paul"],
        correct: 2
      },
      {
        text: "The Septuagint (LXX) is best described as:",
        options: ["The original Hebrew Old Testament", "A Greek translation of the Old Testament", "A Greek commentary on the Torah", "Paul's collection of OT quotations"],
        correct: 1
      },
      {
        text: "Approximately how many Greek NT manuscripts exist today?",
        options: ["About 250", "About 1,800", "About 3,000", "Over 5,800"],
        correct: 3
      },
      {
        text: "In Greek, what primarily determines whether a word is the subject or object of a sentence?",
        options: ["Its ending (inflection)", "Its position in the sentence", "Whether it is capitalized", "The word that precedes it"],
        correct: 0
      },
      {
        text: "What is the approximate date of Papyrus P52 — the oldest known NT manuscript fragment?",
        options: ["About 300 AD", "About 250 AD", "About 100–150 AD", "About 50 AD"],
        correct: 2
      },
      {
        text: "According to Mounce, what is the most important foundation for learning to read biblical Greek?",
        options: ["Mastering grammar rules before reading", "Building vocabulary from the most frequent NT words", "Learning to write Greek by hand first", "Studying Classical Greek before Koine"],
        correct: 1
      }
    ]
  },
  adv_alphabet: {
    title: "The Greek Alphabet",
    passMark: 5,
    questions: [
      {
        text: "How many letters are in the Greek alphabet?",
        options: ["22", "24", "26", "28"],
        correct: 1
      },
      {
        text: "Which two Greek vowels are ALWAYS long and can never be short?",
        options: ["α and ι", "ε and ο", "η and ω", "υ and ο"],
        correct: 2
      },
      {
        text: "Where is the final form of sigma (ς) always used?",
        options: ["At the beginning of a word", "After any vowel in a word", "At the end of a word", "Only in proper names"],
        correct: 2
      },
      {
        text: "What does a rough breathing mark (῾) placed over an initial vowel indicate?",
        options: ["The vowel is long", "An 'h' sound before the vowel", "A circumflex accent on the syllable", "The word is a question"],
        correct: 1
      },
      {
        text: "Which Greek letter looks exactly like an English 'P' but makes an 'r' sound?",
        options: ["Π π (pi)", "Ρ ρ (rho)", "Φ φ (phi)", "Β β (beta)"],
        correct: 1
      },
      {
        text: "What two consonant sounds does the double letter ξ (xi) represent?",
        options: ["π + σ (ps)", "κ + σ (ks)", "δ + σ (ds)", "τ + σ (ts)"],
        correct: 1
      },
      {
        text: "What does the iota subscript (ᾳ, ῃ, ῳ) primarily serve to indicate?",
        options: ["That the vowel is always pronounced long", "That the syllable carries a rough breathing", "A grammatical distinction that became silent in pronunciation", "That the word ends a sentence"],
        correct: 2
      }
    ]
  },
  adv_pronunciation: {
    title: "Syllables, Accents & Pronunciation",
    passMark: 5,
    questions: [
      {
        text: "How many syllables does the word ἀπόστολος (apostle) have?",
        options: ["2", "3", "4", "5"],
        correct: 2
      },
      {
        text: "What did Greek accent marks originally indicate in the ancient language?",
        options: ["Stress on a syllable", "Musical pitch (rise/fall)", "Vowel length", "Part of speech"],
        correct: 1
      },
      {
        text: "Which accent mark can ONLY appear on a long vowel or diphthong?",
        options: ["Acute (´)", "Grave (`)", "Circumflex (~)", "Either acute or grave"],
        correct: 2
      },
      {
        text: "Greek finite verbs follow which accent rule?",
        options: ["Persistent — stays on the same syllable as the dictionary form", "Recessive — moves as far back from the end as rules allow", "Always accent the ultima", "Always use the circumflex"],
        correct: 1
      },
      {
        text: "What happens to an acute accent on the ultima when the next word immediately follows?",
        options: ["It becomes a circumflex", "It disappears entirely", "It becomes a grave", "It shifts to the penult"],
        correct: 2
      },
      {
        text: "Why is Erasmian pronunciation used in most Greek textbooks?",
        options: ["It matches how Koine Greek sounded in the 1st century", "It keeps letter sounds distinct that have merged in modern Greek", "It is identical to modern Greek", "It requires no knowledge of accent rules"],
        correct: 1
      },
      {
        text: "What does elision (marked by an apostrophe) indicate in a Greek text?",
        options: ["A vowel has been lengthened before a consonant cluster", "A final short vowel was dropped before a word beginning with a vowel", "The word is a quotation from the Septuagint", "The accent has shifted to the ultima"],
        correct: 1
      }
    ]
  },
  adv_nouns: {
    title: "The Greek Noun System",
    passMark: 7,
    questions: [
      {
        text: "Greek nouns change their endings to show grammatical function. This system is called:",
        options: ["Conjugation", "Inflection (declension)", "Elision", "Agreement"],
        correct: 1
      },
      {
        text: "The word τέκνον (child) is grammatically neuter. What does this tell us about the child's biological sex?",
        options: ["The child is male", "The child is female", "The child is neither male nor female", "Nothing — grammatical gender is a classification system, not a statement about biology"],
        correct: 3
      },
      {
        text: "Which case marks the subject of a Greek verb?",
        options: ["Accusative", "Genitive", "Nominative", "Dative"],
        correct: 2
      },
      {
        text: "Which case marks the direct object of a Greek verb?",
        options: ["Nominative", "Genitive", "Vocative", "Accusative"],
        correct: 3
      },
      {
        text: "The phrase τοῦ θεοῦ uses the genitive case. How is this typically translated?",
        options: ["To God", "O God!", "Of God", "By God"],
        correct: 2
      },
      {
        text: "In ἡ ἀγάπη τοῦ Χριστοῦ, the genitive τοῦ Χριστοῦ could mean 'Christ loves us' (subjective) OR 'we love Christ' (objective). What resolves the ambiguity?",
        options: ["The accent on Χριστοῦ", "The article ἡ", "Context and theology — the Greek form is identical for both meanings", "The word order"],
        correct: 2
      },
      {
        text: "In χάριτί ἐστε σεσῳσμένοι (Eph 2:8), the dative χάριτι answers the question 'saved HOW?' — making it which type of dative?",
        options: ["Indirect object dative", "Dative of means/instrument", "Locative dative (sphere)", "Dative of possession"],
        correct: 1
      },
      {
        text: "The Greek article ὁ, ἡ, τό must agree with its noun in how many categories?",
        options: ["One (case only)", "Two (case and number)", "Three (gender, case, and number)", "Four (gender, case, number, and declension)"],
        correct: 2
      },
      {
        text: "In John 1:1c, θεὸς ἦν ὁ λόγος — θεός is an anarthrous predicate nominative placed before the verb. What does this grammatical construction primarily emphasize?",
        options: ["That the Word is a lesser, secondary god", "The quality or nature of the subject (what kind of being the Word is)", "That the article was accidentally omitted", "That the Word and the Father are the exact same person"],
        correct: 1
      },
      {
        text: "The 1st declension is primarily associated with which grammatical gender?",
        options: ["Masculine", "Feminine", "Neuter", "All three equally"],
        correct: 1
      },
      {
        text: "In Greek, a neuter plural subject takes what form of the verb?",
        options: ["A plural verb, matching the plural subject", "A singular verb — neuter plurals are treated as collectives", "No verb — neuter plural sentences use verbless constructions", "A dual verb form"],
        correct: 1
      },
      {
        text: "When you encounter the article τῶν before a noun, what do you immediately know about that noun?",
        options: ["It is nominative plural, any gender", "It is genitive plural, any gender", "It is dative singular, masculine or neuter", "It is accusative plural, masculine"],
        correct: 1
      }
    ]
  },
  adv_cases: {
    title: "Case Endings",
    passMark: 7,
    questions: [
      {
        text: "What is the grammatical function of the nominative case?",
        options: ["Direct object of the verb", "Subject of the verb", "Possession or relationship", "Indirect object"],
        correct: 1
      },
      {
        text: "The ending -ου on a 2nd declension masculine noun signals which case and number?",
        options: ["Nominative singular", "Accusative singular", "Genitive singular", "Dative plural"],
        correct: 2
      },
      {
        text: "What visual feature always signals the dative singular in 1st and 2nd declension nouns?",
        options: ["A circumflex accent on the ultima", "An iota subscript beneath the vowel", "A rough breathing mark", "A sigma at the end of the word"],
        correct: 1
      },
      {
        text: "In the 2nd declension neuter, which two cases always share identical forms?",
        options: ["Nominative and genitive", "Genitive and dative", "Nominative and accusative", "Dative and accusative"],
        correct: 2
      },
      {
        text: "The noun μαθητής (disciple) is 1st declension, yet its genitive singular is μαθητοῦ (not μαθητῆς). What does this tell you?",
        options: ["It is a masculine noun — 1st declension masculine nouns borrow the -ου genitive from the 2nd declension", "It is a neuter noun with irregular genitive", "It is actually a 2nd declension noun in disguise", "The ending -ου here is a 1st declension feminine genitive variant"],
        correct: 0
      },
      {
        text: "What does a circumflex accent on the ultima -ων signal?",
        options: ["Nominative singular neuter", "Dative plural", "Genitive plural", "Accusative plural masculine"],
        correct: 2
      },
      {
        text: "How do you find the stem of a 3rd declension noun?",
        options: ["Take the nominative singular form as-is", "Drop the -ος ending from the genitive singular", "Drop the final consonant from the nominative", "Use the accusative singular form"],
        correct: 1
      },
      {
        text: "In the phrase τὸν λόγον, the accusative article τόν and ending -ον tell you the noun is:",
        options: ["The subject of the sentence", "In a genitive relationship with another noun", "The direct object of the verb", "An indirect object"],
        correct: 2
      },
      {
        text: "You encounter the word form ἀγάπαις. The ending -αις identifies this as:",
        options: ["Accusative plural", "Genitive plural", "Dative plural", "Nominative plural"],
        correct: 2
      },
      {
        text: "In John 3:16, τὸν υἱὸν τὸν μονογενῆ — the repeated article τόν marks both words as accusative masculine singular. Why does this matter for reading?",
        options: ["It tells us μονογενῆ is the subject of the sentence", "It confirms that μονογενῆ agrees with υἱόν — 'only' describes 'Son', not some other word", "It signals a dative of reference", "It indicates a vocative — God is being addressed"],
        correct: 1
      }
    ]
  },
  adv_prepositions: {
    title: "Prepositions",
    passMark: 7,
    questions: [
      {
        text: "Which case does ἐν always govern — without exception?",
        options: ["Genitive", "Accusative", "Dative", "Nominative"],
        correct: 2
      },
      {
        text: "εἰς + accusative primarily signals...",
        options: ["Location within (in / by)", "Motion toward or into; purpose", "Source or separation (out of)", "Agent of a passive verb"],
        correct: 1
      },
      {
        text: "διά + genitive means ___; but διά + accusative means ___.",
        options: ["through / by means of ... because of / on account of", "because of ... through / by means of", "with ... after", "against ... according to"],
        correct: 0
      },
      {
        text: "In John 1:1 — πρὸς τὸν θεόν — which case does πρός govern?",
        options: ["Genitive", "Dative", "Nominative", "Accusative"],
        correct: 3
      },
      {
        text: "ὑπό + genitive marks what grammatical relationship?",
        options: ["Physical location underneath something", "The agent performing the action in a passive construction", "Motion toward a destination", "Source or point of origin"],
        correct: 1
      },
      {
        text: "ἐκ τοῦ θεοῦ — what does this phrase mean?",
        options: ["Into God", "With God", "Out of God / from God", "According to God"],
        correct: 2
      },
      {
        text: "Which of these prepositions takes ONLY the dative case?",
        options: ["διά", "κατά", "ἐν", "μετά"],
        correct: 2
      },
      {
        text: "μετά + genitive means ___; but μετά + accusative means ___.",
        options: ["with (accompaniment) ... after (time/sequence)", "after ... with", "against ... through", "through ... with"],
        correct: 0
      },
      {
        text: "κατά + accusative most commonly means...",
        options: ["Against", "According to / throughout", "Through / by means of", "Out of / from"],
        correct: 1
      },
      {
        text: "In ἐκ πίστεως (Romans 1:17), what does the genitive after ἐκ signal?",
        options: ["Direction — faith is the destination", "Agent — faith is performing an action", "Source — 'out of' or 'from' faith", "Means — the same as 'through faith'"],
        correct: 2
      }
    ]
  },
  adv_conjunctions: {
    title: "Conjunctions & Particles",
    passMark: 7,
    questions: [
      {
        text: "What does γάρ primarily signal in a Greek sentence?",
        options: ["A contrast with the preceding clause", "An explanation or reason — 'for, because'", "A conclusion drawn from the previous argument", "A purpose or result clause using the subjunctive"],
        correct: 1
      },
      {
        text: "Which group of conjunctions is 'postpositive' — meaning they never appear first in their clause?",
        options: ["καί and ἀλλά", "δέ, γάρ, and οὖν", "ὅτι and ἵνα", "εἰ and ἐάν"],
        correct: 1
      },
      {
        text: "ἵνα followed by a verb introduces what kind of clause?",
        options: ["A completed past action in the indicative", "A purpose or result clause using the subjunctive", "A conditional sentence using the imperative", "An indirect question"],
        correct: 1
      },
      {
        text: "ὅτι can mean two different things depending on context. Which pair is correct?",
        options: ["'who' (relative) / 'that' (indirect statement)", "'that' (indirect statement after verbs of saying/knowing) / 'because' (explaining the preceding clause)", "'if' (condition) / 'when' (time clause)", "'therefore' / 'however'"],
        correct: 1
      },
      {
        text: "οὐ μή together create what kind of negation?",
        options: ["Simple past negation", "Emphatic negation — 'absolutely not, never'", "Conditional negation only", "A negated purpose clause"],
        correct: 1
      },
      {
        text: "In the μέν...δέ construction, what does it communicate?",
        options: ["Both items are identical in meaning", "'On the one hand...on the other hand' — a contrast or balance between two things", "The first item is more important than the second", "The first item is hypothetical; the second is real"],
        correct: 1
      },
      {
        text: "When you see ὁ δέ or αὐτὸς δέ at the start of a clause, what does δέ tell you?",
        options: ["The article is functioning as a relative pronoun", "A new development or mild contrast is beginning", "The noun is in predicate position", "The pronoun refers to a very distant antecedent"],
        correct: 1
      },
      {
        text: "ἀλλά signals a...",
        options: ["Mild transition or simple addition", "Strong contrast or correction — 'but, rather, on the contrary'", "Explanation of the previous clause", "Conclusion drawn from the preceding argument"],
        correct: 1
      },
      {
        text: "In John 3:16 — ἵνα...μὴ ἀπόληται — why is μή used rather than οὐ?",
        options: ["Because the action is set in the past", "Because ἀπόληται is a subjunctive verb, and μή negates non-indicative moods", "Because the sentence is phrased as a question", "Because μή is always required in purpose clauses regardless of mood"],
        correct: 1
      },
      {
        text: "In Ephesians 2:4 — ὁ δὲ θεός — after verses describing human sinfulness, what does δέ signal?",
        options: ["A smooth continuation of the argument about sin", "A mild contrast or new development — 'But God...' turning from human condition to divine action", "An explanation of why humans sin", "A conclusion Paul draws from the preceding argument"],
        correct: 1
      }
    ]
  },
  adv_pronouns: {
    title: "Pronouns",
    passMark: 7,
    questions: [
      {
        text: "A Greek pronoun's CASE is determined by...",
        options: ["The gender of its antecedent noun", "Its own grammatical role in the sentence (subject, object, etc.)", "The gender and number of its antecedent", "The tense of the main verb in the clause"],
        correct: 1
      },
      {
        text: "αὐτός can be used in three distinct ways. Which of these is NOT one of them?",
        options: ["Personal pronoun — he/she/it", "Intensive pronoun — himself/herself/itself", "'The same' — when used in attributive position", "Relative pronoun — who/which/that"],
        correct: 3
      },
      {
        text: "In αὐτοῦ, what does the genitive case tell you about this pronoun's role?",
        options: ["It is the subject of the clause", "It expresses possession — 'his / her / its'", "It is the direct object of the verb", "It marks the indirect object"],
        correct: 1
      },
      {
        text: "οὗτος means ___ and ἐκεῖνος means ___.",
        options: ["this (near) / that (distant or prior)", "that (distant) / this (near)", "he / she", "the same / another"],
        correct: 0
      },
      {
        text: "The phrase διὰ τοῦτο appears throughout the NT. What does it mean?",
        options: ["Through this one", "Because of this / for this reason", "In this place", "After this time"],
        correct: 1
      },
      {
        text: "In a relative clause, what determines which form of ὅς/ἥ/ὅ to use?",
        options: ["The verb form in the relative clause", "The case of the noun in the main clause", "Gender and number from the antecedent; case from the relative clause's own structure", "The position of the relative clause in the sentence"],
        correct: 2
      },
      {
        text: "What is the key difference between τίς (accented) and τις (unaccented)?",
        options: ["τίς is masculine, τις is feminine", "τίς is interrogative ('who?/what?'), τις is indefinite ('someone/something')", "τίς is singular, τις is plural", "τίς is a pronoun, τις is an adjective"],
        correct: 1
      },
      {
        text: "In John 1:2 — οὗτος ἦν ἐν ἀρχῇ πρὸς τὸν θεόν — what does οὗτος refer back to?",
        options: ["τὸν θεόν in the same clause", "ὁ λόγος from John 1:1", "ἀρχή (the beginning)", "The author John himself"],
        correct: 1
      },
      {
        text: "ἡμεῖς is the plural form of which pronoun?",
        options: ["αὐτός", "σύ", "ἐγώ", "οὗτος"],
        correct: 2
      },
      {
        text: "In 1 John 4:10 — αὐτὸς ἠγάπησεν ἡμᾶς — αὐτός appears alongside the verb even though the verb's ending already implies a subject. What is this use of αὐτός called?",
        options: ["Demonstrative use — pointing to a distant referent", "Intensive use — 'he himself loved us,' emphasizing the subject", "Relative use — introducing a relative clause", "Reflexive use — 'he loved himself'"],
        correct: 1
      }
    ]
  },
  adv_adjectives: {
    title: "Adjectives",
    passMark: 7,
    questions: [
      {
        text: "A Greek adjective must agree with its noun in which three ways?",
        options: ["Tense, voice, and mood", "Gender, case, and number", "Person, number, and gender", "Declension, stem, and ending"],
        correct: 1
      },
      {
        text: "In the 2-1-2 adjective pattern, which declension does the feminine form follow?",
        options: ["2nd declension", "3rd declension", "1st declension", "It varies depending on the adjective"],
        correct: 2
      },
      {
        text: "ὁ ἀγαθὸς λόγος — what position is this adjective in?",
        options: ["Predicate position", "Substantive position", "First attributive position", "Second attributive position"],
        correct: 2
      },
      {
        text: "ὁ λόγος ὁ ἀγαθός — what is this pattern called?",
        options: ["Predicate position", "Substantive position", "First attributive position", "Second attributive position"],
        correct: 3
      },
      {
        text: "ὁ λόγος ἀγαθός — what does this construction communicate?",
        options: ["'The good word' — adjective describing the noun", "'The word is good' — adjective making a predicate statement", "'A certain good word' — indefinite attribution", "'The word of goodness' — genitive relationship"],
        correct: 1
      },
      {
        text: "What is a substantive adjective?",
        options: ["An adjective with no ending at all", "An adjective placed after the main verb", "An adjective with an article but no noun — functioning as a noun itself", "An adjective that modifies a verb instead of a noun"],
        correct: 2
      },
      {
        text: "In the Beatitude μακάριοι οἱ πτωχοί, οἱ πτωχοί means...",
        options: ["'the poverty' — an abstract noun", "'the poor ones' — substantive adjective serving as the subject", "'of the poor' — genitive relationship", "'to the poor' — dative indirect object"],
        correct: 1
      },
      {
        text: "In τὸν υἱὸν τὸν μονογενῆ (John 3:16), what confirms that μονογενῆ agrees with υἱόν?",
        options: ["Both words end in the same consonant", "Both carry the accusative masculine singular article τόν", "μονογενῆ always follows υἱόν in the NT", "The verb ἔδωκεν links them together"],
        correct: 1
      },
      {
        text: "The adjective πᾶς, πᾶσα, πᾶν (all, every) is unusual because...",
        options: ["It never changes form regardless of the noun", "Its masculine and neuter forms use 3rd declension endings", "It only appears in predicate position in the NT", "It cannot be used as a substantive adjective"],
        correct: 1
      },
      {
        text: "ἅγιον πνεῦμα — why is ἅγιον in the neuter form?",
        options: ["Because πνεῦμα refers to something invisible and spiritual", "Because all abstract nouns take neuter adjectives in Greek", "Because πνεῦμα is a grammatically neuter noun — the adjective must match its gender", "Because ἅγιος has no masculine form"],
        correct: 2
      }
    ]
  },
  adv_howToRead: {
    title: "How to Read Greek",
    passMark: 7,
    questions: [
      {
        text: "The preposition ἐν always takes which case?",
        options: ["Accusative", "Genitive", "Dative", "Nominative"],
        correct: 2
      },
      {
        text: "In Romans 5:1, Paul writes διὰ τοῦ κυρίου ἡμῶν. ἡμῶν is the genitive plural of ἐγώ (I). What does ἡμῶν mean in this phrase?",
        options: ["Of him / his", "Of us / our", "Of them / their", "Of you (singular) / your"],
        correct: 1
      },
      {
        text: "When you see τῶν before a noun, what do you immediately know?",
        options: ["The noun is nominative plural — it is the subject", "The noun is dative singular — it is the indirect object", "The noun is genitive plural — it expresses possession or relationship", "The noun is accusative plural — it is the direct object"],
        correct: 2
      },
      {
        text: "In ἐν ἀρχῇ (John 1:1), the iota subscript on ἀρχῇ confirms it is dative singular. What does the full phrase mean?",
        options: ["From the beginning", "After the beginning", "In the beginning", "Before the beginning"],
        correct: 2
      },
      {
        text: "John 3:16 begins: Οὕτως γὰρ ἠγάπησεν... γάρ appears as the second word in the clause. What does this signal?",
        options: ["γάρ introduces a purpose clause — the goal of God's love", "γάρ is a backward-pointing conjunction signaling explanation — this verse gives the reason for what John said in 3:14–15", "γάρ marks a strong contrast — God's love is being set against something opposed to it", "γάρ signals a logical conclusion drawn from the argument before"],
        correct: 1
      },
      {
        text: "In John 1:1c, how do you identify ὁ λόγος as the subject and not θεός?",
        options: ["Because θεός appears first, making it the predicate by Greek word order rules", "Because ὁ marks nominative masculine singular — the article identifies the grammatical subject", "Because λόγος is a more theologically significant word in John's Gospel", "Because θεός is always a predicate nominative when it lacks an article"],
        correct: 1
      },
      {
        text: "According to the nine-step reading strategy in this lesson, what is the very first step when reading a Greek sentence?",
        options: ["Scan for articles — they anchor the noun phrase structure", "Read the conjunctions first — γάρ, οὖν, δέ, ἀλλά tell you how the sentence connects to the surrounding argument", "Find the main verb and look it up in an interlinear", "Identify all genitive relationships before anything else"],
        correct: 1
      },
      {
        text: "In John 3:16, τὸν υἱὸν τὸν μονογενῆ — what does the repeated accusative article τόν tell you?",
        options: ["There are two different sons being referred to", "μονογενῆ agrees with υἱόν in case, gender, and number — the adjective describes the noun", "Both words are genitives — τόν here marks possession", "The repetition is a scribal error — only one article is needed"],
        correct: 1
      },
      {
        text: "You encounter a verb form you don't recognize in a Greek sentence. According to this lesson's strategy, what should you do?",
        options: ["Stop — you cannot proceed without fully parsing every verb", "Look it up using an interlinear or parsing tool, then handle the noun phrases with what you know", "Skip the verb and translate only the noun phrases", "Assume it is present tense active indicative"],
        correct: 1
      },
      {
        text: "The NT verb form γέγραπται appears in every OT quotation formula. Based on the recognition table in this lesson, what does it mean?",
        options: ["He wrote", "It will be written", "It stands written (it has been written)", "They wrote"],
        correct: 2
      }
    ]
  }
};
