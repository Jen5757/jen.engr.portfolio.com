
const $ = s => document.querySelector(s);
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const lerp = (a,b,t) => a + (b-a)*t;

/* ============ Slingshot in a square bubble box ============ */
const sc = $('#sling'), sx = sc.getContext('2d'); sx.scale(2,2);
const S = 400, R = 16, A = {x:200,y:300}, PL = {x:138,y:250}, PR = {x:262,y:250};
const sl = {x:A.x, y:A.y, vx:0, vy:0, drag:false, n:0, trail:[], used:false};

function pt(e,c){ const r=c.getBoundingClientRect(); return {x:(e.clientX-r.left)*S/r.width, y:(e.clientY-r.top)*S/r.height}; }
sc.addEventListener('pointerdown', e => {
  const p = pt(e,sc);
  if (Math.hypot(p.x-sl.x, p.y-sl.y) < R+20) { sl.drag = true; sl.vx = sl.vy = 0; sc.setPointerCapture(e.pointerId); move(e); }
});
function move(e){
  if (!sl.drag) return;
  const p = pt(e,sc); let dx = p.x-A.x, dy = p.y-A.y; const d = Math.hypot(dx,dy), m = 120;
  if (d > m) { dx *= m/d; dy *= m/d; }
  sl.x = clamp(A.x+dx, R, S-R); sl.y = clamp(A.y+dy, R, S-R);
}
sc.addEventListener('pointermove', move);
function release(){
  if (!sl.drag) return;
  sl.drag = false; sl.used = true;
  sl.vx = (A.x-sl.x)*9; sl.vy = (A.y-sl.y)*9;
}
sc.addEventListener('pointerup', release);
sc.addEventListener('pointercancel', release);
$('#reset').onclick = () => { Object.assign(sl,{x:A.x,y:A.y,vx:0,vy:0,drag:false,n:0,trail:[]}); $('#bounces').textContent = 0; };
$('#shoot').onclick = () => {
  const a = -Math.PI/2 + (Math.random()-.5)*2.2, s = 650 + Math.random()*350;
  Object.assign(sl,{x:A.x,y:A.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,used:true});
};

