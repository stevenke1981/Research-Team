/**
 * 台灣暗棋 (Taiwanese Dark Chess / Banqi) - 規則判定核心
 */

class DarkChessRules {
    /**
     * 判定一般棋子（非炮/包）是否可吃目標棋子
     * @param {Object} attacker 攻擊方棋子
     * @param {Object} target 防守方棋子
     * @returns {boolean}
     */
    static canDirectCapture(attacker, target) {
        if (!attacker || !target) return false;
        if (!attacker.isRevealed || !target.isRevealed) return false;
        if (attacker.color === target.color) return false;

        // 炮/包 不能直接吃鄰近棋子，必須跳吃（炮架）
        if (attacker.isCannon) return false;

        // 台灣暗棋階級規則：
        // 帥/將 (7) > 仕/士 (6) > 相/象 (5) > 俥/車 (4) > 傌/馬 (3) > 炮/包 (2) > 兵/卒 (1)
        // 特例：
        // 1. 兵/卒 (1) 可吃 帥/將 (7)，但不能吃 2~6 階棋子。
        // 2. 帥/將 (7) 可吃 2~7 階棋子，但「不可」吃 兵/卒 (1)。
        // 3. 同階可互吃。

        if (attacker.rank === 7) {
            // 帥/將 不能吃 兵/卒 (rank 1)
            return target.rank >= 2 && target.rank <= 7;
        }

        if (attacker.rank === 1) {
            // 兵/卒 能吃 帥/將 (rank 7) 或 同樣為 兵/卒 (rank 1)
            return target.rank === 7 || target.rank === 1;
        }

        // 其餘一般棋子：位階大於等於目標即可吃
        return attacker.rank >= target.rank;
    }

    /**
     * 取得特定座標棋子的所有合法走法與吃子法
     * @param {Array<Array<Object|null>>} board 4x8 棋盤
     * @param {number} r 橫列 (0~3)
     * @param {number} c 直欄 (0~7)
     * @returns {Array<Object>} 合法動作陣列
     */
    static getValidMoves(board, r, c) {
        const piece = board[r][c];
        if (!piece || !piece.isRevealed) return [];

        const moves = [];
        const directions = [
            { dr: -1, dc: 0 }, // 上
            { dr: 1, dc: 0 },  // 下
            { dr: 0, dc: -1 }, // 左
            { dr: 0, dc: 1 }   // 右
        ];

        if (piece.isCannon) {
            // ================= 炮 / 包 走法 =================
            // 1. 移動：鄰近一格且為空格
            for (const d of directions) {
                const nr = r + d.dr;
                const nc = c + d.dc;
                if (this.isInBounds(nr, nc) && board[nr][nc] === null) {
                    moves.push({
                        type: 'move',
                        from: { r, c },
                        to: { r: nr, c: nc },
                        piece: piece,
                        target: null
                    });
                }
            }

            // 2. 跳吃（隔一子吃子）：直線任意距離，中間剛好夾一顆棋子（炮架，無論明暗、敵我）
            for (const d of directions) {
                let currR = r + d.dr;
                let currC = c + d.dc;
                let screenFound = false;

                while (this.isInBounds(currR, currC)) {
                    const currentSpot = board[currR][currC];
                    if (currentSpot !== null) {
                        if (!screenFound) {
                            // 找到第一個棋子，作為炮架（跳板）
                            screenFound = true;
                        } else {
                            // 找到第二個棋子，此為目標
                            if (currentSpot.isRevealed && currentSpot.color !== piece.color) {
                                // 炮可跳吃任何已翻開的敵方棋子（無階級限制）
                                moves.push({
                                    type: 'capture',
                                    from: { r, c },
                                    to: { r: currR, c: currC },
                                    piece: piece,
                                    target: currentSpot,
                                    isCannonJump: true
                                });
                            }
                            // 遇到第二顆棋子後即停止該方向的搜尋
                            break;
                        }
                    }
                    currR += d.dr;
                    currC += d.dc;
                }
            }
        } else {
            // ================= 一般棋子走法 =================
            // 上下左右走一步
            for (const d of directions) {
                const nr = r + d.dr;
                const nc = c + d.dc;

                if (!this.isInBounds(nr, nc)) continue;

                const target = board[nr][nc];

                if (target === null) {
                    // 空格：可以移動
                    moves.push({
                        type: 'move',
                        from: { r, c },
                        to: { r: nr, c: nc },
                        piece: piece,
                        target: null
                    });
                } else if (target.isRevealed && this.canDirectCapture(piece, target)) {
                    // 已翻開的敵方棋子，且符合階級吃子規則
                    moves.push({
                        type: 'capture',
                        from: { r, c },
                        to: { r: nr, c: nc },
                        piece: piece,
                        target: target,
                        isCannonJump: false
                    });
                }
            }
        }

        return moves;
    }

