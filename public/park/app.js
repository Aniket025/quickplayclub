const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
ctx.scale(2,2);
const controls = [...document.querySelectorAll('[data-key]')];
const keys = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'];
const held = new Map();
const levels = [...document.querySelectorAll('#level button')];
const levelKeys = Object.keys(GAMES.park.levels);
let difficulty = Math.max(0,levelKeys.indexOf(new URLSearchParams(location.search).get('level')));
let day, round, inputs;
let s, background, last, elapsed;

function rect(x,y,w,h,color,r=0) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill();
}
function circle(x,y,r,color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
}
function text(label,x,y,size,color) {
  ctx.font = `900 ${size}px system-ui`;
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(label,x,y);
}
function glow(x,y,r,color) {
  const light = ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color); light.addColorStop(1,'transparent');
  circle(x,y,r,light);
}
function car(p,color,player=false) {
  ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.a || 0);
  if (player) {
    for (const y of [-13,13]) {
      const light = ctx.createLinearGradient(48,0,158,0);
      light.addColorStop(0,'#fff4b77a'); light.addColorStop(1,'#fff4b700');
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.moveTo(45,y-5); ctx.lineTo(158,y-33);
      ctx.lineTo(158,y+33); ctx.lineTo(45,y+5); ctx.fill();
      glow(-51,y,heldHas('Space')?40:23,'#ff4b52cc');
    }
  }
  ctx.shadowBlur=20; ctx.shadowColor='#070916bd';
  rect(-51,-20,104,51,'#10192385',12);
  ctx.shadowBlur=0;
  for (const y of [-22,22]) {
    ctx.save(); ctx.translate(32,y); ctx.rotate(p.steer || 0);
    rect(-10,-4,20,8,'#101a21',2); ctx.restore();
    rect(-41,y-4,18,8,'#101a21',2);
  }
  rect(-50,-24,100,48,color,11);
  rect(-48,-23,95,4,'#ffffff50',3);
  rect(-47,19,94,5,'#10182138',3);
  rect(-36,-19,64,38,'#142936',9);
  rect(-33,-15,58,30,'#305063',6);
  rect(-23,-20,35,40,'#172a38',5);
  rect(-24,-15,37,30,color,5);
  rect(-21,-14,30,3,'#ffffff50',2);
  for (const y of [-1,1]) {
    rect(15,y*23-4,6,8,color,3);
    rect(43,y*13-5,6,10,'#fffcdc',3);
    rect(-50,y*13-5,5,10,player && heldHas('Space')?'#ff2929':'#e94535',2);
    if (player) {
      rect(29,y*5-3,19,6,'#303638');
      rect(-49,y*5-3,12,6,'#303638');
    }
  }
  if (player) text('➤',-5,6,17,'#172935');
  ctx.restore();
}
function lot() {
  rect(0,0,900,460,'#282e44');
  glow(0,235,470,'#3399c236'); glow(860,230,440,'#a855dc33');
  for (let i=0;i<8500;i++) rect(Math.random()*900,Math.random()*460,1.5,1.5,'#ffffff0e');
  for (let x=0;x<900;x+=66) rect(x,229,34,3,'#b2c9ff38');
  for (let y=76;y<398;y+=32) rect(6,y,46,14,'#e1e8ff42',2);
  for (const x of [134,766]) text('➜',x,242,34,'#c7d6ff52');
  for (const y of [0,404]) {
    rect(0,y,900,56,'#171c30');
    for (let x=0;x<900;x+=45) {
      rect(x,y?404:8,44,48,'#505877');
      rect(x,y?404:48,44,8,x%90?'#a4aec9':'#697599');
      rect(x,y?414:44,44,2,'#272d49');
    }
    for (const x of [32,194,706,868]) {
      const cy = y ? 448 : 12;
      circle(x+6,cy+7,35,'#142b2f42');
      circle(x,cy,33,'#104553'); circle(x-7,cy-6,26,'#156861');
      circle(x+12,cy-6,16,'#218579'); circle(x-12,cy-14,14,'#36a282');
    }
    for (const x of [110,325,575,790]) {
      const cy=y?427:33;
      glow(x,cy,115,x<450?'#51dfff80':'#e681ff88');
      rect(x-20,cy-6,40,12,'#15182e',4);
      rect(x-17,cy-3,34,6,x<450?'#a2ffff':'#ffc1ff',3);
    }
    for (const x of [230,612]) for(let i=0;i<3;i++)
      rect(x,y+14+i*7,58,5,'#bd886b',2);
    text(y?'N E O N   Q U A Y':`B A Y   0 ${difficulty+1}`,450,y+33,13,'#edeaff');
  }
  for (const x of [125,267,434,614,736,856]) rect(x,320,3,81,'#e4ebda66');
  s.cars.forEach((p,i)=>car(p,['#7ea8e3','#fa756c','#c7c5ef','#59c8b6','#e1e5f2','#997bdd'][i]));
  for (const {x,y} of s.cones) {
    rect(x-11,y-10,22,22,'#27323b',4);
    circle(x,y,10,'#fc7036'); circle(x,y,7,'white'); circle(x,y,4,'#fc7036');
  }
  background = document.createElement('canvas');
  background.width = canvas.width; background.height = canvas.height;
  background.getContext('2d').drawImage(canvas,0,0);
}
function draw() {
  ctx.drawImage(background,0,0,900,460);
  const left = 450-s.gap/2;
  rect(left,60,s.gap,80,s.inside?'#5affaa90':'#27ffb72f',6);
  ctx.save();ctx.shadowBlur=16;ctx.shadowColor='#52ffc2';
  ctx.strokeStyle = '#6dffd9'; ctx.lineWidth = 3; ctx.setLineDash([10,6]);
  ctx.strokeRect(left,60,s.gap,80); ctx.setLineDash([]);
  text('P',450,114,40,'#b1ffdd');ctx.restore();
  text('PARK HERE',450,162,13,'#afffdc');
  // Preview the rear axle's path at the current steering angle.
  if (difficulty<2 && s.v<=0 && !s.inside && !s.done) {
    let a=s.a, x=s.x-32*Math.cos(a), y=s.y-32*Math.sin(a);
    for(let i=1;i<=12;i++){
      x-=9*Math.cos(a); y-=9*Math.sin(a);
      a-=9*Math.tan(s.steer)/64;
      if(i>2 && y>56 && y<404) circle(x,y,2.2,'#ffdc66bd');
    }
  }
  car(s,'#ffcd29',true);
  const seconds = Math.ceil((3600-s.ticks)/60);
  $('time').textContent = seconds===60?'1:00':'0:'+String(seconds).padStart(2,'0');
  $('clock').value = 3600-s.ticks;
  $('time').classList.toggle('low',seconds<=10);
  $('hits').classList.toggle('low',s.hits>0);
  $('speed').textContent = Math.round(Math.abs(s.v)*10);
  $('gear').textContent = s.v>0?'D':s.v<0?'R':'N';
  $('hits').textContent = s.hits;
  const hint = s.done ? 'Restart or choose another difficulty.' :
    s.blocked ? 'Bump! Change direction to pull away.' :
    s.inside ? 'Brake now to finish!' :
    !s.ticks ? 'Reverse straight, then left, then right. Stop inside the green bay.' :
    s.x>640 && Math.abs(s.a)<.1 ? 'Keep reversing straight ↓' :
    s.x>553 && s.y>180 ? 'Reverse left ↓ + ← to swing into the bay.' :
    s.a>.15 && s.y<220 ? 'Keep reversing and steer right ↓ + → to straighten.' :
    'Line up with the curb and stop fully inside the bay.';
  if ($('hint').textContent!==hint) $('hint').textContent = hint;
}
function reset() {
  held.clear();
  controls.forEach(b=>b.classList.remove('held'));
  day = new Date().toLocaleDateString('en-CA');
  round = 0;
  try {
    const saved = JSON.parse(localStorage.getItem('qpc-park'));
    if (saved?.day===day && Number.isInteger(saved.round)) round = saved.round;
  } catch {}
  if (!Rounds.key(day,round)) round = 0;
  inputs = [];
  s = Park.start(difficulty,Rounds.key(day,round));
  levels.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===difficulty)));
  $('board').href = '/leaderboards/?game=park&level='+levelKeys[difficulty];
  $('rank').textContent = '';
  $('result').querySelector('.me-ask')?.remove();
  $('bay').textContent = `Bay 0${difficulty+1}`;
  elapsed = 0; last = performance.now();
  $('result').hidden = true;
  lot(); draw();
}
async function finish() {
  $('result').hidden = false;
  $('title').textContent = s.inside ? `Parked! ${s.score}/100` : 'Time’s up!';
  $('details').textContent = s.inside ? `${s.accuracy}% accuracy · ${(s.ticks/60).toFixed(1)}s · ${s.hits} bumps` :
    'Try reversing in a gentle S curve.';
  if (!s.inside) return;
  const finished = s;
  const board = await Club.score('park',day,levelKeys[difficulty],{round,inputs});
  if (finished!==s) return;
  $('rank').textContent = board?.rank ? Club.place(board) : 'Leaderboard unavailable. Your score is shown above.';
  if (board?.rank) Names.ask($('rank'));
}
function heldHas(code) { return [...held.values()].includes(code); }
function frame(now) {
  const input = keys.reduce((n,k,i)=>heldHas(k)?n|(1<<i):n,0);
  if (!s.done && (s.ticks || input)) {
    elapsed += now-last;
    while (elapsed>=1000/60 && !s.done) {
      if (!s.ticks) {
        Club.played('park',Club.round(day,round));
        try { localStorage.setItem('qpc-park',JSON.stringify({day,round:round+1})); } catch {}
      }
      inputs.push(input);
      Park.step(s,input);
      elapsed -= 1000/60;
    }
    draw();
    if (s.done) finish();
  }
  last = now;
  requestAnimationFrame(frame);
}
function press(id,code) {
  if (code) held.set(id,code); else held.delete(id);
  for (const b of controls) b.classList.toggle('held',heldHas(b.dataset.key));
}
for (const b of controls) {
  b.onpointerdown = e => {
    e.preventDefault(); b.setPointerCapture(e.pointerId); press(e.pointerId,b.dataset.key);
  };
  b.onlostpointercapture = e => press(e.pointerId);
  b.oncontextmenu = e => e.preventDefault();
}
window.onkeydown = e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.tagName==='SELECT') return;
  if (e.code==='KeyR') return reset();
  const code = ({KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'ArrowLeft',KeyD:'ArrowRight'})[e.code] || e.code;
  if (!keys.includes(code)) return;
  e.preventDefault(); press(e.code,code);
};
window.onkeyup = e => press(e.code);
window.onblur = () => { held.clear(); press('blur'); };
levels.forEach((button,index) => button.onclick = () => {
  difficulty = index;
  reset();
});
$('reset').onclick = $('again').onclick = reset;
reset();
requestAnimationFrame(frame);
