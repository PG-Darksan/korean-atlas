/* ==========================================================================
   韓国語・韓国文化アトラス — Main Application Controller (app.js)
   Handles:
   - Hero Daily Phrase & Progress Persistence (localStorage)
   - Interactive Hangul Matrix, Double Consonants, Compound Vowels, Batchim, Sound Dojo
   - Hangul Composer Lab, Pronunciation Rules, Kana→Hangul Name Converter, Number/Time Lab
   - Searchable & Bookmarkable Phrasebook + Interactive Verb Conjugator + Hanja Cognates
   - Korean Culture Explorer & History Timeline
   - Interactive SVG South Korea Map & 8 Major Cities Guide
   - 5-Mode Korean Language & Culture Quiz Arena
   - Mobile Drawer, Speech Speed Toggle, Active Nav Highlight & Visitor Counter boot
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.KA_DATA;
  const LABS = window.KA_LABS;

  const STORAGE_KEYS = {
    learnedSyl: "ka_learned_syllables_v1",
    savedPhrases: "ka_saved_phrases_v1",
    bestQuiz: "ka_quiz_best_v1"
  };

  const state = {
    learnedSyllables: new Set(),
    savedPhrases: new Set(),
    bestQuiz: 0,
    dailyIdx: 0,
    selectedRow: 0,
    selectedCol: 0,
    composerCho: 0,
    composerJung: 0,
    composerJong: 0,
    phraseCat: "all",
    phraseQuery: "",
    cultureCat: "all",
    selectedCityId: "seoul",
    selectedVerbIdx: 0,
    quiz: {
      mode: "all",
      questions: [],
      index: 0,
      score: 0,
      streak: 0,
      answered: false
    }
  };

  /* ---------- Utilities ---------- */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function loadProgress() {
    try {
      const syl = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.learnedSyl) || "[]");
      if (Array.isArray(syl)) state.learnedSyllables = new Set(syl);
    } catch (_) {}
    try {
      const ph = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.savedPhrases) || "[]");
      if (Array.isArray(ph)) state.savedPhrases = new Set(ph);
    } catch (_) {}
    try {
      const best = parseInt(window.localStorage.getItem(STORAGE_KEYS.bestQuiz) || "0", 10);
      if (Number.isFinite(best) && best > 0) state.bestQuiz = best;
    } catch (_) {}
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.learnedSyl,
        JSON.stringify(Array.from(state.learnedSyllables))
      );
      window.localStorage.setItem(
        STORAGE_KEYS.savedPhrases,
        JSON.stringify(Array.from(state.savedPhrases))
      );
      window.localStorage.setItem(STORAGE_KEYS.bestQuiz, String(state.bestQuiz));
    } catch (_) {}
    renderProgressStrip();
  }

  function renderProgressStrip() {
    const sylEl = document.getElementById("prog-hangul-count");
    const phEl = document.getElementById("prog-phrase-count");
    const quizEl = document.getElementById("prog-quiz-best");
    if (sylEl) sylEl.textContent = `${state.learnedSyllables.size} / 140`;
    if (phEl) phEl.textContent = `${state.savedPhrases.size} 件`;
    if (quizEl) quizEl.textContent = state.bestQuiz > 0 ? `${state.bestQuiz}%` : "未挑戦";
  }

  /* ---------- Global Speak Delegation ---------- */
  function initGlobalSpeechDelegation() {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-speak]");
      if (!btn) return;
      const text = btn.getAttribute("data-speak");
      const forceSlow = btn.getAttribute("data-slow") === "1" ? true : undefined;
      LABS.speakKorean(text, btn, forceSlow);
    });

    const speedBtn = document.getElementById("speech-speed-toggle");
    if (speedBtn) {
      speedBtn.addEventListener("click", () => {
        const next = LABS.setSlowMode(!LABS.isSlowMode());
        speedBtn.classList.toggle("is-slow", next);
        speedBtn.setAttribute("aria-pressed", String(next));
        const label = speedBtn.querySelector(".speed-val");
        if (label) label.textContent = next ? "0.7x ゆっくり" : "1.0x 標準";
        LABS.showToast(next ? "音声速度を「ゆっくり (0.7x)」にしました" : "音声速度を「標準 (1.0x)」にしました");
      });
    }
  }

  /* ---------- Mobile Navigation Drawer ---------- */
  function initNavigation() {
    const menuBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-drawer");
    if (menuBtn && drawer) {
      menuBtn.addEventListener("click", () => {
        const open = drawer.classList.toggle("is-open");
        menuBtn.setAttribute("aria-expanded", String(open));
      });
      drawer.addEventListener("click", (e) => {
        if (e.target.closest("a")) {
          drawer.classList.remove("is-open");
          menuBtn.setAttribute("aria-expanded", "false");
        }
      });
    }

    // Scroll spy for desktop nav links
    const navLinks = Array.from(document.querySelectorAll(".main-nav .nav-link"));
    const sections = navLinks
      .map((a) => document.querySelector(a.getAttribute("href")))
      .filter(Boolean);

    if ("IntersectionObserver" in window && sections.length) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = "#" + entry.target.id;
              navLinks.forEach((link) => {
                link.classList.toggle("is-active", link.getAttribute("href") === id);
              });
            }
          });
        },
        { rootMargin: "-25% 0px -65% 0px" }
      );
      sections.forEach((sec) => observer.observe(sec));
    }
  }

  /* ---------- Hero Daily Phrase ---------- */
  function initDailyPhrase() {
    const daySeed = new Date().getDate();
    state.dailyIdx = daySeed % DATA.DAILY_PHRASES.length;
    renderDailyPhrase();

    const nextBtn = document.getElementById("daily-phrase-next");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        state.dailyIdx = (state.dailyIdx + 1) % DATA.DAILY_PHRASES.length;
        renderDailyPhrase();
      });
    }
  }

  function renderDailyPhrase() {
    const item = DATA.DAILY_PHRASES[state.dailyIdx];
    const krEl = document.getElementById("daily-phrase-kr");
    const subEl = document.getElementById("daily-phrase-sub");
    const speakBtn = document.getElementById("daily-phrase-speak");
    if (krEl) krEl.textContent = item.kr;
    if (subEl) subEl.textContent = `${item.pron} — ${item.jp}`;
    if (speakBtn) speakBtn.setAttribute("data-speak", item.kr);
  }

  /* ---------- Generic Tabs Helper ---------- */
  function initTabGroup(barId) {
    const bar = document.getElementById(barId);
    if (!bar) return;
    const buttons = Array.from(bar.querySelectorAll("[data-tab-target]"));
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("data-tab-target");
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", String(active));
          const panel = document.getElementById(b.getAttribute("data-tab-target"));
          if (panel) panel.classList.toggle("is-active", active);
        });
        const activePanel = document.getElementById(targetId);
        if (activePanel) activePanel.classList.add("is-active");
      });
    });
  }

  /* ---------- Section 1: Hangul Matrix, Double/Compound, Batchim, Sound Dojo ---------- */
  function initHangulSection() {
    initTabGroup("hangul-tabs");
    renderHangulMatrix();
    renderHangulInspector(0, 0);
    renderDoubleAndCompound();
    renderBatchimCards();
    renderSoundContrasts();

    const markBtn = document.getElementById("inspector-mark-learned");
    if (markBtn) {
      markBtn.addEventListener("click", () => {
        const c = DATA.BASIC_CONSONANTS[state.selectedRow];
        const v = DATA.BASIC_VOWELS[state.selectedCol];
        const ch = String.fromCharCode(0xac00 + (c.choIdx * 21 + v.jungIdx) * 28);
        if (state.learnedSyllables.has(ch)) {
          state.learnedSyllables.delete(ch);
        } else {
          state.learnedSyllables.add(ch);
        }
        saveProgress();
        renderHangulMatrix();
        renderHangulInspector(state.selectedRow, state.selectedCol);
      });
    }
  }

  function renderHangulMatrix() {
    const table = document.getElementById("hangul-matrix-table");
    if (!table) return;

    let html = "<thead><tr><th>子音＼母音</th>";
    DATA.BASIC_VOWELS.forEach((v) => {
      html += `<th class="vowel-head" title="${escapeHtml(v.tip)}"><span class="jamo-big">${v.jamo}</span><span class="jamo-kana">${v.kana}</span></th>`;
    });
    html += "</tr></thead><tbody>";

    DATA.BASIC_CONSONANTS.forEach((c, rIdx) => {
      html += `<tr><th class="consonant-head"><span class="jamo-big">${c.jamo}</span><span class="jamo-kana">${c.roma}</span></th>`;
      DATA.BASIC_VOWELS.forEach((v, cIdx) => {
        const ch = String.fromCharCode(0xac00 + (c.choIdx * 21 + v.jungIdx) * 28);
        const kana = c.kanaRow[cIdx];
        const isSel = rIdx === state.selectedRow && cIdx === state.selectedCol;
        const isLearned = state.learnedSyllables.has(ch);
        html += `<td>
          <button type="button"
            class="syllable-cell${isSel ? " is-selected" : ""}${isLearned ? " is-learned" : ""}"
            data-row="${rIdx}" data-col="${cIdx}"
            aria-label="${ch}（${kana}）">
            <span class="syl-kr">${ch}</span>
            <span class="syl-kana">${kana}</span>
          </button>
        </td>`;
      });
      html += "</tr>";
    });
    html += "</tbody>";
    table.innerHTML = html;

    table.onclick = (e) => {
      const cell = e.target.closest(".syllable-cell");
      if (!cell) return;
      const r = parseInt(cell.getAttribute("data-row"), 10);
      const c = parseInt(cell.getAttribute("data-col"), 10);
      state.selectedRow = r;
      state.selectedCol = c;
      const cons = DATA.BASIC_CONSONANTS[r];
      const vow = DATA.BASIC_VOWELS[c];
      const ch = String.fromCharCode(0xac00 + (cons.choIdx * 21 + vow.jungIdx) * 28);
      // Mark as interacted / learned automatically on click? Let's keep explicit toggle + gentle learning count
      if (!state.learnedSyllables.has(ch)) {
        state.learnedSyllables.add(ch);
        saveProgress();
      }
      renderHangulMatrix();
      renderHangulInspector(r, c);
      LABS.speakKorean(ch);
    };
  }

  function renderHangulInspector(rIdx, cIdx) {
    const cons = DATA.BASIC_CONSONANTS[rIdx];
    const vow = DATA.BASIC_VOWELS[cIdx];
    const ch = String.fromCharCode(0xac00 + (cons.choIdx * 21 + vow.jungIdx) * 28);
    const kana = cons.kanaRow[cIdx];
    const isLearned = state.learnedSyllables.has(ch);

    const glyphEl = document.getElementById("insp-glyph");
    const formulaEl = document.getElementById("insp-formula");
    const readingEl = document.getElementById("insp-reading");
    const ipaEl = document.getElementById("insp-ipa");
    const cTipEl = document.getElementById("insp-c-tip");
    const vTipEl = document.getElementById("insp-v-tip");
    const exEl = document.getElementById("insp-example");
    const speakBtn = document.getElementById("insp-speak-btn");
    const markBtn = document.getElementById("inspector-mark-learned");

    if (glyphEl) glyphEl.textContent = ch;
    if (formulaEl) {
      formulaEl.innerHTML = `<span class="part-c">${cons.jamo}</span> <span>+</span> <span class="part-v">${vow.jamo}</span> <span>=</span> <strong>${ch}</strong>`;
    }
    if (readingEl) readingEl.textContent = `${kana}（${cons.roma === "-/ng" ? "" : cons.roma.split("/")[0]}${vow.roma}）`;
    if (ipaEl) ipaEl.textContent = `子音 ${cons.name} ${cons.ipa} ／ 母音 ${vow.polarity} ${vow.ipa}`;
    if (cTipEl) cTipEl.innerHTML = `<strong>子音 ${cons.jamo}（${cons.type}）：</strong>${escapeHtml(cons.tip)}`;
    if (vTipEl) vTipEl.innerHTML = `<strong>母音 ${vow.jamo}（${vow.kana}）：</strong>${escapeHtml(vow.tip)}`;
    if (exEl) {
      exEl.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div>
            <span class="tag tag-celadon">代表単語</span>
            <strong class="kr" style="font-size:1.15rem;margin-left:8px;">${escapeHtml(cons.example.kr)}</strong>
            <span style="font-size:0.86rem;color:var(--ink-secondary);margin-left:6px;">${escapeHtml(cons.example.pron)}（${escapeHtml(cons.example.jp)}）</span>
          </div>
          <button type="button" class="speak-btn" data-speak="${escapeHtml(cons.example.kr)}">🔊 単語を聴く</button>
        </div>
      `;
    }
    if (speakBtn) speakBtn.setAttribute("data-speak", ch);
    if (markBtn) {
      markBtn.textContent = isLearned ? "✓ 学習済み（クリックで解除）" : "＋ 学習済みにマーク";
    }
  }

  function renderDoubleAndCompound() {
    const doubleWrap = document.getElementById("double-consonants-grid");
    if (doubleWrap) {
      doubleWrap.innerHTML = DATA.DOUBLE_CONSONANTS.map((d) => {
        const sampleSyl = String.fromCharCode(0xac00 + d.choIdx * 21 * 28);
        return `
          <div class="jamo-mini-card">
            <div class="jamo-mini-top">
              <span class="jamo-mini-kr">${d.jamo} <small style="font-size:0.9rem;color:var(--ink-muted);">(${sampleSyl})</small></span>
              <span class="jamo-mini-kana">${d.kana}</span>
            </div>
            <div class="mono" style="font-size:0.72rem;color:var(--ink-muted);margin-bottom:5px;">${d.name} · ${d.ipa}</div>
            <p class="jamo-mini-desc" style="margin:0 0 10px;">${escapeHtml(d.desc)}</p>
            <button type="button" class="speak-btn" style="width:100%;" data-speak="${escapeHtml(d.example.kr)}">
              🔊 ${escapeHtml(d.example.kr)}（${escapeHtml(d.example.jp)}）
            </button>
          </div>
        `;
      }).join("");
    }

    const compoundWrap = document.getElementById("compound-vowels-grid");
    if (compoundWrap) {
      compoundWrap.innerHTML = DATA.COMPOUND_VOWELS.map((v) => {
        const syl = String.fromCharCode(0xac00 + (11 * 21 + v.jungIdx) * 28);
        return `
          <div class="jamo-mini-card">
            <div class="jamo-mini-top">
              <span class="jamo-mini-kr" style="color:var(--vermilion-deep);">${v.jamo} <small style="font-size:0.95rem;color:var(--ink-muted);">(${syl})</small></span>
              <span class="jamo-mini-kana">${v.kana}</span>
            </div>
            <div class="mono" style="font-size:0.72rem;color:var(--ink-muted);margin-bottom:5px;">${v.combo} · ${v.ipa}</div>
            <p class="jamo-mini-desc" style="margin:0 0 10px;">${escapeHtml(v.desc)}</p>
            <button type="button" class="speak-btn" style="width:100%;" data-speak="${escapeHtml(v.example.kr)}">
              🔊 ${escapeHtml(v.example.kr)}（${escapeHtml(v.example.jp)}）
            </button>
          </div>
        `;
      }).join("");
    }
  }

  function renderBatchimCards() {
    const wrap = document.getElementById("batchim-grid");
    if (!wrap) return;
    wrap.innerHTML = DATA.BATCHIM_GROUPS.map((b) => `
      <article class="batchim-card">
        <div class="batchim-head">
          <div style="display:flex;align-items:center;gap:12px;">
            <div class="batchim-rep">${b.rep}</div>
            <div>
              <div style="font-weight:700;font-size:0.96rem;">代表音「${b.rep}」 <span class="mono" style="font-size:0.8rem;color:var(--ink-muted);">${b.ipa}</span></div>
              <div style="font-size:0.8rem;color:var(--vermilion-deep);font-weight:600;">${escapeHtml(b.kanaHint)}</div>
            </div>
          </div>
        </div>
        <div class="batchim-members">該当パッチム：<strong>${escapeHtml(b.members)}</strong></div>
        <p style="margin:0;font-size:0.86rem;color:var(--ink-secondary);line-height:1.6;">${escapeHtml(b.mouth)}</p>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:auto;">
          ${b.examples.map((ex) => `
            <button type="button" class="speak-btn" data-speak="${escapeHtml(ex.kr)}">
              🔊 ${escapeHtml(ex.kr)} <span style="opacity:0.85;">(${escapeHtml(ex.jp)})</span>
            </button>
          `).join("")}
        </div>
      </article>
    `).join("");
  }

  function renderSoundContrasts() {
    const wrap = document.getElementById("sound-contrast-grid");
    if (!wrap) return;
    wrap.innerHTML = DATA.SOUND_CONTRASTS.map((c) => `
      <article class="contrast-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <h3 style="margin:0;font-family:var(--font-serif);font-size:1.08rem;">${escapeHtml(c.title)}</h3>
          <span class="tag tag-vermilion">${escapeHtml(c.badge)}</span>
        </div>
        <div class="contrast-trio${c.isPair ? " is-pair" : ""}">
          ${c.items.map((it) => `
            <button type="button" class="contrast-item" data-speak="${escapeHtml(it.kr)}" title="クリックで発音再生">
              <span class="contrast-kr">${escapeHtml(it.kr)}</span>
              <span class="contrast-type">${escapeHtml(it.type)}</span>
              <span class="contrast-ex">🔊 ${escapeHtml(it.ex)}</span>
            </button>
          `).join("")}
        </div>
        <p style="margin:0;font-size:0.85rem;color:var(--ink-secondary);line-height:1.65;">${escapeHtml(c.tip)}</p>
      </article>
    `).join("");
  }

  /* ---------- Section 2: Interactive Korean Labs ---------- */
  function initLabsSection() {
    initTabGroup("labs-tabs");
    initComposerLab();
    renderPronunciationRules();
    initNameConverter();
    initNumberLab();
  }

  function initComposerLab() {
    const choWrap = document.getElementById("composer-cho-grid");
    const jungWrap = document.getElementById("composer-jung-grid");
    const jongWrap = document.getElementById("composer-jong-grid");
    if (!choWrap || !jungWrap || !jongWrap) return;

    function renderPickers() {
      choWrap.innerHTML = LABS.CHOSEONG.map((c, idx) => `
        <button type="button" class="jamo-pick${idx === state.composerCho ? " is-active" : ""}" data-cho="${idx}">${c.jamo}</button>
      `).join("");
      jungWrap.innerHTML = LABS.JUNGSEONG.map((v, idx) => `
        <button type="button" class="jamo-pick is-vowel${idx === state.composerJung ? " is-active" : ""}" data-jung="${idx}">${v.jamo}</button>
      `).join("");
      jongWrap.innerHTML = LABS.JONGSEONG.map((t, idx) => `
        <button type="button" class="jamo-pick is-batchim${idx === state.composerJong ? " is-active" : ""}" data-jong="${idx}">${t.label}</button>
      `).join("");
    }

    function updateResult(autoSpeak) {
      const res = LABS.composeHangul(state.composerCho, state.composerJung, state.composerJong);
      const charEl = document.getElementById("composer-char");
      const formulaEl = document.getElementById("composer-formula");
      const kanaEl = document.getElementById("composer-kana");
      const metaEl = document.getElementById("composer-meta");
      const speakBtn = document.getElementById("composer-speak-btn");

      if (charEl) charEl.textContent = res.char;
      if (formulaEl) {
        formulaEl.innerHTML = `
          <span class="part-c">初声 ${res.cho.jamo}</span> +
          <span class="part-v">中声 ${res.jung.jamo}</span>
          ${res.jong.jamo ? `+ <span class="part-b">終声 ${res.jong.jamo}</span>` : "+ <span style='color:var(--ink-muted);font-size:0.85rem;'>パッチムなし</span>"}
        `;
      }
      if (kanaEl) kanaEl.textContent = `発音目安：${res.kana}（${res.roma}）`;
      if (metaEl) metaEl.textContent = `Unicode ${res.codeHex} ｜ パッチム代表音：${res.jong.rep}`;
      if (speakBtn) speakBtn.setAttribute("data-speak", res.char);
      if (autoSpeak) LABS.speakKorean(res.char);
    }

    choWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cho]");
      if (!btn) return;
      state.composerCho = parseInt(btn.getAttribute("data-cho"), 10);
      renderPickers();
      updateResult(true);
    });
    jungWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-jung]");
      if (!btn) return;
      state.composerJung = parseInt(btn.getAttribute("data-jung"), 10);
      renderPickers();
      updateResult(true);
    });
    jongWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-jong]");
      if (!btn) return;
      state.composerJong = parseInt(btn.getAttribute("data-jong"), 10);
      renderPickers();
      updateResult(true);
    });

    // Quick preset syllables (한, 글, 국, 빵, 꽃)
    document.querySelectorAll("[data-composer-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [c, v, t] = btn.getAttribute("data-composer-preset").split(",").map(Number);
        state.composerCho = c;
        state.composerJung = v;
        state.composerJong = t;
        renderPickers();
        updateResult(true);
      });
    });

    renderPickers();
    updateResult(false);
  }

  function renderPronunciationRules() {
    const wrap = document.getElementById("pronunciation-rules-grid");
    if (!wrap) return;
    wrap.innerHTML = DATA.PRONUNCIATION_RULES.map((r) => `
      <article class="rule-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:0.96rem;">${escapeHtml(r.rule)}</strong>
          <span class="tag tag-indigo">${escapeHtml(r.badge)}</span>
        </div>
        <div class="rule-transform">
          <span class="rule-written">${escapeHtml(r.written)}</span>
          <span class="rule-arrow">→</span>
          <span class="rule-spoken">[${escapeHtml(r.spoken)}]</span>
          <span style="font-size:0.82rem;color:var(--ink-secondary);">${escapeHtml(r.kana)}</span>
        </div>
        <div style="font-size:0.84rem;color:var(--ink-primary);font-weight:600;">意味：${escapeHtml(r.meaning)}</div>
        <p style="margin:0;font-size:0.84rem;color:var(--ink-secondary);line-height:1.62;">${escapeHtml(r.explain)}</p>
        <div style="margin-top:auto;">
          <button type="button" class="speak-btn" data-speak="${escapeHtml(r.written)}">🔊 ネイティブ発音を聴く</button>
        </div>
      </article>
    `).join("");
  }

  function initNameConverter() {
    const input = document.getElementById("kana-name-input");
    const outKr = document.getElementById("kana-output-kr");
    const notesEl = document.getElementById("kana-output-notes");
    const speakBtn = document.getElementById("kana-speak-btn");
    const copyBtn = document.getElementById("kana-copy-btn");
    if (!input || !outKr) return;

    function runConvert() {
      const res = LABS.kanaToHangul(input.value);
      outKr.textContent = res.hangul || "—";
      if (speakBtn) speakBtn.setAttribute("data-speak", res.hangul);
      if (notesEl) {
        notesEl.innerHTML = res.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("");
      }
    }

    input.addEventListener("input", runConvert);
    document.querySelectorAll("[data-kana-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        input.value = btn.getAttribute("data-kana-preset");
        runConvert();
      });
    });

    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        const txt = outKr.textContent;
        if (!txt || txt === "—") return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(() => {
            LABS.showToast(`「${txt}」をコピーしました`);
          });
        } else {
          LABS.showToast(`ハングル表記：${txt}`);
        }
      });
    }

    runConvert();
  }

  function initNumberLab() {
    const hourEl = document.getElementById("num-hour");
    const minEl = document.getElementById("num-minute");
    const ageEl = document.getElementById("num-age");
    const wonEl = document.getElementById("num-won");
    if (!hourEl || !minEl || !ageEl || !wonEl) return;

    function renderNumbers() {
      const t = LABS.formatKoreanTime(Number(hourEl.value), Number(minEl.value));
      const a = LABS.formatKoreanAge(Number(ageEl.value));
      const w = LABS.formatKoreanWon(Number(wonEl.value));

      const timeVal = document.getElementById("num-time-display");
      const timeKr = document.getElementById("num-time-kr");
      const timeNote = document.getElementById("num-time-note");
      const timeSpeak = document.getElementById("num-time-speak");
      if (timeVal) timeVal.textContent = `${hourEl.value}時${String(minEl.value).padStart(2, "0")}分`;
      if (timeKr) timeKr.textContent = t.display;
      if (timeNote) timeNote.textContent = t.note;
      if (timeSpeak) timeSpeak.setAttribute("data-speak", t.speakText);

      const ageVal = document.getElementById("num-age-display");
      const ageKr = document.getElementById("num-age-kr");
      const ageNote = document.getElementById("num-age-note");
      const ageSpeak = document.getElementById("num-age-speak");
      if (ageVal) ageVal.textContent = `${ageEl.value}歳`;
      if (ageKr) ageKr.textContent = a.display;
      if (ageNote) ageNote.textContent = a.note;
      if (ageSpeak) ageSpeak.setAttribute("data-speak", a.speakText);

      const wonVal = document.getElementById("num-won-display");
      const wonKr = document.getElementById("num-won-kr");
      const wonNote = document.getElementById("num-won-note");
      const wonSpeak = document.getElementById("num-won-speak");
      if (wonVal) wonVal.textContent = `${Number(wonEl.value).toLocaleString("ja-JP")} ウォン（約 ${w.approxJpy} 円）`;
      if (wonKr) wonKr.textContent = w.display;
      if (wonNote) wonNote.textContent = w.note;
      if (wonSpeak) wonSpeak.setAttribute("data-speak", w.speakText);
    }

    [hourEl, minEl, ageEl, wonEl].forEach((el) => el.addEventListener("input", renderNumbers));
    renderNumbers();
  }

  /* ---------- Section 3: Phrasebook & Grammar ---------- */
  function initPhraseAndGrammarSection() {
    const catBar = document.getElementById("phrase-cat-chips");
    const searchInput = document.getElementById("phrase-search");

    if (catBar) {
      catBar.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-phrase-cat]");
        if (!btn) return;
        state.phraseCat = btn.getAttribute("data-phrase-cat");
        catBar.querySelectorAll(".chip-btn").forEach((b) => {
          b.classList.toggle("is-active", b === btn);
        });
        renderPhrases();
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        state.phraseQuery = searchInput.value.trim().toLowerCase();
        renderPhrases();
      });
    }

    renderPhrases();
    initVerbConjugator();
    renderHanjaCognates();
  }

  function renderPhrases() {
    const grid = document.getElementById("phrase-grid");
    const countEl = document.getElementById("phrase-match-count");
    if (!grid) return;

    const filtered = DATA.PHRASES.filter((p) => {
      if (state.phraseCat === "saved" && !state.savedPhrases.has(p.id)) return false;
      if (state.phraseCat !== "all" && state.phraseCat !== "saved" && p.cat !== state.phraseCat) return false;
      if (state.phraseQuery) {
        const hay = `${p.kr} ${p.pron} ${p.kana} ${p.jp} ${p.note} ${p.breakdown}`.toLowerCase();
        return hay.includes(state.phraseQuery);
      }
      return true;
    });

    if (countEl) {
      countEl.textContent = `${filtered.length} / ${DATA.PHRASES.length} フレーズ表示中`;
    }

    if (!filtered.length) {
      grid.innerHTML = `
        <div class="card" style="grid-column:1 / -1;text-align:center;padding:34px;">
          <p style="margin:0;color:var(--ink-secondary);">該当するフレーズがありません。カテゴリを「すべて」に戻すか、別のキーワードでお試しください。</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map((p) => {
      const saved = state.savedPhrases.has(p.id);
      return `
        <article class="phrase-card">
          <div class="phrase-card-top">
            <div>
              <div class="phrase-kr">${escapeHtml(p.kr)}</div>
              <div class="phrase-pron">${escapeHtml(p.pron)} · ${escapeHtml(p.kana)}</div>
            </div>
            <button type="button" class="bookmark-btn${saved ? " is-saved" : ""}" data-bookmark="${p.id}" aria-label="${saved ? "マイ単語帳から外す" : "マイ単語帳に保存"}" title="マイ単語帳に保存">
              ${saved ? "★" : "☆"}
            </button>
          </div>
          <div class="phrase-jp">${escapeHtml(p.jp)}</div>
          <div class="phrase-breakdown">
            <strong>分解：</strong>${escapeHtml(p.breakdown)}<br>
            <strong>ポイント：</strong>${escapeHtml(p.note)}
          </div>
          <div class="phrase-card-footer">
            <span class="tag tag-indigo">${escapeHtml(p.level)}</span>
            <div style="display:flex;gap:6px;">
              <button type="button" class="speak-btn" data-speak="${escapeHtml(p.kr)}">🔊 発音</button>
              <button type="button" class="btn btn-secondary btn-xs" data-speak="${escapeHtml(p.kr)}" data-slow="1">🐢 ゆっくり</button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    grid.onclick = (e) => {
      const bm = e.target.closest("[data-bookmark]");
      if (!bm) return;
      const id = bm.getAttribute("data-bookmark");
      if (state.savedPhrases.has(id)) {
        state.savedPhrases.delete(id);
        LABS.showToast("マイ単語帳から外しました");
      } else {
        state.savedPhrases.add(id);
        LABS.showToast("マイ単語帳に保存しました ★");
      }
      saveProgress();
      renderPhrases();
    };
  }

  function initVerbConjugator() {
    const select = document.getElementById("verb-select");
    if (!select) return;
    select.innerHTML = DATA.VERB_CONJUGATIONS.map(
      (v, idx) => `<option value="${idx}">${escapeHtml(v.dict)}（${escapeHtml(v.jp)}）</option>`
    ).join("");
    select.value = String(state.selectedVerbIdx);
    select.addEventListener("change", () => {
      state.selectedVerbIdx = parseInt(select.value, 10);
      renderVerbConjugator();
    });
    renderVerbConjugator();
  }

  function renderVerbConjugator() {
    const v = DATA.VERB_CONJUGATIONS[state.selectedVerbIdx];
    const ruleEl = document.getElementById("verb-rule-note");
    const formsEl = document.getElementById("verb-forms-grid");
    if (!v || !formsEl) return;

    if (ruleEl) {
      ruleEl.innerHTML = `<strong>辞書形 ${escapeHtml(v.dict)}（語幹：${escapeHtml(v.stem)}）</strong> — ${escapeHtml(v.rule)}`;
    }
    formsEl.innerHTML = `
      <div class="conj-box">
        <div class="conj-label">해요体（日常丁寧・一番よく使う）</div>
        <div class="conj-kr">${escapeHtml(v.haeyo)}</div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:4px;">
          <span style="font-size:0.8rem;color:var(--ink-secondary);">${escapeHtml(v.haeyoPron)}</span>
          <button type="button" class="speak-btn" data-speak="${escapeHtml(v.haeyo)}">🔊</button>
        </div>
      </div>
      <div class="conj-box">
        <div class="conj-label">합니다体（フォーマル丁寧）</div>
        <div class="conj-kr">${escapeHtml(v.hamnida)}</div>
        <div style="display:flex;align-items:center;justify-content:flex-end;margin-top:4px;">
          <button type="button" class="speak-btn" data-speak="${escapeHtml(v.hamnida)}">🔊</button>
        </div>
      </div>
      <div class="conj-box">
        <div class="conj-label">過去形（〜しました）</div>
        <div class="conj-kr">${escapeHtml(v.past)}</div>
        <div style="display:flex;align-items:center;justify-content:flex-end;margin-top:4px;">
          <button type="button" class="speak-btn" data-speak="${escapeHtml(v.past)}">🔊</button>
        </div>
      </div>
      <div class="conj-box">
        <div class="conj-label">否定形（〜しません）</div>
        <div class="conj-kr">${escapeHtml(v.neg)}</div>
        <div style="display:flex;align-items:center;justify-content:flex-end;margin-top:4px;">
          <button type="button" class="speak-btn" data-speak="${escapeHtml(v.neg.replace(/\(.*\)/, ""))}">🔊</button>
        </div>
      </div>
    `;
  }

  function renderHanjaCognates() {
    const wrap = document.getElementById("hanja-cognates-grid");
    if (!wrap) return;
    wrap.innerHTML = DATA.HANJA_COGNATES.map((h) => `
      <button type="button" class="hanja-card" data-speak="${escapeHtml(h.kr)}" title="クリックで発音を再生">
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:6px;">
          <strong class="kr" style="font-size:1.15rem;color:var(--indigo-deep);">${escapeHtml(h.kr)}</strong>
          <span style="font-size:0.78rem;color:var(--vermilion-deep);font-weight:700;">🔊 ${escapeHtml(h.pron)}</span>
        </div>
        <div style="font-size:0.86rem;color:var(--ink-primary);font-weight:600;margin-top:2px;">${escapeHtml(h.jp)}</div>
      </button>
    `).join("");
  }

  /* ---------- Section 5: Korean Culture & History ---------- */
  function initCultureSection() {
    const catBar = document.getElementById("culture-cat-chips");
    if (catBar) {
      catBar.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-culture-cat]");
        if (!btn) return;
        state.cultureCat = btn.getAttribute("data-culture-cat");
        catBar.querySelectorAll(".chip-btn").forEach((b) => {
          b.classList.toggle("is-active", b === btn);
        });
        renderCultureCards();
      });
    }
    renderCultureCards();
    renderHistoryTimeline();
  }

  function renderCultureCards() {
    const wrap = document.getElementById("culture-cards-grid");
    if (!wrap) return;
    const list = DATA.CULTURE_ITEMS.filter(
      (item) => state.cultureCat === "all" || item.cat === state.cultureCat
    );

    wrap.innerHTML = list.map((item) => `
      <article class="culture-card">
        <div class="culture-card-head">
          <div>
            <div class="culture-kr-title">${escapeHtml(item.krTitle)}</div>
            <h3>${escapeHtml(item.title)}</h3>
          </div>
          <button type="button" class="speak-btn" data-speak="${escapeHtml(item.krTitle)}" title="韓国語タイトルを聴く">🔊</button>
        </div>
        <p style="margin:0;font-size:0.9rem;color:var(--ink-secondary);">${escapeHtml(item.summary)}</p>
        <ul class="culture-bullets">
          ${item.bullets.map((b) => `<li>${b}</li>`).join("")}
        </ul>
        <div class="culture-keywords">
          ${item.keywords.map((kw) => `
            <button type="button" class="kw-pill" data-speak="${escapeHtml(kw.kr)}">
              <span class="kr" style="color:var(--indigo-deep);">${escapeHtml(kw.kr)}</span>
              <span style="color:var(--ink-muted);">${escapeHtml(kw.jp)}</span>
            </button>
          `).join("")}
        </div>
      </article>
    `).join("");
  }

  function renderHistoryTimeline() {
    const wrap = document.getElementById("history-timeline");
    if (!wrap) return;
    wrap.innerHTML = DATA.HISTORY_TIMELINE.map((t) => `
      <div class="timeline-step">
        <div class="timeline-era">${escapeHtml(t.era)}</div>
        <div class="timeline-title">${escapeHtml(t.title)}</div>
        <p class="timeline-desc">${escapeHtml(t.desc)}</p>
      </div>
    `).join("");
  }

  /* ---------- Section 6: Interactive South Korea Map & Major Cities ---------- */
  function initCitiesSection() {
    renderCityPinsAndChips();
    renderCityDetail(state.selectedCityId);
    renderTravelTips();
  }

  function selectCity(cityId) {
    state.selectedCityId = cityId;
    renderCityPinsAndChips();
    renderCityDetail(cityId);
  }

  function renderCityPinsAndChips() {
    const pinsLayer = document.getElementById("korea-map-pins");
    const chipBar = document.getElementById("city-selector-row");

    if (pinsLayer) {
      pinsLayer.innerHTML = DATA.CITIES.map((c) => {
        const active = c.id === state.selectedCityId;
        return `
          <g class="map-pin${active ? " is-active" : ""}" data-city="${c.id}" role="button" tabindex="0" aria-label="${escapeHtml(c.nameJp)}を選択">
            ${active ? `<circle cx="${c.x}" cy="${c.y}" r="16" fill="rgba(200,62,55,0.22)" />` : ""}
            <circle class="pin-dot" cx="${c.x}" cy="${c.y}" r="${active ? 8.5 : 6.5}" fill="${active ? "#C83E37" : "#1D4E89"}" stroke="#FAF7F2" stroke-width="2.2" />
            <text x="${c.x + c.labelDx}" y="${c.y + c.labelDy}" font-size="${active ? 13 : 11.5}" font-weight="700" fill="${active ? "#A52721" : "#1A1E26"}" font-family="'Noto Sans JP', sans-serif">${escapeHtml(c.nameJp.replace(/（.*）/, ""))}</text>
          </g>
        `;
      }).join("");

      pinsLayer.onclick = (e) => {
        const pin = e.target.closest("[data-city]");
        if (!pin) return;
        selectCity(pin.getAttribute("data-city"));
      };
      pinsLayer.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          const pin = e.target.closest("[data-city]");
          if (!pin) return;
          e.preventDefault();
          selectCity(pin.getAttribute("data-city"));
        }
      };
    }

    if (chipBar) {
      chipBar.innerHTML = DATA.CITIES.map((c) => `
        <button type="button" class="chip-btn${c.id === state.selectedCityId ? " is-active" : ""}" data-city-chip="${c.id}">
          ${escapeHtml(c.nameJp.replace(/（.*）/, ""))}
        </button>
      `).join("");
      chipBar.onclick = (e) => {
        const btn = e.target.closest("[data-city-chip]");
        if (!btn) return;
        selectCity(btn.getAttribute("data-city-chip"));
      };
    }
  }

  function renderCityDetail(cityId) {
    const city = DATA.CITIES.find((c) => c.id === cityId) || DATA.CITIES[0];
    const panel = document.getElementById("city-detail-panel");
    if (!panel || !city) return;

    panel.innerHTML = `
      <div class="city-detail-head">
        <div>
          <span class="tag tag-indigo">${escapeHtml(city.region)}</span>
          <h3 class="city-name-jp" style="margin-top:8px;">
            ${escapeHtml(city.nameJp)}<span class="city-name-kr">${escapeHtml(city.nameKr)}</span>
          </h3>
          <p style="margin:6px 0 0;color:var(--vermilion-deep);font-weight:600;font-size:0.94rem;">${escapeHtml(city.tagline)}</p>
        </div>
        <button type="button" class="speak-btn" data-speak="${escapeHtml(city.nameKr)}">🔊 地名を聴く</button>
      </div>

      <div class="city-meta-grid">
        <div class="city-meta-box">
          <div class="city-meta-label">アクセス目安</div>
          <div class="city-meta-val">${escapeHtml(city.access)}</div>
        </div>
        <div class="city-meta-box">
          <div class="city-meta-label">人口規模</div>
          <div class="city-meta-val">${escapeHtml(city.population)}</div>
        </div>
        <div class="city-meta-box">
          <div class="city-meta-label">ベストシーズン</div>
          <div class="city-meta-val">${escapeHtml(city.bestSeason)}</div>
        </div>
      </div>

      <p style="margin:0 0 14px;color:var(--ink-secondary);font-size:0.94rem;">${escapeHtml(city.summary)}</p>

      <div class="city-lists-2">
        <div class="city-sub-box">
          <h4>必見スポット</h4>
          <ul>
            ${city.landmarks.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}
          </ul>
        </div>
        <div class="city-sub-box">
          <h4>ご当地グルメ</h4>
          <ul>
            ${city.foods.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}
          </ul>
        </div>
      </div>

      <div class="city-dialect-box">
        <div>
          <span class="tag tag-celadon">${escapeHtml(city.dialect.label)}</span>
          <div class="kr" style="font-size:1.15rem;font-weight:700;margin-top:5px;">${escapeHtml(city.dialect.kr)}</div>
          <div style="font-size:0.84rem;color:var(--ink-secondary);">${escapeHtml(city.dialect.pron)} — ${escapeHtml(city.dialect.jp)}</div>
        </div>
        <button type="button" class="speak-btn" data-speak="${escapeHtml(city.dialect.kr)}">🔊 現地フレーズ</button>
      </div>

      <p style="margin:14px 0 0;font-size:0.85rem;color:var(--ink-secondary);background:var(--bg-hanji);padding:11px 14px;border-radius:10px;">
        <strong>旅のヒント：</strong>${escapeHtml(city.tip)}
      </p>
    `;
  }

  function renderTravelTips() {
    const wrap = document.getElementById("travel-tips-grid");
    if (!wrap) return;
    wrap.innerHTML = DATA.TRAVEL_TIPS.map((t) => `
      <div class="travel-tip-card">
        <h4>${escapeHtml(t.title)}</h4>
        <p>${escapeHtml(t.body)}</p>
      </div>
    `).join("");
  }

  /* ---------- Section 7: Interactive Quiz Arena ---------- */
  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function initQuizSection() {
    const modeBar = document.getElementById("quiz-mode-chips");
    if (modeBar) {
      modeBar.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-quiz-mode]");
        if (!btn) return;
        const mode = btn.getAttribute("data-quiz-mode");
        modeBar.querySelectorAll(".chip-btn").forEach((b) => {
          b.classList.toggle("is-active", b === btn);
        });
        startQuiz(mode);
      });
    }
    startQuiz("all");
  }

  function startQuiz(mode) {
    state.quiz.mode = mode;
    const pool = mode === "all"
      ? shuffle(DATA.QUIZ_BANK).slice(0, 10)
      : shuffle(DATA.QUIZ_BANK.filter((q) => q.cat === mode));

    // Randomize option order while preserving correct answer index
    state.quiz.questions = pool.map((q) => {
      const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.answer }));
      const mixed = shuffle(indexed);
      return {
        id: q.id,
        cat: q.cat,
        audio: q.audio,
        prompt: q.prompt,
        explain: q.explain,
        options: mixed.map((m) => m.text),
        answer: mixed.findIndex((m) => m.isCorrect)
      };
    });
    state.quiz.index = 0;
    state.quiz.score = 0;
    state.quiz.streak = 0;
    state.quiz.answered = false;
    renderQuizStage();
  }

  function renderQuizStage() {
    const stage = document.getElementById("quiz-stage");
    if (!stage) return;
    const qz = state.quiz;

    if (qz.index >= qz.questions.length) {
      const total = qz.questions.length || 1;
      const pct = Math.round((qz.score / total) * 100);
      if (pct > state.bestQuiz) {
        state.bestQuiz = pct;
        saveProgress();
      }
      let rank = "入門ハングルチャレンジャー";
      let msg = "まずは反切表とフレーズ帳で音声を何度も真似してみましょう！";
      if (pct >= 90) {
        rank = "韓国マスター（TOPIK上級クラス）";
        msg = "素晴らしい！発音変化も韓国文化・都市知識もハイレベルです！";
      } else if (pct >= 70) {
        rank = "ソウル旅バッチリ級（中級）";
        msg = "かなり身についています！韓国旅行でそのまま現地会話を楽しめる水準です。";
      } else if (pct >= 50) {
        rank = "ハングル基礎クリア級（初級）";
        msg = "基本はしっかり掴めています。発音変化や方言ももう一歩伸ばしましょう！";
      }

      stage.innerHTML = `
        <div style="text-align:center;padding:18px 8px;">
          <span class="tag tag-celadon">クイズ結果</span>
          <div style="font-family:var(--font-serif);font-size:2.8rem;font-weight:700;color:var(--indigo);margin:10px 0 4px;">
            ${qz.score} / ${total} 問正解（${pct}%）
          </div>
          <div style="font-size:1.1rem;font-weight:700;color:var(--vermilion-deep);margin-bottom:8px;">称号：${escapeHtml(rank)}</div>
          <p style="color:var(--ink-secondary);max-width:48ch;margin:0 auto 22px;">${escapeHtml(msg)}</p>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="quiz-retry-btn">もう一度チャレンジ</button>
            <button type="button" class="btn btn-secondary" id="quiz-all-btn">総合ミックス10問へ</button>
          </div>
        </div>
      `;
      const retry = document.getElementById("quiz-retry-btn");
      const allBtn = document.getElementById("quiz-all-btn");
      if (retry) retry.addEventListener("click", () => startQuiz(qz.mode));
      if (allBtn) {
        allBtn.addEventListener("click", () => {
          document.querySelectorAll("#quiz-mode-chips .chip-btn").forEach((b) => {
            b.classList.toggle("is-active", b.getAttribute("data-quiz-mode") === "all");
          });
          startQuiz("all");
        });
      }
      return;
    }

    const cur = qz.questions[qz.index];
    const progressPct = Math.round((qz.index / qz.questions.length) * 100);
    const catLabels = { hangul: "ハングル読み", grammar: "発音変化・文法", phrase: "フレーズ・漢字語", culture: "韓国文化・都市" };
    const letters = ["A", "B", "C", "D"];

    stage.innerHTML = `
      <div class="quiz-header-bar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="tag tag-indigo">Q${qz.index + 1} / ${qz.questions.length}</span>
          <span class="tag tag-ochre">${escapeHtml(catLabels[cur.cat] || "総合")}</span>
        </div>
        <div style="display:flex;align-items:center;gap:12px;font-size:0.86rem;color:var(--ink-secondary);">
          <span>正解数：<strong class="mono" style="color:var(--indigo);">${qz.score}</strong></span>
          <span>連続：<strong class="mono" style="color:var(--vermilion);">${qz.streak}</strong></span>
        </div>
      </div>

      <div class="quiz-progress-track">
        <div class="quiz-progress-fill" style="width:${progressPct}%;"></div>
      </div>

      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:16px;">
        <h3 class="quiz-question-text" style="margin:0;flex:1 1 320px;">${escapeHtml(cur.prompt)}</h3>
        ${cur.audio ? `<button type="button" class="speak-btn" data-speak="${escapeHtml(cur.audio)}">🔊 ヒント音声を聴く</button>` : ""}
      </div>

      <div class="quiz-options" id="quiz-options-wrap">
        ${cur.options.map((opt, idx) => `
          <button type="button" class="quiz-opt-btn" data-opt="${idx}">
            <span class="quiz-opt-letter">${letters[idx]}</span>
            <span>${escapeHtml(opt)}</span>
          </button>
        `).join("")}
      </div>

      <div id="quiz-feedback-area"></div>
    `;

    const optWrap = document.getElementById("quiz-options-wrap");
    if (optWrap) {
      optWrap.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-opt]");
        if (!btn || qz.answered) return;
        qz.answered = true;
        const picked = parseInt(btn.getAttribute("data-opt"), 10);
        const isRight = picked === cur.answer;
        if (isRight) {
          qz.score += 1;
          qz.streak += 1;
        } else {
          qz.streak = 0;
        }

        optWrap.querySelectorAll(".quiz-opt-btn").forEach((b) => {
          const i = parseInt(b.getAttribute("data-opt"), 10);
          b.disabled = true;
          if (i === cur.answer) b.classList.add("is-correct");
          if (i === picked && !isRight) b.classList.add("is-wrong");
        });

        const fb = document.getElementById("quiz-feedback-area");
        if (fb) {
          fb.innerHTML = `
            <div class="quiz-feedback ${isRight ? "is-ok" : "is-ng"}">
              <div style="font-weight:700;margin-bottom:4px;">${isRight ? "◎ 正解！" : "× 惜しい！ 正解は「" + escapeHtml(cur.options[cur.answer]) + "」"}</div>
              <div>${escapeHtml(cur.explain)}</div>
              <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
                <button type="button" class="btn btn-primary btn-sm" id="quiz-next-btn">
                  ${qz.index + 1 < qz.questions.length ? "次の問題へ →" : "結果を見る →"}
                </button>
                ${cur.audio ? `<button type="button" class="speak-btn" data-speak="${escapeHtml(cur.audio)}">🔊 もう一度発音を聴く</button>` : ""}
              </div>
            </div>
          `;
          const nextBtn = document.getElementById("quiz-next-btn");
          if (nextBtn) {
            nextBtn.addEventListener("click", () => {
              qz.index += 1;
              qz.answered = false;
              renderQuizStage();
            });
          }
        }
      });
    }
  }

  /* ---------- Bootstrap ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    loadProgress();
    renderProgressStrip();
    initGlobalSpeechDelegation();
    initNavigation();
    initDailyPhrase();
    initHangulSection();
    initLabsSection();
    initPhraseAndGrammarSection();
    initCultureSection();
    initCitiesSection();
    initQuizSection();

    if (typeof window.initKAVisitorCounter === "function") {
      window.initKAVisitorCounter();
    }
  });
})();
