// =============================================================
// 語彙判断課題（プライミング・固定順メニュー版） jsPsych 7
// GitHub Pages で公開し、結果を Google Apps Script 経由で
// スプレッドシートに保存する。
//
// 流れ：説明と同意 → 参加者番号の入力 →
//       1回目の単語判断テスト（練習＋前半・後半）→ 記述課題（群で内容が違う）→
//       2回目の単語判断テスト（前半・後半）→（実験群のみ）後悔の質問紙 → 送信
// 参加者番号ごとの設定は participants.js、記述課題の文章は writing.js、
// 後悔の質問紙は regret_scale.js に書く。
// 画面は基本的にスペースキーで進む（後悔の質問紙の最後だけ「送信」ボタン）。
//
// 配布するURL（全員共通）：https://yoshiyamanon.github.io/word-task/
//   任意：?id=A001 を付けると番号が入力済みになる
// =============================================================

// ---------- 設定 ----------
const CONFIG = {
  GAS_URL: 'https://script.google.com/macros/s/AKfycbybuoIjZTvLio_KO0jAK8dNuYZV890tM_V6Z1BjKusZK28pBn3D0N0IigivYyikRd3KHQ/exec',

  FIXATION_MS: 500,
  PRIME_MS: 400,
  RESPONSE_MS: 4000,   // ターゲット最長提示（キーで消える）
  BLANK_MS: 1000,
  FEEDBACK_MS: 800,    // 練習のみ

  KEY_LEFT: 'f',
  KEY_RIGHT: 'j',
  // 前半と後半でキーの割り当てを入れかえる（1回目・2回目のテストとも、練習は前半と同じ）
  //   'fixed'          … 全員：前半 F=単語・J=非単語 → 後半 F=非単語・J=単語
  //   'counterbalance' … participants.js の cb が '2' の人だけ逆の順番（前半 J=単語 → 後半 F=単語）
  KEY_ORDER: 'fixed',
  IMAGE_WIDTH: 530
};

const params = new URLSearchParams(window.location.search);
const START_TIME = new Date().toISOString();

// ---------- 参加者ごとの設定（番号の入力後に決まる） ----------
let PARTICIPANT_ID = '';
let GROUP = '';
let EXP_FOOD = '';
let FOOD_NAME = '';
let PHOTO_DIR = '';      // 実験写真のフォルダ名（ふつうは参加者番号と同じ）
let REGRET_FOODS = [];
let FIRST_WORD_ON_LEFT = true;   // 前半：F=単語 なら true（後半はその逆）

function normalizeId(s) {
  // 全角英数字を半角にし、前後の空白を取る
  return String(s || '')
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .trim();
}
function findParticipant(input) {
  const id = normalizeId(input);
  if (!id) return null;
  const key = Object.keys(PARTICIPANTS).find(k => k.toLowerCase() === id.toLowerCase());
  return key ? { id: key, ...PARTICIPANTS[key] } : null;
}
function applyParticipant(p) {
  PARTICIPANT_ID = p.id;
  GROUP = p.group || '';
  EXP_FOOD = p.food || '';
  FOOD_NAME = p.food_name || p.food || '';
  PHOTO_DIR = p.photos || p.id;
  REGRET_FOODS = Array.isArray(p.regret) ? p.regret : [];
  // キー割り当ての順番（CONFIG.KEY_ORDER を参照）
  FIRST_WORD_ON_LEFT = CONFIG.KEY_ORDER === 'counterbalance' ? String(p.cb) !== '2' : true;
}

// ブロックごとのキー（block 0 = 練習・1 = 前半 は同じ、2 = 後半 は入れかえ）
function keysFor(block) {
  const wordOnLeft = Number(block) === 2 ? !FIRST_WORD_ON_LEFT : FIRST_WORD_ON_LEFT;
  const word = wordOnLeft ? CONFIG.KEY_LEFT : CONFIG.KEY_RIGHT;
  const nonword = wordOnLeft ? CONFIG.KEY_RIGHT : CONFIG.KEY_LEFT;
  return { word, nonword, label: `${word.toUpperCase()}=word/${nonword.toUpperCase()}=nonword` };
}

// ---------- 統制写真の差し替え ----------
// 返り値：{ 元のキー: 差し替え後のキー }
function buildReplacements() {
  const controlKeys = new Set();
  Object.values(MENUS['1']).flat().forEach(t => { if (t.prime !== 'EXP') controlKeys.add(FOOD_KEYS[t.prime]); });

  const forbidden = new Set([EXP_FOOD, ...REGRET_FOODS]);   // 統制写真に使ってはいけない食べ物
  const used = new Set();
  const map = {};
  const pickSpare = candidates => {
    for (const c of candidates) {
      if (!forbidden.has(c) && !used.has(c) && !controlKeys.has(c)) { used.add(c); return c; }
    }
    return null;
  };
  // ① 実験写真の食べ物 → たこ焼き
  if (controlKeys.has(EXP_FOOD)) map[EXP_FOOD] = pickSpare([EXP_FOOD_SUBSTITUTE, ...SPARE_FOODS]);
  // ② ほかの後悔した食べ物 → 予備品目を順番に
  REGRET_FOODS.forEach(f => { if (controlKeys.has(f) && !map[f]) map[f] = pickSpare(SPARE_FOODS); });
  return map;
}

