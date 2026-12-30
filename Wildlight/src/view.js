'use strict';
function View(canvas,g){
 const T=THREE,{group,TAU,pi}=Art,{sin,cos}=Math;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-14,14,9,-9,.1,105);
 const hemi=new T.HemisphereLight('#fff3db','#838ec0',1.48),key=new T.DirectionalLight('#ffe3af',1.87);
 key.position.set(-15,22,10);scene.add(hemi,key,key.target);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 key.castShadow=true;key.shadow.mapSize.set(1536,1536);
 Object.assign(key.shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:1,far:65});
 key.shadow.normalBias=.036;key.shadow.bias=-.00036;key.shadow.camera.updateProjectionMatrix();
 const point=new T.PointLight(0xff972a,11,6),light=new T.PointLight(0x61ffff,4.5,5);
 scene.add(point,light);
 const hero=Actors.hero();scene.add(hero.root);
 // A small camera-space bias keeps the hero visible under antlers, wings and tree crowns.
 const heroMat=Art.bodyMat.clone();
 heroMat.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z -= 0.125 * gl_Position.w;');
 };
 hero.root.traverse(m=>{if(m.isMesh){m.castShadow=true;m.material=heroMat}});
 const tmp=new T.Vector3();
 const tilt=.84,ratio=sin(tilt);
 let fh,fw,zoom=1;
 function resize(){
   const a=innerWidth/innerHeight;
   fh=(a<1.12?Math.min(28,17/a):19.7)/zoom;fw=a*fh;
   Object.assign(cam,{left:-fw/2,right:fw/2,top:fh/2,bottom:-fh/2});
   cam.updateProjectionMatrix();
   renderer.setPixelRatio(Math.min(1.6,devicePixelRatio,2150/innerWidth));
   renderer.setSize(innerWidth,innerHeight,false);
 }
 addEventListener('resize',resize);resize();
 const floorGeo=new T.PlaneGeometry(1,1);floorGeo.rotateX(-pi/2);
 function gradient(stops){
   const cv=document.createElement('canvas');cv.width=cv.height=128;
   const c=cv.getContext('2d'),fill=c.createRadialGradient(64,64,0,64,64,64);
   for(const [x,alpha] of stops)fill.addColorStop(x,'rgba(255,255,255,'+alpha+')');
   c.fillStyle=fill;c.fillRect(0,0,128,128);return new T.CanvasTexture(cv);
 }
 const haze=gradient([[0,1],[.2,.76],[.55,.26],[1,0]]),puff=gradient([[0,1],[.1,.86],[.41,.19],[1,0]]);
 const mats=new Map();
 function soft(c=0x201b33,alpha=.57,lit=false,sprite=false){
   const k=c+'-'+alpha+'-'+lit+'-'+sprite;
   if(!mats.has(k)){
     const type=sprite?T.SpriteMaterial:T.MeshBasicMaterial;
     mats.set(k,new type({map:sprite?puff:haze,color:c,opacity:alpha,transparent:true,depthWrite:false,blending:lit?T.AdditiveBlending:T.NormalBlending}));
   }
   return mats.get(k);
 }
 function patch(parent,x,z,w,h,material=soft(),y=.026){
   const m=new T.Mesh(floorGeo,material);m.position.set(x,y,z);m.scale.set(w,1,h);parent.add(m);return m;
 }
 function glow(parent,x,y,z,c,size,intensity=.67){
   const m=new T.Sprite(soft(c,intensity,true,true));m.scale.setScalar(size);m.position.set(x,y,z);parent.add(m);return m;
 }
 const playerShadow=patch(scene,0,0,2.26,1.47,soft(0x131321,.78));
 const ringGeo=new T.RingGeometry(.91,1,44);ringGeo.rotateX(-pi/2);
 const discGeo=new T.CircleGeometry(1,44);discGeo.rotateX(-pi/2);
 function circle(parent,x,z,r,color,alpha,disc=false){
   const m=new T.Mesh(disc?discGeo:ringGeo,softRing(color,alpha));
   m.position.set(x,.091,z);m.scale.setScalar(r);parent.add(m);return m;
 }
 function softRing(c,a){
   const key='r'+c+','+a;
   if(!mats.has(key))mats.set(key,new T.MeshBasicMaterial({color:c,opacity:a,transparent:true,depthWrite:false,side:T.DoubleSide}));
   return mats.get(key);
 }
 const aim=circle(scene,0,0,.89,0xffdc80,.78);
 const focus=circle(scene,0,0,.87,0xffdb92,.65);
 const bubble=new T.Mesh(new T.IcosahedronGeometry(1.45,1),softRing(0x4aeeff,.2));scene.add(bubble);
 let blades,ground,level,items,actors,decor,bolts,npcs,flames,dust,fall,speedLines=[],marks=[];
 const spark=new T.OctahedronGeometry(1);
 const flakes=Array.from({length:135},()=>{
   const m=new T.Mesh(spark,Art.unlit(0xffbc37));scene.add(m);return m;
 });
 let shake=0,leadX=0,leadZ=0;
 function addObj(o){
   if(o.gone)return;
   const node=group(level,o.x,0,o.z);
   const {type,k}=o;
   const person=['resident','guide'].includes(type);
   const tree=type==='oak'||type==='pine';
   const mesh=person?Actors.hero(o.build??0):null;
   const m=person?mesh.root:Art.prop(o,g.s.zone);
   if(type==='forge')m.scale.setScalar(.73);
   else m.scale.setScalar(person?.79:k);
   m.rotation.y=o.rot;node.add(m);
   m.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true}});
   if(person)npcs.push(mesh);
   if(type==='guide')m.rotation.y=1.04;
   const w=tree?4*k:type==='herb'?1.65:person?1.73:Math.max(1.37,o.r*3.2);
   if(type!=='gate'&&type!=='plot'){
     patch(node,.17,0,w,w*.85);
     if(tree)patch(node,.86,-.34,w*1.26,w*.82,soft(0x142a28,.56));
   }
   if(type==='lamp'||type==='shop'){
     const x=type==='shop'?1.94:0,z=type==='shop'?.67:0;
     glow(node,x,1.88,z,0xffae40,2.22,.97);
     patch(node,x,z,4,4,soft(0xff9728,.56,true));
   }
   if(type==='house'||type==='forge'){
     for(const i of [-1,1])glow(node,i*1.24-.57,1.58,2+i*.33,0xffaa37,2.4,.74);
     patch(node,-.53,2.21,6,3.2,soft(0xffb130,.46,true));
   }
   if(type==='fire'){
     patch(node,0,0,6.2,6.2,soft(0xff9127,.73,true));glow(node,0,1.23,0,0xff7217,4,.66);
     for(let j=0;j<10;j++){
       const m=new T.Mesh(spark,Art.unlit([0xff7410,0xffd733,0xfff693][j%3]));node.add(m);
       m.position.set(.4*cos(j*2),.68,.44*sin(j*2));flames.push(m);
     }
   }
   if(['gem','ore','herb','gate','return','chest','seal'].includes(type)&&!o.opened){
     const col=type==='herb'||type==='gem'?0xc756ff:type==='chest'?0xffc13b:0x3defff;
     const h=type==='gate'?4.64:type==='herb'?.63:type==='return'||type==='seal'?.52:1.28;
     glow(node,0,h,type==='gate'?1:0,col,type==='gate'?2.1:1.79,.72);
     patch(node,0,0,type==='gate'?5:3.8,2.7,soft(col,.32,true));
   }
   items.set(o,{node,m,tree,original:m.material,obscures:tree||['house','shop','forge','tower','post','gate','ruin','altar'].includes(type)});
 }
 function addEnemy(e){
   const a=Actors.beast(e,g.s.zone);level.add(a.root);a.root.traverse(m=>{if(m.isMesh)m.castShadow=true});
   const w=e.boss?6.1:2.53;
   a.shadow=patch(level,e.x,e.z,w,w*.8,soft(0x211224,.81));
   actors.set(e,a);
 }
 function build(){
   if(level){
     level.removeFromParent();
     if(blades)blades.geometry.dispose();
     blades=null;
     ground.material.map.dispose();ground.material.dispose();ground.geometry.dispose();
     dust.geometry.dispose();dust.material.dispose();
   }
   level=group(scene);items=new Map();actors=new Map();bolts=new Map();flames=[];npcs=[];marks=[];decor=[];
   const {s,world}=g,zone=s.zone,h=world.half;
   ground=terrain(s,h,world.objects);level.add(ground);ground.receiveShadow=true;
   const rand=Wild.random(s.seed+zone*421);
   for(const o of world.objects)addObj(o);
   for(const e of g.enemies)addEnemy(e);
   // Frameline beyond the collision boundary, with a full screen of scenery on each side.
   for(let i=0;i<4;i++)for(let j=-h-11;j<h+11;j+=2.85)for(let row=0;row<4;row++){
     const v=h+1.84+row*3.1+rand()*.67,x=i%2===0?j+rand():v*(i===1?1:-1),z=i%2===0?v*(i===0?-1:1):j+rand();
     const m=Art.prop({type:zone===4?'stone':rand()<.68?'pine':'oak',k:.75+.5*rand(),block:zone===4},zone);
     m.position.set(x,-.4,z);m.rotation.y=rand()*TAU;m.scale.setScalar(1+rand()*.54);
     level.add(m);decor.push(m);
   }
   if(zone!==4){
     const b=Art.brush(187),grass=zone===3?['#a45533','#903844','#d59952']:zone===2?['#a7d0ca','#bfdbe4','#486676']:['#70a74c','#9db340','#44875c','#306547'];
     for(let j=0;j<Math.floor(h*h*2.64);j++){
       const x=(rand()-.5)*h*2,z=(rand()-.5)*h*2;
       if(Math.abs(x)<2.34||(!zone&&(Math.hypot(x,z)<4.94||Math.abs(z)<2.11)))continue;
       if(j%10===0)b.ball('#6b706a',x,.048,z,.22*rand(),.12,.195);
       for(let n=-1;n<=1;n++){
         const h=.15+rand()*.29;
         b.rod(b.pick(grass),[x,.02,z],[x+n*.21,h,z+rand()*.12],.052,3,0);
       }
       if(j%19===0)b.ball(j%2?'#ff9f39':'#fff1a3',x,.35,z,.099);
     }
     blades=b.mesh();level.add(blades);
   }
   point.visible=!zone;point.position.set(-2.8,1.65,2.2);
   light.color.set(zone===4?0x7edcff:0x74e9f7);light.intensity=zone===4?11:2.7;
   const geo=new T.BufferGeometry();fall=new Float32Array(3*196);geo.setAttribute('position',new T.BufferAttribute(fall,3));
   dust=new T.Points(geo,new T.PointsMaterial({map:puff,color:zone===2?0xe9fbff:zone===4?0x39dfed:0xffc550,transparent:true,size:zone===2?.21:.16,opacity:.92,depthWrite:false,blending:T.AdditiveBlending}));
   dust.frustumCulled=false;level.add(dust);
 }
 const frostGeo=new T.RingGeometry(2.55,7.05,56);frostGeo.rotateX(-pi/2);
 const fanGeo=new T.RingGeometry(.3,10,36,1,-pi/2-.84,1.68);fanGeo.rotateX(-pi/2);
 const arcGeo=new T.RingGeometry(.854,1,32,1,0,pi*1.13);arcGeo.rotateX(-pi/2);
 function effect(ev){
   const {kind,x,z,o,e}=ev;
   if(kind==='world')build();
   if(kind==='enemy'&&actors&&!actors.has(e))addEnemy(e);
   if(kind==='harvest'){items.get(o)?.node.removeFromParent();items.delete(o);if(!o.gone)addObj(o)}
   if(kind==='restore')addObj(o);
   if(kind==='hurt')shake=.27;
   if(kind==='warn'){
     const danger=e.pattern==='fall'||e.pattern==='smash',r=danger?e.range:1.23;
     const w=group(level,e.mark.x,0,e.mark.z);
     const special=['charge','frost','fan'].includes(e.pattern);
     if(special){
       const charge=e.pattern==='charge',frost=e.pattern==='frost';
       w.rotation.y=e.face;
       const geo=charge?floorGeo:frost?frostGeo:fanGeo;
       const area=new T.Mesh(geo,softRing(frost?0x54c8ff:0xff4220,.43));
       area.position.y=.12;
       if(charge){
         area.scale.set(2.96,1,8.42);area.position.z=4.12;
         for(const s of [-1,1])patch(w,1.47*s,4.12,.085,8.42,softRing(0xff893f,.95),.13);
       }
       if(frost){circle(w,0,0,2.55,0x86ffee,1);circle(w,0,0,7.05,0x9cddff,.91)}
       w.add(area);
     }else{
       circle(w,0,0,r,0xff4428,.24,true);circle(w,0,0,r,0xff5134,.95);
     }
     const fill=circle(w,0,0,r,0xffbf54,.82);
     marks.push({m:w,e,r:special?1.75:r,fill});
   }
   if(kind==='burst'||kind==='hurt'){
     for(let i=0;i<17;i++){
       const f=flakes.find(m=>!m.visible);if(!f)break;
       f.visible=true;f.material=Art.unlit(ev.color||0xff4a37);
       f.position.set(x??g.p.x,1,z??g.p.z);f.userData={vx:(Math.random()-.5)*7,vz:(Math.random()-.5)*7,vy:Math.random()*6,life:.28+Math.random()*.36};
     }
   }
   if(kind==='slash'||kind==='skill'||kind==='shock'){
     const r=ev.r||(ev.full?3.17:2.86),m=new T.Mesh(ev.full||ev.r?ringGeo:arcGeo,softRing(ev.c|| (ev.j===3?0xff8b35:ev.j===4?0x51ff6e:ev.r?0x77fdff:0xfff3b1),.85));
     level.add(m);m.position.set(x,.87,z);m.rotation.y=(ev.face||0)+pi*1.07;
     marks.push({m,r,t:0,span:ev.r?.495:.215});
   }
 }
 function draw(time,dt){
   const {p,s}=g;
   const night=(1-cos((s.clock-35)/160*TAU))/2;
   const cave=s.zone===4;
   hemi.intensity=cave?.94:1.45-.55*night;key.intensity=cave?.72:2.27-1.35*night;
   key.color.set(s.zone===2?0xd9f5ff:s.zone===3?0xffb17c:0xffe7c1);
   point.intensity=16+sin(time*15)*2;
   light.position.set(p.x,2.5,p.z+.57);
   light.intensity=cave?14:2.43+night*4;
   shake=Math.max(0,shake-dt);
   const boss=g.enemies.find(e=>e.boss&&g.active(e)&&Wild.dist(p,e)<12.5);
   const weight=1-Math.exp(-6*dt);
   leadX+=((boss?Wild.clamp((boss.x-p.x)*.35,-fw*.12,fw*.12):0)-leadX)*weight;
   leadZ+=((boss?Wild.clamp((boss.z-p.z)*.39,-fh*.157,fh*.105):0)-leadZ)*weight;
   const fx=p.x+leadX+shake*sin(time*89)*.55,fz=p.z+leadZ+shake*sin(time*76)*.54;
   key.position.set(fx-15,22,fz+10);key.target.position.set(fx,0,fz);
   cam.position.set(fx,31*ratio,fz-.97+31*cos(tilt));cam.rotation.x=-tilt;cam.updateMatrixWorld();
   playerShadow.position.set(p.x,.063,p.z);aim.position.set(p.x,.095,p.z);
   hero.root.position.set(p.x,0,p.z);hero.root.rotation.y=p.face;
   heroMat.emissive.set(g.dashTime>0?0x188e95:g.hurtCD>.28&&g.hurtCD<.55?0x962c16:0x000000);
   hero.pose(time,g.walk,g.swing/.27,g.slot,g.dashTime>0);
   bubble.visible=g.shield>0;bubble.position.set(p.x,1.04,p.z);
   const near=g.near();focus.visible=!!near;
   if(near){focus.position.set(near.x,.122,near.z);focus.scale.setScalar(Math.max(.89,near.r+.35))}
   for(const [o,{node,m,obscures,tree,original}] of items){
     const dx=Math.abs(o.x-p.x),dz=o.z-p.z;
     node.visible=dx<fw*.5+5&&Math.abs(dz)<fh*.69+6;
     if(!node.visible||!obscures)continue;
     const occludes=(dz>0&&dz<5.7&&dx<(tree?2.33:2.67))||
       (tree&&g.enemies.some(e=>e.alert&&o.z>e.z&&o.z-e.z<5.47&&Math.abs(e.x-o.x)<2.07));
     m.material=occludes?softRing(0x395650,.19):original;
   }
   for(const m of decor){
     const x=Math.abs(m.position.x-p.x),z=m.position.z-p.z;
     m.visible=x<fw*.5+3.9&&Math.abs(z)<fh*.67+5&&!(x<3.7&&z>0&&z<6.6);
   }
   npcs.forEach(n=>n.pose(time,0));
   for(const [e,a] of actors){
     if(e.hp<=0){a.root.removeFromParent();a.shadow.removeFromParent();actors.delete(e);continue}
     a.pose(time);a.root.position.set(e.x,0,e.z);a.shadow.position.set(e.x,.081,e.z);a.root.rotation.y=e.face;
   }
   for(const b of g.bolts){
     if(!bolts.has(b)){
       const m=new T.Mesh(spark,Art.unlit(b.friendly?0xffffa4:0xff392b));m.scale.set(.17,.17,.47);
       glow(m,0,0,0,b.friendly?0x99ffdc:0xff3100,6.5);level.add(m);bolts.set(b,m);
     }
     const m=bolts.get(b);m.position.set(b.x,1,b.z);m.rotation.y=b.angle;
   }
   for(const [b,m] of bolts)if(b.life<=0){m.removeFromParent();bolts.delete(b)}
   marks=marks.filter(a=>{
     if(a.e){
       if(a.e.wind<=0||a.e.hp<=0){a.m.removeFromParent();return false}
       a.fill.scale.setScalar(a.r*(1-a.e.wind/a.e.wait));return true;
     }
     a.t+=dt;
     const k=a.t/a.span;
     if(k>=1){a.m.removeFromParent();return false}
     a.m.scale.setScalar(a.r*(.41+.59*k));a.m.rotation.y+=dt*4;
     return true;
   });
   for(const f of flakes){
     if(!f.visible)continue;
     const d=f.userData;
     d.life-=dt;d.vy-=16*dt;f.position.x+=d.vx*dt;f.position.z+=d.vz*dt;f.position.y+=d.vy*dt;
     f.scale.setScalar(d.life*.238);if(d.life<0)f.visible=false;
   }
   flames.forEach((m,j)=>{
     const k=.5+sin(time*9+j*2.34)*.184;
     m.position.y=.41+k*.6;m.scale.set(.3,k*(j%3===0?2.04:1.35),.34);
     m.rotation.z=sin(j+time*7)*.26;
   });
   for(let i=0;i<196;i++){
     const x=((i*3.443+time*.34-p.x+5400)%36)-18+p.x,z=((i*5.312-p.z+4500)%30)-15+p.z;
     const y=7-((time*(.28+i%10*.06)+i*2.48)%7);
     fall[i*3]=x+sin(i+time*.8);fall[i*3+1]=y;fall[i*3+2]=z+cos(i+time*.62)*.5;
   }
   dust.geometry.attributes.position.needsUpdate=true;
   renderer.render(scene,cam);
 }
 function project(x,y,z){
   tmp.set(x,y,z).project(cam);return [(1+tmp.x)/2*innerWidth,(1-tmp.y)/2*innerHeight];
 }
 function aimAt(x,y){return {x:g.p.x+leadX+(x/innerWidth-.5)*fw,z:g.p.z+leadZ-.97+(y/innerHeight-.5)*fh/ratio}}
 flakes.forEach(m=>m.visible=false);build();
 return {draw,effect,project,aimAt,zoom:v=>{zoom=Wild.clamp(zoom+v,.74,1.44);resize()}};
}
