// =============================================================
// 写真の事後評定だけのページ（rating.html）
//   すでに実験に参加した人が、あとから回答するためのページ
//   流れ：参加者番号の入力 → 説明 → 統制写真20枚に1枚ずつ「はい／いいえ」で回答 → 送信 → 終了
// =============================================================

const GAS_URL = 'https://script.google.com/macros/s/AKfycbybuoIjZTvLio_KO0jAK8dNuYZV890tM_V6Z1BjKusZK28pBn3D0N0IigivYyikRd3KHQ/exec';

const normId = s => String(s || '')
  .replace(/[Ａ-Ｚａ-ｚ０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
  .replace(/[\s　]/g, '');
const findP = input => {
  const id = normId(input);
  if (!id) return null;
  const key = Object.keys(PARTICIPANTS).find(k => k.toLowerCase() === id.toLowerCase());
  return key ? { id: key, ...PARTICIPANTS[key] } : null;
};

let P = null;
const RESULTS = [];
let sendStatus = 'error';
let idError = '';
const params = new URLSearchParams(location.search);

// ---- 前半：参加者番号の入力 ----
const intro = initJsPsych({
  display_element: 'jspsych-target',
  on_finish: () => { if (P) runRating(); }
});
const idForm = {
  type: jsPsychSurveyHtmlForm,
  preamble: () => `<div class="rt-wrap">
      <h1 class="rt-h1">食べ物の写真についてのアンケート</h1>
      <p>このアンケートは，実験の課題で表示された食べ物の写真について，質問をするものです。全部で20枚，所要時間は3〜5分程度です。</p>
      <p style="font-weight:bold;margin:18px 0 6px">参加者ID</p>
      ${idError ? `<p style="color:#c8402c">${idError}</p>` : ''}</div>`,
  html: `<div class="rt-wrap">
      <input name="pid" type="text" autocomplete="off" required placeholder="例：A021" class="rt-text" style="width:320px"
        value="${normId(params.get('id')).replace(/"/g, '')}">
      <p class="rt-hint" style="margin-top:4px">名前などの個人情報は入力しないでください。</p>
      <p class="rt-submit" style="margin-top:28px"><button type="submit" class="jspsych-btn rt-btn">次へ</button></p></div>`,
  on_finish: d => {
    const p = findP(d.response.pid);
    if (!p) idError = `「${normId(d.response.pid)}」は登録されていない番号です。もう一度確かめて入力してください。`;
    else if (!p.food) idError = `番号「${p.id}」は、まだ準備ができていません。お手数ですが実験者に連絡してください。`;
    else { P = p; idError = ''; }
  }
};
intro.run([{ timeline: [idForm], loop_function: () => !P }]);

// ---- 後半：評定 → 送信 → 終了 ----
function runRating() {
  document.getElementById('jspsych-target').innerHTML = '';
  const jsPsych = initJsPsych({ display_element: 'jspsych-target' });
  const rating = buildRatingTimeline(jsPsych, P, { results: RESULTS, taskWord: '実験の課題' });

  const preload = { type: jsPsychPreload, images: rating.images, message: '<p>写真を読み込んでいます…</p>' };
  const save = {
    type: jsPsychCallFunction,
    async: true,
    func: done => {
      fetch(GAS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ participant_id: P.id, rating: RESULTS, rating_only: true })
      })
        .then(r => r.json())
        .then(j => { sendStatus = j.status === 'ok' ? 'ok' : 'error'; })
        .catch(() => { sendStatus = 'error'; })
        .finally(() => done());
    }
  };
  const sending = {
    type: jsPsychHtmlButtonResponse,
    stimulus: '<p>回答を送信しています。ページを閉じずにお待ちください…</p>',
    choices: [], trial_duration: 300
  };
  const end = {
    type: jsPsychHtmlButtonResponse,
    stimulus: () => sendStatus === 'ok'
      ? `<div class="rt-wrap"><p class="rt-count">完了</p><div class="rt-bar"><div style="width:100%"></div></div>
          <h1 class="rt-h1">ご回答ありがとうございました</h1>
          <p>これでアンケートは終わりです。画面を閉じてください。</p></div>`
      : `<div class="rt-wrap"><h1 class="rt-h1">回答は以上です</h1>
          <p style="color:#c8402c">回答の自動送信に失敗しました。</p>
          <p>お手数ですが，下のボタンでファイルを保存し，実験者に送ってください。</p>
          <p><button class="jspsych-btn rt-btn" onclick="downloadRating()">回答を保存する</button></p></div>`,
    choices: []
  };
  jsPsych.run([preload, ...rating.timeline, sending, save, end]);
}

window.downloadRating = function () {
  const h = Object.keys(RESULTS[0]);
  const esc = v => `"${String(v).replace(/"/g, '""')}"`;
  const text = [h.join(','), ...RESULTS.map(r => h.map(k => esc(r[k])).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv' }));
  a.download = `rating_${P.id}.csv`; a.click();
};
