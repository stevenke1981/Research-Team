/**
 * 台灣暗棋 - 遊戲核心控制器與狀態機 (支援自動存檔、重整恢復、持久化防丟失)
 */

class DarkChessGame {
    constructor() {
        this.board = new window.DarkChess.Board();
        this.ui = window.DarkChess.UI;
        this.audio = window.DarkChess.Audio;
        this.ai = window.DarkChess.AI;

        this.difficulty = this._loadSavedDifficulty(); // 'easy' | 'medium' | 'hard'
        this.gameMode = 'ai'; // 'ai' | 'pvp'

        this.playerColor = null; // 'red' | 'black' | null (開局由首翻決定)
        this.aiColor = null;
        this.currentTurn = 'player'; // 'player' | 'ai'

        this.moveCount = 1;
        this.history = []; // 供悔棋與覆盤使用
        this.isProcessing = false;
        this.isGameOver = false;

        this.stats = this._loadStats();
    }

    init() {
        this.bindEvents();
        this._initPreferences();

        // 嘗試從 localStorage 恢復進行中的棋局
        const resumed = this.loadSavedGame();
        if (!resumed) {
            this.newGame(true);
        }
    }

    /**
     * 讀取並套用持久化的使用者偏好（主題、音效、難度）
     */
    _initPreferences() {
        // 1. 主題恢復
        const savedTheme = localStorage.getItem('taiwan_dark_chess_theme') || 'wood';
        document.body.dataset.theme = savedTheme;
        document.querySelectorAll('.theme-btn, .theme-card-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.theme === savedTheme);
        });

        // 2. 音效恢復
        const soundPref = localStorage.getItem('taiwan_dark_chess_sound');
        const soundBtn = document.getElementById('btn-sound-toggle');
        if (soundPref === 'muted') {
            this.audio.enabled = false;
            if (soundBtn) {
                soundBtn.innerHTML = '🔇';
                soundBtn.classList.add('muted');
            }
        }