const pad2 = n => String(n).padStart(2, '0');
const controlFile = key => `img/control/${key}.jpg`;
const expFile = n => `img/exp/${PHOTO_DIR}/${pad2(n)}.jpg`;

// ---------- 試行リスト ----------
// taskNo：'1' = 1回目の単語判断テスト、'2' = 2回目
function buildTaskTrials(taskNo, replacements) {
  const buildBlock = blockNo => MENUS[taskNo][String(blockNo)].map(t => {
    const lexicality = t.type === '非単語' ? 'nonword' : 'word';
    let prime_condition, prime_food, prime_file, prime_photo_no = '', replaced_from = '';
    if (t.prime === 'EXP') {
      prime_condition = 'exp';
      prime_food = EXP_FOOD;
      prime_photo_no = expPhotoNumber(t.target, blockNo);
      prime_file = expFile(prime_photo_no);
    } else {
      prime_condition = 'control';
      const orig = FOOD_KEYS[t.prime];
      prime_food = replacements[orig] || orig;
      if (replacements[orig]) replaced_from = orig;
      prime_file = controlFile(prime_food);
    }
    const k = keysFor(blockNo);
    return {
      ldt_task: taskNo, block: blockNo, menu_no: t.no,
      prime_condition, prime_food, prime_photo_no, prime_file, replaced_from,
      target: t.target, target_type: TYPE_LABEL[t.type], lexicality,
      word_key: k.word, nonword_key: k.nonword, key_mapping: k.label,
      correct_key: lexicality === 'word' ? k.word : k.nonword
    };
  });
  return [buildBlock(1), buildBlock(2)];
}
function buildPractice() {
  const practiceKey = (EXP_FOOD === PRACTICE_FOOD) ? PRACTICE_FOOD_ALT : PRACTICE_FOOD;
  const k = keysFor(0);
  return PRACTICE.map((p, i) => ({
    ldt_task: '1', block: 0, menu_no: i + 1,
    prime_condition: 'practice', prime_food: practiceKey, prime_photo_no: '',
    prime_file: controlFile(practiceKey), replaced_from: '',
    target: p.target, target_type: 'practice', lexicality: p.lexicality,
    word_key: k.word, nonword_key: k.nonword, key_mapping: k.label,
    correct_key: p.lexicality === 'word' ? k.word : k.nonword
  }));
}

// ---------- 共通の状態 ----------
let jsPsych = null;     // 前半（同意・番号入力）と後半（テスト）で作り直す
let ENV = {};
let sendStatus = '';
let aborted = false;
let readyForTask = false;
let WRITING_RESULT = {};
let WRITING_ANSWERS = [];   // 記述課題の回答（質問ごと）
let REGRET_RESULT = {};
let RATING_RESULT = [];     // 写真の事後評定（1枚1行）

const SPACE_HINT = '<p class="space-hint"><kbd>スペース</kbd> キーを押すと次へ進みます</p>';

// ---------- 中止ボタン（右上） ----------
// 同意のあと〜最後まで表示する。中止した場合はデータを送信せずに終了する。
const abortBtn = document.createElement('button');
abortBtn.textContent = '実験を中止する';
abortBtn.type = 'button';
abortBtn.style.cssText = 'position:fixed;top:12px;right:12px;z-index:1000;display:none;' +
  'padding:6px 14px;font-size:14px;color:#555;background:#fff;border:1px solid #bbb;' +
  'border-radius:6px;cursor:pointer;';
document.body.appendChild(abortBtn);
const showAbort = on => { abortBtn.style.display = on ? 'block' : 'none'; };

abortBtn.addEventListener('click', () => {
  const ok = window.confirm('実験を中止しますか？\n\n中止すると、ここまでの回答は保存されずに終了します。');
  if (!ok) { abortBtn.blur(); return; }
  aborted = true;
  showAbort(false);
  showProgress(false);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  jsPsych.endExperiment(
    '<div class="inst"><h2>実験を中止しました</h2>' +
    '<p>ご協力ありがとうございました。回答は保存されていません。</p>' +
    '<p>このページを閉じてください。</p></div>'
  );
});
// スペースキーでボタンが押されてしまわないように、クリック後はフォーカスを外す
abortBtn.addEventListener('keydown', e => { if (e.key === ' ') e.preventDefault(); });

// ---------- 進み具合（右上） ----------
const progressBox = document.createElement('div');
progressBox.id = 'progress-box';
progressBox.innerHTML = '<div><b>いまの位置：</b><span id="progress-label"></span></div>' +
  '<div style="display:flex;justify-content:space-between;color:#666"><span>全体の進み具合</span><span id="progress-pct">0%</span></div>' +
  '<div id="progress-bar"><div id="progress-fill"></div></div>';
