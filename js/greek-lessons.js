// Greek lessons: the advanced lesson display, knowledge checks, quizzes, lesson completion, cheat sheets, reference modals and feature locks.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

// ── Advanced lesson display system ─────────────────────────────────────────

const advLessonTitles = {
  adv_history: "NT Greek Overview",
  adv_alphabet: "Greek Alphabet",
  adv_pronunciation: "Pronunciation",
  adv_nouns: "Noun System",
  adv_cases: "Case Endings",
  adv_prepositions: "Prepositions",
  adv_adjectives: "Adjectives",
  adv_pronouns: "Pronouns",
  adv_conjunctions: "Conjunctions & Particles",
  adv_howToRead: "How to Read Greek"
};

const advLessonNumbers = {
  adv_history: "Advanced · Lesson 1",
  adv_alphabet: "Advanced · Lesson 2",
  adv_pronunciation: "Advanced · Lesson 3",
  adv_nouns: "Advanced · Lesson 4",
  adv_cases: "Advanced · Lesson 5",
  adv_prepositions: "Advanced · Lesson 6",
  adv_adjectives: "Advanced · Lesson 7",
  adv_pronouns: "Advanced · Lesson 8",
  adv_conjunctions: "Advanced · Lesson 9",
  adv_howToRead: "Advanced · Lesson 10"
};

function showAdvancedLesson(lessonId) {
  const section = document.getElementById(lessonId + "Lesson");
  if (!section) {
    alert("This lesson is coming soon! Check back for updates.");
    return;
  }

  const dashboard = document.getElementById("advLearnDashboard");
  if (dashboard) dashboard.style.display = "none";

  document.querySelectorAll(".adv-learn-lesson").forEach(s => s.classList.remove("active"));

  section.classList.add("active");
  restoreOpenedLessonBlocks(section, lessonId);
  restoreAnsweredKCs(lessonId, section);
  checkAdvQuizAvailability(lessonId);
  const savedScores = JSON.parse(localStorage.getItem("advQuizScores") || "{}");
  if (savedScores[lessonId]) {
    const s = savedScores[lessonId];
    updateAdvLessonScore(lessonId, s.correct, s.total, s.passed);
  }
  currentAdvLearnLesson = lessonId;
  updateAdvLessonTopBar(lessonId);
  _updateAppHeaderForScreen("advancedLearnMenu");
  requestAnimationFrame(() => section.scrollTo?.(0, 0));
}

function showAdvancedLearnDashboard() {
  const dashboard = document.getElementById("advLearnDashboard");
  document.querySelectorAll(".adv-learn-lesson").forEach(s => s.classList.remove("active"));
  if (dashboard) dashboard.style.display = "block";
  currentAdvLearnLesson = null;

  const title = document.getElementById("advLearnNavTitle");
  const action = document.getElementById("advLearnTopAction");
  if (title) title.innerHTML = 'Advanced Lessons<small class="nav-subtitle">Track 2 — Advanced</small>';
  if (action) {
    action.innerHTML = `<span class="material-symbols-outlined">info</span>`;
    action.title = "About this track";
    action.onclick = showAdvancedTrackInfoModal;
  }
  _updateAppHeaderForScreen("advancedLearnMenu");
  updateLessonMenuProgress();
}

function updateAdvLessonTopBar(lessonId) {
  const title = document.getElementById("advLearnNavTitle");
  const action = document.getElementById("advLearnTopAction");
  if (!title) return;

  title.innerHTML = `
    <span class="top-lesson-kicker" style="color:#c9a227">${advLessonNumbers[lessonId] || "Advanced"}</span>
    <span class="top-lesson-title">${advLessonTitles[lessonId] || "Lesson"}</span>
  `;

  if (action) {
    action.innerHTML = `<span class="material-symbols-outlined">description</span>`;
    action.title = "Cheat Sheet";
    action.onclick = () => openAdvCheatSheet(lessonId);
  }
}

