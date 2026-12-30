// The player's name, shown and changed in place. Put <div class="nametag" data-me></div> where it should appear.
// Names.ask(line) offers a name right after a result, only to players who have not picked one.
(function () {
  const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; };
  const tags = new Set();
  const refresh = () => tags.forEach(t => t.isConnected ? t.querySelector('form') || show(t) : tags.delete(t));

  function show(box, saved) {
    const picked = Club.chosen(), b = el('button', 'me-tag');
    b.type = 'button';
    b.append(el('span', 'me-say', picked ? 'Playing as' : 'You’re'), el('b', 'me-name', Club.name()), el('span', 'me-edit', saved ? '✓ Saved' : picked ? 'Edit' : 'Change'));
    if (!saved) b.lastChild.prepend(el('span', 'me-pen', '✏️ '));
    b.onclick = () => edit(box);
    box.classList.toggle('me-new', !picked);
    box.replaceChildren(b);
    if (!picked && box.dataset.me === 'note') box.append(el('small', 'me-note', 'Others see this on the leaderboards.'));
  }

  function edit(box, title, focus = true, saved = () => {}) {
    const form = el('form', 'me-form'), row = el('div', 'me-row'), input = el('input', 'me-input'), save = el('button', 'me-save', 'Save'), say = el('p', 'me-note', 'Up to 12 letters. Others can see it.');
    const label = el('label', 'me-title', title || 'Your name');
    input.id = 'me-' + Math.random().toString(36).slice(2); label.htmlFor = input.id;
    input.maxLength = 12; input.autocomplete = 'nickname'; input.enterKeyHint = 'done'; input.spellcheck = false;
    input.value = Club.chosen(); input.placeholder = 'Type your name';
    say.setAttribute('role', 'status');
    row.append(input, save); form.append(label, row, say);
    // Some games listen for keys on the whole page; typing a name must not play them.
    form.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape' && !title) { show(box); box.querySelector('button').focus(); } };
    form.onkeyup = e => e.stopPropagation();
    form.onsubmit = async e => {
      e.preventDefault();
      if (title && !Club.clean(input.value)) { say.textContent = 'Type a name first.'; return input.focus(); }
      save.disabled = true; say.textContent = 'Saving…';
      const ok = await Club.setName(input.value);
      save.disabled = false;
      if (!ok) { say.textContent = 'Could not save. Check your connection and try again.'; return; }
      saved(); refresh(); show(box, true);
      box.querySelector('button').focus({ preventScroll: true });
      setTimeout(refresh, 2500);
    };
    box.replaceChildren(form);
    if (focus) { input.focus(); input.select(); }
  }

  window.Names = {
    ask(line) {
      if (Club.chosen() || !line?.isConnected || line.parentNode.querySelector('.me-ask')) return;
      const box = el('div', 'nametag me-ask'), old = Club.name();
      line.after(box);
      tags.add(box);
      edit(box, `You’re on the board as ${Club.name()}. What should we call you?`, false, () => { line.textContent = line.textContent.replace(old, Club.name()); });
    },
    // Pages that redraw themselves call this after drawing.
    fill() {
      document.querySelectorAll('[data-me]').forEach(box => { if (!tags.has(box)) { tags.add(box); show(box); } });
    }
  };
  Names.fill();
  Club.ready.then(refresh);
  addEventListener('pageshow', refresh); // coming back with the Back button
})();