document.body.appendChild(progressBox);
const showProgress = on => { progressBox.style.display = on ? 'block' : 'none'; };
const PROGRESS = { done: 0, total: 1 };
function setStep(label) {
  document.getElementById('progress-label').textContent = label;
}
function addProgress(n) {
  PROGRESS.done = Math.min(PROGRESS.total, PROGRESS.done + n);
  const pct = Math.round(PROGRESS.done / PROGRESS.total * 100);
  document.getElementById('progress-pct').textContent = pct + '%';
  document.getElementById('progress-fill').style.width = pct + '%';
}

// =============================================================
// 前半：環境チェック → 説明と同意 → 参加者番号の入力
// =============================================================
function runIntro() {
  jsPsych = initJsPsych({
    display_element: 'jspsych-target',
    on_finish: () => { if (readyForTask && !aborted) setTimeout(runTask, 0); }
  });

  const browserCheck = {
    type: jsPsychBrowserCheck,
    features: ['width', 'height', 'browser', 'browser_version', 'os', 'mobile', 'vsync_rate'],
    inclusion_function: d => !d.mobile && d.width >= 800 && d.height >= 600,
    exclusion_message: d => d.mobile
      ? '<p>この実験はパソコン（キーボード）でのみ参加できます。<br>パソコンから同じURLにアクセスしてください。</p>'
      : '<p>ブラウザのウィンドウが小さすぎます。ウィンドウを大きくして、ページを再読み込みしてください。</p>',
    on_finish: d => {
      ENV = {
        browser: d.browser, browser_version: d.browser_version, os: d.os,
        screen_width: d.width, screen_height: d.height,
        refresh_rate: d.vsync_rate ? Math.round(d.vsync_rate * 10) / 10 : ''
      };
    }
  };

  // 説明と同意：チェックを入れてスペースキーで参加。「参加しない」はボタン
  let consentKeyHandler = null;
  const consent = {
    type: jsPsychHtmlButtonResponse,
    stimulus: CONSENT_HTML +
      '<p class="space-hint" id="consent-hint" style="color:#999;text-align:center">チェックを入れると、<kbd>スペース</kbd> キーで参加できます</p>',
    choices: ['同意して参加する', '参加しない'],
    data: { task: 'consent' },
    on_load: () => {
      const box = document.getElementById('consent-checkbox');
      const agreeWrap = document.getElementById('jspsych-html-button-response-button-0');
      const agree = agreeWrap && agreeWrap.querySelector('button');
      const hint = document.getElementById('consent-hint');
      if (agreeWrap) agreeWrap.style.display = 'none';   // 参加はスペースキーで
      if (box && hint) {
        box.addEventListener('change', () => {
          hint.style.color = box.checked ? '#111' : '#999';
          hint.innerHTML = box.checked
            ? '<b><kbd>スペース</kbd> キーを押すと参加します</b>'
            : 'チェックを入れると、<kbd>スペース</kbd> キーで参加できます';
          box.blur();
        });
      }
      consentKeyHandler = e => {
        if (e.key === ' ' && box && box.checked && agree) { e.preventDefault(); agree.click(); }
      };
      document.addEventListener('keydown', consentKeyHandler);
      window.scrollTo(0, 0);
    },
    on_finish: d => {
      document.removeEventListener('keydown', consentKeyHandler);
      if (d.response !== 0) jsPsych.endExperiment('<p>ご協力ありがとうございました。このページを閉じてください。</p>');
      else showAbort(true);
    }
  };

  // 参加者番号の入力（入力してスペースキー。一覧にない・準備ができていない番号ならもう一度）
  let idError = '';
  let idKeyHandler = null;
  const idForm = {
    type: jsPsychSurveyHtmlForm,
    preamble: () => `
      <div class="big">
        <p class="big-title">参加者番号の入力</p>
        <p>実験者から伝えられた<b>参加者番号</b>を入力してください。</p>
        ${idError ? `<p style="color:#dc2626">${idError}</p>` : ''}
      </div>`,
    html: `<p style="text-align:center">
        <input name="pid" id="pid-input" type="text" autocomplete="off" required
          style="font-size:22px;padding:8px 12px;width:220px;text-align:center"
          value="${normalizeId(params.get('id')).replace(/"/g, '')}">
      </p>
      <p class="space-hint" style="text-align:center">入力したら <kbd>スペース</kbd> キーを押してください</p>`,
    button_label: '次へ',
    autofocus: 'pid-input',
    data: { task: 'id_entry' },
    on_load: () => {
      const input = document.getElementById('pid-input');
      const form = document.getElementById('jspsych-survey-html-form');
      let sent = false;
      const submit = () => {
        if (sent) return;
        input.value = input.value.replace(/[\s　]/g, '');
        if (!input.value) return;
        sent = true;
        form.requestSubmit();
      };
      // 日本語入力（IME）がオンのままでもスペースで進めるように、
      // ・入力欄にスペース（半角・全角）が入ったら、それを消して次へ
      // ・入力欄の外でスペースを押しても次へ
      input.addEventListener('input', () => {
        if (/[\s　]/.test(input.value)) submit();
      });
      idKeyHandler = e => {
        if (e.code === 'Space' || e.key === ' ') {
          if (e.isComposing || e.keyCode === 229) return;   // 変換中はIMEにまかせる（入力欄の処理で拾う）
          e.preventDefault();
          submit();
        }
      };
      document.addEventListener('keydown', idKeyHandler);
      input.focus();
    },
    on_finish: d => {
      document.removeEventListener('keydown', idKeyHandler);
      const input = normalizeId(d.response.pid);
      const p = findParticipant(input);
      if (!p) {
        idError = `「${input}」は登録されていない番号です。もう一度確かめて入力してください。`;
      } else if (!p.food) {
        idError = `番号「${p.id}」は、まだ準備ができていません。お手数ですが実験者に連絡してください。`;
      } else {
        applyParticipant(p); idError = ''; readyForTask = true;
      }
    }
  };
  const idLoop = { timeline: [idForm], loop_function: () => !readyForTask };

  jsPsych.run([browserCheck, consent, idLoop]);
}