        // 3. 難度按鈕樣式恢復
        document.querySelectorAll('.difficulty-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.difficulty === this.difficulty);
        });
    }

    _loadSavedDifficulty() {
        const saved = localStorage.getItem('taiwan_dark_chess_difficulty');
        return (saved && window.DarkChess.AI_DIFFICULTIES[saved]) ? saved : 'medium';
    }

    bindEvents() {
        // 新局按鈕（若對局中則二次確認防手滑）
        document.getElementById('btn-new-game')?.addEventListener('click', () => {
            this.audio.playClick();
            if (this.moveCount > 1 && !this.isGameOver) {
                if (!confirm('當前對局正在進行中，確定要開啟新局嗎？（目前的棋局進度將被重置）')) {
                    return;
                }
            }
            this.newGame(true);
        });

        // 悔棋按鈕
        document.getElementById('btn-undo')?.addEventListener('click', () => {
            this.audio.playClick();
            this.undo();
        });

        // 難度選擇
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const diff = e.currentTarget.dataset.difficulty;
                this.setDifficulty(diff);
            });
        });

        // 音效開關
        const soundBtn = document.getElementById('btn-sound-toggle');
        soundBtn?.addEventListener('click', () => {
            const enabled = this.audio.toggleMute();
            soundBtn.innerHTML = enabled ? '🔊' : '🔇';
            soundBtn.classList.toggle('muted', !enabled);
            localStorage.setItem('taiwan_dark_chess_sound', enabled ? 'enabled' : 'muted');
            this.ui.showToast(enabled ? '音效已開啟' : '音效已靜音', 'info');
        });

        // 規則說明 Modal
        const rulesBtn = document.getElementById('btn-rules');
        const rulesModal = document.getElementById('rules-modal');
        const closeRulesBtn = document.getElementById('btn-close-rules');

        rulesBtn?.addEventListener('click', () => {
            this.audio.playClick();
            if (rulesModal) rulesModal.classList.add('active');
        });

        closeRulesBtn?.addEventListener('click', () => {
            this.audio.playClick();
            if (rulesModal) rulesModal.classList.remove('active');
        });

        // 戰績統計 Modal
        const statsBtn = document.getElementById('btn-stats');
        const statsModal = document.getElementById('stats-modal');
        const closeStatsBtn = document.getElementById('btn-close-stats');

        statsBtn?.addEventListener('click', () => {
            this.audio.playClick();
            this._updateStatsModalView();
            if (statsModal) statsModal.classList.add('active');
        });

        closeStatsBtn?.addEventListener('click', () => {
            this.audio.playClick();
            if (statsModal) statsModal.classList.remove('active');
        });

        // 結算畫面重玩按鈕
        document.getElementById('btn-restart-game')?.addEventListener('click', () => {
            this.audio.playClick();
            document.getElementById('game-over-modal')?.classList.remove('active');
            this.newGame(true);
        });

        // 棋盤主題切換
        document.querySelectorAll('.theme-btn, .theme-card-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const theme = e.currentTarget.dataset.theme;
                document.body.dataset.theme = theme;
                document.querySelectorAll('.theme-btn, .theme-card-btn').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                localStorage.setItem('taiwan_dark_chess_theme', theme);
                this.audio.playClick();
                this.ui.showToast(`已切換棋盤主題`, 'info');
            });
        });
    }

    setDifficulty(diff) {
        if (!window.DarkChess.AI_DIFFICULTIES[diff]) return;
        this.difficulty = diff;
        localStorage.setItem('taiwan_dark_chess_difficulty', diff);
        document.querySelectorAll('.difficulty-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.difficulty === diff);
        });
        this.ui.updateAIOpponent(diff);
        this.ui.showToast(`AI 難度已切換為：${window.DarkChess.AI_DIFFICULTIES[diff].name}`, 'info');
        this._saveGameState();
    }

    /**
     * 開啟新局
     * @param {boolean} force 是否強制重開
     */
    newGame(force = false) {
        this.board.init();
        this.playerColor = null;
        this.aiColor = null;
        this.currentTurn = 'player';
        this.moveCount = 1;
        this.history = [];
        this.isProcessing = false;
        this.isGameOver = false;

        this.ui.selectedCell = null;
        this.ui.clearValidMoves();
        this.ui.highlightSelection(null, null);
        this.ui.highlightLastMove(null, null);
        this.ui.updateAIOpponent(this.difficulty);
        this.ui.setAIStatus('準備就緒，請翻牌', false);
        this.ui.updateTurnInfo(this.playerColor, this.aiColor, this.currentTurn, this.moveCount);
        this.ui.updateGraveyard(this.board.capturedPieces);

        this.ui.renderBoard(this.board, (r, c) => this.handleCellClick(r, c));
        this.ui.showToast('新局開始！請點擊任一暗棋翻開以決定先後陣營。', 'info');

        this._saveGameState();
    }

    /**
     * 自動儲存當前完整對局狀態至 localStorage
     */
    _saveGameState() {
        if (this.isGameOver) {
            localStorage.removeItem('taiwan_dark_chess_saved_game');
            return;
        }

        const state = {
            boardData: this.board.serialize(),
            playerColor: this.playerColor,
            aiColor: this.aiColor,
            currentTurn: this.currentTurn,
            moveCount: this.moveCount,
            difficulty: this.difficulty,
            isGameOver: this.isGameOver,
            history: this.history.map(h => ({
                boardData: h.boardData,
                playerColor: h.playerColor,
                aiColor: h.aiColor,
                currentTurn: h.currentTurn,
                moveCount: h.moveCount
            })),
            timestamp: Date.now()
        };

        try {
            localStorage.setItem('taiwan_dark_chess_saved_game', JSON.stringify(state));
        } catch (e) {
            console.warn('無法儲存棋局至 localStorage', e);
        }
    }

    /**
     * 從 localStorage 讀取並恢復棋局
     * @returns {boolean} 是否成功恢復
     */
    loadSavedGame() {
        try {
            const raw = localStorage.getItem('taiwan_dark_chess_saved_game');
            if (!raw) return false;

            const state = JSON.parse(raw);
            if (!state || !state.boardData) return false;

            const restoredBoard = window.DarkChess.Board.deserialize(state.boardData);
            if (!restoredBoard) return false;

            this.board = restoredBoard;
            this.playerColor = state.playerColor || null;
            this.aiColor = state.aiColor || null;
            this.currentTurn = state.currentTurn || 'player';
            this.moveCount = typeof state.moveCount === 'number' ? state.moveCount : 1;
            this.difficulty = state.difficulty || this.difficulty;
            this.isGameOver = !!state.isGameOver;
            this.isProcessing = false;

            // 恢復歷史步法快照
            this.history = (state.history || []).map(h => ({
                boardData: h.boardData,
                playerColor: h.playerColor,
                aiColor: h.aiColor,
                currentTurn: h.currentTurn,
                moveCount: h.moveCount
            }));

            // 渲染介面
            this.ui.selectedCell = null;
            this.ui.clearValidMoves();
            this.ui.highlightSelection(null, null);
            this.ui.highlightLastMove(null, null);
            this.ui.updateAIOpponent(this.difficulty);
            this.ui.updateTurnInfo(this.playerColor, this.aiColor, this.currentTurn, this.moveCount);
            this.ui.updateGraveyard(this.board.capturedPieces);
            this.ui.renderBoard(this.board, (r, c) => this.handleCellClick(r, c));

            // 更新難度按鈕高亮
            document.querySelectorAll('.difficulty-btn').forEach(b => {
                b.classList.toggle('active', b.dataset.difficulty === this.difficulty);
            });

            if (this.currentTurn === 'ai' && !this.isGameOver) {
                this.ui.setAIStatus('思考中…', true);
                setTimeout(() => this._executeAITurn(), 600);
            } else {
                this.ui.setAIStatus('輪到您的回合', false);
            }

            this.ui.showToast('✨ 已自動為您恢復上一局的對弈進度！', 'info');
            return true;
        } catch (e) {
            console.error('讀取存檔失敗', e);
            return false;
        }
    }

    /**
     * 儲存快照供悔棋
     */
    _saveSnapshot() {
        this.history.push({
            boardData: this.board.serialize(),
            playerColor: this.playerColor,
            aiColor: this.aiColor,
            currentTurn: this.currentTurn,
            moveCount: this.moveCount
        });
        if (this.history.length > 25) {
            this.history.shift();
        }
    }

    /**
     * 處理玩家點擊棋盤格子
     * @param {number} r
     * @param {number} c
     */
    async handleCellClick(r, c) {
        if (this.isProcessing || this.isGameOver) return;
        if (this.currentTurn !== 'player') return;

        const piece = this.board.grid[r][c];

        // 情況 A：點擊未翻開的暗棋 -> 執行翻棋
        if (piece && !piece.isRevealed) {
            this._saveSnapshot();
            this.isProcessing = true;

            const flippedPiece = this.board.flip(r, c);
            this.audio.playFlip();
            this.ui.animateFlip(r, c, flippedPiece);

            // 若尚未決定陣營顏色（第一手翻牌）：玩家獲得該棋子顏色！
            if (!this.playerColor) {
                this.playerColor = flippedPiece.color;
                this.aiColor = flippedPiece.color === window.DarkChess.COLOR.RED ? window.DarkChess.COLOR.BLACK : window.DarkChess.COLOR.RED;
                const colorText = this.playerColor === 'red' ? '紅方' : '黑方';
                this.ui.showToast(`開局第一手！您執【${colorText}】，翻得【${flippedPiece.name}】`, 'info');
            } else {
                this.ui.showToast(`翻開了【${flippedPiece.name}】`, 'info');
            }

            this.ui.highlightLastMove({ r, c }, { r, c });
            this.ui.selectedCell = null;
            this.ui.clearValidMoves();
            this.ui.highlightSelection(null, null);

            this._saveGameState();
            await this._postActionCheck();
            return;
        }

        // 情況 B：點擊己方已翻開的棋子 -> 選取棋子並展示合法走法
        if (piece && piece.isRevealed && piece.color === this.playerColor) {
            this.audio.playClick();
            this.ui.selectedCell = { r, c };
            this.ui.highlightSelection(r, c);
            const validMoves = window.DarkChess.Rules.getValidMoves(this.board.grid, r, c);
            this.ui.showValidMoves(validMoves);
            return;
        }

        // 情況 C：已有選取的棋子，點擊目標格（移動或吃子）
        if (this.ui.selectedCell) {
            const fromR = this.ui.selectedCell.r;
            const fromC = this.ui.selectedCell.c;
            const validMoves = window.DarkChess.Rules.getValidMoves(this.board.grid, fromR, fromC);

            const matchedMove = validMoves.find(m => m.to.r === r && m.to.c === c);

            if (matchedMove) {
                this._saveSnapshot();
                this.isProcessing = true;

                this.ui.clearValidMoves();
                this.ui.highlightSelection(null, null);
                this.ui.selectedCell = null;

                const isCapture = matchedMove.type === 'capture';
                await this.ui.animateMove({ r: fromR, c: fromC }, { r, c }, isCapture);

                const result = this.board.move(fromR, fromC, r, c);

                if (isCapture) {
                    if (matchedMove.isCannonJump) {
                        this.audio.playCannon();
                        this.ui.showToast(`【${result.movedPiece.name}】砲轟【${result.capturedPiece.name}】！`, 'capture');
                    } else {
                        this.audio.playCapture();
                        this.ui.showToast(`【${result.movedPiece.name}】吃了【${result.capturedPiece.name}】！`, 'capture');
                    }
                } else {
                    this.audio.playMove();
                }

                this.ui.renderBoard(this.board, (nr, nc) => this.handleCellClick(nr, nc));
                this.ui.highlightLastMove({ r: fromR, c: fromC }, { r, c });
                this.ui.updateGraveyard(this.board.capturedPieces);

                this._saveGameState();
                await this._postActionCheck();
            } else {
                // 點擊非法位置：取消選取
                this.ui.selectedCell = null;
                this.ui.clearValidMoves();
                this.ui.highlightSelection(null, null);
            }
        }
    }

    /**
     * 動作完成後檢查與回合切換
     */
    async _postActionCheck() {
        this.moveCount++;
        this.ui.updateTurnInfo(this.playerColor, this.aiColor, this.currentTurn, this.moveCount);
        this._saveGameState();

        // 檢查勝負
        const overResult = window.DarkChess.Rules.checkGameOver(this.board.grid, this.playerColor, this.aiColor);
        if (overResult) {
            this._handleGameOver(overResult);
            this.isProcessing = false;
            return;
        }

        // 切換回合
        this.currentTurn = this.currentTurn === 'player' ? 'ai' : 'player';
        this.ui.updateTurnInfo(this.playerColor, this.aiColor, this.currentTurn, this.moveCount);
        this._saveGameState();

        if (this.currentTurn === 'ai') {
            this.isProcessing = true;
            this.ui.setAIStatus('思考中…', true);
            const quoteConfig = window.DarkChess.AI_DIFFICULTIES[this.difficulty].quotes;
            this.ui.setAIQuote(quoteConfig.thinking);

            setTimeout(async () => {
                await this._executeAITurn();
            }, 300);
        } else {
            this.isProcessing = false;
            this.ui.setAIStatus('輪到您的回合', false);
        }
    }

    /**
     * 執行 AI 回合
     */
    async _executeAITurn() {
        if (this.isGameOver) return;

        const action = await this.ai.getBestAction(this.board, this.difficulty, this.aiColor, this.playerColor);

        if (!action) {
            this._handleGameOver({ winner: this.playerColor, reason: 'AI 無子可動！' });
            return;
        }

        if (action.type === 'flip') {
            const { r, c } = action.from;
            const flippedPiece = this.board.flip(r, c);
            this.audio.playFlip();
            this.ui.animateFlip(r, c, flippedPiece);

            // 若首翻是 AI 翻出
            if (!this.aiColor) {
                this.aiColor = flippedPiece.color;
                this.playerColor = flippedPiece.color === window.DarkChess.COLOR.RED ? window.DarkChess.COLOR.BLACK : window.DarkChess.COLOR.RED;
                const colorText = this.aiColor === 'red' ? '紅方' : '黑方';
                this.ui.showToast(`AI 首翻執【${colorText}】，翻出【${flippedPiece.name}】`, 'info');
            } else {
                this.ui.showToast(`AI 翻開了【${flippedPiece.name}】`, 'info');
            }

            this.ui.highlightLastMove({ r, c }, { r, c });
        } else {
            const from = action.from;
            const to = action.to;
            const isCapture = action.type === 'capture';

            await this.ui.animateMove(from, to, isCapture);
            const result = this.board.move(from.r, from.c, to.r, to.c);

            if (isCapture) {
                if (action.isCannonJump) {
                    this.audio.playCannon();
                    this.ui.showToast(`AI【${result.movedPiece.name}】砲轟【${result.capturedPiece.name}】！`, 'alert');
                } else {
                    this.audio.playCapture();
                    this.ui.showToast(`AI【${result.movedPiece.name}】吃了【${result.capturedPiece.name}】！`, 'alert');
                }
            } else {
                this.audio.playMove();
            }

            this.ui.renderBoard(this.board, (nr, nc) => this.handleCellClick(nr, nc));
            this.ui.highlightLastMove(from, to);
            this.ui.updateGraveyard(this.board.capturedPieces);
        }

        this._saveGameState();
        await this._postActionCheck();
    }

    /**
     * 悔棋 (Undo)
     */
    undo() {
        if (this.history.length === 0 || this.isProcessing || this.isGameOver) {
            this.ui.showToast('無法悔棋', 'info');
            return;
        }

        let targetSnapshot = null;
        if (this.history.length >= 2) {
            this.history.pop(); // 彈出 AI 步
            targetSnapshot = this.history.pop(); // 彈出玩家步
        } else {
            targetSnapshot = this.history.pop();
        }

        if (targetSnapshot && targetSnapshot.boardData) {
            const restoredBoard = window.DarkChess.Board.deserialize(targetSnapshot.boardData);
            if (restoredBoard) {
                this.board = restoredBoard;
                this.playerColor = targetSnapshot.playerColor;
                this.aiColor = targetSnapshot.aiColor;
                this.currentTurn = 'player';
                this.moveCount = targetSnapshot.moveCount;

                this.ui.selectedCell = null;
                this.ui.clearValidMoves();
                this.ui.highlightSelection(null, null);
                this.ui.highlightLastMove(null, null);
                this.ui.updateTurnInfo(this.playerColor, this.aiColor, this.currentTurn, this.moveCount);
                this.ui.updateGraveyard(this.board.capturedPieces);
                this.ui.renderBoard(this.board, (r, c) => this.handleCellClick(r, c));
                this.ui.showToast('已回退一步', 'info');
                this._saveGameState();
            }
        }
    }

    /**
     * 遊戲結束處理
     */
    _handleGameOver(result) {
        this.isGameOver = true;
        const isPlayerWin = result.winner === this.playerColor;
        const isDraw = result.winner === 'draw';

        // 更新統計
        this._recordGameResult(isPlayerWin, isDraw);
        localStorage.removeItem('taiwan_dark_chess_saved_game'); // 結束局清除暫存

        const modal = document.getElementById('game-over-modal');
        const titleEl = document.getElementById('game-over-title');
        const reasonEl = document.getElementById('game-over-reason');

        if (isDraw) {
            if (titleEl) titleEl.textContent = '🤝 雙方和棋！';
            this.audio.playWin();
        } else if (isPlayerWin) {
            if (titleEl) titleEl.textContent = '🎉 恭喜獲勝！';
            const quoteConfig = window.DarkChess.AI_DIFFICULTIES[this.difficulty].quotes;
            this.ui.setAIQuote(quoteConfig.lose);
            this.audio.playWin();
        } else {
            if (titleEl) titleEl.textContent = '💔 惜敗！再接再厲';
            const quoteConfig = window.DarkChess.AI_DIFFICULTIES[this.difficulty].quotes;
            this.ui.setAIQuote(quoteConfig.win);
            this.audio.playLose();
        }

        if (reasonEl) reasonEl.textContent = result.reason;
        if (modal) modal.classList.add('active');
    }

    _loadStats() {
        const defaultStats = {
            easy: { wins: 0, losses: 0, draws: 0 },
            medium: { wins: 0, losses: 0, draws: 0 },
            hard: { wins: 0, losses: 0, draws: 0 }
        };
        try {
            const raw = localStorage.getItem('taiwan_dark_chess_stats');
            return raw ? JSON.parse(raw) : defaultStats;
        } catch (e) {
            return defaultStats;
        }
    }

    _saveStats() {
        try {
            localStorage.setItem('taiwan_dark_chess_stats', JSON.stringify(this.stats));
        } catch (e) {}
    }

    _recordGameResult(isWin, isDraw) {
        const diffStats = this.stats[this.difficulty];
        if (!diffStats) return;

        if (isDraw) {
            diffStats.draws++;
        } else if (isWin) {
            diffStats.wins++;
        } else {
            diffStats.losses++;
        }
        this._saveStats();
    }

    _updateStatsModalView() {
        const container = document.getElementById('stats-body');
        if (!container) return;

        let html = '';
        const diffs = [
            { key: 'easy', label: '初學（小沙彌）' },
            { key: 'medium', label: '進階（折扇策士）' },
            { key: 'hard', label: '大師（國手宗師）' }
        ];

        diffs.forEach(d => {
            const s = this.stats[d.key];
            const total = s.wins + s.losses + s.draws;
            const rate = total > 0 ? Math.round((s.wins / total) * 100) : 0;
            html += `
                <div class="stats-row">
                    <span class="stats-label">${d.label}</span>
                    <span class="stats-val">勝: <b>${s.wins}</b> / 敗: <b>${s.losses}</b> / 和: <b>${s.draws}</b> (勝率: ${rate}%)</span>
                </div>
            `;
        });

        container.innerHTML = html;
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.game = new DarkChessGame();
    window.game.init();
});
