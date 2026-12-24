// ============================================================================
// SONIC ADVENTURE WEB — MULTI-MINUTE SYNTHESIZED SOUNDTRACK & SFX ENGINE
// Look-ahead WebAudio sequencer with studio master compressor + stereo echo:
//   - Green Hill / Emerald Coast Theme: 96 bars @ 136 BPM (~2m 49s full song!)
//     (Intro -> Verse A -> Pre-Chorus -> Chorus -> Solo/Verse B -> Key-Shift Bridge -> Final Chorus)
//   - SA2 Chao Garden Theme: 48 bars @ 96 BPM (~2m 00s peaceful tropical lounge!)
// ============================================================================

function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
}

// --- GREEN HILL / EMERALD COAST 96-BAR FULL SONG (Key: D Major, Bridge: F Major) ---
// 16 steps per bar; 0 = rest, positive = MIDI note, -1 = sustain previous
const GH_CHORDS = {
    Dmaj7:  [62, 66, 69, 73],
    Bm7:    [59, 62, 66, 69],
    Gmaj7:  [55, 59, 62, 66],
    A7:     [57, 61, 64, 67],
    A7sus4: [57, 62, 64, 67],
    Em7:    [52, 55, 59, 62],
    Fsm7:   [54, 57, 61, 64],
    E7:     [52, 56, 59, 62],
    D7:     [62, 66, 69, 72],
    // Bridge modulation (F Major / Bb Major classic Sonic key-change!)
    Bbmaj7: [58, 62, 65, 69],
    C6:     [60, 64, 67, 69],
    Am7:    [57, 60, 64, 67],
    Dm7:    [62, 65, 69, 72],
    Gm7:    [55, 58, 62, 65],
    C7:     [60, 64, 67, 70],
    Fmaj7:  [53, 57, 60, 64]
};

const GH_BASS_ROOT = {
    Dmaj7: 38, Bm7: 35, Gmaj7: 43, A7: 45, A7sus4: 45,
    Em7: 40, Fsm7: 42, E7: 40, D7: 38,
    Bbmaj7: 46, C6: 48, Am7: 45, Dm7: 38, Gm7: 43, C7: 48, Fmaj7: 41
};

// 8-bar reusable melodic motifs (16 steps/bar -> 128 steps each, MIDI notes)
const GH_MEL_VERSE_A = [
    // Bars 1-2 (Dmaj7 -> Bm7): bright syncopated Green Hill bounce
    78, 0, 76, 74,  0, 76, 78, 0,  81, 0, 78, 0,  74, 0, 0, 0,
    74, 0, 76, 78,  0, 81, 78, 0,  76, 0, 74, 0,  71, 0, 0, 0,
    // Bars 3-4 (Gmaj7 -> A7): sunny upward lift
    71, 0, 74, 76,  0, 78, 81, 0,  79, 0, 78, 0,  76, 0, 74, 0,
    76, 0, 0, 78,   76, 0, 73, 0,  76, 0, 0, 0,   0, 0, 73, 74,
    // Bars 5-6 (Dmaj7 -> Bm7): joyful call-and-response variation
    78, 0, 81, 83,  0, 81, 78, 0,  76, 0, 74, 0,  78, 0, 0, 0,
    74, 0, 78, 81,  0, 83, 81, 0,  78, 0, 76, 0,  74, 0, 0, 0,
    // Bars 7-8 (Em7 -> A7): energetic turnaround
    76, 0, 79, 78,  0, 76, 74, 0,  76, 0, 78, 0,  79, 0, 81, 0,
    81, 0, 79, 78,  0, 76, 73, 0,  74, 0, 0, 0,   0, 0, 0, 0
];