function stepS(dt){
  if (sl.drag) return;
  if (Math.hypot(sl.vx,sl.vy) < 6) { sl.vx = sl.vy = 0; if (sl.trail.length) sl.trail.shift(); return; }
  sl.x += sl.vx*dt; sl.y += sl.vy*dt;
  const f = Math.pow(.5, dt); sl.vx *= f; sl.vy *= f;
  if (sl.x < R || sl.x > S-R) { sl.x = clamp(sl.x,R,S-R); sl.vx *= -.88; sl.n++; }
  if (sl.y < R || sl.y > S-R) { sl.y = clamp(sl.y,R,S-R); sl.vy *= -.88; sl.n++; }
  sl.trail.push({x:sl.x,y:sl.y}); if (sl.trail.length > 16) sl.trail.shift();
  $('#bounces').textContent = sl.n;
}
function drawS(){
  const c = sx; c.clearRect(0,0,S,S);
  c.fillStyle = '#d6f2e0'; c.fillRect(0,0,S,S);
  c.strokeStyle = 'rgba(47,154,91,.18)'; c.lineWidth = 1;
  for (let i=40;i<S;i+=40){ c.beginPath(); c.moveTo(i,0); c.lineTo(i,S); c.moveTo(0,i); c.lineTo(S,i); c.stroke(); }
  c.lineJoin = 'round'; c.lineWidth = 2; c.strokeStyle = '#000';
  const wood = (x,y,w,h) => { c.fillStyle = '#d9b382'; c.fillRect(x,y,w,h); c.strokeRect(x,y,w,h); };
  wood(60,352,280,22); wood(124,250,22,102); wood(254,250,22,102);
  c.fillStyle = '#8a8a8a'; c.fillRect(186,334,28,18); c.strokeRect(186,334,28,18);
  c.fillStyle = '#555'; c.fillRect(196,326,8,10);
  c.fillStyle = '#000'; [[135,342],[265,342],[80,363],[320,363]].forEach(([x,y]) => { c.beginPath(); c.arc(x,y,3,0,7); c.fill(); });
  c.lineCap = 'round'; c.strokeStyle = '#2b2b2b'; c.lineWidth = 4; c.beginPath();
  if (sl.drag) { c.moveTo(PL.x,PL.y); c.lineTo(sl.x,sl.y); c.moveTo(PR.x,PR.y); c.lineTo(sl.x,sl.y); }
  else { c.moveTo(PL.x,PL.y); c.quadraticCurveTo(A.x,A.y+40,PR.x,PR.y); }
  c.stroke();
  sl.trail.forEach((p,i) => { c.fillStyle = `rgba(31,138,76,${i/sl.trail.length*.3})`; c.beginPath(); c.arc(p.x,p.y,R*.7,0,7); c.fill(); });
  if (sl.drag) {
    const dx = A.x-sl.x, dy = A.y-sl.y, d = Math.hypot(dx,dy) || 1;
    for (let k=1;k<=6;k++){ c.fillStyle = `rgba(0,0,0,${.8-k*.11})`; c.beginPath(); c.arc(sl.x+dx/d*k*26, sl.y+dy/d*k*26, 3, 0, 7); c.fill(); }
  }
  const b = c.createRadialGradient(sl.x-5,sl.y-6,2,sl.x,sl.y,R);
  b.addColorStop(0,'rgba(255,255,255,.9)'); b.addColorStop(1,'rgba(63,174,107,.4)');
  c.fillStyle = b; c.strokeStyle = '#1f8a4c'; c.lineWidth = 2;
  c.beginPath(); c.arc(sl.x,sl.y,R,0,7); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(sl.x,sl.y,R-5,Math.PI*1.1,Math.PI*1.45); c.stroke();
  if (!sl.used) { c.fillStyle = '#000'; c.font = '14px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.fillText('Drag the bubble back and let go', 200, 40); }
}

/* ============ Rocket: launch, apogee, parachute between nose cone and body ============ */
const rc = $('#rocket'), rx = rc.getContext('2d'); rx.scale(2,2);
const GW = 300, GH = 420, G = 390, CX = 150, BL = 72, NL = 28, BW = 22;
const AB = 200, TB = .9, GR = 150, VB = AB*TB, HB = .5*AB*TB*TB, APX = HB + VB*VB/(2*GR), FT = 1600/APX;
const LABEL = {idle:'On the pad', count:'Countdown', boost:'Motor burning', coast:'Coasting', chute:'Parachute out', landed:'Landed'};
let rk = {ph:'idle', t:0, h:0, v:0, sep:0, lt:0, max:0, puffs:[]};

function setPhase(p){ rk.ph = p; $('#phase').textContent = LABEL[p]; }
$('#launch').onclick = () => {
  rk = {ph:'idle', t:0, h:0, v:0, sep:0, lt:0, max:0, puffs:[]};
  setPhase('count'); $('#launch').disabled = true;
};
function puff(x,y){ rk.puffs.push({x:x+(Math.random()-.5)*8, y, life:1}); }

function stepR(dt){
  rk.puffs.forEach(p => { p.life -= dt*.7; p.y += dt*18; }); rk.puffs = rk.puffs.filter(p => p.life > 0);
  if (rk.ph === 'count') { rk.t += dt; if (rk.t >= 1.8) { rk.t = 0; setPhase('boost'); } }
  else if (rk.ph === 'boost') {
    rk.t += dt; rk.v += AB*dt; rk.h += rk.v*dt; puff(CX, G-rk.h+6);
    if (rk.t >= TB) setPhase('coast');
  }
  else if (rk.ph === 'coast') {
    rk.v -= GR*dt; rk.h += rk.v*dt;
    if (rk.v <= 0) { rk.v = 0; rk.sep = .001; for (let i=0;i<7;i++) puff(CX, G-rk.h-BL); setPhase('chute'); }
  }
  else if (rk.ph === 'chute') {
    rk.sep += dt; rk.v += (-38 - rk.v)*Math.min(1, dt*1.6); rk.h += rk.v*dt;
    if (rk.h <= 0) { rk.h = 0; rk.v = 0; setPhase('landed'); $('#launch').disabled = false; $('#launch').textContent = 'Launch again'; }
  }
  else if (rk.ph === 'landed') rk.lt = Math.min(1, rk.lt + dt*1.5);
  rk.max = Math.max(rk.max, rk.h);
  $('#alt').textContent = Math.round(rk.h*FT).toLocaleString() + ' ft';
  $('#apo').textContent = Math.round(rk.max*FT).toLocaleString() + ' ft';
}

function drawRocket(by, lt){
  const c = rx, e = Math.min(1, rk.sep/.5), sw = rk.ph === 'chute' ? Math.sin(rk.sep*2.2)*.12 : 0;
  c.save(); c.translate(CX, by - (BW/2)*lt); c.rotate(1.45*lt + sw*(1-lt));
  if (rk.sep > 0) {   /* parachute rises out of the gap between nose cone and body */
    const k = Math.min(1, rk.sep/.4), r = 34*k, cy = -BL - 76*k;
    c.strokeStyle = '#000'; c.lineWidth = 1; c.beginPath();
    [-r,-r/2,r/2,r].forEach(o => { c.moveTo(o,cy); c.lineTo(0,-BL); }); c.stroke();
    c.fillStyle = '#4fc47f'; c.beginPath(); c.arc(0,cy,r,Math.PI,0); c.closePath(); c.fill();
    c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath();
    [-r/2,0,r/2].forEach(o => { c.moveTo(o,cy); c.lineTo(o*.5,cy-Math.sqrt(Math.max(0,r*r-o*o))); }); c.stroke();
  }
  c.fillStyle = '#5fbf84'; c.beginPath();
  c.moveTo(-BW/2,-26); c.lineTo(-BW/2-14,4); c.lineTo(-BW/2,0); c.moveTo(BW/2,-26); c.lineTo(BW/2+14,4); c.lineTo(BW/2,0); c.fill();
  c.fillStyle = '#ffffff'; c.fillRect(-BW/2, -BL, BW, BL); c.strokeStyle = '#000'; c.lineWidth = 1; c.strokeRect(-BW/2, -BL, BW, BL);
  c.fillStyle = '#1f8a4c'; c.fillRect(-BW/2, -BL+10, BW, 6);
  c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-BW/2,-BL); c.lineTo(BW/2,-BL); c.stroke();
  const nx = 30*e, ny = -BL - 14*e, ang = .9*e + sw;
  if (e > 0) { c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0,-BL); c.lineTo(nx,ny); c.stroke(); }
  c.save(); c.translate(nx,ny); c.rotate(ang); c.fillStyle = '#1f8a4c';
  c.beginPath(); c.moveTo(-BW/2,0); c.lineTo(BW/2,0); c.lineTo(0,-NL); c.closePath(); c.fill(); c.restore();
  if (rk.ph === 'boost') {
    const fl = 18 + Math.random()*12;
    c.fillStyle = '#ff8a00'; c.beginPath(); c.moveTo(-7,0); c.lineTo(7,0); c.lineTo(0,fl); c.fill();
    c.fillStyle = '#ffd400'; c.beginPath(); c.moveTo(-3.5,0); c.lineTo(3.5,0); c.lineTo(0,fl*.55); c.fill();
  }
  c.restore();
}
function drawR(){
  const c = rx; c.clearRect(0,0,GW,GH);
  const g = c.createLinearGradient(0,0,0,GH); g.addColorStop(0,'#d6f2e0'); g.addColorStop(1,'#a6e0bd');
  c.fillStyle = g; c.fillRect(0,0,GW,GH);
  c.font = '11px "IBM Plex Sans",sans-serif'; c.textAlign = 'left';
  [400,800,1200,1600].forEach(ft => {
    const y = G - ft/FT; c.strokeStyle = 'rgba(31,138,76,.35)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0,y); c.lineTo(GW,y); c.stroke(); c.fillStyle = '#000'; c.fillText(ft + ' ft', 8, y-4);
  });
  c.fillStyle = '#5fb783'; c.fillRect(0,G,GW,GH-G);
  c.strokeStyle = '#1f8a4c'; c.lineWidth = 2; c.beginPath(); c.moveTo(0,G); c.lineTo(GW,G); c.stroke();
  c.strokeStyle = '#555'; c.lineWidth = 3; c.beginPath(); c.moveTo(CX-17,G); c.lineTo(CX-17,G-120); c.stroke();
  rk.puffs.forEach(p => { c.fillStyle = `rgba(110,110,110,${p.life*.45})`; c.beginPath(); c.arc(p.x,p.y,6+(1-p.life)*12,0,7); c.fill(); });
  drawRocket(G - rk.h, rk.lt);
  if (rk.ph === 'count') {
    c.fillStyle = '#000'; c.font = '900 64px "Big Shoulders Display",sans-serif'; c.textAlign = 'center';
    c.fillText(String(3 - Math.floor(rk.t/.6)), CX+50, 150);
  }
}

let last = 0;
function loop(ts){
  const dt = Math.min(.05, (ts-last)/1000 || 0); last = ts;
  stepS(dt); drawS(); stepR(dt); drawR();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
$('#yr').textContent = new Date().getFullYear();
