/**
 * 台灣暗棋 - 高強度多難度 AI 決策引擎 (專業優化版)
 */

class DarkChessAI {
    /**
     * 根據所選難度計算最佳步法
     * @param {DarkChessBoard} board 當前棋盤
     * @param {string} difficulty 'easy' | 'medium' | 'hard'
     * @param {string|null} aiColor AI 陣營顏色 ('red' | 'black' | null)
     * @param {string|null} humanColor 玩家顏色
     * @returns {Promise<Object>} { type: 'move'|'capture'|'flip', from: {r, c}, to: {r, c} }
     */
    static async getBestAction(board, difficulty, aiColor, humanColor) {
        const delay = difficulty === 'easy' ? 350 : (difficulty === 'medium' ? 500 : 700);
        await new Promise(r => setTimeout(r, delay));

        // 1. 開局第一手：隨機翻開中心四格或好位置
        if (!aiColor) {
            const flips = DarkChessRules.getFlips(board.grid);
            if (flips.length === 0) return null;
            flips.sort((a, b) => {
                const distA = Math.abs(a.from.r - 1.5) + Math.abs(a.from.c - 3.5);
                const distB = Math.abs(b.from.r - 1.5) + Math.abs(b.from.c - 3.5);
                return distA - distB + (Math.random() * 2 - 1);
            });
            return flips[0];
        }

        const validMoves = [];
        for (let r = 0; r < board.rows; r++) {
            for (let c = 0; c < board.cols; c++) {
                const piece = board.grid[r][c];
                if (piece && piece.isRevealed && piece.color === aiColor) {
                    const moves = DarkChessRules.getValidMoves(board.grid, r, c);
                    validMoves.push(...moves);
                }
            }
        }
        const flips = DarkChessRules.getFlips(board.grid);

        // 若無任何明棋合法步，只能翻棋
        if (validMoves.length === 0) {
            return this._getBestFlip(board, flips, aiColor, humanColor, difficulty);
        }

        // 依難度執行
        if (difficulty === 'easy') {
            return this._getEasyAction(board, validMoves, flips, aiColor, humanColor);
        } else if (difficulty === 'medium') {
            return this._getAdvancedAction(board, validMoves, flips, aiColor, humanColor, 3);
        } else {
            return this._getAdvancedAction(board, validMoves, flips, aiColor, humanColor, 5);
        }
    }

    /**
     * 初階 AI (小沙彌)：休閒對局，偶有破綻
     */
    static _getEasyAction(board, validMoves, flips, aiColor, humanColor) {
        const captures = validMoves.filter(m => m.type === 'capture');
        if (captures.length > 0 && Math.random() < 0.7) {
            captures.sort((a, b) => (b.target ? b.target.value : 0) - (a.target ? a.target.value : 0));
            return captures[0];
        }

        if (flips.length > 0 && (validMoves.length === 0 || Math.random() < 0.45)) {
            return flips[Math.floor(Math.random() * flips.length)];
        }

        return validMoves[Math.floor(Math.random() * validMoves.length)];
    }

    /**
     * 檢查指定座標 (r, c) 是否正受敵方威脅（包含相鄰大子吃與直線砲架跳吃）
     */
    static isUnderThreat(board, r, c, friendlyColor) {
        const piece = board.grid[r][c];
        if (!piece || !piece.isRevealed) return null;

        const enemyColor = friendlyColor === window.DarkChess.COLOR.RED ? window.DarkChess.COLOR.BLACK : window.DarkChess.COLOR.RED;

        // 1. 相鄰直接吃子威脅
        const dirs = [{ dr: -1, dc: 0 }, { dr: 1, dc: 0 }, { dr: 0, dc: -1 }, { dr: 0, dc: 1 }];
        for (const d of dirs) {
            const nr = r + d.dr;
            const nc = c + d.dc;
            if (DarkChessRules.isInBounds(nr, nc)) {
                const neighbor = board.grid[nr][nc];
                if (neighbor && neighbor.isRevealed && neighbor.color === enemyColor) {
                    if (DarkChessRules.canDirectCapture(neighbor, piece)) {
                        return { attacker: neighbor, from: { r: nr, c: nc }, isCannon: false };
                    }
                }
            }
        }

        // 2. 砲架直線跳吃威脅
        for (const d of dirs) {
            let currR = r + d.dr;
            let currC = c + d.dc;
            let screenFound = false;

            while (DarkChessRules.isInBounds(currR, currC)) {
                const spot = board.grid[currR][currC];
                if (spot !== null) {
                    if (!screenFound) {
                        screenFound = true; // 遇到第一個子（炮架）
                    } else {
                        // 遇到第二個子：若是敵方砲/包，則我方受到跳吃威脅！
                        if (spot.isRevealed && spot.color === enemyColor && spot.isCannon) {
                            return { attacker: spot, from: { r: currR, c: currC }, isCannon: true };
                        }
                        break;
                    }
                }
                currR += d.dr;
                currC += d.dc;
            }
        }

        return null;
    }

