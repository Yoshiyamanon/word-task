// =============================================================
// 写真の事後評定だけのページ（rating.html）
//   すでに実験に参加した人が、あとから回答するためのページ
//   流れ：参加者番号の入力 → 説明 → 写真の一覧 → 21枚を1枚ずつ評定 → 送信 → 終了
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
      <h2>写真についての質問</h2>
      <p>実験のときに伝えられた<b>参加者番号</b>を入力してください。</p>
      ${idError ? `<p style="color:#dc2626">${idError}</p>` : ''}</div>`,
  html: `<p style="text-align:center">
      <input name="pid" type="text" autocomplete="off" required
        style="font-size:22px;padding:8px 12px;width:220px;text-align:center"
        value="${normId(params.get('id')).replace(/"/g, '')}"></p>
    <p style="text-align:center"><button type="submit" class="jspsych-btn rt-next">次へ</button></p>`,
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
  const rating = buildRatingTimeline(jsPsych, P, { results: RESULTS });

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
      ? `<div class="rt-wrap"><h2>回答は以上です</h2>
          <p>ご協力いただき，ありがとうございました。</p>
          <p style="color:#666;font-size:15px">このページを閉じてください。</p></div>`
      : `<div class="rt-wrap"><h2>回答は以上です</h2>
          <p style="color:#dc2626">回答の自動送信に失敗しました。</p>
          <p>お手数ですが，下のボタンでファイルを保存し，実験者に送ってください。</p>
          <p><button class="jspsych-btn" onclick="downloadRating()">回答を保存する</button></p></div>`,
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
