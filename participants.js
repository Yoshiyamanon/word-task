// =============================================================
// 参加者番号の一覧（事前に割り振る）
// 参加者は最初の画面で番号を入力し、その番号の設定で課題が始まる。
//
//   group     … 'exp' = 実験群（後悔した経験を思い出して書く）/ 'ctrl' = 統制群（食品の説明を書く）
//   cb        … キー割り当て '1' = F:単語・J:非単語 / '2' = J:単語・F:非単語
//   food      … 実験写真の食べ物のキー（stimuli.js の FOOD_KEYS。一覧にない食べ物は好きな英字で）
//   food_name … 記述課題の文章に出す食べ物の名前（例：'ラーメン'）
//   regret    … 事前アンケートで「食べ過ぎて後悔した」ほかの食べ物のキー（なければ []）
//
// A001〜A050 の group と cb は、ブロックサイズ4のブロックランダム化で決めたもの
// （実験群25・統制群25。キー割り当ては各群の中で半々）。参加者には来た順に番号を渡す。
// food・food_name・regret は、事前アンケートが届いたら書き足す（food が空の番号は課題を始められない）。
// 実験写真は img/exp/<参加者番号>/01.jpg〜20.jpg に置く。
// 写真が10枚のときは、01〜10 と同じ写真を 11〜20 にもコピーする（1枚の写真が単語と非単語に1回ずつ組み合わさる）。
// ※ このファイルは公開されるので、氏名や学籍番号は書かないこと。
// =============================================================
const PARTICIPANTS = {
  // テスト用（本番のデータとは group が違うので分かれる）
  'test01': { group: 'test', cb: '', food: 'buldak', food_name: 'ブルダック炒め麺', regret: ['cake'] },
  'testexp':  { group: 'exp',  cb: '1', food: 'buldak', food_name: 'ブルダック炒め麺', regret: ['cake'], photos: 'test01' },
  'testctrl': { group: 'ctrl', cb: '2', food: 'buldak', food_name: 'ブルダック炒め麺', regret: ['cake'], photos: 'test01' },

  'A001': { group: 'ctrl', cb: '2', food: 'gohan', food_name: '白ごはん', regret: [] },
  'A002': { group: 'exp', cb: '2', food: 'yakiniku', food_name: '焼肉', regret: [] },
  'A003': { group: 'ctrl', cb: '1', food: '', food_name: '', regret: [] },
  'A004': { group: 'exp', cb: '1', food: 'gohan', food_name: '白ごはん', regret: [], photos: 'A001' },
  'A005': { group: 'exp', cb: '2', food: 'icecream', food_name: 'アイスクリーム', regret: [] },
  'A006': { group: 'ctrl', cb: '1', food: 'icecream', food_name: 'アイスクリーム', regret: [], photos: 'A005' },
  'A007': { group: 'exp', cb: '1', food: 'chocolate', food_name: 'チョコレート', regret: [] },
  'A008': { group: 'ctrl', cb: '2', food: 'gohan', food_name: '白ごはん', regret: [], photos: 'A001' },
  'A009': { group: 'exp', cb: '1', food: 'gohan', food_name: '白米', regret: [], photos: 'A001' },
  'A010': { group: 'ctrl', cb: '1', food: 'gohan', food_name: '白米', regret: [], photos: 'A001' },
  'A011': { group: 'exp', cb: '2', food: 'cupnoodle', food_name: 'カップ麺', regret: [] },
  'A012': { group: 'exp', cb: '1', food: 'cupnoodle', food_name: 'カップ麺', regret: [], photos: 'A011' },
  'A013': { group: 'ctrl', cb: '2', food: 'gohan', food_name: '白ごはん', regret: [], photos: 'A001' },
  'A014': { group: 'ctrl', cb: '1', food: 'gohan', food_name: '白ごはん', regret: [], photos: 'A001' },
  'A015': { group: 'exp', cb: '2', food: 'chocolate', food_name: 'チョコ', regret: [], photos: 'A007' },
  'A016': { group: 'ctrl', cb: '2', food: 'gohan', food_name: '白ごはん', regret: [], photos: 'A001' },
  'A017': { group: 'ctrl', cb: '1', food: 'chips', food_name: 'ポテトチップス', regret: [] },
  'A018': { group: 'exp', cb: '1', food: 'fries', food_name: 'マクドのポテト', regret: [] },
  'A019': { group: 'exp', cb: '2', food: 'hamburger', food_name: 'マクドナルド', regret: ['fries'] },
  'A020': { group: 'ctrl', cb: '2', food: 'gohan', food_name: '白米', regret: [], photos: 'A001' },
  'A021': { group: 'ctrl', cb: '2', food: 'ramen', food_name: '次郎系ラーメン', regret: [] },
  'A022': { group: 'ctrl', cb: '1', food: '', food_name: '', regret: [] },
  'A023': { group: 'exp', cb: '1', food: '', food_name: '', regret: [] },
  'A024': { group: 'exp', cb: '2', food: '', food_name: '', regret: [] },
  'A025': { group: 'ctrl', cb: '2', food: '', food_name: '', regret: [] },
  'A026': { group: 'exp', cb: '1', food: 'kashipan', food_name: '菓子パン', regret: [] },
  'A027': { group: 'exp', cb: '2', food: '', food_name: '', regret: [] },
  'A028': { group: 'ctrl', cb: '1', food: '', food_name: '', regret: [] },
  'A029': { group: 'ctrl', cb: '1', food: 'gohan', food_name: '白ごはん', regret: [], photos: 'A001' },
  'A030': { group: 'exp', cb: '2', food: '', food_name: '', regret: [] },
  'A031': { group: 'ctrl', cb: '2', food: '', food_name: '', regret: [] },
  'A032': { group: 'ctrl', cb: '1', food: '', food_name: '', regret: [] },
  'A033': { group: 'ctrl', cb: '2', food: '', food_name: '', regret: [] },
  'A034': { group: 'exp', cb: '1', food: '', food_name: '', regret: [] },
  'A035': { group: 'ctrl', cb: '1', food: '', food_name: '', regret: [] },
  'A036': { group: 'exp', cb: '2', food: '', food_name: '', regret: [] },
  'A037': { group: 'ctrl', cb: '1', food: '', food_name: '', regret: [] },
  'A038': { group: 'exp', cb: '1', food: '', food_name: '', regret: [] },
  'A039': { group: 'ctrl', cb: '2', food: '', food_name: '', regret: [] },
  'A040': { group: 'exp', cb: '2', food: '', food_name: '', regret: [] },
  'A041': { group: 'exp', cb: '1', food: 'pocky', food_name: 'ポッキー', regret: ['chocolate'] },
  'A042': { group: 'exp', cb: '1', food: 'cake', food_name: 'ケーキ', regret: [] },
  'A043': { group: 'exp', cb: '2', food: '', food_name: '', regret: [] },
  'A044': { group: 'ctrl', cb: '2', food: '', food_name: '', regret: [] },
  'A045': { group: 'ctrl', cb: '1', food: '', food_name: '', regret: [] },
  'A046': { group: 'exp', cb: '2', food: '', food_name: '', regret: [] },
  'A047': { group: 'exp', cb: '1', food: '', food_name: '', regret: [] },
  'A048': { group: 'ctrl', cb: '2', food: '', food_name: '', regret: [] },
  'A049': { group: 'exp', cb: '2', food: '', food_name: '', regret: [] },
  'A050': { group: 'ctrl', cb: '1', food: '', food_name: '', regret: [] },
};
