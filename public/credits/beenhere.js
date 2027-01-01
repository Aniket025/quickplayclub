// Full photo attributions, kept separate from the game to avoid spoiling its clues.
const section = document.getElementById('beenhere');
function creditLink(text, href) {
  const a = document.createElement('a');
  a.textContent = text;
  a.href = href;
  return a;
}
section.ontoggle = async () => {
  if (!section.open) return;
  section.ontoggle = null;
  try {
    const credits = await (await fetch('/beenhere/credits.json')).json();
    const list = document.createElement('ul');
    for (const c of Object.values(credits)) {
      const li = document.createElement('li');
      li.append(creditLink(c.name, c.source), ' by ' + c.author + ' · ', creditLink(c.license, c.link));
      list.append(li);
    }
    section.append(list);
  } catch {
    section.append(creditLink('Open the full photo records', '/beenhere/credits.json'));
  }
};
if (location.hash === '#beenhere') section.open = true;
