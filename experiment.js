// =============================================================
// 語彙判断課題（プライミング・固定順メニュー版） jsPsych 7
// GitHub Pages で公開し、結果を Google Apps Script 経由で
// スプレッドシートに保存する。
//
// 参加者ごとのURLの例：
//   https://ユーザー名.github.io/リポジトリ名/?id=A001&group=exp&task=1&food=ramen&regret=cake,pudding
//     id     … 参加者ID
//     group  … 実験群/統制群などのラベル（記録用。メニューは同じ）
//     task   … 1 = 課題①、2 = 課題②
//     food   … 実験写真の食べ物のキー（統制写真の差し替え判定と記録に使う）
//     ※ 実験写真は img/exp/<id>/01.jpg〜20.jpg（参加者IDのフォルダ）を使う
//     regret … 事前アンケートで「食べ過ぎて後悔した」ほかの食べ物のキー（カンマ区切り・任意）
//     cb     … キー割り当て 1 = F:単語 / 2 = J:単語（省略するとランダム）
// =============================================================

// ---------- 設定 ----------
const CONFIG = {
  GAS_URL: 'https://script.google.com/macros/s/AKfycbyenSTeCXbBdXRzFc3JwQ9nW_vt-13nXIkKomZEszVT6zBhU0EOO7VErI7nC_hcV_3sIA/exec',

  FIXATION_MS: 500,
  PRIME_MS: 400,
  RESPONSE_MS: 4000,   // ターゲット最長提示（キーで消える）
  BLANK_MS: 1000,
  FEEDBACK_MS: 800,    // 練習のみ

  KEY_LEFT: 'f',
  KEY_RIGHT: 'j',
  IMAGE_WIDTH: 530
};

// ---------- URLパラメータ ----------
const params = new URLSearchParams(window.location.search);
const PARTICIPANT_ID = (params.get('id') || '').trim();
const GROUP = params.get('group') || '';
const TASK = params.get('task') === '2' ? '2' : '1';
const EXP_FOOD = (params.get('food') || '').trim();
const REGRET_FOODS = (params.get('regret') || '').split(',').map(s => s.trim()).filter(Boolean);

let wordOnLeft;
if (params.get('cb') === '1') wordOnLeft = true;
else if (params.get('cb') === '2') wordOnLeft = false;
else wordOnLeft = Math.random() < 0.5;
const WORD_KEY    = wordOnLeft ? CONFIG.KEY_LEFT  : CONFIG.KEY_RIGHT;
const NONWORD_KEY = wordOnLeft ? CONFIG.KEY_RIGHT : CONFIG.KEY_LEFT;
const KEY_MAPPING_LABEL = `${WORD_KEY.toUpperCase()}=word/${NONWORD_KEY.toUpperCase()}=nonword`;

// ---------- 統制写真の差し替え ----------
// 返り値：{ 元のキー: 差し替え後のキー }
function buildReplacements() {
  const controlKeys = new Set();
  Object.values(MENUS['1']).flat().forEach(t => { if (t.prime !== 'EXP') controlKeys.add(FOOD_KEYS[t.prime]); });

  const forbidden = new Set([EXP_FOOD, ...REGRET_FOODS]);   // 統制写真に使ってはいけない食べ物
  const used = new Set();
  const map = {};

  const pickSpare = (candidates) => {
    for (const c of candidates) {
      if (!forbidden.has(c) && !used.has(c) && !controlKeys.has(c)) { used.add(c); return c; }
    }
    return null;
  };

  // ① 実験写真の食べ物 → たこ焼き
  if (controlKeys.has(EXP_FOOD)) {
    map[EXP_FOOD] = pickSpare([EXP_FOOD_SUBSTITUTE, ...SPARE_FOODS]);
  }
  // ② ほかの後悔した食べ物 → 予備品目を順番に
  REGRET_FOODS.forEach(f => {
    if (controlKeys.has(f) && !map[f]) map[f] = pickSpare(SPARE_FOODS);
  });
  return map;
}
const REPLACEMENTS = buildReplacements();
const PRACTICE_PHOTO_KEY = (EXP_FOOD === PRACTICE_FOOD) ? PRACTICE_FOOD_ALT : PRACTICE_FOOD;

