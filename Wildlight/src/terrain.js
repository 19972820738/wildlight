// Paint the ground in world coordinates, so every cobble, moss patch and lane stays anchored.
function terrain(s,half,world){
 const rand=Wild.random(s.seed+321+s.zone),pick=arr=>arr[Math.floor(rand()*arr.length)];
 const size=2*half+39,canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
 const ctx=canvas.getContext('2d'),k=canvas.width/size;
 ctx.setTransform(k,0,0,k,canvas.width/2,canvas.height/2);
 const z=s.zone,base=['#477669','#406957','#899cab','#514459','#363348'][z];
 const palettes=[['#698157','#2b5856','#2e6063','#769356'],['#839042','#315940','#5f7d42','#386456'],['#bbd0d4','#aabfce','#758da6'],['#462e42','#744054','#7f423c'],['#24273b','#43425c','#43334c']][z];
 function oval(x,y,w,h,c,a=0){
   ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,Math.PI*2);ctx.fill();
 }
 function polygon(x,y,w,h,c,n=7){
   ctx.beginPath();ctx.fillStyle=c;
   for(let j=0;j<n;j++){
     const a=j*Math.PI*2/n,r=.75+.33*rand();ctx.lineTo(x+Math.cos(a)*r*w,y+Math.sin(a)*r*h);
   }ctx.closePath();ctx.fill();
 }
 ctx.fillStyle=base;ctx.fillRect(-size/2,-size/2,size,size);
 for(let j=0;j<6700;j++){
   const x=(rand()-.5)*size,y=(rand()-.5)*size,r=.18+Math.pow(rand(),4)*3.6;
   ctx.globalAlpha=.04+rand()*.26;polygon(x,y,r,r*1.08,pick(palettes));
 }
 const road=z===2?'#a3b8c4':z===3?'#845856':'#96876b';
 if(z!==4){
   const path=(x,y,r)=>{
     const g=ctx.createRadialGradient(x,y,0,x,y,r);
     g.addColorStop(0,road+'dd');g.addColorStop(.71,road+'a0');g.addColorStop(1,road+'00');
     ctx.globalAlpha=.36;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
   };
   for(let i=-half*2;i<=half*2;i++){
     path(Math.sin(i*.19)*.67,i*.5,2.28+rand()*.75);
     if(!z&&Math.abs(i)<22)path(.5*i,Math.sin(i*.26)*.52,1.99+rand()*.66);
   }
   for(let i=0;i<18;i++)path(0,z?-14:0,z?6:5.64);
   if(!z){
     for(let j=-11;j<13;j++)for(let i=-11;i<12;i++){
       const x=i*.86+(j%2)*.43,y=j*.67;
       if(Math.hypot(x,y)>5+rand()*.79 && Math.abs(x)>1.84 && (Math.abs(y)>.96||Math.abs(x)>7.1))continue;
       if(rand()<.24)continue;
       ctx.globalAlpha=.11+rand()*.43;
       const a=.72+rand()*.11,b=.51+.1*rand();
       ctx.fillStyle='#49464b';ctx.beginPath();ctx.roundRect(x,y,a,b+.048,.09);ctx.fill();
       ctx.fillStyle=pick(['#c6a880','#998875','#d8ba98','#ada394','#ae927b']);ctx.beginPath();ctx.roundRect(x,y,a,b,.084);ctx.fill();
     }
   }
 }
 for(let j=0;j<25000;j++){
   ctx.globalAlpha=.13+rand()*.31;
   const x=(rand()-.5)*(half*2+9),y=(rand()-.5)*(half*2+9),r=.028+rand()**3*.16;
   polygon(x,y,r,r*.7,pick(['#c4b489','#ac986f','#24383b',...palettes]),5);
 }
 for(let j=0;j<3200;j++){
   const x=(rand()-.5)*(half*2+7),y=(rand()-.5)*(half*2+7);
   ctx.globalAlpha=.34+rand()*.43;
   const c=pick(z===2?['#f0ffff','#c5f0ff']:z===3?['#de6632','#ad5741']:['#ffb128','#b5721f','#de652a','#c39348']);
   oval(x,y,.038,.085,c,rand()*6);
 }
 for(const o of world){
   if(!['house','shop','post','forge','tower','mine'].includes(o.type))continue;
   ctx.globalAlpha=.38;
   const r=o.r*1.6;
   oval(o.x+.4,o.z+.32,r,r*.71,'#342832',-.12);
 }
 ctx.globalAlpha=1;
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshLambertMaterial({map:t}));
 floor.rotation.x=-Math.PI/2;return floor;
}
