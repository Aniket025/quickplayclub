// The SVG is a locally rendered street map. It never requests the player's location.
(function (game) {
  const width = 1100, height = 1000;
  const clamp = (n, max) => Math.max(0, Math.min(n, max));
  function map(container, { guess, locations = [], onPick, onVisit }) {
    const viewport = document.createElement('div');
    viewport.className = 'viewport';
    viewport.innerHTML = '<div class="terrain"><img draggable="false" src="bengaluru.svg" alt="Central Bengaluru street map"></div>';
    const terrain = viewport.firstChild;
    const controls = document.createElement('div');
    controls.className = 'map-tools';
    controls.innerHTML = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>' +
      '<button aria-label="Zoom out">−</button><button aria-label="Zoom in">+</button>';
    const [, out, into] = controls.children;
    container.append(viewport, controls);
    let z = 1, pin = guess;
    const position = (el, [x, y]) => {
      el.style.left = x / width * 100 + '%';
      el.style.top = y / height * 100 + '%';
    };
    function marker(title, where, type, visit) {
      const el = document.createElement(visit ? 'button' : 'span');
      el.className = 'marker ' + type;
      el.title = title;
      if (visit) {
        el.setAttribute('aria-label', title);
        el.onclick = visit;
      }
      el.innerHTML = '<svg aria-hidden="true"><use href="#pin"/></svg>';
      terrain.append(el);
      position(el, where);
      return el;
    }
    for (const place of locations) marker(place.name, [place.x, place.y], 'found', onVisit && (() => onVisit(place)));
    const target = marker('Your pin', pin || [0, 0], 'pick');
    target.hidden = !pin;
    if (pin && locations.length === 1) {
      const loc = locations[0];
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      line.setAttribute('viewBox', '0 0 1100 1000');
      line.innerHTML = '<path d="M' + pin.join(' ') + 'L' + loc.x + ' ' + loc.y + '"/>';
      terrain.prepend(line);
    }
    const ratio = () => terrain.getBoundingClientRect().width / width;
    const aim = ([x, y]) => {
      viewport.scrollLeft = x * ratio() - viewport.clientWidth / 2;
      viewport.scrollTop = y * ratio() - viewport.clientHeight / 2;
    };
    function zoom(next) {
      const centre = pin || [(viewport.scrollLeft + viewport.clientWidth / 2) / ratio(),
        (viewport.scrollTop + viewport.clientHeight / 2) / ratio()];
      z = next;
      terrain.style.width = z * 100 + '%';
      out.disabled = z === 1;
      into.disabled = z === 4;
      aim(centre);
    }
    out.onclick = () => zoom(z / 2);
    into.onclick = () => zoom(z * 2);
    out.disabled = true;
    if (!onPick) return;
    viewport.tabIndex = 0;
    viewport.setAttribute('role', 'group');
    viewport.setAttribute('aria-label', 'Place a pin by tapping the map or using the arrow keys');
    viewport.classList.add('interactive');
    function set(x, y) {
      pin = [clamp(Math.round(x), width), clamp(Math.round(y), height)];
      position(target, pin);
      target.hidden = false;
      onPick(pin);
    }
    viewport.onkeydown = e => {
      const step = e.shiftKey ? 20 : 3;
      const dir = { ArrowRight: [step, 0], ArrowLeft: [-step, 0], ArrowDown: [0, step], ArrowUp: [0, -step] }[e.key];
      if (!dir) return;
      e.preventDefault();
      const [x, y] = pin || [width / 2, height / 2];
      set(x + dir[0], y + dir[1]);
      aim(pin);
    };
    let start;
    viewport.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      start = { x: e.clientX, y: e.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
      viewport.setPointerCapture(e.pointerId);
    };
    viewport.onpointermove = e => {
      if (!start || !e.isPrimary) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.hypot(dx, dy) > 6) start.moved = true;
      if (start.moved) {
        viewport.scrollLeft = start.left - dx;
        viewport.scrollTop = start.top - dy;
      }
    };
    viewport.onpointerup = e => {
      if (!start || !e.isPrimary) return;
      if (!start.moved) {
        const rect = terrain.getBoundingClientRect();
        set((e.clientX - rect.left) / ratio(), (e.clientY - rect.top) / ratio());
      }
      start = null;
    };
    viewport.onlostpointercapture = () => { start = null; };
  }
  game.map = map;
})(BeenHere);
