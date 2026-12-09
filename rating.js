// =============================================================
// 写真の事後評定（21枚：実験写真1枚＋その人が実際に見た統制写真20枚）
//   ・実験の最後（index.html）と、事後評定だけのページ（rating.html）の両方で使う
//   ・必要なもの：stimuli.js（FOOD_KEYS など）、menus.js（MENUS）
// =============================================================

const RATING_QUESTIONS = [
  { id: 'q2', text: 'この写真が何の食べ物か，どのくらい分かりやすいですか。', left: 'まったく分かりにくい', right: '非常に分かりやすい' },
  { id: 'q3', text: 'この食べ物が，どのくらい好きですか。', left: 'まったく好きではない', right: '非常に好き' },
  { id: 'q4', text: '今，この食べ物を，どのくらい食べたいですか。', left: 'まったく食べたくない', right: '非常に食べたい' },
  { id: 'q5', text: 'この食べ物に，どのくらいなじみがありますか（ふだん目にしたり，食べたりしますか）。', left: 'まったくなじみがない', right: '非常になじみがある' },
  { id: 'q6', text: 'この食べ物を食べ過ぎて，後悔したことがどのくらいありますか。', left: 'まったくない', right: '非常によくある' }
];

const RATING_INSTRUCTION = `
  <p>これから，先ほどの課題で表示された食べ物の写真について，いくつか質問をします。</p>
  <p>はじめに，これから評価してもらう写真をすべて一覧で表示します。全体をざっと見てから，評価を始めてください。</p>
  <p>その後，写真が1枚ずつ表示されます。それぞれの写真について，問1〜問6に答えてください。</p>
  <p>正しい答え・まちがった答えはありません。あまり深く考えず，感じたとおりに答えてください。</p>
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

// 評定する21枚
// p = participants.js の1人分（id を足したもの）
function buildRatingItems(p) {
  const expFood = p.food || '';
  const regret = Array.isArray(p.regret) ? p.regret : [];
  const dir = p.photos || p.id;
  const { controlKeys, map } = ratingReplacements(expFood, regret);
  const items = [{
    kind: 'exp', food_key: expFood, name: p.food_name || RATING_FOOD_JA[expFood] || expFood,
    file: `img/exp/${dir}/01.jpg`, replaced_from: ''
  }];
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
      <div class="rt-card">${RATING_INSTRUCTION}</div></div>`,
    choices: ['写真の一覧を見る'],
    button_html: '<button class="jspsych-btn rt-btn">%choice%</button>',
    on_start: () => { step('写真の評定'); window.scrollTo(0, 0); },
    data: { task: 'rating_intro' }
  };

  const overview = {
    type: jsPsychHtmlButtonResponse,
    stimulus: () => `<div class="rt-wrap">
      <h1 class="rt-h1">評価する写真の一覧（${items.length}枚）</h1>
      <p>これから評価してもらう写真です。全体をざっと見てから，「評価を始める」を押してください。</p>
      <div class="rt-grid">${order.map(i => `<div class="rt-thumb"><img src="${items[i].file}" alt=""></div>`).join('')}</div></div>`,
    choices: ['評価を始める'],
    button_html: '<button class="jspsych-btn rt-btn">%choice%</button>',
    on_start: () => window.scrollTo(0, 0),
    data: { task: 'rating_overview' }
  };

  const scale = q => `
    <div class="rt-q">
      <p class="rt-qtext"><span class="rt-qno">問${q.id.slice(1)}</span> ${q.text}</p>
      <div class="rt-points">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `
          <label><input type="radio" name="${q.id}" value="${n}" required><span>${n}</span></label>`).join('')}
      </div>
      <div class="rt-ends"><span>1：${q.left}</span><span>9：${q.right}</span></div>
    </div>`;

  const trials = order.map((idx, k) => ({
    type: jsPsychSurveyHtmlForm,
    preamble: `<div class="rt-wrap">
      <p class="rt-count">写真 ${k + 1} / ${items.length}</p>
      <div class="rt-bar"><div style="width:${Math.round((k + 1) / items.length * 100)}%"></div></div>
      <div class="rt-photo-card"><img class="rt-photo" src="${items[idx].file}" alt=""></div></div>`,
    html: `<div class="rt-wrap rt-form">
      <div class="rt-q">
        <p class="rt-qtext"><span class="rt-qno">問1</span> この写真の食べ物は何ですか。思いついた名前を書いてください。</p>
        <input type="text" name="q1" class="rt-text" required autocomplete="off">
      </div>
      ${RATING_QUESTIONS.map(scale).join('')}
      <p class="rt-submit"><button type="submit" class="jspsych-btn rt-btn">${k + 1 < items.length ? '次の写真へ' : '回答を終える'}</button></p>
      <p class="rt-hint">「前の写真に戻る」ボタンはありません。すべての質問に答えると次に進めます。</p>
    </div>`,
    button_label: '次へ',
    on_start: () => window.scrollTo(0, 0),
    on_load: () => {
      const t = document.querySelector('.rt-text');
      if (t) t.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
    },
    data: { task: 'rating' },
    on_finish: d => {
      const it = items[idx];
      const r = d.response || {};
      results.push({
        participant_id: p.id, group: p.group || '',
        photo_name: it.name, photo_kind: it.kind === 'exp' ? '実験' : '統制',
        order: k + 1, photo_file: it.file, replaced_from: it.replaced_from,
        q1: r.q1 || '', q2: Number(r.q2), q3: Number(r.q3), q4: Number(r.q4), q5: Number(r.q5), q6: Number(r.q6),
        rt_sec: Math.round(d.rt / 1000),
        answered_at: new Date().toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' })
      });
    }
  }));

  return { timeline: [intro, overview, ...trials], images: items.map(it => it.file) };
}
