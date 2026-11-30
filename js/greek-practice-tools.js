// Greek practice tools: vocab flashcards and tests, case and verb ending tests, word stats and progress.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

function getChapters() {
  return [...new Set(VOCAB
    .map(w => w.chapter)
    .filter(ch => ch !== undefined)
  )].sort((a, b) => a - b);
}

function buildChapterCheckboxes(containerId, name) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";

  getChapters().forEach((chapter, index) => {
    const displayChapter = index + 1;
    const label = document.createElement("label");

    label.innerHTML = `
      <input type="checkbox" name="${name}" value="${chapter}" />
      ${displayChapter}
    `;

    const input = label.querySelector("input");

    if (input.checked) label.classList.add("selected");

    input.addEventListener("change", () => {
      label.classList.toggle("selected", input.checked);
    });

    container.appendChild(label);
  });
}

function getSelectedChapters(name) {
  return [...document.querySelectorAll(`input[name="${name}"]:checked`)]
    .map(input => Number(input.value));
}

function setAllChapters(name, checked) {
  const inputs = document.querySelectorAll(`input[name="${name}"]`);

  inputs.forEach(input => {
    input.checked = checked;

    const label = input.closest("label");
    if (label) {
      label.classList.toggle("selected", checked);
    }
  });
}

function setTestMode(mode) {
  currentTestMode = mode;
  ["vocab", "cases", "verbs"].forEach(key => {
    const tabId = `testTab${key.charAt(0).toUpperCase() + key.slice(1)}`;
    document.getElementById(tabId)?.classList.toggle("active", key === mode);
    document.getElementById(`${key}TestPanel`)?.classList.toggle("active", key === mode);
  });
  document.querySelector("#testMenu .nav-bar .icon-btn[onclick='showKnownWordsModal()']")?.classList.toggle("hidden", mode !== "vocab");
  if (mode === "verbs") buildVerbParadigmLessonList();
}

function _lessonCompleteForWarning(kind, lessonId) {
  if (kind === "case") return completedLessons.cases === true || completedAdvancedLessons.adv_cases === true;
  if (kind === "verbBasic") return typeof completedVerbBasicLessons !== "undefined" && completedVerbBasicLessons[lessonId] === true;
  if (kind === "verbAdv") return typeof completedVerbAdvancedLessons !== "undefined" && completedVerbAdvancedLessons[lessonId] === true;
  return true;
}

function _showUnfinishedLessonModal({ lessonName, track, lessonId, onContinue }) {
  pendingUnfinishedLessonContinue = onContinue;
  const title = document.getElementById("unfinishedLessonTitle");
  const body = document.getElementById("unfinishedLessonBody");
  const modal = document.getElementById("unfinishedLessonModal");
  if (title) title.textContent = "Lesson not completed yet";
  if (body) {
    body.textContent = `You haven't completed the "${lessonName}" lesson, so you may not know how to complete this quiz. Would you like to continue anyway?`;
  }
  if (modal) {
    modal.dataset.track = track || "";
    modal.dataset.lessonId = lessonId || "";
    modal.classList.add("open");
  }
}

function closeUnfinishedLessonModal() {
  const modal = document.getElementById("unfinishedLessonModal");
  if (modal) modal.classList.remove("open");
  pendingUnfinishedLessonContinue = null;
}

function continueUnfinishedLessonQuiz() {
  const next = pendingUnfinishedLessonContinue;
  closeUnfinishedLessonModal();
  if (typeof next === "function") next();
}

function takeUnfinishedLessonFirst() {
  const modal = document.getElementById("unfinishedLessonModal");
  const track = modal?.dataset.track;
  const lessonId = modal?.dataset.lessonId;
  closeUnfinishedLessonModal();
  navigateToParadigmLesson(track, lessonId);
}

function navigateToParadigmLesson(track, lessonId) {
  if (track === "case") {
    _openBasicLearnMenu();
    showLearnLesson(lessonId || "cases");
    return;
  }
  if (track === "verbBasic" && typeof showBasicVerbsTrack === "function") {
    showBasicVerbsTrack();
    if (typeof showBasicVerbLesson === "function") showBasicVerbLesson(lessonId);
    return;
  }
  if (track === "verbAdv" && typeof showAdvVerbsTrack === "function") {
    showAdvVerbsTrack();
    if (typeof showAdvVerbLesson === "function") showAdvVerbLesson(lessonId);
  }
}

function _shuffleOptions(options, answer) {
  const unique = [...new Set(options.filter(Boolean))];
  if (!unique.includes(answer)) unique.push(answer);
  return shuffle(unique).slice(0, 4);
}

