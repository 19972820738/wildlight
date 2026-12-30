'use strict';
(()=>{
 const $=id=>document.getElementById(id),W=Wild,{jobs,kinds,keys,buildings,sets,rarity,affixes,relics,zones,bosses,dist}=W;
 const SAVE='wildlight.campaign.1',dlg=$('dialog'),box=$('content'),canvas=$('scene');
 const valid=s=>s?.version===1&&Number.isInteger(s.zone)&&s.zone>=0&&s.zone<=4&&Number.isFinite(s.p?.hp)&&
   ['level','day','cycle','serial','job','xp','potion','enhance','seed','kills','wave','garden',...keys].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0&&s[k]<1e9)&&
   ['level','day','cycle','serial'].every(k=>s[k]>0)&&s.xp<48+s.level*12&&Number.isFinite(s.clock)&&s.clock>=0&&s.clock<160&&
   Number.isInteger(s.job)&&jobs[s.job]&&['built','equipped','done','cleared','loot','opened','unlocked'].every(k=>Array.isArray(s[k]))&&
   s.equipped.length===3&&s.equipped.every((id,k)=>id===0||s.loot.some(i=>i?.id===id&&i.slot===k))&&
   s.done.every(v=>typeof v==='string')&&s.opened.every(v=>typeof v==='string')&&s.unlocked.includes(s.job)&&
   s.built.every(i=>Number.isInteger(i)&&buildings[i])&&s.cleared.every(i=>[1,2,3].includes(i))&&
   s.loot.every(i=>i&&Number.isSafeInteger(i.id)&&i.id>0&&Number.isInteger(i.set)&&sets[i.set]&&[0,1,2].includes(i.slot)&&Number.isInteger(i.grade)&&rarity[i.grade]&&Number.isInteger(i.aff)&&affixes[i.aff]&&Number.isSafeInteger(i.power)&&i.power>0)&&
   s.harvest&&typeof s.harvest==='object'&&Math.abs(s.p.x)<=22&&Math.abs(s.p.z)<=22&&Number.isFinite(s.p.x)&&Number.isFinite(s.p.z)&&Number.isFinite(s.p.face)&&Number.isFinite(s.p.st)&&s.p.hp>0;
 let data=null,sound=true;
 try{const old=JSON.parse(localStorage.getItem(SAVE));if(valid(old))data=old;sound=localStorage.getItem('wildlight.sound')!=='off'}catch{}
 const g=new W.Journey(data);g.events.length=0;
 let view;
 try{view=View(canvas,g)}catch(e){$('fail').hidden=false;console.error(e);return}
 let audio,previous=performance.now(),clock=0,saveAt=0,mouse=null,held=false,stick=null,aim=null,saving=true;
 const pressed=new Set(),numbers=[],tags=new Map();
 function fx(name){
   if(!sound||!window.AudioContext)return;
   if(!audio){try{audio=new AudioContext()}catch{return}}
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   const [f,end,len]=({hurt:[140,34,.18],slash:[330,45,.11],bolt:[510,162,.14],skill:[156,775,.36],harvest:[830,490,.14],world:[240,602,.34]})[name]||[];
   if(!f)return;
   const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
   o.type='triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
   v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.094,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+len);
   o.connect(v).connect(audio.destination);o.start();o.stop(t+len);
 }
 function say(str){
   const el=document.createElement('div');el.textContent=str;$('notices').appendChild(el);
   if($('notices').childElementCount>3)$('notices').firstChild.remove();
   setTimeout(()=>el.remove(),2150);
 }
 function save(){
   if(g.dead||g.p.hp<=0)return;
   try{localStorage.setItem(SAVE,JSON.stringify(g.s));saving=true}
   catch{if(saving)say('浏览器禁用本地存储，请在设置中导出存档');saving=false}
 }
 function download(file,body){
   const a=document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type:'application/octet-stream'}));
   a.href=url;a.download=file;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 const ico=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
 const icons=['sword','bow','axe','pick','flask','star','jump'];
 const slots=['星钢剑','短弓','伐木斧','矿镐','生命药剂','职业技能','闪避'];
 const actions=['1','2','3','4','R','Q','空格'];
 $('hot').innerHTML=icons.map((id,i)=>'<button data-id="'+i+'" data-tip="'+slots[i]+'" aria-label="'+slots[i]+'">'+ico(id)+'<small>'+actions[i]+'</small><b></b><i></i></button>').join('');
 const side=[['pack','背包','I','bag'],['helm','转职','C','jobs'],['hammer','制作','B','craft'],['home','建造','V','build'],['map','地图','M','map'],['gear','设置与轨迹','Esc','pause']];
 $('side').innerHTML=side.map(([id,n,k,p])=>'<button data-page="'+p+'" data-tip="'+n+' '+k+'" aria-label="'+n+'">'+ico(id)+'<small>'+k+'</small></button>').join('');
 const hot=[...$('hot').children];
 const wallet=()=>'<div class="wallet">'+keys.map((k,i)=>'<span>'+kinds[i]+'　'+g.s[k]+'</span>').join('')+'</div>';
 const btn=(label,cmd,n='',disabled=false,go=false)=>'<button data-cmd="'+cmd+'" data-n="'+n+'" '+(disabled?'disabled':'')+' class="'+(go?'go':'')+'">'+label+'</button>';
 const row=(name,desc,options='')=>'<div class="row"><div class="col"><b>'+name+'</b><small>'+desc+'</small></div>'+options+'</div>';
 const cost=o=>Object.entries(o).map(([k,v])=>'<span class="'+(g.s[k]<v?'bad':'')+'">'+kinds[keys.indexOf(k)]+' ×'+v+'</span>').join('　');
 const statText=()=>{const a=g.stats;return '<p>攻击 <b>'+a.atk+'</b>　生命上限 <b>'+a.hp+'</b>　武器 <b>+'+g.s.enhance+'</b>　等级 <b>'+g.s.level+'</b>　经验 '+g.s.xp+' / '+g.need()+'</p>'};
 const controls=()=>'<div class="flux">'+btn('背包','page','bag')+btn('转职','page','jobs')+btn('制作','page','craft')+btn('营地','page','build')+btn('地图','page','map')+'</div>';
 function clear(){
   pressed.clear();held=false;mouse=null;aim=null;stick=null;$('stick').firstChild.style.transform='';
 }
 function close(){
   if(g.dead)return;
   if(dlg.open)dlg.close();
   g.menu='';clear();previous=performance.now();save();
 }
 function open(name){
   clear();g.menu=name;
   const s=g.s,st=g.stats;
   let title='',content='',tools=false;
   switch(name){
    case 'bag':
      title='行囊与装备';tools=true;
      content=wallet()+statText()+'<p>同系列的剑和护甲同时穿戴，攻击提高 20%，生命上限 +35。'+(st.match?'<b>套装已激活</b>':'')+'</p>';
      if(!s.loot.length)content+='<p>行囊里还没有装备。先开启营火右侧的宝箱，或在「制作」打造旅途装备。</p>';
      for(const i of [...s.loot].sort((a,b)=>+s.equipped.includes(b.id)-+s.equipped.includes(a.id)||b.grade-a.grade)){
        const on=s.equipped.includes(i.id);
        const perk=['攻击 +4','生命 +24','移速 +0.52','冷却缩短 9%'][i.aff];
        content+=row((on?'◆ ':'')+rarity[i.grade]+' · '+W.itemName(i),([ '武器　攻击 +'+i.power,'护甲　生命 +'+i.power*4,['','击杀回血 8','受伤减少 20%','第三击追加火弧'][i.set] ][i.slot])+'　'+affixes[i.aff]+' · '+perk,
          (on?'<span class="good">已装备</span>':btn('装备','equip',i.id)+btn('出售','sell',i.id))+(s.built.includes(0)?btn('洗炼','roll',i.id,!g.has({gold:8,gem:1})):''));
      }
      content+='<p>铸星坊洗炼消耗 1 星砂、8 金币。首件自动穿戴。背包超过 40 件会优先折价出售最早获得的未装备普通兵甲。</p>';break;
    case 'jobs':
      title='星炬传承';tools=true;content=wallet()+statText()+'<p>达到 2 级首次转职免费，之后解锁新职业需 35 金币。已解锁职业可自由切换。按 Q 施放当前技能。</p>';
      jobs.forEach(([n,skill,desc,cd],i)=>{
        const got=s.unlocked.includes(i),locked=!got&&(s.level<2||i>3&&!s.built.includes(3));
        content+=row(n+'　·　'+skill,desc+' 冷却 '+cd+' 秒。'+(i===1?' 额外生命 +38。':i===2?' 弓箭增伤。':''),
          i===s.job?'<b class="good">当前职业</b>':btn(got?'切换':locked?(s.level<2?'需等级 2':'需寻星台'):s.unlocked.length===1?'免费解锁':'35 金币','job',i,locked,!locked&&!got));
      });break;
    case 'craft':
      title='随身制作';tools=true;
      content=wallet()+row('月露药剂 ×1',cost({herb:2})+'　恢复 65 生命',btn('调制','potion','',s.herb<2))+
        row(sets[Math.min(s.zone,3)]+'系列',cost({wood:3,ore:4,gold:10})+'　所在区域决定套装，矿坑产出熔心系列。',btn('铸剑','gear',0)+btn('制甲','gear',1))+
        row('强化武器　+'+s.enhance,cost({ore:3+s.enhance,gold:10+5*s.enhance})+'　每级增加 3 点基础攻击，换装保留。',btn(s.built.includes(0)?'强化':'需铸星坊','upgrade','',!s.built.includes(0)))+
        row('装备洗炼','铸星坊落成后，在背包重置词缀。',btn('查看背包','page','bag'));
      break;
    case 'build':
      title='营地建设';tools=true;
      content=wallet()+'<p>每处建筑都有专属地块。回到营地并击退所有入侵者后即可施工。</p>';
      buildings.forEach(([n,d,c],i)=>content+=row(n,d+'<br>'+cost(c),s.built.includes(i)?'<b class="good">已落成</b>':btn('建造','build',i,s.zone||s.raid||!g.has(c),true)));
      if(!s.zone&&!s.raid)content+='<div class="flux">'+btn('前往商铺','page','shop')+btn('营火休整','page','rest')+'</div>';
      break;
    case 'shop':
      title='行商阿栗';content=wallet()+'<p>「趁天色还亮，备好远行的材料吧。」</p>';
      keys.slice(0,4).forEach((k,i)=>content+=row(kinds[i]+' ×1',(k==='gem'?20:6)+' 金币',btn('购买','buy',k)));
      content+='<div class="flux">'+btn('出售装备','page','bag')+btn('营地建设','page','build')+'</div>';break;
    case 'map':
      title='远征地图';content='<canvas id="atlas" width="520" height="300"></canvas><p>金色菱形代表目标，红点代表敌人，蓝点是矿石，绿色是树木，浅紫色是月草。营地可直接选择目的地。</p>';
      content+=row('燃炬试炼 · '+(s.trial?'已开启':'未开启'),'野外敌人更强，首领战中脚下会落下火雨。首领奖励的金币与星砂翻倍。',btn(s.zone?'回营调整':s.trial?'关闭试炼':'开启试炼','trial','',!!s.zone||!!s.raid,s.trial));
      for(const [i,n] of zones.entries()){
        const cleared=s.cleared.includes(i);
        const txt=i===0?'休整 · 建造 · 交易':i===4?'逐格开凿，寻找星砂与深处宝箱':(cleared?'星炬已点亮':'守卫 '+Math.min(4,s.done.filter(id=>id.startsWith(i+'e')).length)+'/4')+'　'+bosses[i-1]+'　掉落 '+relics[i-1];
        const lock=i>1&&i<4&&!s.cleared.includes(i-1);
        content+=row(n,txt,s.zone===i?'<span class="good">所在区域</span>':btn(lock?'前区未通':s.zone&&i?'先回营':!i?'回营':'前往','travel',i,!!lock||!!(s.zone&&i)||s.raid&&s.zone===0,true));
      }
      if(s.raid&&!s.zone)content+='<p class="bad">先击退营地的入侵者。</p>';
      if(s.cleared.length===3)content+='<div class="flux">'+btn('开启下一周目','page','cycle')+'</div>';
      break;
    case 'cycle':
      title='再次出发';content='<p>保留职业、等级、物资、装备与营地建筑。荒野和矿坑重新生成，守卫与首领会复活，敌人更强，装备基础属性提高。</p><div class="flux">'+btn('确认进入第 '+(s.cycle+1)+' 周目','cycle','',false,true)+btn('暂不进入','close')+'</div>';break;
    case 'rest':
      title='营火旁';content='<p>休息到第二天，恢复生命、气力并重置技能。树木与采集点每两天恢复，矿坑岩层每三天再生。第三天起，营地可能遭到袭击。</p><div class="flux">'+btn('休息到明日','rest','',s.raid,true)+btn('制作药剂','page','craft')+btn('营地建设','page','build')+'</div>';break;
    case 'victory':
      title=s.cleared.length===3?'三炬重燃':'星炬已点亮';
      content='<p>击败了 '+bosses[s.zone-1]+'！获得专属遗物「'+relics[s.zone-1]+'」、'+sets[s.zone]+'套装、'+(s.trial?'8 星砂和 150 金币（试炼双倍）':'4 星砂和 75 金币')+'。</p><p>'+(s.cleared.length===3?'你照亮了三片荒野。在地图中可以开启更难的下一周目。':s.pending?'营地遭到袭击，回去守住营火！':'下一片荒野已经开放，回营整备后再出发。')+'</p><div class="flux">'+btn('查看战利品','page','bag')+btn('回营','travel',0,false,true)+btn('继续探索','close')+'</div>';break;
    case 'dead':
      title='炬光未熄';content='<p>回到营地，损失 10% 金币。装备、材料和已击败的守卫都会保留。</p>'+btn('在营火重生','revive','',false,true);break;
    case 'guide':
      title='星炬之野 · 行者手册';content=`
       <p><b>先去营火右侧开宝箱。</b> 靠近后按 E。按 M 选择赤枫林地，击败四名守卫，再去北方挑战首领。首领在远处减伤，重招结束后会出现短暂破绽。三座星炬全部点亮后可进入下一周目。</p>
       <p><b>移动与战斗</b>　WASD 或方向键移动，按住 J 自动朝最近敌人攻击，也可以按住鼠标左键向指针方向出手。空格闪避，Q 用技能，R 用药。滚轮调整视距。</p>
       <p><b>完美闪避</b>　出手瞬间按空格，在冲刺中避开一次伤害，就能返还气力并立即重置职业技能。想挑战更强的敌人，可在营地按 M 开启燃炬试炼。首领战会有额外的火雨落点，红圈锁定后要继续走位。</p>
       <p><b>快捷栏</b>　1 剑 · 2 弓 · 3 斧 · 4 镐。E 会直接采集附近树木、铁矿和月草。去南边矿坑凿岩找星砂，靠近标记按 E 操作。触屏用左摇杆，点选快捷武器并按住攻击。</p>
       <p><b>成长</b>　I 背包装备，C 转职，B 制作，V 营地建造。相同系列的武器和护甲能激活套装。首领遗物需在背包查看和切换。</p>
       <p><b>返程</b>　F 随时回营。第一名首领被击败后会有一次营地防守，之后每天可能发生不同事件。Esc 暂停并管理存档。</p>
       <div class="flux">${btn('查看制作轨迹','page','trace')}${btn('回到游戏','close','',false,true)}</div>`;break;
    case 'trace':
      title='制作轨迹';content='<p>按阶段保存的文件变更与测试说明，可展开查看源码补丁。属于文件级记录，未采集上游通信及内部推理。</p><div id="history"></div><div class="flux">'+btn('导出 JSONL','json')+btn('导出 CSV','csv')+btn('返回','page','pause')+'</div>';break;
    case 'pause':
      title='星炬之野';content='<p>第 '+s.cycle+' 周目　已点亮 '+s.cleared.length+' / 3 座星炬　击败 '+s.kills+' 名敌人</p><p>进入面板时游戏暂停。'+(saving?'进度自动保存在本浏览器。':'自动保存不可用，请导出存档。')+'重新载入会重置存活敌人的位置和血量。</p><div class="flux">'+btn('继续冒险','close','',false,true)+btn('行者手册','page','guide')+btn('制作轨迹','page','trace')+btn(sound?'音效 · 开':'音效 · 关','sound')+'</div><h3>存档</h3><div class="flux">'+btn('导出存档','export')+'<label class="file">导入存档<input type="file" id="load" accept=".json" hidden></label>'+btn('重新开始','page','reset')+'</div>';break;
    case 'reset':title='重新开始？';content='<p>此操作将替换当前进度。可以先导出存档留作备份。</p><div class="flux">'+btn('取消','page','pause')+btn('导出存档','export')+btn('确认重开','reset')+'</div>';break;
    default:return;
   }
   const last=box.dataset.page===name?dlg.scrollTop:0;box.dataset.page=name;
   box.innerHTML='<h2>'+title+'</h2>'+content+(tools?controls():'');$('close').hidden=g.dead;
   if(name==='trace'){
     (window.TRACE||[]).forEach((r,i)=>{
       const card=document.createElement('details'),title=document.createElement('summary'),note=document.createElement('p'),pre=document.createElement('pre');
       title.textContent=r.step+'　'+r.title+'　·　'+r.at.slice(5,16).replace('T',' ');
       note.textContent=r.note;
       pre.textContent=r.changes.map(f=>f.file+'   '+(f.added==null?f.size+' B':'+'+f.added+' / −'+f.removed)).join('\n')+'\n\n'+window.PATCHES[i];
       card.append(title,note,pre);$('history').appendChild(card);
     });
   }
   if(name==='map')drawMap($('atlas'),true);
   if(name==='pause')$('load').onchange=async e=>{
     const file=e.target.files[0];if(!file)return;
     try{
       if(file.size>1500000)throw Error();
       const obj=JSON.parse(await file.text());if(!valid(obj))throw Error();
       if(confirm('用选中的存档替换当前进度？'))replace(obj);
     }catch{alert('无法读取这份存档，请使用本游戏导出的 JSON。')}
   };
   if(!dlg.open)dlg.showModal();dlg.scrollTop=last;
 }
 function replace(s){
   const newGame=new W.Journey(s);Object.assign(g,newGame);g.events.length=0;view.effect({kind:'world'});close();
 }
 function travel(i){
   if(i>0&&(g.s.zone||g.s.raid)||i===2&&!g.s.cleared.includes(1)||i===3&&!g.s.cleared.includes(2))return;
   g.enter(i);close();say('抵达 · '+zones[i]);
 }
 function csv(){
   const cells=row=>row.map(t=>'"'+String(t??'').replaceAll('"','""')+'"').join(',');
   const arr=[cells(['阶段','时间','标题','相对路径','字节','新增行','删除行','SHA-256'])];
   for(const r of window.TRACE)for(const f of r.changes)arr.push(cells([r.step,r.at,r.title,f.file,f.size,f.added,f.removed,f.sha256]));
   download('changes.csv','\uFEFF'+arr.join('\r\n'));
 }
 box.onclick=e=>{
   const el=e.target.closest('[data-cmd]');if(!el)return;
   const cmd=el.dataset.cmd,k=el.dataset.n,n=Number(k);
   if(cmd==='page')return open(k);
   if(cmd==='close')return close();
   if(cmd==='travel')return travel(n);
   if(cmd==='trial'&&!g.s.zone&&!g.s.raid){g.s.trial=!g.s.trial;save();return open('map')}
   if(cmd==='reset')return replace(W.fresh());
   if(cmd==='revive'){g.revive();close();return}
   if(cmd==='cycle'){g.nextCycle();close();return}
   if(cmd==='rest'){g.rest();close();return}
   if(cmd==='export')return download('Wildlight-save.json',JSON.stringify(g.s));
   if(cmd==='json')return download('events.jsonl',window.RAW_LOG);
   if(cmd==='csv')return csv();
   if(cmd==='sound'){sound=!sound;try{localStorage.setItem('wildlight.sound',sound?'on':'off')}catch{}}
   else if(cmd==='equip')g.equip(n);
   else if(cmd==='job')g.job(n);
   else g.craft(cmd,cmd==='buy'?k:n);
   save();open(g.menu);
 };
 $('close').onclick=close;dlg.oncancel=e=>{e.preventDefault();close()};
 document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>open(b.dataset.page));
 $('back').onclick=()=>travel(0);$('interact').onclick=()=>g.interact();

 const pageKeys={KeyI:'bag',KeyM:'map',KeyC:'jobs',KeyV:'build',KeyB:'craft',KeyH:'guide',Escape:'pause'};
 function motion(){
   const on=(a,b)=>Number(pressed.has(a)||pressed.has(b));
   return {x:stick?.x??(on('KeyD','ArrowRight')-on('KeyA','ArrowLeft')),z:stick?.z??(on('KeyS','ArrowDown')-on('KeyW','ArrowUp'))};
 }
 function slot(i){
   if(i<4)g.slot=i;
   else if(i===4)g.heal();
   else if(i===5)g.skill();
   else if(i===6){const {x,z}=motion();g.dash(x,z)}
 }
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.code==='Escape'){
     e.preventDefault();
     if(!e.repeat){if(dlg.open)close();else if(!g.menu)open('pause')}
     return;
   }
   if(dlg.open){
     if(!e.repeat&&pageKeys[e.code]===g.menu&&e.code!=='Escape')close();
     return;
   }
   if(g.menu)return;
   if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
   if(e.repeat)return;
   pressed.add(e.code);
   if(pageKeys[e.code])open(pageKeys[e.code]);
   else if(e.code==='KeyE')g.interact();
   else if(e.code==='KeyF'&&g.s.zone)travel(0);
   else if(e.code==='KeyQ')slot(5);
   else if(e.code==='KeyR')slot(4);
   else if(e.code==='KeyJ')g.attack();
   else if(e.code==='Space')slot(6);
   else if(/^Digit[1-4]$/.test(e.code))slot(+e.code.slice(-1)-1);
 });
 window.addEventListener('keyup',e=>pressed.delete(e.code));
 window.addEventListener('blur',()=>{clear();save();if(!dlg.open&&!g.menu&&g.s.zone>0)open('pause')});
 window.addEventListener('pagehide',save);
 canvas.onwheel=e=>{e.preventDefault();view.zoom(e.deltaY<0?.07:-.07)};
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointerdown=e=>{
   if(e.button===2){slot(6);return}
   if(e.button!==0)return;
   canvas.setPointerCapture(e.pointerId);mouse=e.pointerId;aim=view.aimAt(e.clientX,e.clientY);g.attack(aim);
 };
 canvas.onpointermove=e=>{if(mouse===e.pointerId)aim=view.aimAt(e.clientX,e.clientY)};
 canvas.onlostpointercapture=()=>{mouse=null;aim=null};
 hot.forEach((b,i)=>{
   b.onpointerdown=e=>{
     b.setPointerCapture(e.pointerId);slot(i);
     if(i<4&&e.pointerType==='touch'){held=true;g.attack()}
   };
   b.onlostpointercapture=()=>held=false;
   b.onclick=e=>{if(e.detail===0)slot(i)};
 });
 const joy=$('stick');
 joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);stick={id:e.pointerId};joy.onpointermove(e)};
 joy.onpointermove=e=>{
   if(stick?.id!==e.pointerId)return;
   const rect=joy.getBoundingClientRect(),dx=(e.clientX-rect.left-rect.width/2)/(rect.width*.36),dz=(e.clientY-rect.top-rect.width/2)/(rect.width*.36);
   const m=Math.max(1,Math.hypot(dx,dz));stick.x=dx/m;stick.z=dz/m;
   joy.firstChild.style.transform='translate('+stick.x*85+'%,'+stick.z*85+'%)';
 };
 joy.onlostpointercapture=()=>{stick=null;joy.firstChild.style.transform=''};
 function destination(){
   const s=g.s;
   if(!s.zone&&!s.raid)return g.world.objects.find(o=>o.type==='chest'&&!o.opened)||{x:0,z:-6};
   if(s.zone===4)return g.world.objects.find(o=>o.type==='chest'&&!o.opened)||{x:0,z:15};
   if(s.cleared.includes(s.zone))return {x:0,z:18};
   return (g.seals()>=4&&g.enemies.find(e=>e.boss))||g.nearest(100)||{x:0,z:0};
 }
 function drawMap(cv,all=false){
   const c=cv.getContext('2d'),w=cv.width,h=cv.height,mid=w/2,scale=(h-20)/(all?2*g.world.half:32);
   const x0=mid-(all?0:g.p.x*scale),z0=h/2-(all?0:g.p.z*scale);
   c.clearRect(0,0,w,h);c.fillStyle='#12252b';c.fillRect(0,0,w,h);
   c.save();c.translate(x0,z0);c.scale(scale,scale);
   const r=g.world.half;c.fillStyle=['#284c40','#365037','#37546b','#5b3542','#252638'][g.s.zone];c.fillRect(-r,-r,r*2,r*2);
   c.fillStyle='#e1bd8250';
   if(g.s.zone!==4){c.fillRect(-1.3,-r,2.6,r*2);if(!g.s.zone)c.fillRect(-9,-1.4,18,2.8)}
   function mark(o,rad,color){
     c.beginPath();c.arc(o.x,o.z,rad,0,TAU);c.fillStyle=color;c.fill();
   }
   for(const o of g.world.objects){
     if(o.gone)continue;
     if(o.block){c.fillStyle=o.type==='stone'?'#46485f':o.type==='gem'?'#c075d1':'#528aa3';c.fillRect(o.x-.95,o.z-.95,1.9,1.9);continue}
     const col={ore:'#64e1f6',oak:'#ce8941',pine:'#528865',herb:'#d1a2ee',chest:'#ffe694',plot:'#76958a'}[o.type];
     mark(o,col?(o.reward==='wood'?.64:.38):o.label?.65:.25,col||'#d8bb82');
   }
   for(const e of g.enemies)mark(e,e.boss?1.32:.59,'#ff5f53');
   const obj=destination();
   c.save();c.translate(obj.x,obj.z);c.rotate(Math.PI*.25);c.fillStyle='#ffd268';c.fillRect(-.78,-.78,1.56,1.56);c.restore();
   c.translate(g.p.x,g.p.z);c.rotate(-g.p.face);
   c.fillStyle='#76ffef';c.strokeStyle='#02292c';c.lineWidth=.2;c.beginPath();c.moveTo(0,1.49);c.lineTo(-1.06,-.93);c.lineTo(0,-.57);c.lineTo(1.06,-.93);c.closePath();c.fill();c.stroke();c.restore();
 }
 const TAU=Math.PI*2;
 const label=(el,text)=>{if(el.textContent!==String(text))el.textContent=text};
 const width=(id,f)=>$(id).style.width=W.clamp(f,0,1)*100+'%';
 let mapNext=0;
 function hud(dt){
   const s=g.s,p=s.p,st=g.stats,z=s.zone,seal=g.seals();
   label($('job'),jobs[s.job][0]);label($('lvl'),s.level);label($('coins'),s.gold);
   label($('life'),Math.ceil(p.hp)+' / '+st.hp);width('hp',p.hp/st.hp);width('st',p.st/100);width('xp',s.xp/g.need());
   label($('placeName'),zones[z]+(s.trial&&z>0&&z<4?' · 试炼':''));label($('day'),'第 '+s.day+' 日　·　'+(s.clock<10?'黎明':s.clock<76?'白昼':s.clock<100?'黄昏':'夜晚')+'　·　'+s.cycle+' 周目');
   const chest=g.world.objects.find(o=>o.type==='chest'&&!o.opened);
   let title='点亮星炬　'+s.cleared.length+' / 3',msg='向北前往远征门，按 E 出发';
   if(!z&&chest){title='启程的馈赠';msg='靠近右侧宝箱，按 E 开启'}
   if(!z&&s.raid){title='守住营火';msg='击退入侵者　剩余 '+g.enemies.length+' 名'}
   if(z===4){title='地下寻宝';msg=chest?'向北凿开岩层，寻找遗藏':'遗藏已开启　按 F 返程'}
   else if(z&&s.cleared.includes(z))msg='本区已点亮　按 F 回营';
   else if(z)msg=seal<4?'击败守卫　'+seal+' / 4　解开封印':'向北挑战'+bosses[z-1];
   else if(s.cleared.length===3)msg='三炬重燃　按 M 进入下一周目';
   if(s.trial&&z>0&&z<4)title='燃炬试炼　'+s.cleared.length+' / 3';
   label($('task'),title);label($('taskText'),msg);$('back').hidden=!z;
   const boss=g.enemies.find(e=>e.boss&&g.active(e)&&dist(e,p)<12);
   $('major').hidden=!boss;document.body.classList.toggle('duel',!!boss);
   if(boss){label($('major').firstChild,bosses[z-1]+(boss.open>0?' · 破绽':dist(boss,p)>5.75?' · 远距减伤':'')+'　'+Math.ceil(boss.hp)+' / '+boss.max);width('bossHP',boss.hp/boss.max)}
   const o=g.near();$('interact').hidden=!o;
   if(boss&&o?.type==='seal')$('interact').hidden=true;
   if(o&&$('interact').dataset.item!==o.label){$('interact').dataset.item=o.label;$('interact').innerHTML='<kbd>E</kbd> '+o.label}
   hot.forEach((b,i)=>{
     b.classList.toggle('selected',i===g.slot);if(i===4)label(b.querySelector('b'),s.potion);
     if(i===5)b.dataset.tip=jobs[s.job][1];
     const cd=i===5?g.skillCD:i===6?g.dashCD:0;
     label(b.querySelector('i'),cd>.04?cd.toFixed(1):'');
   });
   if(clock>=mapNext){drawMap($('mapCanvas'));mapNext=clock+.085}
   const shown=new Set();
   function tag(object,x,y,z,text,life=null){
     const [a,b]=view.project(x,y,z);
     if(a<0||a>innerWidth||b<0||b>innerHeight)return;
     shown.add(object);let el=tags.get(object);
     if(!el){
       el=document.createElement('div');el.className='tag';$('labels').appendChild(el);tags.set(object,el);
       el.innerHTML='<span></span><i><b></b></i>';
     }
     label(el.firstChild,text);el.lastChild.hidden=life===null;
     if(life!==null)el.lastChild.firstChild.style.width=W.clamp(life,0,1)*100+'%';
     el.style.left=a+'px';el.style.top=b+'px';
   }
   for(const e of g.enemies){
     if(e.boss&&!g.active(e))tag(e,e.x,4.8,e.z,'封印中 · '+seal+' / 4');
     else if(!e.boss)tag(e,e.x,2.15,e.z,({brute:'赤岩卫',spitter:'咒术灵',slime:'暮影兽'})[e.type],e.hp/e.max);
   }
   for(const o of g.world.objects){
     if(o.type==='guide'||o.type==='resident')tag(o,o.x,2.64,o.z,o.label.split(' · ').at(-1));
     if(o.type==='chest'&&!o.opened)tag(o,o.x,1.82,o.z,'◆');
     if(o.type==='mine'&&dist(p,o)<6)tag(o,o.x,1.84,o.z,'星砂矿坑');
   }
   for(const [key,el] of tags)if(!shown.has(key)){el.remove();tags.delete(key)}
   for(const n of numbers){
     n.time+=dt;const [x,y]=view.project(n.x,1.82+n.time*2.7,n.z);
     n.el.style.left=x+'px';n.el.style.top=y+'px';n.el.style.opacity=1-n.time;
     if(n.time>.83)n.el.remove();
   }
   while(numbers.length&&numbers[0].time>.83)numbers.shift();
 }
 function events(){
   for(const ev of g.events){
     if(ev.kind==='say'){say(ev.text);continue}
     if(ev.kind==='intent'){
       const msg={charge:'鹿王冲锋 · 横向闪避',fan:'双重吐息 · 绕到侧后方',frost:'冰爆 · 靠近核心或退到圈外',burst:'环形弹幕 · 寻找空隙',fall:'落击 · 离开红圈'};
       say(msg[ev.e.pattern]);continue;
     }
     if(ev.kind==='save'){save();continue}
     if(ev.kind==='number'){
       const el=document.createElement('div');el.className='float';el.textContent=ev.text;el.style.color=ev.color;
       $('labels').appendChild(el);numbers.push({...ev,el,time:0});continue;
     }
     if(ev.kind==='hurt'){$('tint').classList.add('hit');setTimeout(()=>$('tint').classList.remove('hit'),190)}
     view.effect(ev);fx(ev.kind);
   }
   g.events.length=0;
 }
 function frame(now){
   let dt=W.clamp((now-previous)/1000,0,.08);previous=now;
   if(!dlg.open){
     clock+=dt;
     const input={...motion(),attack:pressed.has('KeyJ')||held||mouse!==null,aim};
     let left=dt;
     while(left>0){const sub=Math.min(left,1/60);g.update(sub,input);left-=sub}
     events();view.draw(clock,dt);hud(dt);
     if(clock>=saveAt){saveAt=clock+4;save()}
     if(g.menu)open(g.menu);
   }else if(g.events.length)events();
   requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
})();
