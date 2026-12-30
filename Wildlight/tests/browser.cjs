// Edge smoke test. The observer reads state and sends ordinary input to the playable page.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
async function test(page,shot=async()=>{}){
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  page.setDefaultTimeout(20000);
  await page.addInitScript(()=>{
    let seed=71911;
    Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    // Advance frame timestamps while keeping the game's normal capped substeps.
    const raf=window.requestAnimationFrame.bind(window);let t=performance.now();
    window.requestAnimationFrame=fn=>raf(now=>{
      const g=window.observed;
      if(g&&!g.menu&&g.s.zone===window.captureZone&&g.enemies.some(e=>e.boss&&e.wind>0&&e.wind<.55)){
        window.captureZone=0;window.freeze=true;
      }
      // Hold a real windup frame for inspection without modifying combat state.
      if(!window.freeze)t=Math.max(t+68,now);
      fn(t);
    });
  });
  await page.goto(pathToFileURL(path.resolve(__dirname,'../Play.html')).href);
  const press=k=>page.keyboard.press(k);
  const cmd=(k,n)=>page.locator('[data-cmd="'+k+'"]'+(n===undefined?'':'[data-n="'+n+'"]')).first().click();
  const wait=async condition=>page.waitForFunction(condition,null,{timeout:65000});
  await page.setViewportSize({width:1440,height:900});
  await shot('camp');
  await wait(()=>document.querySelector('#interact').textContent.includes('宝箱'));
  await press('e');await press('i');
  assert.ok(await page.locator('#content').innerText().then(x=>x.includes('已装备')));
  await press('Escape');
  await press('Escape');await cmd('page','trace');await page.locator('summary').last().click();
  const file=page.waitForEvent('download');await cmd('json');
  const fs=require('node:fs');
  assert.ok(fs.readFileSync(await (await file).path()).equals(fs.readFileSync(path.resolve(__dirname,'../trace/events.jsonl'))),'Exported file differs from events.jsonl');
  await press('Escape');
  await press('m');await cmd('travel',4);await wait(()=>document.querySelector('#placeName').textContent.includes('矿坑'));
  await press('4');await page.keyboard.down('w');await page.keyboard.down('j');
  await wait(()=>Number(document.querySelector('#lvl').textContent)>=2);await page.keyboard.up('w');await page.keyboard.up('j');
  await shot('tunnel');await press('f');
  await page.reload();
  await page.waitForTimeout(500);
  await page.evaluate(()=>{
    const step=Wild.Journey.prototype.update;
    Wild.Journey.prototype.update=function(dt,input){window.observed=this;return step.call(this,dt,input)};
  });
  await wait(()=>window.observed);
  const info=await page.evaluate(()=>({zone:observed.s.zone,opened:observed.s.opened.length,dug:Object.keys(observed.s.harvest).length}));
  console.log('Saved game',info);assert.ok(!info.zone&&info.opened&&info.dug);
  await press('c');await cmd('job',2);await press('Escape');
  await press('v');await cmd('page','shop');
  for(let i=0;i<3;i++)await cmd('buy','wood');
  await cmd('page','build');await cmd('build',0);await press('Escape');
  await wait(()=>observed.s.built.includes(0));
  await press('b');await cmd('upgrade');await press('Escape');
  await wait(()=>observed.s.enhance===1);
  await press('Escape');
  const backup=page.waitForEvent('download');await cmd('export');
  const savePath=await(await backup).path();
  await cmd('page','reset');await cmd('reset');await wait(()=>!observed.s.built.length);
  await press('Escape');page.once('dialog',d=>d.accept());
  await page.locator('#load').setInputFiles({name:'travel.json',mimeType:'application/json',buffer:fs.readFileSync(savePath)});
  await wait(()=>observed.s.built.includes(0)&&observed.s.enhance===1&&observed.s.job===2&&!observed.menu);
  await press('m');await cmd('trial');await wait(()=>observed.s.trial);await cmd('trial');await press('Escape');
  await page.evaluate(()=>{
    let old=new Set(),last=0;
    function input(code,down){window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))}
    function tap(code){input(code,true);input(code,false)}
    window.pilot=setInterval(()=>{
      if(window.freeze)return;
      const g=window.observed;
      const next=new Set();
      if(!g.menu&&!g.dead){
        const e=g.nearest(99);
        if(e){
          const f=Wild.heading(g.p,e),d=Wild.dist(g.p,e);
          if(g.slot!==1)tap('Digit2');
          if(g.s.zone){
            if(Math.abs(g.p.x)>1.25)next.add(g.p.x>0?'KeyA':'KeyD');
            const goal=g.seals()>=4?-10:2;
            if(g.p.z>goal&&d>5)next.add('KeyW');
          }else if(d>7.65){
            if(Math.abs(Math.sin(f))>.39)next.add(e.x>g.p.x?'KeyD':'KeyA');
            if(Math.abs(Math.cos(f))>.39)next.add(e.z>g.p.z?'KeyS':'KeyW');
          }
          next.add('KeyJ');
          if(g.p.hp<g.stats.hp*.67&&g.s.potion)tap('KeyR');
          if(g.t-last>1.4){last=g.t;tap('KeyJ');old.delete('KeyJ')}
          if(e.boss&&e.wind>0&&e.wind<.25&&!g.dashCD)tap('Space');
          if(d<10&&g.skillCD<=0)tap('KeyQ');
        }
      }
      for(const code of old)if(!next.has(code))input(code,false);
      for(const code of next)if(!old.has(code))input(code,true);
      old=next;
    },32);
  });
  for(const zone of [1,2,3]){
    if(zone>1){
      await press('v');await cmd('page','rest');await cmd('rest');
      await wait(()=>!observed.s.raid&&!observed.menu);
      await press('v');await cmd('page','shop');
      for(let j=0;j<4;j++)await cmd('buy','herb');
      await press('Escape');await press('b');await cmd('potion');await cmd('potion');await press('Escape');
    }
    await page.evaluate(i=>window.captureZone=i,zone);
    await press('m');await cmd('travel',zone);
    await wait(()=>observed.s.zone>0&&observed.t>0);
    await shot('wild'+zone);
    await wait(()=>observed.dead||observed.menu==='victory'||window.freeze);
    await shot('boss'+zone);
    await page.evaluate(()=>{window.freeze=false;window.captureZone=0});
    await wait(()=>observed.menu==='victory'||observed.dead);
    console.log(await page.evaluate(()=>[observed.s.zone,observed.menu,observed.s.level,observed.p.hp]));
    assert.equal(await page.evaluate(()=>observed.menu),'victory');
    if(zone===3)await shot('won');
    await cmd('page','bag');
    const ids=await page.evaluate(()=>[0,1,2].map(k=>observed.s.loot.filter(i=>i.slot===k).sort((a,b)=>b.power-a.power)[0]?.id));
    for(const id of ids){
      const b=page.locator('[data-cmd="equip"][data-n="'+id+'"]');if(await b.count())await b.click();
    }
    await press('Escape');await press('f');await wait(()=>observed.s.zone===0&&!observed.s.raid);
  }
  await page.evaluate(()=>clearInterval(window.pilot));
  await press('m');await cmd('page','cycle');await cmd('cycle');
  await wait(()=>observed.s.cycle===2);
  assert.deepEqual(errors,[]);console.log('PASS: offline single HTML, trace, inventory, mine, reload, build, save import, trial toggle, all bosses and second cycle');
}
module.exports=test;
if(require.main===module)(async()=>{
  const {chromium}=require('playwright-core');
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
  try{await test(await b.newPage())}finally{await b.close()}
})();