const CASE_ENDING_SETS = [
  {
    family: "2nd declension masculine",
    forms: [
      { ending: "-ος", parsing: "nominative singular", function: "subject" },
      { ending: "-ου", parsing: "genitive singular", function: "possession or relationship" },
      { ending: "-ῳ", parsing: "dative singular", function: "indirect object, location, or means" },
      { ending: "-ον", parsing: "accusative singular", function: "direct object" },
      { ending: "-οι", parsing: "nominative plural", function: "plural subject" },
      { ending: "-ων", parsing: "genitive plural", function: "plural possession or relationship" },
      { ending: "-οις", parsing: "dative plural", function: "plural indirect object, location, or means" },
      { ending: "-ους", parsing: "accusative plural", function: "plural direct object" },
    ],
  },
  {
    family: "2nd declension neuter",
    forms: [
      { ending: "-ον", parsing: "nominative or accusative singular", function: "subject or direct object by context" },
      { ending: "-ου", parsing: "genitive singular", function: "possession or relationship" },
      { ending: "-ῳ", parsing: "dative singular", function: "indirect object, location, or means" },
      { ending: "-α", parsing: "nominative or accusative plural", function: "plural subject or direct object by context" },
      { ending: "-ων", parsing: "genitive plural", function: "plural possession or relationship" },
      { ending: "-οις", parsing: "dative plural", function: "plural indirect object, location, or means" },
    ],
  },
  {
    family: "1st declension feminine",
    forms: [
      { ending: "-η / -α", parsing: "nominative singular", function: "subject" },
      { ending: "-ης / -ας", parsing: "genitive singular", function: "possession or relationship" },
      { ending: "-ῃ / -ᾳ", parsing: "dative singular", function: "indirect object, location, or means" },
      { ending: "-ην / -αν", parsing: "accusative singular", function: "direct object" },
      { ending: "-αι", parsing: "nominative plural", function: "plural subject" },
      { ending: "-ων", parsing: "genitive plural", function: "plural possession or relationship" },
      { ending: "-αις", parsing: "dative plural", function: "plural indirect object, location, or means" },
      { ending: "-ας", parsing: "accusative plural", function: "plural direct object" },
    ],
  },
  {
    family: "Greek article",
    forms: [
      { ending: "ὁ", parsing: "nominative masculine singular", function: "marks a masculine singular subject" },
      { ending: "τοῦ", parsing: "genitive masculine or neuter singular", function: "marks possession or relationship" },
      { ending: "τῷ", parsing: "dative masculine or neuter singular", function: "marks indirect object, location, or means" },
      { ending: "τόν", parsing: "accusative masculine singular", function: "marks a masculine singular direct object" },
      { ending: "ἡ", parsing: "nominative feminine singular", function: "marks a feminine singular subject" },
      { ending: "τῆς", parsing: "genitive feminine singular", function: "marks feminine singular possession or relationship" },
      { ending: "τῇ", parsing: "dative feminine singular", function: "marks feminine singular indirect object, location, or means" },
      { ending: "τήν", parsing: "accusative feminine singular", function: "marks a feminine singular direct object" },
      { ending: "τό", parsing: "nominative or accusative neuter singular", function: "marks a neuter singular subject or direct object" },
      { ending: "οἱ", parsing: "nominative masculine plural", function: "marks masculine plural subjects" },
      { ending: "τῶν", parsing: "genitive plural", function: "marks plural possession or relationship" },
      { ending: "τοῖς", parsing: "dative masculine or neuter plural", function: "marks plural indirect object, location, or means" },
      { ending: "τούς", parsing: "accusative masculine plural", function: "marks masculine plural direct objects" },
      { ending: "αἱ", parsing: "nominative feminine plural", function: "marks feminine plural subjects" },
      { ending: "ταῖς", parsing: "dative feminine plural", function: "marks feminine plural indirect object, location, or means" },
      { ending: "τάς", parsing: "accusative feminine plural", function: "marks feminine plural direct objects" },
      { ending: "τά", parsing: "nominative or accusative neuter plural", function: "marks neuter plural subjects or direct objects" },
    ],
  },
];

const CASE_PARSING_CHOICES = [
  "nominative singular", "genitive singular", "dative singular", "accusative singular",
  "nominative plural", "genitive plural", "dative plural", "accusative plural",
  "nominative or accusative singular", "nominative or accusative plural",
  "nominative masculine singular", "genitive masculine or neuter singular", "dative masculine or neuter singular",
  "accusative masculine singular", "nominative feminine singular", "genitive feminine singular",
  "dative feminine singular", "accusative feminine singular", "nominative or accusative neuter singular",
  "nominative masculine plural", "dative masculine or neuter plural", "accusative masculine plural",
  "nominative feminine plural", "dative feminine plural", "accusative feminine plural",
  "nominative or accusative neuter plural",
];

const CASE_FUNCTION_CHOICES = [
  "subject", "direct object", "possession or relationship", "indirect object, location, or means",
  "plural subject", "plural direct object", "plural possession or relationship",
  "plural indirect object, location, or means", "subject or direct object by context",
  "plural subject or direct object by context", "marks a masculine singular subject",
  "marks a feminine singular subject", "marks masculine plural direct objects",
  "marks feminine plural direct objects", "marks neuter plural subjects or direct objects"
];

function buildCaseEndingItems() {
  const items = [];
  CASE_ENDING_SETS.forEach(set => {
    set.forms.forEach(form => {
      items.push({
        id: `case:${set.family}:${form.ending}:parse`,
        type: "cases",
        label: form.ending,
        meta: set.family,
        prompt: `In the ${set.family}, what does ${form.ending} usually signal?`,
        answer: form.parsing,
        choices: _shuffleOptions([form.parsing, ...shuffle(CASE_PARSING_CHOICES).slice(0, 6)], form.parsing),
        review: `${form.ending} = ${form.parsing}.`
      });
      items.push({
        id: `case:${set.family}:${form.ending}:function`,
        type: "cases",
        label: form.ending,
        meta: set.family,
        prompt: `What job does ${form.ending} most often point toward?`,
        answer: form.function,
        choices: _shuffleOptions([form.function, ...shuffle(CASE_FUNCTION_CHOICES).slice(0, 6)], form.function),
        review: `${form.ending} often points to ${form.function}.`
      });
    });
  });
  return items;
}