function openAdvCheatSheet(lessonId) {
  const modal = document.getElementById("advCheatSheetModal");
  if (!modal) return;

  const content = document.getElementById("advCheatSheetContent");
  if (content) {
    if (lessonId === "adv_history") {
      content.innerHTML = `
        <h3 class="adv-cs-title">NT Greek Overview — Cheat Sheet</h3>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">What is Koine Greek?</h4>
          <p>The everyday ("common") Greek of the 1st century AD. Written 300 BC–AD 700. The language of the entire NT.</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Why Greek spread</h4>
          <p>Alexander the Great (334–323 BC) conquered the known world and imposed Greek as the common tongue. Rome later adopted it.</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">The Septuagint (LXX)</h4>
          <p>Greek translation of the OT (begun ~250 BC, Alexandria). NT authors quote it almost exclusively.</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">NT Manuscript count</h4>
          <p>5,800+ Greek manuscripts — more than any other ancient work. P52 (John 18) dated ~100–150 AD.</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Textual criticism</h4>
          <p>~400,000 variants across all manuscripts; 99.5% textually pure. None affect core doctrine. Standard text: NA28 / UBS5.</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">How Greek grammar works</h4>
          <p>Word <strong>ORDER</strong> = emphasis. Word <strong>ENDINGS</strong> (inflections) = grammatical function (subject, object, etc.).</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Key word distinctions</h4>
          <p>ἀγαπάω vs. φιλέω (two words for "love"). Verbal aspect: present = ongoing; aorist = simple whole.</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Vocabulary tip (Mounce)</h4>
          <p>Learn the 320 most frequent NT words → covers 80%+ of all word occurrences.</p>
        </div>
      `;
    } else if (lessonId === "adv_alphabet") {
      content.innerHTML = `
        <h3 class="adv-cs-title">The Greek Alphabet — Cheat Sheet</h3>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">The 24 Letters</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Upper</th><th>Lower</th><th>Name</th><th>Sound</th></tr></thead>
            <tbody>
              <tr><td class="adv-cs-gk">Α</td><td class="adv-cs-gk">α</td><td>alpha</td><td>"a" (father)</td></tr>
              <tr><td class="adv-cs-gk">Β</td><td class="adv-cs-gk">β</td><td>beta</td><td>"b"</td></tr>
              <tr><td class="adv-cs-gk">Γ</td><td class="adv-cs-gk">γ</td><td>gamma</td><td>"g" (hard) / "ng" before γ κ χ ξ</td></tr>
              <tr><td class="adv-cs-gk">Δ</td><td class="adv-cs-gk">δ</td><td>delta</td><td>"d"</td></tr>
              <tr><td class="adv-cs-gk">Ε</td><td class="adv-cs-gk">ε</td><td>epsilon</td><td>short "e" (met) — always short</td></tr>
              <tr><td class="adv-cs-gk">Ζ</td><td class="adv-cs-gk">ζ</td><td>zeta</td><td>"dz" or "z"</td></tr>
              <tr><td class="adv-cs-gk">Η</td><td class="adv-cs-gk">η</td><td>eta</td><td>long "e" (they) — always long</td></tr>
              <tr><td class="adv-cs-gk">Θ</td><td class="adv-cs-gk">θ</td><td>theta</td><td>"th" (think)</td></tr>
              <tr><td class="adv-cs-gk">Ι</td><td class="adv-cs-gk">ι</td><td>iota</td><td>"i" (bit) / long "ee"</td></tr>
              <tr><td class="adv-cs-gk">Κ</td><td class="adv-cs-gk">κ</td><td>kappa</td><td>"k"</td></tr>
              <tr><td class="adv-cs-gk">Λ</td><td class="adv-cs-gk">λ</td><td>lambda</td><td>"l"</td></tr>
              <tr><td class="adv-cs-gk">Μ</td><td class="adv-cs-gk">μ</td><td>mu</td><td>"m"</td></tr>
              <tr><td class="adv-cs-gk">Ν</td><td class="adv-cs-gk">ν</td><td>nu</td><td>"n"</td></tr>
              <tr><td class="adv-cs-gk">Ξ</td><td class="adv-cs-gk">ξ</td><td>xi</td><td>"ks"</td></tr>
              <tr><td class="adv-cs-gk">Ο</td><td class="adv-cs-gk">ο</td><td>omicron</td><td>short "o" — always short</td></tr>
              <tr><td class="adv-cs-gk">Π</td><td class="adv-cs-gk">π</td><td>pi</td><td>"p"</td></tr>
              <tr><td class="adv-cs-gk">Ρ</td><td class="adv-cs-gk">ρ</td><td>rho</td><td>"r" (looks like P!)</td></tr>
              <tr><td class="adv-cs-gk">Σ</td><td class="adv-cs-gk">σ / ς</td><td>sigma</td><td>"s" (ς at end of word)</td></tr>
              <tr><td class="adv-cs-gk">Τ</td><td class="adv-cs-gk">τ</td><td>tau</td><td>"t"</td></tr>
              <tr><td class="adv-cs-gk">Υ</td><td class="adv-cs-gk">υ</td><td>upsilon</td><td>"u" / "oo"</td></tr>
              <tr><td class="adv-cs-gk">Φ</td><td class="adv-cs-gk">φ</td><td>phi</td><td>"ph" (phone)</td></tr>
              <tr><td class="adv-cs-gk">Χ</td><td class="adv-cs-gk">χ</td><td>chi</td><td>"ch" (Bach)</td></tr>
              <tr><td class="adv-cs-gk">Ψ</td><td class="adv-cs-gk">ψ</td><td>psi</td><td>"ps"</td></tr>
              <tr><td class="adv-cs-gk">Ω</td><td class="adv-cs-gk">ω</td><td>omega</td><td>long "o" — always long</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Vowels — Length Rules</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Always Short</th><th>Always Long</th><th>Either Short or Long</th></tr></thead>
            <tbody>
              <tr><td class="adv-cs-gk">ε <span style="font-size:0.75rem;font-weight:400">(epsilon)</span></td><td class="adv-cs-gk">η <span style="font-size:0.75rem;font-weight:400">(eta)</span></td><td class="adv-cs-gk">α <span style="font-size:0.75rem;font-weight:400">(alpha)</span></td></tr>
              <tr><td class="adv-cs-gk">ο <span style="font-size:0.75rem;font-weight:400">(omicron)</span></td><td class="adv-cs-gk">ω <span style="font-size:0.75rem;font-weight:400">(omega)</span></td><td class="adv-cs-gk">ι <span style="font-size:0.75rem;font-weight:400">(iota)</span></td></tr>
              <tr><td></td><td></td><td class="adv-cs-gk">υ <span style="font-size:0.75rem;font-weight:400">(upsilon)</span></td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Diphthongs</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Diphthong</th><th>Sounds like</th><th>Example</th></tr></thead>
            <tbody>
              <tr><td class="adv-cs-gk">αι</td><td>"ai" (aisle)</td><td>καί (and)</td></tr>
              <tr><td class="adv-cs-gk">αυ</td><td>"ow" (ouch)</td><td>αὐτός (he/self)</td></tr>
              <tr><td class="adv-cs-gk">ει</td><td>"ei" (eight)</td><td>εἰ (if)</td></tr>
              <tr><td class="adv-cs-gk">ευ</td><td>"eh-oo"</td><td>εὐαγγέλιον (gospel)</td></tr>
              <tr><td class="adv-cs-gk">οι</td><td>"oi" (oil)</td><td>οἶκος (house)</td></tr>
              <tr><td class="adv-cs-gk">ου</td><td>"oo" (food)</td><td>οὐ (not)</td></tr>
              <tr><td class="adv-cs-gk">υι</td><td>"wee"</td><td>υἱός (son)</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Diacritical Marks</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Example</th><th>Name</th><th>What it does</th></tr></thead>
            <tbody>
              <tr><td class="adv-cs-gk">ἀ</td><td>smooth breathing</td><td>No "h" — all vowel-initial words carry one</td></tr>
              <tr><td class="adv-cs-gk">ἁ</td><td>rough breathing</td><td>Adds an "h" sound before the vowel</td></tr>
              <tr><td class="adv-cs-gk">ά</td><td>acute accent</td><td>Stress/pitch rise on that syllable</td></tr>
              <tr><td class="adv-cs-gk">ὰ</td><td>grave accent</td><td>Acute shifted when next word follows closely</td></tr>
              <tr><td class="adv-cs-gk">ᾶ</td><td>circumflex</td><td>Rising-then-falling pitch on a long syllable</td></tr>
              <tr><td class="adv-cs-gk">ᾳ ῃ ῳ</td><td>iota subscript</td><td>Silent grammatical marker — signals dative singular</td></tr>
              <tr><td class="adv-cs-gk">ϊ ϋ</td><td>diaeresis</td><td>Two vowels pronounced separately, not as diphthong</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Recognition Traps</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Looks like</th><th>Is actually</th><th>Sound</th></tr></thead>
            <tbody>
              <tr><td>English "H"</td><td class="adv-cs-gk">Η η <span style="font-size:0.75rem;font-weight:400">(eta)</span></td><td>long "e" — NOT "h"</td></tr>
              <tr><td>English "P"</td><td class="adv-cs-gk">Ρ ρ <span style="font-size:0.75rem;font-weight:400">(rho)</span></td><td>"r" — NOT "p"</td></tr>
              <tr><td>English "X"</td><td class="adv-cs-gk">Χ χ <span style="font-size:0.75rem;font-weight:400">(chi)</span></td><td>"ch" (Bach) — NOT "x"</td></tr>
              <tr><td>English "N"</td><td class="adv-cs-gk">Ν ν <span style="font-size:0.75rem;font-weight:400">(nu)</span></td><td>"n" — same! (safe)</td></tr>
              <tr><td>English "Y"</td><td class="adv-cs-gk">Υ υ <span style="font-size:0.75rem;font-weight:400">(upsilon)</span></td><td>"u" / "oo" — NOT "y"</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Consonant Families</h4>
          <p><strong>Labials</strong> (lips): π β φ &nbsp;|&nbsp; <strong>Velars</strong> (throat): κ γ χ &nbsp;|&nbsp; <strong>Dentals</strong> (teeth): τ δ θ</p>
          <p><strong>Liquids</strong>: λ ρ &nbsp;|&nbsp; <strong>Nasals</strong>: μ ν &nbsp;|&nbsp; <strong>Sibilant</strong>: σ/ς &nbsp;|&nbsp; <strong>Double</strong>: ξ (ks) · ψ (ps) · ζ (dz)</p>
        </div>
      `;
    } else if (lessonId === "adv_pronunciation") {
      content.innerHTML = `
        <h3 class="adv-cs-title">Syllables, Accents &amp; Pronunciation — Cheat Sheet</h3>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Syllable Rule</h4>
          <p>Every syllable contains exactly <strong>one vowel or one diphthong</strong>. Count vowels/diphthongs to count syllables.<br>
          λό-γος (2) &nbsp;·&nbsp; ἄν-θρω-πος (3) &nbsp;·&nbsp; ἀ-πό-στο-λος (4)</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Syllable Names (from the end)</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Name</th><th>Position</th><th>Example (ἄνθρωπος)</th></tr></thead>
            <tbody>
              <tr><td><strong>Ultima</strong></td><td>Last syllable</td><td>-πος</td></tr>
              <tr><td><strong>Penult</strong></td><td>Second-to-last</td><td>-θρω-</td></tr>
              <tr><td><strong>Antepenult</strong></td><td>Third-to-last</td><td>ἄν-</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">The Three Accent Marks</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Mark</th><th>Name</th><th>Allowed positions</th><th>Vowel requirement</th></tr></thead>
            <tbody>
              <tr><td><strong>ά</strong> acute</td><td>ὀξεῖα</td><td>Any of last 3 syllables</td><td>Any vowel</td></tr>
              <tr><td><strong>ὰ</strong> grave</td><td>βαρεῖα</td><td>Ultima only</td><td>Any vowel (replaces acute before next word)</td></tr>
              <tr><td><strong>ᾶ</strong> circumflex</td><td>περισπωμένη</td><td>Last 2 syllables only</td><td>Long vowel/diphthong only</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Key Accent Rules</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Rule</th><th>Applies to</th><th>What it means</th></tr></thead>
            <tbody>
              <tr><td><strong>Recessive</strong></td><td>Finite verbs</td><td>Accent goes as far back as allowed (antepenult if ultima short; penult if ultima long)</td></tr>
              <tr><td><strong>Persistent</strong></td><td>Nouns</td><td>Accent stays on the same syllable as the dictionary form; shifts only when forced</td></tr>
              <tr><td><strong>Long ultima</strong></td><td>All words</td><td>Blocks accent from antepenult; forces circumflex to become acute on penult</td></tr>
              <tr><td><strong>Acute → Grave</strong></td><td>All words</td><td>Acute on ultima becomes grave when another word immediately follows</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Circumflex Signals to Watch</h4>
          <p><strong>-ων on the ultima</strong> → usually genitive plural<br>
          <strong>Circumflex on contracted verb</strong> (like ποιεῖ) → two vowels compressed into one long syllable</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Erasmian vs. Modern Greek</h4>
          <table class="adv-cs-table">
            <thead><tr><th></th><th>Erasmian</th><th>Modern Greek</th></tr></thead>
            <tbody>
              <tr><td>η / ι / υ / ει / οι</td><td>All distinct sounds</td><td>All = "ee" (iotacism)</td></tr>
              <tr><td>β</td><td>"b" (bay)</td><td>"v" (vine)</td></tr>
              <tr><td>Used in</td><td>Most seminaries/universities</td><td>Greece today</td></tr>
              <tr><td>Advantage</td><td>Distinguishes endings clearly</td><td>Matches living language</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Elision &amp; Moveable Nu</h4>
          <p><strong>Elision (᾽):</strong> Final short vowel drops before a word starting with a vowel<br>
          ἀπό + αὐτοῦ → ἀπ' αὐτοῦ</p>
          <p><strong>Moveable ν:</strong> Optional final ν added before vowels (like English "a" vs. "an")<br>
          ἐστίν αὐτός &nbsp;·&nbsp; ἐστί ποιμήν</p>
        </div>
      `;
    } else if (lessonId === "adv_nouns") {
      content.innerHTML = `
        <h3 class="adv-cs-title">The Greek Noun System — Cheat Sheet</h3>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">The Five Cases</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Case</th><th>Function</th><th>English signal</th></tr></thead>
            <tbody>
              <tr><td><strong>Nominative</strong></td><td>Subject of the verb</td><td>"the ___"</td></tr>
              <tr><td><strong>Genitive</strong></td><td>Possession / relationship</td><td>"of the ___"</td></tr>
              <tr><td><strong>Dative</strong></td><td>Indirect object / means / sphere</td><td>"to / for / by / with / in the ___"</td></tr>
              <tr><td><strong>Accusative</strong></td><td>Direct object / motion toward</td><td>"the ___" (as object)</td></tr>
              <tr><td><strong>Vocative</strong></td><td>Direct address</td><td>"O ___!"</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">The Greek Article — ὁ ἡ τό</h4>
          <table class="adv-cs-table">
            <thead>
              <tr><th>Case</th><th>M. sg</th><th>F. sg</th><th>N. sg</th><th>M. pl</th><th>F. pl</th><th>N. pl</th></tr>
            </thead>
            <tbody>
              <tr><td><strong>Nom.</strong></td><td>ὁ</td><td>ἡ</td><td>τό</td><td>οἱ</td><td>αἱ</td><td>τά</td></tr>
              <tr><td><strong>Gen.</strong></td><td>τοῦ</td><td>τῆς</td><td>τοῦ</td><td>τῶν</td><td>τῶν</td><td>τῶν</td></tr>
              <tr><td><strong>Dat.</strong></td><td>τῷ</td><td>τῇ</td><td>τῷ</td><td>τοῖς</td><td>ταῖς</td><td>τοῖς</td></tr>
              <tr><td><strong>Acc.</strong></td><td>τόν</td><td>τήν</td><td>τό</td><td>τούς</td><td>τάς</td><td>τά</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">The Three Declensions</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Declension</th><th>Stem</th><th>Primary gender(s)</th><th>Example</th></tr></thead>
            <tbody>
              <tr><td><strong>1st</strong></td><td>α / η</td><td>Mostly feminine</td><td>ἀγάπη, καρδία</td></tr>
              <tr><td><strong>2nd</strong></td><td>ο</td><td>Mostly masc. &amp; neuter</td><td>λόγος, ἔργον</td></tr>
              <tr><td><strong>3rd</strong></td><td>Consonant</td><td>All three</td><td>σάρξ, πνεῦμα</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Agreement Rule</h4>
          <p>Articles and adjectives must agree with their noun in <strong>gender, case, and number</strong> — all three, always.</p>
          <p>ὁ ἀγαθὸς λόγος (masc. nom. sg.) &nbsp;·&nbsp; τῆς ἀγαθῆς καρδίας (fem. gen. sg.) &nbsp;·&nbsp; τὰ ἀγαθὰ ἔργα (neut. nom./acc. pl.)</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Quick Recognition Signals</h4>
          <table class="adv-cs-table">
            <thead><tr><th>You see</th><th>It signals</th></tr></thead>
            <tbody>
              <tr><td>τῶν + noun ending -ων</td><td>Genitive plural (any gender)</td></tr>
              <tr><td>τοῦ or τῆς</td><td>Genitive singular (masc./neut. or fem.)</td></tr>
              <tr><td>τῷ or τῇ (with iota subscript)</td><td>Dative singular</td></tr>
              <tr><td>τόν / τήν</td><td>Accusative singular (masc. / fem.)</td></tr>
              <tr><td>Circumflex on ultima -ων</td><td>Genitive plural ending</td></tr>
              <tr><td>Neuter: nom. = acc.</td><td>Both forms always identical</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Key Rules to Remember</h4>
          <p><strong>Neuter plural → singular verb</strong> (τὰ τέκνα ἔρχεται — "the children comes")</p>
          <p><strong>Granville Sharp Rule:</strong> One article + καί + two nouns = same person</p>
          <p><strong>Anarthrous predicate nominative</strong> before verb = emphasizes nature/quality</p>
          <p><strong>πνεῦμα is neuter</strong> grammatically, but John uses masculine ἐκεῖνος (John 16:13) — theologically significant override</p>
        </div>
      `;
    } else if (lessonId === "adv_cases") {
      content.innerHTML = `
        <h3 class="adv-cs-title">Case Endings — Cheat Sheet</h3>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">2nd Declension Masculine — λόγος (word)</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Case</th><th>Singular</th><th>Plural</th></tr></thead>
            <tbody>
              <tr><td><strong>Nom.</strong></td><td>λόγ<strong>ος</strong></td><td>λόγ<strong>οι</strong></td></tr>
              <tr><td><strong>Gen.</strong></td><td>λόγ<strong>ου</strong></td><td>λόγ<strong>ων</strong></td></tr>
              <tr><td><strong>Dat.</strong></td><td>λόγ<strong>ῳ</strong></td><td>λόγ<strong>οις</strong></td></tr>
              <tr><td><strong>Acc.</strong></td><td>λόγ<strong>ον</strong></td><td>λόγ<strong>ους</strong></td></tr>
              <tr><td><strong>Voc.</strong></td><td>λόγ<strong>ε</strong></td><td>λόγ<strong>οι</strong></td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">2nd Declension Neuter — ἔργον (work)</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Case</th><th>Singular</th><th>Plural</th></tr></thead>
            <tbody>
              <tr><td><strong>Nom./Voc./Acc.</strong></td><td>ἔργ<strong>ον</strong></td><td>ἔργ<strong>α</strong></td></tr>
              <tr><td><strong>Gen.</strong></td><td>ἔργ<strong>ου</strong></td><td>ἔργ<strong>ων</strong></td></tr>
              <tr><td><strong>Dat.</strong></td><td>ἔργ<strong>ῳ</strong></td><td>ἔργ<strong>οις</strong></td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">1st Declension Feminine — ἀγάπη (love) &amp; καρδία (heart)</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Case</th><th>ἀγάπη sg</th><th>ἀγάπη pl</th><th>καρδία sg</th><th>καρδία pl</th></tr></thead>
            <tbody>
              <tr><td><strong>Nom.</strong></td><td>ἀγάπ<strong>η</strong></td><td>ἀγάπ<strong>αι</strong></td><td>καρδί<strong>α</strong></td><td>καρδί<strong>αι</strong></td></tr>
              <tr><td><strong>Gen.</strong></td><td>ἀγάπ<strong>ης</strong></td><td>ἀγαπ<strong>ῶν</strong></td><td>καρδί<strong>ας</strong></td><td>καρδι<strong>ῶν</strong></td></tr>
              <tr><td><strong>Dat.</strong></td><td>ἀγάπ<strong>ῃ</strong></td><td>ἀγάπ<strong>αις</strong></td><td>καρδί<strong>ᾳ</strong></td><td>καρδί<strong>αις</strong></td></tr>
              <tr><td><strong>Acc.</strong></td><td>ἀγάπ<strong>ην</strong></td><td>ἀγάπ<strong>ας</strong></td><td>καρδί<strong>αν</strong></td><td>καρδί<strong>ας</strong></td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">1st Declension Masculine — μαθητής (disciple)</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Case</th><th>Singular</th><th>Plural</th></tr></thead>
            <tbody>
              <tr><td><strong>Nom.</strong></td><td>μαθητ<strong>ής</strong></td><td>μαθητ<strong>αί</strong></td></tr>
              <tr><td><strong>Gen.</strong></td><td>μαθητ<strong>οῦ</strong> ← masc. borrows 2nd decl.</td><td>μαθητ<strong>ῶν</strong></td></tr>
              <tr><td><strong>Dat.</strong></td><td>μαθητ<strong>ῇ</strong></td><td>μαθητ<strong>αῖς</strong></td></tr>
              <tr><td><strong>Acc.</strong></td><td>μαθητ<strong>ήν</strong></td><td>μαθητ<strong>άς</strong></td></tr>
              <tr><td><strong>Voc.</strong></td><td>μαθητ<strong>ά</strong></td><td>μαθητ<strong>αί</strong></td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">The Article as Your Parsing Guide — ὁ ἡ τό</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Article</th><th>Case</th><th>Gender</th><th>Number</th></tr></thead>
            <tbody>
              <tr><td>ὁ</td><td>Nom.</td><td>Masc.</td><td>Sg.</td></tr>
              <tr><td>ἡ</td><td>Nom.</td><td>Fem.</td><td>Sg.</td></tr>
              <tr><td>τό</td><td>Nom./Acc.</td><td>Neut.</td><td>Sg.</td></tr>
              <tr><td>τοῦ</td><td>Gen.</td><td>Masc./Neut.</td><td>Sg.</td></tr>
              <tr><td>τῆς</td><td>Gen.</td><td>Fem.</td><td>Sg.</td></tr>
              <tr><td>τῷ</td><td>Dat.</td><td>Masc./Neut.</td><td>Sg.</td></tr>
              <tr><td>τῇ</td><td>Dat.</td><td>Fem.</td><td>Sg.</td></tr>
              <tr><td>τόν</td><td>Acc.</td><td>Masc.</td><td>Sg.</td></tr>
              <tr><td>τήν</td><td>Acc.</td><td>Fem.</td><td>Sg.</td></tr>
              <tr><td>οἱ</td><td>Nom.</td><td>Masc.</td><td>Pl.</td></tr>
              <tr><td>αἱ</td><td>Nom.</td><td>Fem.</td><td>Pl.</td></tr>
              <tr><td>τά</td><td>Nom./Acc.</td><td>Neut.</td><td>Pl.</td></tr>
              <tr><td>τῶν</td><td>Gen.</td><td>Any</td><td>Pl.</td></tr>
              <tr><td>τοῖς / ταῖς</td><td>Dat.</td><td>Masc./Neut. · Fem.</td><td>Pl.</td></tr>
              <tr><td>τούς / τάς</td><td>Acc.</td><td>Masc. · Fem.</td><td>Pl.</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Key Signals to Recognize Instantly</h4>
          <table class="adv-cs-table">
            <thead><tr><th>You see</th><th>It always means</th></tr></thead>
            <tbody>
              <tr><td>Iota subscript (-ῳ / -ῃ / -ᾳ)</td><td>Dative singular</td></tr>
              <tr><td>Circumflex + -ων</td><td>Genitive plural</td></tr>
              <tr><td>-ου (2nd decl.)</td><td>Genitive singular</td></tr>
              <tr><td>Neuter: same form nom. &amp; acc.</td><td>Must use context to distinguish</td></tr>
              <tr><td>-ου in 1st decl. masc. genitive</td><td>Noun is masculine (not feminine)</td></tr>
              <tr><td>3rd decl.: drop -ος from genitive</td><td>That is the stem for all endings</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">3rd Declension — Finding the Stem</h4>
          <p>The 3rd declension uses consonant stems. The nominative singular is often irregular — always find the stem by dropping <strong>-ος</strong> from the genitive singular.</p>
          <p>σάρξ (flesh) → genitive σαρκ<strong>ός</strong> → drop -ος → stem <strong>σαρκ-</strong></p>
          <p>πνεῦμα (spirit/wind) → genitive πνεύματ<strong>ος</strong> → stem <strong>πνευματ-</strong></p>
          <p>This is why dictionaries always give: nominative, genitive, article (e.g., σάρξ, σαρκός, ἡ).</p>
        </div>
      `;
    } else if (lessonId === "adv_adjectives") {
      content.innerHTML = `
        <h3 class="adv-cs-title">Adjectives — Cheat Sheet</h3>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">The Agreement Rule</h4>
          <p>A Greek adjective must match its noun in <strong>gender, case, and number</strong> — all three simultaneously. The article already tells you what those values are; the adjective ending confirms them.</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">2-1-2 Declension — ἀγαθός / ἀγαθή / ἀγαθόν (good)</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Case</th><th>Masc. (2nd)</th><th>Fem. (1st)</th><th>Neut. (2nd)</th></tr></thead>
            <tbody>
              <tr><td><strong>Nom. sg.</strong></td><td>ἀγαθ<strong>ός</strong></td><td>ἀγαθ<strong>ή</strong></td><td>ἀγαθ<strong>όν</strong></td></tr>
              <tr><td><strong>Gen. sg.</strong></td><td>ἀγαθ<strong>οῦ</strong></td><td>ἀγαθ<strong>ῆς</strong></td><td>ἀγαθ<strong>οῦ</strong></td></tr>
              <tr><td><strong>Dat. sg.</strong></td><td>ἀγαθ<strong>ῷ</strong></td><td>ἀγαθ<strong>ῇ</strong></td><td>ἀγαθ<strong>ῷ</strong></td></tr>
              <tr><td><strong>Acc. sg.</strong></td><td>ἀγαθ<strong>όν</strong></td><td>ἀγαθ<strong>ήν</strong></td><td>ἀγαθ<strong>όν</strong></td></tr>
              <tr><td><strong>Nom. pl.</strong></td><td>ἀγαθ<strong>οί</strong></td><td>ἀγαθ<strong>αί</strong></td><td>ἀγαθ<strong>ά</strong></td></tr>
              <tr><td><strong>Gen. pl.</strong></td><td>ἀγαθ<strong>ῶν</strong></td><td>ἀγαθ<strong>ῶν</strong></td><td>ἀγαθ<strong>ῶν</strong></td></tr>
              <tr><td><strong>Dat. pl.</strong></td><td>ἀγαθ<strong>οῖς</strong></td><td>ἀγαθ<strong>αῖς</strong></td><td>ἀγαθ<strong>οῖς</strong></td></tr>
              <tr><td><strong>Acc. pl.</strong></td><td>ἀγαθ<strong>ούς</strong></td><td>ἀγαθ<strong>άς</strong></td><td>ἀγαθ<strong>ά</strong></td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Three Positions — Quick Reference</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Position</th><th>Pattern</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><strong>1st Attributive</strong></td><td>ὁ ἀγαθὸς λόγος</td><td>"the good word" — article·adj·noun</td></tr>
              <tr><td><strong>2nd Attributive</strong></td><td>ὁ λόγος ὁ ἀγαθός</td><td>"the good word" — article·noun·article·adj</td></tr>
              <tr><td><strong>Predicate</strong></td><td>ὁ λόγος ἀγαθός</td><td>"the word <em>is</em> good" — no article before adj</td></tr>
              <tr><td><strong>Substantive</strong></td><td>ὁ ἀγαθός</td><td>"the good one/man" — article·adj, no noun</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Key Irregular Adjectives</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Masc.</th><th>Fem.</th><th>Neut.</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td>πᾶς</td><td>πᾶσα</td><td>πᾶν</td><td>all, every (3rd decl. masc/neut)</td></tr>
              <tr><td>μέγας</td><td>μεγάλη</td><td>μέγα</td><td>great, large</td></tr>
              <tr><td>πολύς</td><td>πολλή</td><td>πολύ</td><td>much, many</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">High-Frequency NT Adjectives</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Masc. form</th><th>Meaning</th><th>NT example</th></tr></thead>
            <tbody>
              <tr><td><strong class="adv-cs-gk">ἅγιος</strong></td><td>holy, set apart</td><td>πνεῦμα ἅγιον — Holy Spirit</td></tr>
              <tr><td><strong class="adv-cs-gk">αἰώνιος</strong></td><td>eternal</td><td>ζωὴν αἰώνιον — eternal life (John 3:16)</td></tr>
              <tr><td><strong class="adv-cs-gk">μόνος</strong></td><td>only, alone</td><td>τὸν μόνον ἀληθινὸν θεόν — the only true God</td></tr>
              <tr><td><strong class="adv-cs-gk">πιστός</strong></td><td>faithful, believing</td><td>πιστὸς ὁ θεός — God is faithful</td></tr>
              <tr><td><strong class="adv-cs-gk">δίκαιος</strong></td><td>righteous, just</td><td>ὁ δίκαιος ἐκ πίστεως ζήσεται</td></tr>
              <tr><td><strong class="adv-cs-gk">μακάριος</strong></td><td>blessed, happy</td><td>μακάριοι οἱ πτωχοί — blessed are the poor</td></tr>
              <tr><td><strong class="adv-cs-gk">νεκρός</strong></td><td>dead</td><td>ἐκ νεκρῶν — from the dead</td></tr>
              <tr><td><strong class="adv-cs-gk">μονογενής</strong></td><td>one-of-a-kind, only</td><td>τὸν υἱὸν τὸν μονογενῆ — his one-of-a-kind Son</td></tr>
            </tbody>
          </table>
        </div>
      `;
    } else if (lessonId === "adv_pronouns") {
      content.innerHTML = `
        <h3 class="adv-cs-title">Pronouns — Cheat Sheet</h3>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">The Core Rule</h4>
          <p>A pronoun's <strong>gender and number</strong> come from its antecedent (the noun it replaces). Its <strong>case</strong> comes from its own role in the sentence.</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">1st &amp; 2nd Person — ἐγώ / σύ</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Case</th><th>1st sg.</th><th>1st pl.</th><th>2nd sg.</th><th>2nd pl.</th></tr></thead>
            <tbody>
              <tr><td><strong>Nom.</strong></td><td>ἐγώ</td><td>ἡμεῖς</td><td>σύ</td><td>ὑμεῖς</td></tr>
              <tr><td><strong>Gen.</strong></td><td>μου / ἐμοῦ</td><td>ἡμῶν</td><td>σου / σοῦ</td><td>ὑμῶν</td></tr>
              <tr><td><strong>Dat.</strong></td><td>μοι / ἐμοί</td><td>ἡμῖν</td><td>σοι / σοί</td><td>ὑμῖν</td></tr>
              <tr><td><strong>Acc.</strong></td><td>με / ἐμέ</td><td>ἡμᾶς</td><td>σε / σέ</td><td>ὑμᾶς</td></tr>
            </tbody>
          </table>
          <p style="margin-top:6px;font-size:0.82rem;opacity:0.8">Short forms (μου, μοι, με) are unemphatic. Long forms (ἐμοῦ, ἐμοί, ἐμέ) are emphatic.</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">3rd Person — αὐτός / αὐτή / αὐτό (2-1-2 pattern)</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Case</th><th>Masc.</th><th>Fem.</th><th>Neut.</th></tr></thead>
            <tbody>
              <tr><td><strong>Nom. sg.</strong></td><td>αὐτός</td><td>αὐτή</td><td>αὐτό</td></tr>
              <tr><td><strong>Gen. sg.</strong></td><td>αὐτοῦ</td><td>αὐτῆς</td><td>αὐτοῦ</td></tr>
              <tr><td><strong>Dat. sg.</strong></td><td>αὐτῷ</td><td>αὐτῇ</td><td>αὐτῷ</td></tr>
              <tr><td><strong>Acc. sg.</strong></td><td>αὐτόν</td><td>αὐτήν</td><td>αὐτό</td></tr>
              <tr><td><strong>Nom. pl.</strong></td><td>αὐτοί</td><td>αὐταί</td><td>αὐτά</td></tr>
              <tr><td><strong>Gen. pl.</strong></td><td>αὐτῶν</td><td>αὐτῶν</td><td>αὐτῶν</td></tr>
              <tr><td><strong>Dat. pl.</strong></td><td>αὐτοῖς</td><td>αὐταῖς</td><td>αὐτοῖς</td></tr>
              <tr><td><strong>Acc. pl.</strong></td><td>αὐτούς</td><td>αὐτάς</td><td>αὐτά</td></tr>
            </tbody>
          </table>
          <p style="margin-top:6px;font-size:0.82rem;opacity:0.8"><strong>Three uses:</strong> personal (he/she/it) · intensive (himself/herself) · "the same" (in attributive position)</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Demonstratives — οὗτος (this) / ἐκεῖνος (that)</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Case</th><th>οὗτος m.</th><th>αὕτη f.</th><th>τοῦτο n.</th></tr></thead>
            <tbody>
              <tr><td><strong>Nom. sg.</strong></td><td>οὗτος</td><td>αὕτη</td><td>τοῦτο</td></tr>
              <tr><td><strong>Gen. sg.</strong></td><td>τούτου</td><td>ταύτης</td><td>τούτου</td></tr>
              <tr><td><strong>Dat. sg.</strong></td><td>τούτῳ</td><td>ταύτῃ</td><td>τούτῳ</td></tr>
              <tr><td><strong>Acc. sg.</strong></td><td>τοῦτον</td><td>ταύτην</td><td>τοῦτο</td></tr>
              <tr><td><strong>Nom. pl.</strong></td><td>οὗτοι</td><td>αὗται</td><td>ταῦτα</td></tr>
              <tr><td><strong>Acc. pl.</strong></td><td>τούτους</td><td>ταύτας</td><td>ταῦτα</td></tr>
            </tbody>
          </table>
          <p style="margin-top:6px;font-size:0.82rem;opacity:0.8">ἐκεῖνος/ἐκείνη/ἐκεῖνο follows the standard 2-1-2 pattern.</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Relative Pronoun — ὅς / ἥ / ὅ (who, which, that)</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Case</th><th>Masc.</th><th>Fem.</th><th>Neut.</th></tr></thead>
            <tbody>
              <tr><td><strong>Nom. sg.</strong></td><td>ὅς</td><td>ἥ</td><td>ὅ</td></tr>
              <tr><td><strong>Gen. sg.</strong></td><td>οὗ</td><td>ἧς</td><td>οὗ</td></tr>
              <tr><td><strong>Dat. sg.</strong></td><td>ᾧ</td><td>ᾗ</td><td>ᾧ</td></tr>
              <tr><td><strong>Acc. sg.</strong></td><td>ὅν</td><td>ἥν</td><td>ὅ</td></tr>
              <tr><td><strong>Nom. pl.</strong></td><td>οἵ</td><td>αἵ</td><td>ἅ</td></tr>
              <tr><td><strong>Gen. pl.</strong></td><td>ὧν</td><td>ὧν</td><td>ὧν</td></tr>
              <tr><td><strong>Dat. pl.</strong></td><td>οἷς</td><td>αἷς</td><td>οἷς</td></tr>
              <tr><td><strong>Acc. pl.</strong></td><td>οὕς</td><td>ἅς</td><td>ἅ</td></tr>
            </tbody>
          </table>
          <p style="margin-top:6px;font-size:0.82rem;opacity:0.8">Looks like the article but with rough breathing (᾿) on most forms. Gender/number from antecedent; case from role in the relative clause.</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Interrogative &amp; Indefinite — τίς / τις</h4>
          <table class="adv-cs-table">
            <thead><tr><th></th><th>τίς (accent)</th><th>τις (no accent)</th></tr></thead>
            <tbody>
              <tr><td><strong>Meaning</strong></td><td>who? what? (interrogative)</td><td>someone, a certain (indefinite)</td></tr>
              <tr><td><strong>Example</strong></td><td>τίς ἐστιν; — Who is it?</td><td>ἄνθρωπός τις — a certain man</td></tr>
            </tbody>
          </table>
        </div>
      `;
    } else if (lessonId === "adv_conjunctions") {
      content.innerHTML = `
        <h3 class="adv-cs-title">Conjunctions &amp; Particles — Cheat Sheet</h3>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Coordinating Conjunctions</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Word</th><th>Meaning</th><th>Signal</th><th>Postpositive?</th></tr></thead>
            <tbody>
              <tr><td><strong class="adv-cs-gk">καί</strong></td><td>and, also, even</td><td>Addition / continuation</td><td>No</td></tr>
              <tr><td><strong class="adv-cs-gk">δέ</strong></td><td>and, but, now</td><td>Mild transition or contrast</td><td>Yes — always 2nd</td></tr>
              <tr><td><strong class="adv-cs-gk">ἀλλά</strong></td><td>but, rather</td><td>Strong contrast or correction</td><td>No</td></tr>
              <tr><td><strong class="adv-cs-gk">γάρ</strong></td><td>for, because</td><td>Explanation of preceding clause</td><td>Yes — always 2nd</td></tr>
              <tr><td><strong class="adv-cs-gk">οὖν</strong></td><td>therefore, then, so</td><td>Conclusion from preceding argument</td><td>Yes — always 2nd</td></tr>
              <tr><td><strong class="adv-cs-gk">τε</strong></td><td>and (close connection)</td><td>Links tightly related items</td><td>Yes — always 2nd</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Subordinating Conjunctions</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Word</th><th>Meaning</th><th>Takes what mood</th></tr></thead>
            <tbody>
              <tr><td><strong class="adv-cs-gk">ὅτι</strong></td><td>that (indirect statement) / because</td><td>Indicative</td></tr>
              <tr><td><strong class="adv-cs-gk">ἵνα</strong></td><td>in order that, so that</td><td>Subjunctive always</td></tr>
              <tr><td><strong class="adv-cs-gk">ὥστε</strong></td><td>so that, with the result that</td><td>Indicative or infinitive</td></tr>
              <tr><td><strong class="adv-cs-gk">εἰ</strong></td><td>if (simple condition)</td><td>Indicative</td></tr>
              <tr><td><strong class="adv-cs-gk">ἐάν</strong></td><td>if (uncertain condition)</td><td>Subjunctive</td></tr>
              <tr><td><strong class="adv-cs-gk">ὅτε / ὅταν</strong></td><td>when / whenever</td><td>Indicative / Subjunctive</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Negation</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Word</th><th>Used with</th><th>Meaning</th></tr></thead>
            <tbody>
              <tr><td><strong class="adv-cs-gk">οὐ / οὐκ / οὐχ</strong></td><td>Indicative mood</td><td>Standard negation of facts</td></tr>
              <tr><td><strong class="adv-cs-gk">μή</strong></td><td>Subjunctive, imperative, infinitive, participle</td><td>Negation of non-indicative</td></tr>
              <tr><td><strong class="adv-cs-gk">οὐ μή</strong></td><td>Subjunctive</td><td>Emphatic negation — "absolutely not"</td></tr>
              <tr><td><strong class="adv-cs-gk">ἵνα μή</strong></td><td>Subjunctive</td><td>Purpose/result negation — "so that not"</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Key Particles</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Particle</th><th>Position</th><th>Signal</th></tr></thead>
            <tbody>
              <tr><td><strong class="adv-cs-gk">μέν...δέ</strong></td><td>Both postpositive</td><td>"on the one hand...on the other hand"</td></tr>
              <tr><td><strong class="adv-cs-gk">ἄρα</strong></td><td>Usually postpositive</td><td>Logical consequence — "then, therefore"</td></tr>
              <tr><td><strong class="adv-cs-gk">νῦν (logical)</strong></td><td>Free</td><td>"as it is, in fact" — logical, not temporal</td></tr>
              <tr><td><strong class="adv-cs-gk">ἰδού</strong></td><td>Sentence-initial</td><td>"Behold! Look!" — draws attention</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Argument Navigation — What to Ask</h4>
          <p><strong>καί</strong> → "what is being added?" &nbsp;·&nbsp; <strong>δέ</strong> → "what new development?" &nbsp;·&nbsp; <strong>ἀλλά</strong> → "what is being corrected?" &nbsp;·&nbsp; <strong>γάρ</strong> → "why is this true?" &nbsp;·&nbsp; <strong>οὖν</strong> → "what conclusion follows?" &nbsp;·&nbsp; <strong>ἵνα</strong> → "what is the purpose?"</p>
        </div>
      `;
    } else if (lessonId === "adv_prepositions") {
      content.innerHTML = `
        <h3 class="adv-cs-title">Prepositions — Cheat Sheet</h3>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Single-Case Prepositions</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Prep.</th><th>Case</th><th>Core meaning</th><th>Key example</th></tr></thead>
            <tbody>
              <tr><td><strong class="adv-cs-gk">ἐν</strong></td><td>Dat. only</td><td>in, within, by means of</td><td>ἐν ἀρχῇ — in the beginning (John 1:1)</td></tr>
              <tr><td><strong class="adv-cs-gk">εἰς</strong></td><td>Acc. only</td><td>into, toward, for (purpose)</td><td>εἰς τὸν κόσμον — into the world</td></tr>
              <tr><td><strong class="adv-cs-gk">ἐκ / ἐξ</strong></td><td>Gen. only</td><td>out of, from (source)</td><td>ἐκ τοῦ θεοῦ — out of God</td></tr>
              <tr><td><strong class="adv-cs-gk">ἀπό</strong></td><td>Gen. only</td><td>from, away from</td><td>ἀπὸ θεοῦ — from God</td></tr>
              <tr><td><strong class="adv-cs-gk">πρός</strong></td><td>Acc. only</td><td>to, toward, with (relational)</td><td>πρὸς τὸν θεόν — with God (John 1:1)</td></tr>

            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Dual-Case Prepositions — Case Changes the Meaning</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Prep.</th><th>Case</th><th>Meaning</th><th>Example</th></tr></thead>
            <tbody>
              <tr><td rowspan="2"><strong class="adv-cs-gk">διά</strong></td><td>Gen.</td><td>through, by means of</td><td>δι᾽ αὐτοῦ — through him</td></tr>
              <tr><td>Acc.</td><td>because of, on account of</td><td>διὰ τοῦτο — because of this</td></tr>
              <tr><td rowspan="2"><strong class="adv-cs-gk">μετά</strong></td><td>Gen.</td><td>with (accompaniment)</td><td>μετὰ τῶν μαθητῶν — with the disciples</td></tr>
              <tr><td>Acc.</td><td>after (time/sequence)</td><td>μετὰ ταῦτα — after these things</td></tr>
              <tr><td rowspan="2"><strong class="adv-cs-gk">κατά</strong></td><td>Gen.</td><td>against</td><td>καθ᾽ ἡμῶν — against us</td></tr>
              <tr><td>Acc.</td><td>according to, throughout</td><td>κατὰ σάρκα — according to flesh</td></tr>
              <tr><td rowspan="2"><strong class="adv-cs-gk">ὑπό</strong></td><td>Gen.</td><td>by (agent of passive verb)</td><td>ὑπὸ τοῦ θεοῦ — by God</td></tr>
              <tr><td>Acc.</td><td>under (location/authority)</td><td>ὑπὸ νόμον — under law</td></tr>
              <tr><td rowspan="2"><strong class="adv-cs-gk">περί</strong></td><td>Gen.</td><td>concerning, about</td><td>περὶ τῆς ἁμαρτίας — concerning sin</td></tr>
              <tr><td>Acc.</td><td>around</td><td>περὶ τὸν τόπον — around the place</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Reading Strategy</h4>
          <p>See the preposition → predict which case(s) follow → read the article to confirm the case → lock in the meaning. The article is always your fastest case signal.</p>
          <p style="margin-top:6px"><strong>ἐν</strong> = always dative &nbsp;·&nbsp; <strong>εἰς</strong> = always accusative &nbsp;·&nbsp; <strong>ἐκ</strong> = always genitive &nbsp;·&nbsp; <strong>διά</strong> = genitive (through) or accusative (because of)</p>
        </div>
      `;
    } else if (lessonId === "adv_howToRead") {
      content.innerHTML = `
        <h3 class="adv-cs-title">How to Read Greek — Cheat Sheet</h3>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">The Article — Your Primary Parsing Tool</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Case</th><th>Masc.</th><th>Fem.</th><th>Neut.</th><th>What it signals</th></tr></thead>
            <tbody>
              <tr><td><strong>Nom. sg.</strong></td><td>ὁ</td><td>ἡ</td><td>τό</td><td>Subject</td></tr>
              <tr><td><strong>Gen. sg.</strong></td><td>τοῦ</td><td>τῆς</td><td>τοῦ</td><td>Possession / "of"</td></tr>
              <tr><td><strong>Dat. sg.</strong></td><td>τῷ</td><td>τῇ</td><td>τῷ</td><td>Indirect obj. / sphere</td></tr>
              <tr><td><strong>Acc. sg.</strong></td><td>τόν</td><td>τήν</td><td>τό</td><td>Direct object</td></tr>
              <tr><td><strong>Nom. pl.</strong></td><td>οἱ</td><td>αἱ</td><td>τά</td><td>Subject (plural)</td></tr>
              <tr><td><strong>Gen. pl.</strong></td><td>τῶν</td><td>τῶν</td><td>τῶν</td><td>Possession / "of" (plural)</td></tr>
              <tr><td><strong>Dat. pl.</strong></td><td>τοῖς</td><td>ταῖς</td><td>τοῖς</td><td>Indirect obj. / sphere (plural)</td></tr>
              <tr><td><strong>Acc. pl.</strong></td><td>τούς</td><td>τάς</td><td>τά</td><td>Direct object (plural)</td></tr>
            </tbody>
          </table>
          <p style="margin-top:8px;font-size:0.85rem;opacity:0.8"><strong>Tip:</strong> When you see an article, you instantly know the case, gender, and number of the noun phrase that follows — before you even read the noun.</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Key Prepositions — Case Determines Meaning</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Prep.</th><th>Case</th><th>Core meaning</th><th>Example</th></tr></thead>
            <tbody>
              <tr><td><strong class="adv-cs-gk">ἐν</strong></td><td>Dat. only</td><td>in, within, by means of</td><td>ἐν ἀρχῇ — in the beginning</td></tr>
              <tr><td><strong class="adv-cs-gk">εἰς</strong></td><td>Acc. only</td><td>into, toward, for</td><td>εἰς τὸν κόσμον — into the world</td></tr>
              <tr><td><strong class="adv-cs-gk">ἐκ / ἐξ</strong></td><td>Gen. only</td><td>out of, from</td><td>ἐκ τοῦ θεοῦ — out of God</td></tr>
              <tr><td><strong class="adv-cs-gk">ἀπό</strong></td><td>Gen. only</td><td>from, away from</td><td>ἀπὸ θεοῦ — from God</td></tr>
              <tr><td><strong class="adv-cs-gk">πρός</strong></td><td>Acc. only</td><td>to, toward, with</td><td>πρὸς τὸν θεόν — with God</td></tr>
              <tr><td><strong class="adv-cs-gk">διά</strong></td><td>Gen.</td><td>through, by means of</td><td>δι᾽ αὐτοῦ — through him</td></tr>
              <tr><td><strong class="adv-cs-gk">διά</strong></td><td>Acc.</td><td>because of</td><td>διὰ τοῦτο — because of this</td></tr>
              <tr><td><strong class="adv-cs-gk">κατά</strong></td><td>Acc.</td><td>according to</td><td>κατὰ σάρκα — according to flesh</td></tr>
              <tr><td><strong class="adv-cs-gk">μετά</strong></td><td>Gen.</td><td>with</td><td>μετὰ τοῦ πατρός — with the Father</td></tr>
              <tr><td><strong class="adv-cs-gk">μετά</strong></td><td>Acc.</td><td>after</td><td>μετὰ ταῦτα — after these things</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Verb Recognition — Forms Worth Knowing Now</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Form</th><th>Meaning</th><th>Where you'll see it</th></tr></thead>
            <tbody>
              <tr><td><strong class="adv-cs-gk">ἐστίν / εἰσίν</strong></td><td>is / are</td><td>John 1:1, 4:24, 17:3</td></tr>
              <tr><td><strong class="adv-cs-gk">ἦν</strong></td><td>was (imperfect)</td><td>John 1:1–4 — repeated throughout</td></tr>
              <tr><td><strong class="adv-cs-gk">εἶπεν</strong></td><td>he/she said</td><td>Narrative sections throughout NT</td></tr>
              <tr><td><strong class="adv-cs-gk">ἐγένετο</strong></td><td>it came to pass / became</td><td>John 1:3, 14; Luke narrative</td></tr>
              <tr><td><strong class="adv-cs-gk">γέγραπται</strong></td><td>it stands written</td><td>Every OT quotation formula</td></tr>
              <tr><td><strong class="adv-cs-gk">ἔδωκεν</strong></td><td>he gave</td><td>John 3:16; Romans 8:32</td></tr>
              <tr><td><strong class="adv-cs-gk">ἦλθεν</strong></td><td>he/she came</td><td>John 1:7, 11; 1 John 4:2</td></tr>
            </tbody>
          </table>
          <p style="margin-top:8px;font-size:0.85rem;opacity:0.8"><strong>Note:</strong> Don't try to parse these yet — just recognize them. Full verb lessons are coming in the verb series.</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Adjectives — Agreement Rule</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Position</th><th>Pattern</th><th>Example</th></tr></thead>
            <tbody>
              <tr><td><strong>Attributive</strong></td><td>article–adj–noun <em>or</em> article–noun–article–adj</td><td>ὁ ἀγαθὸς λόγος / ὁ λόγος ὁ ἀγαθός — "the good word"</td></tr>
              <tr><td><strong>Predicative</strong></td><td>adj outside the article-noun group</td><td>ἀγαθὸς ὁ λόγος — "the word is good"</td></tr>
            </tbody>
          </table>
          <p style="margin-top:8px;font-size:0.85rem;opacity:0.8"><strong>Rule:</strong> An adjective must always agree with its noun in case, gender, and number — use the article to confirm the match.</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Core Pronouns — Quick Reference</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Pronoun</th><th>Meaning</th><th>Key signal</th></tr></thead>
            <tbody>
              <tr><td><strong class="adv-cs-gk">αὐτός / αὐτή / αὐτό</strong></td><td>he / she / it / him / her</td><td>Gender+number traces back to the antecedent noun</td></tr>
              <tr><td><strong class="adv-cs-gk">οὗτος / αὕτη / τοῦτο</strong></td><td>this / these</td><td>Near — the author is highlighting something immediate</td></tr>
              <tr><td><strong class="adv-cs-gk">ἐκεῖνος / ἐκείνη / ἐκεῖνο</strong></td><td>that / those</td><td>Far — the author points to something more distant</td></tr>
              <tr><td><strong class="adv-cs-gk">ὅς / ἥ / ὅ</strong></td><td>who / which / that</td><td>Relative pronoun — gender+number identifies the antecedent; case shows its role in the clause</td></tr>
              <tr><td><strong class="adv-cs-gk">ἐγώ / ἡμεῖς</strong></td><td>I / we</td><td>ἡμῶν (our), ἡμᾶς (us), ἡμῖν (to us)</td></tr>
              <tr><td><strong class="adv-cs-gk">σύ / ὑμεῖς</strong></td><td>you (sg.) / you (pl.)</td><td>ὑμῶν (your), ὑμᾶς (you), ὑμῖν (to you)</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Conjunctions — Argument Markers</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Word</th><th>Meaning</th><th>Direction</th></tr></thead>
            <tbody>
              <tr><td><strong class="adv-cs-gk">γάρ</strong></td><td>for / because</td><td>← Backward: explains what came before; always postpositive (2nd position)</td></tr>
              <tr><td><strong class="adv-cs-gk">οὖν</strong></td><td>therefore / so / then</td><td>→ Forward: concludes from what came before; always postpositive (2nd position)</td></tr>
              <tr><td><strong class="adv-cs-gk">δέ</strong></td><td>but / and / now</td><td>Transition; always postpositive (2nd position)</td></tr>
              <tr><td><strong class="adv-cs-gk">ἀλλά</strong></td><td>but (strong contrast)</td><td>Sharp contrast — corrects or replaces the previous statement</td></tr>
              <tr><td><strong class="adv-cs-gk">καί</strong></td><td>and / also / even</td><td>Addition; can stand first</td></tr>
              <tr><td><strong class="adv-cs-gk">ἵνα</strong></td><td>in order that</td><td>Purpose clause — always followed by subjunctive mood</td></tr>
              <tr><td><strong class="adv-cs-gk">ὅτι</strong></td><td>that / because</td><td>"that" (indirect statement) or "because" (causal) — context decides</td></tr>
            </tbody>
          </table>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">Reading Strategy — 9 Steps</h4>
          <p><strong>1</strong> Read conjunctions (γάρ/οὖν/δέ/ἀλλά — they frame the argument) &nbsp;·&nbsp; <strong>2</strong> Scan for articles &nbsp;·&nbsp; <strong>3</strong> Find the nominative (subject) &nbsp;·&nbsp; <strong>4</strong> Find the accusative (direct object) &nbsp;·&nbsp; <strong>5</strong> Check adjective agreement (case/gender/number must match noun) &nbsp;·&nbsp; <strong>6</strong> Identify pronouns and trace antecedents &nbsp;·&nbsp; <strong>7</strong> Handle prepositions (preposition + case = relationship) &nbsp;·&nbsp; <strong>8</strong> Spot the verb — look it up if needed &nbsp;·&nbsp; <strong>9</strong> Connect all pieces</p>
        </div>

        <div class="adv-cs-section">
          <h4 class="adv-cs-header">John 1:1 — Article Scan in Action</h4>
          <table class="adv-cs-table">
            <thead><tr><th>Phrase</th><th>Article signals</th><th>Role</th></tr></thead>
            <tbody>
              <tr><td><strong class="adv-cs-gk">ἐν ἀρχῇ</strong></td><td>no article — ἐν → dative</td><td>prepositional phrase: "in [the] beginning"</td></tr>
              <tr><td><strong class="adv-cs-gk">ὁ λόγος</strong></td><td>ὁ → nom. masc. sg.</td><td>subject: "the Word"</td></tr>
              <tr><td><strong class="adv-cs-gk">πρὸς τὸν θεόν</strong></td><td>τόν → acc. masc. sg.; πρός → acc.</td><td>prep. phrase: "with/toward God"</td></tr>
              <tr><td><strong class="adv-cs-gk">θεὸς ἦν ὁ λόγος</strong></td><td>ὁ → nom. subject marker</td><td>ὁ λόγος = subject; θεός = predicate</td></tr>
            </tbody>
          </table>
        </div>
      `;
    } else {
      content.innerHTML = `<p style="opacity:0.6;text-align:center;padding:20px 0">No cheat sheet available for this lesson yet.</p>`;
    }
  }

  modal.classList.add("open");
}

