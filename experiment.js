// =============================================================
// 語彙判断課題（プライミング・固定順メニュー版） jsPsych 7
// GitHub Pages で公開し、結果を Google Apps Script 経由で
// スプレッドシートに保存する。
//
// 流れ：説明と同意 → 参加者番号の入力 →
//       課題①（練習＋2ブロック）→ 記述課題（群で内容が違う）→ 課題②（2ブロック）→ 送信
// 参加者番号ごとの設定は participants.js、記述課題の文章は writing.js に書く。
//
// 配布するURL（全員共通）：https://yoshiyamanon.github.io/word-task/
//   任意：?id=A001 を付けると番号が入力済みになる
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

const params = new URLSearchParams(window.location.search);
const START_TIME = new Date().toISOString();

// ---------- 参加者ごとの設定（番号の入力後に決まる） ----------
let PARTICIPANT_ID = '';
let GROUP = '';
let EXP_FOOD = '';
let FOOD_NAME = '';
let PHOTO_DIR = '';      // 実験写真のフォルダ名（ふつうは参加者番号と同じ）
let REGRET_FOODS = [];
let WORD_KEY = CONFIG.KEY_LEFT;
let NONWORD_KEY = CONFIG.KEY_RIGHT;
let KEY_MAPPING_LABEL = '';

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
  // キー割り当て：participants.js の cb（1 = F:単語、2 = J:単語）。なければランダム
  const cb = String(p.cb || params.get('cb') || '');
  const wordOnLeft = cb === '1' ? true : cb === '2' ? false : Math.random() < 0.5;
  WORD_KEY    = wordOnLeft ? CONFIG.KEY_LEFT  : CONFIG.KEY_RIGHT;
  NONWORD_KEY = wordOnLeft ? CONFIG.KEY_RIGHT : CONFIG.KEY_LEFT;
  KEY_MAPPING_LABEL = `${WORD_KEY.toUpperCase()}=word/${NONWORD_KEY.toUpperCase()}=nonword`;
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
// taskNo：'1' = 課題①（1回目）、'2' = 課題②（2回目）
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
    return {
      ldt_task: taskNo, block: blockNo, menu_no: t.no,
      prime_condition, prime_food, prime_photo_no, prime_file, replaced_from,
      target: t.target, target_type: TYPE_LABEL[t.type], lexicality,
      correct_key: lexicality === 'word' ? WORD_KEY : NONWORD_KEY
    };
  });
  return [buildBlock(1), buildBlock(2)];
}
function buildPractice() {
  const practiceKey = (EXP_FOOD === PRACTICE_FOOD) ? PRACTICE_FOOD_ALT : PRACTICE_FOOD;
  return PRACTICE.map((p, i) => ({
    ldt_task: '1', block: 0, menu_no: i + 1,
    prime_condition: 'practice', prime_food: practiceKey, prime_photo_no: '',
    prime_file: controlFile(practiceKey), replaced_from: '',
    target: p.target, target_type: 'practice', lexicality: p.lexicality,
    correct_key: p.lexicality === 'word' ? WORD_KEY : NONWORD_KEY
  }));
}

// ---------- 共通の状態 ----------
let jsPsych = null;     // 前半（同意・番号入力）と後半（課題）で作り直す
let ENV = {};
let sendStatus = '';
let aborted = false;
let readyForTask = false;
let WRITING_RESULT = {};
let WRITING_ANSWERS = [];   // 想起課題の回答（質問ごと）
let REGRET_RESULT = {};      // 後悔の質問紙の回答（実験群のみ）

