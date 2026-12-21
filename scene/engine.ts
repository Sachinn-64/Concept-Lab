import { landscape } from './landscape';
import { calculate, initial, isSetup } from '../src/lab/model';
import type { Command, Notice } from '../src/lab/protocol';

const canvas = document.querySelector('canvas')!;
const ctx = canvas.getContext('2d', {alpha:false})!;
const floor = 0.864;
let w = 0, h = 0, ground = 0, scale = 1, pixel = 1;
let setup = initial('projectile'), motion = calculate(setup);
let terrain: HTMLCanvasElement;
let fraction = 0.295, speed = 1, active = false, playing = true;
let frame = 0, lastTime = 0, sentAt = 0, clock = 0;
function report(event: Notice) {
  const data = JSON.stringify(event);
  const host = (window as Window & {ReactNativeWebView?: {postMessage:(s:string)=>void}}).ReactNativeWebView;
  if (host) host.postMessage(data);
  else if (window.parent !== window) parent.postMessage(data, '*');
}

function resize() {
  if (!innerWidth || !innerHeight || (w === innerWidth && h === innerHeight)) return;
  w = innerWidth; h = innerHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2400000 / (w*h)));
  canvas.width = Math.floor(w * ratio);
  canvas.height = Math.floor(h * ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.imageSmoothingEnabled = false;
  terrain = landscape(w,h,setup.planet,floor);
  ground = Math.round(terrain.height*floor) * h/terrain.height;
  scale = Math.min(w/800, h/380);
  pixel = Math.max(.92, scale * 2.15);
  paint();
}

function line(x:number,y:number,X:number,Y:number,color:string,width:number) {
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(X,Y); ctx.stroke();
}
function circle(x:number,y:number,r:number,color:string) {
  ctx.fillStyle=color;
  ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fill();
}
function rect(x:number,y:number,width:number,height:number,color:string) {
  ctx.fillStyle=color;ctx.fillRect(x,y,width,height);
}
const ink = '#222338';
function sprite(x:number,y:number,draw:()=>void) {
  ctx.save();ctx.translate(x,y);ctx.scale(pixel,pixel);draw();ctx.restore();
}
function cannon(x:number,y:number,angle:number) {
  sprite(x,y,()=>{
    rect(-16,9,31,2,'#33412f7a');
    rect(-14,3,24,5,ink);rect(-12,1,18,5,ink);rect(-12,4,21,2,'#86532f');
    ctx.save();ctx.rotate(-angle);
    rect(-8,-5,26,11,ink);rect(-6,-7,18,15,ink);rect(-9,-3,3,6,ink);
    rect(-6,-4,23,8,'#454572');rect(-5,-5,17,5,'#686b96');rect(-4,-5,13,2,'#a9b4d1');
    rect(-4,3,19,2,'#373857');rect(13,-7,7,14,ink);rect(15,-5,3,10,'#626789');
    rect(15,-4,3,2,'#acbbdc');rect(15,2,3,2,'#403e61');
    rect(9,-5,2,10,'#e78235');rect(9,-5,2,4,'#ffcc52');
    ctx.restore();
    for(const [a,b,c] of [[-8,0,16],[-6,-2,12],[-4,-4,8]] as const) rect(a,b,c,2*(3-b)+1,ink);
    rect(-6,1,12,6,'#b84c22');rect(-4,-1,8,10,'#b84c22');
    rect(-5,1,10,4,'#ee882b');rect(-3,-1,6,3,'#ffbd41');rect(-3,1,6,6,ink);
    rect(-1,3,2,2,'#ffc93e');
  });
}
function flag(x:number) {
  sprite(x,ground,()=>{
    rect(-5,-1,11,2,'#31533288');
    rect(-1,-29,2,29,ink);rect(-2,-30,4,3,ink);rect(-1,-30,2,2,'#ffd653');
    for(let i=1;i<=14;i++) {
      const yy = Math.round(Math.sin(i*.42 - clock*4)*1.25);
      rect(i,yy-27,1,10,'#a82337');rect(i,yy-27,1,8,'#ff4447');rect(i,yy-27,1,1,'#ff9072');
    }
  });
}
function ball(x:number,y:number,r:number) {
  ctx.save();
  ctx.shadowColor='#18255642';ctx.shadowBlur=4;ctx.shadowOffsetY=2;
  circle(x,y,r+1.5,'#fffaf0');ctx.restore();
  circle(x,y,r,'#b8351f');
  circle(x,y-r*.09,r*.88,'#fa4c1c');
  circle(x-r*.13,y-r*.24,r*.65,'#ff7726');
  circle(x-r*.29,y-r*.4,r*.28,'#ffdda0');
}
function vector(x:number,y:number,dx:number,dy:number) {
  if (Math.hypot(dx,dy)<3) return;
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
  const len=Math.hypot(dx,dy);
  for(const [col,weight] of [['#fff',6],['#6335e4',3.5]] as const) {
    line(0,0,len,0,col,weight);
    line(len-7,-6,len,0,col,weight);line(len-7,6,len,0,col,weight);
  }
  ctx.restore();
}
function trail(path:Path2D) {
  ctx.save();
  ctx.setLineDash([Math.max(5,scale*9),Math.max(5,scale*10)]);
  ctx.shadowColor='#194d9a91';ctx.shadowBlur=3;ctx.shadowOffsetY=1;
  ctx.lineWidth=Math.max(2.2,scale*3.6);ctx.strokeStyle='#ffffff';
  ctx.stroke(path);ctx.restore();
}
function projectile() {
  const [degrees,velocity,g]=setup.values;
  const {vx,vy,period,results:[range,height]}=motion;
  const angle=degrees * Math.PI/180;
  const baseX = .085*w, baseY = ground - 10*pixel;
  const x0 = baseX+19*pixel*Math.cos(angle), y0=baseY-19*pixel*Math.sin(angle);
  const frameWidth = Math.max(range,Math.min(63.8,range*1.85));
  const u = Math.min((.9*w-x0)/frameWidth,(y0-.13*h)/height);
  const x1=x0+range*u;
  if (setup.path) {
    const path = new Path2D();
    path.moveTo(x0,y0);
    path.quadraticCurveTo(x0+range*u/2,y0-2*height*u,x1,y0);
    trail(path);
    if (ground-y0>28) line(x1,y0,x1,ground,'#ffffff80',1.5);
  }
  flag(x1);
  cannon(baseX,baseY,angle);
  const t = period*fraction;
  const x = x0+vx*t*u, y = y0-(vy*t-g*t*t/2)*u;
  if (playing) {
    for (let i=7;i>0;i--) {
      const it = t-i*period*.007;
      if (it < 0) continue;
      circle(x0+vx*it*u,y0-(vy*it-g*it*it*.5)*u,Math.max(1.3,scale*(9-i)),'#ff972c90');
    }
  }
  if(setup.vectors) {
    const unit = Math.max(47,scale*83)/velocity;
    vector(x,y,vx*unit,(g/2*period-g*t)*-unit);
  }
  ball(x,y,Math.max(6.2,scale*10.8));
}