const GH_MEL_PRECHORUS = [
    // Bars 1-4 (Em7 -> F#m7 -> Gmaj7 -> A7)
    79, 0, 78, 76,  0, 74, 76, 0,  79, 0, 0, 0,   76, 0, 0, 0,
    81, 0, 79, 78,  0, 76, 78, 0,  81, 0, 0, 0,   78, 0, 0, 0,
    83, 0, 81, 79,  0, 78, 79, 0,  83, 0, 81, 0,  79, 0, 78, 0,
    81, 0, 0, 0,    0, 0, 83, 0,   85, 0, 0, 0,   0, 0, 0, 0,
    // Bars 5-8 (Bm7 -> E7 -> A7sus4 -> A7): soaring build!
    86, 0, 85, 83,  0, 81, 78, 0,  83, 0, 0, 0,   81, 0, 0, 0,
    83, 0, 80, 76,  0, 80, 83, 0,  86, 0, 0, 0,   83, 0, 0, 0,
    85, 0, 0, 83,   0, 81, 0, 79,  81, 0, 0, 0,   0, 0, 81, 83,
    85, 0, 83, 0,   81, 0, 79, 0,  81, 0, 0, 0,   0, 0, 0, 0
];

const GH_MEL_CHORUS = [
    // Bars 1-4 (Gmaj7 -> A7 -> F#m7 -> Bm7): heroic Sonic Adventure anthem hook!
    86, 0, 83, 0,   81, 0, 78, 79, 81, 0, 0, 0,   79, 0, 78, 0,
    81, 0, 83, 0,   85, 0, 81, 0,  85, 0, 0, 0,   83, 0, 81, 0,
    85, 0, 81, 0,   78, 0, 81, 83, 85, 0, 0, 0,   81, 0, 0, 0,
    83, 0, 81, 78,  0, 74, 78, 0,  81, 0, 0, 0,   0, 0, 78, 79,
    // Bars 5-8 (Em7 -> A7 -> Dmaj7 -> D7): triumphant resolution!
    83, 0, 81, 79,  0, 76, 79, 0,  83, 0, 86, 0,  85, 0, 83, 0,
    81, 0, 83, 85,  0, 86, 85, 0,  81, 0, 0, 0,   79, 0, 76, 0,
    78, 0, 81, 0,   86, 0, 85, 0,  81, 0, 78, 0,  74, 0, 78, 81,
    86, 0, 0, 0,    0, 0, 85, 83,  81, 0, 0, 0,   0, 0, 0, 0
];

const GH_MEL_SOLO = [
    // Playful high-energy Sonic synth-guitar solo (8 bars)
    86, 85, 86, 0,  88, 0, 86, 83, 81, 0, 78, 81, 83, 0, 0, 0,
    83, 81, 83, 0,  86, 0, 83, 81, 78, 0, 74, 78, 81, 0, 0, 0,
    79, 0, 83, 86,  0, 88, 86, 0,  83, 81, 79, 0, 78, 0, 76, 0,
    78, 81, 85, 0,  88, 0, 85, 81, 85, 0, 0, 0,   0, 0, 83, 85,
    86, 0, 90, 0,   88, 0, 86, 85, 86, 0, 81, 0,  78, 0, 81, 83,
    86, 0, 83, 81,  78, 0, 81, 83, 81, 0, 78, 0,  74, 0, 0, 0,
    79, 81, 83, 0,  86, 0, 88, 86, 83, 0, 81, 0,  79, 0, 78, 0,
    81, 0, 85, 0,   88, 0, 85, 81, 86, 0, 0, 0,   0, 0, 0, 0
];

const GH_MEL_BRIDGE = [
    // Dreamy F Major / Bb Major tropical modulation (8 bars)
    81, 0, 0, 79,   0, 77, 0, 74,  77, 0, 0, 0,   81, 0, 0, 0,
    84, 0, 0, 81,   0, 79, 0, 76,  79, 0, 0, 0,   0, 0, 79, 81,
    84, 0, 81, 0,   79, 0, 76, 0,  79, 0, 0, 0,   77, 0, 0, 0,
    77, 0, 74, 0,   72, 0, 74, 77, 81, 0, 0, 0,   0, 0, 77, 79,
    82, 0, 0, 81,   0, 79, 0, 77,  79, 0, 0, 0,   74, 0, 0, 0,
    79, 0, 81, 82,  0, 84, 82, 0,  81, 0, 79, 0,  76, 0, 0, 0,
    77, 0, 81, 0,   84, 0, 81, 0,  86, 0, 0, 0,   84, 0, 81, 0,
    81, 0, 0, 0,    0, 0, 83, 0,   85, 0, 0, 0,   0, 0, 0, 0
];

