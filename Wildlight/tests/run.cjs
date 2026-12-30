'use strict';
const assert=require('node:assert/strict');
const W=require('../src/journey.js');
Math.random=W.random(352061);
const {Journey,fresh,dist,heading}=W;
function game(seed=947){
  const s=fresh();s.seed=seed;return new Journey(s);
}
function tick(g,t,input={}){
  for(let i=0;i<Math.ceil(t*60);i++){g.update(1/60,input);g.events.length=0}
}
function worldTests(){
  for(let i=1;i<=15;i++){
    const g=game(300*i);
    const oak=g.world.objects.find(o=>o.reward==='wood'),{x,z}=oak;
    Object.assign(g.p,{x:x+1.07,z});assert.ok(g.gather(oak));
    assert.equal(g.s.wood,5);assert.equal(g.gather(oak),false);
    const load=new Journey(JSON.parse(JSON.stringify(g.s)));
    assert.ok(load.world.objects.find(o=>o.id===oak.id).gone);
    g.s.ore=4;g.craft('build',0);assert.deepEqual(g.s.built,[0]);assert.equal(g.s.wood,0);
    const ids=g.world.objects.filter(o=>o.reward).map(o=>o.id);
    assert.deepEqual(ids,load.world.objects.filter(o=>o.reward).map(o=>o.id));
    g.enter(4);let dug=0;
    for(let j=0;j<16;j++){
      const wall=g.world.objects.filter(o=>o.block&&!o.gone&&o.x===0).sort((a,b)=>b.z-a.z)[0];
      if(!wall)break;
      tick(g,1,{z:-1});assert.ok(g.gather(wall));dug++;
    }
    assert.equal(dug,12);tick(g,.7,{z:-1});assert.equal(g.near().type,'chest');g.interact();
    assert.ok(g.world.objects.find(o=>o.type==='chest').opened);
    const mine=new Journey(JSON.parse(JSON.stringify(g.s)));
    assert.equal(mine.world.objects.filter(o=>o.block&&o.gone).length,12);
  }
}
function rules(){
  const g=game(),s=g.s;
  g.xp(60);g.job(1);assert.equal(s.job,1);
  const max=g.stats.hp;assert.ok(max>145);
  s.built=[0,1,2,3];s.ore=100;s.gold=500;s.gem=8;
  g.craft('upgrade');assert.equal(s.enhance,1);
  const weapon=g.drop(1,2,0),armor=g.drop(1,2,1);assert.ok(g.stats.match);
  const old=weapon.aff;g.craft('roll',weapon.id);assert.notEqual(old,weapon.aff);
  const count=s.loot.length;g.craft('sell',armor.id);assert.equal(s.loot.length,count);
  g.enter(1);
  for(let i=1;i<=6;i++){
    g.job(i);assert.equal(s.job,i);g.skillCD=0;g.skill();assert.ok(g.skillCD>0);
  }
  const e=g.enemies.find(e=>e.boss);g.hit(e,1e4);assert.equal(e.hp,e.max);
  const start=g.p.hp;g.hurtCD=0;g.dash(1,0);g.hurt(66);assert.equal(g.p.hp,start);
  g.hurtCD=0;g.hurt(9999);assert.equal(g.menu,'dead');g.revive();assert.equal(g.p.hp,g.stats.hp);
  for(const [z,pattern] of [[1,'charge'],[2,'frost'],[3,'fan']]){
    const g=game();g.enter(z);g.s.done.push(...[0,1,2,3].map(i=>z+'e'+i));
    const e=g.enemies.find(e=>e.boss);g.p.z=-9;e.cd=0;
    g.think(e,1/60);assert.equal(e.pattern,pattern);
    for(let i=0;i<65;i++)g.think(e,1/60);
    assert.ok(e.seq>0);
    if(z===1)assert.ok(e.z>-14);
    if(z===2)assert.equal(e.mark.z,-14);
    if(z===3)assert.ok(g.bolts.length>=9);
  }
}
function campaign(seed,melee=false){
  const g=game(seed),s=g.s;
  tick(g,.38,{x:1});assert.equal(g.near().type,'chest');g.interact();
  for(const zone of [1,0,2,3]){
    g.enter(zone);g.slot=melee?0:1;
    let seconds=0;
    for(let j=0;j<60*110;j++){
      if(g.menu||(!zone&&!s.raid))break;
      const e=g.nearest(100);if(!e)break;
      const d=dist(g.p,e),f=heading(g.p,e);
      if(g.p.hp<g.stats.hp*.57)g.heal();
      if(s.level>=2&&s.job===0)g.job(melee?1:2);
      if(d<(melee?3.8:10)&&g.skillCD<=0)g.skill();
      if(e.wind>0&&e.wind<.23)g.dash(Math.cos(f),-Math.sin(f));
      const move=melee?(d>1.94?1:0):d>8.2?1:d<3.1?-.45:0;
      g.update(1/60,{x:Math.sin(f)*move,z:Math.cos(f)*move,attack:true});g.events.length=0;
      seconds+=1/60;
    }
    console.log(seed,zone,seconds.toFixed(1),g.menu||'defended','hp',g.p.hp,'level',s.level);
    assert.ok(!g.dead);
    if(zone){assert.equal(g.menu,'victory');assert.ok(s.cleared.includes(zone))}
    else assert.ok(!s.raid);
    g.menu='';
    for(const slot of [0,1,2]){
      const i=s.loot.filter(o=>o.slot===slot).sort((a,b)=>b.power-a.power)[0];
      if(i)g.equip(i.id);
    }
  }
  const n=s.loot.length,lv=s.level;g.nextCycle();
  assert.equal(s.cycle,2);assert.equal(s.loot.length,n);assert.equal(s.level,lv);
  assert.equal(s.cleared.length,0);assert.equal(s.done.length,0);
}
function trialTest(){
  const g=game(),s=g.s;s.trial=true;g.enter(1);
  const boss=g.enemies.find(e=>e.boss);assert.ok(boss.max>900);
  boss.alert=true;s.done.push('1e1','1e2','1e3','1e4');
  g.hurtCD=0;g.echoCD=.03;g.trial(.04);assert.equal(g.zones.length,1);
  const hp=g.p.hp;g.trial(1.04);assert.ok(g.p.hp<hp);assert.equal(g.zones.length,0);
  g.skillCD=4;g.dash(1,0);g.hurt(10);assert.equal(g.p.st,100);assert.equal(g.skillCD,0);
  const gold=s.gold;g.hit(boss,100000);assert.equal(s.gold,gold+150);assert.equal(s.gem,8);
  assert.equal(g.menu,'victory');
}
worldTests();rules();trialTest();
for(const seed of [43,252,601])campaign(seed);
campaign(50,true);
console.log('PASS: harvesting, load, excavation, classes, gear, bosses, raids and new cycle');