function closeAdvCheatSheetModal(event) {
  if (!event || event.target.id === "advCheatSheetModal") {
    document.getElementById("advCheatSheetModal")?.classList.remove("open");
  }
}

// ── Knowledge Checks ────────────────────────────────────────────────────────

function answerKC(checkId, el) {
  const container = document.getElementById(checkId);
  if (!container || container.classList.contains("answered")) return;

  const kcData = ADV_KC_DATA[checkId];
  if (!kcData) return;

  const optIdx = parseInt(el.dataset.opt, 10);
  const optData = kcData[optIdx];
  const isCorrect = optData.correct === true;

  container.classList.add("answered");

  container.querySelectorAll(".kc-opt").forEach((btn, i) => {
    btn.disabled = true;
    if (kcData[parseInt(btn.dataset.opt, 10)]?.correct) btn.classList.add("kc-correct");
  });

  if (!isCorrect) el.classList.add("kc-wrong");

  const feedback = document.getElementById(checkId + "_fb");
  if (feedback) {
    feedback.textContent = optData.feedback;
    feedback.className = "kc-feedback " + (isCorrect ? "kc-fb-correct" : "kc-fb-wrong");
  }

  const section = container.closest(".adv-learn-lesson");
  const lessonId = section?.id?.replace("Lesson", "");
  if (lessonId) {
    if (!answeredKCs[lessonId]) answeredKCs[lessonId] = {};
    answeredKCs[lessonId][checkId] = true;
    localStorage.setItem("answeredKCs", JSON.stringify(answeredKCs));
    checkAdvQuizAvailability(lessonId);
  }
}

