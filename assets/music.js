// The theme: an original tune in the style of 8-bit adventure games (D minor, dotted
// fanfare rhythm), synthesised in the browser with the Web Audio API, with no audio file.
// It starts only when the music button is tapped. Four voices, as on an 8-bit console:
// melody on a 25% pulse wave, arpeggios on a 12.5% pulse wave, bass on a triangle wave,
// snare from white noise.
(function (root) {
  const BPM = 140;
  const SIX = 60 / BPM / 4;             // length of a sixteenth note, in seconds

  // Melody: [note, length in sixteenths]; null is a rest. Eight bars of 16 sixteenths.
  const LEAD = [
    ["A4",4],["D5",4],["F5",6],["E5",2],
    ["D5",2],["E5",2],["F5",2],["G5",2],["A5",6],["G5",2],
    ["F5",4],["D5",4],["Bb4",6],["C5",2],
    ["D5",12],[null,4],
    ["C5",4],["F5",4],["A5",6],["G5",2],
    ["F5",2],["G5",2],["A5",2],["Bb5",2],["C6",6],["A5",2],
    ["G5",4],["E5",4],["C#5",6],["E5",2],
    ["D5",12],[null,4]
  ];
  // One chord per bar, played as a sixteenth-note arpeggio, with its root in the bass.
  const CHORDS = [["D4","F4","A4"],["D4","F4","A4"],["Bb3","D4","F4"],["D4","F4","A4"],
                  ["F4","A4","C5"],["F4","A4","C5"],["A3","C#4","E4"],["D4","F4","A4"]];
  const ROOTS  = ["D2","D2","Bb1","D2","F2","F2","A1","D2"];

  // Note name with optional accidental ("C#5", "Bb4") to frequency in Hz.
  function freq(note) {
    const base = { C:-9, D:-7, E:-5, F:-4, G:-2, A:0, B:2 }[note[0]];
    const acc = note[1] === "#" ? 1 : note[1] === "b" ? -1 : 0;
    const octave = parseInt(note.slice(acc ? 2 : 1), 10);
    return 440 * Math.pow(2, (base + acc + (octave - 4) * 12) / 12);
  }

  let audio = null, loopTimer = null, waves = null, noise = null;

  // Pulse wave with duty cycle d, from its Fourier series (32 harmonics).
  function pulseWave(d) {
    const n = 32, real = new Float32Array(n), imag = new Float32Array(n);
    for (let k = 1; k < n; k++) real[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * d);
    return audio.createPeriodicWave(real, imag);
  }

  // Schedules one note with a short 8-bit style envelope.
  function tone(wave, note, start, dur, vol) {
    const osc = audio.createOscillator(), gain = audio.createGain();
    if (typeof wave === "string") osc.type = wave; else osc.setPeriodicWave(wave);
    osc.frequency.value = freq(note);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.setValueAtTime(vol, start + dur * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + dur * 0.98);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + dur);
  }

  // Snare: a burst of white noise that dies away quickly.
  function snare(start) {
    const src = audio.createBufferSource(), gain = audio.createGain();
    src.buffer = noise;
    gain.gain.setValueAtTime(0.05, start);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + 0.09);
    src.connect(gain).connect(audio.destination);
    src.start(start);
    src.stop(start + 0.1);
  }

  // Schedules one full pass (8 bars) from t0, then schedules the next.
  function scheduleLoop(t0) {
    let t = t0;
    LEAD.forEach(([n, len]) => { if (n) tone(waves.lead, n, t, len * SIX, 0.05); t += len * SIX; });
    CHORDS.forEach((chord, bar) => {
      const b0 = t0 + bar * 16 * SIX;
      for (let i = 0; i < 16; i++) tone(waves.arp, chord[i % 3], b0 + i * SIX, SIX * 0.9, 0.018);
      for (let i = 0; i < 8; i++) {
        const root = ROOTS[bar];
        const note = i % 2 ? root.replace(/\d$/, o => String(+o + 1)) : root;  // root, then octave
        tone("triangle", note, b0 + i * 2 * SIX, SIX * 1.8, 0.14);
      }
      snare(b0 + 4 * SIX);
      snare(b0 + 12 * SIX);
    });
    const loopLen = CHORDS.length * 16 * SIX;
    loopTimer = setTimeout(() => scheduleLoop(t0 + loopLen), (loopLen - 0.25) * 1000);
  }

  // Builds the waves and the noise on the first tap, when browsers allow audio.
  function startMusic() {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    waves = { lead: pulseWave(0.25), arp: pulseWave(0.125) };
    noise = audio.createBuffer(1, audio.sampleRate * 0.1, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    scheduleLoop(audio.currentTime + 0.05);
  }

  // Stops the loop and releases the audio device.
  async function stopMusic() {
    clearTimeout(loopTimer);
    if (audio) await audio.close();
    audio = null;
  }

  root.Music = { start: startMusic, stop: stopMusic, isPlaying: () => audio !== null, freq };
})(globalThis);
