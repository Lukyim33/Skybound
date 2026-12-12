/* Wind Isles • original landscape and prop geometry */
const Art=(()=>{
const T=THREE, PI=Math.PI, TAU=2*PI, {sin,cos,max,min,pow,sqrt}=Math;
const palettes=[
 {sky:[0x1267de,0x30b3fd,0xfff6d5,0x3daddf],fog:0x8ad6ff, grass:[0x82dc3d,0xb8ed4a,0x3cab3c,0x187645], tree:[0xff758a,0xffb43d,0x67c844,0x29a781],rock:[0x9a6852,0xbe8963,0xd6a677,0x825855,0x694e52], roof:0x21739b, sun:0xffedc7, ground:0xffe097},
 {sky:[0x8264d6,0xff988a,0xffe295,0xd68785],fog:0xffbb8e, grass:[0xf2a232,0xffdb71,0xd86632,0xaf453e],tree:[0xf53638,0xff7031,0xffc13b,0xac4050],rock:[0xb95e53,0xbf785b,0xf39857,0x844259,0x593b57],roof:0xa5344b,sun:0xffddae, ground:0xffc67c},
 {sky:[0x101943,0x35358e,0x9e77df,0x1b2463],fog:0x635ab2,grass:[0x419eae,0x64dfd0,0x327d99,0x384387],tree:[0xdb6fff,0x7c85ff,0x41e4e6,0x4753ad],rock:[0x4d4a84,0x8265a4,0x928fd1,0x433767,0x2c315f],roof:0x706deb,sun:0xedccff,ground:0xbecbff}
];
let seed=8204,p=palettes[0],wi=0;
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const rr=(a,b)=>a+(b-a)*rand(),pick=a=>a[Math.floor(rand()*a.length)],col=(c,f=1)=>new T.Color(c).multiplyScalar(f);
const V=(x,y,z)=>new T.Vector3(x,y,z),ident=new T.Quaternion(),up=V(0,1,0);
const geo=new Map();
function cached(id,gen){if(!geo.has(id))geo.set(id,gen());return geo.get(id)}
const boxG=new T.BoxGeometry(1,1,1);
function orbG(n){return cached('o'+n,()=>new T.SphereGeometry(1,n,max(4,Math.round(n*.65))))}
function cylG(n,r){return cached('c'+n+','+r,()=>new T.CylinderGeometry(r,1,1,n))}
const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),flat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const M=new T.Matrix4(),N=new T.Matrix3(),a=V(),b=V(),d=V(),q=new T.Quaternion(),color=new T.Color();
class Batch{
 constructor(){this.v=[];this.c=[];this.n=[];this.i=[]}
 geom(g,x,y,z,sx,sy,sz,c,rot=null,shade=0){
  let {position:v,normal:n}=g.attributes,count=this.v.length/3;
  color.set(c);M.compose(a.set(x,y,z),rot?(rot.isQuaternion?rot:q.setFromEuler(new T.Euler(...rot))):ident,b.set(sx,sy,sz));N.getNormalMatrix(M);
  for(let k=0;k<v.count;k++){
    a.fromBufferAttribute(v,k).applyMatrix4(M);b.fromBufferAttribute(n,k).applyMatrix3(N).normalize();
    let s=1+b.y*shade;
    this.v.push(a.x,a.y,a.z);this.n.push(b.x,b.y,b.z);this.c.push(color.r*s,color.g*s,color.b*s);
  }
  if(g.index){for(let k of g.index.array)this.i.push(count+k)}
  else for(let k=0;k<v.count;k++)this.i.push(count+k)
 }
 orb(x,y,z,rx,ry,rz,c,n=10,r=null,s=.14){this.geom(orbG(n),x,y,z,rx,ry,rz,c,r,s)}
 box(x,y,z,w,h,l,c,r){this.geom(boxG,x,y,z,w,h,l,c,r)}
 cyl(x,y,z,bot,top,h,c,n=14,r){this.geom(cylG(n,top/bot),x,y,z,bot,h,bot,c,r)}
 rod(A,B,r,c,r2=r,n=8){let v=V().subVectors(B,A);this.cyl((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,r,r2,v.length(),c,n,q.setFromUnitVectors(up,v.normalize()))}
 ring(x,y,z,r,w,c,rot=null,n=36){this.geom(cached('r'+r+','+w+','+n,()=>new T.TorusGeometry(r,w,7,n)),x,y,z,1,1,1,c,rot)}
 face(A,B,C,ca,cb=ca,cc=ca){
   let i=this.v.length/3;
   a.subVectors(B,A).cross(b.subVectors(C,A)).normalize();
   if(a.y<0){a.negate();this.i.push(i,i+2,i+1)}else this.i.push(i,i+1,i+2);
   for(let v of [A,B,C]){this.v.push(v.x,v.y,v.z);this.n.push(a.x,a.y,a.z)}
   for(let c of [ca,cb,cc]){color.set(c);this.c.push(color.r,color.g,color.b)}
 }
 mesh(parent,material=mat,shadows=true){
   let g=new T.BufferGeometry();
   for(let [k,v] of [['position',this.v],['normal',this.n],['color',this.c]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));
   g.setIndex(this.i);let o=new T.Mesh(g,material);o.castShadow=shadows;o.receiveShadow=shadows;
   parent?.add(o);return o
 }
}
function group(parent,x=0,y=0,z=0){let o=new T.Group();o.position.set(x,y,z);parent?.add(o);return o}
function setup(index,s){wi=index;p=palettes[wi];seed=s||81293;return p}
function sky(scene,anim,menu){
 let sm=new T.ShaderMaterial({uniforms:{t:{value:0},shift:{value:menu?0:.215},night:{value:wi==2?1:0},topC:{value:col(p.sky[0])},midC:{value:col(p.sky[1])},lightC:{value:col(p.sky[2])},lowC:{value:col(p.sky[3])}},side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:`varying vec3 v;uniform vec3 topC,midC,lightC,lowC;uniform float t,night,shift;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){
 vec3 dir=normalize(v);float h=dir.y+shift;
 vec3 c=mix(lightC,midC,smoothstep(-.16,.19,h));c=mix(c,topC,smoothstep(.04,.39,h));
 c=mix(c,lowC,smoothstep(.03,.56,-h));
 float sun=max(dot(dir,normalize(vec3(-.49,.34,-1.))),0.);
 c+=vec3(1.,.74,.43)*(.16*pow(sun,9.)+.5*pow(sun,80.)+1.6*pow(sun,960.));
 if(night>.5){vec2 st=dir.xy*290.;float r=hash(floor(st));float f=smoothstep(.2,.0,length(fract(st)-.5));c+=step(.986,r)*f*(.6+.4*sin(r*550.+t*2.));
 float wave=h-.152-.065*sin(5.6*dir.x+t*.16)-.04*cos(11.*dir.x+t*.27);
 c+=vec3(.05,.81,.56)*smoothstep(-.14,-.02,wave)*exp(-abs(wave)*16.)*(.31+.16*sin(40.*dir.x+t*.4));}
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`});
 let dome=new T.Mesh(new T.SphereGeometry(120,40,18),sm);scene.add(dome);dome.renderOrder=-10;dome.frustumCulled=false;
 anim.push((t,dt,camera)=>{dome.position.copy(camera.position);sm.uniforms.t.value=t});
 let clouds=new Batch(),tiny=new Batch();
 function puff(x,y,z,s,kind){
  let pal=wi==0?[0x90c4e9,menu?0xfffefa:0xe9faff]:wi==1?[0xe8a1af,0xfff1ca]:[0x363c82,0x847ac2];
  let n=kind?10:6;
  for(let i=0;i<n;i++){
   let w=rr(.25,.74)*s, dx=rr(-1,1)*s,dy=(1-Math.abs(dx/s))*.42*s;
   let start=clouds.c.length;
   clouds.orb(x+dx,y+dy*rr(.2,1),z+rr(-s*.3,s*.3),w*1.25,w*(kind?.86:.6),w,pal[1],kind?12:8);
   for(let j=start;j<clouds.c.length;j+=3){
     let f=T.MathUtils.smoothstep((clouds.v[j+1]-y)/s,-.39,.28);
     color.set(pal[0]).lerp(aColor.set(pal[1]),f);clouds.c[j]=color.r;clouds.c[j+1]=color.g;clouds.c[j+2]=color.b;
   }
  }
 }
 let aColor=new T.Color();
 for(let i=0;i<25;i++){let u=i/25*TAU;puff(sin(u)*66,rr(-11,-3)-(menu?0:21),cos(u)*66,rr(6,12),true)}
 for(let i=0;i<74;i++){let u=i*2.4,r=rr(6,76);puff(sin(u)*r,rr(-31,-19),cos(u)*r,rr(4,10),false)}
 for(let i=0;i<16;i++){
  let u=rr(-1.2,1.2);puff(sin(u)*78,rr(7,26),-cos(u)*78,rr(1.4,4),false)
 }
 let m=clouds.mesh(scene,new T.MeshBasicMaterial({vertexColors:true,fog:false}),false);m.frustumCulled=false;
 anim.push((t,dt,c)=>m.position.set(c.position.x+sin(t*.038)*3,c.position.y*.52,c.position.z));
}
function island(g,x,y,z,rx,rz,h,detail=1,cap=p.grass[0]){
 // Tapered, stratified rock and a rolled turf edge.
 let n=detail?32:18;
 function ring(scale,yy,noise,dy){
  let out=[];for(let i=0;i<n;i++){let u=i*TAU/n,r=scale+rr(-noise,noise);out.push(V(x+sin(u)*rx*r,y+yy+rr(-dy,dy),z+cos(u)*rz*r))}
  return out;
 }
 let top=ring(.957,0,0,0),edge=ring(1,-.14,.012,.02),turf=ring(.991,-min(h*.26,.46),.027,.09);
 let base=ring(.92,-h*.32,.06,h*.08),lower=ring(.67,-h*.67,.12,h*.14),tip=ring(.24,-h*.9,.16,h*.11);
 let ctr=V(x,y,z);
 for(let i=0;i<n;i++){
  let j=(i+1)%n;
  g.face(ctr,top[i],top[j],cap);
  function strip(upper,lower,c,c2=c){g.face(upper[i],lower[i],lower[j],c,c2,c2);g.face(upper[i],lower[j],upper[j],c,c2,c)}
  strip(top,edge,cap,p.grass[0]);strip(edge,turf,p.grass[0],pick([p.grass[2],p.grass[3]]));
  let c=pick(p.rock.slice(0,3));strip(turf,base,col(c,.68),c);strip(base,lower,c,pick(p.rock));strip(lower,tip,p.rock[3],p.rock[4]);g.face(tip[i],V(x,y-h,z),tip[j],p.rock[4]);
  if(detail&&rand()<.44){
    let k=rr(.17,.44);g.orb(turf[i].x,turf[i].y+.075,turf[i].z,k,k*.66,k,pick(p.grass.slice(0,3)),7);
    if(rand()<.32){let l=rr(.55,1.86);
    for(let m=0;m<l;m+=.17)g.orb(turf[i].x+.04*sin(m*6),turf[i].y-m,turf[i].z+.05,.12,.16,.115,pick([p.grass[2],p.grass[3]]),5)}
  }
 }
}
function tree(g,x,y,z,s,c=pick(p.tree),detail=true){
 let bark=0x86462f;
 g.rod(V(x,y-.05,z),V(x+.1*s,y+1.5*s,z),.166*s,bark,.093*s);
 let branches=[[0,1.88,0,.87],[-.59,1.45,0,.7],[.56,1.54,.14,.61],[.1,1.4,-.44,.7],[.04,1.58,.43,.55]];
 for(let [dx,dy,dz,m] of branches){
   let X=x+s*dx,Y=y+s*dy,Z=z+s*dz;
   g.rod(V(x+s*.06,y+.67*s,z),V(X,Y,Z),.091*s,bark,.047*s);
   let tint=col(c,rr(.8,1.14));g.orb(X,Y,Z,m*s,m*s*.87,m*s,tint,detail?12:7,null,.27);
   if(detail)for(let i=0;i<10;i++){
    let u=rr(0,TAU),e=rr(-.38,1.4),r=rr(.14,.34)*s;
    let a=X+s*m*.85*sin(u)*cos(e),b=Y+s*m*.77*sin(e),d=Z+s*m*.86*cos(u)*cos(e);
    g.orb(a,b,d,r,r*.84,r,col(tint,rr(.8,1.28)),7);
    if(i%2==0)g.orb(a,b+r*.76,d,.085*s,.045*s,.1*s,col(c,1.75),5);
   }
 }
 if(detail)for(let i=0;i<5;i++){let a=TAU*i/5;g.rod(V(x,y+.22*s,z),V(x+.32*s*sin(a),y,z+.32*s*cos(a)),.106*s,bark,.045*s)}
}
function pine(g,x,y,z,s,c=pick(p.tree)){
 g.cyl(x,y+s*.35,z,.105*s,.09*s,.7*s,0x80433b,7);
 for(let i=0;i<3;i++){
  let r=s*(.75-.13*i);g.cyl(x,y+s*(.86+i*.46),z,r,.042*s,1.14*s,col(c,.76+i*.16),9);
 }
}
function meadow(g,x,y,z,rx,rz,count,flowers=0,filter=()=>true,sc=1){
 let cols=[p.grass[1],p.grass[2],p.grass[1],col(p.grass[1],1.27),p.grass[0]];
 for(let i=0;i<count;i++){
   let r=sqrt(rand())*.948,u=rr(0,TAU),X=x+rx*r*sin(u),Z=z+rz*r*cos(u);
   if(!filter(X,Z,r))continue;
   let h=rr(.04,.22)*sc,w=h*.21;
   for(let j=-1;j<=1;j++){
    let dx=j*h*.32,clr=pick(cols);g.face(V(X+dx-w,y,Z),V(X+dx*1.95+h*.15,y+h*rr(.57,1.12),Z+h*rr(-.33,.28)),V(X+dx+w,y,Z),p.grass[0],clr,p.grass[0]);
   }
   if(rand()<.24){let a=.06*sc;g.face(V(X-a,y+.009,Z),V(X+a,y+.009,Z-.06),V(X+a*.66,y+.009,Z+.06),pick(cols))}
 }
 let petals=wi===2?[0xeeadff,0xffeac4,0x89fff1]:[0xfffdf3,0xfff6d9,0xffb51a,0xff642e,0xff86a2];
 for(let i=0;i<flowers;i++){
  let r=sqrt(rand())*.915,u=rr(0,TAU),X=x+rx*r*sin(u),Z=z+rz*r*cos(u);
  if(!filter(X,Z,r))continue;
  let h=rr(.115,.32)*sc,c=pick(petals),s=rr(.035,.067)*sc;
  g.rod(V(X,y,Z),V(X,y+h,Z),.012*sc,p.grass[3],.01*sc,4);
  g.orb(X-.042*sc,y+.4*h,Z,.08*sc,.022*sc,.033*sc,0x49a835,5,[0,0,-.5]);
  for(let j=0;j<5;j++){let v=j*TAU/5;
   g.orb(X+s*cos(v),y+h+s*sin(v)*.77,Z-s*sin(v)*.6,s*.87,s*.8,s*.8,c,5)}
  g.orb(X,y+h+s*.33,Z+s*.59,s*.82,s*.82,s*.82,0xffa000,6);
 }
}
function mill(parent,anim,x,y,z,s,rot=-.3){
 let m=group(parent,x,y,z);m.scale.setScalar(s);m.rotation.y=rot;
 let g=new Batch(),brown=0x873f2e,cream=0xffedc6,wood=0xd58647;
 g.cyl(0,1.55,0,1.02,.68,3.1,cream,24);
 for(let [y,r,h,c] of [[.15,1.08,.3,0xb5754b],[.42,1.02,.09,brown],[1.91,.95,.15,brown],[2.05,.89,.08,wood],[2.91,.83,.17,brown],[3.04,1.01,.12,wood]])g.cyl(0,y,0,r,r,h,c,24);
 for(let i=0;i<12;i++){
  let u=i*TAU/12;
  g.box(sin(u)*.8,2.46,cos(u)*.8,.081,1.04,.092,brown,[0,u,0]);
  if(i%2===1){g.box(sin(u)*.934,1.28,cos(u)*.934,.31,.52,.07,brown,[0,u,0]);g.box(sin(u)*.975,1.28,cos(u)*.975,.21,.405,.06,0x216588,[0,u,0]);g.box(sin(u)*1.01,1.28,cos(u)*1.01,.031,.42,.055,cream,[0,u,0])}
 }
 g.box(0,.67,1.02,.62,1.2,.12,brown);g.orb(0,1.23,1,.31,.32,.08,brown);
 for(let i=0;i<5;i++)g.box((i-2)*.105,.69,1.095,.091,1.08,.035,wood);
 g.orb(.17,.71,1.149,.068,.068,.06,0xffcc38);
 for(let i=0;i<5;i++){let r=1.14-i*.212;g.cyl(0,3.235+i*.19,0,r,r*.78-.03,.26,col(p.roof,1+i*.12),20)}
 g.orb(0,4.2,0,.147,.18,.147,0xffc21e);g.cyl(0,4.56,0,.034,.03,.75,brown,7);g.face(V(0,4.91,0),V(.95,4.7,0),V(0,4.49,0),0xf74436);
 g.mesh(m);
 let b=new Batch(),fabric=0xfff7d4;
 for(let i=0;i<4;i++){
   let u=i*PI/2;function bar(dx,dy,z,w,h,l,c){b.box(dx*cos(u)-dy*sin(u),dy*cos(u)+dx*sin(u),z,w,h,l,c,[0,0,u])}
   bar(0,1.29,0,.103,2.58,.106,brown);
   bar(.273,1.62,0,.45,1.84,.054,fabric);
   bar(.273,2.38,.031,.45,.12,.026,0xea5632);
   bar(.514,1.62,0,.042,1.9,.087,brown);
   for(let k=0;k<6;k++)bar(.276,.71+k*.37,.043,.57,.032,.038,wood);
 }
 b.orb(0,0,0,.3,.3,.24,brown);b.orb(0,0,.18,.19,.19,.13,0xffbd30);
 let sails=b.mesh(m);sails.position.set(0,2.73,1.23);anim.push(t=>sails.rotation.z=t*.32+.44);
}
function balloon(g,x,y,z,s,c=0xff5339){
 let cream=0xfff2ca;
 for(let i=0;i<12;i++){
  let u=i*TAU/12;g.orb(x+s*.6*sin(u),y,z+s*.6*cos(u),s*.31,s*1.02,s*.389,i%2?cream:c,10,[0,u,0]);
  if(i%3===0)g.rod(V(x+.49*s*sin(u),y-.65*s,z+.49*s*cos(u)),V(x+.19*s*sin(u),y-s*1.59,z+.19*s*cos(u)),.019*s,0x733646)
 }
 g.orb(x,y+.08*s,z,s*.69,s,s*.69,c);g.cyl(x,y-.88*s,z,.31*s,.69*s,.45*s,c);
 g.cyl(x,y-1.61*s,z,.19*s,.25*s,.32*s,0x8d4728,10);g.cyl(x,y-1.47*s,z,.26*s,.26*s,.075*s,0xffb633,10)
}

function waterfall(parent,anim,x,y,z,w,h){
 let g=new Batch();
 for(let i=0;i<15;i++){
  let X=x+w*(i/14-.5),Z=z+rr(-.053,.053),r=w*.055;
  g.orb(X,y-.2,Z,r,.27,.34,pick([0x84fafb,0xc0ffff,0x6ae4fe]),8);
  g.box(X,y-h*.5-.18,Z+.22,r*1.8,h,.13,pick([0x54cffc,0x24b2fa,0x85efff,0x46dcff]));
 }
 g.mesh(parent,flat,false);
 let drops=new Batch();for(let i=0;i<32;i++)drops.box(rr(-w*.5,w*.5),rr(-h,0),rr(.34,.48),rr(.013,.045),rr(.08,.72),.023,0xe0ffff);
 const d=drops.mesh(parent,flat,false);d.position.set(x,y,z);
 let a=d.geometry.attributes.position,orig=a.array.slice();anim.push(t=>{for(let i=0;i<a.count;i+=24){let dy=-(t*3.2-orig[i*3+1]+h)%h-orig[i*3+1];for(let j=i;j<i+24;j++)a.setY(j,orig[j*3+1]+dy)}a.needsUpdate=true});
}
function farIsles(parent,anim,menu=false,length=0){
 let g=new Batch();
 let count=menu?16:Math.ceil(length/9)+8;
 for(let i=0;i<count;i++){
   let x=(i%2?1:-1)*rr(22,45),z=rr(-length-16,3),r=rr(1.7,5.6),y=rr(-12,2);
   if(menu){x=rr(-44,44);z=rr(-62,-35);y=rr(-10,3.3);if(Math.abs(x)<7)y-=5}
   island(g,x,y,z,r,r*.82,r*1.36,0);
   for(let j=0;j<6;j++)pine(g,x+rr(-r*.61,r*.61),y,z+rr(-.4,.4)*r,r*rr(.17,.53));
   if(i%6===1)mill(parent,anim,x,y,z+r*.3,r*.24,rr(-.6,.6));
   if(!menu&&i%5===2)waterfall(parent,anim,x,y,z+r*.82,r*.38,16);
 }
 g.mesh(parent,mat,false);
 let b=new Batch();
 if(menu){balloon(b,5.12,3.3,-11,.76);balloon(b,-6,5.24,-20,.66,0x25b9bc);balloon(b,8.81,2.71,-16,.55,0xff8122)}
 else for(let i=0;i<9;i++)balloon(b,(i%2?-1:1)*rr(10,25),rr(2,11),-length*.142*i,rr(.65,1.9),pick([0xff752e,0xf94746,0x27c4db]));
 let obj=b.mesh(parent,mat,false);
 anim.push(t=>{obj.position.y=sin(t*.67)*.24;obj.position.x=sin(t*.3)*.5});
 let birds=new Batch();
 for(let i=0;i<(menu?11:26);i++){
   let x=rr(-12,11),y=rr(2,5.2),z=rr(-14-length,-10);if(!menu){x=(i%2?1:-1)*(17+i%6);y+=4}
   for(let s of [-1,1])birds.face(V(x,y,z),V(x+s*.26,y+.088,z),V(x,y-.07,z+.088),0x345372);
 }
 let flock=birds.mesh(parent,flat,false);anim.push(t=>{flock.position.x=sin(t*.16)*6;flock.position.y=sin(t*.69)*.34})
}
function motes(scene,anim,menu){
 let pts=[],sz=menu?6:14;
 for(let i=0;i<(menu?58:150);i++)pts.push(rr(-sz,sz),rr(-.3,menu?4.5:9),rr(-sz,menu?1:sz));
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 let m=new T.PointsMaterial({size:menu?.023:.057,color:wi==2?0xbdfff9:0xfff8b2,transparent:true,opacity:.86,depthWrite:false});
 let o=new T.Points(g,m);scene.add(o);anim.push((t,dt,c)=>{
  if(!menu){o.position.z=c.position.z-10;o.position.y=c.position.y-7}
  o.position.x=sin(t*.38)*.64;o.position.y+=menu?0:sin(t*.6)*.26;
  if(menu)o.position.y=sin(t*.6)*.18;
  m.opacity=.63+.21*sin(t*2);
 })
}
function base(world,menu=false){
 setup(world,world*878+1578);
 let scene=new T.Scene(),anim=[];
 scene.fog=new T.FogExp2(p.fog,menu?.032:.033);
 scene.add(new T.HemisphereLight(wi===2?0xd0e7ff:0xf1f8ff,wi===2?0xc090fd:0xffdddb,wi===2?1.78:1.94));
 let light=new T.DirectionalLight(wi? p.sun:0xffedcf,wi===2?1.68:2.15);
 light.castShadow=true;light.position.set(-7,12,6);
 let lim=menu?6:13;
 Object.assign(light.shadow.camera,{left:-lim,right:lim,bottom:-lim,top:lim,near:.1,far:44});light.shadow.camera.updateProjectionMatrix();
 light.shadow.mapSize.set(1024,1024);light.shadow.bias=-.00038;light.shadow.normalBias=.019;
 scene.add(light,light.target);sky(scene,anim,menu);motes(scene,anim,menu);
 return {scene,light,anim}
}
function title(){
 let env=base(0,true),{scene,anim}=env;
 farIsles(scene,anim,true);
 let g=new Batch();
 island(g,1.51,-.08,-14.6,4.1,3.62,7.3);
 mill(scene,anim,1.32,-.09,-14.65,1.02,-.31);
 tree(g,-1.02,-.08,-14,.8,0xfa768d);tree(g,3.19,-.08,-14,.96,0xff8496);
 pine(g,4.44,-.08,-14,1.46,0x2b9d7e);pine(g,-1.42,-.08,-15,1.35,0x38a881);
 waterfall(scene,anim,1.21,-.08,-11.13,.91,9);
 meadow(g,1.51,-.08,-14.6,4,3.3,305,8);
 island(g,-6,-1.28,-8.1,4.09,3.24,6.7);
 for(let i=0;i<7;i++)tree(g,rr(-8.9,-3.7),-1.28,rr(-9.3,-7),rr(.66,1.52),pick(p.tree),false);
 waterfall(scene,anim,-4.77,-1.28,-4.95,1.25,9);
 island(g,.21,-1.58,-6.81,1.17,1.1,2.4);pine(g,.45,-1.58,-6.97,.81,0x36bb87);pine(g,-.34,-1.58,-6.78,.56,0x74cd49);
 g.mesh(scene,mat,false);
 let fg=new Batch();
 island(fg,2.1,0,1.8,4.13,3.74,3.3);
 tree(fg,3.98,-.02,.35,1.4,0xff8990,true);
 for(let i=0;i<16;i++){let x=rr(1.86,3.52),s=rr(.17,.48);fg.orb(x,.06,-.89+rr(-.29,.09),s,s*1.04,s*.85,pick([0x54b53f,0x269459,0x9bd833]))}
 for(let i=0;i<30;i++){let x=rr(-1.54,.78),s=rr(.085,.245);fg.orb(x,-.02,-1.76+.124*(x-2.1)**2,s,s,s,pick([0x7cc93d,0x84c830,0xbde54d]))}
 meadow(fg,2.1,0,1.8,4.14,3.74,3000,174,(x,z,r)=>z<2.5&&x<3.1&&((x-1.12)**2+z**2>.54),1.03);
 meadow(fg,1.11,0,.23,1.24,1.45,284,13,(x,z)=>Math.abs(x-1.14)>.41||z>.46,.7);
 fg.mesh(scene);let rim=new T.DirectionalLight(0xfff1b1,1.68);rim.position.set(2,4,-7);scene.add(rim);
 return env
}
function shadow(r=.45){
 let g=new T.PlaneGeometry(r*2,r*2);
 let m=new T.ShaderMaterial({uniforms:{opacity:{value:.43}},transparent:true,depthWrite:false,
 vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 u;uniform float opacity;void main(){gl_FragColor=vec4(.13,.13,.22,(1.-smoothstep(.0,.51,distance(u,vec2(.5))))*opacity);}'});
 let o=new T.Mesh(g,m);o.rotation.x=-PI/2;return o
}
return {Batch,base,meadow,tree,pine,mill,farIsles,island,title,shadow,group,rand,rr,pick,V,col,mat,flat,palettes,waterfall};
})();
