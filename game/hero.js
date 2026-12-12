// Pip, a courier of the wind islands. Model coordinates are local to the feet.
(() => {
  'use strict';
  window.createHero = function createHero(compact=false) {
    const T=window.THREE, V=T.Vector3, C=T.Color;
    const {sin,cos,PI,abs,pow,min,max}=Math, TAU=2*PI;
    const clamp=x=>max(0,min(x,1));
    const smooth=x=>clamp(x)**2*(3-2*clamp(x));
    const resolution=(n,minimum=6)=>compact?max(minimum,Math.ceil(n*.48)):n;
    const red=0xe04c1b, fur=0xff771f, amber=0xffa038, cream=0xfff1d3;
    const dark=0x30192a, coffee=0x522638, hide=0x903e22, boot=0x71312b;
    const brass=0xf39828, gilt=0xffd274, linen=0xffdda4;
    const teal=0x008d9d, aqua=0x22cec3, deep=0x035066;
    const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.83});
    const shine=new T.MeshStandardMaterial({vertexColors:true,roughness:.27,metalness:.24});
    const joints=[];
    function group(parent,x=0,y=0,z=0,rig=false){
      const o=new T.Group();
      if(parent) parent.add(o);
      o.position.set(x,y,z);
      if(rig)joints.push(o);
      return o;
    }
    // A periodic surface with welded seams, vertex paint and smooth normals.
    function shell(n,m,sample){
      const g=new T.BufferGeometry(), pos=[], ids=[], rgb=[];
      for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
        const [x,y,z,color,value=1]=sample(TAU*i/n,j/m,j,i);
        pos.push(x,y,z);
        const c=new C(color).multiplyScalar(value);
        rgb.push(c.r,c.g,c.b);
        if(j<m){
          const a=j*n+i,b=j*n+(i+1)%n;
          ids.push(a,b,a+n,b,b+n,a+n);
        }
      }
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setIndex(ids);g.computeVertexNormals();
      return g;
    }
    function mesh(p,g,color,x=0,y=0,z=0,gloss=false,shade=.2){
      if(color!=null){
        const attr=g.attributes.position, col=new C(color), rgb=[];
        g.computeBoundingBox();
        const h=g.boundingBox.max.y-g.boundingBox.min.y;
        for(let i=0;i<attr.count;i++){
          const s=1-shade*(g.boundingBox.max.y-attr.getY(i))/(h||1);
          rgb.push(col.r*s,col.g*s,col.b*s);
        }
        g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      }
      const o=new T.Mesh(g,gloss?shine:matte);
      o.position.set(x,y,z);p.add(o);return o;
    }
    function oval(p,c,x,y,z,a,b,d,n=16,gloss=false){
      const o=mesh(p,new T.SphereGeometry(1,resolution(n),resolution(Math.max(7,Math.ceil(n*.63)),4)),c,x,y,z,gloss);
      o.scale.set(a,b,d);return o;
    }
    function loop(p,c,x,y,z,r,w,n=24,gloss=false){
      return mesh(p,new T.TorusGeometry(r,w,compact?5:8,resolution(n,8)),c,x,y,z,gloss);
    }
    function stud(p,x,y,z,r,c=brass){
      const o=mesh(p,new T.CylinderGeometry(r,r,.012,resolution(12)),c,x,y,z,true);
      o.rotation.x=PI/2;
      return o;
    }
    // Sweep a varying section along a spline. A pair of radii gives a flattened ribbon.
    function tuft(p,col,points,steps=12,sides=10,ref=[0,0,1],offset){
      const curve=new T.CatmullRomCurve3(points.map(a=>new V(a[0],a[1],a[2])),false,'catmullrom',.5);
      const widths=new T.CatmullRomCurve3(points.map(a=>new V(a[3],a[4]||a[3],0)),false,'catmullrom',.42);
      let refAxis=new V(...ref),center,b,u,w,axis;
      return mesh(p,shell(resolution(sides,5),resolution(steps,4),(a,t,j,i)=>{
        if(!i){
          center=curve.getPoint(t);
          axis=curve.getTangent(t);
          u=new V().crossVectors(axis,refAxis).normalize();
          b=new V().crossVectors(axis,u).normalize();
          refAxis=b.clone().negate();w=widths.getPoint(t);
        }
        const q=center.clone().addScaledVector(u,max(.0002,w.x)*cos(a)).addScaledVector(b,max(.0002,w.y)*sin(a));
        if(offset)q.addScaledVector(axis,offset(a,t,j));
        return [q.x,q.y,q.z,typeof col==='function'?col(t,a,j):col,.74+.26*Math.sqrt(t)];
      }));
    }
    function cord(p,col,width,points){
      const c=new T.CatmullRomCurve3(points.map(a=>new V(...a)));
      return mesh(p,new T.TubeGeometry(c,resolution(points.length*3,4),width,compact?4:7,false),col);
    }
    function star(p,x,y,z,r,c=linen){
      const s=new T.Shape();
      for(let i=0;i<8;i++){
        const a=i*PI/4,k=(i%2?.45:1)*r;
        s[i?'lineTo':'moveTo'](k*cos(a),k*sin(a));
      }
      s.closePath();
      return mesh(p,new T.ExtrudeGeometry(s,{depth:.004,bevelEnabled:false}),c,x,y,z,true);
    }
    const root=group(), body=group(root,0,.37,0,true), head=group(body,0,.737,.022,true);
    // The cream mask follows the curvature of the cheeks.
    mesh(head,shell(compact?32:72,compact?18:36,(a,t,j)=>{
      if(compact)j*=2;
      const angle=Math.acos(cos(a));
      const border=-.32+.245*Math.exp(-angle*angle*10)+.27*Math.exp(-((angle-1.38)**2)*3.2)-.7*smooth((angle-1.65)/1.1);
      const phi=j<=16? -PI/2+(PI/2+border)*j/16 : border+(PI/2-border)*(j-16)/20;
      const v=sin(phi),r=cos(phi);
      const x=.473*sin(a)*r*(1-.095*v+.028*Math.exp(-((v+.28)**2)*14));
      const orange=new C(red).lerp(new C(fur),.82+.18*v);
      const color=orange.lerp(new C(cream),clamp((16-j)*.98)*(1-smooth((angle-1.65)/.82)));
      return [x,.404*v,.419*cos(a)*r,color,.76+.24*clamp((v+.85)*1.8)];
    }));
    const ears=[],eyes=[],arms=[],legs=[];
    for(const sign of [-1,1]){
      const side=group(head);side.scale.x=sign;
      const ear=group(head,.305*sign,.231,-.037,true);
      const shellRoot=group(ear);shellRoot.scale.x=sign;
      ears.push(ear);
      const contour=new T.CatmullRomCurve3([
        [-.196,-.032],[-.125,.145],[.06,.347],[.137,.382],[.165,.316],[.179,.102],[.139,-.047],[.024,-.102]
      ].reverse().map(([x,y])=>new V(x,y,0)),true);
      // Deep sculpted ears with rolled rims and a soft peach lining.
      const rings=[[.001,-.107],[.28,-.103],[.45,-.096],[.56,-.088],[.67,-.081],[.78,-.068],[.88,-.054],[.93,-.042],[1,0],[.98,.052],[.915,.084],[.812,.091],[.777,.086],[.733,.064],[.666,.048],[.51,.033],[.18,.032],[.001,.036]];
      mesh(shellRoot,shell(compact?18:48,rings.length-1,(a,t,j)=>{
        const q=contour.getPointAt(a/TAU),[scale,z]=rings[j];
        const x=.03+(q.x-.03)*scale,y=.125+(q.y-.125)*scale;
        const c=new C(j>=15?0xf19873:j>=13?0xffc6a0:j>=12?cream:fur);
        if(j<12)c.lerp(new C(coffee),smooth((y-.25+x*.25)/.05));
        return [x,y,z-.23*y,c,.78+.22*clamp(y*6)];
      }));
      tuft(shellRoot,cream,[[.008,.011,.073,.074,.036],[.038,.066,.081,.057,.022],[.09,.153,.065,.001]]);
      tuft(shellRoot,cream,[[.047,.003,.068,.065,.034],[.084,.04,.077,.047,.02],[.125,.094,.061,.001]]);
      // Two small swept locks break up the silhouette below the goggle strap.
      tuft(side,(t)=>t<.54?fur:amber,[[.374,-.11,.03,.113,.133],[.459,-.11,.057,.073,.083],[.555,-.086,.028,.001]]);
      tuft(side,cream,[[.326,-.152,.086,.108,.133],[.421,-.171,.096,.064,.088],[.509,-.182,.076,.001]]);
      // Eyes are self-contained pivots, so a blink follows the head's curvature.
      const eye=group(head,.182*sign,-.031,.39,true);
      eye.rotation.y=sign*.35;
      const socket=group(eye);socket.scale.x=sign;
      eyes.push(eye);
      oval(socket,coffee,0,.005,-.008,.091,.122,.038,24);
      oval(socket,0xffefcf,0,-.003,-.003,.088,.114,.042,24);
      mesh(socket,shell(resolution(32),resolution(19),(a,t)=>{
        const rad=cos(t*PI/2),x=rad*cos(a),y=rad*sin(a);
        const iris=new C(0x341d2a).lerp(new C(0x0893a4),smooth(.25-y)*smooth((1-rad)*11));
        iris.lerp(new C(0x150f24),smooth((.82-Math.hypot(x,y-.22))/.12));
        return [-.011+x*.076,y*.109-.002,.013+.055*sin(t*PI/2),iris];
      }),null,0,0,0,true);
      oval(socket,0xfffdf5,-.011-sign*.023,.046,.061,.022,.024,.008,14);
      oval(socket,0xf6fff6,-.011+sign*.027,-.036,.064,.009,.009,.004,10);
      oval(socket,0x8affef,-.019,-.078,.054,.016,.005,.004,10);
      tuft(socket,coffee,[[-.076,.054,.006,.002],[-.033,.114,.003,.012],[.04,.109,.004,.014],[.094,.056,.001,.002]],14,8);
      oval(side,0xffb553,.186,.116,.366,.066,.025,.023).rotation.set(-.28,.415,-.15);
      // Blush and a pair of pale freckles.
      const blush=group(side,.293,-.116,.32);blush.rotation.set(.29,.61,.08,'YXZ');
      oval(blush,0xff9067,0,0,0,.064,.034,.011);
      oval(blush,linen,-.018,.003,.012,.009,.008,.004,8);
      oval(blush,linen,.009,.012,.012,.007,.007,.004,8);
    }
    // Muzzle, nose, smiling mouth.
    oval(head,cream,0,-.177,.365,.182,.125,.106,32);
    oval(head,coffee,0,-.21,.464,.075,.058,.012,22);
    oval(head,0xfe806d,0,-.234,.473,.04,.021,.007,20);
    for(const k of [-1,1]){
      oval(head,cream,.054*k,-.16,.424,.094,.06,.063,24);
      tuft(head,coffee,[[.003*k,-.18,.483,.007],[.04*k,-.201,.481,.006],[.085*k,-.186,.476,.004],[.108*k,-.164,.464,.001]],10,7);
    }
    oval(head,dark,0,-.133,.489,.052,.037,.031,18,true);
    oval(head,0xffc9ad,-.012,-.12,.516,.012,.005,.003,8);
    // Leather band, stitching, brass goggles and curved blue glass.
    const band=group(head,0,.141,0);band.rotation.x=-.08;
    mesh(band,shell(resolution(64),8,(a,t)=>{
      const y=(t-.5)*.101,r=Math.sqrt(1-((y+.159)/.435)**2);
      return [.49*r*sin(a),y,.441*r*cos(a), t>.8||t<.2?coffee:hide];
    }));
    const buckle=group(band,0,.001,-.417);
    buckle.rotation.set(.399,PI,0);
    loop(buckle,brass,0,0,.005,.056,.011,8,true).rotation.z=PI/8;
    stud(buckle,0,0,.007,.052,coffee);
    star(buckle,0,0,.015,.043,gilt);
    for(let i=-4;i<=4;i++)if(i){
      const a=i*.129+(i<0?-.06:.06);
      const stitch=group(band,.455*sin(a),0,-.417*cos(a));
      stitch.rotation.set(.36,PI-a,0,'YXZ');
      oval(stitch,linen,0,0,0,.015,.004,.006,8);
    }
    for(const k of [-1,1]){
      const side=group(head);side.scale.x=k;
      const clip=group(side,.445,.143,.043);clip.rotation.set(0,1.49,.35,'YZX');
      oval(clip,brass,0,0,0,.065,.072,.024,16,true);
      oval(clip,boot,0,0,.012,.054,.058,.018);
      stud(clip,0,0,.03,.025,gilt);
      const hood=group(side,.176,.24,.299);
      hood.rotation.set(-.63,.436,0,'YXZ');
      loop(hood,coffee,0,0,-.006,.136,.04,32);
      loop(hood,brass,0,0,.029,.144,.021,36,true);
      loop(hood,gilt,0,0,.044,.136,.009,36,true);
      loop(hood,dark,0,0,.037,.123,.011,36);
      mesh(hood,shell(resolution(32),resolution(12),(a,t)=>{
        const rad=.119*cos(t*PI/2);
        const y=rad*sin(a);
        const color=new C(0x123253).lerp(new C(0x21c9dd),pow(clamp(.51-y*4.15),2.2));
        return [rad*cos(a),y,.031+.05*sin(t*PI/2),color];
      }),null,0,0,0,true);
      const gloss=group(hood);gloss.scale.x=k;
      oval(gloss,0xb8fbff,-.043,.043,.074,.046,.015,.004,16).rotation.set(-.205,-.205,.64);
      oval(gloss,0xe6ffff,.017,.071,.073,.011,.009,.004,10);
      for(let j=0;j<4;j++) stud(hood,.143*cos(j*PI/2),.143*sin(j*PI/2),.05,.0085);
      cord(side,hide,.031,[[.316,.21,.28],[.382,.19,.189],[.439,.151,.066]]);
    }
    cord(head,brass,.023,[[-.056,.243,.377],[0,.267,.365],[.056,.243,.377]]);
    tuft(head,fur,[[-.09,.355,-.019,.106,.085],[.004,.427,.012,.067,.067],[.131,.458,.026,.001]],16);
    tuft(head,amber,[[-.015,.345,.002,.085,.065],[.096,.401,.032,.05,.049],[.182,.413,.056,.001]],14);
    // Torso and a leather mail satchel.
    oval(body,red,0,.155,0,.238,.285,.204,24);
    oval(body,cream,0,.172,.078,.19,.249,.152,32);
    const belt=group(body,0,.073,.018);
    mesh(belt,shell(resolution(36),10,(a,t,j)=>{
      const y=.079*(clamp((j-1.5)/7)-.5),r=Math.sqrt(1-((y-.1)/.32)**2)*(1-.135*smooth((abs(t-.5)-.3)/.2));
      return [.251*r*sin(a),y,.223*r*cos(a),t<.28||t>.72?coffee:hide];
    }));
    const lock=group(belt,0,0,.212);lock.rotation.x=.283;
    loop(lock,brass,0,0,0,.049,.009,8,true).rotation.z=.3927;
    stud(lock,0,0,0,.044,coffee);
    stud(lock,0,0,.009,.018,gilt);
    for(const sign of [-1,1]){
      cord(body,boot,.026,[[sign*.142,.29,-.17],[sign*.2,.331,-.03],[sign*.187,.283,.095],[sign*.129,.113,.17],[sign*.105,.078,.15]]);
      oval(body,brass,.141*sign,.155,.177,.018,.019,.012,10,true);
      oval(body,boot,sign*.182,.078,-.1,.083,.108,.098);
      const leg=group(body,.111*sign,-.022,.002,true);legs.push(leg);
      oval(leg,fur,0,-.074,0,.089,.133,.09);
      oval(leg,boot,0,-.19,0,.107,.099,.109);
      oval(leg,coffee,0,-.302,.048,.126,.046,.165,20);
      oval(leg,hide,0,-.248,.048,.126,.084,.16,20);
      oval(leg,0xb75425,0,-.247,.114,.12,.08,.103,16);
      for(let n=0;n<2;n++){
        const y=-.169-.013*n,z=.158+.023*n;
        cord(leg,linen,.005,[[-.047,y-.01,z-.008],[0,y,z],[.047,y-.01,z-.008]]);
      }
      oval(leg,linen,0,-.157,-.003,.117,.043,.12);
      oval(leg,brass,.094*sign,-.202,.081,.023,.024,.017,10,true);
      const arm=group(body,.203*sign,.277,.008,true); arms.push(arm);
      oval(arm,fur,0,-.107,0,.083,.164,.085);
      oval(arm,deep,0,-.198,0,.09,.036,.088);
      oval(arm,gilt,0,-.215,0,.089,.022,.086);
      oval(arm,coffee,0,-.284,.01,.088,.099,.091);
      oval(arm,boot,-sign*.061,-.265,.069,.039,.058,.04);
      oval(arm,0xd56c44,0,-.29,.094,.047,.036,.014,12);
      for(let i=-1;i<=1;i++)oval(arm,0xe48350,i*.039,-.334+.011*abs(i),.086,.014,.016,.01,9);
    }
    oval(body,boot,0,.165,-.187,.203,.179,.112,24);
    oval(body,hide,0,.203,-.216,.194,.113,.099,24);
    oval(body,coffee,0,.155,-.307,.049,.069,.011);
    oval(body,brass,0,.161,-.316,.031,.031,.011,12,true);
    // Wind scarf with a compass pin and two flowing ends.
    oval(body,deep,0,.371,0,.302,.116,.281,compact?36:28);
    oval(body,teal,0,.401,.024,.324,.098,.297,compact?36:32).rotation.z=-.119;
    oval(body,0x05b4bc,.012,.373,.155,.285,.067,.165,24).rotation.z=.21;
    const pin=group(body,.121,.354,.293);pin.rotation.set(.27,.33,0,'YXZ');
    oval(pin,deep,0,0,-.034,.061,.061,.04);
    stud(pin,0,0,0,.068,gilt);
    stud(pin,0,0,.009,.054,deep);
    star(pin,0,0,.017,.046,gilt);
    const scarf=group(body,-.179,.411,-.163,true);
    tuft(scarf,(t)=>t<.67?teal:t<.773?aqua:deep,
      [[0,0,0,.061,.036],[-.123,-.068,-.188,.063,.026],[-.306,.009,-.33,.063,.019],[-.534,-.069,-.44,.09,.014],[-.557,-.076,-.46,.001]],28,10,[0,1,0]);
    tuft(scarf,(t)=>t<.75?deep:teal,
      [[0,0,0,.05,.035],[-.074,-.112,-.133,.058,.021],[-.23,-.132,-.278,.054,.02],[-.371,-.187,-.346,.062,.014],[-.397,-.193,-.356,.001]],24,10,[0,1,0]);
    // A soft, curling brush with a serrated cream tip.
    const tail=group(body,.012,-.016,-.148,true);
    tuft(tail,(t,a)=>{
      const c=new C(red).lerp(new C(fur),smooth(t*1.8));
      return c.lerp(new C(cream),smooth((t-.64)*47));
    },[[0,0,0,.064],[.191,-.031,-.243,.122],[.507,.008,-.354,.187],[.73,.164,-.371,.222],[.811,.404,-.319,.189],[.799,.603,-.251,.104],[.735,.753,-.176,.001]],48,48,[0,0,1],(a,t)=>
      (compact?.042*sin(6*a):.029*sin(8*a)+.013*sin(16*a)) * Math.exp(-((t-.65)**2)*94));
    // Bake static meshes per joint and per finish to avoid per-detail draw calls.
    for(const joint of joints){
      const bins=[{p:[],n:[],c:[],i:[]},{p:[],n:[],c:[],i:[]}];
      function bake(o,base){
        o.updateMatrix();
        const m=new T.Matrix4().multiplyMatrices(base,o.matrix);
        if(o.isMesh){
          const b=bins[!compact&&o.material===shine?1:0],offset=b.p.length/3;
          const g=o.geometry.applyMatrix4(m);
          const p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color;
          for(let i=0;i<p.count;i++){
            b.p.push(p.getX(i),p.getY(i),p.getZ(i));
            b.n.push(n.getX(i),n.getY(i),n.getZ(i));
            b.c.push(c.getX(i),c.getY(i),c.getZ(i));
          }
          const reverse=m.determinant()<0, idx=g.index&&g.index.array;
          for(let i=0;i<(idx?idx.length:p.count);i+=3){
            const a=idx?idx[i]:i,d=idx?idx[i+1]:i+1,e=idx?idx[i+2]:i+2;
            b.i.push(a+offset,(reverse?e:d)+offset,(reverse?d:e)+offset);
          }
          g.dispose();
        }
        for(const child of o.children)bake(child,m);
      }
      for(const child of [...joint.children]){
        if(joints.includes(child))continue;
        bake(child,new T.Matrix4());joint.remove(child);
      }
      bins.forEach((b,index)=>{
        if(!b.p.length)return;
        const geo=new T.BufferGeometry();
        for(const [key,data] of [['position',b.p],['normal',b.n],['color',b.c]])geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
        geo.setIndex(b.i);
        const part=new T.Mesh(geo,index?shine:matte);
        part.castShadow=true;part.receiveShadow=true;
        joint.add(part);
      });
    }
    let walk=0,drop=0,inAir=0,wasAir=false,spin=0;
    function animate(t,dt,state){
      const s=state.speed||0,v=state.vy||0,menu=state.menu,win=state.win;
      const airborne=!state.grounded, d=state.dash?1:0;
      if(wasAir&&!airborne)drop=.1;
      wasAir=airborne;
      const follow=1-Math.exp(-17*dt);
      drop*=Math.exp(-14*dt);
      inAir+=((airborne?1:0)-inAir)*follow;
      spin+=(d-spin)*follow;
      walk+=dt*(7+10*s);
      const step=sin(walk),stride=step*s*(1-inAir),hop=win?.16*abs(sin(t*5)):0;
      const breath=sin(t*2.68),f=sin(t*4.7),wiggle=menu?sin(t*1.68):0;
      const greet=menu?clamp(1.3-abs(t%6.8-2.4)*1.48):0;
      body.position.y=.37+.048*abs(stride)+.009*breath+hop-drop;
      body.rotation.set(s*.16+spin*.69,.05*stride+.075*wiggle,.043*stride-.046*wiggle);
      head.position.y=.737+.009*breath+.013*abs(stride);
      head.rotation.set(-.061-.1*s-.36*spin-.014*v+.026*f,.095*wiggle+(menu?.117:0),-.06*wiggle-.034*stride-.071*greet);
      const blink=1-.969*max(smooth(1-abs(t%3.65-2.91)/.11),smooth(1-abs(t%7.3-3.18)/.087));
      for(let i=0;i<2;i++){
        const k=i?1:-1;
        eyes[i].scale.y=blink;
        ears[i].rotation.set(.026*f-.25*spin,0,k*(.033*breath+.066*abs(stride)-.16*pow(max(0,sin(t*3.1+i*.46)),23)));
        const reach=win?1:greet*(1-i);
        arms[i].rotation.set(-k*.94*stride-.39*inAir+.15*spin-.22*reach,
          k*(.1+.09*f-.45*reach),k*(.305+.056*breath+.98*inAir+.24*s+reach*(1.59+.235*sin(t*17))));
        arms[i].position.set(k*(.203+.019*reach),.277,.008+.099*reach);
        arms[i].scale.y=1+.21*reach;
        legs[i].rotation.set(k*.89*stride+inAir*(k===1?-.79:.64),.127*k,.065*k);
      }
      tail.rotation.set(.012+.102*sin(t*3.8)-.2*s-.77*spin,menu?.018:.22+.19*sin(t*4.2)+.39*s+.18*spin,.122*sin(t*3.55)+.07*stride-.15*spin);
      scarf.rotation.set(.18*f+.16*s-.61*spin,.11*breath-.18*s,-.144*sin(t*5.61)+.2*s);
    }
    animate(0,1,{grounded:true});
    return {root,animate};
  };
})();
