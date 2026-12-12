/* Flight routes. Distances run north from the landing pad. */
const Worlds=(()=>{
const T=THREE,{sin,cos,PI,max,min,abs}=Math,{V,Batch:B}=Art;
const TAU=PI*2;
const names=['晴风牧野','落霞枫谷','星河之巅'];
const levels=[
 // horizontal position, north, altitude, radius, feature, horizontal travel, speed
 [[0,0,0,4.34,'start'],[0,9,.1,3.8,'portal'],[-2,16.6,.45,3.2,'star'],[.3,24,.65,3.4,'enemy'],[3,31,.85,3.2,'flag'],[3,38,1,2.8,'spring'],[1,47.6,2.35,4,'enemy'],[-3,55.6,2,3.3,'star'],[-3,63.7,2,3.1,'heart',1.6,1.15],[0,72,2.2,4.8,'end']],
 [[0,0,0,4.32,'start'],[1,8,.48,3,'enemy'],[-1,15.5,.6,3.3,'portal'],[-3,23,1.1,2.8,'',2.2,1.1],[0,30.4,1.25,3.5,'star'],[4,38,.8,3.4,'flag'],[3,46,.85,2.65,'break'],[0,53.5,.7,3.1,'spring'],[-3,63.8,2.5,3.9,'enemy'],[-3,72,2.5,2.65,'star',2.4,1.12],[0,80,2.3,3.3,'flag'],[3.5,87,2.6,2.65,'break'],[1,94.6,2.8,3.5,'enemy'],[0,103.1,3,4.9,'end']],
 [[0,0,0,4.32,'start'],[-1.5,8.5,.35,3.1,'portal'],[-3,16,.55,2.6,'break'],[0,23.6,.8,2.7,'',2.35,1.4],[3,31.4,1,3.5,'star'],[2,39.3,1.4,3.3,'flag'],[-1.5,46.6,1.45,2.9,'spring'],[-3,57.2,3.1,3.5,'enemy'],[0,65.3,2.8,2.65,'break'],[3,73.2,2.55,2.66,'break'],[2.5,81.1,2.5,3.3,'flag'],[0,89,2.7,2.75,'enemy',2.35,1.32],[-3,96.5,2.6,2.6,'star',1.7,1.41],[-2,104,2.7,2.65,'spring'],[2,114.5,4.5,3.6,'enemy'],[0,123,4.4,5,'end']]
];
const gold=0xffac08,light=0xffed61,brass=0xd67918,wood=0x984627;
const horizontal=[PI/2,0,0];
function emblem(g,x,y,z,r,c,l=5){
 let pos=[];for(let i=0;i<l*2;i++){
   let angle=i*PI/l,k=r*(i%2?.53:1);pos.push(V(x+sin(angle)*k,y+cos(angle)*k,z));
 }
 for(let i=0;i<pos.length;i++){
  let a=pos[i],b=pos[(i+1)%pos.length];g.face(V(x,y,z+.24*r),b,a,i%2?c:Art.col(c,.79));g.face(V(x,y,z-.24*r),a,b,c);
 }
}
function pickup(type){
 let g=new B();
 if(type==='wing'){
   g.orb(0,0,0,.346,.346,.34,0x0ebed7,16);g.ring(0,0,0,.371,.046,light);emblem(g,0,.026,.35,.235,0xfbffdf,4);
   for(let s of [-1,1])for(let j=0;j<3;j++)g.orb((.461+j*.08)*s,j*.136-.13,0,.19+j*.045,.09,.101,j?0xfffee7:0xffd577,10,[0,0,.52*s]);
 }else if(type==='coin'){
   g.cyl(0,0,0,.253,.253,.095,0xff9300,24,horizontal);
   g.ring(0,0,.048,.215,.041,0xffec56,null,24);g.ring(0,0,-.048,.215,.041,0xffd62a,null,24);
   emblem(g,0,0,.052,.16,0xfff291,4);emblem(g,0,0,-.052,.16,light,4)
 }else if(type==='star'){
   emblem(g,0,0,0,.68,0xffa600);emblem(g,0,.003,.06,.573,0xfff35a);emblem(g,0,.032,.19,.23,0xfffdea,4);
   for(let i=0;i<5;i++){let a=i*TAU/5;g.orb(.62*sin(a),.62*cos(a),0,.061,.061,.066,light,8)}
   g.ring(0,0,0,.79,.025,light);
 }else{
   for(let s of [-1,1])g.orb(s*.135,.05,0,.194,.307,.173,0xff264c,14,[0,0,-s*.66]);
   g.orb(-.1,.2,.11,.06,.05,.044,0xffeff1,8);
 }
 return g.mesh(null,type==='heart'?Art.mat:Art.flat,false);
}
function badGuy(){
 let g=new B();
 g.orb(0,.48,0,.59,.55,.55,0x463073,16);
 g.orb(0,.49,.282,.514,.351,.31,0x211836,16);
 for(let s of [-1,1]){
  g.orb(.194*s,.495,.562,.066,.122,.047,0xff703c,10,[0,0,-s*.35]);
  g.orb(.184*s,.538,.596,.044,.05,.011,0xfff57e,7);
  g.orb(.26*s,.133,.1,.219,.128,.292,0x382947,10);
  g.orb(.54*s,.62,0,.26,.109,.159,0x8c69c7,10,[0,0,s*.46]);
  g.cyl(.31*s,1,0,.154,.009,.38,0xf9bd64,8,[0,0,-s*.44])
 }
 return g.mesh(null)
}
function pad(g){
 g.cyl(0,.092,0,1.38,1.33,.184,0x244564,32);
 g.cyl(0,.181,0,1.295,1.31,.09,0xf35420,32);
 g.ring(0,.24,0,1.19,.074,0xffb620,horizontal);g.cyl(0,.225,0,.978,.98,.055,0x0fa6c3,30);
 for(let i=0;i<2;i++)for(let s of [-1,1])g.box(s*.294,.259,-.34+i*.566,.788,.036,.176,0xfffbbe,[0,-s*.566,0]);
}
function beacon(parent,kind){
 let g=new B(),pixel=kind==='portal',r=pixel?1.27:1.66,c=pixel?0x7046d9:0xd57212,l=pixel?0x55ffff:0xffec59;
 let root=Art.group(parent),cy=r+.04;
 g.cyl(0,.088,0,r*.81,r*.76,.178,0x314666,20);g.cyl(0,.19,0,r*.77,r*.77,.065,l,20);
 g.ring(0,cy,0,r,.176,c);g.ring(0,cy,.105,r,.076,l);
 for(let i=0;i<12;i++){
  let a=TAU*i/12;g.box(sin(a)*r,cy+cos(a)*r,0,.142,.41,.41,gold,[0,0,-a]);
 }
 g.mesh(root);
 let glow=new B();glow.ring(0,cy,0,r-.19,.036,l);glow.ring(0,cy,0,r+.24,.014,l);
 if(pixel){
  let rows=['111101110','000101001','111101001','100001001','111101110'];
  rows.forEach((line,j)=>[...line].forEach((char,i)=>{if(char==='1')glow.box((i-4)*.166,cy+(.166*(2-j)),.12,.16,.16,.13,0xeeffff)}));
 }else emblem(glow,0,cy,.09,.72,0xfff069);
 glow.mesh(root,Art.flat,false);
 let m=new T.ShaderMaterial({uniforms:{time:{value:0},tint:{value:pixel?new T.Color(.25,.09,1):new T.Color(1,.47,.05)}},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 u;uniform vec3 tint;uniform float time;void main(){vec2 p=u-.5;float r=length(p);float a=atan(p.y,p.x);float ray=pow(.5+.5*sin(6.*a+22.*r-time*2.3),5.);
 gl_FragColor=vec4(tint+vec3(.26,.48,.44)*ray,r*1.14+.37+ray*.16);}`});
 let o=new T.Mesh(new T.CircleGeometry(r-.11,40),m);o.position.y=cy;root.add(o);
 return {root,m}
}
function flag(g,x,z){
 g.cyl(x,1.41,z,.059,.048,2.82,wood,10);g.orb(x,2.91,z,.124,.124,.124,light);
 g.cyl(x,.115,z,.41,.26,.23,0xc1a785,9);
 g.face(V(x,2.69,z),V(x+1.26,2.31,z),V(x,1.86,z),0xff5b2a);emblem(g,x+.31,2.29,z+.03,.18,0xffff81,4)
}
function sign(g,x,z){
 g.box(x,.62,z,.14,1.24,.14,wood);
 g.box(x,1.018,z,1.41,.76,.167,0xb6602d);
 for(let s of [-1,1])g.box(x+s*.159,1.09,z+.094,.51,.154,.016,0xfff4c9,[0,0,-s*.65]);
 g.box(x,.913,z+.1,.157,.3,.017,0xfff4c9);
 for(let s of [-1,1])g.orb(x+.58*s,1.01,z+.09,.043,.043,.042,0xffb644,6);
}
function rails(g,r,side){
 let prev;
 for(let i=0;i<=4;i++){
  let u=PI/2+(i-2)*.294,x=side*r*.844*sin(u),z=r*.844*cos(u);
  g.box(x,.37,z,.156,.74,.156,0xab6135);g.box(x,.725,z,.19,.088,.19,0xffcd73);
  if(prev)for(let y of [.265,.57])g.rod(V(prev.x,y,prev.z),V(x,y,z),.066,0xb67039,.066,5);
  prev={x,z}
 }
}
// Ground color variation and tiny clumps are computed in island-local space.
function turf(material,baseColor,theme){
 let m=material.clone();
 m.onBeforeCompile=function(shader){
  shader.vertexShader='varying vec3 groundPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n groundPoint=position;');
  shader.uniforms.turfColor={value:new THREE.Color(baseColor)};
  shader.uniforms.tint={value:new THREE.Color([0xfbe698,0xffdd7c,0x6bd8d6][theme])};
  shader.fragmentShader=`varying vec3 groundPoint;
  uniform vec3 turfColor;
  uniform vec3 tint;
  float h2(vec2 p){
   vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));v+=dot(v,v.yzx+19.19);
   return fract((v.x+v.y)*v.z);
  }
  float fb(vec2 p){
    vec2 b=floor(p),a=fract(p);a=a*a*(3.-2.*a);
    return mix(mix(h2(b),h2(b+vec2(1,0)),a.x),mix(h2(b+vec2(0,1)),h2(b+1.),a.x),a.y);
  }
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  if(abs(groundPoint.y)<.038 && distance(diffuseColor.rgb,turfColor)<.08){
   vec2 q=groundPoint.xz;
   float grain=fb(q*18.);
   float noise=fb(q*2.2)*.26+fb(q*.67)*.63+grain*.11;
   float path=1.-smoothstep(.22,.87,abs(q.x+sin(q.y*1.33)*.27)+.6*(noise-.45)+.34*(grain-.5));
   diffuseColor.rgb*=.56+noise*.91;
   diffuseColor.rgb=mix(diffuseColor.rgb,tint,path*(.29+.22*noise));
   diffuseColor.rgb*=1.-.08*smoothstep(1.72,4.6,length(q));
  }
  `)
 };
 return m;
}
function jewels(g,x,y,z,scale){
 for(let j=-1;j<=1;j++){
  let k=scale*(j?.49:1),v=.37*j;
  let a=V(x+.12*j,y,z),b=V(x+.12*j+sin(v)*k,y+cos(v)*k,z);
  let c=j?0x9a77fc:0x48eef2;
  g.rod(a,b,.19*k,c,.153*k,5);
  g.rod(b,V(b.x+sin(v)*k*.34,b.y+cos(v)*k*.34,z),.153*k,0xa7fff8,.001,5)
 }
}
function scatter(g,r,w,side,kind){
 for(let j=0;j<8;j++){
  let u=Art.rr(.73,2.46)*(j%3?side:-side),rad=Art.rr(.76,.92)*r;
  let x=sin(u)*rad,z=cos(u)*rad,s=Art.rr(.106,.265);
  if(w===2&&j%3!==0){jewels(g,x,0,z,2.6*s);continue}
  if(j%2===0){
   g.orb(x,.036,z,s*1.35,s,s,w?0xd07946:0x96a17d,7);
   g.orb(x-.1,.018,z+s,s*.62,s*.65,s*.9,w?0xaf5d40:0xb3b397,6)
  }else{
   for(let n=-1;n<=1;n++)g.orb(x+.135*n,.095,z,s*.48,s*1.17,s*.41,Art.pick(Art.palettes[w].grass),6,[.24,0,-n*.77])
  }
 }
 if(w===1)for(let i=0;i<45;i++){
  let u=Art.rr(0,TAU),rad=Art.rr(.16,.912)*r,x=sin(u)*rad,z=cos(u)*rad;
  let c=Art.pick([0xff5e12,0xe94b1d,0xffd458]),s=Art.rr(.036,.098);
  for(let d of [0,.87,-.8])g.face(V(x,.02,z),V(x+s*sin(d+u-.34),.023,z+s*cos(d+u-.34)),V(x+1.9*s*sin(d+u),.04,z+1.9*s*cos(d+u)),c)
 }
}
function weather(scene,anim,w){
 let q=new B();
 for(let j=0;j<80;j++){
   let x=Art.rr(-12,12),y=Art.rr(-1,9),z=Art.rr(-12,10);
   let color=w===2?0xa8fff9:w?Art.pick([0xffda5e,0xff632b,0xff4525]):Art.pick([0xff9b93,0xffe5cc]);
   if(w===2)emblem(q,x,y,z,.06,color,4);
   else q.orb(x,y,z,.079,.032,.034,color,5,[.33,0,Art.rr(-1.3,1.3)])
 }
 let o=q.mesh(scene,Art.flat,false);
 let pos=o.geometry.attributes.position,rest=pos.array.slice(),stride=pos.count/80;
 o.frustumCulled=false;
 anim.push((t,dt,c)=>{
  let f=t*(w===2?.32:.96);
  for(let j=0;j<80;j++){
   let k=j*stride*3,ay=rest[k+1],az=rest[k+2],dx=sin(f+j)*.98;
   let dy=((ay+1-f*(.77+.06*(j%9)))%10+10)%10-ay-1;
   let dz=c.position.z-12+((az-c.position.z)%23+23)%23-11.5-az;
   for(let i=k;i<k+stride*3;i+=3){pos.array[i]=rest[i]+dx;pos.array[i+1]=rest[i+1]+dy;pos.array[i+2]=rest[i+2]+dz}
  }
  pos.needsUpdate=true
 })
}
function halo(parent,r,c){
 let obj=new T.Sprite(new T.SpriteMaterial({map:glowMap(),depthWrite:false,color:c,transparent:true,blending:T.AdditiveBlending,opacity:.52}));
 obj.scale.setScalar(r);parent.add(obj);return obj
}
let texture;
function glowMap(){
 if(texture)return texture;
 let c=document.createElement('canvas');c.width=c.height=96;let ctx=c.getContext('2d'),gradient=ctx.createRadialGradient(48,48,0,48,48,48);
 for(let [x,y] of [[0,1],[.18,.72],[.48,.26],[1,0]])gradient.addColorStop(x,'rgba(255,255,255,'+y+')');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);return texture=new T.CanvasTexture(c)
}


function create(w){
 let env=Art.base(w),{scene,anim,light}=env,route=levels[w],p=Art.palettes[w],length=route.at(-1)[1],platforms=[],items=[],foes=[],gates=[];
 const land=turf(Art.mat,p.grass[0],w);
 weather(scene,anim,w);
 let models={coin:pickup('coin'),star:pickup('star'),heart:pickup('heart'),wing:pickup('wing')},monster=badGuy();
 Art.farIsles(scene,anim,false,length);
 // Local landmarks along the route
 for(let i=0;i<route.length;i+=3){
  let x=(i%2?1:-1)*Art.rr(13.2,18.2),z=-route[i][1]-7,y=route[i][2]-Art.rr(1.2,3.1),r=Art.rr(3.5,4.9),g=new B();
  Art.island(g,x,y,z,r,r,6);Art.meadow(g,x,y,z,r,r,114,5);Art.tree(g,x+1.7,y,z+1,1.35,p.tree[1],false);
  if(i%2===0)Art.mill(scene,anim,x,y,z,1.24,-.27);
  else {Art.tree(g,x-1,y,z,1.85,p.tree[0],false);Art.pine(g,x-2.35,y,z+1.8,1.12,p.tree[3])}
  Art.waterfall(scene,anim,x-.3,y,z+r-.07,1.2,16);if(w===2)for(let k=0;k<4;k++)jewels(g,x-2+.4*k,y,z+1.7,1.4+k*.23);g.mesh(scene,Art.mat,false);
 }
 function add(pl,type,x,y,z){
   let obj=models[type].clone();pl.root.add(obj);obj.position.set(x,y,z);if(type==='star')halo(obj,3.36,0xffcb28);if(type==='wing')halo(obj,2.7,0x37feff);items.push({pl,type,x,y,z,obj,hit:false})
 }
 for(let [i,data] of route.entries()){
   let [x,n,y,r,kind,move=0,speed=0]=data;
   let root=Art.group(scene,x,y,-n),g=new B(),pl={i,x,z:-n,y,r,kind,move,speed,root,age:0,fall:0};platforms.push(pl);
   let danger=kind==='break';
   Art.island(g,0,0,0,r,r,r*1.24,1,danger?0xe97749:p.grass[0]);
   if(!danger){
     let side=i%2?-1:1;
     Art.meadow(g,0,0,0,r,r,r*91,Math.floor(r*7),(a,z,d)=>d>.5||Math.abs(a)>1.4,.94);
     if(kind==='flag'||kind==='start'||kind==='end'){
       rails(g,r,-side);Art.tree(g,side*r*.74,0,-.78,kind==='start'?1.08:.76,p.tree[0],true);
       if(kind==='end')Art.mill(root,anim,-2.59,0,-2.77,1.07,.23);
       if(kind==='start'){sign(g,-2,-1.85);Art.pine(g,r*.52,0,2.63,.86,p.tree[3])}
       if(kind==='flag'){flag(g,-1.39,-.51);add(pl,'heart',1.11,.77,-.48)}
     }else if(!move&&kind!=='spring'){
       for(let j=0;j<3;j++)Art.pine(g,side*(r*.72+Art.rr(-.22,.22)),0,Art.rr(-.87,.87),Art.rr(.38,.72),p.tree[j===0?3:2])
     }
   }else{
    g.ring(0,.026,0,r*.84,.056,0xffcc5b,horizontal);
    for(let j=0;j<8;j++){let u=TAU*j/8;g.box(sin(u)*r*.81,.042,cos(u)*r*.81,.125,.04,.53,0xaa3029,[0,u,0])}
    g.box(0,.035,0,.32,.057,1.09,0xfff1ab);g.box(0,.035,.92,.33,.06,.31,0xfff1ab);
   }
   if(move){
    for(let j of [-1,1])for(let k of [-1,1])g.box(j*(r*.63),.027,k*.179,.17,.05,.54,0xfff2ca,[0,-j*k*.863,0])
   }
   if(kind==='spring')pad(g);
   if(!danger)scatter(g,r,w,i%2?-1:1,kind);
   g.mesh(root,land);
   if(kind==='portal'||kind==='end'){
    let gate=beacon(root,kind);gate.pl=pl;gates.push(gate);if(kind==='portal'){gate.root.position.set(r*.593,.01,0);gate.root.scale.setScalar(.766)}
   }
   if(kind==='enemy'){
    let obj=monster.clone();root.add(obj);let shade=Art.shadow(.71);root.add(shade);
    foes.push({pl,obj,shade,phase:i*.3,dead:false});
   }
   if(kind==='portal'||(kind==='flag'&&i>5))add(pl,'wing',kind==='portal'?-.99:0,1.03,kind==='portal'?0:-1.5);
   if(kind==='star'||kind==='heart')add(pl,kind,0,kind==='star'?1.04:.76,0);
   // Collectible arcs visibly connect the safe takeoff and landing areas.
   if(i===0)add(pl,'coin',0,.68,-2.38);
   if(i<route.length-1){
    let [nx,nn,ny,nr]=route[i+1];
    for(let j=0;j<3;j++){
      let f=.5+(j-1)*.178;
      add(pl,'coin',(nx-x)*f,.72+(ny-y)*f+(kind==='spring'?3.67:1.39)*sin(f*PI),-(nn-n)*f)
    }
   }
 }
 env.platforms=platforms;env.foes=foes;env.items=items;env.gates=gates;env.length=length;
 env.update=(t,dt)=>{
   for(let pl of platforms){
    let u=pl.root.position;pl.dx=0;
    if(pl.move){let prev=u.x;u.x=pl.x+pl.move*sin(t*pl.speed+pl.i);pl.dx=u.x-prev}
    if(pl.fall>0){
      pl.fall+=dt;u.x=pl.x+(pl.fall<1.35?.084*sin(pl.fall*32):0);
      u.y=pl.y-min(13,15*max(0,pl.fall-1.36)**2);
      if(pl.fall>4.1){u.y=pl.y;pl.fall=0}
    }
   }
   for(let it of items){
    if(it.hit)continue;
    const o=it.obj;o.rotation.y=it.type==='star'||it.type==='wing'?.53*sin(t*2.4):t*2.8+it.z*.61;o.position.y=it.y+.114*sin(t*3+it.z);
   }
   for(let f of foes){
    if(f.dead)continue;
    let u=t*1.64+f.phase;f.obj.position.set(1.53*sin(u),.066+.105*abs(sin(u*3.4)),.16);f.obj.rotation.y=.66*cos(u);
    f.shade.position.set(f.obj.position.x,.03,.15)
   }
   for(let gate of gates)gate.m.uniforms.time.value=t;
 };
 return env
}
return {create,levels,names,halo}
})();
