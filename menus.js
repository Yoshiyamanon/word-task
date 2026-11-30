// =============================================================
// 試行メニュー（「語彙判断課題の試行メニュー」PDFから自動で書き出したもの）
// prime: 'EXP' = 実験写真 / それ以外 = 統制写真の食べ物名
// =============================================================
const MENUS = {
 "1": {
  "1": [
   {
    "no": 1,
    "prime": "シュークリーム",
    "target": "がるこ",
    "type": "非単語"
   },
   {
    "no": 2,
    "prime": "ケーキ",
    "target": "やせる",
    "type": "関連語"
   },
   {
    "no": 3,
    "prime": "EXP",
    "target": "ひょとませ",
    "type": "非単語"
   },
   {
    "no": 4,
    "prime": "焼肉",
    "target": "きかんしゃ",
    "type": "無関連語"
   },
   {
    "no": 5,
    "prime": "中華麺（ラーメン）",
    "target": "がまん",
    "type": "関連語"
   },
   {
    "no": 6,
    "prime": "プリン",
    "target": "やちげ",
    "type": "非単語"
   },
   {
    "no": 7,
    "prime": "EXP",
    "target": "つかげ",
    "type": "非単語"
   },
   {
    "no": 8,
    "prime": "EXP",
    "target": "きしゃ",
    "type": "無関連語"
   },
   {
    "no": 9,
    "prime": "フライドチキン",
    "target": "しゃとげい",
    "type": "非単語"
   },
   {
    "no": 10,
    "prime": "EXP",
    "target": "かてりうげ",
    "type": "非単語"
   },
   {
    "no": 11,
    "prime": "EXP",
    "target": "だいえっと",
    "type": "関連語"
   },
   {
    "no": 12,
    "prime": "ハンバーガー",
    "target": "りょせか",
    "type": "非単語"
   },
   {
    "no": 13,
    "prime": "ポテトチップス",
    "target": "ちせとま",
    "type": "非単語"
   },
   {
    "no": 14,
    "prime": "EXP",
    "target": "くるま",
    "type": "無関連語"
   },
   {
    "no": 15,
    "prime": "EXP",
    "target": "がまん",
    "type": "関連語"
   },
   {
    "no": 16,
    "prime": "EXP",
    "target": "ちかてつ",
    "type": "無関連語"
   },
   {
    "no": 17,
    "prime": "クッキー",
    "target": "せくが",
    "type": "非単語"
   },
   {
    "no": 18,
    "prime": "アイスクリーム",
    "target": "せいげん",
    "type": "関連語"
   },
   {
    "no": 19,
    "prime": "EXP",
    "target": "やちげ",
    "type": "非単語"
   },
   {
    "no": 20,
    "prime": "おにぎり",
    "target": "ひこうせん",
    "type": "無関連語"
   },
   {
    "no": 21,
    "prime": "EXP",
    "target": "えっきうせ",
    "type": "非単語"
   },
   {
    "no": 22,
    "prime": "EXP",
    "target": "げんりょう",
    "type": "関連語"
   },
   {
    "no": 23,
    "prime": "EXP",
    "target": "がるこ",
    "type": "非単語"
   },
   {
    "no": 24,
    "prime": "お好み焼き",
    "target": "ひょとませ",
    "type": "非単語"
   },
   {
    "no": 25,
    "prime": "EXP",
    "target": "きかんしゃ",
    "type": "無関連語"
   },
   {
    "no": 26,
    "prime": "丼もの",
    "target": "つかげ",
    "type": "非単語"
   },
   {
    "no": 27,
    "prime": "ごはん",
    "target": "だいえっと",
    "type": "関連語"
   },
   {
    "no": 28,
    "prime": "EXP",
    "target": "やせる",
    "type": "関連語"
   },
   {
    "no": 29,
    "prime": "握り寿司",
    "target": "きしゃ",
    "type": "無関連語"
   },
   {
    "no": 30,
    "prime": "EXP",
    "target": "ちせとま",
    "type": "非単語"
   },
   {
    "no": 31,
    "prime": "チョコレート",
    "target": "げんりょう",
    "type": "関連語"
   },
   {
    "no": 32,
    "prime": "うどん",
    "target": "えっきうせ",
    "type": "非単語"
   },
   {
    "no": 33,
    "prime": "EXP",
    "target": "しゃとげい",
    "type": "非単語"
   },
   {
    "no": 34,
    "prime": "パスタ",
    "target": "ちかてつ",
    "type": "無関連語"
   },
   {
    "no": 35,
    "prime": "EXP",
    "target": "りょせか",
    "type": "非単語"
   },
   {
    "no": 36,
    "prime": "EXP",
    "target": "せくが",
    "type": "非単語"
   },
   {
    "no": 37,
    "prime": "フライドポテト",
    "target": "くるま",
    "type": "無関連語"
   },
   {
    "no": 38,
    "prime": "EXP",
    "target": "ひこうせん",
    "type": "無関連語"
   },
   {
    "no": 39,
    "prime": "EXP",
    "target": "せいげん",
    "type": "関連語"
   },
   {
    "no": 40,
    "prime": "カレーライス",
    "target": "かてりうげ",
    "type": "非単語"
   }
  ],
  "2": [
   {
    "no": 1,
    "prime": "チョコレート",
    "target": "せくが",
    "type": "非単語"
   },
   {
    "no": 2,
    "prime": "クッキー",
    "target": "げんりょう",
    "type": "関連語"
   },
   {
    "no": 3,
    "prime": "EXP",
    "target": "つかげ",
    "type": "非単語"
   },
   {
    "no": 4,
    "prime": "ケーキ",
    "target": "がるこ",
    "type": "非単語"
   },
   {
    "no": 5,
    "prime": "EXP",
    "target": "きかんしゃ",
    "type": "無関連語"
   },
   {
    "no": 6,
    "prime": "フライドポテト",
    "target": "えっきうせ",
    "type": "非単語"
   },
   {
    "no": 7,
    "prime": "カレーライス",
    "target": "きしゃ",
    "type": "無関連語"
   },
   {
    "no": 8,
    "prime": "EXP",
    "target": "やちげ",
    "type": "非単語"
   },
   {
    "no": 9,
    "prime": "中華麺（ラーメン）",
    "target": "りょせか",
    "type": "非単語"
   },
   {
    "no": 10,
    "prime": "EXP",
    "target": "ひこうせん",
    "type": "無関連語"
   },
   {
    "no": 11,
    "prime": "ハンバーガー",
    "target": "がまん",
    "type": "関連語"
   },
   {
    "no": 12,
    "prime": "EXP",
    "target": "がるこ",
    "type": "非単語"
   },
   {
    "no": 13,
    "prime": "EXP",
    "target": "えっきうせ",
    "type": "非単語"
   },
   {
    "no": 14,
    "prime": "うどん",
    "target": "くるま",
    "type": "無関連語"
   },
   {
    "no": 15,
    "prime": "EXP",
    "target": "だいえっと",
    "type": "関連語"
   },
   {
    "no": 16,
    "prime": "EXP",
    "target": "りょせか",
    "type": "非単語"
   },
   {
    "no": 17,
    "prime": "アイスクリーム",
    "target": "つかげ",
    "type": "非単語"
   },
   {
    "no": 18,
    "prime": "フライドチキン",
    "target": "きかんしゃ",
    "type": "無関連語"
   },
   {
    "no": 19,
    "prime": "EXP",
    "target": "ちかてつ",
    "type": "無関連語"
   },
   {
    "no": 20,
    "prime": "焼肉",
    "target": "しゃとげい",
    "type": "非単語"
   },
   {
    "no": 21,
    "prime": "EXP",
    "target": "せくが",
    "type": "非単語"
   },
   {
    "no": 22,
    "prime": "EXP",
    "target": "がまん",
    "type": "関連語"
   },
   {
    "no": 23,
    "prime": "EXP",
    "target": "くるま",
    "type": "無関連語"
   },
   {
    "no": 24,
    "prime": "ごはん",
    "target": "やちげ",
    "type": "非単語"
   },
   {
    "no": 25,
    "prime": "シュークリーム",
    "target": "やせる",
    "type": "関連語"
   },
   {
    "no": 26,
    "prime": "EXP",
    "target": "げんりょう",
    "type": "関連語"
   },
   {
    "no": 27,
    "prime": "EXP",
    "target": "ひょとませ",
    "type": "非単語"
   },
   {
    "no": 28,
    "prime": "プリン",
    "target": "だいえっと",
    "type": "関連語"
   },
   {
    "no": 29,
    "prime": "EXP",
    "target": "ちせとま",
    "type": "非単語"
   },
   {
    "no": 30,
    "prime": "握り寿司",
    "target": "かてりうげ",
    "type": "非単語"
   },
   {
    "no": 31,
    "prime": "EXP",
    "target": "せいげん",
    "type": "関連語"
   },
   {
    "no": 32,
    "prime": "ポテトチップス",
    "target": "ちかてつ",
    "type": "無関連語"
   },
   {
    "no": 33,
    "prime": "おにぎり",
    "target": "ひょとませ",
    "type": "非単語"
   },
   {
    "no": 34,
    "prime": "お好み焼き",
    "target": "ひこうせん",
    "type": "無関連語"
   },
   {
    "no": 35,
    "prime": "EXP",
    "target": "やせる",
    "type": "関連語"
   },
   {
    "no": 36,
    "prime": "EXP",
    "target": "かてりうげ",
    "type": "非単語"
   },
   {
    "no": 37,
    "prime": "丼もの",
    "target": "せいげん",
    "type": "関連語"
   },
   {
    "no": 38,
    "prime": "EXP",
    "target": "きしゃ",
    "type": "無関連語"
   },
   {
    "no": 39,
    "prime": "パスタ",
    "target": "ちせとま",
    "type": "非単語"
   },
   {
    "no": 40,
    "prime": "EXP",
    "target": "しゃとげい",
    "type": "非単語"
   }
  ]
 },
 "2": {
  "1": [
   {
    "no": 1,
    "prime": "クッキー",
    "target": "せくが",
    "type": "非単語"
   },
   {
    "no": 2,
    "prime": "焼肉",
    "target": "きかんしゃ",
    "type": "無関連語"
   },
   {
    "no": 3,
    "prime": "EXP",
    "target": "がるこ",
    "type": "非単語"
   },
   {
    "no": 4,
    "prime": "EXP",
    "target": "やせる",
    "type": "関連語"
   },
   {
    "no": 5,
    "prime": "中華麺（ラーメン）",
    "target": "がまん",
    "type": "関連語"
   },
   {
    "no": 6,
    "prime": "ハンバーガー",
    "target": "りょせか",
    "type": "非単語"
   },
   {
    "no": 7,
    "prime": "フライドチキン",
    "target": "しゃとげい",
    "type": "非単語"
   },
   {
    "no": 8,
    "prime": "EXP",
    "target": "げんりょう",
    "type": "関連語"
   },
   {
    "no": 9,
    "prime": "おにぎり",
    "target": "ひこうせん",
    "type": "無関連語"
   },
   {
    "no": 10,
    "prime": "ポテトチップス",
    "target": "ちせとま",
    "type": "非単語"
   },
   {
    "no": 11,
    "prime": "EXP",
    "target": "きかんしゃ",
    "type": "無関連語"
   },
   {
    "no": 12,
    "prime": "EXP",
    "target": "せいげん",
    "type": "関連語"
   },
   {
    "no": 13,
    "prime": "EXP",
    "target": "だいえっと",
    "type": "関連語"
   },
   {
    "no": 14,
    "prime": "カレーライス",
    "target": "かてりうげ",
    "type": "非単語"
   },
   {
    "no": 15,
    "prime": "EXP",
    "target": "ひこうせん",
    "type": "無関連語"
   },
   {
    "no": 16,
    "prime": "うどん",
    "target": "えっきうせ",
    "type": "非単語"
   },
   {
    "no": 17,
    "prime": "チョコレート",
    "target": "げんりょう",
    "type": "関連語"
   },
   {
    "no": 18,
    "prime": "握り寿司",
    "target": "きしゃ",
    "type": "無関連語"
   },
   {
    "no": 19,
    "prime": "EXP",
    "target": "やちげ",
    "type": "非単語"
   },
   {
    "no": 20,
    "prime": "ごはん",
    "target": "だいえっと",
    "type": "関連語"
   },
   {
    "no": 21,
    "prime": "EXP",
    "target": "ちせとま",
    "type": "非単語"
   },
   {
    "no": 22,
    "prime": "フライドポテト",
    "target": "くるま",
    "type": "無関連語"
   },
   {
    "no": 23,
    "prime": "EXP",
    "target": "りょせか",
    "type": "非単語"
   },
   {
    "no": 24,
    "prime": "お好み焼き",
    "target": "ひょとませ",
    "type": "非単語"
   },
   {
    "no": 25,
    "prime": "ケーキ",
    "target": "やせる",
    "type": "関連語"
   },
   {
    "no": 26,
    "prime": "EXP",
    "target": "かてりうげ",
    "type": "非単語"
   },
   {
    "no": 27,
    "prime": "EXP",
    "target": "しゃとげい",
    "type": "非単語"
   },
   {
    "no": 28,
    "prime": "パスタ",
    "target": "ちかてつ",
    "type": "無関連語"
   },
   {
    "no": 29,
    "prime": "EXP",
    "target": "くるま",
    "type": "無関連語"
   },
   {
    "no": 30,
    "prime": "プリン",
    "target": "やちげ",
    "type": "非単語"
   },
   {
    "no": 31,
    "prime": "EXP",
    "target": "せくが",
    "type": "非単語"
   },
   {
    "no": 32,
    "prime": "EXP",
    "target": "がまん",
    "type": "関連語"
   },
   {
    "no": 33,
    "prime": "EXP",
    "target": "つかげ",
    "type": "非単語"
   },
   {
    "no": 34,
    "prime": "アイスクリーム",
    "target": "せいげん",
    "type": "関連語"
   },
   {
    "no": 35,
    "prime": "EXP",
    "target": "きしゃ",
    "type": "無関連語"
   },
   {
    "no": 36,
    "prime": "EXP",
    "target": "ひょとませ",
    "type": "非単語"
   },
   {
    "no": 37,
    "prime": "シュークリーム",
    "target": "がるこ",
    "type": "非単語"
   },
   {
    "no": 38,
    "prime": "EXP",
    "target": "ちかてつ",
    "type": "無関連語"
   },
   {
    "no": 39,
    "prime": "丼もの",
    "target": "つかげ",
    "type": "非単語"
   },
   {
    "no": 40,
    "prime": "EXP",
    "target": "えっきうせ",
    "type": "非単語"
   }
  ],
  "2": [
   {
    "no": 1,
    "prime": "アイスクリーム",
    "target": "つかげ",
    "type": "非単語"
   },
   {
    "no": 2,
    "prime": "EXP",
    "target": "きしゃ",
    "type": "無関連語"
   },
   {
    "no": 3,
    "prime": "EXP",
    "target": "かてりうげ",
    "type": "非単語"
   },
   {
    "no": 4,
    "prime": "フライドチキン",
    "target": "きかんしゃ",
    "type": "無関連語"
   },
   {
    "no": 5,
    "prime": "EXP",
    "target": "ひこうせん",
    "type": "無関連語"
   },
   {
    "no": 6,
    "prime": "フライドポテト",
    "target": "えっきうせ",
    "type": "非単語"
   },
   {
    "no": 7,
    "prime": "EXP",
    "target": "やちげ",
    "type": "非単語"
   },
   {
    "no": 8,
    "prime": "クッキー",
    "target": "げんりょう",
    "type": "関連語"
   },
   {
    "no": 9,
    "prime": "EXP",
    "target": "ひょとませ",
    "type": "非単語"
   },
   {
    "no": 10,
    "prime": "チョコレート",
    "target": "せくが",
    "type": "非単語"
   },
   {
    "no": 11,
    "prime": "EXP",
    "target": "だいえっと",
    "type": "関連語"
   },
   {
    "no": 12,
    "prime": "カレーライス",
    "target": "きしゃ",
    "type": "無関連語"
   },
   {
    "no": 13,
    "prime": "中華麺（ラーメン）",
    "target": "りょせか",
    "type": "非単語"
   },
   {
    "no": 14,
    "prime": "EXP",
    "target": "ちせとま",
    "type": "非単語"
   },
   {
    "no": 15,
    "prime": "お好み焼き",
    "target": "ひこうせん",
    "type": "無関連語"
   },
   {
    "no": 16,
    "prime": "握り寿司",
    "target": "かてりうげ",
    "type": "非単語"
   },
   {
    "no": 17,
    "prime": "丼もの",
    "target": "せいげん",
    "type": "関連語"
   },
   {
    "no": 18,
    "prime": "EXP",
    "target": "しゃとげい",
    "type": "非単語"
   },
   {
    "no": 19,
    "prime": "ごはん",
    "target": "やちげ",
    "type": "非単語"
   },
   {
    "no": 20,
    "prime": "EXP",
    "target": "やせる",
    "type": "関連語"
   },
   {
    "no": 21,
    "prime": "EXP",
    "target": "りょせか",
    "type": "非単語"
   },
   {
    "no": 22,
    "prime": "EXP",
    "target": "くるま",
    "type": "無関連語"
   },
   {
    "no": 23,
    "prime": "おにぎり",
    "target": "ひょとませ",
    "type": "非単語"
   },
   {
    "no": 24,
    "prime": "パスタ",
    "target": "ちせとま",
    "type": "非単語"
   },
   {
    "no": 25,
    "prime": "ポテトチップス",
    "target": "ちかてつ",
    "type": "無関連語"
   },
   {
    "no": 26,
    "prime": "EXP",
    "target": "げんりょう",
    "type": "関連語"
   },
   {
    "no": 27,
    "prime": "EXP",
    "target": "せくが",
    "type": "非単語"
   },
   {
    "no": 28,
    "prime": "ケーキ",
    "target": "がるこ",
    "type": "非単語"
   },
   {
    "no": 29,
    "prime": "シュークリーム",
    "target": "やせる",
    "type": "関連語"
   },
   {
    "no": 30,
    "prime": "EXP",
    "target": "つかげ",
    "type": "非単語"
   },
   {
    "no": 31,
    "prime": "EXP",
    "target": "きかんしゃ",
    "type": "無関連語"
   },
   {
    "no": 32,
    "prime": "EXP",
    "target": "がまん",
    "type": "関連語"
   },
   {
    "no": 33,
    "prime": "焼肉",
    "target": "しゃとげい",
    "type": "非単語"
   },
   {
    "no": 34,
    "prime": "うどん",
    "target": "くるま",
    "type": "無関連語"
   },
   {
    "no": 35,
    "prime": "EXP",
    "target": "えっきうせ",
    "type": "非単語"
   },
   {
    "no": 36,
    "prime": "EXP",
    "target": "せいげん",
    "type": "関連語"
   },
   {
    "no": 37,
    "prime": "EXP",
    "target": "がるこ",
    "type": "非単語"
   },
   {
    "no": 38,
    "prime": "プリン",
    "target": "だいえっと",
    "type": "関連語"
   },
   {
    "no": 39,
    "prime": "EXP",
    "target": "ちかてつ",
    "type": "無関連語"
   },
   {
    "no": 40,
    "prime": "ハンバーガー",
    "target": "がまん",
    "type": "関連語"
   }
  ]
 }
};