function restoreAnsweredKCs(lessonId, section) {
  const answered = answeredKCs[lessonId] || {};
  section.querySelectorAll(".knowledge-check").forEach(kc => {
    if (answered[kc.id]) {
      kc.classList.add("answered");
      kc.querySelectorAll(".kc-opt").forEach(btn => { btn.disabled = true; });
      const fb = document.getElementById(kc.id + "_fb");
      if (fb && fb.className === "kc-feedback") {
        fb.textContent = "You already answered this question.";
        fb.className = "kc-feedback kc-fb-correct";
      }
    }
  });
}

function checkAdvQuizAvailability(lessonId) {
  const section = document.getElementById(lessonId + "Lesson");
  if (!section) return;

  const allBlocksOpened = hasOpenedAllLessonBlocks(lessonId);

  const kcIds = Array.from(section.querySelectorAll(".knowledge-check")).map(kc => kc.id);
  const lessonAnswered = answeredKCs[lessonId] || {};
  const allKCsAnswered = kcIds.every(id => lessonAnswered[id] === true);

  const canStart = allBlocksOpened && allKCsAnswered;

  const startBtn = document.getElementById("startQuiz_" + lessonId);
  const hint = document.getElementById("quizHint_" + lessonId);

  if (startBtn) startBtn.disabled = !canStart;
  if (hint) hint.style.display = canStart ? "none" : "block";
}