// Build full 96-bar Green Hill arrangement (~2m 49s @ 136 BPM!)
function buildGreenHillArrangement() {
    const bars = [];
    const pushSection = (chordList, melody, style) => {
        for (let i = 0; i < chordList.length; i++) {
            const melOffset = (i % 8) * 16;
            bars.push({
                chord: chordList[i],
                melody: melody ? melody.slice(melOffset, melOffset + 16) : null,
                style,
                isSectionStart: i === 0,
                isFill: i === chordList.length - 1
            });
        }
    };

    const introChords = ['Dmaj7', 'Bm7', 'Gmaj7', 'A7sus4', 'Dmaj7', 'Bm7', 'Gmaj7', 'A7'];
    const verseChords = ['Dmaj7', 'Bm7', 'Gmaj7', 'A7', 'Dmaj7', 'Bm7', 'Em7', 'A7'];
    const preChords   = ['Em7', 'Fsm7', 'Gmaj7', 'A7', 'Bm7', 'E7', 'A7sus4', 'A7'];
    const chorusChords = ['Gmaj7', 'A7', 'Fsm7', 'Bm7', 'Em7', 'A7', 'Dmaj7', 'D7'];
    const bridgeChords = ['Bbmaj7', 'C6', 'Am7', 'Dm7', 'Gm7', 'C7', 'Fmaj7', 'A7sus4'];

    pushSection(introChords, null, 'intro');                       // Bars 0-7
    pushSection(verseChords, GH_MEL_VERSE_A, 'verse');             // Bars 8-15
    pushSection(verseChords, GH_MEL_VERSE_A, 'verse2');            // Bars 16-23 (with steel-drum counter arp)
    pushSection(preChords, GH_MEL_PRECHORUS, 'pre');               // Bars 24-31
    pushSection(chorusChords, GH_MEL_CHORUS, 'chorus');            // Bars 32-39
    pushSection(chorusChords, GH_MEL_CHORUS, 'chorus_hi');         // Bars 40-47 (octave harmony!)
    pushSection(verseChords, GH_MEL_SOLO, 'solo');                 // Bars 48-55
    pushSection(verseChords, GH_MEL_VERSE_A, 'verse2');            // Bars 56-63
    pushSection(bridgeChords, GH_MEL_BRIDGE, 'bridge');            // Bars 64-71 (F Major modulation!)
    pushSection(bridgeChords, GH_MEL_BRIDGE, 'bridge_build');      // Bars 72-79 (building drums!)
    pushSection(chorusChords, GH_MEL_CHORUS, 'chorus');            // Bars 80-87
    pushSection(chorusChords, GH_MEL_CHORUS, 'chorus_hi');         // Bars 88-95 (grand finale!)
    return bars;
}

// --- SA2 CHAO GARDEN 48-BAR PEACEFUL TROPICAL LOUNGE (~2m 00s @ 96 BPM!) ---
const CHAO_CHORDS = {
    Cmaj7: [60, 64, 67, 71],
    Am9:   [57, 60, 64, 67, 71],
    Fmaj7: [53, 57, 60, 64],
    G6:    [55, 59, 62, 64],
    Dm9:   [62, 65, 69, 72, 76],
    Em7:   [64, 67, 71, 74],
    G7sus: [55, 60, 62, 65],
    E7:    [64, 68, 71, 74]
};
const CHAO_BASS = { Cmaj7: 48, Am9: 45, Fmaj7: 41, G6: 43, Dm9: 38, Em7: 40, G7sus: 43, E7: 40 };