const VERB_PARADIGM_TESTS = [
  { id: "vb_06", track: "verbBasic", title: "Person and Number", subtitle: "1st, 2nd, 3rd person; singular and plural", forms: [
    ["1st person singular", "I"], ["2nd person singular", "you"], ["3rd person singular", "he / she / it"],
    ["1st person plural", "we"], ["2nd person plural", "you all"], ["3rd person plural", "they"],
  ] },
  { id: "vb_07", track: "verbBasic", title: "Present Active Indicative", subtitle: "λύω personal endings", forms: [
    ["λύω", "1st person singular"], ["λύεις", "2nd person singular"], ["λύει", "3rd person singular"],
    ["λύομεν", "1st person plural"], ["λύετε", "2nd person plural"], ["λύουσι(ν)", "3rd person plural"],
    ["-ω", "1st person singular ending"], ["-εις", "2nd person singular ending"], ["-ει", "3rd person singular ending"],
    ["-ομεν", "1st person plural ending"], ["-ετε", "2nd person plural ending"], ["-ουσι(ν)", "3rd person plural ending"],
  ] },
  { id: "vb_24", track: "verbBasic", title: "How Greek Verbs Are Built", subtitle: "stem + connector + ending", forms: [
    ["λυ-", "stem"], ["-ο-", "connecting vowel before μ or ν"], ["-ε-", "connecting vowel before other endings"],
    ["-μεν", "1st person plural personal ending"], ["-τε", "2nd person plural personal ending"],
    ["λύ-ο-μεν", "stem + connecting vowel + personal ending"], ["λύ-ε-τε", "stem + connecting vowel + personal ending"],
  ] },
  { id: "vb_25", track: "verbBasic", title: "Connecting Vowels", subtitle: "ο before μ/ν, ε elsewhere", forms: [
    ["-ο-", "used before μ or ν"], ["-ε-", "used before most other endings"], ["λύομεν", "ο because the ending begins with μ"],
    ["λύουσι(ν)", "ο before ν/σι pattern"], ["λύετε", "ε before τε"], ["λύεις", "ε before ς"],
  ] },
  { id: "vb_27", track: "verbBasic", title: "Augment", subtitle: "past-time marker", forms: [
    ["ἔ-", "augment marking past time in the indicative"], ["ἔλυον", "I was loosing / they were loosing"],
    ["ἔλυσα", "I loosed"], ["imperfect", "uses augment for past ongoing action"], ["aorist", "uses augment for past complete/whole action"],
  ] },
  { id: "vb_13", track: "verbBasic", title: "Future Tense", subtitle: "future σ marker", forms: [
    ["λύσω", "I will loose"], ["λύσεις", "you will loose"], ["λύσει", "he / she / it will loose"],
    ["λύσομεν", "we will loose"], ["λύσετε", "you all will loose"], ["λύσουσι(ν)", "they will loose"], ["-σ-", "future tense formative"],
  ] },
  { id: "vb_14", track: "verbBasic", title: "Aorist Basics", subtitle: "σα formative with augment", forms: [
    ["ἔλυσα", "I loosed"], ["ἔλυσας", "you loosed"], ["ἔλυσε(ν)", "he / she / it loosed"],
    ["ἐλύσαμεν", "we loosed"], ["ἐλύσατε", "you all loosed"], ["ἔλυσαν", "they loosed"],
    ["-σα-", "first aorist active formative"], ["ἔ-", "augment marking past time"],
  ] },
  { id: "va_29", track: "verbAdv", title: "Morphological Construction", subtitle: "advanced stem, formative, ending recognition", forms: [
    ["λυ-σ-ο-μεν", "stem + future formative + connecting vowel + ending"],
    ["ἐ-λυ-σα-μεν", "augment + stem + aorist formative + ending"],
    ["λε-λυ-κα-μεν", "reduplication + stem + perfect formative + ending"],
    ["personal ending", "communicates person and number"], ["tense formative", "marks the tense-voice system"], ["stem", "carries the core lexical meaning"],
  ] },
  { id: "va_30", track: "verbAdv", title: "Connecting Vowels and Contracts", subtitle: "advanced connector recognition", forms: [
    ["ο before μ/ν", "present active connecting vowel pattern"], ["ε before other endings", "present active connecting vowel pattern"],
    ["contract verb", "vowel stem combines with the connecting vowel"], ["ἀγαπάω → ἀγαπῶ", "contracted present active 1st singular"],
    ["ποιέω → ποιῶ", "contracted present active 1st singular"],
  ] },
  { id: "va_31", track: "verbAdv", title: "Tense Formatives and Stem Changes", subtitle: "diagnostic tense markers", forms: [
    ["-σ-", "future active formative"], ["-σα-", "first aorist active formative"], ["-κα-", "perfect active formative"],
    ["second aorist", "uses a different stem instead of the regular σα pattern"], ["liquid future", "does not use the standard σ formative"],
  ] },
  { id: "va_32", track: "verbAdv", title: "Augment and Reduplication", subtitle: "past and perfect markers", forms: [
    ["augment", "marks past time in the indicative"], ["reduplication", "marks the perfect system"], ["ἔλυσα", "augment + aorist"],
    ["λέλυκα", "reduplication + perfect"], ["ἐλύθην", "augment + aorist passive"], ["perfect", "completed action with ongoing result"],
  ] },
];