const pad2 = n => String(n).padStart(2, '0');
const expPhotoFile = n => `img/exp/${PARTICIPANT_ID}/${pad2(n)}.jpg`;
const controlFile = key => `img/control/${key}.jpg`;

// ---------- 試行リスト ----------
function buildBlock(blockNo) {
  return MENUS[TASK][String(blockNo)].map(t => {
    const lexicality = t.type === '非単語' ? 'nonword' : 'word';
    let prime_condition, prime_food, prime_file, prime_photo_no = '', replaced_from = '';
    if (t.prime === 'EXP') {
      prime_condition = 'exp';
      prime_food = EXP_FOOD;
      prime_photo_no = expPhotoNumber(t.target, blockNo);
      prime_file = expPhotoFile(prime_photo_no);
    } else {
      prime_condition = 'control';
      const orig = FOOD_KEYS[t.prime];
      prime_food = REPLACEMENTS[orig] || orig;
      if (REPLACEMENTS[orig]) replaced_from = orig;
      prime_file = controlFile(prime_food);
    }
    return {
      block: blockNo, menu_no: t.no,
      prime_condition, prime_food, prime_photo_no, prime_file, replaced_from,
      target: t.target, target_type: TYPE_LABEL[t.type], lexicality,
      correct_key: lexicality === 'word' ? WORD_KEY : NONWORD_KEY
    };
  });
}
const block1 = buildBlock(1);
const block2 = buildBlock(2);
const practiceTrials = PRACTICE.map((p, i) => ({
  block: 0, menu_no: i + 1,
  prime_condition: 'practice', prime_food: PRACTICE_PHOTO_KEY, prime_photo_no: '',
  prime_file: controlFile(PRACTICE_PHOTO_KEY), replaced_from: '',
  target: p.target, target_type: 'practice', lexicality: p.lexicality,
  correct_key: p.lexicality === 'word' ? WORD_KEY : NONWORD_KEY
}));

// ---------- jsPsych ----------
const jsPsych = initJsPsych();
const START_TIME = new Date().toISOString();
let ENV = {};
let sendStatus = '';

const reminderHTML =
  `<div class="key-reminder">${WORD_KEY.toUpperCase()}：単語　／　${NONWORD_KEY.toUpperCase()}：単語ではない</div>`;

function makeTrialTimeline(withFeedback) {
  const v = jsPsych.timelineVariable;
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
      stimulus: () => `<div class="target">${v('target')}</div>` + reminderHTML,
      choices: [CONFIG.KEY_LEFT, CONFIG.KEY_RIGHT],
      trial_duration: CONFIG.RESPONSE_MS,
      response_ends_trial: true,
      data: {
        task: 'target',
        block: v('block'), menu_no: v('menu_no'),
        prime_condition: v('prime_condition'), prime_food: v('prime_food'),
        prime_photo_no: v('prime_photo_no'), prime_file: v('prime_file'),
        replaced_from: v('replaced_from'),
        target: v('target'), target_type: v('target_type'),
        lexicality: v('lexicality'), correct_key: v('correct_key')
      },
      on_finish: d => {
        d.timeout = d.response === null;
        d.correct = d.timeout ? false : jsPsych.pluginAPI.compareKeys(d.response, d.correct_key);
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

// ---------- 中止ボタン ----------
// 同意のあと〜本番の終わりまで、画面右上に表示する。
// 中止した場合はデータを送信せずに終了する（途中までの回答は保存しない）。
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
  showAbort(false);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  jsPsych.endExperiment(
    '<div class="inst"><h2>実験を中止しました</h2>' +
    '<p>ご協力ありがとうございました。回答は保存されていません。</p>' +
    '<p>このページを閉じてください。</p></div>'
  );
});