const CHAO_MEL_A = [
    76, 0, 79, 0,  83, 0, 79, 0,  76, 0, 72, 0,  74, 0, 0, 0,
    72, 0, 76, 0,  79, 0, 76, 0,  74, 0, 72, 0,  71, 0, 0, 0,
    69, 0, 72, 0,  76, 0, 79, 0,  76, 0, 74, 0,  72, 0, 0, 0,
    74, 0, 76, 0,  79, 0, 74, 0,  72, 0, 0, 0,   0, 0, 0, 0
];
const CHAO_MEL_B = [
    81, 0, 79, 0,  76, 0, 72, 0,  74, 0, 76, 0,  79, 0, 0, 0,
    83, 0, 81, 0,  79, 0, 76, 0,  79, 0, 0, 0,   0, 0, 0, 0,
    81, 0, 84, 0,  83, 0, 79, 0,  76, 0, 74, 0,  72, 0, 74, 0,
    76, 0, 74, 0,  72, 0, 71, 0,  72, 0, 0, 0,   0, 0, 0, 0
];

function buildChaoArrangement() {
    const bars = [];
    const seqs = [
        { chords: ['Cmaj7', 'Am9', 'Fmaj7', 'G6'], mel: null },
        { chords: ['Cmaj7', 'Am9', 'Fmaj7', 'G6'], mel: CHAO_MEL_A },
        { chords: ['Cmaj7', 'Em7', 'Dm9', 'G7sus'], mel: CHAO_MEL_A },
        { chords: ['Fmaj7', 'Em7', 'Dm9', 'Cmaj7'], mel: CHAO_MEL_B },
        { chords: ['Fmaj7', 'E7', 'Am9', 'G6'], mel: CHAO_MEL_B },
        { chords: ['Cmaj7', 'Am9', 'Fmaj7', 'G6'], mel: CHAO_MEL_A }
    ];
    // Repeat twice with subtle harmonic sparkle for 48 full bars (~2m 00s)
    for (let pass = 0; pass < 2; pass++) {
        for (const s of seqs) {
            for (let i = 0; i < 4; i++) {
                bars.push({
                    chord: s.chords[i],
                    melody: s.mel ? s.mel.slice(i * 16, i * 16 + 16) : null,
                    sparkle: pass === 1
                });
            }
        }
    }
    return bars;
}

const GH_ARRANGEMENT = buildGreenHillArrangement();
const CHAO_ARRANGEMENT = buildChaoArrangement();