    /**
     * 進階與大師級 AI 決策核心 (中等 / 困難)
     */
    static _getAdvancedAction(board, validMoves, flips, aiColor, humanColor, searchDepth) {
        // 1. 戰術緊急防禦：檢查己方高價值棋子 (帥/將、仕/士、俥/車、炮/包) 是否正處於生命危險中
        const endangeredPieces = [];
        for (let r = 0; r < board.rows; r++) {
            for (let c = 0; c < board.cols; c++) {
                const p = board.grid[r][c];
                if (p && p.isRevealed && p.color === aiColor && p.value >= 300) {
                    const threat = this.isUnderThreat(board, r, c, aiColor);
                    if (threat) {
                        endangeredPieces.push({ piece: p, r, c, threat });
                    }
                }
            }
        }

        // 若有大子瀕死，優先尋找逃生、反吃或同歸於盡
        if (endangeredPieces.length > 0) {
            endangeredPieces.sort((a, b) => b.piece.value - a.piece.value);
            const mostValuable = endangeredPieces[0];

            // 尋找該棋子的合法走法中，能安全逃生或反吃威脅者的步法
            const escapeMoves = validMoves.filter(m => m.from.r === mostValuable.r && m.from.c === mostValuable.c);
            const safeEscapes = [];

            for (const move of escapeMoves) {
                const cloned = board.clone();
                cloned.move(move.from.r, move.from.c, move.to.r, move.to.c);
                const stillThreatened = this.isUnderThreat(cloned, move.to.r, move.to.c, aiColor);
                if (!stillThreatened) {
                    safeEscapes.push({ move, priority: move.type === 'capture' ? 2000 : 1500 });
                }
            }

            if (safeEscapes.length > 0) {
                safeEscapes.sort((a, b) => b.priority - a.priority);
                return safeEscapes[0].move;
            }
        }

        // 2. 戰術吃子評估 (無風險大吃、高價值交換)
        const captures = validMoves.filter(m => m.type === 'capture');
        if (captures.length > 0) {
            const evaluatedCaptures = [];
            for (const cap of captures) {
                const cloned = board.clone();
                cloned.move(cap.from.r, cap.from.c, cap.to.r, cap.to.c);
                const isCounterAttacked = this.isUnderThreat(cloned, cap.to.r, cap.to.c, aiColor);

                const victimVal = cap.target ? cap.target.value : 0;
                const attackerVal = cap.piece.value;

                let score = victimVal * 2;
                if (isCounterAttacked) {
                    // 若吃了會被反吃，計算淨賺價值 (淨賺 > 0 才換)
                    score = (victimVal - attackerVal * 1.1);
                }

                evaluatedCaptures.push({ move: cap, score });
            }

            evaluatedCaptures.sort((a, b) => b.score - a.score);
            if (evaluatedCaptures[0].score > 100) {
                return evaluatedCaptures[0].move;
            }
        }

        // 3. Minimax + Alpha-Beta 深度搜尋
        let bestAction = null;
        let bestScore = -Infinity;
        const alpha = -Infinity;
        const beta = Infinity;

        // 候選走步過濾：排除「自投羅網」的自殺送死步
        const safeCandidates = [];
        for (const move of validMoves) {
            const cloned = board.clone();
            cloned.move(move.from.r, move.from.c, move.to.r, move.to.c);
            const isSuicide = this.isUnderThreat(cloned, move.to.r, move.to.c, aiColor);

            let baseScore = 0;
            if (move.type === 'capture') {
                baseScore += 500 + (move.target ? move.target.value : 0);
            }
            if (isSuicide && move.type === 'move') {
                baseScore -= move.piece.value * 2; // 白送自殺扣大分
            }

            safeCandidates.push({ action: move, baseScore });
        }

        // 評估翻棋
        if (flips.length > 0) {
            const bestFlip = this._getBestFlip(board, flips, aiColor, humanColor, 'hard');
            if (bestFlip) {
                const flipEV = this._evaluateFlipScore(board, bestFlip, aiColor, humanColor);
                safeCandidates.push({ action: bestFlip, baseScore: flipEV });
            }
        }

        safeCandidates.sort((a, b) => b.baseScore - a.baseScore);

        for (const candidate of safeCandidates) {
            const action = candidate.action;

            if (action.type === 'flip') {
                const score = candidate.baseScore;
                if (score > bestScore) {
                    bestScore = score;
                    bestAction = action;
                }
            } else {
                const clonedBoard = board.clone();
                clonedBoard.move(action.from.r, action.from.c, action.to.r, action.to.c);
                const score = this._minimax(clonedBoard, searchDepth - 1, false, alpha, beta, aiColor, humanColor);

                if (score > bestScore) {
                    bestScore = score;
                    bestAction = action;
                }
            }
        }

        return bestAction || validMoves[0] || flips[0] || null;
    }

