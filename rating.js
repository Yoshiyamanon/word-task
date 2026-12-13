// =============================================================
// 写真の事後アンケート（統制写真20枚 × 1問「食べ過ぎて後悔したことはありますか」はい／いいえ）
//   2026/12/14 変更：実験写真・問1〜5・写真の一覧の画面をなくした
//   ・実験の最後（index.html）と、事後評定だけのページ（rating.html）の両方で使う
//   ・必要なもの：stimuli.js（FOOD_KEYS など）、menus.js（MENUS）
// =============================================================

// 質問は1つだけ（はい／いいえ）。
//   目的：統制写真の中に「食べ過ぎて後悔したことがある食べ物」がないかを確かめ、
//         「はい」の写真を分析から除く。
const RATING_QUESTION = 'この食べ物を食べ過ぎて，後悔したことはありますか。';

const RATING_INSTRUCTION = (taskWord = '先ほどの課題') => `
  <p>これから，${taskWord}で表示された食べ物の写真について，質問をします。</p>
  <p>写真が1枚ずつ，全部で20枚表示されます。それぞれの写真について，<br><b>「この食べ物を食べ過ぎて，後悔したことはありますか」</b>に，<br>「はい」か「いいえ」で答えてください。</p>
  <p>正しい答え・まちがった答えはありません。あまり深く考えず，思ったとおりに答えてください。</p>
  <p>一度次の写真に進むと，前の写真には戻れません。</p>`;

// 食べ物のキー → 日本語名
const RATING_FOOD_JA = Object.fromEntries(Object.entries(FOOD_KEYS).map(([ja, key]) => [key, ja]));

// その人が課題で見た統制写真の差し替え（experiment.js の buildReplacements と同じ決まり）
function ratingReplacements(expFood, regretFoods) {
  const controlKeys = new Set();
  Object.values(MENUS['1']).flat().forEach(t => { if (t.prime !== 'EXP') controlKeys.add(FOOD_KEYS[t.prime]); });
  const forbidden = new Set([expFood, ...regretFoods]);
  const used = new Set();
  const map = {};
  const pickSpare = cands => {
    for (const c of cands) {
      if (!forbidden.has(c) && !used.has(c) && !controlKeys.has(c)) { used.add(c); return c; }
    }
    return null;
  };
  if (controlKeys.has(expFood)) map[expFood] = pickSpare([EXP_FOOD_SUBSTITUTE, ...SPARE_FOODS]);
  regretFoods.forEach(f => { if (controlKeys.has(f) && !map[f]) map[f] = pickSpare(SPARE_FOODS); });
  return { controlKeys: [...controlKeys], map };
}

// 評定する20枚（その人が課題で実際に見た統制写真だけ。実験写真は出さない）
// p = participants.js の1人分（id を足したもの）
function buildRatingItems(p) {
  const expFood = p.food || '';
  const regret = Array.isArray(p.regret) ? p.regret : [];
  const { controlKeys, map } = ratingReplacements(expFood, regret);
  const items = [];
  controlKeys.forEach(orig => {
    const key = map[orig] || orig;
    items.push({
      kind: 'control', food_key: key, name: RATING_FOOD_JA[key] || key,
      file: `img/control/${key}.jpg`, replaced_from: map[orig] ? (RATING_FOOD_JA[orig] || orig) : ''
    });
  });
  return items;
}

// jsPsych の画面のリストを返す
//   opts.onStep(label) … 進み具合の表示（なくてもよい）
//   opts.results … 回答を入れる配列
function buildRatingTimeline(jsPsychInst, p, opts) {
  const items = buildRatingItems(p);
  const order = jsPsychInst.randomization.shuffle(items.map((_, i) => i));
  const results = opts.results;
  const step = opts.onStep || (() => {});

  const intro = {
    type: jsPsychHtmlButtonResponse,
    stimulus: `<div class="rt-wrap"><h1 class="rt-h1">回答のしかた</h1>
      <div class="rt-card">${RATING_INSTRUCTION(opts.taskWord)}</div></div>`,
    choices: ['回答を始める'],
    button_html: '<button class="jspsych-btn rt-btn">%choice%</button>',
    on_start: () => { step('写真の質問'); window.scrollTo(0, 0); },
    data: { task: 'rating_intro' }
  };

  const trials = order.map((idx, k) => ({
    type: jsPsychSurveyHtmlForm,
    preamble: `<div class="rt-wrap">
      <p class="rt-count">写真 ${k + 1} / ${items.length}</p>
      <div class="rt-bar"><div style="width:${Math.round((k + 1) / items.length * 100)}%"></div></div>
      <div class="rt-photo-card"><img class="rt-photo" src="${items[idx].file}" alt=""></div></div>`,
    html: `<div class="rt-wrap rt-form">
      <div class="rt-q">
        <p class="rt-qtext">${RATING_QUESTION}</p>
        <div class="rt-yn">
          <label><input type="radio" name="q6" value="はい" required><span>はい</span></label>
          <label><input type="radio" name="q6" value="いいえ" required><span>いいえ</span></label>
        </div>
      </div>
      <p class="rt-submit"><button type="submit" class="jspsych-btn rt-btn">${k + 1 < items.length ? '次の写真へ' : '回答を終える'}</button></p>
      <p class="rt-hint">「前の写真に戻る」ボタンはありません。「はい」か「いいえ」を選ぶと次に進めます。</p>
    </div>`,
    button_label: '次へ',
    on_start: () => window.scrollTo(0, 0),
    data: { task: 'rating' },
    on_finish: d => {
      const it = items[idx];
      const r = d.response || {};
      results.push({
        participant_id: p.id, group: p.group || '',
        photo_name: it.name, photo_kind: '統制',
        order: k + 1, photo_file: it.file, replaced_from: it.replaced_from,
        q1: '', q2: '', q3: '', q4: '', q5: '', q6: r.q6 || '',
        rt_sec: Math.round(d.rt / 1000),
        answered_at: new Date().toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' })
      });
    }
  }));

  return { timeline: [intro, ...trials], trials, count: items.length, images: items.map(it => it.file) };
}