// ---------- 画面 ----------
const setupError = (!PARTICIPANT_ID || !EXP_FOOD)
  ? 'URLの指定（id= / food=）が足りません。実験者から受け取ったURLでアクセスしてください。'
  : null;

const errorScreen = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: `<p style="color:#dc2626">${setupError}</p>`,
  choices: 'NO_KEYS'
};

const allImages = [...new Set([...practiceTrials, ...block1, ...block2].map(t => t.prime_file))];

const preload = {
  type: jsPsychPreload,
  images: allImages,
  message: '<p>読み込み中です。しばらくお待ちください…</p>',
  error_message: '<p>画像の読み込みに失敗しました。ページを再読み込みしてください。</p>',
  show_detailed_errors: true
};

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

const consent = {
  type: jsPsychHtmlButtonResponse,
  stimulus: CONSENT_HTML,
  choices: ['同意して参加する', '参加しない'],
  data: { task: 'consent' },
  on_load: () => {
    // チェックを入れるまで「同意して参加する」を押せないようにする
    const box = document.getElementById('consent-checkbox');
    const agree = document.querySelector('#jspsych-html-button-response-button-0 button');
    if (box && agree) {
      agree.disabled = true;
      box.addEventListener('change', () => { agree.disabled = !box.checked; });
    }
    window.scrollTo(0, 0);
  },
  on_finish: d => {
    if (d.response !== 0) jsPsych.endExperiment('<p>ご協力ありがとうございました。このページを閉じてください。</p>');
    else showAbort(true);
  }
};

const fullscreenOn = {
  type: jsPsychFullscreen, fullscreen_mode: true,
  message: '<p>実験は全画面で行います。下のボタンを押してください。</p>',
  button_label: '全画面にする'
};

const instructions = {
  type: jsPsychInstructions,
  pages: [
    `<div class="inst">
      <h2>課題の説明</h2>
      <p>画面中央に「＋」が出た後、食べ物の写真が表示され、続いて<b>ひらがなの文字列</b>が表示されます。</p>
      <p>その文字列が<b>日本語の単語かどうか</b>を、できるだけ<b>速く・正確に</b>判断してください。</p>
      <p>単語であれば <kbd>${WORD_KEY.toUpperCase()}</kbd> キー、<br>
         単語でなければ <kbd>${NONWORD_KEY.toUpperCase()}</kbd> キーを押してください。</p>
      <p>写真には反応する必要はありませんが、画面から目を離さないでください。</p>
      <p style="font-size:15px;color:#666">途中でやめたくなったときは、画面右上の「実験を中止する」を押してください。</p>
    </div>`,
    `<div class="inst">
      <p>左右の人差し指をそれぞれ <kbd>${CONFIG.KEY_LEFT.toUpperCase()}</kbd> と
      <kbd>${CONFIG.KEY_RIGHT.toUpperCase()}</kbd> の上に置いてください。</p>
      <p>まず練習を${practiceTrials.length}回行います。練習では正解・不正解が表示されます。</p>
    </div>`
  ],
  show_clickable_nav: true,
  button_label_previous: '戻る', button_label_next: '次へ',
  data: { task: 'instructions' }
};

const keyText = `単語なら <kbd>${WORD_KEY.toUpperCase()}</kbd>、単語でなければ <kbd>${NONWORD_KEY.toUpperCase()}</kbd> です。`;

const mainIntro = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: `<div class="inst">
      <p>練習は終わりです。これから本番です。本番では正解・不正解は表示されません。</p>
      <p>${keyText}</p>
      <p>本番は2つのパートに分かれています（各${block1.length}回）。</p>
      <p>準備ができたら<b>スペースキー</b>を押して始めてください。</p></div>`,
  choices: [' '], data: { task: 'intro' }
};

const rest = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: `<div class="inst">
      <p>前半が終わりました。少し休憩してください。</p>
      <p>${keyText}</p>
      <p>準備ができたら<b>スペースキー</b>を押して後半を始めてください。</p></div>`,
  choices: [' '], data: { task: 'rest' }
};

