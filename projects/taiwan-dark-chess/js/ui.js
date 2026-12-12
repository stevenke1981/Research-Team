/**
 * 台灣暗棋 - UI 介面渲染與互動動畫核心
 */

class DarkChessUI {
    constructor() {
        this.boardEl = document.getElementById('chess-board');
        this.aiAvatarEl = document.getElementById('ai-avatar');
        this.aiNameEl = document.getElementById('ai-name');
        this.aiTitleEl = document.getElementById('ai-title');
        this.aiQuoteEl = document.getElementById('ai-quote');
        this.aiStatusEl = document.getElementById('ai-status');

        this.playerColorBadge = document.getElementById('player-color-badge');
        this.aiColorBadge = document.getElementById('ai-color-badge');
        this.turnIndicator = document.getElementById('turn-indicator');
        this.moveCounter = document.getElementById('move-counter');

        this.graveyardRed = document.getElementById('graveyard-red');
        this.graveyardBlack = document.getElementById('graveyard-black');

        this.selectedCell = null;
        this.validMoveHighlights = [];
        this.lastMoveHighlights = [];
    }

    /**
     * 更新 AI 對手資訊卡片
     * @param {string} difficulty
     */
    updateAIOpponent(difficulty) {
        const config = window.DarkChess.AI_DIFFICULTIES[difficulty];
        if (!config) return;

        if (this.aiAvatarEl) this.aiAvatarEl.src = config.avatar;
        if (this.aiNameEl) this.aiNameEl.textContent = config.name;
        if (this.aiTitleEl) this.aiTitleEl.textContent = config.title;
        if (this.aiQuoteEl) this.aiQuoteEl.textContent = `「${config.quotes.start}」`;
    }

    /**
     * 讓 AI 說話
     * @param {string} text
     */
    setAIQuote(text) {
        if (!this.aiQuoteEl) return;
        this.aiQuoteEl.style.opacity = '0';
        setTimeout(() => {
            this.aiQuoteEl.textContent = `「${text}」`;
            this.aiQuoteEl.style.opacity = '1';
        }, 150);
    }

    /**
     * 更新 AI 狀態指示燈
     * @param {string} text
     * @param {boolean} isThinking
     */
    setAIStatus(text, isThinking = false) {
        if (!this.aiStatusEl) return;
        this.aiStatusEl.textContent = text;
        if (isThinking) {
            this.aiStatusEl.classList.add('thinking-pulse');
        } else {
            this.aiStatusEl.classList.remove('thinking-pulse');
        }
    }

    /**
     * 完整渲染 4x8 棋盤
     * @param {DarkChessBoard} board
     * @param {Function} onCellClick
     */
    renderBoard(board, onCellClick) {
        if (!this.boardEl) return;
        this.boardEl.innerHTML = '';

        for (let r = 0; r < board.rows; r++) {
            for (let c = 0; c < board.cols; c++) {
                const cell = document.createElement('div');
                cell.className = 'chess-cell';
                cell.dataset.row = r;
                cell.dataset.col = c;

                const piece = board.grid[r][c];

                if (piece) {
                    const pieceCard = document.createElement('div');
                    pieceCard.className = `piece-card ${piece.color} ${piece.isRevealed ? 'revealed' : 'hidden'}`;
                    pieceCard.dataset.pieceId = piece.id;

                    // 正面（明棋）
                    const pieceFront = document.createElement('div');
                    pieceFront.className = 'piece-face piece-front';
                    pieceFront.innerHTML = `
                        <span class="piece-char">${piece.name}</span>
                        <span class="piece-rank-badge">${this._getRankLabel(piece.rank, piece.isCannon)}</span>
                    `;

                    // 背面（暗棋）
                    const pieceBack = document.createElement('div');
                    pieceBack.className = 'piece-face piece-back';
                    pieceBack.innerHTML = `<div class="dark-pattern"><span>暗</span></div>`;

                    pieceCard.appendChild(pieceFront);
                    pieceCard.appendChild(pieceBack);
                    cell.appendChild(pieceCard);
                }

                cell.addEventListener('click', () => {
                    if (onCellClick) onCellClick(r, c);
                });

                this.boardEl.appendChild(cell);
            }
        }
    }

    _getRankLabel(rank, isCannon) {
        if (isCannon) return '砲';
        switch (rank) {
            case 7: return '極';
            case 6: return '陸';
            case 5: return '伍';
            case 4: return '肆';
            case 3: return '參';
            case 1: return '壹';
            default: return '';
        }
    }

    /**
     * 高亮選取中的棋子
     * @param {number|null} r
     * @param {number|null} c
     */
    highlightSelection(r, c) {
        // 清除舊的選取
        document.querySelectorAll('.chess-cell.selected').forEach(el => el.classList.remove('selected'));

        if (r !== null && c !== null) {
            const cell = document.querySelector(`.chess-cell[data-row="${r}"][data-col="${c}"]`);
            if (cell) cell.classList.add('selected');
        }
    }

    /**
     * 顯示所有合法移動與吃子提示
     * @param {Array<Object>} moves
     */
    showValidMoves(moves) {
        this.clearValidMoves();

        moves.forEach(m => {
            const cell = document.querySelector(`.chess-cell[data-row="${m.to.r}"][data-col="${m.to.c}"]`);
            if (cell) {
                const hint = document.createElement('div');
                if (m.type === 'move') {
                    hint.className = 'move-hint empty-move';
                } else if (m.type === 'capture') {
                    hint.className = m.isCannonJump ? 'move-hint cannon-capture' : 'move-hint direct-capture';
                }
                cell.appendChild(hint);
                this.validMoveHighlights.push(hint);
            }
        });
    }

