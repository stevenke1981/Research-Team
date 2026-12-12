/**
 * 台灣暗棋 (Taiwanese Dark Chess / Banqi) - 棋盤狀態與管理
 */

class DarkChessBoard {
    constructor() {
        this.rows = window.DarkChess.BOARD_ROWS;
        this.cols = window.DarkChess.BOARD_COLS;
        this.grid = [];
        this.pieces = [];
        this.unrevealedCount = window.DarkChess.TOTAL_PIECES;
        this.capturedPieces = {
            red: [],
            black: []
        };
        this.init();
    }

    /**
     * 初始化棋盤與 32 顆棋子洗牌
     */
    init() {
        this.grid = Array(this.rows).fill(null).map(() => Array(this.cols).fill(null));
        this.pieces = [];
        this.capturedPieces = { red: [], black: [] };
        this.unrevealedCount = window.DarkChess.TOTAL_PIECES;

        // 生成所有 32 顆棋子
        let pieceId = 0;
        for (const config of window.DarkChess.PIECES_CONFIG) {
            for (let i = 0; i < config.count; i++) {
                this.pieces.push({
                    id: `${config.id}_${i}`,
                    color: config.color,
                    type: config.type,
                    name: config.name,
                    rank: config.rank,
                    value: config.value,
                    isCannon: !!config.isCannon,
                    isRevealed: false,
                    isCaptured: false,
                    r: -1,
                    c: -1
                });
                pieceId++;
            }
        }

        // Fisher-Yates 隨機洗牌
        for (let i = this.pieces.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.pieces[i], this.pieces[j]] = [this.pieces[j], this.pieces[i]];
        }

        // 佈局到 4x8 棋盤
        let idx = 0;
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const piece = this.pieces[idx++];
                piece.r = r;
                piece.c = c;
                this.grid[r][c] = piece;
            }
        }
    }

    /**
     * 翻開指定位置的棋子
     * @param {number} r
     * @param {number} c
     * @returns {Object|null} 翻開的棋子
     */
    flip(r, c) {
        const piece = this.grid[r][c];
        if (!piece || piece.isRevealed) return null;

        piece.isRevealed = true;
        this.unrevealedCount--;
        return piece;
    }

    /**
     * 移動或吃子
     * @param {number} fromR
     * @param {number} fromC
     * @param {number} toR
     * @param {number} toC
     * @returns {Object} { movedPiece, capturedPiece }
     */
    move(fromR, fromC, toR, toC) {
        const piece = this.grid[fromR][fromC];
        const target = this.grid[toR][toC];

        if (!piece || !piece.isRevealed) return null;

        let captured = null;
        if (target !== null) {
            target.isCaptured = true;
            target.r = -1;
            target.c = -1;
            this.capturedPieces[target.color].push(target);
            captured = target;
        }

        this.grid[fromR][fromC] = null;
        this.grid[toR][toC] = piece;
        piece.r = toR;
        piece.c = toC;

        return {
            movedPiece: piece,
            capturedPiece: captured
        };
    }

    /**
     * 取得未翻開棋子池中各種棋子的剩餘數量（供 AI 機率計算）
     * @returns {Object} { red: { K: 1, ... }, black: { k: 1, ... }, total: number }
     */
    getUnrevealedPool() {
        const pool = {
            red: {},
            black: {},
            total: 0
        };

        for (const p of this.pieces) {
            if (!p.isRevealed && !p.isCaptured) {
                pool.total++;
                const colorMap = pool[p.color];
                colorMap[p.type] = (colorMap[p.type] || 0) + 1;
            }
        }

        return pool;
    }

    /**
     * 序列化為純物件（供 localStorage 儲存與深拷貝）
     * @returns {Object}
     */
    serialize() {
        return {
            rows: this.rows,
            cols: this.cols,
            unrevealedCount: this.unrevealedCount,
            capturedPieces: {
                red: this.capturedPieces.red.map(p => ({ ...p })),
                black: this.capturedPieces.black.map(p => ({ ...p }))
            },
            pieces: this.pieces.map(p => ({ ...p }))
        };
    }

    /**
     * 反序列化還原棋盤物件
     * @param {Object} data
     * @returns {DarkChessBoard}
     */
    static deserialize(data) {
        if (!data || !data.pieces) return null;
        const board = new DarkChessBoard();
        board.rows = data.rows || window.DarkChess.BOARD_ROWS;
        board.cols = data.cols || window.DarkChess.BOARD_COLS;
        board.unrevealedCount = typeof data.unrevealedCount === 'number' ? data.unrevealedCount : window.DarkChess.TOTAL_PIECES;
        board.capturedPieces = {
            red: (data.capturedPieces?.red || []).map(p => ({ ...p })),
            black: (data.capturedPieces?.black || []).map(p => ({ ...p }))
        };
        board.pieces = data.pieces.map(p => ({ ...p }));
        board.grid = Array(board.rows).fill(null).map(() => Array(board.cols).fill(null));

        for (const p of board.pieces) {
            if (!p.isCaptured && p.r >= 0 && p.c >= 0 && p.r < board.rows && p.c < board.cols) {
                board.grid[p.r][p.c] = p;
            }
        }

        return board;
    }

    /**
     * 複製當前棋盤狀態（用於 AI 搜尋與回溯）
     * @returns {DarkChessBoard}
     */
    clone() {
        return DarkChessBoard.deserialize(this.serialize());
    }
}

window.DarkChess.Board = DarkChessBoard;