// ---------- 中止ボタン ----------
// 同意のあと〜課題の終わりまで、画面右上に表示する。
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
  aborted = true;
  showAbort(false);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  jsPsych.endExperiment(
    '<div class="inst"><h2>実験を中止しました</h2>' +
    '<p>ご協力ありがとうございました。回答は保存されていません。</p>' +
    '<p>このページを閉じてください。</p></div>'
  );
});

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

  // 参加者番号の入力（一覧にない番号・準備ができていない番号ならもう一度）
  let idError = '';
  const idForm = {
    type: jsPsychSurveyHtmlForm,
    preamble: () => `
      <div class="inst" style="text-align:center">
        <h2>参加者番号の入力</h2>
        <p>実験者から伝えられた<b>参加者番号</b>を入力して、「次へ」を押してください。</p>
        ${idError ? `<p style="color:#dc2626">${idError}</p>` : ''}
      </div>`,
    html: `<p style="text-align:center">
        <input name="pid" id="pid-input" type="text" autocomplete="off" required
          style="font-size:22px;padding:8px 12px;width:220px;text-align:center"
          value="${normalizeId(params.get('id')).replace(/"/g, '')}">
      </p>`,
    button_label: '次へ',
    autofocus: 'pid-input',
    data: { task: 'id_entry' },
    on_finish: d => {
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
// 後半：課題① → 記述課題 → 課題② → 送信
// =============================================================
function runTask() {
  const replacements = buildReplacements();
  const practice = buildPractice();
  const [t1b1, t1b2] = buildTaskTrials('1', replacements);
  const [t2b1, t2b2] = buildTaskTrials('2', replacements);

  document.getElementById('jspsych-target').innerHTML = '';   // 前半の画面を消してから作り直す
  jsPsych = initJsPsych({ display_element: 'jspsych-target' });
  jsPsych.data.addProperties({ participant_id: PARTICIPANT_ID });
  const v = jsPsych.timelineVariable;

  const reminderHTML =
    `<div class="key-reminder">${WORD_KEY.toUpperCase()}：単語　／　${NONWORD_KEY.toUpperCase()}：単語ではない</div>`;
  const keyText = `単語なら <kbd>${WORD_KEY.toUpperCase()}</kbd>、単語でなければ <kbd>${NONWORD_KEY.toUpperCase()}</kbd> です。`;
  const space = text => ({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `<div class="inst">${text}<p>準備ができたら<b>スペースキー</b>を押してください。</p></div>`,
    choices: [' '], data: { task: 'screen' }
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
        stimulus: () => `<div class="target">${jsPsych.timelineVariable('target')}</div>` + reminderHTML,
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
          lexicality: v('lexicality'), correct_key: v('correct_key')
        },
        on_finish: d => {
          d.timeout = d.response === null || d.response === undefined;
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
  const block = trials => ({ timeline: makeTrialTimeline(false), timeline_variables: trials });

  // ---- 想起課題（実験群）／説明課題（統制群） ----
  const W = WRITING[GROUP] || WRITING.other;
  const fill = t => String(t).replace(/\{food\}/g, FOOD_NAME);
  let writingTimer = null;
  let writingStart = 0;
  const countChars = t => String(t || '').replace(/\s/g, '').length;
  const writing = {
    type: jsPsychSurveyHtmlForm,
    preamble: `
      <div class="inst writing" style="max-width:820px">
        <h2>${W.title}</h2>
        <div style="text-align:center;margin:8px 0 12px">
          <img src="${expFile(1)}" style="width:220px;height:220px;object-fit:contain">
        </div>
        ${fill(W.intro)}
      </div>`,
    html: `
      <div class="inst writing" style="max-width:820px">
        ${W.questions.map((q, i) => `
          <p style="margin:18px 0 6px"><b>${i + 1}．</b>${fill(q)}</p>
          <textarea name="q${i + 1}" id="writing-q${i + 1}" rows="5"
            style="width:100%;box-sizing:border-box;font-size:16px;line-height:1.7;padding:10px"></textarea>`).join('')}
        ${W.closing ? `<p style="margin-top:16px"><b>${fill(W.closing)}</b></p>` : ''}
        <p style="font-size:15px;color:#666">${Math.round(WRITING.MIN_SECONDS / 60)}分以上たち、3つの質問すべてに書いて合計${WRITING.MIN_CHARS}文字以上になると「次へ」が押せるようになります。</p>
        <p id="writing-status" style="font-size:15px;color:#666;margin:6px 0 0"></p>
      </div>`,
    button_label: '次へ',
    autofocus: 'writing-q1',
    data: { task: 'writing' },
    on_load: () => {
      writingStart = performance.now();
      window.scrollTo(0, 0);
      const btn = document.getElementById('jspsych-survey-html-form-next');
      const boxes = W.questions.map((_, i) => document.getElementById(`writing-q${i + 1}`));
      const status = document.getElementById('writing-status');
      const update = () => {
        const sec = (performance.now() - writingStart) / 1000;
        const counts = boxes.map(b => countChars(b.value));
        const total = counts.reduce((a, b) => a + b, 0);
        const emptyQ = counts.map((n, i) => n < WRITING.MIN_CHARS_EACH ? i + 1 : 0).filter(Boolean);
        const leftSec = Math.max(0, Math.ceil(WRITING.MIN_SECONDS - sec));
        const ok = leftSec === 0 && total >= WRITING.MIN_CHARS && emptyQ.length === 0;
        btn.disabled = !ok;
        status.textContent = `合計${total}文字` +
          (leftSec > 0 ? `　／　あと${Math.floor(leftSec / 60)}分${String(leftSec % 60).padStart(2, '0')}秒` : '') +
          (total < WRITING.MIN_CHARS ? `　／　あと${WRITING.MIN_CHARS - total}文字` : '') +
          (emptyQ.length ? `　／　まだ書いていない質問：${emptyQ.join('・')}` : '') +
          (ok ? '　―　「次へ」を押せます' : '');
      };
      update();
      writingTimer = setInterval(update, 500);
      boxes.forEach(b => b.addEventListener('input', update));
    },
    on_finish: d => {
      clearInterval(writingTimer);
      const answers = W.questions.map((_, i) => String(d.response[`q${i + 1}`] || ''));
      WRITING_ANSWERS = answers;
      WRITING_RESULT = {
        writing_type: GROUP === 'exp' ? 'recall_regret' : GROUP === 'ctrl' ? 'describe_food' : 'other',
        // スプレッドシートでは1つのセルにまとめて保存（【1】【2】【3】で区切る）
        writing_text: answers.map((a, i) => `【${i + 1}】${a}`).join('\n'),
        writing_chars: answers.reduce((n, a) => n + countChars(a), 0),
        writing_seconds: Math.round((performance.now() - writingStart) / 1000)
      };
    }
  };

  // ---- 後悔の質問紙（実験群のみ・課題②のあと） ----
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
  const regretScale = {
    type: jsPsychSurveyLikert,
    preamble: () => `
      <div class="inst" style="max-width:860px">
        <h2>${REGRET_SCALE.title}</h2>
        <p>${fill(REGRET_SCALE.instruction)}</p>
        <div style="background:#f6f6f6;border:1px solid #ddd;border-radius:8px;padding:12px 16px;margin:12px 0 4px;font-size:15px;line-height:1.8">
          <p style="margin:0 0 6px;color:#666">あなたが書いた文章</p>
          ${W.questions.map((q, i) => `
            <p style="margin:8px 0 2px;color:#555"><b>${i + 1}．</b>${esc(fill(q))}</p>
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
    on_load: () => window.scrollTo(0, 0),
    on_finish: d => {
      const r = {};
      REGRET_SCALE.items.forEach(it => { r[it.id] = Number(d.response[it.id]) + 1; });   // 0〜6 → 1〜7
      const mean = ids => Math.round(ids.reduce((a, k) => a + r[k], 0) / ids.length * 100) / 100;
      const ids = REGRET_SCALE.items.map(it => it.id);
      r.regret_A_mean = mean(ids.filter(k => k[0] === 'A'));
      r.regret_C_mean = mean(ids.filter(k => k[0] === 'C'));
      r.regret_rt_sec = Math.round(d.rt / 1000);
      REGRET_RESULT = r;
    }
  };
  const regretIntro = space(`<p>2回目の言葉の判断の課題は終わりです。</p>
    <p>最後に、さきほど思い出した経験について、いくつか質問に答えてください。</p>`);
  const regretBlock = GROUP === 'exp' ? [regretIntro, regretScale] : [];

  // ---- 画面 ----
  const allImages = [...new Set([...practice, ...t1b1, ...t1b2, ...t2b1, ...t2b2].map(t => t.prime_file).concat([expFile(1)]))];
  const preload = {
    type: jsPsychPreload,
    images: allImages,
    message: '<p>読み込み中です。しばらくお待ちください…</p>',
    error_message: `<p>画像の読み込みに失敗しました。ページを再読み込みしてください。<br>
      直らない場合は、参加者番号（${PARTICIPANT_ID}）を実験者に伝えてください。</p>`,
    show_detailed_errors: true
  };

  const fullscreenOn = {
    type: jsPsychFullscreen, fullscreen_mode: true,
    message: `<p>参加者番号：<b>${PARTICIPANT_ID}</b></p><p>課題は全画面で行います。下のボタンを押してください。</p>`,
    button_label: '全画面にする'
  };

  const instructions = {
    type: jsPsychInstructions,
    pages: [
      `<div class="inst">
        <h2>課題の説明</h2>
        <p>この実験は、<b>「言葉の判断の課題」→「書く課題」→「もう一度、言葉の判断の課題」</b>の順に進みます。</p>
        <p>言葉の判断の課題では、画面中央に「＋」が出た後、食べ物の写真が表示され、続いて<b>ひらがなの文字列</b>が表示されます。</p>
        <p>その文字列が<b>日本語の単語かどうか</b>を、できるだけ<b>速く・正確に</b>判断してください。</p>
        <p>単語であれば <kbd>${WORD_KEY.toUpperCase()}</kbd> キー、<br>
           単語でなければ <kbd>${NONWORD_KEY.toUpperCase()}</kbd> キーを押してください。</p>
        <p>写真には反応する必要はありませんが、画面から目を離さないでください。</p>
        <p style="font-size:15px;color:#666">途中でやめたくなったときは、画面右上の「実験を中止する」を押してください。</p>
      </div>`,
      `<div class="inst">
        <p>左右の人差し指をそれぞれ <kbd>${CONFIG.KEY_LEFT.toUpperCase()}</kbd> と
        <kbd>${CONFIG.KEY_RIGHT.toUpperCase()}</kbd> の上に置いてください。</p>
        <p>まず練習を${practice.length}回行います。練習では正解・不正解が表示されます。</p>
      </div>`
    ],
    show_clickable_nav: true,
    button_label_previous: '戻る', button_label_next: '次へ',
    data: { task: 'instructions' }
  };

  const n1 = t1b1.length, n2 = t2b1.length;
  const t1Intro = space(`<p>練習は終わりです。これから<b>1回目</b>の本番です。本番では正解・不正解は表示されません。</p>
    <p>${keyText}</p><p>2つのパートに分かれています（各${n1}回）。</p>`);
  const t1Rest = space(`<p>前半が終わりました。少し休憩してください。</p><p>${keyText}</p><p>後半を始めます。</p>`);
  const writingIntro = space(`<p>1回目の言葉の判断の課題は終わりです。</p>
    <p>次は<b>書く課題</b>です。画面の説明を読み、3つの質問に答えて、キーボードで文章を書いてください。</p>`);
  const t2Intro = space(`<p>書く課題は終わりです。ありがとうございました。</p>
    <p>これから<b>2回目</b>の言葉の判断の課題です。やり方は1回目と同じです。</p>
    <p>左右の人差し指を <kbd>${CONFIG.KEY_LEFT.toUpperCase()}</kbd> と <kbd>${CONFIG.KEY_RIGHT.toUpperCase()}</kbd> の上に置いてください。</p>
    <p>${keyText}</p><p>2つのパートに分かれています（各${n2}回）。</p>`);
  const t2Rest = space(`<p>前半が終わりました。少し休憩してください。</p><p>${keyText}</p><p>後半を始めます。</p>`);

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
        body: JSON.stringify(buildPayload())
      })
        .then(res => res.json())
        .then(json => { sendStatus = json.status === 'ok' ? 'ok' : 'error'; })
        .catch(() => { sendStatus = 'error'; })
        .finally(() => done({ send_status: sendStatus }));
    },
    data: { task: 'save' }
  };

  const fullscreenOff = { type: jsPsychFullscreen, fullscreen_mode: false, delay_after: 0 };

  const endScreen = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: () => sendStatus === 'ok'
      ? `<div class="inst"><h2>実験は終了です</h2>
          <p>ご協力ありがとうございました。データは正常に送信されました。</p>
          <p>参加者番号：<b>${PARTICIPANT_ID}</b></p>
          <p style="font-size:15px;color:#666">同意を取り消したい場合は、この番号を説明画面に書かれた問い合わせ先へ連絡してください。</p>
          <p>このページを閉じてください。</p></div>`
      : `<div class="inst"><h2>実験は終了です</h2>
          <p style="color:#dc2626">データの自動送信に失敗しました。</p>
          <p>お手数ですが、下のボタンでファイルを保存し、実験者に送ってください。</p>
          <p><button class="jspsych-btn" onclick="downloadBackup()">データを保存する</button></p>
          <p>参加者番号：<b>${PARTICIPANT_ID}</b></p></div>`,
    choices: 'NO_KEYS'
  };

  jsPsych.run([
    preload, fullscreenOn, instructions,
    { timeline: makeTrialTimeline(true), timeline_variables: practice },
    t1Intro, block(t1b1), t1Rest, block(t1b2),
    writingIntro, writing,
    t2Intro, block(t2b1), t2Rest, block(t2b2),
    ...regretBlock,
    sendingScreen, saveData, fullscreenOff, endScreen
  ]);
}

// ---------- データ ----------
function getRows() {
  return jsPsych.data.get().filter({ task: 'target' }).values().map((t, i) => ({
    participant_id: PARTICIPANT_ID, group: GROUP, task: t.ldt_task,
    start_time: START_TIME, key_mapping: KEY_MAPPING_LABEL,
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
               ...WRITING_RESULT, ...REGRET_RESULT }
  };
}

// 送信に失敗したときのためのCSV保存（語彙判断の全試行と、記述内容の2ファイル）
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
};

// ---------- 開始 ----------
runIntro();