// =============================================================
// 後半：1回目のテスト → 記述課題 → 2回目のテスト →（実験群）後悔の質問紙 → 送信
// =============================================================
function runTask() {
  const replacements = buildReplacements();
  const practice = buildPractice();
  const [t1b1, t1b2] = buildTaskTrials('1', replacements);
  const [t2b1, t2b2] = buildTaskTrials('2', replacements);
  const isExp = GROUP === 'exp';

  // 進み具合の重み（1試行 = 1。記述課題 = 40、後悔の質問紙 = 10）
  const W_WRITING = 40, W_REGRET = 10, W_RATING = 1;
  PROGRESS.done = 0;
  PROGRESS.total = practice.length + t1b1.length + t1b2.length + W_WRITING + t2b1.length + t2b2.length + (isExp ? W_REGRET : 0) + 21 * W_RATING;

  document.getElementById('jspsych-target').innerHTML = '';   // 前半の画面を消してから作り直す
  jsPsych = initJsPsych({ display_element: 'jspsych-target' });
  jsPsych.data.addProperties({ participant_id: PARTICIPANT_ID });
  const v = jsPsych.timelineVariable;

  // 画面下のキーの表示（左のキーを左側に、右のキーを右側に書く）
  const reminderFor = (wordKey) => wordKey === CONFIG.KEY_LEFT
    ? `<div class="key-reminder">${CONFIG.KEY_LEFT.toUpperCase()}：単語　／　${CONFIG.KEY_RIGHT.toUpperCase()}：単語ではない</div>`
    : `<div class="key-reminder">${CONFIG.KEY_LEFT.toUpperCase()}：単語ではない　／　${CONFIG.KEY_RIGHT.toUpperCase()}：単語</div>`;
  const keyText = block => {
    const k = keysFor(block);
    return `単語なら <kbd>${k.word.toUpperCase()}</kbd> キー、単語でなければ <kbd>${k.nonword.toUpperCase()}</kbd> キー`;
  };
  // テスト（練習・前半・後半）の前に毎回、そのときのキーを大きく示す（F→Jの順に書く）
  const keyBig = block => {
    const k = keysFor(block);
    const name = key => key === k.word ? '単語' : '非単語';
    const L = CONFIG.KEY_LEFT, R = CONFIG.KEY_RIGHT;
    return `<div style="border:3px solid #4a6fa5;border-radius:10px;padding:12px 16px;margin:16px auto;text-align:center;background:#eef3fb;max-width:520px">
      <p style="font-size:30px;font-weight:bold;margin:0"><kbd>${L.toUpperCase()}</kbd> ＝ ${name(L)}、<kbd>${R.toUpperCase()}</kbd> ＝ ${name(R)} です</p>
    </div>`;
  };

  // スペースキーで進む画面（title を大きく表示）
  const screen = (title, body = '', opts = {}) => ({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `<div class="big">
        ${title ? `<p class="big-title">${title}</p>` : ''}
        ${body ? `<div class="big-body">${body}</div>` : ''}
        ${SPACE_HINT}
      </div>`,
    choices: [' '],
    data: { task: 'screen' },
    on_start: opts.step ? () => setStep(opts.step) : undefined,
    on_finish: opts.on_finish
  });

  function makeTrialTimeline(withFeedback) {
    const tl = [
      {
        type: jsPsychHtmlKeyboardResponse,
        stimulus: '<div class="fixation">+</div>',
        choices: 'NO_KEYS', trial_duration: CONFIG.FIXATION_MS,
        data: { task: 'fixation' }
      },
      {
        type: jsPsychImageKeyboardResponse,
        stimulus: v('prime_file'),
        stimulus_width: CONFIG.IMAGE_WIDTH, maintain_aspect_ratio: true,
        choices: 'NO_KEYS', trial_duration: CONFIG.PRIME_MS,
        data: { task: 'prime' }
      },
      {
        type: jsPsychHtmlKeyboardResponse,
        stimulus: () => `<div class="target">${jsPsych.timelineVariable('target')}</div>` +
          reminderFor(jsPsych.timelineVariable('word_key')),
        choices: [CONFIG.KEY_LEFT, CONFIG.KEY_RIGHT],
        trial_duration: CONFIG.RESPONSE_MS,
        response_ends_trial: true,
        data: {
          task: 'target',
          ldt_task: v('ldt_task'), block: v('block'), menu_no: v('menu_no'),
          prime_condition: v('prime_condition'), prime_food: v('prime_food'),
          prime_photo_no: v('prime_photo_no'), prime_file: v('prime_file'),
          replaced_from: v('replaced_from'),
          target: v('target'), target_type: v('target_type'),
          lexicality: v('lexicality'), correct_key: v('correct_key'), key_mapping: v('key_mapping')
        },
        on_finish: d => {
          d.timeout = d.response === null || d.response === undefined;
          d.correct = d.timeout ? false : jsPsych.pluginAPI.compareKeys(d.response, d.correct_key);
          addProgress(1);
        }
      }
    ];
    if (withFeedback) {
      tl.push({
        type: jsPsychHtmlKeyboardResponse,
        stimulus: () => {
          const last = jsPsych.data.get().filter({ task: 'target' }).last(1).values()[0];
          if (last.timeout) return '<div class="feedback" style="color:#d97706">もう少し速く反応してください</div>';
          return last.correct
            ? '<div class="feedback" style="color:#16a34a">○ 正解</div>'
            : '<div class="feedback" style="color:#dc2626">× 不正解</div>';
        },
        choices: 'NO_KEYS', trial_duration: CONFIG.FEEDBACK_MS,
        data: { task: 'feedback' }
      });
    }
    tl.push({
      type: jsPsychHtmlKeyboardResponse,
      stimulus: '', choices: 'NO_KEYS', trial_duration: CONFIG.BLANK_MS,
      data: { task: 'blank' }
    });
    return tl;
  }
  const block = (trials, feedback = false) => ({ timeline: makeTrialTimeline(feedback), timeline_variables: trials });

  // ---- 記述課題（実験群：思い出して書く／統制群：説明を書く） ----
  const W = WRITING[GROUP] || WRITING.other;
  const fill = t => String(t).replace(/\{food\}/g, FOOD_NAME);
  const countChars = t => String(t || '').replace(/\s/g, '').length;
  let writingTimer = null;
  let writingStart = 0;
  let writingKeyHandler = null;
  const writing = {
    type: jsPsychSurveyHtmlForm,
    preamble: `
      <div class="wr">
        <h2>${W.title}</h2>
        <div class="wr-intro">
          <img src="${expFile(1)}" alt="">
          <div>${fill(W.intro)}</div>
        </div>
      </div>`,
    html: `
      <div class="wr">
        ${W.questions.map((q, i) => `
          <p class="wr-q"><b>${i + 1}．</b>${fill(q)}</p>
          <textarea name="q${i + 1}" id="writing-q${i + 1}" rows="3"></textarea>`).join('')}
        ${W.closing ? `<p style="margin:10px 0 0"><b>${fill(W.closing)}</b></p>` : ''}
        <p class="wr-status" id="writing-status"></p>
      </div>`,
    button_label: '次へ',
    autofocus: 'writing-q1',
    data: { task: 'writing' },
    on_start: () => setStep('記述課題'),
    on_load: () => {
      writingStart = performance.now();
      window.scrollTo(0, 0);
      const form = document.getElementById('jspsych-survey-html-form');
      const boxes = W.questions.map((_, i) => document.getElementById(`writing-q${i + 1}`));
      const status = document.getElementById('writing-status');
      let ready = false;
      const update = () => {
        const sec = (performance.now() - writingStart) / 1000;
        const total = boxes.reduce((n, b) => n + countChars(b.value), 0);
        const leftSec = Math.max(0, Math.ceil(WRITING.MIN_SECONDS - sec));
        ready = leftSec === 0;
        status.innerHTML = ready
          ? `合計${total}文字　―　<b>書き終わったら、文章の欄の外（この文字のあたり）をクリックしてから <kbd>スペース</kbd> キーを押すと次へ進みます</b>`
          : `合計${total}文字　／　あと${Math.floor(leftSec / 60)}分${String(leftSec % 60).padStart(2, '0')}秒は書き続けてください`;
      };
      update();
      writingTimer = setInterval(update, 500);
      boxes.forEach(b => b.addEventListener('input', update));
      // 文章の欄の中ではスペースは普通の入力（変換）に使い、欄の外でのスペースだけで次へ進む
      writingKeyHandler = e => {
        if (e.key !== ' ' || e.isComposing) return;
        if (document.activeElement && document.activeElement.tagName === 'TEXTAREA') return;
        e.preventDefault();
        if (ready) form.requestSubmit();
      };
      document.addEventListener('keydown', writingKeyHandler);
    },
    on_finish: d => {
      clearInterval(writingTimer);
      document.removeEventListener('keydown', writingKeyHandler);
      const answers = W.questions.map((_, i) => String(d.response[`q${i + 1}`] || ''));
      WRITING_ANSWERS = answers;
      WRITING_RESULT = {
        writing_type: GROUP === 'exp' ? 'recall_regret' : GROUP === 'ctrl' ? 'describe_food' : 'other',
        // スプレッドシートでは1つのセルにまとめて保存（【1】【2】【3】で区切る）
        writing_text: answers.map((a, i) => `【${i + 1}】${a}`).join('\n'),
        writing_chars: answers.reduce((n, a) => n + countChars(a), 0),
        writing_seconds: Math.round((performance.now() - writingStart) / 1000)
      };
      addProgress(W_WRITING);
    }
  };

  // ---- 後悔の質問紙（実験群のみ・2回目のテストのあと） ----
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
  const regretScale = {
    type: jsPsychSurveyLikert,
    preamble: () => `
      <div class="inst" style="max-width:860px">
        <h2>${REGRET_SCALE.title}</h2>
        <p>${fill(REGRET_SCALE.instruction)}</p>
        <p style="font-size:14px;color:#666;margin:4px 0 0">※ 質問は全部で${REGRET_SCALE.items.length}問あります。画面を下にスクロールして、すべての質問に答えてください。</p>
        <div style="background:#f6f6f6;border:1px solid #ddd;border-radius:8px;padding:12px 16px;margin:12px 0 4px;font-size:15px;line-height:1.8">
          <p style="margin:0 0 6px;color:#666">あなたが書いた文章</p>
          ${W.questions.map((q, i) => `
            <p style="margin:8px 0 2px;color:#555"><b>${i + 1}．</b>${fill(q).replace(/<br>/g, '')}</p>
            <p style="margin:0 0 6px">${esc(WRITING_ANSWERS[i] || '（未記入）')}</p>`).join('')}
        </div>
      </div>`,
    questions: REGRET_SCALE.items.map(it => ({
      prompt: `<b>${it.text}</b>`, name: it.id, labels: REGRET_SCALE.labels, required: true
    })),
    randomize_question_order: REGRET_SCALE.randomize_order,
    button_label: '次へ',
    scale_width: 760,
    data: { task: 'regret_scale' },
    on_start: () => setStep('最後の質問'),
    on_load: () => {
      // 質問文と7つの選択肢を1問ずつ四角の枠で囲む
      document.querySelectorAll('.jspsych-survey-likert-statement').forEach(st => {
        const opts = st.nextElementSibling;
        const box = document.createElement('div');
        box.className = 'likert-box';
        st.parentNode.insertBefore(box, st);
        box.appendChild(st);
        if (opts && opts.classList.contains('jspsych-survey-likert-opts')) box.appendChild(opts);
      });
      window.scrollTo(0, 0);
    },
    on_finish: d => {
      const r = {};
      REGRET_SCALE.items.forEach(it => { r[it.id] = Number(d.response[it.id]) + 1; });   // 0〜6 → 1〜7
      const mean = ids => Math.round(ids.reduce((a, k) => a + r[k], 0) / ids.length * 100) / 100;
      const ids = REGRET_SCALE.items.map(it => it.id);
      r.regret_A_mean = mean(ids.filter(k => k[0] === 'A'));
      r.regret_C_mean = mean(ids.filter(k => k[0] === 'C'));
      r.regret_rt_sec = Math.round(d.rt / 1000);
      REGRET_RESULT = r;
      addProgress(W_REGRET);
    }
  };

  // ---- 読み込み・全画面 ----
  const allImages = [...new Set([...practice, ...t1b1, ...t1b2, ...t2b1, ...t2b2].map(t => t.prime_file).concat([expFile(1)]))];
  // （写真の評定で使う写真も、ここで読み込まれる：実験写真01と統制写真20枚）
  const preload = {
    type: jsPsychPreload,
    images: allImages,
    message: '<p>読み込み中です。しばらくお待ちください…</p>',
    error_message: `<p>画像の読み込みに失敗しました。ページを再読み込みしてください。<br>
      直らない場合は、参加者番号（${PARTICIPANT_ID}）を実験者に伝えてください。</p>`,
    show_detailed_errors: true
  };

  // スペースキーで全画面にする（キーを押した直後なら全画面にできる）
  const fullscreenOn = screen('これから実験を始めます',
    `<p>参加者番号：<b>${PARTICIPANT_ID}</b></p>
     <p>実験は全画面で行います。<kbd>スペース</kbd> キーを押すと全画面になります。</p>`,
    { on_finish: () => {
        const el = document.documentElement;
        if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().catch(() => {});
        setStep('テストの説明');
        showProgress(true);
      } });

  // ---- テストの説明（流れの図つき。後悔の質問紙のことは書かない） ----
  const flowHTML = `
    <div class="flow">
      <div class="flow-box"><b>1回目の<br>単語判断テスト</b><small>（途中に休憩あり）</small></div>
      <div class="flow-arrow">→</div>
      <div class="flow-box"><b>記述課題</b><small>（約${Math.round(WRITING.MIN_SECONDS / 60)}分）</small></div>
      <div class="flow-arrow">→</div>
      <div class="flow-box"><b>2回目の<br>単語判断テスト</b><small>（途中に休憩あり）</small></div>
    </div>`;
  const explain1 = screen('テストの説明', `
    <p style="text-align:center">この実験は、次の順番で進みます。</p>
    ${flowHTML}
    <p style="text-align:center">1回目と2回目の単語判断テストは、それぞれ<b>前半と後半</b>に分かれていて、<br><b>間に休憩</b>があります。</p>
    <p style="font-size:15px;color:#666;text-align:center">いまどこまで進んでいるかは、画面の右上に表示されます。<br>
    途中でやめたくなったときは、右上の「実験を中止する」を押してください。</p>`);
  const explain2 = screen('単語判断テストのやり方', `
    <p>画面の中央に「＋」が出たあと、<b>食べ物の写真</b>が表示され、<br>続いて<b>ひらがなの文字列</b>が表示されます。</p>
    <p>その文字列が<b>日本語の単語かどうか</b>を、できるだけ<b>速く・正確に</b>判断してください。</p>
    <p>写真には反応する必要はありませんが、画面から目を離さないでください。</p>
    <p>どのキーで答えるかは、テストを始める前に毎回お知らせします。</p>
    <p>左右の人差し指を、それぞれ <kbd>${CONFIG.KEY_LEFT.toUpperCase()}</kbd> と <kbd>${CONFIG.KEY_RIGHT.toUpperCase()}</kbd> の上に置いてください。</p>`);

  // ---- 大きい見出しの画面 ----
  const practiceIntro = screen('今から練習を行います', `
    <p>本番の前に、練習を${practice.length}回行います。</p>
    <p>練習では、答えるたびに正解・不正解が表示されます。</p>
    ${keyBig(0)}`, { step: '練習' });
  const t1Intro = screen('今から1回目の単語判断テストを行います', `
    <p>練習は終わりです。<br>ここからは、正解・不正解は表示されません。</p>
    <p>前半と後半に分かれていて（各${t1b1.length}回）、<br>間に休憩があります。</p>
    ${keyBig(1)}`, { on_finish: () => setStep('1回目の単語判断テスト（前半）') });
  const t1Rest = screen('単語判断テストの前半が終わりました。<br>休憩してください', `
    <p>準備ができたら、後半を始めます。<br>後半は次のキーで答えてください。</p>
    ${keyBig(2)}`,
    { step: '1回目の単語判断テスト（休憩）', on_finish: () => setStep('1回目の単語判断テスト（後半）') });
  const writingIntro = screen('次は記述課題です', `
    <p>1回目の単語判断テストは終わりです。</p>
    <p>次の画面の説明を読み、3つの質問に答えて、<br>キーボードで文章を書いてください。</p>
    <p>${Math.round(WRITING.MIN_SECONDS / 60)}分たつと、次へ進めるようになります。</p>`, { step: '記述課題' });
  const t2Intro = screen('これから2回目の単語判断テストを行います', `
    <p>記述課題は終わりです。ありがとうございました。</p>
    <p>やり方は1回目と同じです。<br>前半と後半に分かれていて（各${t2b1.length}回）、間に休憩があります。</p>
    <p>左右の人差し指を <kbd>${CONFIG.KEY_LEFT.toUpperCase()}</kbd> と <kbd>${CONFIG.KEY_RIGHT.toUpperCase()}</kbd> の上に置いてください。</p>
    ${keyBig(1)}`,
    { step: '2回目の単語判断テスト', on_finish: () => setStep('2回目の単語判断テスト（前半）') });
  const t2Rest = screen('単語判断テストの前半が終わりました。<br>休憩してください', `
    <p>準備ができたら、後半を始めます。<br>後半は次のキーで答えてください。</p>
    ${keyBig(2)}`,
    { step: '2回目の単語判断テスト（休憩）', on_finish: () => setStep('2回目の単語判断テスト（後半）') });
  const regretIntro = screen('2回目の単語判断テストは終わりです', `
    <p>次に、さきほど思い出した経験について、<br>いくつかの質問に答えてください。</p>`, { step: '最後の質問' });
  const regretBlock = isExp ? [regretIntro, regretScale] : [];

  // ---- 写真の事後評定（実験群・統制群とも最後に） ----
  RATING_RESULT = [];
  const rating = buildRatingTimeline(jsPsych,
    { id: PARTICIPANT_ID, group: GROUP, food: EXP_FOOD, food_name: FOOD_NAME, photos: PHOTO_DIR, regret: REGRET_FOODS },
    { results: RATING_RESULT, onStep: setStep });
  rating.timeline.slice(2).forEach(t => { const f = t.on_finish; t.on_finish = d => { f(d); addProgress(W_RATING); }; });
  const ratingIntroKey = screen(isExp ? '質問紙は終わりです' : '2回目の単語判断テストは終わりです', `
    <p>最後に、テストで表示された食べ物の写真について、<br>いくつかの質問に答えてください。</p>
    <p>ここからは<b>マウス</b>で答えます。</p>`, { step: '写真の評定' });

  // ---- 送信・終了 ----
  const sendingScreen = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: '<p>データを送信しています。ページを閉じずにお待ちください…</p>',
    choices: 'NO_KEYS', trial_duration: 300,
    on_start: () => { showAbort(false); setStep('送信中'); }
  };

  const saveData = {
    type: jsPsychCallFunction,
    async: true,
    func: done => {
      fetch(CONFIG.GAS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },  // プリフライトを避ける
        body: JSON.stringify(buildPayload())
      })
        .then(res => res.json())
        .then(json => { sendStatus = json.status === 'ok' ? 'ok' : 'error'; })
        .catch(() => { sendStatus = 'error'; })
        .finally(() => done({ send_status: sendStatus }));
    },
    data: { task: 'save' }
  };

  const fullscreenOff = {
    type: jsPsychFullscreen, fullscreen_mode: false, delay_after: 0,
    on_start: () => showProgress(false)
  };

  const endScreen = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: () => sendStatus === 'ok'
      ? `<div class="big">
          <p class="big-title">実験はこれですべて終了しました。</p>
          <p style="font-size:24px;line-height:1.8">ご多忙の中、実験にご協力いただき<br>ありがとうございました。</p>
          <p style="margin-top:28px">参加者番号：<b>${PARTICIPANT_ID}</b></p>
          <p style="font-size:15px;color:#666">同意を取り消したい場合は、2026年12月27日までに<br>この番号を説明画面に書かれた問い合わせ先へ連絡してください。</p>
          <p style="font-size:15px;color:#666;margin-top:32px">このページを閉じてください。</p></div>`
      : `<div class="inst"><h2>実験は終了です</h2>
          <p style="color:#dc2626">データの自動送信に失敗しました。</p>
          <p>お手数ですが、下のボタンでファイルを保存し、実験者に送ってください。</p>
          <p><button class="jspsych-btn" onclick="downloadBackup()">データを保存する</button></p>
          <p>参加者番号：<b>${PARTICIPANT_ID}</b></p></div>`,
    choices: 'NO_KEYS'
  };

  jsPsych.run([
    preload, fullscreenOn, explain1, explain2,
    practiceIntro, block(practice, true),
    t1Intro, block(t1b1), t1Rest, block(t1b2),
    writingIntro, writing,
    t2Intro, block(t2b1), t2Rest, block(t2b2),
    ...regretBlock,
    ratingIntroKey, ...rating.timeline,
    sendingScreen, saveData, fullscreenOff, endScreen
  ]);
}

