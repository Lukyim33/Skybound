'use strict';
const Game=(()=>{
const T=THREE,$=id=>document.getElementById(id), {abs,cos,sin,hypot,max,min,PI}=Math;
const clamp=(x,a,b)=>max(a,min(b,x)),near=(a,b,t)=>Math.abs(a-b)<=t?b:a+Math.sign(b-a)*t;
const icon=(s,cls='')=>'<svg class="'+cls+'" aria-hidden="true"><use href="#i-'+s+'"/></svg>';
document.querySelectorAll('i[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i));
const btn=(action,label,which='',style='cta')=>'<button class="'+style+'" data-action="'+action+'">'+(which?icon(which):'')+label+'</button>';
const close=()=>'<button class="round" aria-label="关闭" data-action="back">'+icon('close')+'</button>';
const score=n=>'<div class="score">'+[1,2,3].map(k=>icon('star',k>n?'empty':'')).join('')+'</div>';
const saveKey='skybound-flight-v1';
let records={levels:[null,null,null],muted:false};
try{const prev=JSON.parse(localStorage.getItem(saveKey));if(prev?.levels?.length===3)records=prev}catch{}
function save(){try{localStorage.setItem(saveKey,JSON.stringify(records))}catch{}}
function clock(sec){return Math.floor(sec/60)+':'+String(Math.floor(sec%60)).padStart(2,'0')}
let renderer,camera,hero,heroPlay,heroTitle,shadow,env,mode='menu',dialog='',world=0,changing=false;
let p,stage,run,bubble,aura,age=0,gameTime=0,spawn,hintTime=0,notifyTime=0,injured=0,fx=[],fxGeo,fxMats=[];
let keys={},stickX=0,stickY=0,touch=matchMedia('(pointer:coarse)').matches;
const keymap={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'jump',KeyZ:'jump',ShiftLeft:'dash',ShiftRight:'dash',KeyX:'dash'};
const clearInput=()=>{keys={};stickX=stickY=0;$('stick').firstElementChild.style.transform=''};
const sfx=n=>music.play(n);
function sound(){music.mute(records.muted);$('sound').innerHTML=icon(records.muted?'mute':'sound');$('sound').title=(records.muted?'开启声音':'静音')+'（M）'}
function updateMusic(){music.scene(dialog==='win'?'win':dialog?'pause':mode,world)}
function toast(s,time=2.1){$('notify').textContent=s;$('notify').hidden=!s;notifyTime=time}
function prompt(s){let el=$('prompt');el.hidden=!s;if(el.dataset.text!==s){el.innerHTML=s;el.dataset.text=s||''}$('guide').hidden=!!s||hintTime<=0}
function guide(){
 hintTime=mode==='game'?7:4.5;
 $('guide').innerHTML=touch?'左侧摇杆移动，连按两次跳跃可二段跳':mode==='game'?'<kbd>W A S D</kbd>移动　<kbd>空格</kbd>二段跳　<kbd>Shift</kbd>冲刺　<kbd>E</kbd>切换 2D':'<kbd>← →</kbd>移动　<kbd>空格</kbd>二段跳　<kbd>Shift</kbd>冲刺　穿过金门赢取星星';
 prompt('')
}
function ui(){
 const home=mode==='menu',pix=mode==='pixel';
 $('view').hidden=pix;$('pixel').hidden=!pix;$('home').hidden=!home;$('hud').hidden=home;
 $('pause').hidden=$('switch').hidden=home;$('help').hidden=$('full').hidden=!home;
 $('touch').hidden=home||!touch;$('switch').lastElementChild.textContent=pix?'3D':'2D';
 $('switch').title=(pix?'返回 3D 世界':'进入像素小关卡')+'（E）';
 if(!home){
  $('loc').textContent=pix?'像素秘境 0'+(world+1):'0'+(world+1)+'  '+Worlds.names[world];
  guide();stats()
 }
}
function stats(){
 $('money').textContent=String(run.coins).padStart(2,'0');$('stars').textContent=run.stars+' / 3';
 $('hp').innerHTML=[1,2,3].map(n=>icon('heart',n>run.hp?'lost':'')).join('');
}
function panel(type,html){
 dialog=type;clearInput();$('modal').hidden=!type;$('panel').innerHTML=html||'';
 if(type){$('panel').scrollTop=0;$('panel').querySelector('button.gold')?.focus({preventScroll:true})}
 updateMusic()
}
function help(){
 panel('help',close()+'<h1>冒险指南</h1><p class="intro">沿星币飞越空岛，收集任意 <b>2 颗星</b>，穿过金色星门。<br>空岛藏着两颗星，像素秘境终点还有一颗。</p><div class="keys">'+
 [['<kbd>W A S D</kbd> / <kbd>↑ ↓ ← →</kbd>','移动，向前飞奔'],['<kbd>空格</kbd> / <kbd>Z</kbd>','跳跃，空中再跳一次'],['<kbd>Shift</kbd> / <kbd>X</kbd>','冲刺，可撞飞小怪'],['<kbd>E</kbd>','切换 3D 空岛与 2D 秘境'],['<kbd>R</kbd>','回到最近的 3D 旗帜'],['<kbd>Esc</kbd> / <kbd>P</kbd>','暂停或继续'],['<kbd>F</kbd> / <kbd>M</kbd>','全屏 / 静音']].map(x=>'<div>'+x[0]+'</div><div>'+x[1]+'</div>').join('')+
 '</div><p class="intro" style="margin-top:1em">踩怪可弹起，每收集 20 枚星币恢复一颗心。<br>捡起风翼可吸附附近星币，并抵挡一次碰撞。<br>蓝色圆台能弹射，橙色危岛会在落脚后坍塌。</p>'+btn('back','知道了','','cta gold'))
}
function map(){
 panel('map',close()+'<h1>选择空岛</h1><div class="maps">'+Worlds.names.map((n,i)=>{
 let r=records.levels[i];
 return '<button class="level" data-action="level'+i+'"><img alt="" src="game/isle'+i+'.jpg"><b>0'+(i+1)+'　'+n+'</b>'+score(r?.stars||0)+'<small>'+(r?'最佳 '+clock(r.time)+'　星币 '+r.coins:['风车与初次飞跃','浮桥与落叶','极光下的试炼'][i])+'</small></button>'
 }).join('')+'</div>')
}
function pause(){
 if(dialog||mode==='menu'||changing)return;
 panel('pause',close()+'<h1>冒险暂停</h1><p>'+Worlds.names[world]+'　'+(mode==='pixel'?'2D 秘境':'3D 空岛')+'　'+clock(run.time)+'</p><div class="actions">'+btn('back','继续冒险','play','cta gold')+btn('help','游戏指南','help')+btn('restart','重新挑战','retry')+btn('menu','返回标题','home','plain')+'</div>')
}
function win(){
 let old=records.levels[world],time=run.time;
 records.levels[world]={stars:max(run.stars,old?.stars||0),coins:max(run.coins,old?.coins||0),time:min(time,old?.time||Infinity)};
 save();sfx('win');
 let last=world===2,total=records.levels.reduce((s,r)=>s+(r?.stars||0),0);
 panel('win','<div class="eyebrow">'+Worlds.names[world]+'　·　挑战成功</div><h1>'+(total===9?'九星飞行家':run.stars===3?'完美通关！':'顺利抵达！')+'</h1>'+score(run.stars)+'<p>星币 '+run.coins+'　用时 '+clock(time)+'　总星数 '+total+' / 9</p><div class="actions">'+btn(last?'map':'next',last?'选择空岛':'下一座空岛',last?'map':'play','cta gold')+btn('restart','再次挑战','retry')+btn('menu','返回标题','home','plain')+'</div>')
}
function hurt(){
 if(run.hp<=0)return;
 run.hp--;stats();injured=.52;sfx('hit');
 if(!run.hp)panel('out','<h1>稍作休息</h1><p>已获得的星星和星币会保留</p><div class="actions">'+btn('continue','从存档点继续','play','cta gold')+btn('restart','重新挑战','retry')+btn('menu','返回标题','home','plain')+'</div>')
}
function coin(){run.coins++;if(run.coins%20===0&&run.hp<3){run.hp++;sfx('heart');toast('收集 20 枚星币，恢复一颗心！')}else sfx('coin');stats()}
function earnStar(extra=false){
 run.stars++;stats();sfx('star');toast((extra?'像素秘境完成！':'获得风星！')+(run.stars===2?'  终点星门已开启':run.stars===3?'  三星集齐！':'  再找一颗开启星门'),2.7)
}
function fade(action){
 if(changing)return;
 clearInput();changing=true;$('curtain').style.opacity=1;
 setTimeout(()=>{
  try{toast('');action();draw(0);$('curtain').style.opacity=0}
  finally{changing=false}
 },188)
}
function release(){
 if(!env)return;
 hero.root.removeFromParent();shadow.removeFromParent();
 fx.forEach(f=>f.obj.removeFromParent());fx=[];
 let geos=new Set(),materials=new Set();
 env.scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material&&o.material!==Art.mat&&o.material!==Art.flat)materials.add(o.material)});
 geos.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());env.light.shadow.dispose();env=null;
}
function title(){
 release();mode='menu';world=0;hero=heroTitle;env=Art.title();
 env.scene.add(hero.root,shadow);hero.root.visible=true;hero.root.rotation.y=-.48;
 shadow.visible=true;shadow.scale.setScalar(1.39);stage=null;injured=0;
 size();ui();panel('')
}
function start(i){
 if(changing)return;
 fade(()=>{
  release();mode='game';world=i;gameTime=0;stage=null;
  hero=heroPlay;env=Worlds.create(i);env.scene.add(hero.root,shadow);
  run={wing:0,stars:0,coins:0,hp:3,time:0,bonus:false};spawn=0;injured=0;
  env.update(0,0);respawn();p.safe=0;panel('');ui();size();toast('收集 2 颗星，穿过终点金环',3.1)
 })
}
function switchMode(done=false){
 if(mode==='menu'||changing||dialog)return;
 sfx('portal');
 fade(()=>{
  if(mode==='game'){
    if(!stage)stage=new PixelStage($('pixel'),world,{hit:hurt,coin,sound:sfx,finish:()=>switchMode(true)});
    mode='pixel';ui();
    if(run.bonus)toast('星星已领取 · 可再次挑战',1.8)
  }else{
    mode='game';p.safe=max(.88,p.safe);ui();hintTime=0;prompt('');
    if(done){
      if(!run.bonus){run.bonus=true;earnStar(true);burst(p.x,p.y+1,p.z,0xffdf49,24,1.35)}else toast('已返回空岛');
      stage=null
    }else toast('已返回空岛 · 秘境进度已保留');
  }
  size();updateMusic()
 })
}
function back(){
 if(dialog==='help'&&mode!=='menu'){dialog='';pause()}
 else if(dialog==='map'&&mode!=='menu')fade(title);
 else if(dialog==='out'){run.hp=3;stats();panel('')}
 else if(dialog==='win'){if(world<2)start(world+1);else map()}
 else panel('')
}
function full(){
 let task=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
 task?.catch(()=>toast('浏览器未允许全屏'))
}
function action(id){
 if(changing)return;
 if(id==='start')start(0);
 else if(id==='pause')pause();
 else if(id==='menu')fade(title);
 else if(id==='switch')switchMode();
 else if(id==='help')help();
 else if(id==='map')map();
 else if(id==='back'||id==='continue')back();
 else if(id==='restart')start(world);
 else if(id==='next')start((world+1)%3);
 else if(id.startsWith('level'))start(+id.at(-1));
 else if(id==='sound'){records.muted=!records.muted;sound();save()}
 else if(id==='full')full()
}
function respawn(index=spawn){
 let pl=env.platforms[index],pos=pl.root.position;
 p={x:pos.x,y:pl.y,z:pos.z+(index===0?.6:1),dx:0,dz:0,vy:0,dir:PI,angle:PI,land:pl,coyote:.115,jumps:0,buffer:0,dash:0,cool:0,safe:1.35,airdash:true,camY:pl.y,camX:pos.x};
 hero.root.visible=true;shadow.scale.setScalar(1);moveCamera(0,true)
}
function burst(x,y,z,color,count=11,force=1){
 if(!fxMats[color])fxMats[color]=new T.MeshBasicMaterial({color});
 for(let i=0;i<count;i++){
  let obj=new T.Mesh(fxGeo,fxMats[color]);obj.position.set(x,y,z);env.scene.add(obj);
  let a=PI*2*i/count,r=force*(1.3+Math.random()*2.4);
  fx.push({obj,dx:sin(a)*r,dz:cos(a)*r,vy:(2+Math.random()*2)*force,life:.26+Math.random()*.29})
 }
}
function particles(dt){
 for(let i=fx.length-1;i>=0;i--){
  let f=fx[i],o=f.obj;f.life-=dt;f.vy-=12*dt;
  o.position.x+=f.dx*dt;o.position.z+=f.dz*dt;o.position.y+=f.vy*dt;
  o.scale.setScalar(f.life*.238);o.rotation.z+=dt*7;
  if(f.life<=0){o.removeFromParent();fx.splice(i,1)}
 }
}
function moveCamera(dt,snap=false){
 let aspect=camera.aspect,narrow=max(0,1.25-aspect),dist=7.35+narrow*3.8;
 let follow=1-Math.exp(-dt*6.4),h=p.land?p.y:p.camY+clamp(p.y-p.camY-.9,-.18,1.72);
 p.camY=snap?p.y:p.camY+follow*(h-p.camY);p.camX=snap?p.x:p.camX+(p.x-p.camX)*follow;
 camera.position.set(p.camX*.83,p.camY+5.84+narrow*2,p.z+dist);
 camera.lookAt(p.camX*.84,p.camY+.71,p.z-2.38);
 let sun=env.light;sun.target.position.set(p.x,p.y,p.z-3);sun.position.copy(sun.target.position).add(Art.V(-7,12,6));
}