// ── Advanced Quiz Modal ─────────────────────────────────────────────────────

let currentQuizLesson = null;
let currentQuizAnswers = [];
let currentQuizQIdx = 0;

function openAdvQuiz(lessonId) {
  const data = ADV_QUIZ_DATA[lessonId];
  if (!data) return;

  currentQuizLesson = lessonId;
  currentQuizAnswers = new Array(data.questions.length).fill(null);
  currentQuizQIdx = 0;

  const modal = document.getElementById("advQuizModal");
  if (!modal) return;

  document.getElementById("quizModalResult")?.classList.add("hidden");
  document.getElementById("quizModalBody")?.classList.remove("hidden");

  renderAdvQuizQ(0);
  modal.classList.add("open");
}

function closeAdvQuizModal(event) {
  if (!event || event.target.id === "advQuizModal") {
    document.getElementById("advQuizModal")?.classList.remove("open");
  }
}

function renderAdvQuizQ(idx) {
  const data = ADV_QUIZ_DATA[currentQuizLesson];
  const q = data.questions[idx];
  const total = data.questions.length;
  const prevAnswer = currentQuizAnswers[idx];
  const isLast = idx === total - 1;
  const allDone = currentQuizAnswers.every(a => a !== null);

  const fill = document.getElementById("quizModalFill");
  const counter = document.getElementById("quizModalCounter");
  const backBtn = document.getElementById("quizBackBtn");

  if (fill) fill.style.width = `${(idx / total) * 100}%`;
  if (counter) counter.textContent = `${idx + 1} / ${total}`;
  if (backBtn) backBtn.style.visibility = idx === 0 ? "hidden" : "visible";

  const body = document.getElementById("quizModalBody");
  if (!body) return;

  body.innerHTML = `
    <p class="quiz-modal-q-text">${q.text}</p>
    <div class="quiz-modal-opts">
      ${q.options.map((opt, i) => `
        <button class="quiz-modal-opt ${prevAnswer === i ? "qm-selected" : ""}"
          onclick="selectAdvQuizAns(${i})"
          ${prevAnswer !== null && prevAnswer !== i ? "disabled" : ""}>
          ${opt}
        </button>`).join("")}
    </div>
    ${isLast && allDone ? `<button class="main-btn quiz-see-results-btn" onclick="finishAdvQuiz()">See Results</button>` : ""}
  `;

  // Slide-in animation
  body.classList.remove("quiz-modal-body-animate");
  void body.offsetHeight;
  body.classList.add("quiz-modal-body-animate");
}