// ---------- データ ----------
function getRows() {
  return jsPsych.data.get().filter({ task: 'target' }).values().map((t, i) => ({
    participant_id: PARTICIPANT_ID, group: GROUP, task: t.ldt_task,
    start_time: START_TIME, key_mapping: t.key_mapping,
    exp_food: EXP_FOOD, regret_foods: REGRET_FOODS.join(','),
    block: t.block, menu_no: t.menu_no, trial_no: i + 1,
    prime_condition: t.prime_condition, prime_food: t.prime_food,
    prime_photo_no: t.prime_photo_no, prime_file: t.prime_file, replaced_from: t.replaced_from,
    target: t.target, target_type: t.target_type, lexicality: t.lexicality,
    correct_key: t.correct_key,
    response: t.response === null || t.response === undefined ? '' : t.response,
    correct: t.correct ? 1 : 0, timeout: t.timeout ? 1 : 0,
    rt: t.rt === null || t.rt === undefined ? '' : Math.round(t.rt),
    browser: ENV.browser || '', browser_version: ENV.browser_version || '', os: ENV.os || '',
    screen_width: ENV.screen_width || '', screen_height: ENV.screen_height || '',
    refresh_rate: ENV.refresh_rate || '', user_agent: navigator.userAgent
  }));
}
function buildPayload() {
  return {
    participant_id: PARTICIPANT_ID, group: GROUP, exp_food: EXP_FOOD,
    rows: getRows(),
    writing: { participant_id: PARTICIPANT_ID, group: GROUP, exp_food: EXP_FOOD, food_name: FOOD_NAME,
               ...WRITING_RESULT, ...REGRET_RESULT },
    rating: RATING_RESULT
  };
}

// 送信に失敗したときのためのCSV保存（単語判断テストの全試行と、記述課題・質問紙の2ファイル）
window.downloadBackup = function () {
  const rows = getRows();
  const header = Object.keys(rows[0]);
  const esc = v => `"${String(v).replace(/"/g, '""')}"`;
  const save = (name, text) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv' }));
    a.download = name; a.click();
  };
  save(`ldt_${PARTICIPANT_ID}.csv`,
    [header.join(','), ...rows.map(r => header.map(h => esc(r[h])).join(','))].join('\n'));
  const w = buildPayload().writing;
  const wh = Object.keys(w);
  setTimeout(() => save(`writing_${PARTICIPANT_ID}.csv`, [wh.join(','), wh.map(h => esc(w[h])).join(',')].join('\n')), 500);
  if (RATING_RESULT.length) {
    const rh = Object.keys(RATING_RESULT[0]);
    setTimeout(() => save(`rating_${PARTICIPANT_ID}.csv`, [rh.join(','), ...RATING_RESULT.map(r => rh.map(h => esc(r[h])).join(','))].join('\n')), 1000);
  }
};

// ---------- 開始 ----------
runIntro();