    /**
     * 檢查座標是否在棋盤內
     * @param {number} r
     * @param {number} c
     * @returns {boolean}
     */
    static isInBounds(r, c) {
        return r >= 0 && r < window.DarkChess.BOARD_ROWS && c >= 0 && c < window.DarkChess.BOARD_COLS;
    }

    /**
     * 取得棋盤上所有可翻開的位置
     * @param {Array<Array<Object|null>>} board
     * @returns {Array<Object>}
     */
    static getFlips(board) {
        const flips = [];
        for (let r = 0; r < window.DarkChess.BOARD_ROWS; r++) {
            for (let c = 0; c < window.DarkChess.BOARD_COLS; c++) {
                const p = board[r][c];
                if (p !== null && !p.isRevealed) {
                    flips.push({
                        type: 'flip',
                        from: { r, c },
                        to: { r, c },
                        piece: p
                    });
                }
            }
        }
        return flips;
    }

    /**
     * 取得指定陣營的所有合法操作（移動 + 吃子 + 若可翻棋則包含翻棋）
     * @param {Array<Array<Object|null>>} board
     * @param {string|null} color 當前陣營 ('red' | 'black' | null)
     * @returns {Array<Object>}
     */
    static getAllValidActions(board, color) {
        const actions = [];

        // 1. 所有可翻的棋子
        const flips = this.getFlips(board);
        actions.push(...flips);

        // 2. 若顏色已確定，獲取該陣營所有已翻開棋子的移動與吃子
        if (color) {
            for (let r = 0; r < window.DarkChess.BOARD_ROWS; r++) {
                for (let c = 0; c < window.DarkChess.BOARD_COLS; c++) {
                    const piece = board[r][c];
                    if (piece && piece.isRevealed && piece.color === color) {
                        const pieceMoves = this.getValidMoves(board, r, c);
                        actions.push(...pieceMoves);
                    }
                }
            }
        }

        return actions;
    }

    /**
     * 檢查遊戲是否結束
     * @param {Array<Array<Object|null>>} board
     * @param {string|null} playerColor
     * @param {string|null} aiColor
     * @returns {Object|null} { winner: 'red'|'black'|'draw', reason: string } 或 null
     */
    static checkGameOver(board, playerColor, aiColor) {
        if (!playerColor || !aiColor) return null;

        let redRevealed = 0;
        let blackRevealed = 0;
        let unrevealedCount = 0;

        let redMoves = 0;
        let blackMoves = 0;

        for (let r = 0; r < window.DarkChess.BOARD_ROWS; r++) {
            for (let c = 0; c < window.DarkChess.BOARD_COLS; c++) {
                const p = board[r][c];
                if (p === null) continue;
                if (!p.isRevealed) {
                    unrevealedCount++;
                } else if (p.color === window.DarkChess.COLOR.RED) {
                    redRevealed++;
                    redMoves += this.getValidMoves(board, r, c).length;
                } else if (p.color === window.DarkChess.COLOR.BLACK) {
                    blackRevealed++;
                    blackMoves += this.getValidMoves(board, r, c).length;
                }
            }
        }

        // 若還有未翻開的棋子，則除非有一方完全被消滅且未翻子中已無該方棋子，遊戲繼續
        if (unrevealedCount === 0) {
            if (redRevealed === 0) {
                return { winner: window.DarkChess.COLOR.BLACK, reason: '黑方吃光所有紅子！' };
            }
            if (blackRevealed === 0) {
                return { winner: window.DarkChess.COLOR.RED, reason: '紅方吃光所有黑子！' };
            }
            if (redMoves === 0 && blackMoves === 0) {
                return { winner: 'draw', reason: '雙方皆無子可動，和棋！' };
            }
            if (redMoves === 0) {
                return { winner: window.DarkChess.COLOR.BLACK, reason: '紅方無路可走（困斃）！' };
            }
            if (blackMoves === 0) {
                return { winner: window.DarkChess.COLOR.RED, reason: '黑方無路可走（困斃）！' };
            }
        }

        return null;
    }
}

window.DarkChess.Rules = DarkChessRules;