const VERB_ANSWER_CHOICES = [
  "1st person singular", "2nd person singular", "3rd person singular", "1st person plural", "2nd person plural", "3rd person plural",
  "stem", "connecting vowel before μ or ν", "connecting vowel before other endings", "stem + connecting vowel + personal ending",
  "augment marking past time in the indicative", "future tense formative", "first aorist active formative", "perfect active formative",
  "personal ending", "tense formative", "marks the tense-voice system", "communicates person and number", "carries the core lexical meaning",
  "uses a different stem instead of the regular σα pattern", "does not use the standard σ formative", "marks the perfect system",
  "completed action with ongoing result", "present active connecting vowel pattern", "vowel stem combines with the connecting vowel"
];

function buildVerbParadigmLessonList() {
  const list = document.getElementById("verbParadigmLessonList");
  if (!list) return;
  list.innerHTML = VERB_PARADIGM_TESTS.map(test => {
    const complete = _lessonCompleteForWarning(test.track, test.id);
    const selected = selectedVerbParadigmLesson === test.id;
    return `
      <button class="paradigm-lesson-card${selected ? " selected" : ""}" onclick="selectVerbParadigmLesson('${test.id}')" type="button">
        <span class="material-symbols-outlined">${complete ? "check_circle" : "radio_button_unchecked"}</span>
        <strong>${test.title}</strong>
        <small>${test.subtitle}</small>
      </button>`;
  }).join("");
}

function selectVerbParadigmLesson(lessonId) {
  selectedVerbParadigmLesson = lessonId;
  buildVerbParadigmLessonList();
}

function buildVerbEndingItems(lessonId) {
  const test = VERB_PARADIGM_TESTS.find(item => item.id === lessonId) || VERB_PARADIGM_TESTS[0];
  return test.forms.flatMap(([form, answer]) => ([
    {
      id: `verb:${test.id}:${form}:recognize`,
      type: "verbs",
      label: form,
      meta: test.title,
      prompt: `What does ${form} identify?`,
      answer,
      choices: _shuffleOptions([answer, ...shuffle(VERB_ANSWER_CHOICES).slice(0, 8)], answer),
      review: `${form} = ${answer}.`
    },
    {
      id: `verb:${test.id}:${answer}:produce:${form}`,
      type: "verbs",
      label: answer,
      meta: test.title,
      prompt: `Which form matches: ${answer}?`,
      answer: form,
      choices: _shuffleOptions([form, ...shuffle(test.forms.map(([f]) => f)).slice(0, 6)], form),
      review: `${answer} is ${form}.`
    }
  ]));
}

function getParadigmStats() {
  return JSON.parse(localStorage.getItem("greekParadigmStats") || '{"tests":[],"items":{}}');
}

function saveParadigmStats(stats) {
  localStorage.setItem("greekParadigmStats", JSON.stringify(stats));
}

function updateParadigmItemStats(itemId, wasCorrect) {
  const stats = getParadigmStats();
  if (!stats.items[itemId]) stats.items[itemId] = { correct: 0, wrong: 0 };
  if (wasCorrect) stats.items[itemId].correct++;
  else stats.items[itemId].wrong++;
  saveParadigmStats(stats);
}

function saveParadigmTestScore(type, correct, total) {
  const stats = getParadigmStats();
  stats.tests.push({ type, correct, total, percent: Math.round((correct / total) * 100), date: new Date().toLocaleString() });
  saveParadigmStats(stats);

  if (type === "cases") unlockAchievement("firstCaseDrill");
  if (type === "verbs") unlockAchievement("firstVerbDrill");
  if (type === "cases" && total > 0 && correct === total) unlockAchievement("caseDrillPerfect");
  if (type === "verbs" && total > 0 && correct === total) unlockAchievement("verbDrillPerfect");
  if ((stats.tests || []).length >= 10) unlockAchievement("endingDrillTen");

  if (typeof syncUserData === "function") syncUserData();
}

function getWeakParadigmItems(pool) {
  const stats = getParadigmStats();
  return pool
    .map(item => {
      const itemStats = stats.items[item.id];
      if (!itemStats) return null;
      const attempts = itemStats.correct + itemStats.wrong;
      if (!attempts) return null;
      const accuracy = itemStats.correct / attempts;
      if (itemStats.wrong < 2 && accuracy >= 0.72) return null;
      return { ...item, weakScore: calculateWeakScore(itemStats.correct, itemStats.wrong) };
    })
    .filter(Boolean)
    .sort((a, b) => b.weakScore - a.weakScore);
}

