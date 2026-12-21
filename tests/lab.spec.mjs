import { test, expect } from '@playwright/test';

const button=(p,name)=>p.getByRole('button',{name,exact:true});
const toggle=(p,name)=>p.getByRole('switch',{name,exact:true});
const slider=(p,name)=>p.getByRole('slider',{name,exact:true});
const click=(p,name)=>button(p,name).click();
async function loaded(p){
  await p.goto('/');
  await expect(button(p,'Pause')).toBeVisible();
  await expect(p.getByText('Synced',{exact:true})).toBeVisible();
  await expect(p.frameLocator('iframe').locator('canvas')).toBeVisible();
}
test('One live surface survives parameter changes, navigation and playback',async ({page:p})=>{
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await loaded(p);
  const f=p.frames()[1];
  await click(p,'Pause');
  await slider(p,'Launch angle').press('ArrowRight');
  await expect(p.getByText('46°',{exact:true})).toBeVisible();
  await toggle(p,'Velocity vectors').click();
  await toggle(p,'Grid').click();
  await click(p,'Change environment');
  await click(p,'Moon');
  await expect(slider(p,'Gravity')).toHaveValue('1.62');
  await click(p,'Playback speed');
  await click(p,'0.5×');
  await click(p,'Play');
  await click(p,'Expand simulation');
  await click(p,'Exit expanded view');
  await click(p,'Theory');
  await click(p,'Load example');
  await expect(slider(p,'Launch angle')).toHaveValue('30');
  await click(p,'Choose simulation');
  await click(p,'Simple Pendulum');
  await expect(slider(p,'Length')).toHaveValue('2');
  await click(p,'Simulations');
  await click(p,'Spring Oscillator');
  await expect(slider(p,'Mass')).toHaveValue('2');
  await slider(p,'Simulation time').press('End');
  await expect(button(p,'Play')).toBeVisible();
  await click(p,'Restart');
  expect(p.frames()[1]===f).toBeTruthy();
  expect(errors).toEqual([]);
});

test('Offline notebook persists, syncs, replays and deletes',async ({page:p})=>{
  await loaded(p);
  await click(p,'Notebook sync');
  await toggle(p,'Work offline').click();
  await click(p,'Close');
  await click(p,'Change environment');
  await click(p,'Mars');
  await click(p,'Save experiment');
  await p.getByRole('textbox').fill('Mars trial');
  await click(p,'Save to notebook');
  await expect(p.getByText('Saved to notebook')).toBeVisible();
  await p.reload();
  await click(p,'Notebook sync');
  await expect(p.getByText('1 saved · 1 pending')).toBeVisible();
  const upload=p.waitForResponse(r=>r.url().endsWith('/api/sync')&&r.status()===200);
  await toggle(p,'Work offline').click();
  const response=await (await upload).json();
  expect(response.entries.map(e=>e.name)).toEqual(['Mars trial']);
  await expect(p.getByText('1 saved · 0 pending')).toBeVisible();
  await click(p,'Close');
  await click(p,'Notebook');
  await click(p,'Open Mars trial');
  await expect(slider(p,'Gravity')).toHaveValue('3.71');
  await click(p,'Notebook');
  await click(p,'Delete Mars trial');
  await click(p,'Delete');
  await expect(p.getByText('No saved experiments yet')).toBeVisible();
});
test('Phone viewport uses the actual frame dimensions on launch and resize',async ({page:p})=>{
  await p.setViewportSize({width:390,height:844});
  await p.goto('/');
  await expect(button(p,'Pause')).toBeVisible();
  for (const [width,height] of [[390,844],[320,640],[1024,768],[412,900]]){
    await p.setViewportSize({width,height});
    const f=p.frameLocator('iframe').locator('canvas');
    await expect(f).toBeVisible();
    await expect.poll(()=>f.evaluate(c=>c.width===innerWidth&&c.height===innerHeight&&c.width>250)).toBeTruthy();
    const a=await button(p,'Notebook').boundingBox(), b=await button(p,'Notebook sync').boundingBox();
    expect(a.x+a.width).toBeLessThanOrEqual(b.x);
  }
  await click(p,'Theory');
  await click(p,'Load example');
  await click(p,'Save experiment');
  await click(p,'Save to notebook');
  await click(p,'Notebook');
  await expect(p.getByText('Projectile Motion · Earth').first()).toBeVisible();
});

// Exercise the WebView message contract without an emulator. This substitutes
// only the native transport. The actual generated scene runs in Chromium.
test('Scene accepts document and window messages, throttles progress and stops on pause',async ({ page })=>{
  const {readFileSync}=await import('node:fs');
  const source=readFileSync('src/generated/scene.ts','utf8');
  const html=JSON.parse(source.split('export default ')[1].trim().slice(0,-1));
  await page.evaluate(()=>{
    window.events=[];
    window.ReactNativeWebView={postMessage(raw){window.events.push({time:performance.now(),...JSON.parse(raw)});}};
  });
  await page.setContent(html);
  const result=await page.evaluate(async ()=>{
    const send=(target,message)=>target.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(message)}));
    const config={type:'configure',setup:{mode:'pendulum',planet:'mars',values:[35,2,3.71],vectors:false,grid:false,path:true},speed:1,playing:true,active:true};
    send(document,{type:'seek',fraction:.2});
    send(window,config);
    send(window,{type:'seek',fraction:-3});
    await new Promise(r=>setTimeout(r,1150));
    const events=window.events.slice();
    send(document,{...config,active:false});
    const stop=window.events.length;
    await new Promise(r=>setTimeout(r,300));
    return {events,afterPause:window.events.length-stop};
  });
  expect(result.events[0].type).toBe('ready');
  expect(result.events[1].fraction).toBe(.2);
  const times=result.events.slice(2).map(m=>m.time);
  expect(times.length).toBeGreaterThan(1);
  // Callbacks occasionally arrive late on loaded CI hosts. Bound the
  // sustained reporting rate while allowing scheduling jitter.
  expect(times.length).toBeLessThanOrEqual(2+(times.at(-1)-times[0])/100);
  expect(result.afterPause).toBe(0);
});

test('A failed request leaves a saved experiment queued until retry', async ({page:p})=>{
  await loaded(p);
  await p.route('**/api/sync', route=>route.fulfill({status:503,body:'Unavailable'}));
  await click(p,'Save experiment');
  await p.getByRole('textbox').fill('Recover this');
  await click(p,'Save to notebook');
  await expect(p.getByText('Sync error',{exact:true})).toBeVisible();
  await click(p,'Notebook sync');
  await expect(p.getByText('1 saved · 1 pending')).toBeVisible();
  await p.unroute('**/api/sync');
  await click(p,'Sync now');
  await expect(p.getByText('1 saved · 0 pending')).toBeVisible();
  await click(p,'Close');
  await p.reload();
  await click(p,'Notebook');
  await expect(button(p,'Open Recover this')).toBeVisible();
});