function update3D(dt){
 gameTime+=dt;env.update(gameTime,dt);
 let x=((keys.right?1:0)-(keys.left?1:0))+stickX,z=((keys.down?1:0)-(keys.up?1:0))+stickY;
 let mag=hypot(x,z);if(mag>1){x/=mag;z/=mag}
 run.wing=max(0,run.wing-dt);
 if(p.land){p.x+=p.land.dx;p.coyote=.11;p.jumps=0;p.airdash=true}
 p.coyote-=dt;p.buffer-=dt;p.cool-=dt;p.safe-=dt;
 let prevY=p.y,old=p.land;
 if(keys.pressJump)p.buffer=.14;
 if(p.dash<=0&&mag>.05)p.dir=Math.atan2(x,z);
 if(p.buffer>0&&(p.coyote>0||p.jumps<2)){
  let second=p.coyote<=0;p.jumps=second?2:1;
  p.buffer=0;p.coyote=0;p.land=null;p.vy=second?9.51:10.4;
  sfx(second?'double':'jump');burst(p.x,p.y+.08,p.z,second?0xffe880:0xfffedd,second?9:6,.58)
 }
 if(keys.pressDash&&p.cool<=0&&p.airdash){
  p.dash=.163;p.cool=.77;p.airdash=false;p.vy=max(p.vy,0);sfx('dash');burst(p.x,p.y+.53,p.z,0x82fcff,14,.8)
 }
 if(p.dash>0){
  p.dx=sin(p.dir)*18.9;p.dz=cos(p.dir)*18.9;
  if(Math.random()<dt*43)burst(p.x,p.y+.64,p.z,0xc3ffff,1,.45)
 }else{
  let accel=(p.land?58:34)*dt;
  p.dx=near(p.dx,8.1*x,accel);p.dz=near(p.dz,8.1*z,accel)
 }
 let diff=p.dir-p.angle;p.angle+=Math.atan2(sin(diff),cos(diff))*(1-Math.exp(-dt*17));
 p.x+=p.dx*dt;p.z+=p.dz*dt;p.vy-=dt*(p.dash>0?5:27);p.y+=p.vy*dt;
 if(p.dash>0&&p.dash<=dt){p.dx*=.46;p.dz*=.46}
 p.dash-=dt;
 p.land=null;
 let floor=-Infinity,closest=null;
 for(let pl of env.platforms){
  let a=pl.root.position;
  let d=hypot(p.x-a.x,p.z-a.z);
  if(d>pl.r+.06)continue;
  if(a.y>floor&&a.y<=prevY+.08){floor=a.y;closest=pl}
 }
 if(closest&&p.y<=floor&&p.vy<=0&&prevY>=floor-.063&&closest.fall<1.36){
  p.land=closest;p.y=floor;p.vy=0;
  if(!old)burst(p.x,p.y+.04,p.z,0xfff3c9,6,.38);
  if(closest.kind==='flag'&&spawn<closest.i){
   spawn=closest.i;sfx('checkpoint');toast('已点亮存档旗');burst(p.x,p.y+.45,p.z,0x6fffd8,16)
  }
  if(closest.kind==='break'&&!closest.fall){closest.fall=dt;sfx('pop')}
  if(closest.kind==='spring'&&hypot(p.x-closest.x,p.z-closest.z)<1.41){
   p.land=null;p.jumps=1;p.coyote=0;p.vy=17.2;p.airdash=true;sfx('bounce');burst(p.x,p.y+.12,p.z,0x5fefff,20)
  }
 }
 shadow.visible=floor>-8;
 if(shadow.visible){
  shadow.position.set(p.x,floor+.038,p.z);shadow.material.uniforms.opacity.value=.32+.17/(1+abs(p.y-floor));
 }
 if(p.y<max(-4.7,p.camY-6.2)){
  sfx('fall');hurt();respawn();return
 }
 for(let it of env.items){
  if(it.hit)continue;
  let a=it.pl.root.position;
  if(run.wing>0&&it.type==='coin'&&hypot(p.x-it.x-a.x,p.z-it.z-a.z,p.y+.93-a.y-it.y)<3.76){
   it.x+=(p.x-it.x-a.x)*dt*12;it.z+=(p.z-it.z-a.z)*dt*12;it.y+=(p.y+.83-it.y-a.y)*dt*12;it.obj.position.set(it.x,it.y,it.z)
  }
  if(hypot(p.x-it.x-a.x,p.z-it.z-a.z)>(it.type==='coin'?.76:it.type==='wing'?1.08:.99)||abs(p.y+.87-(a.y+it.obj.position.y))>(it.type==='star'?1.43:1.07))continue;
  if(it.type==='heart'&&run.hp===3)continue;
  it.hit=true;it.obj.visible=false;
  if(it.type==='coin')coin();
  else if(it.type==='heart'){run.hp++;stats();sfx('heart');toast('恢复一颗心')}
  else if(it.type==='wing'){run.wing=12;sfx('glide');toast('风翼护盾 · 12 秒吸附星币，抵挡一次碰撞',2.6)}
  else earnStar();
  burst(it.x+a.x,it.y+a.y,it.z+a.z,it.type==='heart'?0xff5472:0xffd23c,it.type==='coin'?6:23,it.type==='coin'?.58:1.13)
 }
 for(let f of env.foes){
  if(f.dead)continue;
  let a=f.pl.root.position,b=f.obj.position;
  if(hypot(p.x-a.x-b.x,p.z-a.z-b.z)>.91||p.y>a.y+1.12||p.y<a.y-1)continue;
  if(p.dash>0||(prevY>a.y+.61&&p.vy<0)){
   f.dead=true;f.obj.visible=f.shade.visible=false;burst(a.x+b.x,a.y+.5,a.z,0xd796fa,16);sfx('stomp');
   if(p.dash<=0){p.land=null;p.vy=8.2;p.jumps=1;p.airdash=true}
   coin();coin();coin()
  }else if(p.safe<=0){
   p.safe=1.68;p.vy=6.3;p.land=null;p.jumps=1;if(run.wing>0){run.wing=0;sfx('pop');toast('风翼护盾挡住了撞击')}else hurt()
  }
 }
 let text='',portal=env.gates[0].pl,end=env.gates[1].pl,sw=touch?'点击右上角 2D':'<kbd>E</kbd>';
 if(hypot(p.x-portal.x,p.z-portal.z)<3.95&&!run.bonus)text=sw+' 进入像素秘境，赢取一颗星';
 if(p.land?.kind==='break')text='浮岛正在坍塌，快跳！';
 else if(p.land?.kind==='spring')text='踩上蓝色圆台，向前弹射';
 if(abs(p.z-end.z)<5.4){
  if(run.stars>=2){
   text='星门已开启，穿过金环！';
   if(hypot(p.x-end.x,p.z-end.z)<1.69&&abs(p.y-end.y)<2.35){win();return}
  }else{
   text=(!run.bonus?sw+' 可前往秘境夺星　':'')+(touch?'点此':'按 <kbd>B</kbd>')+' 返回错过的星星';
  }
 }
 prompt(text);
 moveCamera(dt)
}
function missingStar(){
 if(dialog||mode!=='game'||abs(p.z+env.length)>5.4||run.stars>=2)return;
 let missing=env.items.find(it=>it.type==='star'&&!it.hit);
 if(missing){respawn(missing.pl.i-1);toast('已返回星星附近')}
}
function size(){
 const W=innerWidth,H=innerHeight,r=W/H;
 renderer.setPixelRatio(min(devicePixelRatio,1.65,Math.sqrt(2200000/W/H)));
 renderer.setSize(W,H,false);camera.aspect=r;
 if(mode==='menu'){
  let mobile=r<=1,dist=5.3*(r>1?max(1,1.48/r):max(1,.444/r));
  camera.fov=mobile?54:35;camera.position.set(0,mobile?1.42:1.6,dist);camera.lookAt(0,mobile?2.04:1.2,0);
  let x=mobile?.08:clamp(.205*2*dist*r*Math.tan(35*PI/360),.87,1.85);
  hero.root.scale.setScalar(mobile?1.01:1);hero.root.position.set(x,0,0);shadow.position.set(x,.018,0);
 }else{camera.fov=55;if(mode==='game')moveCamera(0,true)}
 camera.updateProjectionMatrix()
}
function draw(dt){
 if(mode==='pixel'){stage.draw();return}
 let menu=mode==='menu',t=menu?age:gameTime;
 if(!menu){
  hero.root.position.set(p.x,p.y,p.z);hero.root.rotation.y=p.angle;
  hero.root.visible=true;
  bubble.visible=p.safe>0||run.wing>0;
  bubble.scale.setScalar(1+.027*sin(t*6));aura.visible=run.wing>0;
  for(const pl of env.platforms)pl.root.visible=p.z-pl.z<48&&p.z-pl.z>-10;
  const portal=env.gates[0];portal.root.scale.setScalar(.766*clamp(1+(p.z-portal.pl.z)*.42,.08,1));
 }
 hero.animate(t,dt,menu?{speed:0,grounded:true,vy:0,menu:true}:{speed:min(1,hypot(p.dx,p.dz)/8.1),grounded:!!p.land,dash:p.dash>0,vy:p.vy,win:dialog==='win'});
 for(let f of env.anim)f(t,dt,camera);
 renderer.render(env.scene,camera)
}
function step(dt){
 if(changing||dialog)return;
 age+=dt;
 if(notifyTime>0){notifyTime-=dt;if(notifyTime<=0)$('notify').hidden=true}
 if(mode==='menu')return;
 run.time+=dt;hintTime-=dt;
 if(hintTime<=0)$('guide').hidden=true;
 if(mode==='game'){
  update3D(dt);particles(dt)
 }else{
  stage.update(dt,{...keys,left:!!keys.left||stickX<-.22,right:!!keys.right||stickX>.22})
 }
 keys.pressJump=keys.pressDash=false;
}
function drawUI(dt){
 if(mode!=='menu'){
  let cd=mode==='pixel'?stage.f.cd:p.cool;
  $('meter').style.width=(clamp(mode==='pixel'?stage.f.x/(stage.end-60):-p.z/env.length,0,1)*100).toFixed(1)+'%';
  $('dash').style.opacity=cd>0?'1':'0';$('dash').firstElementChild.style.width=clamp(1-cd/(mode==='pixel'?.43:.77),0,1)*100+'%';
 }
 injured=max(0,injured-dt);$('flash').style.opacity=injured*1.6;
}
let last=0;
function frame(t){
 requestAnimationFrame(frame);
 if(document.hidden)return;
 let dt=min(.091,max(0,(t-last)/1000));last=t;
 if(!changing&&!dialog){
  let count=Math.ceil(dt*100);
  for(let i=0;i<count;i++)step(dt/count);
  draw(dt)
 }
 drawUI(dt)
}
function input(name,on){
 if(!name)return;
 if(on&&!keys[name]){
  if(name==='jump')keys.pressJump=true;
  if(name==='dash')keys.pressDash=true
 }
 keys[name]=on
}
function listen(){
 document.addEventListener('pointerdown',()=>music.unlock(),{capture:true});
 document.addEventListener('click',e=>{
  let b=e.target.closest('button');
  if(!b||b.id==='hop'||b.id==='rush')return;
  b.blur();sfx('click');action(b.dataset.action||b.id)
 });
 $('prompt').onclick=missingStar;
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  music.unlock();
  const code=e.code,k=keymap[code];
  if((code==='Enter'||code==='Space')&&e.target.tagName==='BUTTON'&&(dialog||mode==='menu'))return;
  if(k||code==='Escape'||code==='Enter')e.preventDefault();
  if(changing||e.repeat)return;
  if(code==='KeyF')return full();
  if(code==='KeyM')return action('sound');
  if(dialog){if(code==='Escape'||code==='KeyP')back();return}
  if(mode==='menu'){
    if(code==='Enter'||code==='Space')start(0);
    return
  }
  if(code==='Escape'||code==='KeyP')pause();
  else if(code==='KeyE')switchMode();
  else if(code==='KeyR'&&mode==='game'){respawn();toast('已返回存档点')}
  else if(code==='KeyB')missingStar();
  else input(k,true)
 });
 window.addEventListener('keyup',e=>input(keymap[e.code],false));
 window.addEventListener('resize',()=>{size();draw(0)});
 window.addEventListener('blur',()=>{clearInput();pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();last=performance.now()});
 for(let [id,k] of [['hop','jump'],['rush','dash']]){
  let el=$(id);el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);input(k,true);e.preventDefault()};el.onlostpointercapture=()=>input(k,false)
 }
 let stick=$('stick');
 function steer(e){
  let r=stick.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.36),y=(e.clientY-r.top-r.height/2)/(r.height*.36),l=max(1,hypot(x,y));
  stickX=abs(x/l)<.14?0:x/l;stickY=abs(y/l)<.14?0:y/l;
  stick.firstElementChild.style.transform='translate('+stickX*72+'%,'+stickY*72+'%)'
 }
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)};
 stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)};
 stick.onlostpointercapture=()=>{stickX=stickY=0;stick.firstElementChild.style.transform=''}
}
try{
 renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 camera=new T.PerspectiveCamera(35,1,.075,175);
 fxGeo=new T.OctahedronGeometry(1);heroPlay=createHero(true);heroTitle=createHero();
 bubble=new T.Mesh(new T.SphereGeometry(1.02,24,16),new T.ShaderMaterial({uniforms:{},transparent:true,depthWrite:false,vertexShader:'varying float f;void main(){vec3 n=normalize(normalMatrix*normal);vec4 v=modelViewMatrix*vec4(position,1.);f=1.-dot(normalize(-v.xyz),n);gl_Position=projectionMatrix*v;}',fragmentShader:'varying float f;void main(){gl_FragColor=vec4(.35,1.,.98,.78*pow(max(0.,f),3.));}'}));bubble.position.y=.86;heroPlay.root.add(bubble);
 aura=Worlds.halo(heroPlay.root,2.94,0x17cdff);aura.position.y=.78;aura.material.opacity=.32;shadow=Art.shadow(.69);
 sound();listen();title();draw(0);$('load').hidden=true;requestAnimationFrame(frame);
}catch(e){
 console.error(e);$('load').querySelector('p').textContent='无法启动 3D 场景，请用开启硬件加速的 Chrome 或 Edge 打开。'
}
})();
