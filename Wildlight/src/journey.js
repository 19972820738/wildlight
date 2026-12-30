'use strict';
const Wild=(()=>{
  const zones=['栖灯营地','赤枫林地','霜蓝峡湾','烬岩裂谷','星砂矿坑'];
  const bosses=['荆棘鹿王','寒潮巨像','熔心魔龙'];
  const jobs=[
    ['巡林者','回旋斩','挥出剑环，震退周围敌人。',5],
    ['磐石卫','岩盾','获得一层护盾，震伤并眩晕近敌。',9],
    ['游隼','箭雨','向最近的敌人连射七支追踪箭。',6],
    ['焰术师','落星','在目标处引爆星火，造成范围伤害。',6],
    ['药灵师','新芽','回复生命，缠住附近敌人。',10],
    ['影刃','残月','连续斩击至多五次，期间免伤。',7],
    ['雷鸣使','连锁雷','电击周围所有敌人并短暂麻痹。',7]
  ];
  const kinds=['木材','铁矿','月草','星砂','金币'];
  const keys=['wood','ore','herb','gem','gold'];
  const buildings=[
    ['铸星坊','开放武器强化与装备洗炼，铁匠岚朔入驻。',{wood:5,ore:3},-9,6],
    ['月露园','药师芸禾入驻。每过一天可领取三瓶药剂。',{wood:6,herb:4},9,6],
    ['守望塔','营地遇袭时自动射击。弓手洛奇入驻。',{wood:9,ore:6},-11,-8],
    ['寻星台','解锁最后三种职业，所有攻击提高 12%。',{wood:6,gem:3,ore:6},11,-8]
  ];
  const sets=['旅途','赤枫','寒潮','熔心'];
  const affixes=['锋锐','坚韧','灵巧','回响'];
  const rarity=['普通','精良','稀有','史诗'];
  const relics=['鹿角灯芯','冰川棱镜','龙焰印记'];
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const heading=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
  function random(seed){return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)}
  function fresh(){
    return {version:1,seed:Math.floor(Math.random()*1e7),zone:0,level:1,xp:0,job:0,
      day:1,clock:20,cycle:1,trial:false,wood:2,ore:1,gem:0,herb:2,gold:25,potion:4,
      built:[],cleared:[],unlocked:[0],garden:0,loot:[],equipped:[0,0,0],serial:1,
      harvest:{},opened:[],wave:0,raid:false,kills:0,done:[],nextEvent:1,
      p:{x:.58,z:1.25,hp:120,st:100,face:0},enhance:0};
  }
  function itemName(item){
    if(item.slot===2)return relics[item.set-1];
    return sets[item.set]+(item.slot===0?'之刃':'护甲');
  }
  function stats(s){
    const gear=s.equipped.map(id=>s.loot.find(i=>i.id===id));
    const [w,a,r]=gear,match=!!(w&&a&&w.set===a.set);
    let hp=120+(s.level-1)*9+(a?a.power*4:0)+(s.job===1?38:0);
    let atk=14+2*(s.level-1)+s.enhance*3+(w?w.power:0);
    let speed=5.45,cd=1;
    for(const i of gear.filter(Boolean)){
      if(i.aff===0)atk+=4;
      if(i.aff===1)hp+=24;
      if(i.aff===2)speed+=.52;
      if(i.aff===3)cd*=.91;
    }
    if(match){hp+=35;atk*=1.2}
    if(s.built.includes(3))atk*=1.12;
    return {hp,atk:Math.round(atk),speed,cd,match,relic:r?.set||0};
  }
  function makeWorld(s){
    const zone=s.zone,rand=random(s.seed+zone*20007);
    const objects=[],walls=[],actors=[];
    const add=(type,x,z,r=0,label='',extra={})=>{
      const obj={type,x,z,r,label,id:zone+'-'+objects.length,rot:0,k:1,...extra};
      objects.push(obj);return obj;
    };
    const half=zone===0?16:zone===4?18:22;
    if(zone===0){
      add('gate',0,-6,0,'远征之门');add('post',-2.65,-6,.62);add('post',2.65,-6,.62);
      add('shop',-6.6,-2.75,1.7,'行商 · 阿栗',{rot:.31});
      add('house',6.8,-3.45,2.25,'旅人小屋',{rot:-.28});
      add('fire',-2.8,2,.62,'营火 · 休整');
      add('chest',3.2,2.2,.61,'启程宝箱',{rot:-.35});
      add('mine',0,9.3,1.25,'星砂矿坑');
      for(const [x,z] of [[-3.9,-3.45],[3.9,-3.45],[-4.9,6.1],[4.9,6.1]])add('lamp',x,z,.24);
      add('guide',-5,-.85,.32,'向导 · 米洛');
      add('sign',1.96,6.14,.22,'矿坑路标');
      buildings.forEach(([name,desc,cost,x,z],i)=>{
        const built=s.built.includes(i);
        add(built?['forge','garden','tower','altar'][i]:'plot',x,z,built?1.35:0,built?name:'建造 · '+name,{build:i});
        if(built)add('resident',x+1.85,z+1.4,.34,['铁匠 · 岚朔','药师 · 芸禾','弓手 · 洛奇','星官 · 夙夜'][i],{build:i});
      });
      for(const [type,x,z] of [['oak',-10.65,.4],['oak',10.65,.8],['oak',-9.7,-5.8],['pine',-11,3],['pine',11,3],['pine',9.8,-6.7],['oak',-6,-9.7],['oak',6,-10.5],['ore',5,4.9],['ore',-7.1,4.1],['herb',-3.25,-1.9],['herb',4.05,.2],['herb',-5.7,3.6]])resource(type,x,z);
    }else{
      add('return',0,zone===4?15:18,0,'返回营地');
      if(zone===4){
        for(let a=-7;a<=7;a++)for(let b=-7;b<=5;b++){
          const x=a*2.18,z=b*2.18;
          if(b===5&&Math.abs(a)<2)continue;
          const u=rand(),kind=u<.12?'gem':u<.43?'ore':'stone';
          add(kind,x,z,1.04,kind==='gem'?'星砂矿脉':kind==='ore'?'铁矿脉':'岩壁',{block:true,reward:kind});
        }
        add('chest',0,-17,0,'矿主遗藏');
      }else{
        add('seal',0,-14,0,bosses[zone-1]+'的祭坛');
        for(const x of [-17,17])add('chest',x,-4,.69,'林间宝箱');
        [[-4,11],[5,10],[-8,4],[7,2],[1,1],[-5,-5],[6,-6],[14,-3],[-14,-2]].forEach(([x,z],i)=>{
          actors.push({x,z,type:i%4===1?'spitter':i%3===0?'brute':'slime',id:zone+'e'+i});
        });
        for(const [x,z] of [[-5,-15],[5,-15],[-7,-12],[7,-12],[-3,16],[3,16]])add('ruin',x,z,.58);
      }
    }
    function resource(t,x,z){
      const tree=t==='oak'||t==='pine';
      const k=tree?.84+rand()*.37:.78+rand()*.42;
      add(t,x,z,tree?.5:t==='herb'?0:.66,tree?'伐木':t==='herb'?'采集月草':'开采铁矿',{reward:tree?'wood':t,k,rot:rand()*6.28,id:zone+'r'+x.toFixed(2)+','+z.toFixed(2)});
    }
    if(zone!==4){
      for(let i=0;i<450;i++){
        const x=(rand()-.5)*half*2,z=(rand()-.5)*half*2;
        const a=rand(),type=a<.38?'pine':a<.67?'oak':a<.85?'ore':'herb';
        if(zone===0 && ((Math.abs(x)<10&&z>-9&&z<8)||Math.abs(x)<3.35))continue;
        if(zone && (Math.abs(x)<3.1||(Math.abs(x)<9&&z<-8)||(Math.abs(x)<6.3&&z>12)))continue;
        if(objects.some(o=>o.type!=='resident'&&Math.hypot(o.x-x,o.z-z)<(o.build!=null?1.8:o.r)+(type==='herb'?1.2:2.55)))continue;
        if(actors.some(o=>Math.hypot(o.x-x,o.z-z)<2))continue;
        resource(type,x,z);
      }
    }
    for(const o of objects){
      if(s.harvest[o.id]>s.day)o.gone=true;
      if(s.opened.includes(o.id))o.opened=true;
      if(o.r)walls.push(o);
    }
    return {objects,walls,actors,half};
  }
  class Journey {
    constructor(data){
      this.s=data||fresh();this.p=this.s.p;this.events=[];this.t=0;this.slot=0;
      this.attackCD=0;this.hurtCD=0;this.dashCD=0;this.skillCD=0;this.shield=0;
      this.combo=0;this.swing=0;this.dashTime=0;this.walk=0;this.dead=false;this.menu='';
      this.enter(this.s.zone,true);
    }
    get stats(){return stats(this.s)}
    emit(kind,data={}){this.events.push({kind,...data})}
    say(text){this.emit('say',{text})}
    has(cost){return Object.entries(cost).every(([k,v])=>this.s[k]>=v)}
    pay(cost){
      if(!this.has(cost)){this.say('材料不足');return false}
      for(const [k,v] of Object.entries(cost))this.s[k]-=v;
      return true;
    }
    add(key,num){this.s[key]+=num;this.say((kinds[keys.indexOf(key)]||'药剂')+' +'+num)}
    enter(z,keep=false){
      const s=this.s,p=this.p;
      s.zone=z;this.world=makeWorld(s);this.enemies=[];this.bolts=[];this.zones=[];this.target=null;
      this.dashTime=0;this.hurtCD=.85;this.swing=0;this.echoCD=2.3;
      if(z===0&&!keep&&s.pending){s.pending=false;s.raid=true}
      if(!keep){p.x=0;p.z=z===0?1.25:z===4?13:15;p.face=z?Math.PI:0}
      for(const a of this.world.actors)if(!s.done.includes(a.id))this.spawn(a.type,a.x,a.z,a.id);
      if(z>0&&z<4 && !s.cleared.includes(z))this.spawn('boss',0,-14,'b'+z);
      if(!z&&s.raid)this.raid();
      if(this.world.walls.some(o=>!o.gone&&dist(o,p)<o.r+.38)){p.x=0;p.z=z===4?13:z?15:1.25}
      this.emit('world');this.emit('save');
    }
    move(a,dx,dz,r=.4){
      const h=this.world.half;
      const blocked=(x,z)=>this.world.walls.some(o=>!o.gone&&(o.block?
        Math.abs(x-o.x)<1.07+r&&Math.abs(z-o.z)<1.07+r:Math.hypot(x-o.x,z-o.z)<r+o.r));
      const x=clamp(a.x+dx,-h,h),z=clamp(a.z+dz,-h,h);
      if(!blocked(x,a.z))a.x=x;
      if(!blocked(a.x,z))a.z=z;
    }
    near(){
      let best=Infinity,n=null;
      for(const o of this.world.objects){
        if(o.gone||!o.label||o.opened)continue;
        const d=dist(o,this.p)-o.r;
        if(d<(o.block?1.7:2.38)&&d<best){best=d;n=o}
      }
      return n;
    }
    gather(o){
      if(!o||o.gone||!o.reward||dist(o,this.p)-o.r>2.65)return false;
      this.p.face=heading(this.p,o);this.swing=.27;
      o.gone=true;this.s.harvest[o.id]=this.s.day+(o.block?3:2);
      this.emit('harvest',{o});this.emit('burst',{x:o.x,z:o.z,color:o.reward==='wood'?0xffbc6c:0x77ffff});
      const k=o.reward==='stone'?'ore':o.reward;
      this.add(k,o.block?(o.reward==='stone'?1:3):k==='herb'?2:3);
      if(o.block&&o.reward==='stone'&&Math.random()<.18)this.add('gem',1);
      this.xp(o.block?8:6);return true;
    }
    interact(){
      const o=this.near(),s=this.s;
      if(!o){this.say('走近有标记的物体再交互');return}
      if(o.reward){this.gather(o);return}
      const type=o.type;
      if(type==='chest'){
        o.opened=true;s.opened.push(o.id);this.add('gold',30);s.potion+=2;
        this.drop(Math.min(3,s.zone),s.zone===4?3:1);this.emit('harvest',{o});
      }else if(type==='return'){this.enter(0)}
      else if(type==='mine'){if(s.raid)this.say('先击退营地的入侵者');else this.enter(4)}
      else if(type==='sign'){this.say('向南走，在矿坑入口按 E 下矿')}
      else if(type==='seal'){this.say(s.cleared.includes(s.zone)?'此处的星炬已经点亮':'先击败本区的四名守卫')}
      else if(type==='fire'||type==='house'){this.menu='rest'}
      else if(type==='gate'){this.menu='map'}
      else if(type==='shop'){this.menu='shop'}
      else if(type==='guide'){this.menu='guide'}
      else if(type==='plot'){this.menu='build'}
      else if(o.build===0)this.menu='craft';
      else if(o.build===1){
        if(s.garden===s.day)this.say('月露园明日可再次收获');
        else{s.garden=s.day;this.add('potion',3)}
      }else if(o.build===2){this.say('守望塔已就绪 · 来袭时自动射击')}
      else this.menu='jobs';
      this.emit('save');
    }
    rest(){
      if(this.s.raid){this.say('先击退入侵者');return}
      this.p.hp=this.stats.hp;this.p.st=100;this.skillCD=0;
      this.dawn();this.s.clock=18;this.enter(0);this.say('新的一天 · 恢复全部生命');
    }
    dawn(){
      const s=this.s;s.day++;
      for(const o of this.world.objects)if(o.gone&&!o.block&&s.harvest[o.id]<=s.day&&dist(o,this.p)>o.r+.65){o.gone=false;this.emit('restore',{o})}
      if(!s.raid&&s.day>=3&&Math.random()<.4){s.raid=true;if(!s.zone)this.raid();this.say('营地遭到夜兽袭击')}
      else if(Math.random()<.55){s.gem+=2;this.say('流星雨 · 收到星砂 ×2')}
      else {s.herb+=3;this.say('露水丰收 · 月草 ×3')}
    }
    xp(n){
      const s=this.s;s.xp+=n;
      while(s.xp>=this.need()){
        s.xp-=this.need();s.level++;this.p.hp=Math.min(this.stats.hp,this.p.hp+35);
        this.say('升级 · Lv.'+s.level+(s.level===2?'  可在 C 选择职业':''));
        this.emit('burst',{x:this.p.x,z:this.p.z,color:0xffdf68});
      }
    }
    need(){return 48+this.s.level*12}
    job(i){
      const s=this.s;
      if(!s.unlocked.includes(i)){
        if(s.level<2||i>3&&!s.built.includes(3)){this.say('等级或建筑条件未满足');return}
        if(s.unlocked.length>1&&!this.pay({gold:35}))return;
        s.unlocked.push(i);
      }
      s.job=i;this.p.hp=Math.min(this.p.hp,this.stats.hp);this.say('已转职 · '+jobs[i][0]);
    }
    drop(set,grade,slot=Math.random()<.5?0:1){
      const s=this.s;
      const item={id:s.serial++,slot,set,grade,power:3+set*3+grade*4+2*(s.cycle-1),aff:Math.floor(Math.random()*4)};
      if(s.loot.length>=40){
        const spare=s.loot.find(i=>!s.equipped.includes(i.id)&&i.slot!==2);
        if(spare){s.loot=s.loot.filter(i=>i!==spare);s.gold+=12}
      }
      s.loot.push(item);if(!s.equipped[slot])s.equipped[slot]=item.id;
      this.say('获得 '+rarity[grade]+' · '+itemName(item));return item;
    }
    equip(id){
      const s=this.s,item=s.loot.find(i=>i.id===id);if(!item)return;
      s.equipped[item.slot]=id;this.p.hp=Math.min(this.p.hp,this.stats.hp);
    }
    craft(key,n=0){
      const s=this.s;
      if(key==='build'){
        if(!buildings[n]||s.zone||s.built.includes(n)||s.raid)return;
        if(!this.pay(buildings[n][2]))return;
        s.built.push(n);this.enter(0,true);
        const plot=this.world.objects.find(o=>o.build===n);
        if(dist(this.p,plot)<2.5){this.p.x=plot.x;this.p.z=plot.z+2.4}
        this.say(buildings[n][0]+'落成 · 新居民入驻');
      }else if(key==='potion'&&this.pay({herb:2})){this.add('potion',1)}
      else if(key==='gear'&&this.pay({wood:3,ore:4,gold:10})){this.drop(clamp(s.zone,0,3),Math.random()<.27?2:1,n)}
      else if(key==='upgrade'&&s.built.includes(0)&&this.pay({ore:3+s.enhance,gold:10+5*s.enhance})){
        s.enhance++;this.say('武器强化 +'+s.enhance);
      }else if(key==='roll'&&s.built.includes(0)){
        const i=s.loot.find(i=>i.id===n);
        if(i&&this.pay({gem:1,gold:8})){i.aff=(i.aff+1+Math.floor(Math.random()*3))%4;this.say('新词缀 · '+affixes[i.aff])}
      }else if(key==='sell'){
        const i=s.loot.find(i=>i.id===n);if(!i||s.equipped.includes(n))return;
        this.add('gold',8+i.grade*5);s.loot=s.loot.filter(item=>item!==i);
      }else if(key==='buy'&&keys.includes(n)&&n!=='gold'&&this.pay({gold:n==='gem'?20:6})){this.add(n,1)}
    }
    nextCycle(){
      const s=this.s;if(s.cleared.length!==3)return;
      s.cycle++;s.seed++;s.cleared=[];s.done=[];s.opened=[];s.harvest={};s.raid=false;s.pending=false;
      this.p.hp=this.stats.hp;this.enter(0);this.say('第 '+s.cycle+' 周目 · 荒野重生');
    }
    raid(){
      this.s.raid=true;this.s.wave++;
      for(let i=0;i<5;i++)this.spawn(i%2?'brute':'slime',-3+i*1.5,-9-i%2*2,'r'+i);
    }
    spawn(type,x,z,id){
      const s=this.s,b=type==='boss',power=(1+.52*(s.cycle-1))*(s.trial&&s.zone?(b?1.72:1.27):1);
      const hp=Math.round((b?[0,545,1220,1760][s.zone]:type==='brute'?94:type==='slime'?55:67)*power*(b?1:1+.78*Math.max(0,s.zone-1)));
      const e={type,x,z,homeX:x,homeZ:z,id,face:0,hp,max:hp,boss:b,r:b?1.45:.62,
        cd:.46+Math.random(),wind:0,flash:0,stun:0,index:0,seq:0};
      this.enemies.push(e);this.emit('enemy',{e});return e;
    }
    seals(){return this.s.done.filter(id=>id.startsWith(this.s.zone+'e')).length}
    active(e){return e.hp>0 && (!e.boss||this.seals()>=4)}
    hit(e,d,stun=0){
      if(!this.active(e))return;
      const s=this.s;e.flash=.13;e.alert=true;
      if(e.boss){
        if(e.open>0)d*=1.48;
        else if(dist(e,this.p)>5.75)d*=.49;
      }
      const crit=Math.random()<.13;d=Math.round(d*(crit?1.65:1));e.hp-=d;
      if(!e.boss)e.stun=Math.max(stun,e.stun);
      this.emit('number',{x:e.x,z:e.z,text:(crit?'✦ ':'')+d,color:crit?'#ffce56':'#fff5d9'});
      if(e.hp>0)return;
      this.emit('burst',{x:e.x,z:e.z,color:0xffcc75});
      s.kills++;s.gold+=e.boss?75:6;s.ore+=Math.random()>.51?1:0;
      this.xp(e.boss?98:21);
      if(e.id.startsWith(s.zone+'e'))s.done.push(e.id);
      if(e.boss){
        s.cleared.push(s.zone);s.gem+=4;
        if(s.trial){s.gem+=4;s.gold+=75}
        this.zones.forEach(a=>a.wind=0);this.zones=[];this.bolts.forEach(b=>b.life=0);
        if(s.cleared.length===1)s.pending=true;
        this.drop(s.zone,3,2);this.drop(s.zone,2,0);this.drop(s.zone,2,1);
        this.menu='victory';this.emit('save');
      }else if(!s.zone&&!this.enemies.some(o=>o.hp>0)){
        s.raid=false;s.gold+=65;s.gem+=3;this.say('营地守住了 · 金币 +65　星砂 +3');
      }else if(Math.random()<.32)this.drop(s.zone,Math.floor(Math.random()*3));
      if(this.seals()===4&&!s.cleared.includes(s.zone))this.say('封印解开 · 前往北方祭坛');
      if(this.stats.relic===1)this.p.hp=Math.min(this.stats.hp,this.p.hp+8);
    }
    hurt(n){
      if(this.dead||this.menu==='victory')return;
      if(this.dashTime>0&&!this.counter){
        this.counter=true;this.p.st=Math.min(100,this.p.st+22);this.skillCD=0;
        this.emit('shock',{x:this.p.x,z:this.p.z,r:3.45,c:0x69fff7});
        this.say('完美闪避 · 返还气力，技能就绪');
      }
      if(this.hurtCD>0)return;
      const s=this.s,p=this.p;
      n=Math.ceil(n*(s.trial&&s.zone?1.55:1)*(1+(s.cycle-1)*.29)*(this.stats.relic===2?.8:1));
      if(this.shield>0){const v=Math.min(n,this.shield);n-=v;this.shield-=v}
      this.hurtCD=.54;p.hp=clamp(p.hp-n,0,this.stats.hp);
      this.emit('hurt');this.emit('number',{x:p.x,z:p.z,text:'−'+n,color:'#ff806b'});
      if(p.hp<=0){this.dead=true;this.menu='dead'}
    }
    revive(){
      this.dead=false;this.s.gold=Math.floor(this.s.gold*.9);
      this.p.hp=this.stats.hp;this.p.st=100;this.enter(0);
    }
    nearest(r,from=this.p){
      let obj=null;
      for(const e of this.enemies){const d=dist(e,from);if(this.active(e)&&d<r){r=d;obj=e}}
      return obj;
    }
    projectile(a,angle,damage,friendly,speed=9,homing=null){
      const b={x:a.x,z:a.z,angle,damage,friendly,speed,homing,life:1.6};
      this.bolts.push(b);this.emit('bolt',{b});
    }
    attack(aim=null){
      if(this.attackCD>0||this.dashTime>0||this.dead)return;
      const p=this.p,sta=this.stats;
      if(this.slot===2||this.slot===3){
        const o=this.world.objects.filter(o=>o.reward&&o.reward!=='herb'&&!o.gone&&((this.slot===2)===(o.reward==='wood'))).sort((a,b)=>dist(a,p)-dist(b,p))[0];
        if(!this.gather(o))this.say(this.slot===2?'靠近树木后砍伐':'靠近矿石后开采');
        this.attackCD=.42;return;
      }
      const bow=this.slot===1;
      const enemy=this.nearest(bow?12:3.75);
      if(aim)p.face=heading(p,aim);else if(enemy)p.face=heading(p,enemy);
      this.combo=this.t-this.lastHit<.87?(this.combo+1)%3:0;this.lastHit=this.t;
      this.attackCD=bow?.51:this.combo===2?.49:.32;this.swing=.27;
      if(bow){
        this.projectile(p,p.face,sta.atk*(this.s.job===2?1.34:.91),true,15);
      }else{
        for(const e of this.enemies){
          if(dist(e,p)<(this.combo===2?3.15:2.55)+e.r&&(this.combo===2||Math.cos(heading(p,e)-p.face)>.03)){
            this.hit(e,sta.atk*(this.combo===2?1.55:1),.12);
          }
        }
        this.emit('slash',{x:p.x,z:p.z,face:p.face,full:this.combo===2});
      }
      if(sta.relic===3&&this.combo===2)this.projectile(p,p.face,sta.atk,true,12);
    }
    dash(dx,dz){
      const p=this.p;if(this.dashCD>0||p.st<22||this.dead)return;
      this.dashCD=.67;this.counter=false;this.hurtCD=.37;this.dashTime=.19;p.st-=22;
      if(dx||dz)p.face=Math.atan2(dx,dz);
      this.emit('burst',{x:p.x,z:p.z,color:0x85f8ff});
    }
    heal(){
      if(this.s.potion<1){this.say('药剂用完了 · B 合成');return}
      if(this.p.hp>=this.stats.hp){this.say('生命已满');return}
      this.s.potion--;this.p.hp=Math.min(this.stats.hp,this.p.hp+65);this.say('恢复生命');
      this.emit('burst',{x:this.p.x,z:this.p.z,color:0x6cff8e});
    }
    skill(){
      if(this.skillCD>0||this.dead)return;
      const s=this.s,p=s.p,a=this.stats,j=s.job,t=this.nearest(11);
      if([2,3,5].includes(j)&&!t){this.say('附近没有可攻击的目标');return}
      this.skillCD=jobs[j][3]*a.cd;
      const at=j===3?t:p;
      const r=[4.5,4,1,4.5,5,4,8][j];
      this.emit('skill',{x:at.x,z:at.z,r,j});this.say(jobs[j][1]);
      if(j===1)this.shield=52;
      if(j===4)p.hp=Math.min(a.hp,p.hp+52);
      if(j===2){
        for(let i=-3;i<=3;i++)this.projectile(p,heading(p,t)+i*.16,a.atk*.77,true,13,t);
      }else if(j===5){
        this.hurtCD=1.05;
        for(let k=0;k<5;k++){
          const e=this.nearest(11);if(!e)break;
          this.hit(e,a.atk*.97);this.emit('slash',{x:e.x,z:e.z,face:k*1.2,full:false});
        }
      }else{
        for(const e of this.enemies)if(dist(at,e)<r+e.r){
          this.hit(e,a.atk*[2.55,1.9,0,4.3,1.55,0,2.6][j],j===6?2:1);
          if(!e.boss&&j===0){const f=heading(p,e);this.move(e,Math.sin(f)*1.35,Math.cos(f)*1.35)}
          this.emit('burst',{x:e.x,z:e.z,color:0xffd981});
        }
      }
    }
    resolve(e,atk){
      const p=this.p;
      if(e.pattern==='charge'){
        e.charge=.49;e.charged=false;
      }else if(e.pattern==='frost'){
        const d=dist(p,e.mark);
        if(d>2.55 && d<7.05)this.hurt(atk+6);
        this.emit('shock',{x:e.x,z:e.z,r:7,c:0x7fefff});
      }else if(e.pattern==='fan'){
        // Staggered bolts leave gaps between the two sweeps.
        for(let j=-4;j<=4;j++)this.projectile(e,e.face+j*.195,atk,false,7.6);
        e.follow=.46;
      }else if(e.pattern==='burst'){
        const n=e.enraged?15:10;
        for(let i=0;i<n;i++)this.projectile(e,e.face+i*2*Math.PI/n,atk,false,5.8);
      }else if(e.pattern==='shot')this.projectile(e,e.face,atk,false,7.4);
      else{
        const pos=e.mark;
        if(dist(pos,p)<e.range+.18)this.hurt(atk+(e.boss?4:0));
        this.emit('burst',{x:pos.x,z:pos.z,color:0xff7049});
      }
    }
    think(e,dt){
      const p=this.p,s=this.s,d=dist(p,e),f=heading(e,p);
      e.open=Math.max(0,(e.open||0)-dt);e.flash=Math.max(0,e.flash-dt);e.stun=Math.max(0,e.stun-dt);
      if(!this.active(e)||e.stun>0)return;
      if(d>(e.boss?12.5:7.8)&&!e.alert&&s.zone)return;
      e.alert=true;e.cd-=dt;
      if(e.boss&&e.hp<e.max*.5&&!e.enraged){
        e.enraged=true;this.say('首领狂暴 · 小心援军');
        for(let i of [-1,1])this.spawn('slime',e.x+i*2.35,e.z+1,'minion');
      }
      const ranged=e.type==='spitter';
      if(e.charge>0){
        const travel=16*Math.min(dt,e.charge);e.charge-=dt;
        this.move(e,Math.sin(e.face)*travel,Math.cos(e.face)*travel,.94);
        if(e.charge<=0)e.open=1.12;
        if(!e.charged&&dist(e,p)<1.48){this.hurt(33);e.charged=true}
        return;
      }
      if(e.follow>0 && (e.follow-=dt)<=0)
        for(let j=-4;j<=3;j++)this.projectile(e,e.face+(j+.5)*.195,31,false,8.7);
      if(e.open>0)return;
      if(e.wind>0){
        e.wind-=dt;
        if(e.wind<=0){
          const atk=(e.boss?20:e.type==='brute'?13:8)+s.zone*(e.boss?5:3);
          this.resolve(e,atk);
          if(['frost','fan'].includes(e.pattern))e.open=1.32;
          e.cd=e.boss?(e.enraged?.54:.95):1.28;e.seq++;
        }
        return;
      }
      e.face=f;
      if(e.cd<=0&&d<(ranged?8:e.boss?8.8:2.06)){
        const k=e.seq%3;
        e.pattern=e.boss?(k===0?['','charge','frost','fan'][s.zone]:k===1?'fall':'burst'):ranged?'shot':'smash';
        if(e.boss)this.emit('intent',{e});
        e.range=e.boss?(s.zone===1?2.65:s.zone===2?3.45:3.05):e.type==='brute'?2.45:1.85;
        e.mark=e.pattern==='fall'?{x:p.x,z:p.z}:{x:e.x,z:e.z};
        e.wind=e.wait=e.boss?(e.enraged?.68:.96):.62;
        this.emit('warn',{e});return;
      }
      if(d>(ranged?4.7:e.boss?3.6:1.43)){
        const step=(e.boss?3.29:ranged?1.62:2.1+s.zone*.16)*dt;
        const x=e.x,z=e.z;this.move(e,Math.sin(f)*step,Math.cos(f)*step);
        if(Math.hypot(x-e.x,z-e.z)<step*.45){
          const sign=e.x<p.x?-1:1;
          this.move(e,Math.sin(f+sign*1.54)*step,Math.cos(f+sign*1.54)*step);
        }
        e.index+=dt*11;
      }
    }
    // In the trial a delayed blast targets the hero's old position, even during a boss opening.
    trial(dt){
      const boss=this.enemies.find(e=>e.boss&&e.alert&&this.active(e));
      if(boss&&(this.echoCD-=dt)<=0){
        this.echoCD=boss.enraged?2.15:3.2;
        const e={pattern:'fall',mark:{x:this.p.x,z:this.p.z},range:2.3,wind:1.04,wait:1.04,hp:1};
        this.zones.push(e);this.emit('warn',{e});
      }
      this.zones=this.zones.filter(e=>{
        e.wind-=dt;if(e.wind>0)return true;
        this.resolve(e,19+this.s.zone*4);
        this.emit('shock',{...e.mark,r:e.range,c:0xff6c26});return false;
      });
    }
    update(dt,input={}){
      if(this.dead||this.menu)return;
      const s=this.s,p=this.p;this.t+=dt;s.clock+=dt;
      if(s.clock>=160){s.clock-=160;this.dawn()}
      for(const k of ['skillCD','attackCD','dashCD','dashTime','hurtCD','swing'])this[k]=Math.max(0,this[k]-dt);
      p.st=Math.min(100,p.st+dt*18);
      const x=input.x||0,z=input.z||0,d=Math.hypot(x,z);
      if(this.dashTime>0)this.move(p,Math.sin(p.face)*dt*19,Math.cos(p.face)*dt*19);
      else if(d){
        if(this.swing<.09)p.face=Math.atan2(x,z);
        const speed=this.stats.speed*dt/(Math.max(d,1))*(this.swing>.06?.68:1);
        this.move(p,x*speed,z*speed);this.walk+=dt*13;
      }
      if(input.attack)this.attack(input.aim);
      if(s.trial&&s.zone)this.trial(dt);
      for(const e of [...this.enemies]){
        this.think(e,dt);
        // Avoid standing inside a large model after a lunge or dodge.
        if(e.boss&&this.active(e)&&!this.dashTime&&!(e.charge>0)){
          const overlap=1.96-dist(e,p),a=heading(e,p);
          if(overlap>0){const gap=Math.min(dt*9,overlap);this.move(p,gap*Math.sin(a),gap*Math.cos(a))}
        }
      }
      if(s.raid&&!s.zone&&s.built.includes(2)){
        this.towerCD=(this.towerCD||0)-dt;
        if(this.towerCD<0){
          const e=this.nearest(50);if(e)this.hit(e,32);this.towerCD=1.1;
        }
      }
      for(const b of this.bolts){
        if(b.life<=0)continue;
        if(b.homing?.hp>0)b.angle=heading(b,b.homing);
        b.x+=Math.sin(b.angle)*b.speed*dt;b.z+=Math.cos(b.angle)*b.speed*dt;b.life-=dt;
        if(b.friendly){
          const e=this.enemies.find(e=>this.active(e)&&dist(e,b)<e.r+.21);
          if(e){this.hit(e,b.damage,.09);b.life=0}
        }else if(dist(b,p)<.66){this.hurt(b.damage);b.life=0}
      }
      this.bolts=this.bolts.filter(b=>b.life>0);
      this.enemies=this.enemies.filter(e=>e.hp>0);
    }
  }
  return {Journey,fresh,zones,jobs,kinds,keys,buildings,sets,affixes,rarity,relics,bosses,dist,heading,clamp,random,itemName};
})();
if(typeof module!=='undefined')module.exports=Wild;
