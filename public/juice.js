// Shared by Jam Out, Hit the Number and Crickillion: a seeded random, short sounds and small animations.
(function (root) {
  // The same text always gives the same run of numbers, in the browser and on the server.
  function random(text) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => {
      h = (h + 0x6d2b79f5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  let audio;
  const muted = () => { try { return localStorage.getItem('qpc-muted') === '1'; } catch { return false; } };
  function tone(freq, at, length, type) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    o.type = type; o.frequency.value = freq * (0.97 + Math.random() * 0.06);
    g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + length);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + length);
  }
  const SOUNDS = { tap: [[420, 0, .08]], good: [[520, 0, .1], [780, .08, .16]], bad: [[150, 0, .22, 'sawtooth']], win: [[520, 0, .12], [660, .1, .12], [880, .2, .3]] };
  function sound(name) {
    if (muted()) return;
    try {
      audio ||= new AudioContext();
      audio.resume();
      for (const [f, at, len, type] of SOUNDS[name]) tone(f, at, len, type || 'triangle');
    } catch {}
  }
  // The sound switch in a game's top line.
  function toggle(button) {
    const draw = () => { button.textContent = muted() ? '🔇' : '🔊'; button.setAttribute('aria-pressed', !muted()); };
    button.onclick = () => { try { localStorage.setItem('qpc-muted', muted() ? '0' : '1'); } catch {} draw(); };
    draw();
  }
  function play(el, name) { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); }
  root.Juice = { random, sound, toggle, play };
})(typeof window === 'undefined' ? globalThis : window);
