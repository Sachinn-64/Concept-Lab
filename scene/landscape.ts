import type { Planet } from '../src/lab/model';

// All landscape layers are built once per viewport or planet change, at a
// low resolution. The foreground is animated separately at display resolution.
export function landscape(width: number, height: number, planet: Planet, horizon: number) {
  const terrain = document.createElement('canvas');
  const w = terrain.width = Math.round(Math.max(240, Math.min(540, width / 2.05)));
  const h = terrain.height = Math.round(w * height / width);
  const c = terrain.getContext('2d')!;
  const ground = Math.round(horizon * h);
  let seed = 28471;
  const r = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  function box(x: number, y: number, a: number, b: number, color: string) {
    c.fillStyle = color;
    c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(a), Math.ceil(b));
  }
  // Scan-convert polygons into hard-edged pixel rows.
  function poly(points: number[][], color: string) {
    const ys = points.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const cuts: number[] = [];
      points.forEach(([x1,y1], i) => {
        const [x2,y2] = points[(i+1) % points.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y))
          cuts.push(x1 + (y-y1) * (x2-x1) / (y2-y1));
      });
      cuts.sort((a,b) => a-b);
      for (let j=0; j<cuts.length; j+=2) box(cuts[j], y, cuts[j+1]-cuts[j], 1, color);
    }
  }
  function disk(x: number, y: number, radius: number, color: string) {
    for (let i = -radius; i <= radius; i++) {
      const dx = Math.round(Math.sqrt(radius*radius - i*i));
      box(x-dx, y+i, 2*dx+1, 1, color);
    }
  }
  const earth = planet === 'earth', moon = planet === 'moon';
  const sky = c.createLinearGradient(0,0,0,ground);
  const bands = earth ? ['#569cff','#80c4ff','#c1ecff','#f1ffed'] :
    moon ? ['#141c50','#2d3675','#6663ae','#ffcfcb'] : ['#d76c55','#fda16b','#ffce8d','#ffedb4'];
  bands.forEach((col,i)=>sky.addColorStop(i/3,col));
  c.fillStyle = sky;
  c.fillRect(0,0,w,h);
  function cloud(x: number, y: number, s: number) {
    const draw = (a: number,b: number,dx: number,dy: number,color: string) => box(x+a*s,y+b*s,dx*s,dy*s,color);
    const shadow = '#c6e8ff', mid = '#e3f6ff', white = '#fcffff';
    draw(-6,0,80,2,mid);
    draw(0,-3,68,4,shadow);
    draw(4,-6,60,4,mid);
    draw(13,-10,35,8,mid);
    draw(16,-14,21,6,white);
    draw(19,-17,14,4,white);
    draw(23,-20,7,4,white);
    draw(28,-15,12,9,mid);
    draw(38,-11,6,6,mid);
    draw(44,-9,8,7,white);
    draw(49,-6,8,4,white);
    draw(7,-7,11,4,white);
    draw(12,-11,18,6,white);
    draw(4,-4,19,3,white);
    draw(19,-8,16,3,white);
    draw(2,-2,12,2,white);
    draw(60,-2,13,2,white);
    draw(29,4,11,1,mid);
    draw(-12,3,9,1,mid);
  }
  if (earth) {
    cloud(w*.68, h*.189, .72);
    cloud(w*.09, h*.28, .53);
    cloud(-22, h*.41, 1.45);
    cloud(w*.81,h*.41,1.15);
    cloud(w*.55,h*.52,.6);
    cloud(w*.265,h*.47,.67);
    cloud(-15,h*.59,1.7);
    cloud(w*.715,h*.61,1.7);
    for (let i=0;i<10;i++) box(w*r(),(.31+r()*.21)*h,4+r()*14,1,'#ffffff85');
  } else {
    for (let i=0;i<(moon ? 100 : 22);i++) {
      const x = w*r(), y = h*r()*.55;
      box(x,y,1,1,'#ffffffaa');
      if(i%13===0) {box(x-1,y,3,1,'#ffffffbb');box(x,y-1,1,3,'#ffffffbb');}
    }
    const x = w*.75, y = .22*h;
    disk(x,y,20,'#ffffff25');
    disk(x,y,17,'#ffffff45');
    disk(x,y,15,moon ? '#81ddff' : '#fff5c5');
    if(moon) {
      disk(x-2,y+1,13,'#4086eb');
      for(let i=-10;i<=10;i+=3)box(x+r()*11-8,y+i,3+6*r(),3,i%2?'#78e4c0':'#d6f6fb');
      box(x-16,y+7,14,1,'#ffffff');
      box(x+6,y-6,14,1,'#ffffff');
    }
  }
  const mountain = (cx: number, peak: number, span: number, colors: string[]) => {
    const [base, light, snow, ice] = colors;
    function draw(pts: number[][], color: string) {
      poly(pts.map(([x,y])=>[cx+x*span, peak+y*(ground-peak)]), color);
    }
    draw([[-1,1],[-.65,.53],[-.49,.48],[-.23,.23],[-.15,.19],[0,0],[.15,.19],[.22,.21],[.55,.54],[.7,.59],[1,1]], base);
    draw([[-1,1],[-.65,.53],[-.49,.48],[-.23,.23],[-.15,.19],[0,0],[-.085,.28],[-.04,.3],[-.27,.57],[-.24,.51],[-.37,.57],[-.56,.78]],light);
    draw([[.19,.29],[.54,.55],[.75,.81],[.29,.47]],light);
    draw([[-.45,.45],[-.22,.23],[-.15,.19],[0,0],[.15,.19],[.22,.21],[.34,.34],[.17,.26],[.21,.39],[.05,.23],[-.03,.3],[-.11,.26],[-.31,.45],[-.22,.31]],ice);
    draw([[-.39,.4],[-.23,.23],[-.15,.19],[0,0],[-.063,.19],[-.05,.24],[-.127,.2],[-.226,.31],[-.18,.22]], snow);
  };
  const far = earth ? ['#82b5e4','#a5d2f5','#ffffff','#d7efff'] :
    moon ? ['#666497','#7976a7','#ada4c6','#948cb4'] : ['#cf7554','#ed9864','#ffe19b','#ffd68f'];
  const near = earth ? ['#6095d2','#81b3ec','#fcffff','#cce6ff'] :
    moon ? ['#4a4e80','#63628f','#afa3c0','#938cb4'] : ['#ac5143','#d86d4e','#ffa359','#fc905b'];
  mountain(w*.39,h*.525,w*.29,far);
  mountain(w*.67,h*.42,w*.34,far);
  mountain(w*.09,h*.48,w*.32,far);
  mountain(w*.275,h*.39,w*.28,near);
  mountain(w*.82,h*.46,w*.27,near);
  mountain(w*1.02,h*.365,w*.25,near);

  function pine(x: number,y: number,size: number,shade: string,sun: string) {
    box(x-1,y-size,2,size+2,shade);
    for(let i=0;i<4;i++) {
      const dx = size*(.112+.034*i);
      const top = y-size+size*.16*i;
      poly([[x-dx,top+.39*size],[x,top],[x+dx,top+.39*size]],shade);
      poly([[x-dx,top+.36*size],[x,top],[x-.025*size,top+.26*size]],sun);
    }
  }
  const hills = earth ? ['#639ed0','#4789b3','#30849a','#24777c'] : moon ?
    ['#68618b','#504e7a','#3c4069','#353c5c'] : ['#d37746','#bb583d','#9e4330','#793132'];
  hills.forEach((color,j)=>{
    for(let x=0;x<w;x++) {
      const y = h*(.613 + .059*j + .042*Math.sin(x/w*8+2.7*j)+.014*Math.sin(x/w*14+j)+.01*r());
      box(x,y,1,h-y,color);
      if(earth && j>0 && r() < .48) pine(x,y,3+r()*(3+j*2),color,color);
    }
  });
  if(earth) {
    for(const [fx,size] of [[0,53],[.037,34],[.081,24],[.136,17],[.184,30],[.213,19],[.71,18],[.745,22],[.8,29],[.93,24],[.97,45],[1,61]]) {
      pine(fx*w,ground+3,size*h/210,'#175964','#198074');
    }
    for(let k=0;k<60;k++) {
      const x=r()*w, size=Math.round(2+5*r());
      disk(x,ground-1,size,'#2c9359');
      disk(x-1,ground-2,size-1,'#62b643');
    }
  }
  const soil = earth ? ['#3b313f','#624040','#854a36','#a96339','#cb8044'] :
    moon ? ['#272844','#383958','#524e72','#676285','#83799a'] : ['#531f29','#793132','#984431','#b75436','#c76636'];
  box(0,ground,w,h,soil[1]);
  for(let i=0;i<w*1.5;i++) {
    const x = w*r(), y = ground + r()*(h-ground);
    const a = 2+Math.floor(r()*7);
    box(x,y,a,3,soil[0]);
    box(x,y-1,a-1,3,soil[1+Math.floor(r()*3)]);
    if (r()>.45) box(x,y-1,a*.5,1,soil[4]);
  }
  const grass = earth ? ['#235934','#439634','#7dc834','#afe646','#e8ff80'] :
    moon ? ['#393759','#666589','#817e99','#a49fb6','#c9c5da'] : ['#7b3326','#b54328','#dd6131','#f58849','#ffb961'];
  for(let x=0;x<w;x+=2) {
    const depth = 6+Math.floor(r()*3);
    box(x,ground,2,depth+3,soil[0]); box(x,ground,2,depth+1,soil[4]);
    box(x,ground,2,depth,grass[0]); box(x,ground,2,depth-2,grass[1]);
    box(x,ground,2,1+r()*3,grass[2]); box(x,ground,2,2,grass[3]);
    if(r()<.55) box(x,ground,2,1,grass[4]);
    if(earth && r()>.61) box(x,ground-r()*2,1,2,grass[3]);
    if (earth && r() > .929) {
      box(x,ground-4,1,4,grass[1]);
      box(x-1,ground-4,3,1,'#ffeb58'); box(x,ground-5,1,3,'#fff1ae');
    }
  }
  return terrain;
}
