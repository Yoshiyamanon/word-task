// =============================================================
// 刺激の設定（語・写真ファイル名・差し替えルール）
// =============================================================

// ---- ターゲット語 ----------------------------------------------
// 関連語・無関連語は No. 順（実験写真の番号の割り当てに使う）
const WORDS = {
  related:   ['だいえっと', 'げんりょう', 'やせる', 'せいげん', 'がまん'],
  unrelated: ['ちかてつ', 'きかんしゃ', 'ひこうせん', 'きしゃ', 'くるま'],
  nonword:   ['やちげ', 'せくが', 'がるこ', 'つかげ', 'りょせか',
              'ちせとま', 'しゃとげい', 'ひょとませ', 'かてりうげ', 'えっきうせ']
};
const TYPE_LABEL = { '関連語': 'related', '無関連語': 'unrelated', '非単語': 'nonword' };

// ---- 練習（6試行・この順番） ------------------------------------
const PRACTICE = [
  { target: 'つくえ',   lexicality: 'word' },
  { target: 'けぬほ',   lexicality: 'nonword' },
  { target: 'とけい',   lexicality: 'word' },
  { target: 'ろよむな', lexicality: 'nonword' },
  { target: 'えんぴつ', lexicality: 'word' },
  { target: 'ぬほろけ', lexicality: 'nonword' },
];

// ---- 食べ物名 → 画像ファイルのキー ------------------------------
// 統制写真は img/control/<キー>.jpg に置く
// URLの food= / regret= にもこのキーを使う
const FOOD_KEYS = {
  'ごはん': 'gohan', 'チョコレート': 'chocolate', 'ケーキ': 'cake',
  'アイスクリーム': 'icecream', '中華麺（ラーメン）': 'ramen', 'パスタ': 'pasta',
  '焼肉': 'yakiniku', 'おにぎり': 'onigiri', '握り寿司': 'sushi',
  'フライドポテト': 'fries', 'プリン': 'pudding', 'クッキー': 'cookie',
  'シュークリーム': 'creampuff', '丼もの': 'donburi', 'ハンバーガー': 'hamburger',
  'ポテトチップス': 'chips', 'フライドチキン': 'friedchicken', 'お好み焼き': 'okonomiyaki',
  'カレーライス': 'curry', 'うどん': 'udon',
  // 予備・練習
  'たこ焼き': 'takoyaki', 'ドーナツ': 'donut', 'とんかつ': 'tonkatsu', 'ピザ': 'pizza',
  'キャンディ': 'candy', '中華まん': 'chukaman', 'ビスケット': 'biscuit',
  'サンドイッチ': 'sandwich', 'ソーセージ': 'sausage', '団子': 'dango'
};

// 実験写真の食べ物が統制20品目に入っていたときの差し替え（21位）
const EXP_FOOD_SUBSTITUTE = 'takoyaki';
// 「食べ過ぎて後悔した」ほかの食べ物の差し替え（予備品目を順番に使う）
const SPARE_FOODS = ['donut', 'tonkatsu', 'pizza', 'chukaman', 'biscuit', 'sandwich', 'sausage'];  // キャンディは使わない
// 練習の写真（実験写真が団子の人はソーセージ）
const PRACTICE_FOOD = 'dango';
const PRACTICE_FOOD_ALT = 'sausage';

// ---- 実験写真（同じ食べ物の写真20枚） ----------------------------
// img/exp/<foodキー>/01.jpg 〜 20.jpg に置く
const N_EXP_PHOTOS = 20;
// 何番の写真をどの語と組み合わせるか
//   ブロック1：関連語1〜5 → 写真1〜5、無関連語1〜5 → 写真6〜10、非単語1〜10 → 写真11〜20
//   ブロック2：単語と非単語の写真を入れかえる（統制写真と同じ考え方）
function expPhotoNumber(target, block) {
  const words = [...WORDS.related, ...WORDS.unrelated];  // 10語
  const wi = words.indexOf(target);
  const ni = WORDS.nonword.indexOf(target);
  if (block === 1) return wi >= 0 ? wi + 1 : 10 + ni + 1;
  return wi >= 0 ? 10 + wi + 1 : ni + 1;
}