function selectAdvQuizAns(optIdx) {
  const data = ADV_QUIZ_DATA[currentQuizLesson];
  const total = data.questions.length;
  currentQuizAnswers[currentQuizQIdx] = optIdx;

  // Disable all buttons immediately — that's the tap feedback
  document.querySelectorAll(".quiz-modal-opt").forEach(btn => { btn.disabled = true; });

  const isLast = currentQuizQIdx === total - 1;
  if (isLast) {
    // On the final question only, briefly show the selection then re-render with See Results
    document.querySelectorAll(".quiz-modal-opt").forEach((btn, i) => {
      if (i === optIdx) btn.classList.add("qm-selected");
    });
    setTimeout(() => renderAdvQuizQ(currentQuizQIdx), 250);
  } else {
    // No gold highlight during advance — disabling buttons is enough feedback.
    // Showing qm-selected and then removing it causes the color to bleed into the
    // next question's slide animation due to CSS transition timing.
    setTimeout(() => {
      currentQuizQIdx++;
      renderAdvQuizQ(currentQuizQIdx);
    }, 180);
  }
}

function advQuizGoBack() {
  if (currentQuizQIdx > 0) {
    currentQuizQIdx--;
    currentQuizAnswers[currentQuizQIdx] = null;
    renderAdvQuizQ(currentQuizQIdx);
  }
}

function finishAdvQuiz() {
  const lessonId = currentQuizLesson;
  const data = ADV_QUIZ_DATA[lessonId];
  const total = data.questions.length;
  let correct = 0;
  currentQuizAnswers.forEach((ans, i) => {
    if (ans === data.questions[i].correct) correct++;
  });
  const passed = correct >= data.passMark;

  document.getElementById("quizModalBody")?.classList.add("hidden");
  const fill = document.getElementById("quizModalFill");
  if (fill) fill.style.width = "100%";

  const result = document.getElementById("quizModalResult");
  if (!result) return;
  result.classList.remove("hidden");
  const seeAnswersBtn = correct < total
    ? `<br><button class="text-btn" style="margin-top:6px" onclick="showAdvQuizAnswers()">See Answers</button>`
    : "";
  result.innerHTML = passed
    ? `<div class="quiz-result-icon">🎉</div>
       <h3>${correct} / ${total} Correct</h3>
       <p>You passed! You can now complete this lesson.</p>
       <button class="main-btn" onclick="completeAdvancedLesson('${lessonId}'); closeAdvQuizModal();">Complete Lesson</button>
       <br><button class="text-btn" style="margin-top:10px" onclick="retryAdvQuiz()">Retake Quiz</button>
       ${seeAnswersBtn}`
    : `<div class="quiz-result-icon">📖</div>
       <h3>${correct} / ${total} Correct</h3>
       <p>You need ${data.passMark}/${total} to pass. Review the lesson and try again.</p>
       <button class="main-btn" onclick="retryAdvQuiz()">Try Again</button>
       ${seeAnswersBtn}`;

  const scores = JSON.parse(localStorage.getItem("advQuizScores") || "{}");
  scores[lessonId] = { correct, total, passed };
  localStorage.setItem("advQuizScores", JSON.stringify(scores));
  updateAdvLessonScore(lessonId, correct, total, passed);
}

function retryAdvQuiz() {
  const data = ADV_QUIZ_DATA[currentQuizLesson];
  currentQuizAnswers = new Array(data.questions.length).fill(null);
  currentQuizQIdx = 0;
  document.getElementById("quizModalResult")?.classList.add("hidden");
  document.getElementById("quizModalBody")?.classList.remove("hidden");
  renderAdvQuizQ(0);
}

function showAdvQuizAnswers() {
  const data = ADV_QUIZ_DATA[currentQuizLesson];
  const result = document.getElementById("quizModalResult");
  if (!result || !data) return;

  const rows = data.questions.map((q, i) => {
    const userAns = currentQuizAnswers[i];
    const correctAns = q.correct;
    const isCorrect = userAns === correctAns;
    const userLabel = userAns !== null ? q.options[userAns] : "—";
    const correctLabel = q.options[correctAns];
    return `
      <div class="quiz-answer-row">
        <p class="quiz-answer-q">${i + 1}. ${q.text}</p>
        ${!isCorrect ? `<p class="quiz-answer-wrong">✗ Your answer: ${userLabel}</p>` : ""}
        <p class="quiz-answer-correct">✓ ${isCorrect ? "Correct: " : ""}${correctLabel}</p>
      </div>
    `;
  }).join("");

  result.innerHTML = `
    <div class="quiz-answer-review">
      <h3 style="margin:0 0 14px">Answer Review</h3>
      ${rows}
    </div>
    <button class="text-btn" style="margin-top:12px" onclick="finishAdvQuiz()">Back to Results</button>
  `;
}

function updateAdvLessonScore(lessonId, correct, total, passed) {
  const el = document.getElementById("lessonScore_" + lessonId);
  if (!el) return;
  el.textContent = `${correct}/${total} ${passed ? "· Passed ✓" : "· Try Again"}`;
  el.className = "lesson-score-badge " + (passed ? "score-passed" : "score-failed");
  el.style.display = "inline-flex";
}