function buildAdaptiveParadigmQueue(pool, amount, focusMode) {
  const weak = getWeakParadigmItems(pool);
  const source = focusMode && weak.length ? weak : pool;
  const stats = getParadigmStats();
  const weighted = source.flatMap(item => {
    const stat = stats.items[item.id] || { correct: 0, wrong: 0 };
    const weight = Math.max(1, Math.min(5, 1 + (stat.wrong || 0) * 2 - Math.floor((stat.correct || 0) / 2)));
    return Array.from({ length: weight }, () => item);
  });
  const queue = [];
  while (queue.length < amount && weighted.length) queue.push({ ...shuffle(weighted)[0] });
  return queue;
}

function startCaseEndingTest() {
  if (!_lessonCompleteForWarning("case")) {
    const lessonName = LESSON_LABELS.cases || "Case Endings";
    _showUnfinishedLessonModal({
      lessonName,
      track: "case",
      lessonId: "cases",
      onContinue: _startCaseEndingTestNow
    });
    return;
  }
  _startCaseEndingTestNow();
}

function _startCaseEndingTestNow() {
  const amount = Math.max(8, Number(document.getElementById("caseTestAmount")?.value || 20));
  const focusMode = document.getElementById("caseFocusMode")?.checked;
  testWords = buildAdaptiveParadigmQueue(buildCaseEndingItems(), amount, focusMode);
  if (!testWords.length) { alert("No case ending items are available yet."); return; }
  _beginParadigmTest("cases", amount);
}

function startVerbEndingTest() {
  const test = VERB_PARADIGM_TESTS.find(item => item.id === selectedVerbParadigmLesson) || VERB_PARADIGM_TESTS[0];
  if (!_lessonCompleteForWarning(test.track, test.id)) {
    _showUnfinishedLessonModal({
      lessonName: test.title,
      track: test.track,
      lessonId: test.id,
      onContinue: () => _startVerbEndingTestNow(test.id)
    });
    return;
  }
  _startVerbEndingTestNow(test.id);
}

function _startVerbEndingTestNow(lessonId) {
  const amount = Math.max(8, Number(document.getElementById("verbTestAmount")?.value || 20));
  const focusMode = document.getElementById("verbFocusMode")?.checked;
  testWords = buildAdaptiveParadigmQueue(buildVerbEndingItems(lessonId), amount, focusMode);
  if (!testWords.length) { alert("No verb ending items are available yet."); return; }
  _beginParadigmTest("verbs", amount);
}

function _beginParadigmTest(mode, amount) {
  currentTestMode = mode;
  currentParadigmTargetTotal = amount;
  testIndex = 0;
  testCorrect = 0;
  missedWords = [];
  answered = false;
  currentTestSaved = false;
  currentParadigmAnswer = null;
  showScreen("testScreen");
  renderTestWord();
}

function showLearnMenu() {
  hideBottomNav();
  buildChapterCheckboxes("learnChapterList", "learnChapter");
  showScreen("learnMenu");
}

function startLearning(customWords = null) {
  if (customWords) {
    learnWords = customWords;
  } else {
    const chapters = getSelectedChapters("learnChapter");
    learnWords = VOCAB.filter(word => chapters.includes(word.chapter));
  }

  learnIndex = 0;

  if (learnWords.length === 0) {
    alert("Choose at least one chapter.");
    return;
  }

  showScreen("learnScreen");
  renderLearnCard();
}
function renderLearnCard() {
  const word = learnWords[learnIndex];

  document.getElementById("learnGreek").textContent = word.greek;
  document.getElementById("learnMeaning").textContent = word.meaning;
  document.getElementById("learnProgress").textContent = `${learnIndex + 1} / ${learnWords.length}`;
  document.getElementById("learnCard").classList.remove("flipped");

  document.getElementById("swipeHint").style.display = learnIndex === 0 ? "block" : "none";
}

function flipCard() {
  document.getElementById("learnCard").classList.toggle("flipped");
}

function nextLearnCard() {
  const card = document.getElementById("learnCard");

  if (learnIndex < learnWords.length - 1) {
    card.classList.add("slide-out");

    setTimeout(() => {
      learnIndex++;
      renderLearnCard();
      card.classList.remove("slide-out");

      if (learnIndex === learnWords.length - 1) {
        const finishedChapter = learnWords[0]?.chapter;

        if (finishedChapter) {
          awardVocabChapterXP(finishedChapter);
        }
      }
    }, 180);
  }
}

function prevLearnCard() {
  if (learnIndex > 0) {
    const card = document.getElementById("learnCard");

    card.classList.add("slide-out");

    setTimeout(() => {
      learnIndex--;
      renderLearnCard();
      card.classList.remove("slide-out");
    }, 180);
  }
}

let startX = 0;
let endX = 0;

function showTestMenu() {
  hideBottomNav();
  buildChapterCheckboxes("testChapterList", "testChapter");
  setTestMode(currentTestMode || "vocab");
  buildVerbParadigmLessonList();
  showScreen("testMenu");
}

