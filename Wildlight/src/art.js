'use strict';
const Art=(()=>{
 const T=THREE,pi=Math.PI,TAU=2*pi,cos=Math.cos,sin=Math.sin;
 const bodyMat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
 const materials=new Map(),shapes=new Map(),parts=new Map();
 const wood='#75402b',log='#a25b35',dark='#3c2530',brass='#cd8241',gold='#ffcc64',ice='#77fbff',bronze='#785034',
   ink='#162238',blue='#255673',teal='#067e82',tile='#157b84',cream='#ffe2a4',red='#ce422d',silver='#b2cfcd',rock='#62647a';
 function group(parent,x=0,y=0,z=0){
   const g=new T.Group();parent?.add(g);g.position.set(x,y,z);return g;
 }
 function unlit(c){if(!materials.has(c))materials.set(c,new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));return materials.get(c)}
 function geometry(key,builder){
   if(!shapes.has(key)){
     let g=builder();if(g.index)g=g.toNonIndexed();shapes.set(key,g);
   }
   return shapes.get(key)
 }
 // Local low-poly mesh builder. Bake the pieces of a prop into one vertex-colored draw.
 function brush(seed=8){
   const rand=Wild.random(seed),pick=arr=>arr[Math.floor(rand()*arr.length)];
   const xyz=[],rgb=[],norm=[];
   const mat=new T.Matrix4(),nmat=new T.Matrix3(),q=new T.Quaternion(),v=new T.Vector3(),up=new T.Vector3(0,1,0);
   function shape(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
     if(rx?.isQuaternion)q.copy(rx);else q.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
     mat.compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,d));nmat.getNormalMatrix(mat);
     const a=geo.attributes,col=new T.Color(c);
     for(let i=0;i<a.position.count;i++){
       v.fromBufferAttribute(a.position,i).applyMatrix4(mat);xyz.push(v.x,v.y,v.z);
       v.fromBufferAttribute(a.normal,i).applyNormalMatrix(nmat);norm.push(v.x,v.y,v.z);
       const k=.93+.07*v.y;rgb.push(col.r*k,col.g*k,col.b*k);
     }
   }
   function box(c,x,y,z,w,h,d,rx,ry,rz){shape(geometry('box',()=>new T.BoxGeometry()),c,x,y,z,w,h,d,rx,ry,rz)}
   function ball(c,x,y,z,w,h=w,d=w,detail=0,ry=0){
     shape(geometry('ball'+detail,()=>new T.DodecahedronGeometry(1,detail)),c,x,y,z,w,h,d,0,ry,.08);
   }
   function cyl(c,x,y,z,rt,rb,h,n=8,rx=0,ry=0,rz=0){
     const ratio=Math.round(rt/rb*100)/100;
     shape(geometry('cy'+n+','+ratio,()=>new T.CylinderGeometry(ratio,1,1,n)),c,x,y,z,rb,h,rb,rx,ry,rz)
   }
   function rod(c,a,b,r,n=7,end=r){
     const start=new T.Vector3(...a),dir=new T.Vector3(...b).sub(start),len=dir.length();
     const middle=start.addScaledVector(dir,.5),rot=new T.Quaternion().setFromUnitVectors(up,dir.normalize());
     cyl(c,middle.x,middle.y,middle.z,end,r,len,n,rot);
   }
   function ring(c,x,y,z,r,t,rx=0,n=24){
     const k=Math.round(t/r*100)/100;
     shape(geometry('ring'+n+','+k,()=>new T.TorusGeometry(1,k,5,n)),c,x,y,z,r,r,r,rx);
   }
   function mesh(){
     const geo=new T.BufferGeometry();
     for(const [key,a] of [['position',xyz],['color',rgb],['normal',norm]])geo.setAttribute(key,new T.Float32BufferAttribute(a,3));
     return new T.Mesh(geo,bodyMat);
   }
   return {box,ball,cyl,rod,ring,mesh,rand,pick};
 }
 function cached(key,fn,seed=6){
   if(!parts.has(key)){const b=brush(seed);fn(b);parts.set(key,b.mesh())}
   return parts.get(key).clone();
 }
 function prop(o,zone){
   const type=o.type,tree=['oak','pine'].includes(type),v=tree?Math.floor((o.k||1)*13)%4:0;
   return cached([type,tree?zone:0,v,+!!o.block,+!!o.opened].join('-'),b=>{
    const {box,ball,cyl,rod,ring,pick,rand}=b;
    function barrel(x,z,h=0,sz=1){
      cyl(wood,x,h+.46*sz,z,.39*sz,.39*sz,.92*sz,10);
      cyl(log,x,h+.93*sz,z,.35*sz,.35*sz,.055*sz,10);
      for(let j=0;j<10;j++){
        const a=j*TAU/10;box(j%2?wood:log,x+.39*sz*cos(a),h+.47*sz,z+.39*sz*sin(a),.055*sz,.89*sz,.22*sz,0,-a);
      }
      for(let y of [.17,.76,.92])cyl(ink,x,h+y*sz,z,.43*sz,.43*sz,.068*sz,10);
    }
    function crate(x,z,h=0){
      box(log,x,h+.4,z,.86,.8,.83);
      for(let j of [-1,1]){
        box(wood,x+.37*j,h+.4,z+.416,.1,.84,.08);box(wood,x,h+.4+j*.35,z+.43,.84,.1,.09);
        box(wood,x+.37*j,h+.82,z,.095,.08,.83);
      }
      box('#d5894a',x,h+.4,z+.46,.085,.95,.065,0,0,.81);
    }
    function lantern(x,y,z){
      cyl(ink,x,y+.32,z,.11,.29,.17,6);
      cyl(gold,x,y,z,.19,.18,.48,6);
      cyl(brass,x,y-.25,z,.24,.23,.09);
      for(let i=0;i<4;i++)box(ink,x+cos(i*pi/2)*.18,y,z+sin(i*pi/2)*.18,.029,.5,.029);
    }
    function crystal(x,z,h,k,c){
      rod(c,[x,h,z],[x+.17*k,h+.91*k,z],.25*k,5,.22*k);
      rod(c,[x+.17*k,h+.9*k,z],[x+.25*k,h+1.27*k,z],.22*k,5,0);
    }
    if(type==='pine'||type==='oak'){
      const evergreen=type==='pine',frost=zone===2,volcanic=zone===3;
      const pine=frost?['#264562','#3d6b85','#7398ad','#d1eced']:volcanic?['#281c3e','#412648','#6a3458','#94405c']:['#103c41','#13504c','#096456','#27806b'];
      const leaf=frost?['#4678ae','#71b5c8','#9edce0','#d7f3f1']:volcanic?['#702536','#a33037','#d24b2b','#ff8431']:
        v%2?['#b64914','#db6415','#f4911e','#ffbf2c']:['#a22c18','#ce3f17','#ee6020','#ff9831'];
      cyl(dark,0,1.41,0,.14,.39,2.82);
      for(let j=0;j<5;j++){
        const a=TAU*j/5;rod(wood,[.78*cos(a),.04,.78*sin(a)],[0,.98,0],.09,5,.22);
      }
      if(evergreen){
        for(let j=0;j<4;j++){
          const r=1.67-.266*j,y=1.1+j*.95;
          cyl(pine[j],0,y+1.05,0,.035,r,2.35,8,0,.4*j);
          for(let i=0;i<7;i++){
            const a=i*TAU/7+j;
            const mul=r*(.57+rand()*.22);
            rod(pine[Math.min(3,j+(rand()>.8?1:0))],[cos(a)*mul,y-.07-rand()*.25,sin(a)*mul],[0,y+1.7,0],r*.32,5,0);
          }
        }
      }else{
        for(let j=0;j<7;j++){
          const a=TAU*j/7,xx=cos(a)*(1+rand()*.47),zz=sin(a)*(1+rand()*.47),y=2.8+rand()*.75;
          rod(wood,[0,1.35,0],[xx,y,zz],.18,5,.08);
          ball(leaf[j%2],xx,y,zz,1.18,.94,1.18,0,a);
          ball(leaf[1+(j%3)],xx,y+.57,zz,.97,.84,1.09,0,a);
        }
        ball(leaf[2],0,4.19,0,1.64,1.22,1.6,0,.7);
        ball(leaf[3],-.37,4.68,.07,.98,.84,.98);
        for(let j=0;j<17;j++){
          const a=rand()*TAU;ball(pick(leaf),2*cos(a),3.43+rand()*.84,2*sin(a),.48,.45,.51,0,a);
        }
      }
    }else if(type==='ore'||type==='stone'||type==='gem'){
      const k=o.block?1.65:1;
      if(o.block)box('#383249',0,.48,0,2.16,1.02,2.16);
      for(let j=0;j<6;j++)ball(pick(['#45435b','#625e71','#6b7180']),cos(j)*k*.47,.29*k,sin(j)*k*.47,k*.51,(.38+rand()*.36)*k,k*.48,0,j);
      if(type!=='stone')for(let j=0;j<4;j++)crystal(cos(j*1.6)*.42,sin(j*1.6)*.42,o.block?.98:.33,j===0?1.32:.78,type==='gem'?'#ed68fa':j%2?'#34b5de':'#7deafa');
    }else if(type==='herb'){
      for(let j=0;j<9;j++){
        const a=TAU*j/9,x=.41*cos(a),z=.41*sin(a);
        rod('#36a473',[0,.04,0],[x*1.6,.52,z*1.6],.153,5,0);
        ball(j%2?'#b388ff':'#f59dff',x,.46+rand()*.36,z,.17,.19,.17);
      }
    }else if(type==='gate'||type==='return'||type==='seal'||type==='altar'){
      const gate=type==='gate',r=gate?2.71:1.55,y=gate?2.04:0;
      if(gate){
        for(let j=0;j<16;j++){
          const a=pi*(j+.5)/16;
          box(j%2?blue:'#47526a',r*cos(a),y+r*sin(a),0,.58,.61,.72,0,0,a);
          box(brass,r*cos(a),y+r*sin(a),.379,.48,.055,.09,0,0,a);
        }
        for(const rr of [2.39,3.02]){
          for(let j=0;j<20;j++){
            const a=pi*j/20,h=pi*(j+1)/20;
            rod(brass,[rr*cos(a),y+rr*sin(a),.39],[rr*cos(h),y+rr*sin(h),.39],.056);
          }
        }
        for(const s of [-1,1]){
          rod(wood,[s*1.75,3.62,.5],[s*3.49,3.62,.5],.072);
          for(let j=0;j<7;j++){
            const h=1.59+.37*Math.abs(3-j)/3;
            box(j===0||j===6?brass:'#0b7979',s*(2.06+.19*j),3.57-h/2,.56,.195,h,.075);
          }
          box(gold,2.65*s,2.8,.625,.43,.43,.04,0,0,pi/4);
          box(teal,2.65*s,2.8,.657,.24,.24,.04,0,0,pi/4);
        }
        for(let i=0;i<4;i++)box(i%2?rock:'#72737e',0,.05+i*.057,1.06-.53*i,4.5,.12,.53);
        ball(ink,0,4.65,.36,.82,.78,.38);
        ring(brass,0,4.65,.68,.63,.075);
        box(gold,0,4.65,.78,.59,.59,.14,0,0,pi/4);box(ice,0,4.65,.88,.4,.4,.13,0,0,pi/4);
      }else{
        cyl(rock,0,.07,0,r+.17,r+.24,.21,12);
        ring(gold,0,.2,0,r,.077,pi/2);ring(ice,0,.21,0,r*.66,.04,pi/2);
        for(let i=0;i<8;i++)box(ice,r*.84*cos(i*pi/4),.21,r*.84*sin(i*pi/4),.19,.035,.19,0,pi/4);
      }
    }else if(type==='post'||type==='ruin'){
      for(const [h,r,c] of [[.2,.96,rock],[.49,.77,blue],[.72,.69,brass],[1.67,.59,blue],[2.58,.7,brass],[2.81,.8,ink]]){
        cyl(c,0,h,0,r,r,h===1.67?1.9:.32,8);
      }
      box(ice,0,1.66,.56,.16,1.2,.08);
      if(type==='ruin')crystal(0,0,2.91,.88,ice);
    }else if(type==='lamp'){
      cyl(rock,0,.22,0,.36,.43,.44);cyl(wood,0,1,0,.084,.15,1.56);
      cyl(brass,0,1.48,0,.17,.18,.17);lantern(0,1.83,0);
    }else if(type==='fire'){
      for(let j=0;j<11;j++)ball(pick([rock,blue,'#97816f']),cos(TAU*j/11)*.96,.17,sin(TAU*j/11)*.96,.33,.25,.31);
      for(let i=0;i<6;i++)rod(wood,[cos(i)*.76,.12,sin(i)*.76],[-cos(i)*.22,.8,-sin(i)*.22],.16);
      cyl('#ff642a',0,.24,0,.73,.65,.2);
    }else if(type==='house'||type==='forge'){
      const roof=type==='forge'?red:tile;
      box(rock,0,.34,0,4.28,.69,3.66);box('#efb57e',0,1.6,0,4,2.19,3.46);
      for(let i of [-1,1]){
        for(let j of [-1,1])box(wood,i*1.96,1.62,j*1.73,.2,2.5,.22);
        for(let j=0;j<6;j++)box(log,0,.78+j*.36,i*1.755,3.98,.045,.08);
        for(let j=0;j<5;j++){
          const w=4-j*.74;box('#ba7140',0,2.9+j*.32,i*1.72,w,.32,.11);
        }
        box(wood,i*1.22,3.47,0,3.28,.28,4.6,0,0,-i*.62);
        for(let j=0;j<6;j++)for(let k=0;k<8;k++)box(type==='forge'?red:pick([roof,'#145a68','#116779','#25868b']),i*(.18+j*.456),4.51-j*.318,k*.55-1.96,.719,.17,.57,0,0,-i*.49);
        box(wood,i*1.24,3.44,2.25,3.39,.25,.22,0,0,-i*.62);
        box(ink,1.26*i,1.63,1.8,.95,1.12,.16);box('#ffc556',1.26*i,1.63,1.9,.76,.93,.11);
        box(wood,1.26*i,1.63,1.974,.086,.97,.07);box(wood,1.26*i,1.63,1.975,.76,.083,.07);
      }
      rod(brass,[0,4.68,-2.39],[0,4.68,2.36],.13);
      box(wood,0,1.29,1.87,1.31,2.15,.15);box('#66372a',0,1.25,1.97,1,1.87,.13);ball(gold,.29,1.24,2.06,.09);
      for(let j=0;j<3;j++)box(log,0,.088+j*.154,2.66-j*.26,1.64,.16,.34);
      cyl(gold,0,3.11,1.88,.395,.395,.14,16,pi/2);
      ring(wood,0,3.11,1.98,.42,.08);
      for(let i of [-1,1])box(wood,0,3.11,2,.08,.88,.065,0,0,i*pi/4);
      box(rock,1.16,4,-.87,.62,2.38,.62);box(ink,1.16,5.21,-.87,.85,.22,.83);
      barrel(-2.31,1.76);crate(2.17,1.92);
    }else if(type==='shop'){
      for(let i of [-1,1])for(let j of [-1,1])cyl(wood,1.79*i,1.27,j*.88,.085,.085,2.56);
      for(let i=0;i<11;i++){
        const col=i%2?cream:red,x=(i-5)*.39;
        box(col,x,2.67,-.02,.396,.14,2.64,.17);
        box(col,x,2.28,1.26,.39,.36,.105);
        cyl(col,x,2.11,1.26,.19,.19,.106,10,pi/2);
      }
      box(wood,0,.61,.41,3.72,1.14,1.2);box(log,0,1.2,.4,3.96,.15,1.33);
      for(let i=0;i<30;i++)ball(pick([red,brass,'#89ad40']),rand()*2.68-1.48,1.32+rand()*.18,.23+rand()*.6,.163);
      barrel(-2.12,1.02);crate(-2.39,-.05);barrel(2.13,.55,0,.85);lantern(1.64,1.92,1.25);
    }else if(type==='chest'){
      box(wood,0,.42,0,1.48,.76,.91);
      box(log,0,o.opened?1.14:.99,o.opened?-.52:0,1.55,.44,1.02,o.opened?-1.18:0);
      for(let i of [-1,1])box(brass,.59*i,.51,0,.13,1.02,.98);
      box(gold,0,.7,.52,.27,.31,.1);
    }else if(type==='mine'){
      box(ink,0,.05,0,3.21,.1,2.54);
      for(const v of [-1,1]){
        box(log,1.72*v,.11,0,.25,.24,2.9);box(wood,0,.12,1.39*v,3.59,.24,.26);
      }
      for(let i=0;i<6;i++)box(log,0,.14,-1.13+i*.39,1.6,.09,.13);
      for(let i of [-1,1])cyl(wood,i*1.73,.68,-1.18,.13,.16,1.4);
      box(wood,0,1.45,-1.18,4,.21,.29);lantern(-1.54,1,-1.06);
    }else if(type==='sign'){
      cyl(wood,0,.71,0,.073,.119,1.46);box(log,0,1.26,0,1.31,.42,.12,0,.33,.04);
      for(const i of [-1,1])box(cream,.1*i,1.24,.11,.28,.067,.062,0,.23,i*.68);
    }else if(type==='garden'||type==='plot'){
      for(const i of [-1,1])for(const j of [-1,1]){
        cyl(log,1.45*i,.29,j*1.13,.112,.147,.65);box(brass,1.45*i,.58,j*1.13,.22,.09,.22)
      }
      for(let j of [-1,1]){
        box(wood,1.45*j,.27,0,.12,.17,2.22);box(wood,0,.27,j*1.13,2.9,.16,.14);
      }
      if(type==='garden')for(let j=0;j<16;j++)ball(j%3?'#64a34c':'#fdaa65',rand()*2.4-1.2,.43,rand()*2-1,.37);
    }else if(type==='tower'){
      for(let i of [-1,1])for(let j of [-1,1])rod(wood,[i,0,j],[i*.65,3.1,j*.65],.17);
      box(log,0,3.05,0,2.32,.21,2.31);lantern(0,3.67,0);cyl(tile,0,4.41,0,.1,1.72,1.1,6);
    }
   },v*73+21);
 }
 return {bodyMat,group,cached,unlit,prop,brush,pi,TAU,ink,blue,wood,gold,brass,cream,teal,red,ice,silver};
})();