function toggleLessonBlock(block) {
  const lesson = block.closest(".learn-lesson, .adv-learn-lesson");

  if (!lesson) {
    block.classList.toggle("open");
    return;
  }

  const wasAlreadyOpen = block.classList.contains("open");

  lesson.querySelectorAll(".lesson-block").forEach(otherBlock => {
    if (otherBlock !== block && otherBlock.classList.contains("open")) {
      otherBlock.classList.remove("open");
      markLessonBlockOpened(lesson, otherBlock);
    }
  });

  block.classList.toggle("open");

  // Mark it as opened immediately the first time they open it
  if (block.classList.contains("open")) {
    markLessonBlockOpened(lesson, block);
    block.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // If they manually close it, keep it marked too
  if (wasAlreadyOpen) {
    markLessonBlockOpened(lesson, block);
  }

  updateCompleteLessonButton(getLessonIdFromSection(lesson));
}
function getLessonIdFromSection(lessonSection) {
  return lessonSection.id.replace("Lesson", "");
}

function markLessonBlockOpened(lessonSection, block) {
  const lessonId = getLessonIdFromSection(lessonSection);
  const blocks = Array.from(lessonSection.querySelectorAll(".lesson-block"));
  const blockIndex = blocks.indexOf(block);

  if (blockIndex === -1) return;
  const blockKey = getLessonBlockKey(block, blockIndex);

  //  THIS makes the checkmark appear immediately
  block.classList.add("visited");

  if (!openedLessonBlocks[lessonId]) {
    openedLessonBlocks[lessonId] = [];
  }

  const beforeCount = openedLessonBlocks[lessonId].length;
  openedLessonBlocks[lessonId] = [...new Set([
    ...openedLessonBlocks[lessonId],
    blockIndex,
    blockKey
  ])];

  if (openedLessonBlocks[lessonId].length !== beforeCount) {
    persistOpenedLessonBlocks();
    scheduleOpenedLessonBlocksSync();
  }

  if (lessonId.startsWith("adv_")) {
    checkAdvQuizAvailability(lessonId);
  }

  updateCompleteLessonButton(lessonId);
}

function restoreOpenedLessonBlocks(lessonSection, lessonId) {
  try {
    openedLessonBlocks = mergeOpenedBlockMaps(
      openedLessonBlocks,
      JSON.parse(localStorage.getItem("openedLessonBlocks") || "{}")
    );
  } catch {}
  const opened = openedLessonBlocks[lessonId] || [];

  lessonSection.querySelectorAll(".lesson-block").forEach((block, index) => {
    if (opened.includes(index) || opened.includes(getLessonBlockKey(block, index))) {
      block.classList.add("visited");
    }
  });
}

function hasOpenedAllLessonBlocks(lessonId) {
  const lessonSection = document.getElementById(lessonId + "Lesson");
  if (!lessonSection) return false;

  const blocks = Array.from(lessonSection.querySelectorAll(".lesson-block"));
  const opened = openedLessonBlocks[lessonId] || [];
  const totalBlocks = blocks.length;
  const openedCount = blocks.filter((block, index) =>
    opened.includes(index) || opened.includes(getLessonBlockKey(block, index))
  ).length;

  return totalBlocks > 0 && openedCount >= totalBlocks;
}

function updateCompleteLessonButton(lessonId) {
  const btn = document.querySelector(`[data-complete-lesson="${lessonId}"]`);
  const message = document.querySelector(`[data-complete-message="${lessonId}"]`);

  if (!btn) return;

  const ready = hasOpenedAllLessonBlocks(lessonId);
  const completed = completedLessons[lessonId] === true;

  btn.disabled = !ready || completed;

  if (completed) {
    btn.textContent = "Lesson Completed ✓";
    if (message) message.textContent = "Nice work — this lesson is marked complete.";
  } else if (ready) {
    btn.textContent = "Complete Lesson";
    if (message) message.textContent = "You opened every section. You can complete the lesson now.";
  } else {
    btn.textContent = "Complete Lesson";
    if (message) message.textContent = "Open every lesson section before completing this lesson.";
  }
}

function completeLesson(lessonId) {
  if (completedLessons[lessonId] === true) return;
  if (!hasOpenedAllLessonBlocks(lessonId)) return;

  const wasVocabUnlocked = vocabLessonsCompleted();
  const wasAllComplete = allRequiredLessonsCompleted();

  completedLessons[lessonId] = true;
  localStorage.setItem("completedLessons", JSON.stringify(completedLessons));

  const completeBtn = document.querySelector(`[data-complete-lesson="${lessonId}"]`);
  const completeMsg = document.querySelector(`[data-complete-message="${lessonId}"]`);

  if (completeBtn) {
    completeBtn.disabled = true;
    completeBtn.textContent = "Completed";
    completeBtn.classList.add("completed");
  }

  if (completeMsg) {
    completeMsg.textContent = "Lesson completed!";
  }

  updateLessonCompletionUI();
  updateLessonMenuProgress();
  updatePracticeToolLocks();

  const nowVocabUnlocked = vocabLessonsCompleted();
  const nowAllComplete = allRequiredLessonsCompleted();
  const basicLessonCount = REQUIRED_LESSONS.filter(id => completedLessons[id] === true).length;

  unlockAchievement("firstLesson");
  if (basicLessonCount >= 5) unlockAchievement("basicFiveLessons");
  if (nowAllComplete) unlockAchievement("allLessonsComplete");

  addXP(100, "Lesson completed!", true);

  if (!wasVocabUnlocked && nowVocabUnlocked) {
    showVocabUnlockedModal();
    return;
  }

  if (!wasAllComplete && nowAllComplete) {
    practiceToolsUnlocked = true;
    localStorage.setItem("practiceToolsUnlocked", "true");
    updatePracticeToolLocks();
    showAllLessonsCompleteModal();
    return;
  }

  const bothDone =
    REQUIRED_LESSONS.every(id => completedLessons[id] === true) &&
    REQUIRED_ADVANCED_LESSONS.every(id => completedAdvancedLessons[id] === true);
  if (bothDone) unlockAchievement("bothTracksComplete");

  showLessonCompleteModal(lessonId);
  unlockAchievement("firstLesson");
}

function completeAdvancedLesson(lessonId) {
  if (completedAdvancedLessons[lessonId] === true) return;

  const wasVocabUnlocked = vocabLessonsCompleted();
  const wasAllComplete = allRequiredLessonsCompleted();

  completedAdvancedLessons[lessonId] = true;
  localStorage.setItem("completedAdvancedLessons", JSON.stringify(completedAdvancedLessons));

  updateLessonCompletionUI();
  updateLessonMenuProgress();
  updateLockedModalProgress();
  updatePracticeToolLocks();

  unlockAchievement("firstAdvancedLesson");

  const advancedLessonCount = REQUIRED_ADVANCED_LESSONS.filter(id => completedAdvancedLessons[id] === true).length;
  if (advancedLessonCount >= 5) unlockAchievement("advancedFiveLessons");

  addXP(150, "Advanced lesson completed!", true);

  const nowVocabUnlocked = vocabLessonsCompleted();
  const nowAllComplete = allRequiredLessonsCompleted();

  if (!wasVocabUnlocked && nowVocabUnlocked) {
    showVocabUnlockedModal();
    return;
  }

  if (!wasAllComplete && nowAllComplete) {
    practiceToolsUnlocked = true;
    localStorage.setItem("practiceToolsUnlocked", "true");
    updatePracticeToolLocks();
    unlockAchievement("allAdvancedComplete");
    showAllLessonsCompleteModal();
    return;
  }

  if (allAdvancedLessonsCompleted()) {
    unlockAchievement("allAdvancedComplete");
  }

  const bothDone =
    REQUIRED_LESSONS.every(id => completedLessons[id] === true) &&
    REQUIRED_ADVANCED_LESSONS.every(id => completedAdvancedLessons[id] === true);
  if (bothDone) unlockAchievement("bothTracksComplete");

  showLessonCompleteModal(lessonId);
}

function allAdvancedLessonsCompleted() {
  return REQUIRED_ADVANCED_LESSONS.every(id => completedAdvancedLessons[id] === true);
}

function updateLessonCompletionUI() {
  document.querySelectorAll("[data-lesson-status]").forEach(status => {
    const lessonId = status.dataset.lessonStatus;
    const isAdv = lessonId.startsWith("adv_");
    const isCompleted = isAdv
      ? completedAdvancedLessons[lessonId] === true
      : completedLessons[lessonId] === true;

    status.innerHTML = isCompleted
      ? `<span class="lesson-check">✓</span> Completed`
      : `<span class="lesson-not-complete">○</span> Not completed`;

    status.classList.toggle("completed", isCompleted);
  });
}

function resetLessonData() {
  const confirmed = confirm(
    "Are you sure?\n\nThis will reset all lesson completion data and opened lesson sections. This cannot be undone."
  );

  if (!confirmed) return;

  localStorage.removeItem("completedLessons");
  localStorage.removeItem("openedLessonBlocks");
  localStorage.removeItem("completedAdvancedLessons");
  localStorage.removeItem("answeredKCs");
  localStorage.removeItem("advQuizScores");

  completedLessons = {};
  openedLessonBlocks = {};
  completedAdvancedLessons = {};
  answeredKCs = {};

  document.querySelectorAll(".lesson-block").forEach(block => {
    block.classList.remove("visited", "open");
  });

  updateLessonCompletionUI();

  syncUserData();

  alert("Lesson data has been reset.");
  showHome();
}


function revealAnswer(eventOrButton, maybeButton) {
  const event = maybeButton ? eventOrButton : null;
  const btn = maybeButton || eventOrButton;

  if (event && event.stopPropagation) {
    event.stopPropagation();
  }

  if (!btn) return;

  const card = btn.closest(".check-card");
  const answerRow = btn.closest(".answer-row");
  const interactive = btn.closest(".lesson-interactive");

  if (card) {
    card.classList.add("revealed");

    const checkAnswer = card.querySelector(".check-answer");
    if (checkAnswer) checkAnswer.classList.add("visible");
  }

  if (answerRow) {
    const answerText = answerRow.querySelector(".answer-text");
    if (answerText) answerText.classList.add("visible");
  }

  if (!card && !answerRow && interactive) {
    const answer =
      interactive.querySelector(".answer-text") ||
      interactive.querySelector(".check-answer");

    if (answer) answer.classList.add("visible");
  }

  btn.textContent = "Revealed";
  btn.disabled = true;
}
function toggleAlphabetReference(event) {
  event.stopPropagation();

  const reference = document.getElementById("alphabetReference");
  if (!reference) return;

  reference.classList.toggle("open");
}
function showAlphabetModal(event) {
  if (event) event.stopPropagation();

  currentAlphabetPage = 0;
  changeAlphabetPage(0);
  document.getElementById("alphabetModal").classList.add("open");

  localStorage.setItem("hasOpenedAlphabetReference", "true");

  const hint = document.getElementById("alphabetViewHint");
  if (hint) hint.classList.add("hidden");
}

function hideAlphabetModal() {
  document.getElementById("alphabetModal").classList.remove("open");
}

function closeAlphabetModal(event) {
  if (event.target.id === "alphabetModal") {
    hideAlphabetModal();
  }
}

function showSoundModal(event) {
  if (event) event.stopPropagation();

  document.getElementById("soundModal").classList.add("open");

  localStorage.setItem("hasOpenedSoundReference", "true");

  const hint = document.getElementById("soundViewHint");
  if (hint) hint.classList.add("hidden");
}

function hideSoundModal() {
  document.getElementById("soundModal").classList.remove("open");
}

function closeSoundModal(event) {
  if (event.target.id === "soundModal") {
    hideSoundModal();
  }
}

function showLessonCompleteModal(lessonId) {
  const modal = document.getElementById("lessonCompleteModal");
  const nextBtn = document.getElementById("nextLessonBtn");

  modal.classList.add("active");

  nextBtn.onclick = () => {
    hideLessonCompleteModal();
    showLearnDashboard();
  };
}

function hideLessonCompleteModal() {
  document.getElementById("lessonCompleteModal").classList.remove("active");
}

function showLessonCheatSheet(title, content) {
  document.getElementById("lessonCheatTitle").textContent = title;
  document.getElementById("lessonCheatContent").innerHTML = content;
  document.getElementById("lessonCheatModal").classList.add("open");
}

function hideLessonCheatSheet() {
  document.getElementById("lessonCheatModal").classList.remove("open");
}

function closeLessonCheatSheet(event) {
  if (event.target.id === "lessonCheatModal") {
    hideLessonCheatSheet();
  }
}

function showOverviewCheatSheet() {
  showLessonCheatSheet(
    "Lesson 1 Cheat Sheet",
    `
      <p class="cheat-intro">
        This is a quick reference for the key ideas in this lesson.  
        It is not meant to replace the lesson—just to help you review quickly.
      </p>

      <div class="cheat-list">
        <div><strong>Koine Greek</strong><span>Means “common” Greek.</span></div>
        <div><strong>NT Language</strong><span>The New Testament was written in everyday Greek.</span></div>
        <div><strong>Main Goal</strong><span>Understand what is written more clearly.</span></div>
        <div><strong>Not a Hidden Code</strong><span>Greek gives clarity, not secret meaning.</span></div>
      </div>
    `
  );
}

function showNounCheatSheet() {
  showLessonCheatSheet(
    "Lesson 4 Cheat Sheet",
    `
      <p class="cheat-intro">
        This is a quick reference for the key ideas in this lesson.  
        It helps you review patterns—not replace learning them step-by-step.
      </p>

      <div class="cheat-list">
        <div><strong>Noun</strong><span>Person, place, thing, or idea.</span></div>
        <div><strong>Subject</strong><span>The one doing the action.</span></div>
        <div><strong>Object</strong><span>The one receiving the action.</span></div>
        <div><strong>-ος</strong><span>Usually points to the subject.</span></div>
        <div><strong>-ον</strong><span>Usually points to the object.</span></div>
        <div><strong>1st declension</strong><span>Mostly feminine. Singular can be η-stem or α-stem: η/α, ης/ας, ῃ/ᾳ, ην/αν.</span></div>
        <div><strong>2nd declension</strong><span>Mostly masculine/neuter: λόγος and ἔργον patterns.</span></div>
        <div><strong>3rd declension</strong><span>Find the stem from the genitive: σάρξ, σαρκός → σαρκ-.</span></div>
        <div><strong>Articles</strong><span>Match the noun and help confirm its role.</span></div>
      </div>
    `
  );
}

function showPrepositionsCheatSheet() {
  showLessonCheatSheet(
    "Lesson 6 Cheat Sheet",
    `
      <p class="cheat-intro">
        Prepositions tell you where, how, or why — and in Greek, each one locks onto a specific case. Case + preposition = precise meaning.
      </p>

      <div class="cheat-list">
        <div><strong>ἐν + dative</strong><span>In / within / by means of — ἐν ἀρχῇ (in the beginning), ἐν χριστῷ (in Christ).</span></div>
        <div><strong>εἰς + accusative</strong><span>Into / toward — εἰς τὸν κόσμον (into the world).</span></div>
        <div><strong>ἐκ + genitive</strong><span>Out of / from — ἐκ τοῦ θεοῦ (out of God).</span></div>
        <div><strong>ἀπό + genitive</strong><span>From / away from — ἀπὸ θεοῦ (from God).</span></div>
        <div><strong>πρός + accusative</strong><span>To / toward / with — πρὸς τὸν θεόν (with God, John 1:1).</span></div>
        <div><strong>διά + genitive</strong><span>Through / by means of — δι᾽ αὐτοῦ (through him).</span></div>
        <div><strong>διά + accusative</strong><span>Because of — διὰ τοῦτο (because of this).</span></div>
        <div><strong>κατά + accusative</strong><span>According to — κατὰ σάρκα (according to flesh).</span></div>
        <div><strong>εἰμί</strong><span>I am: εἰμί, εἶ, ἐστίν, ἐσμέν, ἐστέ, εἰσί(ν).</span></div>
      </div>
    `
  );
}

function showAdjectivesCheatSheet() {
  showLessonCheatSheet(
    "Lesson 7 Cheat Sheet",
    `
      <p class="cheat-intro">
        A quick reference for adjective agreement. Adjectives change their endings to match their noun — always.
      </p>

      <div class="cheat-list">
        <div><strong>Agreement rule</strong><span>Adjective must match its noun in gender, case, and number.</span></div>
        <div><strong>2-1-2 pattern</strong><span>ἀγαθός / ἀγαθή / ἀγαθόν — masculine and neuter use 2nd declension, feminine uses 1st.</span></div>
        <div><strong>Key forms</strong><span>Nom. sg: ἀγαθός, ἀγαθή, ἀγαθόν. Gen. sg: ἀγαθοῦ, ἀγαθῆς, ἀγαθοῦ.</span></div>
        <div><strong>Attributive</strong><span>Inside the article-noun group — directly describes: ὁ ἀγαθὸς λόγος (the good word).</span></div>
        <div><strong>Predicative</strong><span>Outside the group — makes a statement: ὁ λόγος ἀγαθός (the word is good).</span></div>
        <div><strong>πᾶς / πᾶσα / πᾶν</strong><span>All / every — the most common NT adjective.</span></div>
        <div><strong>ἅγιος</strong><span>Holy — πνεῦμα ἅγιον = Holy Spirit.</span></div>
        <div><strong>αἰώνιος</strong><span>Eternal — ζωὴν αἰώνιον = eternal life.</span></div>
        <div><strong>καλός</strong><span>Good / beautiful — ὁ ποιμὴν ὁ καλός = the good shepherd.</span></div>
      </div>
    `
  );
}

function showPronounsCheatSheet() {
  showLessonCheatSheet(
    "Lesson 8 Cheat Sheet",
    `
      <p class="cheat-intro">
        Core pronouns to recognize. When you see one, ask: what noun came before that matches its gender and number?
      </p>

      <div class="cheat-list">
        <div><strong>αὐτός / αὐτή / αὐτό</strong><span>He / she / it — most common pronoun in the NT.</span></div>
        <div><strong>αὐτοῦ / αὐτῆς</strong><span>Of him, his / of her, her (genitive).</span></div>
        <div><strong>αὐτόν / αὐτήν</strong><span>Him / her (accusative — direct object).</span></div>
        <div><strong>οὗτος / αὕτη / τοῦτο</strong><span>This — points to something near or just mentioned.</span></div>
        <div><strong>ἐγώ</strong><span>I — emphatic self-reference. ἐγώ εἰμι = I am.</span></div>
        <div><strong>σύ</strong><span>You (singular).</span></div>
        <div><strong>ἡμεῖς / ὑμεῖς</strong><span>We / you all.</span></div>
        <div><strong>μου / σου · μοι / σοι · με / σε</strong><span>My/your · to me/to you · me/you.</span></div>
        <div><strong>ὅς / ἥ / ὅ</strong><span>Who / which / that — introduces a relative clause.</span></div>
        <div><strong>ἐκεῖνος / ἐκείνη / ἐκεῖνο</strong><span>That one — distant demonstrative.</span></div>
      </div>
    `
  );
}

function showConjunctionsCheatSheet() {
  showLessonCheatSheet(
    "Lesson 9 Cheat Sheet",
    `
      <p class="cheat-intro">
        Read conjunctions first — they tell you the direction before you parse a single noun.
      </p>

      <div class="cheat-list">
        <div><strong>καί</strong><span>And / also / even — most common word in the NT.</span></div>
        <div><strong>δέ (2nd position)</strong><span>But / now / and — soft transition. Always second in its clause.</span></div>
        <div><strong>ἀλλά</strong><span>But (strong) — sharp contrast. Often follows "not... but rather..."</span></div>
        <div><strong>γάρ (2nd position)</strong><span>For / because — gives the reason. Always second in its clause.</span></div>
        <div><strong>οὖν (2nd position)</strong><span>Therefore / so — draws a conclusion. Always second in its clause.</span></div>
        <div><strong>ἵνα</strong><span>In order that / so that — introduces purpose.</span></div>
        <div><strong>ὅτι</strong><span>That / because — introduces reason or content of a statement.</span></div>
      </div>
    `
  );
}

function showHowToReadCheatSheet() {
  showLessonCheatSheet(
    "Lesson 10 Cheat Sheet",
    `
      <p class="cheat-intro">
        Use this as a quick reading checklist. Do not try to translate everything at once.
        Slow down, find the pieces, then build the meaning.
      </p>

      <div class=”cheat-list”>
        <div>
          <strong>0. Read conjunctions</strong>
          <span>γάρ (reason), οὖν (conclusion), δέ (transition), ἀλλά (contrast), ἵνα (purpose). Read these first.</span>
        </div>

        <div>
          <strong>1. Find the verb</strong>
          <span>What is happening or being stated? Example: ἐστιν = is, ἠγάπησεν = loved.</span>
        </div>

        <div>
          <strong>2. Find the subject</strong>
          <span>Look for ὁ/ἡ/οἱ/αἱ — the nominative article. That noun is the subject.</span>
        </div>

        <div>
          <strong>3. Group words</strong>
          <span>Article + noun + adjective travel together. ζωὴν αἰώνιον = “eternal life” (one group).</span>
        </div>

        <div>
          <strong>4. Track pronouns</strong>
          <span>αὐτόν, οὗτος, μου — follow gender and number back to the noun they came from.</span>
        </div>

        <div>
          <strong>5. Use endings + prepositions</strong>
          <span>Endings show role. ἐν + dative = in/by. εἰς + accusative = into/toward.</span>
        </div>

        <div>
          <strong>Big rule</strong>
          <span>Do not stare at the whole sentence. Find the pieces — meaning follows.</span>
        </div>
      </div>
    `
  );
}

function updateLessonTopBar(lesson) {
  const title = document.getElementById("learnLessonTitle");
  const action = document.getElementById("learnTopAction");

  if (!title || !action) return;

  const lessonNumbers = {
    history: "Lesson 1",
    alphabet: "Lesson 2",
    pronunciation: "Lesson 3",
    nouns: "Lesson 4",
    cases: "Lesson 5",
    prepositions: "Lesson 6",
    adjectives: "Lesson 7",
    pronouns: "Lesson 8",
    conjunctions: "Lesson 9",
    howToRead: "Lesson 10"
  };

  title.innerHTML = `
    <span class="top-lesson-kicker">${lessonNumbers[lesson] || "Lesson"}</span>
    <span class="top-lesson-title">${learnLessonTitles[lesson] || "Lesson"}</span>
  `;

  if (lesson === "history") {
    action.innerHTML = `<span class="material-symbols-outlined">description</span>`;
    action.title = "Cheat Sheet";
    action.onclick = showOverviewCheatSheet;
  } else if (lesson === "alphabet") {
    action.innerHTML = `Ω`;
    action.title = "Alphabet Reference";
    action.onclick = showAlphabetModal;
  } else if (lesson === "pronunciation") {
    action.innerHTML = `Ω`;
    action.title = "Sound Reference";
    action.onclick = showSoundModal;
  } else if (lesson === "nouns") {
  action.innerHTML = `<span class="material-symbols-outlined">description</span>`;
  action.title = "Cheat Sheet";
  action.onclick = showNounCheatSheet;
} else if (lesson === "cases") {
  action.innerHTML = `<span class="material-symbols-outlined">table_chart</span>`;
  action.title = "Paradigms";
  action.onclick = openParadigmModal;
} else if (lesson === "prepositions") {
  action.innerHTML = `<span class="material-symbols-outlined">description</span>`;
  action.title = "Cheat Sheet";
  action.onclick = showPrepositionsCheatSheet;
} else if (lesson === "adjectives") {
  action.innerHTML = `<span class="material-symbols-outlined">description</span>`;
  action.title = "Cheat Sheet";
  action.onclick = showAdjectivesCheatSheet;
} else if (lesson === "pronouns") {
  action.innerHTML = `<span class="material-symbols-outlined">description</span>`;
  action.title = "Cheat Sheet";
  action.onclick = showPronounsCheatSheet;
} else if (lesson === "conjunctions") {
  action.innerHTML = `<span class="material-symbols-outlined">description</span>`;
  action.title = "Cheat Sheet";
  action.onclick = showConjunctionsCheatSheet;
} else if (lesson === "howToRead") {
  action.innerHTML = `<span class="material-symbols-outlined">description</span>`;
  action.title = "Cheat Sheet";
  action.onclick = showHowToReadCheatSheet;
} else {
  action.innerHTML = `<span class="material-symbols-outlined">info</span>`;
  action.title = "Info";
  action.onclick = showLearnInfo;
}
}

function openCaseChartModal(event) {
  event.stopPropagation();
  document.getElementById("caseChartModal").classList.add("open");
}

function closeCaseChartModal() {
  document.getElementById("caseChartModal").classList.remove("open");
}

let currentParadigmPage = 0;

const paradigmTitles = [
  "Case Ending Chart",
  "Article Paradigm",
  "λόγος Full Paradigm"
];

function openParadigmModal(event) {
  if (event) event.stopPropagation();
  currentParadigmPage = 0;
  updateParadigmPage();
  document.getElementById("paradigmModal").classList.add("open");
}

function closeParadigmModal() {
  document.getElementById("paradigmModal").classList.remove("open");
}

function changeParadigmPage(direction) {
  currentParadigmPage += direction;

  if (currentParadigmPage < 0) currentParadigmPage = 2;
  if (currentParadigmPage > 2) currentParadigmPage = 0;

  updateParadigmPage();
}

function updateParadigmPage() {
  document.querySelectorAll(".paradigm-page").forEach((page, index) => {
    page.classList.toggle("active", index === currentParadigmPage);
  });

  const title = document.getElementById("paradigmModalTitle");
  if (title) title.textContent = paradigmTitles[currentParadigmPage];

  const dots = document.getElementById("paradigmPageDots");
  if (dots) {
    dots.textContent = ["○", "○", "○"]
      .map((dot, index) => index === currentParadigmPage ? "●" : dot)
      .join(" ");
  }
}

let currentAlphabetPage = 0;

function changeAlphabetPage(direction) {
  currentAlphabetPage += direction;

  if (currentAlphabetPage < 0) currentAlphabetPage = 1;
  if (currentAlphabetPage > 1) currentAlphabetPage = 0;

  document.querySelectorAll("#alphabetModal .alphabet-page").forEach((page, index) => {
    page.classList.toggle("active", index === currentAlphabetPage);
  });

  const dots = document.getElementById("alphabetPageDots");
  if (dots) {
    dots.textContent = currentAlphabetPage === 0 ? "● ○" : "○ ●";
  }

  const title = document.getElementById("alphabetModalTitle");
  const subtitle = document.getElementById("alphabetModalSubtitle");

  if (title) title.textContent = currentAlphabetPage === 0 ? "Greek Alphabet" : "Greek Diphthongs";
  if (subtitle) {
    subtitle.textContent =
      currentAlphabetPage === 0
        ? "Quick reference for letter shapes and names."
        : "Quick reference for vowel pairs that make one sound.";
  }
}

let currentAlphabetPageL3 = 0;

function showAlphabetModalLesson3() {
  currentAlphabetPageL3 = 0;
  updateAlphabetPageL3();
  document.getElementById("alphabetModalLesson3").classList.add("open");
}

function hideAlphabetModalLesson3() {
  document.getElementById("alphabetModalLesson3").classList.remove("open");
}

function closeAlphabetModalLesson3(e) {
  if (e.target.id === "alphabetModalLesson3") {
    hideAlphabetModalLesson3();
  }
}

function changeAlphabetPageL3(direction) {
  currentAlphabetPageL3 += direction;

  if (currentAlphabetPageL3 < 0) currentAlphabetPageL3 = 1;
  if (currentAlphabetPageL3 > 1) currentAlphabetPageL3 = 0;

  updateAlphabetPageL3();
}

function updateAlphabetPageL3() {
  document.querySelectorAll(".alphabet-page-l3").forEach((page, index) => {
    page.classList.toggle("active", index === currentAlphabetPageL3);
  });

  document.getElementById("alphabetDotsL3").textContent =
    currentAlphabetPageL3 === 0 ? "● ○" : "○ ●";

  document.getElementById("alphabetModalTitleL3").textContent =
    currentAlphabetPageL3 === 0 ? "Greek Alphabet" : "Greek Diphthongs";

  document.getElementById("alphabetModalSubtitleL3").textContent =
    currentAlphabetPageL3 === 0
      ? "Quick reference for letter shapes and names."
      : "Vowel pairs that form one sound.";
}

function allRequiredLessonsCompleted() {
  if (getLessonMode() === "advanced") {
    return REQUIRED_ADVANCED_LESSONS.every(id => completedAdvancedLessons[id] === true);
  }
  return REQUIRED_LESSONS.every(id => completedLessons[id] === true);
}

function arePracticeToolsUnlocked() {
  return practiceToolsUnlocked || allRequiredLessonsCompleted();
}

function tryOpenLockedFeature(feature) {
  if (!isFeatureUnlocked(feature)) {
    shakeLockedButton(feature);
    showLockedFeatureModal();
    return;
  }

  const btnMap = {
    vocab: "vocabHomeBtn",
    translate: "translateHomeBtn",
    test: "testHomeBtn"
  };

  const btnId = btnMap[feature];
  localStorage.setItem(`openedUnlocked_${btnId}`, "true");
  updatePracticeToolLocks();

  if (feature === "vocab") showLearnMenu();
  if (feature === "translate") showTranslateMenu();
  if (feature === "test") showTestMenu();
}

function shakeLockedButton(feature) {
  const btnMap = {
    vocab: "vocabHomeBtn",
    translate: "translateHomeBtn",
    test: "testHomeBtn"
  };

  const btn = document.getElementById(btnMap[feature]);
  if (!btn) return;

  btn.classList.remove("lock-shake");
  void btn.offsetWidth;
  btn.classList.add("lock-shake");

  setTimeout(() => {
    btn.classList.remove("lock-shake");
  }, 500);
}

function showLockedFeatureModal() {
  const modal = document.getElementById("lockedFeatureModal");
  const lock = modal?.querySelector(".big-lock");

  if (!modal) return;

updateLockedModalProgress();

  modal.classList.add("open");

  if (lock) {
    lock.classList.remove("lock-shake");
    void lock.offsetWidth;
    lock.classList.add("lock-shake");
  }

  
}

function hideLockedFeatureModal() {
  document.getElementById("lockedFeatureModal")?.classList.remove("open");
}

function closeLockedFeatureModal(event) {
  if (event.target.id === "lockedFeatureModal") {
    hideLockedFeatureModal();
  }
}

function unlockPracticeToolsManually() {
  const modal = document.getElementById("lockedFeatureModal");
  const lock = modal?.querySelector(".big-lock");

  if (lock) {
    lock.classList.remove("lock-shake");
    lock.classList.add("break-open");
  }

  setTimeout(() => {
    practiceToolsUnlocked = true;
    localStorage.setItem("practiceToolsUnlocked", "true");

    hideLockedFeatureModal();
    updatePracticeToolLocks();

    if (lock) lock.classList.remove("break-open");
  }, 650);
}

function updatePracticeToolLocks() {
  const featureMap = {
    vocabHomeBtn:     { feature: "vocab",     unlockedIcon: "spellcheck" },
    translateHomeBtn: { feature: "translate", unlockedIcon: "translate"  },
    testHomeBtn:      { feature: "test",      unlockedIcon: "quiz"       }
  };

  Object.entries(featureMap).forEach(([id, { feature, unlockedIcon }]) => {
    const btn = document.getElementById(id);
    if (!btn) return;

    const unlocked = isFeatureUnlocked(feature);
    btn.classList.toggle("unlocked", unlocked);

    const icon = btn.querySelector(".lock-icon");
    if (icon) {
      icon.textContent = unlockedIcon;
    }
  });
}

function showAllLessonsCompleteModal() {
  const modal = document.getElementById("allLessonsCompleteModal");
  if (modal) modal.classList.add("open");
}

function hideAllLessonsCompleteModal() {
  document.getElementById("allLessonsCompleteModal")?.classList.remove("open");
}

function closeAllLessonsCompleteModal(event) {
  if (event.target.id === "allLessonsCompleteModal") {
    hideAllLessonsCompleteModal();
  }
}
function updateLockedModalProgress() {
  const isAdv = getLessonMode() === "advanced";
  const lessons = isAdv ? REQUIRED_ADVANCED_LESSONS : REQUIRED_LESSONS;
  const completionMap = isAdv ? completedAdvancedLessons : completedLessons;

  const completedCount = lessons.filter(id => completionMap[id] === true).length;

  const progressPercent = Math.round(
    (completedCount / lessons.length) * 100
  );

  const progressAngle = progressPercent * 3.6;

  const lock = document.querySelector("#lockedFeatureModal .progress-lock");
  const text = document.getElementById("lessonUnlockProgressText");

  if (lock) {
    lock.style.setProperty("--lesson-progress-angle", `${progressAngle}deg`);
  }

  if (text) {
    text.textContent = `Progress ${progressPercent}%`;
  }
}

function vocabLessonsCompleted() {
  if (getLessonMode() === "advanced") {
    return ADVANCED_VOCAB_UNLOCK_LESSONS.every(id => completedAdvancedLessons[id] === true);
  }
  return VOCAB_UNLOCK_LESSONS.every(id => completedLessons[id] === true);
}

function isFeatureUnlocked(feature) {
  if (practiceToolsUnlocked) return true;

  if (feature === "vocab") {
    return vocabLessonsCompleted();
  }

  return allRequiredLessonsCompleted();
}
function showVocabUnlockedModal() {

  unlockAchievement("vocabUnlocked");
  const modal = document.getElementById("vocabUnlockedModal");
  if (modal) modal.classList.add("open");
}

function hideVocabUnlockedModal() {
  document.getElementById("vocabUnlockedModal")?.classList.remove("open");
}

function closeVocabUnlockedModal(event) {
  if (event.target.id === "vocabUnlockedModal") {
    hideVocabUnlockedModal();
  }
}
