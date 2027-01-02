// Fixed 60 Hz bicycle model. Positions are in lot pixels, angles in radians.
(function (root) {
  function start(level,key) {
    const gap = [260, 200, 164, 144][level];
    const cars = [395-gap/2,505+gap/2].map(x => ({x,y:100}));
    cars.push({x:186,y:362},{x:350,y:362},{x:676,y:362},{x:796,y:362});
    const cones = [{x:84,y:196},{x:827,y:286}];
    if (level === 3) cones.push({x:364,y:210},{x:740,y:156});
    // Vary the approach distance slightly for each round.
    const offset = (Date.parse(key)/86400000 % 25)-12;
    return {x:682+offset,y:220,a:0,v:0,steer:0,ticks:0,hits:0,gap,cars,cones};
  }

  function collision(s) {
    const c = Math.cos(s.a), d = Math.sin(s.a);
    const w = 50*Math.abs(c)+24*Math.abs(d), h = 50*Math.abs(d)+24*Math.abs(c);
    if (s.x<w || s.x>900-w || s.y<56+h || s.y>404-h) return true;
    // Test separation along the axes of both cars.
    for (const car of s.cars) {
      const x = car.x-s.x, y = car.y-s.y;
      if (Math.abs(x)<w+50 && Math.abs(y)<h+24 &&
          Math.abs(x*c+y*d)<50+w && Math.abs(y*c-x*d)<24+h) return true;
    }
    return s.cones.some(p => {
      const x = p.x-s.x, y = p.y-s.y;
      return Math.hypot(Math.max(0,Math.abs(x*c+y*d)-50),Math.max(0,Math.abs(y*c-x*d)-24))<11;
    });
  }

  function step(s, input) {
    if (s.done) return;
    s.ticks++;
    const turn = ((input>>1)&1)-(input&1), drive = ((input>>2)&1)-((input>>3)&1);
    const approach = (a,b,n) => a+Math.max(-n,Math.min(n,b-a));
    s.steer = approach(s.steer,turn*.58,.0275);
    s.v = input&16 ? approach(s.v,0,.0575) : approach(s.v,drive*1.15,drive ? .01375 : .02375);
    const a = s.a+s.v*Math.tan(s.steer)/64;
    // Rotate about the rear axle, then convert back to the car centre.
    const x = s.x+(s.v-32)*Math.cos(s.a)+32*Math.cos(a);
    const y = s.y+(s.v-32)*Math.sin(s.a)+32*Math.sin(a);
    if (collision({...s,x,y,a})) {
      if (!s.blocked) s.hits++;
      s.blocked = true;
      s.v = 0;
    } else {
      Object.assign(s,{x,y,a,blocked:false});
    }
    const dx = Math.abs(s.x-450), dy = Math.abs(s.y-100);
    const angle = Math.asin(Math.abs(Math.sin(s.a)));
    s.inside = dx+50*Math.cos(angle)+24*Math.sin(angle)<=s.gap/2 &&
      dy+24*Math.cos(angle)+50*Math.sin(angle)<=40 && angle<.2;
    if (s.inside && !s.v) {
      s.accuracy = Math.round(100-30*dx/(s.gap/2-50)-30*dy/16-40*angle/.2);
      s.score = Math.round(s.accuracy/2)+Math.ceil((3600-s.ticks)/120)+Math.max(0,20-5*s.hits);
      s.done = true;
    }
    if (s.ticks>=3600) s.done = true;
  }
  root.Park = {start,step};
})(globalThis);