const practiceBlock = { timeline: makeTrialTimeline(true),  timeline_variables: practiceTrials };
const mainBlock1    = { timeline: makeTrialTimeline(false), timeline_variables: block1 };
const mainBlock2    = { timeline: makeTrialTimeline(false), timeline_variables: block2 };

// ---------- データ送信 ----------
function getRows() {
  return jsPsych.data.get().filter({ task: 'target' }).values().map((t, i) => ({
    participant_id: PARTICIPANT_ID, group: GROUP, task: TASK,
    start_time: START_TIME, key_mapping: KEY_MAPPING_LABEL,
    exp_food: EXP_FOOD, regret_foods: REGRET_FOODS.join(','),
    block: t.block, menu_no: t.menu_no, trial_no: i + 1,
    prime_condition: t.prime_condition, prime_food: t.prime_food,
    prime_photo_no: t.prime_photo_no, prime_file: t.prime_file, replaced_from: t.replaced_from,
    target: t.target, target_type: t.target_type, lexicality: t.lexicality,
    correct_key: t.correct_key,
    response: t.response === null ? '' : t.response,
    correct: t.correct ? 1 : 0, timeout: t.timeout ? 1 : 0,
    rt: t.rt === null ? '' : Math.round(t.rt),
    browser: ENV.browser || '', browser_version: ENV.browser_version || '', os: ENV.os || '',
    screen_width: ENV.screen_width || '', screen_height: ENV.screen_height || '',
    refresh_rate: ENV.refresh_rate || '', user_agent: navigator.userAgent
  }));
}

const sendingScreen = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: '<p>データを送信しています。ページを閉じずにお待ちください…</p>',
  choices: 'NO_KEYS', trial_duration: 300,
  on_start: () => showAbort(false)
};

const saveData = {
  type: jsPsychCallFunction,
  async: true,
  func: done => {
    fetch(CONFIG.GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },  // プリフライトを避ける
      body: JSON.stringify({ participant_id: PARTICIPANT_ID, rows: getRows() })
    })
      .then(res => res.json())
      .then(json => { sendStatus = json.status === 'ok' ? 'ok' : 'error'; })
      .catch(() => { sendStatus = 'error'; })
      .finally(() => done({ send_status: sendStatus }));
  },
  data: { task: 'save' }
};

const fullscreenOff = { type: jsPsychFullscreen, fullscreen_mode: false, delay_after: 0 };

window.downloadBackup = function () {
  const rows = getRows();
  const header = Object.keys(rows[0]);
  const esc = v => `"${String(v).replace(/"/g, '""')}"`;
  const csv = '﻿' + [header.join(','), ...rows.map(r => header.map(h => esc(r[h])).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = `ldt_${PARTICIPANT_ID}_task${TASK}.csv`;
  a.click();
};

const endScreen = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: () => sendStatus === 'ok'
    ? `<div class="inst"><h2>課題は終了です</h2>
        <p>ご協力ありがとうございました。データは正常に送信されました。</p>
        <p>参加者番号：<b>${PARTICIPANT_ID}</b></p>
        <p style="font-size:15px;color:#666">同意を取り消したい場合は、この番号を説明画面に書かれた問い合わせ先へ連絡してください。</p>
        <p>このページを閉じてください。</p></div>`
    : `<div class="inst"><h2>課題は終了です</h2>
        <p style="color:#dc2626">データの自動送信に失敗しました。</p>
        <p>お手数ですが、下のボタンでファイルを保存し、実験者に送ってください。</p>
        <p><button class="jspsych-btn" onclick="downloadBackup()">データを保存する</button></p>
        <p>参加者ID：${PARTICIPANT_ID}</p></div>`,
  choices: 'NO_KEYS'
};

// ---------- 実行 ----------
if (setupError) {
  jsPsych.run([errorScreen]);
} else {
  jsPsych.run([
    preload, browserCheck, consent, fullscreenOn, instructions,
    practiceBlock, mainIntro, mainBlock1, rest, mainBlock2,
    sendingScreen, saveData, fullscreenOff, endScreen
  ]);
}
