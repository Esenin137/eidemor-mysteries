// Гибридный аудиодвижок для «Тайны картины»:
// 1. Готовый слой под реальные MP3-треки из MEDIA_MANIFEST (для будущего приложения).
// 2. Встроенная мистическая музыка (нежная шкатулка/арфа с эхом и тёплым фоном) для Замка,
//    Ледяной пещеры и Дуэли — работает мгновенно и без внешних зависимостей.
// 3. Выразительные эффекты дуэли, заклинаний, находок и озарений.

import { MEDIA_MANIFEST } from './media-manifest.js';

// Мелодии (частоты в Гц; null — тихая пауза для дыхания фразы)
const MELODIES = {
  castle: {
    tempoMs: 620,
    padFreqs: [146.83, 220.0, 293.66], // D minor warm drone
    padCutoff: 520,
    padVol: 0.032,
    wave: 'triangle',
    notes: [
      // Нежный таинственный вальс в духе старой магической шкатулки (Re minor)
      587.33, 659.25, 698.46, 880.0,  698.46, 659.25,
      587.33, 523.25, 440.0,  null,   523.25, 587.33,
      698.46, 880.0,  932.33, 880.0,  698.46, 659.25,
      523.25, 554.37, 440.0,  null,   440.0,  null,
    ],
  },
  ice: {
    tempoMs: 740,
    padFreqs: [196.0, 293.66, 392.0], // G cold glass pad
    padCutoff: 980,
    padVol: 0.026,
    wave: 'sine',
    notes: [
      783.99, 932.33, 1174.66, null, 1046.5, 932.33,
      783.99, null,   698.46, 783.99, 932.33, null,
      1174.66, 1396.91, 1174.66, 932.33, 880.0, null,
    ],
  },
  duel: {
    tempoMs: 360,
    padFreqs: [110.0, 164.81, 220.0], // A minor tense drone
    padCutoff: 420,
    padVol: 0.04,
    wave: 'sawtooth',
    notes: [
      220.0, 220.0, 329.63, 220.0, 261.63, 220.0, 311.13, 220.0,
      196.0, 196.0, 293.66, 196.0, 246.94, 196.0, 220.0, null,
    ],
  },
};

class QuestAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.delay = null;
    this.delayFeedback = null;
    this.enabled = true;
    this.unlocked = false;
    this.ambientGain = null;
    this.ambientMode = 'castle';
    this.ambientNodes = [];
    this.melodyTimer = null;
    this.melodyStep = 0;
    this.externalAudioEl = null;
    this.externalPlayingMode = null;

    try {
      const saved = localStorage.getItem('hq_snd');
      if (saved === '0') this.enabled = false;
    } catch {}
  }

  unlock() {
    this.unlocked = true;
    if (this.enabled) {
      this.ensure();
      if (!this.ambientGain && !this.externalPlayingMode && this.ambientMode) {
        this.startAmbient(this.ambientMode);
      }
    }
  }

  ensure() {
    if (!this.enabled || !this.unlocked) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.72;
      this.master.connect(this.ctx.destination);

      // Лёгкое пространственное эхо (зал замка / пещера)
      this.delay = this.ctx.createDelay(0.8);
      this.delay.delayTime.value = 0.34;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.32;
      const wetFilter = this.ctx.createBiquadFilter();
      wetFilter.type = 'lowpass';
      wetFilter.frequency.value = 1800;

      this.delay.connect(wetFilter);
      wetFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delay);
      wetFilter.connect(this.master);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = !!on;
    try {
      localStorage.setItem('hq_snd', this.enabled ? '1' : '0');
    } catch {}
    if (!this.enabled) {
      this.stopAmbient();
    } else {
      this.unlocked = true;
      this.ensure();
      if (this.ambientMode) this.startAmbient(this.ambientMode);
      this.playTick();
    }
    return this.enabled;
  }

  toggle() {
    return this.setEnabled(!this.enabled);
  }

  stopAmbient() {
    if (this.melodyTimer) {
      clearInterval(this.melodyTimer);
      this.melodyTimer = null;
    }
    this.ambientNodes.forEach((n) => {
      try { n.stop?.(); n.disconnect?.(); } catch {}
    });
    this.ambientNodes = [];
    this.ambientGain = null;
    if (this.externalAudioEl) {
      try { this.externalAudioEl.pause(); } catch {}
      this.externalPlayingMode = null;
    }
  }

  tryStartExternalTrack(mode) {
    const ext = MEDIA_MANIFEST?.externalAudio;
    if (!ext?.enabled || !ext.tracks?.[mode]) return false;
    try {
      if (!this.externalAudioEl) {
        this.externalAudioEl = new Audio();
        this.externalAudioEl.loop = true;
        this.externalAudioEl.volume = 0.42;
      }
      if (this.externalPlayingMode === mode && !this.externalAudioEl.paused) {
        return true;
      }
      this.externalAudioEl.src = ext.tracks[mode];
      this.externalPlayingMode = mode;
      this.externalAudioEl.play().catch(() => {
        this.externalPlayingMode = null;
        this.startProceduralAmbient(mode);
      });
      return true;
    } catch {
      return false;
    }
  }

  startAmbient(mode = 'castle') {
    const normalized = MELODIES[mode] ? mode : 'castle';
    if (this.ambientMode === normalized && (this.ambientGain || this.externalPlayingMode)) {
      return;
    }
    this.ambientMode = normalized;
    if (!this.enabled || !this.unlocked) return;
    if (this.tryStartExternalTrack(normalized)) return;
    this.startProceduralAmbient(normalized);
  }

  startProceduralAmbient(mode = 'castle') {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    this.stopAmbient();

    const cfg = MELODIES[mode] || MELODIES.castle;
    const ambGain = ctx.createGain();
    ambGain.gain.value = 0.0001;
    ambGain.connect(this.master);
    this.ambientGain = ambGain;

    // Мягкий оркестрово-атмосферный фон
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cfg.padCutoff;
    lp.connect(ambGain);

    cfg.padFreqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = mode === 'ice' ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1) * 5;
      const g = ctx.createGain();
      g.gain.value = cfg.padVol;
      osc.connect(g);
      g.connect(lp);
      osc.start();
      this.ambientNodes.push(osc, g);
    });

    this.ambientNodes.push(lp, ambGain);
    ambGain.gain.linearRampToValueAtTime(1.0, ctx.currentTime + 1.1);

    // Секвенсор мистической мелодии (шкатулка / арфа / пульс дуэли)
    this.melodyStep = 0;
    const triggerStep = () => {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const freq = cfg.notes[this.melodyStep % cfg.notes.length];
      this.melodyStep += 1;
      if (!freq) return;

      if (mode === 'duel') {
        this.playMusicNote(freq, 0.24, 'triangle', 0.075, false);
        if (this.melodyStep % 4 === 1) {
          this.playMusicNote(freq * 0.5, 0.3, 'sawtooth', 0.035, false);
        }
      } else if (mode === 'ice') {
        this.playMusicNote(freq, 1.35, 'sine', 0.055, true);
        if (this.melodyStep % 3 === 0) {
          this.playMusicNote(freq * 0.5, 1.6, 'triangle', 0.028, true);
        }
      } else {
        // Нежная шкатулка/арфа с мягким обертоном
        this.playMusicNote(freq, 1.05, 'sine', 0.068, true);
        this.playMusicNote(freq * 2, 0.45, 'triangle', 0.016, true);
      }
    };

    triggerStep();
    this.melodyTimer = setInterval(triggerStep, cfg.tempoMs);
  }

  playMusicNote(freq, dur = 0.8, type = 'sine', vol = 0.06, sendToEcho = true) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    const t = ctx.currentTime;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    if (sendToEcho && this.delay) {
      g.connect(this.delay);
    }
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  noiseBurst(dur = 0.18, cutoff = 1200, vol = 0.08, type = 'bandpass') {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(cutoff, ctx.currentTime);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    if (this.delay) g.connect(this.delay);
    src.start();
  }

  tone(freq, dur = 0.14, type = 'sine', vol = 0.06, slideTo = null, echo = false) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    const t = ctx.currentTime;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    if (echo && this.delay) g.connect(this.delay);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  playTick() {
    this.tone(540 + (Math.random() - 0.5) * 60, 0.05, 'triangle', 0.045);
  }

  playPage() {
    this.noiseBurst(0.09, 1400, 0.035, 'highpass');
    this.tone(250, 0.09, 'sine', 0.035, 185);
  }

  playClue() {
    this.tone(587.33, 0.24, 'sine', 0.09, null, true);
    setTimeout(() => this.tone(880, 0.42, 'sine', 0.085, null, true), 95);
    setTimeout(() => this.tone(1174.66, 0.55, 'triangle', 0.04, null, true), 185);
  }

  playDeduction() {
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.52, 'triangle', 0.08, null, true), i * 90);
    });
  }

  playDice() {
    for (let i = 0; i < 4; i++) {
      setTimeout(() => this.tone(300 + Math.random() * 240, 0.055, 'square', 0.035), i * 55);
    }
  }

  playSuccess() {
    this.tone(523.25, 0.22, 'triangle', 0.085, null, true);
    setTimeout(() => this.tone(659.25, 0.34, 'triangle', 0.085, null, true), 90);
  }

  playFail() {
    this.tone(220, 0.28, 'sawtooth', 0.055, 150, true);
  }

  playLumina() {
    this.tone(660, 0.48, 'sine', 0.075, 1180, true);
    this.noiseBurst(0.24, 2400, 0.025, 'highpass');
  }

  playNote(noteId) {
    const scale = { 1: 392, 2: 440, 3: 523.25, 4: 659.25 };
    this.tone(scale[noteId] || 440, 0.55, 'sine', 0.1, null, true);
  }

  // Эффекты дуэли
  playSpellCast() {
    this.noiseBurst(0.26, 900, 0.075, 'bandpass');
    this.tone(340, 0.22, 'triangle', 0.075, 920, true);
  }

  playShield() {
    this.tone(440, 0.34, 'sine', 0.08, 660, true);
    this.tone(880, 0.42, 'triangle', 0.045, 720, true);
  }

  playFocus() {
    this.tone(260, 0.38, 'sine', 0.07, 520, true);
    setTimeout(() => this.tone(520, 0.28, 'triangle', 0.05, 780, true), 120);
  }

  playHit() {
    this.noiseBurst(0.22, 420, 0.14, 'lowpass');
    this.tone(175, 0.24, 'sawtooth', 0.1, 62, true);
  }

  playParry() {
    this.noiseBurst(0.11, 3200, 0.06, 'highpass');
    this.tone(1046.5, 0.38, 'triangle', 0.095, 1396.9, true);
    setTimeout(() => this.tone(1567.98, 0.32, 'sine', 0.05, null, true), 45);
  }

  playDuelWin() {
    [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.65, 'triangle', 0.085, null, true), i * 110);
    });
  }

  playDuelLose() {
    [293.66, 261.63, 220, 174.61].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.55, 'sawtooth', 0.055, f * 0.94, true), i * 160);
    });
  }
}

export const audio = new QuestAudio();