function startTest() {
  currentTestMode = "vocab";
  const amount = Number(document.getElementById("testAmount").value);
  const chapters = getSelectedChapters("testChapter");
  const focusMode = document.getElementById("focusMode").checked;

  if (chapters.length === 0) {
    alert("Choose at least one chapter.");
    return;
  }

  let pool = VOCAB.filter(word => chapters.includes(word.chapter));

  pool = pool.filter(word => !knownWords.includes(word.id));

  if (pool.length === 0) {
    alert("No words left to test — you've marked all selected chapter words as known.");
    return;
  }

  if (focusMode) {
    const weakWords = getWeakWords(pool);

    if (weakWords.length === 0) {
      alert("You do not have weak words yet. Take a normal test first.");
      return;
    }

    pool = weakWords;
  }

  if (focusMode) {
    testWords = pool.slice(0, Math.min(amount, pool.length));
  } else {
    testWords = shuffle(pool).slice(0, Math.min(amount, pool.length));
  }

  testIndex = 0;
  testCorrect = 0;
  missedWords = [];
  answered = false;
  currentTestSaved = false;

  showScreen("testScreen");
  renderTestWord();
}

function renderTestWord() {
  const word = testWords[testIndex];
  const input = document.getElementById("answerInput");
  const options = document.getElementById("testOptions");
  const meta = document.getElementById("testPromptMeta");
  const knownBtn = document.querySelector("#testScreen .test-card .main-btn.secondary");

  document.getElementById("testGreek").textContent = currentTestMode === "vocab" ? word.greek : word.prompt;
  document.getElementById("testProgress").textContent = `${testIndex + 1} / ${testWords.length}`;
  if (meta) {
    meta.textContent = currentTestMode === "vocab"
      ? "Vocabulary"
      : `${currentTestMode === "cases" ? "Case Endings" : "Verb Endings"} · ${word.meta || ""}`;
  }
  if (input) {
    input.value = "";
    input.disabled = false;
    input.classList.toggle("hidden", currentTestMode !== "vocab");
    input.placeholder = currentTestMode === "vocab" ? "Type the meaning..." : "";
  }
  if (knownBtn) knownBtn.classList.toggle("hidden", currentTestMode !== "vocab");
  currentParadigmAnswer = null;
  if (options) {
    options.classList.toggle("hidden", currentTestMode === "vocab");
    options.innerHTML = currentTestMode === "vocab" ? "" : (word.choices || []).map(choice => `
      <button class="paradigm-option-btn" onclick="selectParadigmAnswer('${String(choice).replace(/'/g, "\\'")}')" type="button">${choice}</button>
    `).join("");
  }
  document.getElementById("feedback").textContent = "";
  document.getElementById("feedback").className = "feedback";
  if (currentTestMode === "vocab") input?.focus();

  answered = false;
}

function submitAnswer() {
  if (answered) {
    nextTestWord();
    return;
  }

  const word = testWords[testIndex];
  const userAnswer = currentTestMode === "vocab"
    ? document.getElementById("answerInput").value
    : currentParadigmAnswer;
  if (currentTestMode !== "vocab" && !userAnswer) {
    document.getElementById("feedback").textContent = "Choose an answer first.";
    document.getElementById("feedback").className = "feedback incorrect";
    return;
  }
  const correct = currentTestMode === "vocab"
    ? isCorrect(userAnswer, word.meaning)
    : userAnswer === word.answer;

  const feedback = document.getElementById("feedback");

  if (correct) {
    testCorrect++;
    feedback.textContent = "Correct!";
    feedback.classList.add("correct");
    currentTestMode === "vocab" ? updateWordStats(word.id, true) : updateParadigmItemStats(word.id, true);
  } else {
    feedback.textContent = currentTestMode === "vocab"
      ? `Incorrect. Answer: ${word.meaning}`
      : `Incorrect. Answer: ${word.answer}`;
    feedback.classList.add("incorrect");
    missedWords.push(word);
    if (currentTestMode === "vocab") {
      updateWordStats(word.id, false);
    } else {
      updateParadigmItemStats(word.id, false);
      if (testWords.length < currentParadigmTargetTotal + 8) {
        const repeatAt = Math.min(testWords.length, testIndex + 3 + Math.floor(Math.random() * 3));
        testWords.splice(repeatAt, 0, { ...word });
      }
    }
  }

  document.getElementById("answerInput").disabled = true;
  document.querySelectorAll("#testOptions .paradigm-option-btn").forEach(btn => {
    btn.disabled = true;
    btn.classList.toggle("correct", btn.textContent === word.answer);
    btn.classList.toggle("incorrect", btn.classList.contains("selected") && btn.textContent !== word.answer);
  });
  answered = true;

  setTimeout(() => {
    nextTestWord();
  }, correct ? 700 : 1600);
}

function selectParadigmAnswer(answer) {
  if (answered) return;
  currentParadigmAnswer = answer;
  document.querySelectorAll("#testOptions .paradigm-option-btn").forEach(btn => {
    btn.classList.toggle("selected", btn.textContent === answer);
  });
}

function nextTestWord() {
  if (testIndex < testWords.length - 1) {
    testIndex++;
    renderTestWord();
  } else {
    finishTest();
  }
}

