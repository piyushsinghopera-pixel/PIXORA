/**
 * MUSUBI — original generative ambience engine.
 *
 * A Suzume-inspired (NOT the copyrighted RADWIMPS soundtrack) piece of
 * music generated live with the Web Audio API:
 *  - slow emotional pad chords (D – Bm – G – Em add9)
 *  - sparse piano/koto-like plucks on a Japanese yo-pentatonic scale
 *  - a wide echo so every note feels like it is floating over the sky
 *
 * Nothing is downloaded. Everything is synthesised in the browser,
 * so it works offline, on Vercel, and never risks a copyright strike.
 */

type AmbienceHandle = {
  stop: () => void;
};

const YOKO_SCALE = [
  293.66, // D4
  329.63, // E4
  369.99, // F#4
  440.0, //  A4
  493.88, // B4
  587.33, // D5
  659.25, // E5
  739.99, // F#5
  880.0, //  A5
];

// Chord roots + colour tones, one chord every 8 seconds.
const CHORDS: { root: number; tones: number[] }[] = [
  { root: 146.83, tones: [293.66, 369.99, 440.0, 659.25] }, // D add9
  { root: 123.47, tones: [246.94, 293.66, 369.99, 587.33] }, // Bm add9
  { root: 98.0, tones: [246.94, 293.66, 392.0, 587.33] }, // G add9
  { root: 82.41, tones: [246.94, 329.63, 392.0, 493.88] }, // Em7
];

export function startAmbience(): AmbienceHandle {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();

  const master = ctx.createGain();
  master.gain.value = 0;
  master.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 2.5);
  master.connect(ctx.destination);

  // Spacious echo (feedback delay) — the "sky" around every note.
  const delay = ctx.createDelay(2);
  delay.delayTime.value = 0.42;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.38;
  const wet = ctx.createGain();
  wet.gain.value = 0.35;
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(wet);
  wet.connect(master);

  // Soft low-pass for warmth.
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 3200;
  tone.connect(master);
  tone.connect(delay);

  let stopped = false;
  const timers: number[] = [];
  const padNodes: OscillatorNode[] = [];

  function playPad(chord: (typeof CHORDS)[number]) {
    const t = ctx.currentTime;
    const notes = [chord.root, ...chord.tones.slice(0, 3)];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? "sine" : "triangle";
      osc.frequency.value = freq;
      osc.detune.value = i * 3 - 3;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.10 : 0.045, t + 2.2);
      g.gain.setValueAtTime(i === 0 ? 0.10 : 0.045, t + 5.8);
      g.gain.linearRampToValueAtTime(0, t + 8.4);
      osc.connect(g);
      g.connect(tone);
      osc.start(t);
      osc.stop(t + 8.5);
      padNodes.push(osc);
    });
  }

  function pluck(freq: number, velocity = 0.16) {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const harm = ctx.createOscillator();
    harm.type = "sine";
    harm.frequency.value = freq * 2;
    const g = ctx.createGain();
    const hg = ctx.createGain();
    hg.gain.value = 0.35;
    g.gain.setValueAtTime(velocity, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    osc.connect(g);
    harm.connect(hg);
    hg.connect(g);
    g.connect(tone);
    osc.start(t);
    harm.start(t);
    osc.stop(t + 2.7);
    harm.stop(t + 2.7);
  }

  // Pad progression
  let chordIdx = 0;
  const playNextChord = () => {
    if (stopped) return;
    playPad(CHORDS[chordIdx % CHORDS.length]);
    chordIdx += 1;
    timers.push(window.setTimeout(playNextChord, 8000));
  };
  playNextChord();

  // Sparse melody — a gentle random walk on the yo scale, with rests.
  let noteIdx = 4;
  const playNextNote = () => {
    if (stopped) return;
    const step = Math.floor(Math.random() * 5) - 2;
    noteIdx = Math.min(YOKO_SCALE.length - 1, Math.max(0, noteIdx + step));
    if (Math.random() > 0.22) {
      pluck(YOKO_SCALE[noteIdx], 0.10 + Math.random() * 0.10);
      if (Math.random() < 0.18) {
        // occasional soft harmony a third above
        const h = Math.min(YOKO_SCALE.length - 1, noteIdx + 2);
        window.setTimeout(() => !stopped && pluck(YOKO_SCALE[h], 0.06), 180);
      }
    }
    timers.push(window.setTimeout(playNextNote, 900 + Math.random() * 1400));
  };
  timers.push(window.setTimeout(playNextNote, 1200));

  // Very soft breeze (filtered noise) under everything.
  const noiseLen = ctx.sampleRate * 2;
  const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < noiseLen; i += 1) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuf;
  noise.loop = true;
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = "bandpass";
  noiseFilter.frequency.value = 480;
  noiseFilter.Q.value = 0.6;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.016;
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(master);
  noise.start();

  return {
    stop() {
      stopped = true;
      timers.forEach((t) => window.clearTimeout(t));
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(0, t + 0.8);
      padNodes.forEach((n) => {
        try {
          n.stop(t + 0.9);
        } catch {
          /* already stopped */
        }
      });
      try {
        noise.stop(t + 0.9);
      } catch {
        /* noop */
      }
      window.setTimeout(() => {
        void ctx.close().catch(() => undefined);
      }, 1000);
    },
  };
}
