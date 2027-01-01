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
  let audio, out;
  const muted = () => { try { return localStorage.getItem('qpc-muted') === '1'; } catch { return false; } };
  const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // A note with a short fade in (no click) that can slide to a second pitch.
  function tone([freq, at, length, level, slide], step) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    const rise = 2 ** (Math.min(step, 12) / 12) * (0.985 + Math.random() * 0.03);
    o.type = 'triangle'; o.frequency.setValueAtTime(freq * rise, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide * rise, t + length);
    const loud = level * (0.9 + Math.random() * 0.2);
    g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + length);
    o.connect(g).connect(out); o.start(t); o.stop(t + length + 0.02);
  }
  // [pitch, start, length, loudness, pitch to slide to]
  const SOUNDS = {
    tap: [[440, 0, .07, .12]],
    go: [[330, 0, .16, .2, 660]],
    good: [[523, 0, .11, .18], [784, .07, .17, .18]],
    bad: [[196, 0, .2, .28, 98], [147, .04, .18, .18, 82]],
    tick: [[880, 0, .05, .1]],
    win: [[523, 0, .14, .18], [659, .09, .14, .18], [784, .18, .14, .18], [1047, .27, .36, .2]]
  };
  // `step` raises a sound a semitone at a time, for a run of good moves.
  function sound(name, step = 0) {
    if (muted()) return;
    try {
      if (!audio) {
        audio = new AudioContext();
        out = audio.createDynamicsCompressor(); // stops stacked notes from clipping
        out.connect(audio.destination);
      }
      audio.resume();
      for (const note of SOUNDS[name]) tone(note, step);
    } catch {}
  }
  // The sound switch in a game's top line.
  function toggle(button) {
    const draw = () => { button.textContent = muted() ? '🔇' : '🔊'; button.setAttribute('aria-pressed', !muted()); };
    button.onclick = () => { try { localStorage.setItem('qpc-muted', muted() ? '0' : '1'); } catch {} draw(); };
    draw();
  }
  function play(el, name) { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); }
  // Count a score up to its value. The element already reads right if frames never run.
  function count(el, to, ms = 700) {
    el.textContent = to;
    if (calm() || !to) return;
    const from = performance.now();
    el.textContent = 0;
    const step = now => {
      const k = Math.min(1, (now - from) / ms);
      el.textContent = Math.round(to * (1 - (1 - k) ** 3));
      if (k < 1 && el.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(() => { el.textContent = to; }, ms + 100);
  }
  // A shower of confetti out of an element, for the big moments only.
  function burst(el, pieces = 24) {
    if (calm()) return;
    const box = el.getBoundingClientRect(), hues = ['#ffd23f', '#33e1ed', '#ff4f8b', '#4ade80'];
    for (let i = 0; i < pieces; i++) {
      const bit = document.createElement('i');
      bit.className = 'bit'; bit.setAttribute('aria-hidden', 'true');
      bit.style.cssText = `left:${box.left + box.width / 2}px;top:${box.top + box.height / 2}px;background:${hues[i % 4]};--x:${Math.round((Math.random() - .5) * 300)}px;--y:${Math.round((Math.random() - .65) * 240)}px`;
      document.body.append(bit);
      setTimeout(() => bit.remove(), 900);
    }
  }
  root.Juice = { random, sound, toggle, play, count, burst, calm };
})(typeof window === 'undefined' ? globalThis : window);