// Invert a precomputed integral of the angular motion. Reused for scrubbing
// in either direction and for every frame, including high release angles.
let phases: number[] = [];
function pendulumTable() {
  const k = Math.sin(setup.values[0]*Math.PI/360);
  const table = [0];
  for(let i=0;i<512;i++) {
    const s = k*Math.cos((i+.5)*Math.PI/256);
    table.push(table[i]+1/Math.sqrt(1-s*s));
  }
  let j=1;
  phases = table.map((_,i)=>{
    const f=i*table[512]/512;
    while(table[j]<f && j<512) j++;
    const phase=(j-1+(f-table[j-1])/(table[j]-table[j-1]))*Math.PI/256;
    return 2*Math.asin(k*Math.cos(phase));
  });
}
function pendulum() {
  const [a,l]=setup.values;
  const limit=a*Math.PI/180;
  const x0=w/2, y0=h*.125;
  const radius=Math.min((ground-y0)*(.55+.36*l/5), .42*w/Math.sin(limit));
  const f=fraction*512, i=Math.min(511,Math.floor(f));
  const angle=phases[i]+(phases[i+1]-phases[i])*(f-i);
  const x=x0+radius*Math.sin(angle),y=y0+radius*Math.cos(angle);
  sprite(x0,y0,()=>{
    rect(-3,-100,6,101,ink);rect(-1,-100,2,100,'#cb792e');rect(-11,-5,22,7,ink);
    rect(-10,-4,20,4,'#bf682a');rect(-10,-4,20,1,'#ffcd67');
  });
  if(setup.path) {
    const arc = new Path2D();
    arc.arc(x0,y0,radius,Math.PI/2-limit,Math.PI/2+limit);
    trail(arc);
  }
  line(x0,y0,x,y,ink,Math.max(2,scale*4));
  circle(x0,y0,4,ink);circle(x0,y0,2,'#ffda88');
  if(setup.vectors) {
    const length=Math.sqrt(Math.max(0,(Math.cos(angle)-Math.cos(limit))/(1-Math.cos(limit))))*(fraction<.5?-1:1)*w*.14;
    vector(x,y,length*Math.cos(angle),-length*Math.sin(angle));
  }
  ball(x,y,Math.max(11,22*scale));
}
function spring() {
  const [amplitude]=setup.values;
  const theta=fraction*2*Math.PI;
  const half = w*amplitude*.107, x=.57*w + half*Math.cos(theta), y=ground-24*pixel;
  const wall=w*.087;
  sprite(wall,ground,()=>{
    rect(-10,-53,12,53,ink);rect(-9,-51,9,50,'#945139');rect(-8,-51,4,50,'#c48044');
    for(let i=0;i<9;i++) rect(-9,i*-6-2,9,1,'#703923');
  });
  if(setup.path) {
    const p = new Path2D();p.moveTo(.57*w-half,y-23*pixel);p.lineTo(.57*w+half,y-23*pixel);trail(p);
  }
  const wire = new Path2D();
  wire.moveTo(wall,y);
  for(let i=0;i<=40;i++)wire.lineTo(wall+i*(x-wall-14*pixel)/40,y+Math.sin(i*Math.PI/2)*11*pixel);
  ctx.strokeStyle=ink;ctx.lineWidth=3.4*pixel;ctx.stroke(wire);
  ctx.strokeStyle='#c0c7eb';ctx.lineWidth=1.4*pixel;ctx.stroke(wire);
  sprite(x,y,()=>{
    rect(-16,-15,32,31,ink);rect(-14,-13,28,26,'#cf431e');rect(-14,-13,26,21,'#ff752b');rect(-14,-13,26,3,'#ffc965');
    for (const k of [-9,9]) { circle(k,18,6,ink);circle(k,18,3,'#bac4dd');}
  });
  if(setup.vectors) vector(x,y-30*pixel,-Math.sin(theta)*w*.15,0);
}
function paint() {
  if (!terrain) return;
  ctx.drawImage(terrain,0,0,w,h);
  ctx.lineCap='round';ctx.lineJoin='round';
  if (setup.planet==='earth') {
    for(let i=0;i<3;i++) {
      const x=w*(.47+i*.026)+Math.sin(clock*.25)*w*.055;
      const y=h*(.15+(i===1?0:.036))+Math.sin(i+clock*1.3)*2;
      const a=1.5+Math.sin(clock*5+i)*1.6;
      line(x-4,y-a,x,y,'#345788',1.5);line(x,y,x+4,y-a,'#345788',1.5);
    }
  }
  if (setup.grid) {
    const gap=Math.max(22,Math.round(w/18));
    for(let x=0;x<w;x+=gap)line(x,0,x,ground,'#ffffff66',1);
    for(let y=ground;y>0;y-=gap)line(0,y,w,y,'#ffffff66',1);
  }
  if(setup.mode==='projectile') projectile();
  if(setup.mode==='pendulum') pendulum();
  if(setup.mode==='spring') spring();
}
function animate(now:number) {
  frame = 0;
  if(!active || !playing || document.hidden) return;
  if (w!==innerWidth || h!==innerHeight) resize();
  const dt = lastTime ? Math.min(0.1, (now-lastTime)/1000) : 0;
  clock += dt; lastTime = now;
  fraction=(fraction+dt*speed/motion.period)%1;
  paint();
  if (now-sentAt>=100) {
    report({type:'progress',fraction});
    sentAt=now;
  }
  frame = requestAnimationFrame(animate);
}
function reconcile() {
  if (!active || !playing || document.hidden) {
    cancelAnimationFrame(frame); frame=lastTime=0;
  } else if (!frame) frame=requestAnimationFrame(animate);
}
function receive(e:MessageEvent) {
  if (e.source && e.source !== window.parent && e.source !== window) return;
  if (e.data==='connect') {report({type:'ready'});return;}
  if (typeof e.data !== 'string' || e.data.length>1024) return;
  let msg:Command;
  try {msg=JSON.parse(e.data);} catch {return;}
  if (msg?.type==='configure' && isSetup(msg.setup) &&
      [0.25,.5,1,2].includes(msg.speed) && typeof msg.playing==='boolean' && typeof msg.active==='boolean') {
    const changePlanet=setup.planet!==msg.setup.planet;
    setup=msg.setup;
    playing=msg.playing; active=msg.active; speed=msg.speed;
    motion=calculate(setup);
    if(setup.mode==='pendulum') pendulumTable();
    if(changePlanet && w && h) terrain=landscape(w,h,setup.planet,floor);
  } else if(msg?.type==='seek' && msg.fraction>=0 && msg.fraction<=1 && Number.isFinite(msg.fraction)) {
    fraction=msg.fraction;
  } else return;
  paint();
  if (msg.type==='seek'||!playing||!active) report({type:'progress',fraction});
  reconcile();
}
window.addEventListener('resize',resize);
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(canvas);
document.addEventListener('visibilitychange',reconcile);
window.addEventListener('message',receive);
document.addEventListener('message',receive as EventListener);
resize();
report({type:'ready'});
