const Actors=(()=>{
 const {group,cached,pi,TAU,ink,blue,wood,gold,brass,cream,teal,red,ice,silver}=Art;
 const {sin,cos}=Math;
 function hero(npc=-1){
   const root=group(),body=group(root,0,.78),arms=[],legs=[];
   const hood=npc<0?'#0eafb0':['#ac4637','#74439c','#58af53','#c0882d'][npc%4];
   const shade=npc<0?'#0a555e':wood;
   body.add(cached('hood'+npc,({box,ball,cyl,rod,ring})=>{
     cyl(shade,0,.09,0,.36,.49,.65);
     cyl(brass,0,.02,0,.425,.424,.13);
     box(gold,0,.03,.421,.21,.15,.04);
     ball(hood,0,.97,0,.74,.744,.688,1);
     ball(shade,0,.91,.29,.674,.622,.481,1);
     ball('#12192b',0,.92,.37,.577,.50,.46,1);
     for(let i of [-1,1]){
       ball('#ffef97',.209*i,1.011,.795,.066,.151,.056,1);
       if(npc<0){
         rod(shade,[.402*i,1.27,-.07],[.64*i,1.95,-.1],.299,5,.018);
         rod(hood,[.408*i,1.29,.06],[.609*i,1.86,0],.235,5,0);
         box(gold,i*.515,1.51,.13,.145,.074,.24,0,0,-i*.3);
       }
       box(gold,.395*i,.59,.39,.163,.12,.127,0,.21);
     }
     box(gold,0,1.44,.55,.222,.222,.093,.49,0,.785);
     box(ice,0,1.44,.619,.14,.14,.087,.49,0,.785);
     cyl('#fb7721',0,.56,0,.51,.53,.217,12);
     cyl('#ffae29',0,.439,0,.52,.49,.1,12);
     box(wood,0,.04,-.39,.65,.71,.36);box(brass,0,.26,-.56,.64,.24,.073);
     if(npc>=0){
       cyl(wood,0,1.48,0,.91,.92,.111,12);
       cyl('#d28743',0,1.72,0,.35,.86,.45,12);
       cyl(cream,0,1.9,0,.33,.44,.16,12);
     }
   }));
   const scarf=group(body,-.23,.51,-.36);
   scarf.add(cached('scarf',({box})=>{
     box('#f6571f',0,-.17,-.43,.36,.083,1,-.41);box('#ff9e19',0,-.327,-.75,.37,.086,.105,-.41);
   }));
   for(let i of [-1,1]){
     const a=group(body,i*.47,.31,0),l=group(root,i*.222,.56,0);
     a.add(cached('arm',({cyl,ball})=>{cyl(blue,0,-.23,0,.158,.17,.45);ball(brass,0,-.05,0,.195,.16,.21);ball(wood,0,-.48,.078,.183)}));
     l.add(cached('boot',({box,cyl})=>{cyl(ink,0,-.23,0,.141,.148,.48);box(wood,0,-.41,.07,.354,.28,.53);box(brass,0,-.28,0,.31,.09,.32)}));
     arms.push(a);legs.push(l);
   }
   const hand=group(arms[1],.014,-.46,.17);
   const weapons=['sword','bow','axe','pick'].map((key,j)=>{
     const m=cached(key,({box,cyl,rod,ball})=>{
       rod(wood,[0,0,-.43],[0,0,j===0?.31:1.31],.063);
       if(j===0){
         rod(gold,[-.36,0,.22],[.36,0,.22],.082);
         ball(ice,0,0,.231,.14);
         rod(silver,[0,0,.24],[0,0,1.52],.165,4,.1);
         rod('#fffedc',[0,0,1.5],[0,0,1.94],.11,4,0);
         rod(ice,[0,.151,.3],[0,.101,1.56],.035);
       }else if(j===1){
         for(let i of [-1,1]){
           rod(brass,[0,0,.47],[.47*i,0,.32],.061);rod(brass,[.47*i,0,.32],[.89*i,0,-.125],.056);
           rod(cream,[.89*i,0,-.125],[0,0,-.28],.016);
         }
       }else if(j===2){
         box(ink,0,0,1.12,.46,.18,.32);box(silver,-.35,0,1.13,.42,.17,.62,0,.11);
       }else for(let i of [-1,1])rod(silver,[0,0,1.19],[i*.65,0,.99],.15,5,0);
     });
     hand.add(m);return m;
   });
   function pose(time,stride,hit=0,slot=0,dash=false){
     body.position.y=.79+.053*sin(3.8*time)+Math.abs(sin(stride))*.066;
     body.rotation.y=hit?sin(hit*pi*2)*.77:0;
     body.rotation.x=dash?.65:.045;
     scarf.rotation.y=.35*sin(time*5)+.24;
     legs[0].rotation.x=.74*sin(stride);legs[1].rotation.x=-legs[0].rotation.x;
     arms[0].rotation.x=-.47*sin(stride);
     arms[1].rotation.x=-.18+.28*sin(stride)-.81*sin(hit*pi);
     hand.rotation.y=hit?(hit-.5)*4.1:.5;
     hand.rotation.x=hit?.4:-.44;
     weapons.forEach((m,i)=>m.visible=npc<0&&slot===i);
   }
   pose(0,0);return {root,pose};
 }
 // Separate bodies and joints keep the silhouettes readable from the high camera.
 function guardian(e,zone){
   const root=group(),torso=group(root),joints=[],wings=[],bones=[];
   const body=cached('lord'+zone,({box,ball,cyl,rod,ring})=>{
     if(zone===1){
       const fur='#b44820',mane='#6f2920',snow='#ffefc8';
       ball(fur,0,1.24,-.24,.77,.75,1.17);
       ball(mane,0,1.61,.31,.92,.94,.8);
       ball(snow,0,1.54,.5,.69,.88,.69);
       ball(fur,0,2.13,.69,.67,.68,.69);
       ball(snow,0,1.97,1.18,.47,.33,.36);
       ball(ink,0,2.08,1.45,.237,.137,.15);
       ball(snow,0,1.54,-1.31,.24,.41,.25);
       for(const i of [-1,1]){
         for(let j=0;j<4;j++){
           const x=.38+.42*j,y=2.43+.28*j;
           rod(brass,[i*x,y,-.01-j*.15],[i*(x+.45),y+.32,-.2-j*.15],.16-j*.022,6,.13-j*.022);
           rod(gold,[i*(x+.165),y+.11,-.07-j*.15],[i*(x+.09),y+.69,-.23-j*.15],.092,5,0);
           if(j===0)rod(brass,[.27*i,2.42,.48],[i*x,y,-.01],.164);
           if(j%2===1)ball('#ff8a15',i*(x+.38),y+.32,-.2-j*.15,.23,.17,.22);
         }
         rod(fur,[i*.42,2.32,.64],[i*1.07,2.59,.41],.235,5,.08);
         ball(ink,i*.32,2.24,1.18,.138,.155,.074);
         ball(gold,i*.324,2.26,1.239,.065,.12,.042);
         for(let k=0;k<4;k++)rod(k%2?'#e76413':'#f3aa25',[i*.5,1.75,.4-k*.38],[i*1.04,2-k*.16,-.06-k*.38],.32,4,.03);
       }
       box(gold,0,2.55,1.18,.27,.27,.114,-.55,0,.785);
       box(ice,0,2.56,1.27,.17,.17,.085,-.55,0,.785);
     }else if(zone===2){
       const stone='#31516d',plate='#4787b6';
       cyl(ink,0,1.33,0,1.16,.52,1.61,6);
       cyl(plate,0,1.92,0,1.06,1.2,.43,6);
       cyl(gold,0,1.65,0,1.19,1.2,.097,6);
       cyl(ink,0,2.45,0,.58,.65,.93,6);
       cyl(stone,0,2.96,0,.73,.77,.29,6);
       cyl(ice,0,3.14,0,.36,.53,.11,6);
       box(ice,0,2.55,.55,.84,.13,.12);
       box(gold,0,1.56,1.07,.728,.728,.22,-.3,0,.785);
       box(ice,0,1.56,1.19,.508,.508,.24,-.3,0,.785);
       for(const i of [-1,1]){
         box(stone,i*.57,.39,0,.85,.78,1.22,0,-i*.24);
         box(plate,i*.57,.53,.32,.83,.64,.51,0,-i*.24);
         ball(stone,i*1.27,2.12,0,.82,.69,.84);
         for(let j=0;j<3;j++){
           const x=i*(.82+j*.48);
           rod(j%2?ice:'#59bfff',[x,2.33,-.13],[x*1.35,3.32-.22*j,-.65],.326,5,0);
         }
       }
     }else{
       const scale='#68203c',lava='#ff5320';
       ball(scale,0,1.21,-.21,1,.88,1.36);
       ball('#cc3b24',0,1.18,.32,.78,.82,.86);
       ball(ink,0,1.81,.64,.81,.77,.76);
       ball(scale,0,1.98,.85,.8,.62,.81);
       box(ink,0,1.54,1.45,.96,.25,.82);
       box(lava,0,1.74,1.45,.95,.13,.8);
       box(scale,0,1.92,1.45,1.04,.33,.83);
       for(const i of [-1,1]){
         rod(brass,[i*.42,2.28,.59],[i*1.05,2.91,-.52],.255,6,0);
         for(let j=0;j<3;j++){
           rod(gold,[i*.47,1.82,1.29+j*.23],[i*.47,1.45,1.35+j*.23],.111,5,0);
           rod(lava,[i*.57,1.98,.44-j*.47],[i*.94,2.49-j*.23,-.17-j*.54],.22,5,0);
         }
         box('#ffce45',i*.44,2.227,1.411,.359,.15,.152,-.25,i*.27,i*.39);
         for(const z of [-.75,.53]){
           ball(scale,i*.7,.69,z,.45,.58,.43);ball(ink,i*.79,.27,z+.17,.435,.295,.49);
           for(let j=0;j<3;j++)rod(cream,[i*(.54+j*.22),.26,z+.49],[i*(.54+j*.22),.08,z+.9],.13,5,0);
         }
       }
     }
   });
   torso.add(body);root.scale.setScalar(zone===1?1.21:1.29);
   for(const i of [-1,1]){
     if(zone===1)for(const z of [-.81,.53]){
       const leg=group(torso,i*.39,1.13,z);joints.push(leg);
       leg.add(cached('hoof',({cyl,ball})=>{
         cyl('#7b3126',0,-.42,0,.236,.137,.94);
         cyl(gold,0,-.84,0,.169,.165,.132);
         ball(ink,0,-1,.071,.177,.17,.25);
       }));
     }else if(zone===2){
       const arm=group(torso,1.73*i,1.72,0);joints.push(arm);
       arm.add(cached('fist',({cyl,box})=>{
         cyl(ice,0,-.24,0,.355,.398,.68,6);
         cyl('#437eaa',0,-.66,0,.67,.72,.53,6);
         cyl(gold,0,-.91,0,.702,.698,.1,6);
         box(ink,0,-1.23,0,1.07,.61,1.13);
         for(let j=-1;j<2;j++)box('#4c7098',j*.34,-1.22,.55,.29,.56,.41);
       }));
     }else{
       const wing=group(torso,.69*i,1.62,-.22);wings.push(wing);
       wing.add(cached('wing'+i,({rod})=>{
         const elbow=[1.46*i,1.23,-.69],tip=[3.08*i,1.48,-1.17];
         rod(ink,[0,0,0],elbow,.17);rod(ink,elbow,tip,.13,5,0);
         rod(gold,elbow,[i*1.41,1.69,-.83],.151,4,0);
         for(let j=0;j<=12;j++){
           const a=j/12,k=.07+.93*a;
           const end=[i*(.12+2.92*k),-.49+1.87*k-.33*Math.abs(sin(a*pi*3)),-1.65+1.04*k];
           rod(j%4===0?ink:j%2?'#bd242b':'#ef4429',elbow,end,j%4===0?.12:.244,5,.043);
         }
       }));
     }
   }
   if(zone===3){
     let parent=torso;
     for(let j=0;j<6;j++){
       const link=group(parent,0,j===0?.96:0,j===0?-1.04:-.37);bones.push(link);parent=link;
       link.add(cached('tail'+j,({ball,rod})=>{
         ball('#6c2335',0,0,-.13,.405-j*.05,.405-j*.05,.44);
         rod('#ff6729',[0,0,-.14],[0,.68-j*.058,-.44],.14,4,0);
       }));
     }
   }
   const norm=body.material,hit=Art.unlit('#fff1b1');
   function pose(time){
     const k=sin(time*3.35),wind=e.wind>0?e.wind/e.wait:0;
     torso.position.y=(zone===2?.16:.045)+k*(zone===2?.14:.044);
     torso.rotation.x=zone===1&&e.charge>0?.36:wind*-.19+.026*k;
     joints.forEach((j,n)=>j.rotation.x=zone===1?sin(e.index)*[.48,-.48,-.48,.48][n]:-.25-1.63*wind+.15*sin(time*3+n));
     wings.forEach((w,n)=>w.rotation.z=(n?1:-1)*(.3*sin(time*4.8)+.14*wind));
     bones.forEach((l,n)=>l.rotation.y=.17*sin(time*3-.55*n));
     body.material=e.flash>.074?hit:norm;
   }
   return {root,pose};
 }
 function beast(e,zone){
   if(e.boss)return guardian(e,zone);
   const root=group(),b=group(root);
   const c=e.type==='brute'?'#97413a':e.type==='spitter'?'#694eac':'#4f476c',glow='#ff6688';
   const m=cached(e.type+zone,({box,ball,cyl,rod})=>{
     ball(c,0,.62,0,.85,.78,.81);
     ball(ink,0,.79,.495,.71,.51,.49);
     for(const i of [-1,1]){
       box(glow,i*.245,.88,.949,.249,.102,.07,0,i*.22,-i*.23);
       rod(ink,[i*.47,1.06,.04],[i*.81,1.66,-.08],.225,6,.027);
       ball('#2e243d',i*.39,.21,.24,.26,.237,.34);
       if(e.type==='brute'){
         ball(c,i*.86,.82,0,.413,.465,.43);ball(ink,i*.923,.45,.32,.34,.416,.31);
         cyl(brass,i*.903,.586,.291,.365,.36,.13);
       }
     }
   });
   b.add(m);root.scale.setScalar(e.type==='brute'?1.25:.9);
   const normal=m.material,light=Art.unlit('#ffe2a7');
   function pose(time){
     b.position.y=.088+.093*sin(time*4+e.x)+Math.abs(sin(e.index))*.2;
     b.rotation.z=.068*sin(e.index);b.rotation.x=e.wind>0?-.21:.06;
     m.material=e.flash>0?light:normal;
   }
   return {root,pose};
 }
 return {hero,beast};
})();
