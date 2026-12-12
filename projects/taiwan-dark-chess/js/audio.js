/**
 * 台灣暗棋 - 專業音效引擎 (Web Audio API 合成技術，100% 離線純代碼，無外部音檔相依)
 */

class DarkChessAudio {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.volume = 0.8;
    }

    _initContext() {
        if (!this.ctx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                this.ctx = new AudioContext();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    /**
     * 翻牌/翻棋音效 (清脆木紋翻轉聲)
     */
    playFlip() {
        if (!this.enabled) return;
        this._initContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.12);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1600, now);
        filter.frequency.exponentialRampToValueAtTime(300, now + 0.12);

        gain.gain.setValueAtTime(0.35 * this.volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.12);
    }

    /**
     * 落子/移動音效 (沉穩木頭敲擊聲)
     */
    playMove() {
        if (!this.enabled) return;
        this._initContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;

        // 核心敲擊主音
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.09);

        gain.gain.setValueAtTime(0.4 * this.volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

        // 高頻木頭接觸雜音 (木質敲擊感)
        const noiseBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.04, this.ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < noiseBuffer.length; i++) {
            output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.01));
        }

        const whiteNoise = this.ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'bandpass';
        noiseFilter.frequency.value = 1200;

        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.3 * this.volume, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        whiteNoise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.09);
        whiteNoise.start(now);
    }

    /**
     * 吃子音效 (厚重擊打與共鳴)
     */
    playCapture() {
        if (!this.enabled) return;
        this._initContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;

        // 重擊低頻
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.22);

        gain.gain.setValueAtTime(0.6 * this.volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.22);

        // 擊打泛音
        const osc2 = this.ctx.createOscillator();
        const gain2 = this.ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(580, now);
        osc2.frequency.exponentialRampToValueAtTime(140, now + 0.15);

        gain2.gain.setValueAtTime(0.35 * this.volume, now);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        osc2.connect(gain2);
        gain2.connect(this.ctx.destination);

        osc2.start(now);
        osc2.stop(now + 0.15);
    }

    /**
     * 炮跳吃音效 (呼嘯而過 + 爆裂擊殺)
     */
    playCannon() {
        if (!this.enabled) return;
        this._initContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;

        // 躍進呼嘯聲 (Whoosh)
        const whooshOsc = this.ctx.createOscillator();
        const whooshGain = this.ctx.createGain();
        whooshOsc.type = 'sine';
        whooshOsc.frequency.setValueAtTime(180, now);
        whooshOsc.frequency.exponentialRampToValueAtTime(720, now + 0.12);

        whooshGain.gain.setValueAtTime(0.01, now);
        whooshGain.gain.linearRampToValueAtTime(0.4 * this.volume, now + 0.08);
        whooshGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        whooshOsc.connect(whooshGain);
        whooshGain.connect(this.ctx.destination);
        whooshOsc.start(now);
        whooshOsc.stop(now + 0.15);

        // 砲擊爆炸重音 (Boom)
        setTimeout(() => {
            if (!this.ctx) return;
            const boomNow = this.ctx.currentTime;
            const boomOsc = this.ctx.createOscillator();
            const boomGain = this.ctx.createGain();
            boomOsc.type = 'sawtooth';
            boomOsc.frequency.setValueAtTime(180, boomNow);
            boomOsc.frequency.exponentialRampToValueAtTime(30, boomNow + 0.3);

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(450, boomNow);
            filter.frequency.exponentialRampToValueAtTime(80, boomNow + 0.3);

            boomGain.gain.setValueAtTime(0.7 * this.volume, boomNow);
            boomGain.gain.exponentialRampToValueAtTime(0.001, boomNow + 0.3);

            boomOsc.connect(filter);
            filter.connect(boomGain);
            boomGain.connect(this.ctx.destination);

            boomOsc.start(boomNow);
            boomOsc.stop(boomNow + 0.3);
        }, 80);
    }

    /**
     * 勝利音效 (五音古琴琶音：宮商角徵羽)
     */
    playWin() {
        if (!this.enabled) return;
        this._initContext();
        if (!this.ctx) return;

        // 五聲音階 (C4, D4, E4, G4, A4, C5)
        const notes = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25];
        const now = this.ctx.currentTime;

        notes.forEach((freq, index) => {
            const time = now + index * 0.11;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, time);

            gain.gain.setValueAtTime(0.3 * this.volume, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.5);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(time);
            osc.stop(time + 0.5);
        });
    }

    /**
     * 失敗音效 (沉悶低音鑼聲)
     */
    playLose() {
        if (!this.enabled) return;
        this._initContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const notes = [220.00, 196.00, 164.81, 130.81];

        notes.forEach((freq, index) => {
            const time = now + index * 0.16;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, time);

            gain.gain.setValueAtTime(0.35 * this.volume, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.7);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(time);
            osc.stop(time + 0.7);
        });
    }

    /**
     * 一般按鈕點擊
     */
    playClick() {
        if (!this.enabled) return;
        this._initContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.04);

        gain.gain.setValueAtTime(0.2 * this.volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.04);
    }

    toggleMute() {
        this.enabled = !this.enabled;
        return this.enabled;
    }
}

window.DarkChess.Audio = new DarkChessAudio();
