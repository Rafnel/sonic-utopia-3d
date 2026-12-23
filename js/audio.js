// Synthesized Sonic Utopia / SA2 WebAudio SFX & BGM Engine
export class SoundEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.bgmTimer = null;
        this.bgmMode = null;
        this.step = 0;
    }

    init() {
        if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        if (this.muted) this.stopBgm();
        else if (this.bgmMode) this.startBgm(this.bgmMode);
        return this.muted;
    }

    tone(freq, type, dur, vol = 0.08, endFreq = null, delay = 0) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
    }

    sfxJump() { this.tone(240, 'square', 0.14, 0.07, 620); }
    sfxRing() {
        this.tone(1318.5, 'sine', 0.09, 0.085);
        this.tone(1975.5, 'sine', 0.14, 0.075, null, 0.055);
    }
    sfxSpinRev(charge = 1) {
        const base = 180 + charge * 45;
        this.tone(base, 'sawtooth', 0.11, 0.07, base * 1.6);
    }
    sfxSpinRelease() {
        this.tone(520, 'sawtooth', 0.18, 0.09, 140);
        this.tone(860, 'triangle', 0.12, 0.07, 320, 0.02);
    }
    sfxDashPad() {
        this.tone(420, 'sawtooth', 0.2, 0.09, 1280);
        this.tone(640, 'triangle', 0.22, 0.07, 1760, 0.04);
    }
    sfxSpring() {
        this.tone(260, 'triangle', 0.24, 0.1, 980);
        this.tone(520, 'sine', 0.16, 0.06, 1200, 0.05);
    }
    sfxHomingLock() {
        this.tone(1100, 'square', 0.04, 0.04, 1580);
    }
    sfxHomingDash() {
        this.tone(560, 'sawtooth', 0.13, 0.09, 1420);
        this.tone(240, 'triangle', 0.14, 0.07, 110, 0.02);
    }
    sfxPop() {
        this.tone(260, 'square', 0.09, 0.08, 70);
        this.tone(620, 'triangle', 0.08, 0.06, 180, 0.03);
    }
    sfxHurt() {
        this.tone(360, 'sawtooth', 0.22, 0.09, 110);
        this.tone(280, 'square', 0.18, 0.06, 95, 0.06);
    }
    sfxPortal() {
        [440, 554, 659, 880].forEach((f, i) => this.tone(f, 'triangle', 0.18, 0.07, f * 1.12, i * 0.045));
    }
    sfxChaoHappy() {
        this.tone(780, 'sine', 0.09, 0.08, 1080);
        this.tone(1040, 'sine', 0.12, 0.08, 1360, 0.08);
    }
    sfxChaoEat() {
        this.tone(520, 'triangle', 0.07, 0.07, 680);
        this.tone(660, 'triangle', 0.08, 0.07, 840, 0.09);
        this.tone(880, 'sine', 0.12, 0.07, 1120, 0.18);
    }

    stopBgm() {
        if (this.bgmTimer) {
            clearInterval(this.bgmTimer);
            this.bgmTimer = null;
        }
    }

    startBgm(mode) {
        this.bgmMode = mode;
        this.stopBgm();
        if (this.muted) return;

        // Upbeat Green Hill 3D groove vs dreamy SA2 Chao Garden lullaby
        const ghLead = [523, 0, 659, 784, 880, 0, 784, 659, 587, 0, 659, 784, 659, 523, 587, 0];
        const ghBass = [131, 131, 196, 131, 175, 175, 196, 175, 147, 147, 196, 147, 131, 165, 196, 165];

        const chaoLead = [523, 659, 784, 0, 659, 784, 1046, 0, 880, 784, 659, 0, 587, 659, 523, 0];
        const chaoBass = [261, 0, 196, 0, 220, 0, 196, 0, 175, 0, 196, 0, 147, 0, 196, 0];

        const isChao = mode === 'chao';
        const stepMs = isChao ? 300 : 165;
        this.step = 0;

        this.bgmTimer = setInterval(() => {
            if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
            const i = this.step % 16;
            const lead = isChao ? chaoLead[i] : ghLead[i];
            const bass = isChao ? chaoBass[i] : ghBass[i];
            if (lead) this.tone(lead, isChao ? 'sine' : 'triangle', isChao ? 0.26 : 0.13, isChao ? 0.032 : 0.035);
            if (bass) this.tone(bass, 'triangle', isChao ? 0.32 : 0.14, isChao ? 0.028 : 0.042);
            this.step++;
        }, stepMs);
    }
}
