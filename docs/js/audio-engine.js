/* ==========================================================================
   Studio Web Audio Engine (Serum 2 Inspired Synth + Rhodes + UKG/Jazz Backing)
   Pure Web Audio API, works across iOS/Android/Desktop browsers.
   ========================================================================== */

(function (global) {
  "use strict";

  const MT = global.MusicTheory;

  class StudioAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.chordBus = null;
      this.sidechainGain = null;
      this.subBus = null;
      this.drumBus = null;
      this.reverbSend = null;
      this.reverbNode = null;
      this.analyser = null;
      this.compressor = null;

      // Live editable Serum 2 synth parameters
      this.patch = "pad_sub"; // rhodes | serum_pad | piano | pad_sub
      this.synthParams = {
        cutoff: 1200,      // Hz (200..8000)
        resonance: 2.2,    // Q (0.5..12)
        attack: 0.024,     // sec
        release: 0.72,     // sec
        detune: 14,        // cents (0..35)
        reverbMix: 0.34,   // 0..0.85
        hpfOn: true        // 140Hz HPF toggle for A/B experiment!
      };

      // Backing mixer state
      this.mixer = {
        chords: { gain: 0.78, muted: false },
        sub:    { gain: 0.85, muted: false },
        drums:  { gain: 0.72, muted: false },
        click:  { gain: 0.35, muted: true }
      };

      // Sequencer state
      this.isPlaying = false;
      this.bpm = 132;
      this.style = "ukg"; // ukg | swing | lofi | house
      this.cycleFourths = false;
      this.progression = null;
      this.currentStep = 0;
      this.barCount = 0;
      this.timerId = null;
      this.onTransportTick = null;
      this.onCycleKeyChange = null;

      // Arpeggio loop state
      this.arpTimers = [];
      this.arpLoopInterval = null;
      this.isArpLooping = false;
    }

    ensureContext() {
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        this.ctx = new AC();

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -14;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 4;
        this.compressor.attack.value = 0.005;
        this.compressor.release.value = 0.14;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.82;

        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 256;
        this.analyser.smoothingTimeConstant = 0.82;

        // Sidechain bus for chords
        this.sidechainGain = this.ctx.createGain();
        this.sidechainGain.gain.value = 1.0;

        this.chordHpf = this.ctx.createBiquadFilter();
        this.chordHpf.type = "highpass";
        this.chordHpf.frequency.value = 140;
        this.chordHpf.Q.value = 0.7;

        this.chordBus = this.ctx.createGain();
        this.chordBus.gain.value = this.mixer.chords.gain;

        this.subBus = this.ctx.createGain();
        this.subBus.gain.value = this.mixer.sub.gain;

        this.drumBus = this.ctx.createGain();
        this.drumBus.gain.value = this.mixer.drums.gain;

        // Lush Algorithmic Reverb (ValhallaVintageVerb 1980s inspired with 300Hz low-cut)
        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = this._createReverbIR(2.6, 2.8);
        this.reverbFilter = this.ctx.createBiquadFilter();
        this.reverbFilter.type = "highpass";
        this.reverbFilter.frequency.value = 300;
        this.reverbSend = this.ctx.createGain();
        this.reverbSend.gain.value = this.synthParams.reverbMix;

        // Routing
        this.chordBus.connect(this.chordHpf);
        this.chordHpf.connect(this.sidechainGain);
        this.sidechainGain.connect(this.compressor);
        this.sidechainGain.connect(this.reverbSend);

        this.reverbSend.connect(this.reverbNode);
        this.reverbNode.connect(this.reverbFilter);
        this.reverbFilter.connect(this.compressor);

        this.subBus.connect(this.compressor);
        this.drumBus.connect(this.compressor);

        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      return this.ctx;
    }

    _createReverbIR(duration, decay) {
      const rate = this.ctx.sampleRate;
      const length = Math.floor(rate * duration);
      const impulse = this.ctx.createBuffer(2, length, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          const t = i / length;
          const env = Math.pow(1 - t, decay) * (i < rate * 0.025 ? i / (rate * 0.025) : 1);
          data[i] = (Math.random() * 2 - 1) * env * 0.65;
        }
      }
      return impulse;
    }

    setSynthParam(key, value) {
      this.synthParams[key] = value;
      if (!this.ctx) return;
      if (key === "reverbMix" && this.reverbSend) {
        this.reverbSend.gain.setTargetAtTime(value, this.ctx.currentTime, 0.03);
      }
      if (key === "hpfOn" && this.chordHpf) {
        this.chordHpf.frequency.setTargetAtTime(value ? 140 : 20, this.ctx.currentTime, 0.03);
      }
    }

    setMixer(track, prop, value) {
      if (!this.mixer[track]) return;
      this.mixer[track][prop] = value;
      if (!this.ctx) return;
      const g = this.mixer[track].muted ? 0 : this.mixer[track].gain;
      const bus = track === "chords" ? this.chordBus : track === "sub" ? this.subBus : track === "drums" ? this.drumBus : null;
      if (bus) bus.gain.setTargetAtTime(g, this.ctx.currentTime, 0.02);
    }

    triggerSidechain(when, depth = 0.58, dur = 0.21) {
      if (!this.ctx || !this.sidechainGain) return;
      const g = this.sidechainGain.gain;
      g.cancelScheduledValues(when);
      g.setValueAtTime(1.0, when);
      g.linearRampToValueAtTime(Math.max(0.15, 1.0 - depth), when + 0.012);
      g.exponentialRampToValueAtTime(1.0, when + dur);
    }

    // Play a single note with current patch
    playNote(midi, { when = null, duration = 1.1, velocity = 0.78, patchOverride = null } = {}) {
      const ctx = this.ensureContext();
      const t0 = when ?? ctx.currentTime;
      const freq = MT.midiToFreq(midi);
      const patch = patchOverride || this.patch;

      if (patch === "rhodes") {
        this._playRhodesNote(freq, t0, duration, velocity);
      } else if (patch === "piano") {
        this._playPianoNote(freq, t0, duration, velocity);
      } else {
        this._playSerumPadNote(freq, t0, duration, velocity);
      }
    }

    _playSerumPadNote(freq, t0, duration, velocity) {
      const ctx = this.ctx;
      const p = this.synthParams;
      const atk = Math.max(0.005, p.attack);
      const rel = Math.max(0.08, p.release);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      const baseCut = Math.min(9000, Math.max(180, p.cutoff * (0.65 + velocity * 0.55)));
      const peakCut = Math.min(10000, baseCut * 1.9);
      filter.Q.setValueAtTime(p.resonance, t0);
      filter.frequency.setValueAtTime(baseCut * 0.7, t0);
      filter.frequency.linearRampToValueAtTime(peakCut, t0 + atk + 0.035);
      filter.frequency.exponentialRampToValueAtTime(baseCut, t0 + atk + 0.45);

      const amp = ctx.createGain();
      const peakGain = 0.14 * velocity;
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.linearRampToValueAtTime(peakGain, t0 + atk);
      amp.gain.exponentialRampToValueAtTime(peakGain * 0.72, t0 + atk + 0.35);
      amp.gain.setValueAtTime(peakGain * 0.72, t0 + duration);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration + rel);

      // 3-voice detuned saw (Serum 2 Unison feel) + high-octave triangle shimmer
      const detunes = [-p.detune, 0, p.detune];
      detunes.forEach((dt) => {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, t0);
        osc.detune.setValueAtTime(dt, t0);
        osc.connect(filter);
        osc.start(t0);
        osc.stop(t0 + duration + rel + 0.05);
      });

      const oscB = ctx.createOscillator();
      const oscBGain = ctx.createGain();
      oscB.type = "triangle";
      oscB.frequency.setValueAtTime(freq * 2, t0);
      oscBGain.gain.value = 0.22;
      oscB.connect(oscBGain);
      oscBGain.connect(filter);
      oscB.start(t0);
      oscB.stop(t0 + duration + rel + 0.05);

      filter.connect(amp);
      amp.connect(this.chordBus);
    }

    _playRhodesNote(freq, t0, duration, velocity) {
      const ctx = this.ctx;
      const rel = Math.max(0.18, this.synthParams.release * 0.85);
      const amp = ctx.createGain();
      const g = 0.22 * velocity;
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.linearRampToValueAtTime(g, t0 + 0.008);
      amp.gain.exponentialRampToValueAtTime(g * 0.42, t0 + 0.35);
      amp.gain.setValueAtTime(g * 0.38, t0 + duration);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration + rel);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(Math.min(5500, this.synthParams.cutoff * 2.1), t0);

      // Fundamental warm sine + Rhodes tine bell harmonic (3x & 4x)
      const o1 = ctx.createOscillator();
      o1.type = "sine";
      o1.frequency.setValueAtTime(freq, t0);

      const o2 = ctx.createOscillator();
      const o2g = ctx.createGain();
      o2.type = "triangle";
      o2.frequency.setValueAtTime(freq * 2, t0);
      o2g.gain.setValueAtTime(0.18 * velocity, t0);
      o2g.gain.exponentialRampToValueAtTime(0.02, t0 + 0.22);

      const bell = ctx.createOscillator();
      const bellG = ctx.createGain();
      bell.type = "sine";
      bell.frequency.setValueAtTime(freq * 7, t0);
      bellG.gain.setValueAtTime(0.07 * velocity, t0);
      bellG.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);

      o1.connect(filter);
      o2.connect(o2g); o2g.connect(filter);
      bell.connect(bellG); bellG.connect(filter);
      filter.connect(amp);
      amp.connect(this.chordBus);

      const stopAt = t0 + duration + rel + 0.05;
      o1.start(t0); o1.stop(stopAt);
      o2.start(t0); o2.stop(stopAt);
      bell.start(t0); bell.stop(t0 + 0.12);
    }

    _playPianoNote(freq, t0, duration, velocity) {
      const ctx = this.ctx;
      const amp = ctx.createGain();
      const g = 0.20 * velocity;
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.linearRampToValueAtTime(g, t0 + 0.005);
      amp.gain.exponentialRampToValueAtTime(g * 0.45, t0 + 0.28);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration + 0.55);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(4200 * (0.5 + velocity * 0.6), t0);
      filter.frequency.exponentialRampToValueAtTime(900, t0 + duration + 0.3);

      [1, 2, 3].forEach((mult, idx) => {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq * mult, t0);
        og.gain.value = [0.7, 0.28, 0.10][idx];
        osc.connect(og);
        og.connect(filter);
        osc.start(t0);
        osc.stop(t0 + duration + 0.6);
      });

      filter.connect(amp);
      amp.connect(this.chordBus);
    }

    playSubNote(midi, { when = null, duration = 1.4, velocity = 0.9 } = {}) {
      const ctx = this.ensureContext();
      const t0 = when ?? ctx.currentTime;
      const freq = MT.midiToFreq(midi);

      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t0);

      // Gentle 2nd harmonic warmth so phone speakers can hear Sub clearly!
      const warm = ctx.createOscillator();
      const warmG = ctx.createGain();
      warm.type = "triangle";
      warm.frequency.setValueAtTime(freq * 2, t0);
      warmG.gain.value = 0.14;

      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.linearRampToValueAtTime(0.32 * velocity, t0 + 0.015);
      amp.gain.setValueAtTime(0.28 * velocity, t0 + duration);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration + 0.18);

      osc.connect(amp);
      warm.connect(warmG); warmG.connect(amp);
      amp.connect(this.subBus);

      osc.start(t0); osc.stop(t0 + duration + 0.22);
      warm.start(t0); warm.stop(t0 + duration + 0.22);
    }

    // Play a chord with optional micro-strum & optional Sub Bass
    playChord(voicingObj, { duration = 1.6, strumMs = 18, includeSub = null, when = null } = {}) {
      const ctx = this.ensureContext();
      const t0 = when ?? ctx.currentTime;
      const withSub = includeSub !== null ? includeSub : (this.patch === "pad_sub");
      const notes = voicingObj.all || [];
      notes.forEach((m, idx) => {
        const offset = (idx * strumMs) / 1000;
        const vel = idx < (voicingObj.lh ? voicingObj.lh.length : 3) ? 0.68 : 0.80;
        this.playNote(m, { when: t0 + offset, duration, velocity: vel });
      });
      if (withSub && voicingObj.sub) {
        this.playSubNote(voicingObj.sub, { when: t0, duration: duration + 0.1 });
      }
    }

    // Play Arpeggio / Broken Chord Sequence with visual highlight callback
    stopArpeggio() {
      this.arpTimers.forEach((id) => clearTimeout(id));
      this.arpTimers = [];
      if (this.arpLoopInterval) {
        clearInterval(this.arpLoopInterval);
        this.arpLoopInterval = null;
      }
      this.isArpLooping = false;
    }

    playArpeggio(voicingObj, { pattern = "up", bpm = 112, subdivision = 2, loop = false, onStepNote = null } = {}) {
      this.stopArpeggio();
      const ctx = this.ensureContext();
      const seq = MT.buildArpeggioSequence(voicingObj, pattern);
      if (!seq.length) return;

      const stepMs = pattern === "strum" ? 42 : Math.round((60000 / bpm) / subdivision);
      const durSec = pattern === "block" ? 1.8 : pattern === "strum" ? 1.6 : Math.max(0.28, (stepMs / 1000) * 1.65);

      const runOnce = () => {
        if (this.patch === "pad_sub" && voicingObj.sub) {
          this.playSubNote(voicingObj.sub, { duration: (seq.length * stepMs) / 1000 + 0.3 });
        }
        seq.forEach((group, idx) => {
          const tid = setTimeout(() => {
            group.forEach((m) => this.playNote(m, { duration: durSec, velocity: 0.78 }));
            if (onStepNote) onStepNote(group, idx, seq.length);
          }, idx * stepMs);
          this.arpTimers.push(tid);
        });
      };

      runOnce();
      if (loop && pattern !== "block") {
        this.isArpLooping = true;
        const totalMs = Math.max(300, seq.length * stepMs + (pattern === "strum" ? 900 : 120));
        this.arpLoopInterval = setInterval(runOnce, totalMs);
      }
    }

    // Synthesized Studio Drums (Kick, Rim/Snare, Hat, Ride, Click)
    _playKick(when, punch = 1.0) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(145, when);
      osc.frequency.exponentialRampToValueAtTime(44, when + 0.085);
      g.gain.setValueAtTime(0.65 * punch, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.24);
      osc.connect(g); g.connect(this.drumBus);
      osc.start(when); osc.stop(when + 0.26);
    }

    _playSnare(when, rimStyle = true) {
      const ctx = this.ctx;
      // Noise burst
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.14), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.2);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = "bandpass";
      filt.frequency.value = rimStyle ? 2200 : 1400;
      const g = ctx.createGain();
      g.gain.setValueAtTime(rimStyle ? 0.36 : 0.42, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.13);
      src.connect(filt); filt.connect(g); g.connect(this.drumBus);
      src.start(when);

      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = "triangle";
      body.frequency.setValueAtTime(rimStyle ? 340 : 190, when);
      body.frequency.exponentialRampToValueAtTime(120, when + 0.05);
      bg.gain.setValueAtTime(0.24, when);
      bg.gain.exponentialRampToValueAtTime(0.001, when + 0.07);
      body.connect(bg); bg.connect(this.drumBus);
      body.start(when); body.stop(when + 0.08);
    }

    _playHat(when, open = false, accent = 0.7) {
      const ctx = this.ctx;
      const dur = open ? 0.19 : 0.055;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, open ? 1.5 : 3.0);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 7200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18 * accent, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + dur);
      src.connect(hp); hp.connect(g); g.connect(this.drumBus);
      src.start(when);
    }

    _playClick(when, high = false) {
      if (this.mixer.click.muted) return;
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = high ? 1320 : 880;
      g.gain.setValueAtTime(0.22 * this.mixer.click.gain, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.035);
      osc.connect(g); g.connect(this.masterGain);
      osc.start(when); osc.stop(when + 0.04);
    }

    // iReal-Style Live Backing Track Sequencer (16th-note grid per bar)
    startBacking(progressionObj) {
      this.stopBacking();
      this.ensureContext();
      this.progression = progressionObj;
      this.isPlaying = true;
      this.currentStep = 0; // 0..(bars*16 - 1)
      this.barCount = 0;

      const tick = () => {
        if (!this.isPlaying || !this.progression) return;
        const chords = this.progression.chords;
        const totalSteps = chords.length * 16;
        const stepInBar = this.currentStep % 16;
        const barIdx = Math.floor(this.currentStep / 16) % chords.length;
        const chord = chords[barIdx];

        const baseStepSec = 60 / this.bpm / 4; // 16th note
        // Apply genuine UKG / Jazz Swing micro-timing on even 16th steps!
        const swingAmt = this.style === "ukg" ? 0.14 : this.style === "swing" ? 0.22 : this.style === "lofi" ? 0.12 : 0.03;
        const microDelay = stepInBar % 2 === 1 ? baseStepSec * swingAmt : 0;
        const when = this.ctx.currentTime + 0.02 + microDelay;

        // Beat click
        if (stepInBar % 4 === 0) {
          this._playClick(when, stepInBar === 0);
        }

        // Drums & Sidechain per Style
        if (this.style === "ukg") {
          if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
            this._playKick(when, stepInBar === 6 ? 0.75 : 1.0);
            this.triggerSidechain(when, 0.52, baseStepSec * 2.2);
          }
          if (stepInBar === 4 || stepInBar === 12) this._playSnare(when + 0.008, true);
          if ([0, 2, 3, 5, 7, 8, 10, 11, 13, 15].includes(stepInBar)) {
            this._playHat(when, stepInBar === 2 || stepInBar === 10, stepInBar % 2 === 0 ? 0.9 : 0.55);
          }
        } else if (this.style === "house") {
          if (stepInBar % 4 === 0) {
            this._playKick(when, 1.0);
            this.triggerSidechain(when, 0.60, baseStepSec * 2.4);
          }
          if (stepInBar === 4 || stepInBar === 12) this._playSnare(when, false);
          if (stepInBar % 4 === 2) this._playHat(when, true, 0.85);
        } else if (this.style === "swing") {
          if (stepInBar === 0) this._playKick(when, 0.55);
          if ([0, 4, 7, 8, 12, 15].includes(stepInBar)) this._playHat(when, stepInBar === 4 || stepInBar === 12, 0.72);
          if (stepInBar === 4 || stepInBar === 12) this._playSnare(when + 0.01, true);
        } else { // lofi
          if (stepInBar === 0 || stepInBar === 9) this._playKick(when, 0.85);
          if (stepInBar === 4 || stepInBar === 12) this._playSnare(when + 0.014, false);
          if (stepInBar % 2 === 0) this._playHat(when, false, 0.45);
        }

        // Chords & Sub Bass triggers
        const barSec = baseStepSec * 16;
        if (stepInBar === 0) {
          this.playChord(chord, { when, duration: barSec * 0.82, strumMs: 14, includeSub: false });
          this.playSubNote(chord.sub, { when, duration: barSec * 0.42 });
        } else if (this.style === "ukg" && (stepInBar === 6 || stepInBar === 10)) {
          this.playSubNote(chord.sub, { when, duration: baseStepSec * 3.2, velocity: 0.82 });
          if (stepInBar === 10) {
            this.playChord(chord, { when, duration: baseStepSec * 4.5, strumMs: 10, includeSub: false });
          }
        } else if (this.style === "swing" && (stepInBar === 4 || stepInBar === 8 || stepInBar === 12)) {
          // Walking Bass feel in Swing mode!
          const walkOffsets = { 4: 4, 8: 7, 12: 5 };
          this.playSubNote(chord.sub + (walkOffsets[stepInBar] || 0), { when, duration: baseStepSec * 3.5, velocity: 0.78 });
        }

        if (this.onTransportTick) {
          this.onTransportTick({ barIdx, stepInBar, beat: Math.floor(stepInBar / 4) + 1, chord });
        }

        this.currentStep = (this.currentStep + 1) % totalSteps;
        // Cycle of Fourths auto-modulation after completing full progression!
        if (this.currentStep === 0 && this.cycleFourths && this.onCycleKeyChange) {
          this.onCycleKeyChange();
        }
      };

      const stepIntervalMs = () => Math.max(45, (60000 / this.bpm) / 4);
      const scheduleNext = () => {
        if (!this.isPlaying) return;
        tick();
        this.timerId = setTimeout(scheduleNext, stepIntervalMs());
      };
      scheduleNext();
    }

    stopBacking() {
      this.isPlaying = false;
      if (this.timerId) {
        clearTimeout(this.timerId);
        this.timerId = null;
      }
    }

    // Live A/B Ear Experiments directly playable from Daily Lesson!
    playABExperiment(expType, state) {
      this.stopBacking();
      const ctx = this.ensureContext();
      const t0 = ctx.currentTime + 0.03;
      const chord = MT.buildChordVoicing("Bb", "m9", "rootless_a");

      if (expType === "mud_vs_clean") {
        if (state === "A") {
          // Muddy: turn off HPF + smash heavy octave root in LH alongside Kick
          this.setSynthParam("hpfOn", false);
          this._playKick(t0, 1.0);
          [34, 46, 53, ...chord.lh, ...chord.rh].forEach((m) =>
            this.playNote(m, { when: t0, duration: 1.5, velocity: 0.88, patchOverride: "serum_pad" })
          );
        } else {
          // Clean: 140Hz HPF ON + pure Rootless + dedicated Mono Sub + Sidechain
          this.setSynthParam("hpfOn", true);
          this._playKick(t0, 1.0);
          this.triggerSidechain(t0, 0.58, 0.22);
          this.playChord(chord, { when: t0, duration: 1.5, strumMs: 14, includeSub: true });
        }
      } else {
        // Rigid MIDI vs Fred UKG Swing + Sidechain
        const prog = MT.buildProgressionInKey("fred_emotional", "Ab").chords.slice(0, 2);
        const step = 60 / 132 / 4;
        for (let i = 0; i < 16; i++) {
          const swing = state === "B" && i % 2 === 1 ? step * 0.16 : 0;
          const w = t0 + i * step + swing;
          const ch = prog[i < 8 ? 0 : 1];
          if (i === 0 || i === 6 || i === 10) {
            this._playKick(w, 1.0);
            if (state === "B") this.triggerSidechain(w, 0.62, step * 2.4);
          }
          if (i === 4 || i === 12) this._playSnare(w + (state === "B" ? 0.009 : 0), true);
          if ([0, 2, 3, 5, 7, 8, 10, 11, 13, 15].includes(i)) this._playHat(w, i === 2 || i === 10, 0.72);
          if (i === 0 || i === 8) {
            this.playChord(ch, { when: w, duration: step * 7.2, strumMs: state === "B" ? 18 : 0, includeSub: true });
          }
        }
      }
    }

    getSpectrumData() {
      if (!this.analyser) return null;
      const arr = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.getByteFrequencyData(arr);
      return arr;
    }
  }

  global.StudioAudio = new StudioAudioEngine();
})(window);