function finishTest() {
   if (currentTestSaved) return;
  currentTestSaved = true;

  if (currentTestMode === "vocab") saveTestScore(testCorrect, testWords.length);
  else saveParadigmTestScore(currentTestMode, testCorrect, testWords.length);

  document.getElementById("scoreResult").textContent =
    `${testCorrect} / ${testWords.length}`;

  const missedContainer = document.getElementById("missedWords");

  if (missedWords.length === 0) {
    missedContainer.innerHTML = currentTestMode === "vocab"
      ? "<p>You did not miss any words.</p>"
      : "<p>You did not miss any endings.</p>";
  } else {
    missedContainer.innerHTML = currentTestMode === "vocab" ? "<h3>Words to review</h3>" : "<h3>Endings to review</h3>";
    missedWords.forEach(word => {
      const div = document.createElement("div");
      div.className = "review-word";
      div.innerHTML = currentTestMode === "vocab"
        ? `<strong>${word.greek}</strong><br>${word.meaning}`
        : `<strong>${word.label || word.prompt}</strong><br>${word.review || word.answer}`;
      missedContainer.appendChild(div);
    });
  }
  awardTestXP();
  const studyBtn = document.querySelector("#resultsScreen .main-btn.secondary");
  if (studyBtn) studyBtn.classList.toggle("hidden", currentTestMode !== "vocab");
  showScreen("resultsScreen");
}

function awardTestXP() {

  const earnedXP = testCorrect * 7;

  if (earnedXP > 0) {
    addXP(
      earnedXP,
      currentTestMode === "vocab" ? `${testCorrect} correct test answers!` : `${testCorrect} correct paradigm answers!`,
      true
    );
  }

  if (testWords.length > 0 && testCorrect === testWords.length) {
    addXP(25, "Perfect test bonus!", true);

    unlockAchievement("firstPerfectTest");
  }
}

function awardVocabChapterXP(chapter) {
  const key = `vocabChapterXP_${chapter}`;

  if (localStorage.getItem(key) === "true") return;

  localStorage.setItem(key, "true");

  unlockAchievement("firstVocabChapter");

  const completedVocabChapters = getCompletedVocabChaptersCount();
  if (completedVocabChapters >= 5) unlockAchievement("vocabFiveChapters");
  if (completedVocabChapters >= 10) unlockAchievement("vocabTenChapters");

  addXP(75, `You finished Chapter ${getDisplayChapterNumber(Number(chapter))} vocab!`, true);
}

function studyMissedWords() {
  if (missedWords.length === 0 || currentTestMode !== "vocab") return;
  learnWords = missedWords;
  learnIndex = 0;
  showScreen("learnScreen");
  renderLearnCard();
}

function normalize(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[.,;:!?]/g, "")
    .replace(/\s+/g, " ");
}

function splitUserAnswers(input) {
  return input
    .split(/[,;]/)
    .map(answer => normalize(answer))
    .filter(Boolean);
}

function splitCorrectAnswers(meaning) {
  return meaning
    .split(/[,;]/)
    .map(answer => normalize(answer))
    .filter(Boolean);
}

function isCorrect(userInput, meaning) {
  const userAnswers = splitUserAnswers(userInput);
  const correctAnswers = splitCorrectAnswers(meaning);

  return userAnswers.some(userAnswer =>
    correctAnswers.some(correctAnswer =>
      userAnswer === correctAnswer
    )
  );
}

function shuffle(array) {
  return [...array].sort(() => Math.random() - 0.5);
}

function getStats() {
  const stats = JSON.parse(localStorage.getItem("greekVocabStats")) || { tests: [], words: {} };
  localStorage.setItem("testsCompleted", String((stats.tests || []).length));
  return stats;
}

function saveStats(stats) {
  localStorage.setItem("greekVocabStats", JSON.stringify(stats));
  localStorage.setItem("testsCompleted", String((stats.tests || []).length));
}

function updateWordStats(wordId, wasCorrect) {
  const stats = getStats();

  if (!stats.words[wordId]) {
    stats.words[wordId] = { correct: 0, wrong: 0 };
  }

  if (wasCorrect) {
    stats.words[wordId].correct++;
  } else {
    stats.words[wordId].wrong++;
  }

  saveStats(stats);
}

function saveTestScore(correct, total) {
  if (!total || total <= 0) return;

  const stats = getStats();

  stats.tests.push({
    correct: Number(correct),
    total: Number(total),
    percent: Math.round((correct / total) * 100),
    date: new Date().toLocaleString()
  });

  saveStats(stats);
  syncUserData();
}

