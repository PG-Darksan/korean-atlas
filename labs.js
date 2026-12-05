/* ==========================================================================
   韓国語・韓国文化アトラス — Interactive Linguistic Labs & Audio Engine
   1. Web Speech API Korean Pronunciation Engine (ko-KR, normal/slow)
   2. Real Unicode Hangul Syllable Composer (19 × 21 × 28 = 11,172 syllables)
   3. Japanese Kana → Authentic Korean Hangul Converter (国立国語院 外来語表記法準拠)
   4. Native & Sino-Korean Numbers / Time / Age / Won Converter
   ========================================================================== */

window.KA_LABS = (function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Korean Speech Synthesis Engine (Web Speech API)
     ------------------------------------------------------------------------ */
  let slowMode = false;
  let cachedKoVoice = null;
  let toastTimer = null;

  function showToast(msg) {
    const el = document.getElementById("ka-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      el.classList.remove("is-visible");
    }, 2600);
  }

  function pickKoreanVoice() {
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return cachedKoVoice;
    const koVoices = voices.filter((v) => /^ko([-_]|$)/i.test(v.lang));
    if (!koVoices.length) return null;
    // Prefer Google / Yuna / Sora / natural voices if present
    const preferred =
      koVoices.find((v) => /Google|Yuna|Sora|Natural|Online/i.test(v.name)) ||
      koVoices[0];
    cachedKoVoice = preferred;
    return preferred;
  }

  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = () => {
      pickKoreanVoice();
    };
  }

  function speakKorean(text, triggerBtn, forceSlow) {
    if (!text) return;
    if (!("speechSynthesis" in window)) {
      showToast("お使いのブラウザは音声読み上げに非対応です（カタカナ読みをご参照ください）");
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "ko-KR";
      const voice = pickKoreanVoice();
      if (voice) utter.voice = voice;
      const useSlow = typeof forceSlow === "boolean" ? forceSlow : slowMode;
      utter.rate = useSlow ? 0.68 : 0.94;
      utter.pitch = 1.0;

      if (triggerBtn) {
        triggerBtn.classList.add("is-speaking");
        const cleanup = () => triggerBtn.classList.remove("is-speaking");
        utter.onend = cleanup;
        utter.onerror = cleanup;
        window.setTimeout(cleanup, 5000);
      }

      window.speechSynthesis.speak(utter);
    } catch (_) {
      showToast("音声再生を開始できませんでした。ブラウザの音声設定をご確認ください。");
    }
  }

  function setSlowMode(val) {
    slowMode = Boolean(val);
    return slowMode;
  }

  function isSlowMode() {
    return slowMode;
  }

  /* ------------------------------------------------------------------------
     2. Real Unicode Hangul Syllable Composer (0xAC00 + (L*21 + V)*28 + T)
     ------------------------------------------------------------------------ */
  const CHOSEONG = [
    { jamo: "ㄱ", roma: "g", kana: "ガ/カ" },
    { jamo: "ㄲ", roma: "kk", kana: "ッカ" },
    { jamo: "ㄴ", roma: "n", kana: "ナ" },
    { jamo: "ㄷ", roma: "d", kana: "ダ/タ" },
    { jamo: "ㄸ", roma: "tt", kana: "ッタ" },
    { jamo: "ㄹ", roma: "r", kana: "ラ" },
    { jamo: "ㅁ", roma: "m", kana: "マ" },
    { jamo: "ㅂ", roma: "b", kana: "バ/パ" },
    { jamo: "ㅃ", roma: "pp", kana: "ッパ" },
    { jamo: "ㅅ", roma: "s", kana: "サ" },
    { jamo: "ㅆ", roma: "ss", kana: "ッサ" },
    { jamo: "ㅇ", roma: "", kana: "（無音）" },
    { jamo: "ㅈ", roma: "j", kana: "ジャ/チャ" },
    { jamo: "ㅉ", roma: "jj", kana: "ッチャ" },
    { jamo: "ㅊ", roma: "ch", kana: "チャ" },
    { jamo: "ㅋ", roma: "k", kana: "カ(強)" },
    { jamo: "ㅌ", roma: "t", kana: "タ(強)" },
    { jamo: "ㅍ", roma: "p", kana: "パ(強)" },
    { jamo: "ㅎ", roma: "h", kana: "ハ" }
  ];

  const JUNGSEONG = [
    { jamo: "ㅏ", roma: "a", kana: "ア" },
    { jamo: "ㅐ", roma: "ae", kana: "エ" },
    { jamo: "ㅑ", roma: "ya", kana: "ヤ" },
    { jamo: "ㅒ", roma: "yae", kana: "イェ" },
    { jamo: "ㅓ", roma: "eo", kana: "オ(広)" },
    { jamo: "ㅔ", roma: "e", kana: "エ" },
    { jamo: "ㅕ", roma: "yeo", kana: "ヨ(広)" },
    { jamo: "ㅖ", roma: "ye", kana: "イェ" },
    { jamo: "ㅗ", roma: "o", kana: "オ(丸)" },
    { jamo: "ㅘ", roma: "wa", kana: "ワ" },
    { jamo: "ㅙ", roma: "wae", kana: "ウェ" },
    { jamo: "ㅚ", roma: "oe", kana: "ウェ" },
    { jamo: "ㅛ", roma: "yo", kana: "ヨ(丸)" },
    { jamo: "ㅜ", roma: "u", kana: "ウ(丸)" },
    { jamo: "ㅝ", roma: "wo", kana: "ウォ" },
    { jamo: "ㅞ", roma: "we", kana: "ウェ" },
    { jamo: "ㅟ", roma: "wi", kana: "ウィ" },
    { jamo: "ㅠ", roma: "yu", kana: "ユ(丸)" },
    { jamo: "ㅡ", roma: "eu", kana: "ウ(横)" },
    { jamo: "ㅢ", roma: "ui", kana: "ウイ" },
    { jamo: "ㅣ", roma: "i", kana: "イ" }
  ];

  const JONGSEONG = [
    { jamo: "", label: "なし", roma: "", rep: "なし", kanaEnd: "" },
    { jamo: "ㄱ", label: "ㄱ", roma: "k", rep: "ㄱ [k̚]", kanaEnd: "ッ(ク)" },
    { jamo: "ㄲ", label: "ㄲ", roma: "k", rep: "ㄱ [k̚]", kanaEnd: "ッ(ク)" },
    { jamo: "ㄳ", label: "ㄳ", roma: "k", rep: "ㄱ [k̚]", kanaEnd: "ッ(ク)" },
    { jamo: "ㄴ", label: "ㄴ", roma: "n", rep: "ㄴ [n]", kanaEnd: "ン(舌先)" },
    { jamo: "ㄵ", label: "ㄵ", roma: "n", rep: "ㄴ [n]", kanaEnd: "ン(舌先)" },
    { jamo: "ㄶ", label: "ㄶ", roma: "n", rep: "ㄴ [n]", kanaEnd: "ン(舌先)" },
    { jamo: "ㄷ", label: "ㄷ", roma: "t", rep: "ㄷ [t̚]", kanaEnd: "ッ(舌先)" },
    { jamo: "ㄹ", label: "ㄹ", roma: "l", rep: "ㄹ [l]", kanaEnd: "ル(L)" },
    { jamo: "ㄺ", label: "ㄺ", roma: "k", rep: "ㄱ [k̚]", kanaEnd: "ッ(ク)" },
    { jamo: "ㄻ", label: "ㄻ", roma: "m", rep: "ㅁ [m]", kanaEnd: "ム(唇)" },
    { jamo: "ㄼ", label: "ㄼ", roma: "l", rep: "ㄹ [l]", kanaEnd: "ル(L)" },
    { jamo: "ㄽ", label: "ㄽ", roma: "l", rep: "ㄹ [l]", kanaEnd: "ル(L)" },
    { jamo: "ㄾ", label: "ㄾ", roma: "l", rep: "ㄹ [l]", kanaEnd: "ル(L)" },
    { jamo: "ㄿ", label: "ㄿ", roma: "p", rep: "ㅂ [p̚]", kanaEnd: "ッ(プ)" },
    { jamo: "ㅀ", label: "ㅀ", roma: "l", rep: "ㄹ [l]", kanaEnd: "ル(L)" },
    { jamo: "ㅁ", label: "ㅁ", roma: "m", rep: "ㅁ [m]", kanaEnd: "ム(唇)" },
    { jamo: "ㅂ", label: "ㅂ", roma: "p", rep: "ㅂ [p̚]", kanaEnd: "ッ(プ)" },
    { jamo: "ㅄ", label: "ㅄ", roma: "p", rep: "ㅂ [p̚]", kanaEnd: "ッ(プ)" },
    { jamo: "ㅅ", label: "ㅅ", roma: "t", rep: "ㄷ [t̚]", kanaEnd: "ッ(舌先)" },
    { jamo: "ㅆ", label: "ㅆ", roma: "t", rep: "ㄷ [t̚]", kanaEnd: "ッ(舌先)" },
    { jamo: "ㅇ", label: "ㅇ", roma: "ng", rep: "ㅇ [ŋ]", kanaEnd: "ン(喉)" },
    { jamo: "ㅈ", label: "ㅈ", roma: "t", rep: "ㄷ [t̚]", kanaEnd: "ッ(舌先)" },
    { jamo: "ㅊ", label: "ㅊ", roma: "t", rep: "ㄷ [t̚]", kanaEnd: "ッ(舌先)" },
    { jamo: "ㅋ", label: "ㅋ", roma: "k", rep: "ㄱ [k̚]", kanaEnd: "ッ(ク)" },
    { jamo: "ㅌ", label: "ㅌ", roma: "t", rep: "ㄷ [t̚]", kanaEnd: "ッ(舌先)" },
    { jamo: "ㅍ", label: "ㅍ", roma: "p", rep: "ㅂ [p̚]", kanaEnd: "ッ(プ)" },
    { jamo: "ㅎ", label: "ㅎ", roma: "t", rep: "ㄷ [t̚]", kanaEnd: "ッ(舌先)" }
  ];

  // Simplified CV Kana map for Hangul Composer display
  const CV_KANA_BASE = {
    "ㄱ": { a: "カ/ガ", ae: "ケ/ゲ", ya: "キャ", yae: "キェ", eo: "コ/ゴ", e: "ケ/ゲ", yeo: "キョ", ye: "キェ", o: "コ/ゴ", wa: "クァ", wae: "クェ", oe: "クェ", yo: "キョ", u: "ク/グ", wo: "クォ", we: "クェ", wi: "クィ", yu: "キュ", eu: "ク/グ", ui: "キ", i: "キ/ギ" },
    "ㄲ": { a: "ッカ", ae: "ッケ", ya: "ッキャ", yae: "ッキェ", eo: "ッコ", e: "ッケ", yeo: "ッキョ", ye: "ッキェ", o: "ッコ", wa: "ックァ", wae: "ックェ", oe: "ックェ", yo: "ッキョ", u: "ック", wo: "ックォ", we: "ックェ", wi: "ックィ", yu: "ッキュ", eu: "ック", ui: "ッキ", i: "ッキ" },
    "ㄴ": { a: "ナ", ae: "ネ", ya: "ニャ", yae: "ニェ", eo: "ノ", e: "ネ", yeo: "ニョ", ye: "ニェ", o: "ノ", wa: "ヌァ", wae: "ヌェ", oe: "ヌェ", yo: "ニョ", u: "ヌ", wo: "ヌォ", we: "ヌェ", wi: "ヌィ", yu: "ニュ", eu: "ヌ", ui: "ニ", i: "ニ" },
    "ㄷ": { a: "タ/ダ", ae: "テ/デ", ya: "チャ", yae: "チェ", eo: "ト/ド", e: "テ/デ", yeo: "チョ", ye: "チェ", o: "ト/ド", wa: "トゥァ", wae: "トゥェ", oe: "トゥェ", yo: "ティョ", u: "トゥ/ドゥ", wo: "トゥォ", we: "トゥェ", wi: "トゥィ", yu: "デュ", eu: "トゥ/ドゥ", ui: "ディ", i: "ティ/ディ" },
    "ㄸ": { a: "ッタ", ae: "ッテ", ya: "ッチャ", yae: "ッチェ", eo: "ット", e: "ッテ", yeo: "ッチョ", ye: "ッチェ", o: "ット", wa: "ットゥァ", wae: "ットゥェ", oe: "ットゥェ", yo: "ッティョ", u: "ットゥ", wo: "ットゥォ", we: "ットゥェ", wi: "ットゥィ", yu: "ッデュ", eu: "ットゥ", ui: "ッティ", i: "ッティ" },
    "ㄹ": { a: "ラ", ae: "レ", ya: "リャ", yae: "リェ", eo: "ロ", e: "レ", yeo: "リョ", ye: "リェ", o: "ロ", wa: "ルァ", wae: "ルェ", oe: "ルェ", yo: "リョ", u: "ル", wo: "ルォ", we: "ルェ", wi: "ルィ", yu: "リュ", eu: "ル", ui: "リ", i: "リ" },
    "ㅁ": { a: "マ", ae: "メ", ya: "ミャ", yae: "ミェ", eo: "モ", e: "メ", yeo: "ミョ", ye: "ミェ", o: "モ", wa: "ムァ", wae: "ムェ", oe: "ムェ", yo: "ミョ", u: "ム", wo: "ムォ", we: "ムェ", wi: "ムィ", yu: "ミュ", eu: "ム", ui: "ミ", i: "ミ" },
    "ㅂ": { a: "パ/バ", ae: "ペ/ベ", ya: "ピャ", yae: "ピェ", eo: "ポ/ボ", e: "ペ/ベ", yeo: "ピョ", ye: "ピェ", o: "ポ/ボ", wa: "プァ", wae: "プェ", oe: "プェ", yo: "ピョ", u: "プ/ブ", wo: "プォ", we: "プェ", wi: "プィ", yu: "ピュ", eu: "プ/ブ", ui: "ピ", i: "ピ/ビ" },
    "ㅃ": { a: "ッパ", ae: "ッペ", ya: "ッピャ", yae: "ッピェ", eo: "ッポ", e: "ッペ", yeo: "ッピョ", ye: "ッピェ", o: "ッポ", wa: "ップァ", wae: "ップェ", oe: "ップェ", yo: "ッピョ", u: "ップ", wo: "ップォ", we: "ップェ", wi: "ップィ", yu: "ッピュ", eu: "ップ", ui: "ッピ", i: "ッピ" },
    "ㅅ": { a: "サ", ae: "セ", ya: "シャ", yae: "シェ", eo: "ソ", e: "セ", yeo: "ショ", ye: "シェ", o: "ソ", wa: "スァ", wae: "スェ", oe: "スェ", yo: "ショ", u: "ス", wo: "スォ", we: "スェ", wi: "スィ", yu: "シュ", eu: "ス", ui: "シ", i: "シ" },
    "ㅆ": { a: "ッサ", ae: "ッセ", ya: "ッシャ", yae: "ッシェ", eo: "ッソ", e: "ッセ", yeo: "ッショ", ye: "ッシェ", o: "ッソ", wa: "ッスァ", wae: "ッスェ", oe: "ッスェ", yo: "ッショ", u: "ッス", wo: "ッスォ", we: "ッスェ", wi: "ッスィ", yu: "ッシュ", eu: "ッス", ui: "ッシ", i: "ッシ" },
    "ㅇ": { a: "ア", ae: "エ", ya: "ヤ", yae: "イェ", eo: "オ", e: "エ", yeo: "ヨ", ye: "イェ", o: "オ", wa: "ワ", wae: "ウェ", oe: "ウェ", yo: "ヨ", u: "ウ", wo: "ウォ", we: "ウェ", wi: "ウィ", yu: "ユ", eu: "ウ", ui: "ウイ", i: "イ" },
    "ㅈ": { a: "チャ/ジャ", ae: "チェ/ジェ", ya: "チャ", yae: "チェ", eo: "チョ/ジョ", e: "チェ/ジェ", yeo: "チョ", ye: "チェ", o: "チョ/ジョ", wa: "チュァ", wae: "チュェ", oe: "チュェ", yo: "チョ", u: "チュ/ジュ", wo: "チュォ", we: "チュェ", wi: "チュィ", yu: "チュ", eu: "チュ/ジュ", ui: "チ", i: "チ/ジ" },
    "ㅉ": { a: "ッチャ", ae: "ッチェ", ya: "ッチャ", yae: "ッチェ", eo: "ッチョ", e: "ッチェ", yeo: "ッチョ", ye: "ッチェ", o: "ッチョ", wa: "ッチュァ", wae: "ッチュェ", oe: "ッチュェ", yo: "ッチョ", u: "ッチュ", wo: "ッチュォ", we: "ッチュェ", wi: "ッチュィ", yu: "ッチュ", eu: "ッチュ", ui: "ッチ", i: "ッチ" },
    "ㅊ": { a: "チャ", ae: "チェ", ya: "チャ", yae: "チェ", eo: "チョ", e: "チェ", yeo: "チョ", ye: "チェ", o: "チョ", wa: "チュァ", wae: "チュェ", oe: "チュェ", yo: "チョ", u: "チュ", wo: "チュォ", we: "チュェ", wi: "チュィ", yu: "チュ", eu: "チュ", ui: "チ", i: "チ" },
    "ㅋ": { a: "カ", ae: "ケ", ya: "キャ", yae: "キェ", eo: "コ", e: "ケ", yeo: "キョ", ye: "キェ", o: "コ", wa: "クァ", wae: "クェ", oe: "クェ", yo: "キョ", u: "ク", wo: "クォ", we: "クェ", wi: "クィ", yu: "キュ", eu: "ク", ui: "キ", i: "キ" },
    "ㅌ": { a: "タ", ae: "テ", ya: "チャ", yae: "チェ", eo: "ト", e: "テ", yeo: "チョ", ye: "チェ", o: "ト", wa: "トゥァ", wae: "トゥェ", oe: "トゥェ", yo: "ティョ", u: "トゥ", wo: "トゥォ", we: "トゥェ", wi: "トゥィ", yu: "チュ", eu: "トゥ", ui: "ティ", i: "ティ" },
    "ㅍ": { a: "パ", ae: "ペ", ya: "ピャ", yae: "ピェ", eo: "ポ", e: "ペ", yeo: "ピョ", ye: "ピェ", o: "ポ", wa: "プァ", wae: "プェ", oe: "プェ", yo: "ピョ", u: "プ", wo: "プォ", we: "プェ", wi: "プィ", yu: "ピュ", eu: "プ", ui: "ピ", i: "ピ" },
    "ㅎ": { a: "ハ", ae: "ヘ", ya: "ヒャ", yae: "ヒェ", eo: "ホ", e: "ヘ", yeo: "ヒョ", ye: "ヒェ", o: "ホ", wa: "ファ", wae: "フェ", oe: "フェ", yo: "ヒョ", u: "フ", wo: "フォ", we: "フェ", wi: "フィ", yu: "ヒュ", eu: "フ", ui: "ヒ", i: "ヒ" }
  };

  function composeHangul(choIdx, jungIdx, jongIdx) {
    const c = Math.max(0, Math.min(18, choIdx));
    const v = Math.max(0, Math.min(20, jungIdx));
    const t = Math.max(0, Math.min(27, jongIdx));
    const code = 0xac00 + (c * 21 + v) * 28 + t;
    const ch = String.fromCharCode(code);
    const cho = CHOSEONG[c];
    const jung = JUNGSEONG[v];
    const jong = JONGSEONG[t];
    const baseKana = (CV_KANA_BASE[cho.jamo] && CV_KANA_BASE[cho.jamo][jung.roma]) || (cho.kana + jung.kana);
    const fullKana = jong.kanaEnd ? `${baseKana}＋${jong.kanaEnd}` : baseKana;
    const roma = `${cho.roma}${jung.roma}${jong.roma}`;

    return {
      char: ch,
      codeHex: "U+" + code.toString(16).toUpperCase(),
      cho,
      jung,
      jong,
      kana: fullKana,
      roma
    };
  }

  /* ------------------------------------------------------------------------
     3. Japanese Kana → Authentic Korean Hangul Converter
        Follows Korean National Institute of Korean Language (国立国語院)
        Japanese Loanword Transcription Rules (e.g. たなか → 다나카, さくら → 사쿠라)
     ------------------------------------------------------------------------ */
  function toHiragana(str) {
    return str.replace(/[\u30A1-\u30F6]/g, (m) =>
      String.fromCharCode(m.charCodeAt(0) - 0x60)
    );
  }

  function addBatchimToPrev(chars, jongIndex) {
    if (!chars.length) return false;
    const last = chars[chars.length - 1];
    const code = last.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const offset = code - 0xac00;
      const jong = offset % 28;
      if (jong === 0) {
        chars[chars.length - 1] = String.fromCharCode(code + jongIndex);
        return true;
      }
    }
    return false;
  }

  const KANA_2_INITIAL = {
    "きゃ": "갸", "きゅ": "규", "きょ": "교",
    "しゃ": "샤", "しゅ": "슈", "しょ": "쇼",
    "ちゃ": "자", "ちゅ": "주", "ちょ": "조",
    "にゃ": "냐", "にゅ": "뉴", "にょ": "뇨",
    "ひゃ": "햐", "ひゅ": "휴", "ひょ": "효",
    "みゃ": "먀", "みゅ": "뮤", "みょ": "묘",
    "りゃ": "랴", "りゅ": "류", "りょ": "료",
    "ぎゃ": "갸", "ぎゅ": "규", "ぎょ": "교",
    "じゃ": "자", "じゅ": "주", "じょ": "조",
    "ぢゃ": "자", "ぢゅ": "주", "ぢょ": "조",
    "びゃ": "뱌", "びゅ": "뷰", "びょ": "뵤",
    "ぴゃ": "퍄", "ぴゅ": "퓨", "ぴょ": "표",
    "てぃ": "티", "でぃ": "디", "とぅ": "투", "どぅ": "두",
    "ふぁ": "파", "ふぃ": "피", "ふぇ": "페", "ふぉ": "포",
    "うぃ": "위", "うぇ": "웨", "うぉ": "워",
    "しぇ": "셰", "ちぇ": "체", "じぇ": "제",
    "つぁ": "차", "つぃ": "치", "つぇ": "체", "つぉ": "초",
    "ゔぁ": "바", "ゔぃ": "비", "ゔぇ": "베", "ゔぉ": "보"
  };

  const KANA_2_MEDIAL = Object.assign({}, KANA_2_INITIAL, {
    "きゃ": "캬", "きゅ": "큐", "きょ": "쿄",
    "ちゃ": "차", "ちゅ": "추", "ちょ": "초"
  });

  const KANA_1_INITIAL = {
    "あ": "아", "い": "이", "う": "우", "え": "에", "お": "오",
    "か": "가", "き": "기", "く": "구", "け": "게", "こ": "고",
    "さ": "사", "し": "시", "す": "스", "せ": "세", "そ": "소",
    "た": "다", "ち": "지", "つ": "쓰", "て": "데", "と": "도",
    "な": "나", "に": "니", "ぬ": "누", "ね": "네", "の": "노",
    "は": "하", "ひ": "히", "ふ": "후", "へ": "헤", "ほ": "호",
    "ま": "마", "み": "미", "む": "무", "め": "메", "も": "모",
    "や": "야", "ゆ": "유", "よ": "요",
    "ら": "라", "り": "리", "る": "루", "れ": "레", "ろ": "로",
    "わ": "와", "を": "오",
    "が": "가", "ぎ": "기", "ぐ": "구", "げ": "게", "ご": "고",
    "ざ": "자", "じ": "지", "ず": "즈", "ぜ": "제", "ぞ": "조",
    "だ": "다", "ぢ": "지", "づ": "즈", "で": "데", "ど": "도",
    "ば": "바", "び": "비", "ぶ": "부", "べ": "베", "ぼ": "보",
    "ぱ": "파", "ぴ": "피", "ぷ": "푸", "ぺ": "페", "ぽ": "포",
    "ゔ": "부",
    "ぁ": "아", "ぃ": "이", "ぅ": "우", "ぇ": "에", "ぉ": "오"
  };

  const KANA_1_MEDIAL = Object.assign({}, KANA_1_INITIAL, {
    "か": "카", "き": "키", "く": "쿠", "け": "케", "こ": "코",
    "た": "타", "ち": "치", "つ": "쓰", "て": "테", "と": "토"
  });

  function kanaToHangul(input) {
    const raw = (input || "").trim();
    if (!raw) return { hangul: "", notes: [] };

    const hira = toHiragana(raw);
    const out = [];
    const notes = [];
    let atWordStart = true;
    let i = 0;

    while (i < hira.length) {
      const ch = hira[i];

      if (/\s|[・、。,.!！?？\-]/.test(ch)) {
        out.push(ch === "・" ? " " : ch);
        atWordStart = true;
        i += 1;
        continue;
      }

      // Long vowel mark ー (Korean omits Japanese long vowel length)
      if (ch === "ー") {
        if (!notes.includes("長音「ー」は韓国語では伸ばさず短く表記します（例：ラーメン → 라멘）。")) {
          notes.push("長音「ー」は韓国語では伸ばさず短く表記します（例：ラーメン → 라멘）。");
        }
        i += 1;
        continue;
      }

      // Sokuon っ → batchim ㅅ (jongseong index 19)
      if (ch === "っ") {
        if (!addBatchimToPrev(out, 19)) {
          out.push("ㅅ");
        }
        if (!notes.includes("促音「っ」は前の文字のパッチム「ㅅ」として表します（例：さっぽろ → 삿포로）。")) {
          notes.push("促音「っ」は前の文字のパッチム「ㅅ」として表します（例：さっぽろ → 삿포로）。");
        }
        atWordStart = false;
        i += 1;
        continue;
      }

      // Hatsuon ん → batchim ㄴ (4) per official Korean Japanese loanword rules (e.g. なんば → 난바)
      if (ch === "ん") {
        if (!addBatchimToPrev(out, 4)) {
          out.push("은");
        }
        atWordStart = false;
        i += 1;
        continue;
      }

      // Long 'ou' / 'oo' simplification (e.g. とうきょう → 도쿄, おおさか → 오사카, さとう → 사토)
      if ((ch === "う" || ch === "お") && out.length > 0 && !atWordStart) {
        const prevHira = hira[i - 1] || "";
        if (/[おこそとのほもよろをごぞどぼぽょ]/.test(prevHira)) {
          if (!notes.includes("オ段の長音（おう・おお）は韓国語表記では短く「오」にまとめられます（例：とうきょう → 도쿄、おおさか → 오사카）。")) {
            notes.push("オ段の長音（おう・おお）は韓国語表記では短く「오」にまとめられます（例：とうきょう → 도쿄、おおさか → 오사카）。");
          }
          i += 1;
          continue;
        }
      }

      // Check 2-char kana combo
      const pair = hira.slice(i, i + 2);
      const map2 = atWordStart ? KANA_2_INITIAL : KANA_2_MEDIAL;
      if (pair.length === 2 && map2[pair]) {
        out.push(map2[pair]);
        atWordStart = false;
        i += 2;
        continue;
      }

      // Check 1-char kana
      const map1 = atWordStart ? KANA_1_INITIAL : KANA_1_MEDIAL;
      if (map1[ch]) {
        if (atWordStart && /[かきくけこたちてと]/.test(ch)) {
          const msg = "語頭のカ行・タ行は平音（가・다）、語中は濁らないよう激音（카・타）を使うのが韓国の公式表記ルールです。";
          if (!notes.includes(msg)) notes.push(msg);
        }
        out.push(map1[ch]);
        atWordStart = false;
        i += 1;
        continue;
      }

      // Pass through unknown chars (e.g. kanji or Latin)
      out.push(ch);
      atWordStart = false;
      i += 1;
    }

    return {
      hangul: out.join(""),
      notes: notes.length
        ? notes
        : ["ひらがな・カタカナを入力すると、韓国の公式「日本語外来語表記法」に沿ってハングル変換します。"]
    };
  }

  /* ------------------------------------------------------------------------
     4. Native & Sino-Korean Numbers / Time / Age / Won Converter
     ------------------------------------------------------------------------ */
  const NATIVE_ONES = ["", "하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉"];
  const NATIVE_ONES_DET = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"];
  const NATIVE_TENS = ["", "열", "스물", "서른", "마흔", "쉰", "예순", "일흔", "여든", "아흔"];

  const SINO_DIGITS = ["영", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
  const SINO_DIGITS_KANA = ["ヨン", "イル", "イ", "サム", "サ", "オ", "ユク", "チル", "パル", "ク"];

  function toNativeKorean(num, determiner) {
    const n = Math.max(1, Math.min(99, Math.floor(num)));
    if (n === 20 && determiner) return "스무";
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    const tStr = NATIVE_TENS[tens];
    const oStr = determiner ? NATIVE_ONES_DET[ones] : NATIVE_ONES[ones];
    return tStr + oStr;
  }

  function chunkToSino(n) {
    if (n === 0) return "";
    let res = "";
    const th = Math.floor(n / 1000);
    const hu = Math.floor((n % 1000) / 100);
    const te = Math.floor((n % 100) / 10);
    const on = n % 10;
    if (th > 0) res += (th === 1 ? "" : SINO_DIGITS[th]) + "천";
    if (hu > 0) res += (hu === 1 ? "" : SINO_DIGITS[hu]) + "백";
    if (te > 0) res += (te === 1 ? "" : SINO_DIGITS[te]) + "십";
    if (on > 0) res += SINO_DIGITS[on];
    return res;
  }

  function toSinoKorean(num) {
    const n = Math.max(0, Math.min(99999999, Math.floor(num)));
    if (n === 0) return "영";
    const man = Math.floor(n / 10000);
    const rest = n % 10000;
    const parts = [];
    if (man > 0) {
      parts.push((man === 1 ? "" : chunkToSino(man)) + "만");
    }
    if (rest > 0) {
      parts.push(chunkToSino(rest));
    }
    return parts.join(" ");
  }

  function formatKoreanTime(hour, minute) {
    const h = Math.max(1, Math.min(12, Math.floor(hour)));
    const m = Math.max(0, Math.min(59, Math.floor(minute)));
    const hKr = `${toNativeKorean(h, true)} 시`;
    const mKr = m === 0 ? "" : m === 30 ? " 삼십 분 (반)" : ` ${toSinoKorean(m)} 분`;
    const speakText = m === 0 ? hKr : `${hKr} ${toSinoKorean(m)} 분`;
    return {
      display: `${hKr}${mKr}`,
      speakText,
      note: `「時」は固有数詞（${toNativeKorean(h, true)}）、「分」は漢数詞（${m === 0 ? "なし" : toSinoKorean(m)}）を使います。`
    };
  }

  function formatKoreanAge(age) {
    const a = Math.max(1, Math.min(99, Math.floor(age)));
    const kr = `${toNativeKorean(a, true)} 살`;
    return {
      display: kr,
      speakText: kr,
      note: `年齢「〜歳（살）」には固有数詞を使います（1・2・3・4・20は 한/두/세/네/스무 に短縮）。`
    };
  }

  function formatKoreanWon(won) {
    const w = Math.max(100, Math.min(99999999, Math.floor(won)));
    const kr = `${toSinoKorean(w)} 원`;
    return {
      display: kr,
      speakText: kr,
      approxJpy: Math.round(w / 9.2).toLocaleString("ja-JP"),
      note: `金額・電話番号・日付には漢数詞を使います。10,000ウォンは「일만」ではなく「만（マン）」と読みます。`
    };
  }

  return {
    speakKorean,
    setSlowMode,
    isSlowMode,
    showToast,
    CHOSEONG,
    JUNGSEONG,
    JONGSEONG,
    composeHangul,
    kanaToHangul,
    toNativeKorean,
    toSinoKorean,
    formatKoreanTime,
    formatKoreanAge,
    formatKoreanWon,
    SINO_DIGITS,
    SINO_DIGITS_KANA
  };
})();
