// audio.js — sound effects and music, synthesised with WebAudio (no audio files)
const SFX = (() => {
  let ac = null, master = null, musicBus = null, noiseBuf = null;
  let muted = false, song = null, step = 0, nextT = 0, timer = null;
  const N = n => 440 * Math.pow(2, (n - 69) / 12);

  function unlock() {
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = 0.32; master.connect(ac.destination);
        musicBus = ac.createGain(); musicBus.gain.value = 0.45; musicBus.connect(master);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      } catch (e) { ac = null; }
    }
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
  }

  function tone(f, dur, type = 'square', vol = 0.18, slide = 0, when = 0, dest = master) {
    if (!ac || muted) return;
    const t = ac.currentTime + Math.max(0, when);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.03);
  }

  function noise(dur, vol = 0.2, when = 0, freq = 1000, dest = master) {
    if (!ac || muted) return;
    const t = ac.currentTime + Math.max(0, when);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + dur + 0.03);
  }

  const arp = (notes, gap, type = 'square', vol = 0.15, len = 0.12) =>
    notes.forEach((n, i) => tone(N(n), len, type, vol, 0, i * gap));

  // ---- Music: original tunes over the Andalusian cadence (Am - G - F - E) ----
  const SONGS = {
    main: {
      tempo: 0.15,
      lead: [76,0,74,76, 77,76,74,72, 74,0,72,74, 76,74,72,71, 72,0,71,72, 74,72,71,69, 68,0,69,71, 72,71,68,0,
             69,72,76,0, 81,0,79,77, 79,0,77,76, 74,0,76,77, 77,76,74,72, 74,72,71,69, 71,0,68,0, 64,0,0,0],
      bass: [45,57,45,57, 45,57,45,57, 43,55,43,55, 43,55,43,55, 41,53,41,53, 41,53,41,53, 40,52,40,52, 40,52,40,52]
    },
    castle: {
      tempo: 0.14,
      lead: [69,0,72,0, 71,69,68,0, 69,0,64,0, 65,0,64,0, 69,72,74,76, 77,0,76,74, 76,74,72,71, 68,0,64,0,
             81,0,79,0, 77,76,74,0, 76,0,72,0, 74,0,71,0, 72,71,69,68, 69,71,72,74, 76,0,68,0, 69,0,0,0],
      bass: [45,45,57,45, 43,43,55,43, 41,41,53,41, 40,40,52,40]
    },
    boss: {
      tempo: 0.12,
      lead: [69,70,69,0, 69,70,72,70, 69,0,68,0, 69,0,0,0, 76,77,76,0, 74,76,77,76, 74,0,73,0, 74,0,0,0],
      bass: [45,45,45,46, 45,45,45,46, 45,45,45,46, 44,44,44,40]
    }
  };

  function schedule() {
    if (!ac || !song) return;
    while (nextT < ac.currentTime + 0.12) {
      const s = SONGS[song.name], tr = song.tr || 0;
      const n = s.lead[step % s.lead.length], b = s.bass[step % s.bass.length];
      if (!muted) {
        if (n) tone(N(n + tr), s.tempo * 0.9, 'square', 0.09, 0, nextT - ac.currentTime, musicBus);
        if (b) tone(N(b + tr), s.tempo * 0.95, 'triangle', 0.22, 0, nextT - ac.currentTime, musicBus);
        if (step % 4 === 0) tone(110, 0.08, 'sine', 0.35, 40, nextT - ac.currentTime, musicBus);
        if (step % 2 === 1) noise(0.03, 0.07, nextT - ac.currentTime, 7000, musicBus);
      }
      nextT += s.tempo; step++;
    }
  }

  function music(name, tr = 0) {
    stopMusic();
    if (!ac) return;
    song = { name, tr }; step = 0; nextT = ac.currentTime + 0.05;
    timer = setInterval(schedule, 25); schedule();
  }
  function stopMusic() { if (timer) clearInterval(timer); timer = null; song = null; }

  return {
    unlock, music, stopMusic,
    get muted() { return muted; },
    toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.32; return muted; },
    jump()  { tone(300, 0.16, 'square', 0.12, 700); },
    coin()  { tone(N(83), 0.07, 'square', 0.12); tone(N(88), 0.28, 'square', 0.12, 0, 0.07); },
    stomp() { tone(260, 0.12, 'square', 0.18, 60); noise(0.08, 0.15, 0, 600); },
    bump()  { tone(130, 0.09, 'triangle', 0.3, 80); },
    brk()   { noise(0.28, 0.32, 0, 500); tone(90, 0.15, 'square', 0.12, 40); },
    sprout(){ arp([60,64,67,72,64,67,72,76], 0.04, 'square', 0.1, 0.08); },
    power() { arp([67,71,74,79,71,74,79,83,74,79,83,86], 0.045, 'square', 0.11, 0.09); },
    life()  { arp([76,79,88,84,86,91], 0.08, 'square', 0.12, 0.1); },
    hurt()  { tone(500, 0.35, 'sawtooth', 0.12, 120); },
    slash() { noise(0.12, 0.22, 0, 2500); tone(1100, 0.08, 'sawtooth', 0.04, 300); },
    arrow() { tone(900, 0.07, 'triangle', 0.1, 400); },
    kick()  { tone(220, 0.1, 'square', 0.15, 900); },
    tick()  { tone(1400, 0.03, 'square', 0.04); },
    bossHit(){ tone(160, 0.25, 'square', 0.25, 50); noise(0.2, 0.25, 0, 400); },
    horse() { arp([67,72,76,79,84,79,84,88], 0.06, 'square', 0.11, 0.1); },
    die()   { stopMusic(); arp([72,71,70,69, 0,65,64,60], 0.13, 'square', 0.13, 0.14); },
    clear() { stopMusic(); arp([69,72,76,81,0,79,81,0,76,77,79,81], 0.11, 'square', 0.13, 0.16);
              arp([45,0,0,0,52,0,0,0,57], 0.11, 'triangle', 0.25, 0.3); },
    over()  { stopMusic(); arp([69,0,64,0,60,0,57,56,57], 0.18, 'triangle', 0.25, 0.3); },
    win()   { stopMusic(); arp([69,72,76,81,76,81,84,88,0,86,88,93], 0.12, 'square', 0.13, 0.2); }
  };
})();
