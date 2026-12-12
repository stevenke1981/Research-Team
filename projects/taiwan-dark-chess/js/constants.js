/**
 * 台灣暗棋 (Taiwanese Dark Chess / Banqi) - 遊戲常數與配置
 */

const BOARD_ROWS = 4;
const BOARD_COLS = 8;
const TOTAL_PIECES = 32;

// 陣營定義
const COLOR = {
    RED: 'red',
    BLACK: 'black'
};

// 棋子定義 (紅方 / 黑方)
const PIECES_CONFIG = [
    // 紅方 (16顆)
    { id: 'R_K1', color: COLOR.RED, type: 'K', name: '帥', rank: 7, value: 950, count: 1 },
    { id: 'R_A1', color: COLOR.RED, type: 'A', name: '仕', rank: 6, value: 460, count: 2 },
    { id: 'R_E1', color: COLOR.RED, type: 'E', name: '相', rank: 5, value: 270, count: 2 },
    { id: 'R_R1', color: COLOR.RED, type: 'R', name: '俥', rank: 4, value: 520, count: 2 },
    { id: 'R_H1', color: COLOR.RED, type: 'H', name: '傌', rank: 3, value: 320, count: 2 },
    { id: 'R_C1', color: COLOR.RED, type: 'C', name: '炮', rank: 2, value: 680, count: 2, isCannon: true },
    { id: 'R_P1', color: COLOR.RED, type: 'P', name: '兵', rank: 1, value: 190, count: 5 },

    // 黑方 (16顆)
    { id: 'B_K1', color: COLOR.BLACK, type: 'k', name: '將', rank: 7, value: 950, count: 1 },
    { id: 'B_A1', color: COLOR.BLACK, type: 'a', name: '士', rank: 6, value: 460, count: 2 },
    { id: 'B_E1', color: COLOR.BLACK, type: 'e', name: '象', rank: 5, value: 270, count: 2 },
    { id: 'B_R1', color: COLOR.BLACK, type: 'r', name: '車', rank: 4, value: 520, count: 2 },
    { id: 'B_H1', color: COLOR.BLACK, type: 'h', name: '馬', rank: 3, value: 320, count: 2 },
    { id: 'B_C1', color: COLOR.BLACK, type: 'c', name: '包', rank: 2, value: 680, count: 2, isCannon: true },
    { id: 'B_P1', color: COLOR.BLACK, type: 'p', name: '卒', rank: 1, value: 190, count: 5 }
];

// AI 難度等級設定
const AI_DIFFICULTIES = {
    easy: {
        id: 'easy',
        name: '小沙彌',
        title: '初學棋童',
        avatar: 'assets/images/avatar_novice.jpg',
        depth: 1,
        randomness: 0.35,
        quotes: {
            start: '阿彌陀佛，小僧才剛學棋，請施主多多指教！',
            thinking: '這一步…師父好像教過…',
            goodMove: '施主這一步真厲害！',
            flipGood: '哇！翻到好棋了！',
            win: '承讓承讓，小僧僥倖勝了一局！',
            lose: '施主棋藝精湛，小僧受教了！'
        }
    },
    medium: {
        id: 'medium',
        name: '折扇策士',
        title: '書院棋客',
        avatar: 'assets/images/avatar_expert.jpg',
        depth: 3,
        randomness: 0.1,
        quotes: {
            start: '棋盤如戰場，在下今日便與閣下切磋幾局！',
            thinking: '佈局當觀全域，容在下深思…',
            goodMove: '妙哉！閣下此著頗有深意。',
            flipGood: '此乃天助我也！',
            win: '承讓了，閣下的佈局亦相當精彩！',
            lose: '技不如人，甘拜下風！'
        }
    },
    hard: {
        id: 'hard',
        name: '國手宗師',
        title: '九段仙長',
        avatar: 'assets/images/avatar_master.jpg',
        depth: 4,
        randomness: 0.0,
        quotes: {
            start: '陰陽互轉，暗藏乾坤。且讓老夫見識你的手段。',
            thinking: '步步為營，萬法歸一…',
            goodMove: '能破此局者，當世少有。',
            flipGood: '運籌帷幄，皆在算中。',
            win: '世事如棋，乾坤莫測。承讓！',
            lose: '後生可畏！此局老夫心服口服！'
        }
    }
};

window.DarkChess = window.DarkChess || {};
window.DarkChess.BOARD_ROWS = BOARD_ROWS;
window.DarkChess.BOARD_COLS = BOARD_COLS;
window.DarkChess.TOTAL_PIECES = TOTAL_PIECES;
window.DarkChess.COLOR = COLOR;
window.DarkChess.PIECES_CONFIG = PIECES_CONFIG;
window.DarkChess.AI_DIFFICULTIES = AI_DIFFICULTIES;