    /**
     * 評估盤面總分
     */
    static evaluateBoard(board, aiColor, humanColor) {
        let score = 0;
        const aiPieces = [];
        const humanPieces = [];

        for (let r = 0; r < board.rows; r++) {
            for (let c = 0; c < board.cols; c++) {
                const p = board.grid[r][c];
                if (!p || !p.isRevealed) continue;

                let val = p.value;

                // 兵/卒 特殊加權：若敵方帥/將仍存活，兵/卒 具備刺殺價值
                if (p.rank === 1) {
                    val += 180;
                }

                if (p.color === aiColor) {
                    score += val;
                    aiPieces.push(p);
                } else {
                    score -= val;
                    humanPieces.push(p);
                }
            }
        }

        // 威脅懲罰
        for (const p of aiPieces) {
            const threat = this.isUnderThreat(board, p.r, p.c, aiColor);
            if (threat) {
                score -= p.value * 0.85; // 受到威脅扣重分
            }
            if (p.isCannon) {
                const cannonCaptures = DarkChessRules.getValidMoves(board.grid, p.r, p.c).filter(m => m.type === 'capture');
                if (cannonCaptures.length > 0) {
                    score += 280; // 砲已瞄準敵方
                }
            }
        }

        for (const p of humanPieces) {
            const threat = this.isUnderThreat(board, p.r, p.c, humanColor);
            if (threat) {
                score += p.value * 0.75; // 敵方受我威脅加分
            }
        }

        return score;
    }

    /**
     * 翻棋期望值計算
     */
    static _evaluateFlipScore(board, flipAction, aiColor, humanColor) {
        const pool = board.getUnrevealedPool();
        if (pool.total === 0) return 0;

        let expectedValue = 0;
        const { r, c } = flipAction.from;

        for (const config of window.DarkChess.PIECES_CONFIG) {
            const count = pool[config.color][config.type] || 0;
            if (count === 0) continue;

            const prob = count / pool.total;
            const pieceValue = config.value;

            if (config.color === aiColor) {
                expectedValue += prob * (pieceValue * 0.7);
            } else {
                // 檢查翻出敵子是否會直接被相鄰己方大子吃掉
                let safeForUs = false;
                const dirs = [{ dr: -1, dc: 0 }, { dr: 1, dc: 0 }, { dr: 0, dc: -1 }, { dr: 0, dc: 1 }];
                for (const d of dirs) {
                    const nr = r + d.dr;
                    const nc = c + d.dc;
                    if (DarkChessRules.isInBounds(nr, nc)) {
                        const neighbor = board.grid[nr][nc];
                        if (neighbor && neighbor.isRevealed && neighbor.color === aiColor) {
                            if (DarkChessRules.canDirectCapture(neighbor, config)) {
                                safeForUs = true;
                            }
                        }
                    }
                }

                if (safeForUs) {
                    expectedValue += prob * (pieceValue * 0.4);
                } else {
                    expectedValue -= prob * (pieceValue * 0.8);
                }
            }
        }

        return expectedValue;
    }

    static _getBestFlip(board, flips, aiColor, humanColor, difficulty) {
        if (flips.length === 0) return null;
        if (difficulty === 'easy') {
            return flips[Math.floor(Math.random() * flips.length)];
        }

        let bestFlip = flips[0];
        let bestScore = -Infinity;

        for (const flip of flips) {
            const score = this._evaluateFlipScore(board, flip, aiColor, humanColor) + (Math.random() * 10 - 5);
            if (score > bestScore) {
                bestScore = score;
                bestFlip = flip;
            }
        }

        return bestFlip;
    }

    static _minimax(board, depth, isMaximizing, alpha, beta, aiColor, humanColor) {
        if (depth === 0) {
            return this.evaluateBoard(board, aiColor, humanColor);
        }

        const currentColor = isMaximizing ? aiColor : humanColor;
        const moves = [];

        for (let r = 0; r < board.rows; r++) {
            for (let c = 0; c < board.cols; c++) {
                const p = board.grid[r][c];
                if (p && p.isRevealed && p.color === currentColor) {
                    moves.push(...DarkChessRules.getValidMoves(board.grid, r, c));
                }
            }
        }

        if (moves.length === 0) {
            return isMaximizing ? -2500 : 2500;
        }

        moves.sort((a, b) => {
            const valA = a.type === 'capture' ? (a.target ? a.target.value : 0) : 0;
            const valB = b.type === 'capture' ? (b.target ? b.target.value : 0) : 0;
            return valB - valA;
        });

        if (isMaximizing) {
            let maxEval = -Infinity;
            for (const move of moves) {
                const cloned = board.clone();
                cloned.move(move.from.r, move.from.c, move.to.r, move.to.c);
                const evalScore = this._minimax(cloned, depth - 1, false, alpha, beta, aiColor, humanColor);
                maxEval = Math.max(maxEval, evalScore);
                alpha = Math.max(alpha, evalScore);
                if (beta <= alpha) break;
            }
            return maxEval;
        } else {
            let minEval = Infinity;
            for (const move of moves) {
                const cloned = board.clone();
                cloned.move(move.from.r, move.from.c, move.to.r, move.to.c);
                const evalScore = this._minimax(cloned, depth - 1, true, alpha, beta, aiColor, humanColor);
                minEval = Math.min(minEval, evalScore);
                beta = Math.min(beta, evalScore);
                if (beta <= alpha) break;
            }
            return minEval;
        }
    }
}

window.DarkChess.AI = DarkChessAI;