export class SoundEngine {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.bgmBus = null;
        this.echoSend = null;
        this.noiseBuf = null;
        this.muted = false;
        this.bgmTimer = null;
        this.bgmMode = null;
        this.step = 0;
        this.nextNoteTime = 0;
    }

    init() {
        if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            this.ctx = new AC();

            // Studio master compressor + clean gain staging
            const comp = this.ctx.createDynamicsCompressor();
            comp.threshold.value = -16;
            comp.knee.value = 18;
            comp.ratio.value = 4;
            comp.attack.value = 0.005;
            comp.release.value = 0.14;

            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.muted ? 0 : 0.85;
            comp.connect(this.masterGain);
            this.masterGain.connect(this.ctx.destination);

            // Dedicated BGM bus
            this.bgmBus = this.ctx.createGain();
            this.bgmBus.gain.value = 0.72;
            this.bgmBus.connect(comp);

            // Lush Dreamcast-style warm echo/delay send for melodies & Rhodes!
            const delay = this.ctx.createDelay(1.0);
            delay.delayTime.value = 0.22; // synced ~eighth-note echo
            const fb = this.ctx.createGain();
            fb.gain.value = 0.26;
            const dFilter = this.ctx.createBiquadFilter();
            dFilter.type = 'lowpass';
            dFilter.frequency.value = 2600;
            const wet = this.ctx.createGain();
            wet.gain.value = 0.28;

            this.echoSend = this.ctx.createGain();
            this.echoSend.gain.value = 1.0;
            this.echoSend.connect(delay);
            delay.connect(dFilter);
            dFilter.connect(fb);
            fb.connect(delay);
            dFilter.connect(wet);
            wet.connect(this.bgmBus);

            // Pre-bake 1 second of white noise for crisp snare/hi-hat/crash percussion
            const sr = this.ctx.sampleRate;
            this.noiseBuf = this.ctx.createBuffer(1, sr, sr);
            const data = this.noiseBuf.getChannelData(0);
            for (let i = 0; i < sr; i++) data[i] = Math.random() * 2 - 1;
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.03);
        }
        if (this.muted) this.stopBgm();
        else if (this.bgmMode) this.startBgm(this.bgmMode);
        return this.muted;
    }

    // --- SOUND EFFECTS ---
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
        gain.connect(this.masterGain || this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
    }

    sfxJump() { this.tone(240, 'square', 0.14, 0.065, 640); }
    sfxRing() {
        this.tone(1318.5, 'sine', 0.09, 0.085);
        this.tone(1975.5, 'sine', 0.14, 0.075, null, 0.055);
    }
    sfxSpinRev(charge = 1) {
        const base = 180 + charge * 45;
        this.tone(base, 'sawtooth', 0.11, 0.065, base * 1.6);
    }
    sfxSpinRelease() {
        this.tone(520, 'sawtooth', 0.18, 0.085, 140);
        this.tone(860, 'triangle', 0.12, 0.07, 320, 0.02);
    }
    sfxDashPad() {
        this.tone(420, 'sawtooth', 0.2, 0.085, 1280);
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
        this.tone(560, 'sawtooth', 0.13, 0.085, 1420);
        this.tone(240, 'triangle', 0.14, 0.07, 110, 0.02);
    }
    sfxPop() {
        this.tone(280, 'triangle', 0.11, 0.11, 65);
        this.tone(680, 'sine', 0.09, 0.08, 190, 0.025);
        if (!this.muted && this.ctx && this.noiseBuf) {
            this.playSnare(this.ctx.currentTime, 0.11);
        }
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

    // --- SYNTHESIZED BAND INSTRUMENTS ---
    playKick(t, vol = 0.22) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(148, t);
        osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        osc.connect(g);
        g.connect(this.bgmBus);
        osc.start(t);
        osc.stop(t + 0.18);
    }

    playSnare(t, vol = 0.12) {
        if (!this.noiseBuf) return;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1850;
        bp.Q.value = 0.9;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.bgmBus);
        src.start(t);
        src.stop(t + 0.15);

        // Snare body snap
        const body = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(220, t);
        body.frequency.exponentialRampToValueAtTime(125, t + 0.07);
        bg.gain.setValueAtTime(vol * 0.6, t);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
        body.connect(bg);
        bg.connect(this.bgmBus);
        body.start(t);
        body.stop(t + 0.09);
    }

    playHat(t, vol = 0.042, open = false) {
        if (!this.noiseBuf) return;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 7200;
        const g = this.ctx.createGain();
        const dur = open ? 0.18 : 0.045;
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(hp);
        hp.connect(g);
        g.connect(this.bgmBus);
        src.start(t);
        src.stop(t + dur + 0.02);
    }

    playCrash(t, vol = 0.09) {
        if (!this.noiseBuf) return;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 4600;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
        src.connect(hp);
        hp.connect(g);
        g.connect(this.bgmBus);
        src.start(t);
        src.stop(t + 0.76);
    }

    playSlapBass(t, midi, dur, vol = 0.14) {
        const freq = midiToFreq(midi);
        const osc = this.ctx.createOscillator();
        const sub = this.ctx.createOscillator();
        const flt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        sub.type = 'triangle';
        sub.frequency.setValueAtTime(freq, t);

        // Funky Sonic slap-bass filter pluck!
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(1450, t);
        flt.frequency.exponentialRampToValueAtTime(290, t + Math.min(0.14, dur));
        flt.Q.value = 2.4;

        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc.connect(flt);
        sub.connect(flt);
        flt.connect(g);
        g.connect(this.bgmBus);
        osc.start(t);
        sub.start(t);
        osc.stop(t + dur + 0.02);
        sub.stop(t + dur + 0.02);
    }

    playRhodesChord(t, midis, dur, vol = 0.036) {
        const flt = this.ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(2200, t);
        flt.frequency.exponentialRampToValueAtTime(950, t + dur);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.022);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        flt.connect(g);
        g.connect(this.bgmBus);
        g.connect(this.echoSend);

        for (const m of midis) {
            const osc = this.ctx.createOscillator();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(midiToFreq(m), t);
            osc.connect(flt);
            osc.start(t);
            osc.stop(t + dur + 0.03);
        }
    }

    playSonicLead(t, midi, dur, vol = 0.068, bright = false) {
        const freq = midiToFreq(midi);
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        const flt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();

        osc1.type = 'sawtooth';
        osc2.type = 'triangle';
        osc1.frequency.setValueAtTime(freq, t);
        osc2.frequency.setValueAtTime(freq * 1.003, t); // warm stereo-like chorus detune

        // Gentle expressive vibrato
        lfo.frequency.value = 5.4;
        lfoGain.gain.setValueAtTime(0, t);
        lfoGain.gain.linearRampToValueAtTime(freq * 0.006, t + 0.14);
        lfo.connect(lfoGain);
        lfoGain.connect(osc1.frequency);

        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(bright ? 3600 : 2400, t);
        flt.frequency.exponentialRampToValueAtTime(bright ? 1900 : 1200, t + dur);
        flt.Q.value = 1.6;

        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.014);
        g.gain.setValueAtTime(vol * 0.85, t + Math.max(0.02, dur * 0.65));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc1.connect(flt);
        osc2.connect(flt);
        flt.connect(g);
        g.connect(this.bgmBus);
        g.connect(this.echoSend);

        osc1.start(t);
        osc2.start(t);
        lfo.start(t);
        osc1.stop(t + dur + 0.03);
        osc2.stop(t + dur + 0.03);
        lfo.stop(t + dur + 0.03);
    }

    playSteelPluck(t, midi, dur = 0.24, vol = 0.042) {
        const freq = midiToFreq(midi);
        const osc = this.ctx.createOscillator();
        const over = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        over.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        over.frequency.setValueAtTime(freq * 2.0, t);

        const og = this.ctx.createGain();
        og.gain.setValueAtTime(0.25, t);
        og.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        over.connect(og);
        og.connect(g);

        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc.connect(g);
        g.connect(this.bgmBus);
        g.connect(this.echoSend);
        osc.start(t);
        over.start(t);
        osc.stop(t + dur + 0.02);
        over.stop(t + dur + 0.02);
    }

    // --- LOOK-AHEAD SEQUENCER ---
    scheduleGreenHillStep(stepIdx, t, stepDur) {
        const barIdx = Math.floor(stepIdx / 16) % GH_ARRANGEMENT.length;
        const s = stepIdx % 16;
        const bar = GH_ARRANGEMENT[barIdx];
        const chord = GH_CHORDS[bar.chord];
        const root = GH_BASS_ROOT[bar.chord];
        const style = bar.style;

        // 1. Drums (groovy Sonic Adventure pop-rock beat!)
        if (s === 0 && bar.isSectionStart && style !== 'intro') {
            this.playCrash(t, 0.085);
        }
        if (style === 'bridge') {
            // Breezy half-time tropical breakdown
            if (s === 0 || s === 10) this.playKick(t, 0.17);
            if (s === 8) this.playSnare(t, 0.095);
            if (s % 2 === 0) this.playHat(t, s % 4 === 0 ? 0.036 : 0.022, s === 14);
        } else {
            // Upbeat driving Sonic groove
            if (s === 0 || s === 6 || s === 10 || (style.startsWith('chorus') && s === 14)) {
                this.playKick(t, 0.21);
            }
            if (s === 4 || s === 12) this.playSnare(t, 0.115);
            if (bar.isFill && (s === 13 || s === 14 || s === 15)) {
                this.playSnare(t, 0.075 + (s - 12) * 0.018);
            }
            if (style === 'intro') {
                if (s % 2 === 0) this.playHat(t, 0.034, s === 14);
            } else {
                this.playHat(t, s % 4 === 0 ? 0.044 : s % 2 === 0 ? 0.030 : 0.018, s === 14);
            }
        }

        // 2. Funky Slap Bassline (octave pops & syncopated pushes!)
        if (s === 0 || s === 3 || s === 6 || s === 8 || s === 10 || s === 14) {
            const note =
                s === 6 ? root + 12 :
                s === 10 ? root + 7 :
                s === 14 ? root + 12 : root;
            this.playSlapBass(t, note, stepDur * 1.9, style === 'bridge' ? 0.11 : 0.145);
        }

        // 3. Warm Rhodes / Synth Pad Chords
        if (s === 0 || (style !== 'bridge' && s === 6) || (style.startsWith('chorus') && s === 12)) {
            this.playRhodesChord(t, chord, stepDur * (s === 0 ? 5.5 : 4.2), style.startsWith('chorus') ? 0.042 : 0.032);
        }

        // 4. Tropical Steel-Drum / Marimba Sparkle Arpeggios
        if (style === 'intro' || style === 'verse2' || style === 'bridge' || style === 'bridge_build' || style === 'chorus_hi') {
            if (s % 2 === 0) {
                const arpNote = chord[(s / 2) % chord.length] + 12;
                this.playSteelPluck(t, arpNote, stepDur * 2.2, style === 'intro' ? 0.046 : 0.030);
            }
        }

        // 5. Singing Sonic Lead Melody (with dynamic sustain & octave sparkle on chorus_hi!)
        if (bar.melody) {
            const m = bar.melody[s];
            if (m > 0) {
                // Measure sustain length until next note or bar end
                let lenSteps = 1;
                while (s + lenSteps < 16 && bar.melody[s + lenSteps] === 0 && lenSteps < 4) lenSteps++;
                const dur = Math.max(stepDur * 1.35, stepDur * lenSteps * 0.92);
                const isHeroic = style.startsWith('chorus') || style === 'solo';
                this.playSonicLead(t, m, dur, isHeroic ? 0.068 : 0.056, isHeroic);
                if (style === 'chorus_hi') {
                    this.playSteelPluck(t, m + 12, dur * 0.9, 0.024);
                }
            }
        }
    }

    scheduleChaoStep(stepIdx, t, stepDur) {
        const barIdx = Math.floor(stepIdx / 16) % CHAO_ARRANGEMENT.length;
        const s = stepIdx % 16;
        const bar = CHAO_ARRANGEMENT[barIdx];
        const chord = CHAO_CHORDS[bar.chord];
        const root = CHAO_BASS[bar.chord];

        // Gentle warm lounge Rhodes chords
        if (s === 0 || s === 10) {
            this.playRhodesChord(t, chord, stepDur * 7.5, 0.032);
        }
        // Soft acoustic bass pulse
        if (s === 0 || s === 8) {
            this.playSlapBass(t, root, stepDur * 4.0, 0.075);
        }
        // Delicate brush shaker
        if (s % 4 === 2) {
            this.playHat(t, 0.015, false);
        }
        // Sparkling kalimba arpeggio
        if (s % 4 === 0 && (bar.sparkle || !bar.melody)) {
            const note = chord[(s / 4) % chord.length] + 12;
            this.playSteelPluck(t, note, stepDur * 3.5, 0.026);
        }
        // Peaceful SA2 Chao Garden melody
        if (bar.melody) {
            const m = bar.melody[s];
            if (m > 0) {
                this.playSteelPluck(t, m, stepDur * 3.8, 0.048);
            }
        }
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
        this.init();
        if (!this.ctx) return;

        const isChao = mode === 'chao';
        const bpm = isChao ? 96 : 136;
        const stepDur = (60 / bpm) / 4; // 16th-note duration in seconds
        this.step = 0;
        this.nextNoteTime = this.ctx.currentTime + 0.06;

        // Look-ahead scheduler (runs every 35ms, schedules 130ms ahead -> zero jitter!)
        this.bgmTimer = setInterval(() => {
            if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
            // Guard against huge catch-up after tab backgrounding
            if (this.nextNoteTime < this.ctx.currentTime - 0.3) {
                this.nextNoteTime = this.ctx.currentTime + 0.05;
            }
            while (this.nextNoteTime < this.ctx.currentTime + 0.13) {
                if (isChao) {
                    this.scheduleChaoStep(this.step, this.nextNoteTime, stepDur);
                } else {
                    this.scheduleGreenHillStep(this.step, this.nextNoteTime, stepDur);
                }
                this.nextNoteTime += stepDur;
                this.step++;
            }
        }, 35);
    }
}
