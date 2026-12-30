// The Help button, beside the player's name, and the rules popup. For games with something a player can forget once they are playing.
// Put the rules in <template id="rules">, link /help.css, and load this before the game's own script.
(function () {
  const rules = document.getElementById('rules'), box = document.createElement('dialog'), ask = document.createElement('button');
  box.className = 'rules-box';
  box.setAttribute('aria-labelledby', 'rules-title');
  box.innerHTML = '<h2 id="rules-title">How to play</h2><div class="rules-text"></div><p class="rules-note" role="status"></p><button type="button" class="rules-ok">Back to the game</button>';
  box.querySelector('.rules-text').append(rules.content);
  ask.type = 'button'; ask.className = 'rules-ask'; ask.textContent = 'Help';
  ask.setAttribute('aria-label', 'Help: how to play'); ask.setAttribute('aria-haspopup', 'dialog');
  const tag = document.querySelector('[data-me]'), line = document.createElement('div');
  line.className = 'me-line';
  tag.replaceWith(line);
  line.append(tag, ask);
  document.body.append(box);
  const note = box.querySelector('.rules-note'), opened = [], closed = [];
  let since = 0;
  ask.onclick = () => { if (box.open) return; since = performance.now(); note.textContent = ''; box.showModal(); box.scrollTop = 0; opened.forEach(run => run()); };
  box.querySelector('.rules-ok').onclick = () => box.close();
  box.onclick = e => { if (e.target === box) box.close(); }; // outside the text
  box.onclose = () => { const ms = performance.now() - since; closed.forEach(run => run(ms)); };
  // Some games listen for keys on the whole page; reading the rules must not play them.
  box.onkeydown = box.onkeyup = e => e.stopPropagation();
  window.Help = {
    get open() { return box.open; },
    // Stop the game in `pause`, and carry on in `resume(ms)`, where ms is how long the rules were open.
    on(pause, resume) { opened.push(pause); closed.push(resume); },
    // For a clock kept by the server (api/_games/_clock.js). `live()` gives the puzzle being timed, or null.
    // `send(action, index)` asks the server to 'pause' or 'resume' and gives back that puzzle; `sync(index, spent)` sets the clock on the page.
    timed(live, send, sync) {
      let index = null, paused, last = Promise.resolve();
      const ask = (action, i) => last = last.then(() => send(action, i)).catch(() => null); // one at a time, in order
      this.on(() => {
        index = live();
        if (index == null) return;
        const mine = paused = ask('pause', index);
        mine.then(ok => { if (box.open && mine === paused) note.textContent = ok ? 'The clock is paused for up to 30 seconds.' : 'The clock is still running.'; });
      }, async () => {
        const i = index; index = null;
        if (i == null) return;
        const now = await ask('resume', i);
        if (now?.spent != null) sync(i, now.spent);
      });
    }
  };
})();