    /**
     * 清除合法步提示
     */
    clearValidMoves() {
        this.validMoveHighlights.forEach(h => {
            if (h.parentElement) h.parentElement.removeChild(h);
        });
        this.validMoveHighlights = [];
    }

    /**
     * 高亮最後一步的起點與終點
     * @param {Object} from {r, c}
     * @param {Object} to {r, c}
     */
    highlightLastMove(from, to) {
        document.querySelectorAll('.chess-cell.last-move-from, .chess-cell.last-move-to').forEach(el => {
            el.classList.remove('last-move-from', 'last-move-to');
        });

        if (from) {
            const fromCell = document.querySelector(`.chess-cell[data-row="${from.r}"][data-col="${from.c}"]`);
            if (fromCell) fromCell.classList.add('last-move-from');
        }
        if (to) {
            const toCell = document.querySelector(`.chess-cell[data-row="${to.r}"][data-col="${to.c}"]`);
            if (toCell) toCell.classList.add('last-move-to');
        }
    }

    /**
     * 翻牌動畫效果
     * @param {number} r
     * @param {number} c
     * @param {Object} piece
     */
    animateFlip(r, c, piece) {
        const cell = document.querySelector(`.chess-cell[data-row="${r}"][data-col="${c}"]`);
        if (!cell) return;

        const pieceCard = cell.querySelector('.piece-card');
        if (pieceCard) {
            pieceCard.classList.add('flipping-anim');
            setTimeout(() => {
                pieceCard.classList.remove('hidden');
                pieceCard.classList.add('revealed');
            }, 200);
            setTimeout(() => {
                pieceCard.classList.remove('flipping-anim');
            }, 420);
        }
    }

    /**
     * 移動/吃子動畫
     * @param {Object} from {r, c}
     * @param {Object} to {r, c}
     * @param {boolean} isCapture
     */
    async animateMove(from, to, isCapture = false) {
        const fromCell = document.querySelector(`.chess-cell[data-row="${from.r}"][data-col="${from.c}"]`);
        const toCell = document.querySelector(`.chess-cell[data-row="${to.r}"][data-col="${to.c}"]`);
        if (!fromCell || !toCell) return;

        const pieceCard = fromCell.querySelector('.piece-card');
        if (!pieceCard) return;

        // 計算距離
        const fromRect = fromCell.getBoundingClientRect();
        const toRect = toCell.getBoundingClientRect();
        const dx = toRect.left - fromRect.left;
        const dy = toRect.top - fromRect.top;

        pieceCard.style.transition = 'transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)';
        pieceCard.style.transform = `translate(${dx}px, ${dy}px) scale(1.08)`;
        pieceCard.style.zIndex = '50';

        if (isCapture) {
            const targetPiece = toCell.querySelector('.piece-card');
            if (targetPiece) {
                targetPiece.classList.add('captured-shake');
            }
        }

        await new Promise(r => setTimeout(r, 260));
    }

    /**
     * 更新陣亡墓地棋子顯示
     * @param {Object} capturedPieces { red: [], black: [] }
     */
    updateGraveyard(capturedPieces) {
        if (!this.graveyardRed || !this.graveyardBlack) return;

        const renderList = (container, list, colorClass) => {
            container.innerHTML = '';
            // 依 rank 降序排列
            const sorted = [...list].sort((a, b) => b.rank - a.rank);
            sorted.forEach(p => {
                const el = document.createElement('div');
                el.className = `graveyard-chip ${colorClass}`;
                el.textContent = p.name;
                container.appendChild(el);
            });
        };

        renderList(this.graveyardRed, capturedPieces.red, 'red');
        renderList(this.graveyardBlack, capturedPieces.black, 'black');
    }

    /**
     * 更新雙方代表陣營顏色與回合標記
     * @param {string|null} playerColor
     * @param {string|null} aiColor
     * @param {string} currentTurn 'player' | 'ai'
     */
    updateTurnInfo(playerColor, aiColor, currentTurn, moveCount) {
        if (this.playerColorBadge) {
            if (playerColor) {
                this.playerColorBadge.textContent = playerColor === 'red' ? '執紅（先手）' : '執黑（後手）';
                this.playerColorBadge.className = `color-badge ${playerColor}`;
            } else {
                this.playerColorBadge.textContent = '未定（翻牌決定）';
                this.playerColorBadge.className = 'color-badge neutral';
            }
        }

        if (this.aiColorBadge) {
            if (aiColor) {
                this.aiColorBadge.textContent = aiColor === 'red' ? '執紅' : '執黑';
                this.aiColorBadge.className = `color-badge ${aiColor}`;
            } else {
                this.aiColorBadge.textContent = '未定';
                this.aiColorBadge.className = 'color-badge neutral';
            }
        }

        if (this.turnIndicator) {
            if (currentTurn === 'player') {
                this.turnIndicator.innerHTML = `<span class="turn-dot player"></span> 輪到玩家行動`;
                this.turnIndicator.className = 'turn-indicator player-active';
            } else {
                this.turnIndicator.innerHTML = `<span class="turn-dot ai"></span> 對手思考中…`;
                this.turnIndicator.className = 'turn-indicator ai-active';
            }
        }

        if (this.moveCounter) {
            this.moveCounter.textContent = `第 ${moveCount} 手`;
        }
    }

    /**
     * 彈出戰報 / 提示通知 Toast
     * @param {string} message
     * @param {'info'|'capture'|'alert'|'win'} type
     */
    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;

        container.appendChild(toast);
        setTimeout(() => {
            toast.classList.add('show');
        }, 10);

        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                if (toast.parentElement) toast.parentElement.removeChild(toast);
            }, 300);
        }, 2200);
    }
}

window.DarkChess.UI = new DarkChessUI();