function getWeakWords(pool) {
  const stats = getStats();

  return pool
    .map(word => {
      const wordStats = stats.words[word.id];
      if (!wordStats) return null;

      const attempts = wordStats.correct + wordStats.wrong;
      if (attempts === 0) return null;

      const accuracy = wordStats.correct / attempts;
      const isWeak = wordStats.wrong >= 2 || accuracy < 0.7;

      if (!isWeak) return null;

      return {
        ...word,
        weakScore: calculateWeakScore(wordStats.correct, wordStats.wrong)
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.weakScore - a.weakScore);
}

function calculateWeakScore(correct, wrong) {
  const attempts = correct + wrong;
  const accuracy = attempts === 0 ? 1 : correct / attempts;

  return wrong * 2 + (1 - accuracy) * 5;
}

function showProgress() {
  const stats = getStats();
  const container = document.getElementById("progressStats");

  const totalTests = stats.tests.length;
  const latest = totalTests > 0 ? stats.tests[stats.tests.length - 1] : null;
  const best = totalTests > 0 ? Math.max(...stats.tests.map(t => t.percent)) : null;
  const average = totalTests > 0
    ? Math.round(stats.tests.reduce((sum, t) => sum + t.percent, 0) / totalTests)
    : null;

  const hardest = Object.entries(stats.words)
    .map(([id, stat]) => {
      const word = VOCAB.find(w => w && w.id === Number(id));
      if (!word) return null;

      return {
        word,
        wrong: stat.wrong || 0,
        correct: stat.correct || 0
      };
    })
    .filter(item => item && item.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong)
    .slice(0, 10);

  const translationByChapter = {};

  Object.values(translationProgress).forEach(item => {
    if (!translationByChapter[item.chapter]) {
      translationByChapter[item.chapter] = {
        got: 0,
        almost: 0,
        missed: 0,
        attempts: 0,
        sentencesPracticed: 0
      };
    }

    translationByChapter[item.chapter].got += item.got || 0;
    translationByChapter[item.chapter].almost += item.almost || 0;
    translationByChapter[item.chapter].missed += item.missed || 0;
    translationByChapter[item.chapter].attempts += item.attempts || 0;
    translationByChapter[item.chapter].sentencesPracticed++;
  });

  let html = `
  <button class="collapse-btn progress-collapse-btn" onclick="toggleProgressSection('testProgressSection', this)">
  <span>Vocab Tests</span>
  
</button>
  <div id="testProgressSection" class="collapse-content">
`;

  if (totalTests === 0) {
    html += `<p>No vocabulary tests taken yet.</p>`;
  } else {
    html += `
      <p><strong>Total tests:</strong> ${totalTests}</p>
      <p><strong>Latest score:</strong> ${latest.percent}%</p>
      <p><strong>Best score:</strong> ${best}%</p>
      <p><strong>Average score:</strong> ${average}%</p>

      <h3>Most missed words</h3>
    `;

    if (hardest.length === 0) {
      html += "<p>No missed words yet.</p>";
    } else {
      hardest.forEach(item => {
        html += `
          <div class="review-word">
            <strong>${item.word.greek}</strong><br>
            ${item.word.meaning}<br>
            Missed: ${item.wrong}
          </div>
        `;
      });
    }
  }

  const paradigmStats = getParadigmStats();
  const paradigmTests = paradigmStats.tests || [];
  const weakParadigmItems = Object.entries(paradigmStats.items || {})
    .map(([id, stat]) => ({ id, wrong: stat.wrong || 0, correct: stat.correct || 0 }))
    .filter(item => item.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong)
    .slice(0, 10);

 html += `
  </div>

  <button class="collapse-btn progress-collapse-btn" onclick="toggleProgressSection('paradigmProgressSection', this)">
  <span>Ending Drills</span>
</button>
  <div id="paradigmProgressSection" class="collapse-content">
`;

  if (paradigmTests.length === 0) {
    html += `<p>No case or verb ending drills taken yet.</p>`;
  } else {
    const latestParadigm = paradigmTests[paradigmTests.length - 1];
    const avgParadigm = Math.round(paradigmTests.reduce((sum, t) => sum + t.percent, 0) / paradigmTests.length);
    html += `
      <p><strong>Total drills:</strong> ${paradigmTests.length}</p>
      <p><strong>Latest score:</strong> ${latestParadigm.percent}%</p>
      <p><strong>Average score:</strong> ${avgParadigm}%</p>
      <h3>Weak endings and patterns</h3>
    `;
    if (!weakParadigmItems.length) {
      html += `<p>No weak endings yet.</p>`;
    } else {
      weakParadigmItems.forEach(item => {
        const label = item.id.split(":").slice(1, 4).join(" · ");
        html += `
          <div class="review-word">
            <strong>${label}</strong><br>
            Missed: ${item.wrong} · Correct: ${item.correct}
          </div>
        `;
      });
    }
  }

html += `
  </div>

  <button class="collapse-btn progress-collapse-btn" onclick="toggleProgressSection('translationProgressSection', this)">
  <span>Translations</span>
</button>
  <div id="translationProgressSection" class="collapse-content">
`;

  const chapters = Object.entries(translationByChapter)
    .sort((a, b) => Number(a[0]) - Number(b[0]));

  if (chapters.length === 0) {
    html += `<p>No translation practice saved yet.</p>`;
  } else {
    chapters.forEach(([chapter, data]) => {
      const strong = data.got;
      const needsWork = data.almost + data.missed;
      const gotPercent = Math.round((data.got / data.attempts) * 100);

      let message = "Needs more practice.";
      if (data.attempts >= 5 && gotPercent >= 80) {
        message = "Doing pretty good here.";
      } else if (data.attempts >= 5 && gotPercent >= 60) {
        message = "Getting there.";
      }

      html += `
        <div class="review-word">
          <h3>Chapter ${getDisplayChapterNumber(Number(chapter))}</h3>
          <p><strong>Attempts:</strong> ${data.attempts}</p>
          <p><strong>Sentences practiced:</strong> ${data.sentencesPracticed}</p>
          <p><strong>Got it:</strong> ${data.got}</p>
          <p><strong>Almost:</strong> ${data.almost}</p>
          <p><strong>Missed it:</strong> ${data.missed}</p>
          <p><strong>Got it rate:</strong> ${gotPercent}%</p>
          <p><strong>Status:</strong> ${message}</p>
        </div>
      `;
    });
  }
html += `</div>`;
  container.innerHTML = html;
  hideBottomNav();
  showScreen("progressScreen");
}
