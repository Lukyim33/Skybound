// Side-scrolling pocket worlds. Coordinates are in 640 x 360 virtual pixels.
(() => {
  'use strict';

  const TAU = 2 * Math.PI, { sin, cos, floor, round, abs, min, max } = Math;
  const clamp = (n, a, b) => min(b, max(a, n));
  const approach = (a, b, step) => a + clamp(b - a, -step, step);
  const seed = s => () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
  const pick = (rng, a) => a[floor(rng() * a.length)];
  const palettes = [
    {
      sky: ['#3479d5', '#6bc9f7', '#c4f1ff', '#fff1bf'], glow: '#fff5b9', disc: '#fffde3',
      clouds: ['#93cef4', '#b7e3fc', '#dcf5ff', '#fffef4'],
      hills: ['#a4d5f1', '#83bde0', '#609ec4', '#477ea6'],
      hillsLit: ['#ccf2fc', '#a5e1f6', '#81c7d2', '#58b4b9'],
      leaf: ['#185771', '#228571', '#41b967', '#89d955', '#d4f565'],
      turf: ['#17445f','#168071','#4daf49','#96de39','#d3f858','#fff89c'],
      rock: ['#29294d','#423764','#62477a','#825582','#a57283','#c18880'],
      petals: ['#faf7cb','#ffbc45','#ff7392','#ffffff'], motes: ['#fffbaf','#ffffff','#b9ef6a']
    }, {
      sky: ['#69449d', '#ec7989', '#ffbc79', '#ffde8f'], glow: '#ffd980', disc: '#fff9c5',
      clouds: ['#ca6389','#ef8990','#ffbc94','#ffe2a4'],
      hills: ['#ef9590','#c97b91','#955e89','#664d80'],
      hillsLit: ['#ffb98e','#ef9089','#da7b82','#af6180'],
      leaf: ['#662a59','#a03350','#dc4b47','#ff852c','#ffd45f'],
      turf: ['#542952','#a62c50','#dc4f35','#fb9035','#ffc83c','#ffef97'],
      rock: ['#271e42','#42264d','#63305b','#883e5c','#ad515b','#cf6655'],
      petals: ['#ffec94','#ffffdf','#ff90a3','#ffb64d'], motes: ['#ffeb93','#ff982e','#ff4842']
    }, {
      sky: ['#161746','#293274','#5863b5','#bf92d7'], glow: '#9efcff', disc: '#e7fffd',
      clouds: ['#474698','#575cb1','#6c7acd','#a2adea'],
      hills: ['#6e71b9','#5059a5','#393f85','#292d68'],
      hillsLit: ['#9c9dd4','#857fce','#6971c1','#5359a1'],
      leaf: ['#202651','#1a4769','#22838f','#4ccab4','#87fdde'],
      turf: ['#132450','#195673','#208482','#3ebeb3','#75e9cc','#c8ffe8'],
      rock: ['#181538','#25214e','#352e68','#443a80','#5e539d','#7a6dab'],
      petals: ['#c7fdff','#e5aefa','#ffa7c8','#fffcc5'], motes: ['#56ffd7','#fffaba','#d9a1ff']
    }
  ];

  // Integer primitives keep silhouettes and outlines sharp even at non-integer display scales.
  function rect(c, color, x, y, w = 1, h = 1) {
    c.fillStyle = color;
    c.fillRect(round(x), round(y), round(w), round(h));
  }
  function line(c, color, x, y, X, Y, width = 1) {
    const steps = max(1, abs(round(X - x)), abs(round(Y - y)));
    for (let i = 0; i <= steps; i++)
      rect(c, color, x + (X - x) * i / steps, y + (Y - y) * i / steps, width, width);
  }
  function oval(c, color, x, y, w, h = w, step = 1) {
    for (let j = -h; j <= h; j += step) {
      const dx = round(w * Math.sqrt(max(0, 1 - (j / h) ** 2)) / step) * step;
      rect(c, color, x - dx, y + j, 2 * dx + 1, step);
    }
  }
  function diamond(c, col, x, y, w, h = w) {
    for (let i = -h; i <= h; i++) {
      const d = floor((h-abs(i))/h*w);
      rect(c, col, x-d, y+i, d*2+1);
    }
  }
  function gleam(c, col, x, y, r) {
    if (r < 0) return;
    if (r > 3) diamond(c, col, x, y, 2);
    rect(c, col, x - r, y, 2*r+1);
    rect(c, col, x, y-r-1, 1, 2*r+3);
  }
  function glow(c, x, y, radius, col, strength) {
    const wash = c.createRadialGradient(x, y, 0, x, y, radius);
    wash.addColorStop(0, col);
    wash.addColorStop(1, col + '00');
    c.save();
    c.globalAlpha *= strength;
    rect(c, wash, x-radius,y-radius,radius*2,radius*2);
    c.restore();
  }
  function bitmap(w, h, paint) {
    const image = document.createElement('canvas');
    image.width = w; image.height = h;
    const context = image.getContext('2d');
    context.imageSmoothingEnabled = false;
    paint(context);
    return image;
  }

  function sky(p, index) {
    return bitmap(640, 360, c => {
      const rng = seed(172), night = index === 2;
      const wash = c.createLinearGradient(0,0,0,360);
      p.sky.forEach((col, i) => wash.addColorStop([0,.36,.63,1][i], col));
      rect(c, wash, 0,0,640,360);
      const sx = 415, sy = index === 1 ? 122 : 86, radius = [22,34,24][index];
      if (night) {
        for (let i=0;i<2;i++) {
          const hue = i ? '#40ffd9' : '#85abff';
          for (let x=0; x<640; x+=2) {
            const y = round(83 + i*29 + sin(x*.015 + i)*30 + sin(x*.028)*8);
            const h = floor(55+rng()*14+cos(x*.055)*7);
            const a = c.createLinearGradient(0,y-h,0,y+6);
            a.addColorStop(0,hue+'00'); a.addColorStop(.82,hue+'95');
            a.addColorStop(.92,hue+'b0'); a.addColorStop(1,hue+'00');
            c.globalAlpha = clamp(.6 + sin(x*.023)*.25 + cos(x*.054)*.15,0,1);
            rect(c,a,x,y-h,2,h+6);
          }
        }
        for(let i=0;i<330;i++){
          c.globalAlpha = rng()*.8+.2;
          rect(c,'#e5f6ff',rng()*640,rng()*182);
        }
        c.globalAlpha = 1;
      }
      glow(c, sx, sy, 151, p.glow, night ? .5 : .85);
      glow(c, sx, sy, 52, p.glow, .6);
      oval(c, p.disc, sx, sy, radius, radius, 2);
      if (night) {
        for(let i=0;i<12;i++) {
          const t = i * 2.4, d = rng()*20;
          oval(c,'#caf1f6',sx+d*cos(t),sy+d*sin(t),1+floor(rng()*4));
        }
      }
      for (let i=0;i<55;i++) {
        const x=rng()*640,y=40+rng()*140;
        c.globalAlpha = rng()*.24;
        rect(c,p.clouds[3],x,y,10+rng()*66,1+floor(rng()*2));
      }
      c.globalAlpha = 1;
    });
  }

  function cloud(c, shades, x, y, s, rng) {
    // Build a contiguous bank of cloud turrets, then shade the lower surfaces.
    let lobes = [];
    for(let i=-4;i<=4;i++) lobes.push([x+i*21*s,y-(4-abs(i))*s*(6+8*rng()), (15+18*rng())*s]);
    for(let i=0;i<4;i++) {
      for(const [cx,cy,r] of lobes) {
        const fall = [0,-3,-6,-10][i]*s;
        oval(c,shades[3-i],cx+fall,cy+round(s*[0,4,10,17][i]),r,r*[1,.92,.86,.73][i],2);
      }
      rect(c,shades[3-i],x-93*s,y+(i*6-2)*s,177*s,7*s);
    }
    for(let i=0;i<19;i++) rect(c,pick(rng, shades),x+(rng()-.6)*247*s,y+(rng()-.24)*39*s,4+25*rng()*s,2);
  }
  function cloudBank(p) {
    return bitmap(1180,360,c=>{
      const rng=seed(5);
      for(const [x,y,s] of [[75,107,.61],[288,77,.32],[501,112,.43],[690,85,.65],[860,119,.49],[1025,68,.32]])
        cloud(c,p.clouds,x,y,s,rng);
    });
  }

  function mountainBand(p, i, width) {
    return bitmap(width, 360, c=>{
      const rng=seed(63+i);
      let ridge = 0;
      for(let x=0;x<width;x+=2) {
        const u=x*.029+i*18;
        const height=34*cos(u*.61)+13*sin(u+1.3)+7*cos(3*u-2);
        ridge = ridge*.8+(rng()-.5)*5;
        const y=round((177 + i*39 + height + ridge)/2)*2;
        rect(c,p.hills[i],x,y,2,360-y);
        const side = max(2, 9 + sin(u*.61)*10+ridge*3+6*sin(u*4));
        rect(c,p.hillsLit[i],x,y,2,side);
        if(i>0 && rng()<.57){
          const h = 2+floor(rng()*(i*5));
          for(let j=0;j<h;j+=2) rect(c,p.hillsLit[i],x-j*.24,y+j-h,j*.48+1,2);
        }
      }
    });
  }

  function puffs(c, x, y, r, colors, rng) {
    oval(c,colors[0],x,y,r,r*.72,2);
    for(let i=0;i<11;i++){
      const a = (i-5)*.51;
      const cx=x+sin(a)*r*.78, cy=y-cos(a)*r*.53, cr=(.26+rng()*.27)*r;
      oval(c,colors[1],cx,cy,cr,cr*.83,2);
    }
    for(let i=0;i<18;i++) {
      const angle = rng()*TAU, d=rng()*.93;
      const cx=x+cos(angle)*r*d, cy=y+sin(angle)*r*d*.68-r*.21;
      const radius = r*(.13+rng()*.26);
      oval(c,colors[2],cx,cy,radius,radius*.76,2);
      oval(c,colors[3],cx+2,cy-radius*.35,radius*.83,radius*.55,2);
      if(rng()>.25) rect(c,colors[4],cx,cy-radius*.86,radius*.7,2);
    }
    for(let i=0;i<34;i++){
      const t = rng()*TAU;
      rect(c,pick(rng,colors.slice(2)),x+cos(t)*r*1.15,y+sin(t)*r*.89,rng()*4+1,2);
    }
  }
  function tree(c,p,x,h,rng) { const y=0;
    const bark=['#402e56','#693f56','#996260','#d9926b'];
    for(let i=0;i<h;i++) {
      const shift=sin(i*.061)*3, slice=h*.084 + max(0,7-i)*1.5;
      rect(c,bark[0],x+shift-slice,y-i,slice*2);
      rect(c,bark[1],x+shift-slice*.65,y-i,slice*1.54);
      rect(c,bark[2],x+shift+slice*.39,y-i,slice*.46);
    }
    for(const dir of [-1,1]) {
      for(let j=0;j<3;j++) line(c,bark[j],x-3,y-h*.29-j*2,x+dir*h*.39,y-h*.78-j*2,5-j);
      puffs(c,x+dir*h*.43,y-h*.76,h*.34,p.leaf,rng);
    }
    puffs(c,x+1,y-h,h*.53,p.leaf,rng);
    for(let i=0;i<20;i++) rect(c,pick(rng,p.leaf.slice(2)),x+(rng()-.5)*h*1.3,y-h*.4-rng()*h,3,2);
  }

  function mill(c,x,y,t) {
    const roof='#ac5570', shade='#58658b', sail='#fff4cc', wall='#e7c4a5';
    // Stone tower with tiled roof, wooden balcony and lit windows.
    for(let i=0;i<64;i+=2){
      const r=18-i*.1;
      rect(c,shade,x-r,y-i,2*r,2);
      rect(c,wall,x-r*.5,y-i,1.45*r,2);
      rect(c,sail,x+r*.45,y-i,r*.45,2);
      if(i%8===0) rect(c,roof,x+sin(i*.5)*12-2,y-i,5,2);
    }
    for(let j=0;j<23;j++){
      rect(c,shade,x-18+j*.79,y-61-j,36-j*1.58);
      rect(c,roof,x-8+j*.4,y-61-j,25-j*1.13);
    }
    rect(c,shade,x-1,y-97,2,15);
    rect(c,roof,x+1,y-97,13,6);
    rect(c,shade,x-22,y-26,44,3);
    rect(c,shade,x-22,y-33,44);
    for(let j=-21;j<22;j+=6) rect(c,shade,x+j,y-33,1,8);
    for(let j=0;j<2;j++) {
      rect(c,shade,x-3,y-16-j*29,7,13);
      rect(c,'#ffca6e',x-2,y-15-j*29,4,8);
    }
    c.save();
    c.translate(x,y-59);
    for(let i=0;i<4;i++) {
      const a=t*.43+i*TAU/4, u=cos(a), v=sin(a);
      line(c,shade,0,0,u*47,v*47,2);
      for(let k=2;k<11;k++) line(c,k===10 ? roof : sail, u*15-v*k,v*15+u*k,u*45-v*k,v*45+u*k,k===10 ? 2:3);
      for(let j=15;j<46;j+=10) line(c,wall,u*j,v*j,u*j-v*10,v*j+u*10);
    }
    oval(c,shade,0,0,5); oval(c,'#ffbd5a',0,0,3);
    c.restore();
  }
  function lantern(c,x,y,t,size){
    const light=.65+.15*cos(t*5+x);
    glow(c,x,y,size*3,'#ffe592',light);
    rect(c,'#9d3e67',x-size,y-size,size*2,size*1.6);
    rect(c,'#fe7f55',x-size+1,y-size+1,size*2-2,size*1.5);
    rect(c,'#ffb24c',x-size*.75,y-size*.45,size*1.5,size*1.45);
    rect(c,'#fff09f',x-size*.5,y+size*.3,size,size*.7);
    rect(c,'#94405f',x-size*.62,y+size,size*1.24,2);
    rect(c,'#fffd96',x-1,y+size+3,2,3);
  }
  function pagoda(c,x,y,t){
    const timber='#9b3851',tile='#663562', edge='#ffb970';
    for(let floor=0;floor<3;floor++){
      const w=24-floor*5,base=y-floor*23;
      rect(c,timber,x-w,base-26,w*2,26);
      rect(c,tile,x-w,base-26,w,26);
      for(let j=0;j<4;j++){
        const dx=x-w+j*w/2+1,ww=w/2-3;
        rect(c,edge,dx,base-15,ww,11);
        rect(c,'#ffeaa7',dx,base-13,ww,6);
        rect(c,timber,dx+ww*.5,base-15,1,11);
      }
      rect(c,tile,x-w-4,base-2,w*2+8,3);
      for(let j=0;j<15;j++){
        const r=w+16-Math.sqrt(j/15)*(floor===2?w+16:25);
        rect(c,j===0?edge:tile,x-r,base-19-j,r*2);
        rect(c,j===1?edge:timber,x,base-19-j,r);
      }
      for(const s of [-1,1]){
        line(c,tile,x+(w+9)*s,base-20,x+(w+17)*s,base-25,2);
        lantern(c,x+(w+8)*s,base-13,t,4);
      }
    }
    rect(c,tile,x-1,y-98,3,27);
    diamond(c,edge,x,y-92,4,6);
  }
  function observatory(c,x,y,t){
    const shadow='#3c387b',gold='#ffdf99', glowBlue='#68fff5';
    for(const d of [-1,1]){
      const left=x+33*d;
      rect(c,shadow,left-6,y-37,13,37);
      rect(c,'#8073cb',left+1,y-37,4,37);
      rect(c,gold,left-7,y-36,15,2);
      diamond(c,shadow,left,y-50,10,24);
      diamond(c,glowBlue,left,y-51,7,20);
      diamond(c,'#6a89fa',left-2,y-47,4,14);
    }
    rect(c,shadow,x-21,y-39,43,40);
    rect(c,'#7e67be',x,y-39,19,40);
    oval(c,shadow,x,y-39,21);
    oval(c,'#675db8',x,y-40,18);
    rect(c,gold,x-24,y-39,49,4);
    for(let j=-2;j<=2;j++){
      rect(c,shadow,x+7*j-2,y-28,5,21);
      rect(c,'#99d4ff',x+7*j-1,y-25,3,13);
    }
    const cy=y-78;
    glow(c,x,cy,40,glowBlue,.85);
    for(let j=0;j<114;j++){
      const a=j/114*TAU;
      rect(c,gold,x+cos(a)*24,cy+sin(a)*24,2,2);
      if(j%6===0) rect(c,gold,x+cos(a+t*.6)*19,cy+sin(a+t*.6)*19,2,2);
    }
    for(let j=0;j<4;j++){
      const a=j*TAU/4+t*.61;
      diamond(c,gold,x+cos(a)*24,cy+sin(a)*24,4,6);
    }
    diamond(c,glowBlue,x,cy,8,16);diamond(c,'#fff7db',x,cy,5,10);
    gleam(c,'#fff',x,cy,11);
  }
  function balloon(c, x, y) {
    line(c,'#64527d',x-11,y+9,x-4,y+25);
    line(c,'#64527d',x+11,y+9,x+4,y+25);
    rect(c,'#7c5070',x-5,y+24,11,7);
    rect(c,'#f1b375',x-6,y+24,13,2);
    const shell='#e55057';
    oval(c,shell,x,y,17,19);
    oval(c,'#fff0b7',x,y,12,19);
    oval(c,shell,x,y,6,19);
    rect(c,'#fff7d3',x-15,y-8,31,2);
    rect(c,'#ffbc49',x-16,y+6,33,2);
    rect(c,'#a55056',x-5,y+17,11,4);
  }

  // Platform tuple: start, surface height, span, feature, feature offset.
  const routes = [
    [
      [0,280,300,'start'],[361,258,144],[575,282,206,'bug',107],
      [861,249,182,'flag',79],[1104,266,179,'spring',149],
      [1360,163,118],[1535,219,140,'bug',68],[1730,264,232,'gate',148]
    ],[
      [0,280,263,'start'],[335,248,171,'bug',95],[578,206,128],
      [786,258,96,'lift',38],[962,231,212,'flag',73],
      [1255,265,168,'bug',80],[1506,226,102,'lift',37],
      [1690,253,152,'spring',122],[1920,145,122],[2102,208,136],
      [2310,262,224,'gate',147]
    ],[
      [0,280,242,'start'],[320,233,132],[537,252,169,'bug',87],
      [792,202,102,'lift',46],[976,230,170,'spring',140],
      [1235,155,172,'flag',70],[1480,233,167,'bug',85],
      [1745,238,95,'lift',46],[1940,216,142,'bug',66],
      [2161,260,175,'spring',145],[2420,159,99],[2612,220,142,'bug',83],
      [2846,267,220,'gate',140]
    ]
  ];

  function island(p, b) {
    const rng = seed(738+b.x), w=b.w, rock=p.rock, turf=p.turf;
    return bitmap(w+100,310,c=>{
      c.translate(50,175);
      if (b.type==='lift') {
        rect(c,'#39294d',0,0,w,16);
        rect(c,'#af594d',2,2,w-4,12);
        rect(c,'#ffd75a',2,2,w-4,5);
        rect(c,'#fff4b4',4,2,w-8,2);
        for(let i=8;i<w;i+=16) diamond(c,'#5d304c',i,9,3);
        for(const x of [10,w-18]){
          rect(c,'#502a53',x,16,10,7);
          rect(c,'#43e4ff',x+1,21,8,3);
        }
        return;
      }
      if (b.type==='start') tree(c,p,16,102,rng);
      else if (b.type==='gate') tree(c,p,w-16,94,rng);
      else if (b.type!=='flag' && (rng()>.52 || b.x===361)) tree(c,p,w*.77,51+rng()*34,rng);
      for(let j=0;j<w/64;j++) puffs(c,rng()*w,-5,10+rng()*13,p.leaf,rng);
      const h=min(137, floor(w*.72));
      for(let x=0;x<w;x+=8) {
        const depth=round((h*(.29+.66*sin(x/w*Math.PI))+rng()*17)/4)*4;
        const width=min(8,w-x);
        rect(c,rock[0],x,0,width,depth);
        for(let j=0;j<depth-4;j+=8){
          const shade=clamp(floor(5-j/25-rng()*2),0,4);
          rect(c,rock[shade],x,j,width,8);
          rect(c,rock[shade+1],x,j,width*.5,4);
        }
        for(let j=0;j<depth-8;j+=4) {
          if(rng()>.57) rect(c,rock[1],x+4,j,3,3);
          if(rng()>.98) diamond(c,p.leaf[3],x+3,j+4,2,3);
        }
        const tuft=floor(3+rng()*4);
        for(let j=0;j<tuft;j++) rect(c,turf[clamp(tuft-j-3,0,2)],x,j*4,width,4);
        if(rng()>.73) {
          const length = floor(14+rng()*37);
          rect(c,turf[0],x+2,7,2,length);
          for(let i=12;i<length+5;i+=5)
            rect(c,turf[1+floor(rng()*2)],x+(i%2===0?-1:3),i,4,3);
        }
      }
      rect(c,turf[3],0,0,w,8);
      rect(c,turf[4],0,0,w,4);
      rect(c,turf[5],0,0,w,2);
      for(let x=1;x<w-4;x+=2) {
        if(rng()>.55) rect(c,turf[2],x,6,3,3+rng()*5);
        if(rng()>.66) rect(c,turf[4],x,3,4,3);
        const h=2+floor(5*rng());
        rect(c,pick(rng,turf.slice(2,5)),x,-h,2,h);
        if(rng()>.87) {
          const y=-10-rng()*6;
          rect(c,turf[1],x,y,1,-y);
          const col=pick(rng,p.petals);
          rect(c,col,x-1,y-3,3,7); rect(c,col,x-3,y-1,7,3);
          rect(c,'#ffaf35',x-1,y-1,3,3);
        }
      }
      if(b.type==='start'){
        rect(c,'#73404d',189,-36,6,36);
        rect(c,'#f1af5a',191,-30,2,29);
        for(let i=-12;i<=12;i++) {
          rect(c,'#633348',170,-33+i,52-abs(i));
          if(abs(i)<10) rect(c,i<0?'#f3a456':'#d4793e',172,-33+i,47-abs(i));
        }
        rect(c,'#ffffda',181,-35,20,5);
        for(let i=-7;i<=7;i++) rect(c,'#ffffda',197,-33+i,9-abs(i));
      }
    });
  }

  const fur = {
    '#':'#43223f',r:'#c14628',o:'#ef6225',y:'#ffa435',w:'#fff9d9',s:'#ecc191',
    t:'#11677b',b:'#173951',l:'#30e9ec',g:'#ffcf47',u:'#193452'
  };
  const foxFace = [
    '..##.......##....',
    '..#o#.....#o#....',
    '..#yo#...#oy#....',
    '..#ywo###owr#....',
    '..#yoyyyyooo#....',
    '..#o#####o####...',
    '.##gwllgggwllg#..',
    '.#bgltugggltug#..',
    '.#ubgggbyyggg#...',
    '.#rooyooooooo#...',
    '#yooo#ooooy#o#...',
    '#woww#oooww#w###.',
    '.#wwwwwwwwww###..',
    '..#swwwwwwwww#...',
    '...##sswwww##....',
    '....#######......'
  ];
  const foxTail=[
    '.###.........',
    '.#ww###......',
    '.#wwwww###.......',
    '.#wwwwyyoo####...',
    '.#swwyyooooooo##.',
    '..#syyooooorroo#.',
    '...#ooooorrr###..',
    '....########.....'
  ];
  function stamp(c, rows, x, y, blink=false) {
    rows.forEach((row,j)=>{
      for(let i=0;i<row.length;i++){
        if(blink && j===10 && (i===5||i===11)) continue;
        if(fur[row[i]]) rect(c,fur[row[i]],x+i,y+j);
      }
    });
  }
  function fox(c,x,y,f,t) {
    c.save();c.translate(round(x),round(y));c.scale(2*f.face,2);
    const run=f.on && abs(f.vx)>28, cycle=sin(t*20);
    const bob=f.dash>0?3:run ? round(abs(cycle)*-1.4) : f.on ? round(sin(t*4)*.56) : 0;
    const legs=f.on ? (run ? round(3*cycle) : 0) : 2;
    stamp(c,foxTail,-19,-10+bob+round(1.2*sin(t*6)));
    for(let i of [-1,1]){
      const lx=i*(3+legs)-2, ly=(i*legs>0?-1:0);
      rect(c,fur['#'],lx,-5,4,5+ly);
      rect(c,fur.r,lx+1,-5,2,4+ly);
      rect(c,fur['#'],lx,-2+ly,5,2);
    }
    oval(c,fur['#'],0,-7+bob,5,5);
    oval(c,fur.o,0,-7+bob,4,4);
    oval(c,fur.w,2,-7+bob,2,3);
    rect(c,fur.r,-4,-8+bob,3,3); rect(c,fur.y,-4,-8+bob,2,2);
    const shift=f.dash>0?4:1;
    stamp(c,foxFace,-8+shift,-26+bob,(t%3.2)>3.05);
    rect(c,fur.b,-6,-11+bob,12,3);
    rect(c,fur.t,-5,-10+bob,10,1);
    for(let j=0;j<10;j++){
      const sy=round(sin(t*9-j*.57))-11+bob;
      rect(c,fur.b,-5-j,sy,1,3);
      rect(c,fur.t,-5-j,sy,1,2);
      if(j%7===0)rect(c,fur.l,-5-j,sy);
    }
    rect(c,fur.g,3,-10+bob,2,2);
    c.restore();
  }
  function bug(c,x,y,t) {
    c.save(); c.translate(round(x),round(y));
    for(let s of [-1,1]) {
      oval(c,'#32183c',s*8,-3+round(s*sin(t*10)),5,3);
      line(c,'#32183c',s*7,-16,s*14,-25,3);
      diamond(c,'#ff7063',s*14+1,-25,3,4);
    }
    c.translate(0,round(sin(t*8)));
    oval(c,'#291941',0,-12,16,11);
    oval(c,'#643976',0,-13,14,9);
    oval(c,'#a45391',-2,-18,9,4);
    oval(c,'#2a2046',0,-11,13,7);
    for(let s of [-1,1]) {
      rect(c,'#ff7957',s*6-2,-14,5,7);
      rect(c,'#ffdd66',s*6-2,-13,4,4);
      line(c,'#32183c',s*11-1,-17,s*2-1,-13,2);
    }
    c.restore();
  }
  function coin(c,x,y,t) {
    const r=round(abs(cos(t*3))*6)+2;
    oval(c,'#aa5123',x,y,r+1,11);
    oval(c,'#ffbd14',x,y-1,r,10);
    oval(c,'#ffe969',x,y-2,r-1,8);
    if(r>4) {
      oval(c,'#eb8316',x,y,r-3,7);
      diamond(c,'#fff2a2',x,y-1,r-4,5);
    }
    gleam(c,'#ffffed',x-r*.6,y-8,round(sin(t*4)*2));
  }

  function gate(c,x,y,t){
    glow(c,x,y-43,75,'#8bfff4',.75);
    for(let j=0;j<7;j++)
      oval(c,['#472752','#b2693e','#ffcd5d','#fff4b3','#684068','#237796','#33d4d7'][j],x,y-43,36-j*1.5,46-j*1.5);
    for(let i=0;i<34;i++){
      const a=t*1.7+i*.65, radius=(i*.83-t*6+300)%25;
      rect(c,i%2?'#fff':'#b1fff0',x+radius*cos(a),y-43+radius*1.36*sin(a),2,2);
    }
    for(let j=-8;j<=8;j++) rect(c,'#fffee2',x+6-abs(j),y-43+j,5);
    rect(c,'#fffee2',x-10,y-45,18,5);
    for(let s of [-1,1]){
      rect(c,'#8d4550',x+s*37-6,y-24,13,24);
      rect(c,'#ffcf52',x+s*37-8,y-26,17,6);
      diamond(c,'#fff5b1',x+s*37,y-35,6,10);
    }
    diamond(c,'#814363',x,y-92,13,17);
    diamond(c,'#ffdf69',x,y-92,11,14);
    diamond(c,'#32b7c8',x,y-92,7,10);
    gleam(c,'#fff',x,y-94,4+round(sin(t*6)));
  }


  window.PixelStage=class PixelStage {
    constructor(canvas,worldIndex,events) {
      this.c=canvas.getContext('2d');
      this.c.imageSmoothingEnabled=false;
      this.events=events;
      this.index=worldIndex;
      this.p=palettes[worldIndex];
      this.clock=0;
      this.cam=0;
      this.fx=[];
      this.coins=[];
      this.blocks=routes[worldIndex].map(([x,y,w,type,offset],i)=>{
        const b={x,y,w,type,base:y,spot:x+offset,amplitude:offset};
        b.image=island(this.p,b);
        if(type==='gate') this.end=x+w;
        if(type==='bug') b.bug=b.spot;
        if(i>0){
          const [prev,py,pw,pt,pos]=routes[worldIndex][i-1];
          const spring=pt==='spring';
          const left=prev+(spring ? pos : pw-12);
          const right=x+20;
          for(let k=1;k<=3;k++){
            const u=k/4;
            this.coins.push({x:left+(right-left)*u,y:py+(y-py)*u-23-sin(Math.PI*u)*(spring?88:61)});
          }
        }
        if(type==='start') for(let j=0;j<3;j++) this.coins.push({x:101+27*j,y:y-41-6*sin(j*1.6)});
        if(type==='bug') for(let j=-1;j<=1;j++) this.coins.push({x:b.spot+j*25,y:y-76+j*j*8});
        return b;
      });
      this.bg=sky(this.p,worldIndex);
      this.clouds=cloudBank(this.p);
      this.hills=[0,1,2,3].map(i=>mountainBand(this.p,i,2100));
      this.save=this.blocks[0];
      this.reset();
      this.invincible=0;
    }
    reset() {
      const b=this.save;
      const x=b.spot || 70;
      this.f={x,y:b.y,vx:0,vy:0,air:1,on:b,coyote:.1,buffer:0,face:1,dash:0,cd:0,hasDash:true};
      this.cam=clamp(x-180,0,this.end-640);
      this.invincible=1.1;
      this.fx.length=0;
    }
    hit(){
      this.reset();
      this.burst(this.f.x,this.f.y-16,'#fff5c4',18);
      this.events.hit();
    }
    burst(x,y,col,n=8){
      for(let j=0;j<n;j++){
        const angle=Math.random()*TAU, magnitude=40+Math.random()*100;
        this.fx.push({x,y,vx:cos(angle)*magnitude,vy:sin(angle)*magnitude-42,col,life:.2+Math.random()*.21});
      }
    }
    update(dt,keys){
      if(this.done||dt<=0) return;
      dt=min(.12,dt);
      const f=this.f;
      if(keys.pressJump) f.buffer=.14;
      if(keys.pressDash && f.cd<=0 && f.hasDash) {
        f.boost=false;
        f.dash=.14; f.cd=.43; f.hasDash=false;
        if(keys.left!==keys.right) f.face=keys.left?-1:1;
        this.burst(f.x,f.y-13,'#9ffbff');
        this.events.sound('dash');
      }
      const steps=Math.ceil(dt*120);
      for(let i=0;i<steps&&!this.done;i++) this.tick(dt/steps,keys);
    }
    tick(dt,k) {
      const f=this.f;
      this.clock+=dt;
      this.invincible-=dt;
      for(const part of this.fx) {
        part.life-=dt; part.x+=part.vx*dt; part.y+=part.vy*dt; part.vy+=dt*260;
      }
      while(this.fx.length&&this.fx[0].life<0) this.fx.shift();
      for(const b of this.blocks) {
        if(b.type==='lift'){
          b.y=b.base+sin(this.clock*1.83+b.x)*b.amplitude;
          if(f.on===b) f.y=b.y;
        }
        if(b.type==='bug'&&b.bug) b.bug=b.spot+sin(this.clock*1.7+b.x)*36;
        if(b.spring>0) b.spring-=dt;
      }
      const dir=Number(!!k.right)-Number(!!k.left);
      f.buffer-=dt; f.cd-=dt; f.dash-=dt;
      if(f.on) { f.coyote=.1; f.hasDash=f.cd<=0; }
      else f.coyote-=dt;
      if(f.dash<=0) {
        if(dir) f.face=dir;
        f.vx=approach(clamp(f.vx,-185,185),dir*185,(dir===0&&f.on ? 1800 : f.on?1420:1030)*dt);
      }
      if(f.buffer>0 && (f.coyote>0 || f.air>0)) {
        const second=f.coyote<=0;
        f.buffer=0; f.on=null; f.coyote=0; f.dash=0; f.boost=false;
        if(second) f.air--;
        f.vy=second?-354:-391;
        this.events.sound(second?'double':'jump');
        this.burst(f.x,f.y,second?'#72fcee':'#fff7db',second?14:7);
      }
      if(f.dash>0) {
        f.vx=485*f.face; f.vy=0;
        this.fx.push({x:f.x,y:f.y-9-Math.random()*20,vx:-100*f.face,vy:0,col:'#8bfff2',life:.14});
      } else if (!f.on) f.vy=min(620,f.vy+dt*(f.boost?745:f.vy<0&&!k.jump?1420:1030));
      f.x=clamp(f.x+f.vx*dt,13,this.end-14);
      const prev=f.y;
      f.y+=f.vy*dt;
      if(f.y<54){ f.y=54; f.vy=max(0,f.vy); }
      if (f.on && (f.x<f.on.x-6 || f.x>f.on.x+f.on.w+6)) f.on=null;
      for(const b of this.blocks) {
        if(f.x < b.x-6 || f.x>b.x+b.w+6) continue;
        if(!f.on && f.vy>=0 && prev<=b.y+1 && f.y>=b.y) {
          if(f.vy>210) this.burst(f.x,b.y-2,'#fffade',6);
          f.y=b.y; f.vy=0; f.on=b; f.air=1; f.hasDash=true; f.boost=false;
        }
        if(b.bug && abs(f.x-b.bug)<23 && f.y>b.y-25 && f.y<b.y+29) {
          if(f.dash>0 || (prev<=b.y-13 && f.vy>0)){
            this.burst(b.bug,b.y-13,'#ffbc4e',21);
            b.bug=null;
            if(f.dash<=0){ f.vy=-296; f.air=1; f.on=null; }
            this.events.sound('stomp');
          } else if(this.invincible<=0) return this.hit();
        }
        if(b===f.on && b.type==='spring' && abs(f.x-b.spot)<19) {
          b.spring=.28;
          f.dash=0; f.vx=clamp(f.vx,-185,185);
          f.boost=true; f.vy=-463; f.coyote=0; f.air=1; f.on=null;
          this.events.sound('double');
          this.burst(f.x,f.y,'#7dffff',14);
        }
        if(b.type==='flag' && this.save.x<b.x && f.x>=b.spot-12 && f.y<=b.y+4) {
          this.save=b;
          this.events.sound('checkpoint');
          this.burst(b.spot,b.y-50,'#f9fead',24);
        }
        if(b.type==='gate' && abs(f.x-b.spot)<30 && f.y<=b.y+3 && f.y>b.y-93) {
          this.done=true;
          this.events.finish(); return;
        }
      }
      if(f.y>426) return this.hit();
      for(const a of this.coins) {
        if(!a.got && abs(a.x-f.x)<21 && a.y>f.y-52 && a.y<f.y+9) {
          a.got=true;
          this.burst(a.x,a.y,'#fff592',11);
          this.events.coin();
        }
      }
      const target=clamp(f.x-189,0,this.end-640);
      this.cam+=(target-this.cam)*(1-Math.exp(-9*dt));
    }
    backdrop(c,t,cam){
      const p=this.p;
      c.drawImage(this.bg,0,0);
      if(this.index===2) for(let j=0;j<25;j++) gleam(c,'#fff',j*151%633,j*61%149,round(2*sin(t*3+j)));
      const drift=round(cam*.13+t*4)%1180;
      c.drawImage(this.clouds,-drift,0);
      c.drawImage(this.clouds,1180-drift,0);
      for(let i=0;i<4;i++){
        c.drawImage(this.hills[i],-round(cam*(.08+i*.14)),0);
        if(i===1) {
          const x=round(526-cam*.28);
          for(let j=0;j<2;j++){
            const a=x+j*662;
            if(a<-105||a>745)continue;
            oval(c,p.hills[1],a,202,103,31,2);
            oval(c,p.hillsLit[1],a,191,90,21,2);
            // The stream drops over the far island and disappears behind nearer peaks.
            const left=a-63;
            rect(c,p.hillsLit[0],left,201,19,159);
            rect(c,p.clouds[1],left+3,201,8,159);
            for(let k=0;k<18;k++){
              const dy=202+floor((k*31+t*104)%160);
              rect(c,p.clouds[3],left+((7*k)%17),dy,2,3+k%6);
            }
            for(let k=0;k<5;k++) oval(c,p.hillsLit[0],left+3*k,201+sin(k+t*4)*2,4,3);
            c.globalAlpha=.84;
            [mill,pagoda,observatory][this.index](c,a,176,t);
            c.globalAlpha=1;
          }
        }
        if(i===2) {
          for(let j=0;j<4;j++){
            const x=round(245+452*j-cam*.43);
            if(x<-110||x>750) continue;
            oval(c,p.hills[2],x,235,112,38,2);
            oval(c,p.hillsLit[2],x,211,101,14,2);
            const palette=this.index===2?['#4a448d','#5c549f','#8164c4','#a77be7','#c787eb']:
              [p.hills[2],p.hills[2],p.hillsLit[2],p.hillsLit[2],p.hillsLit[1]];
            for(let k=0;k<4;k++){
              rect(c,p.hills[2],x-66+k*36,165+(k%2)*15,5,38-(k%2)*15);
              puffs(c,x-62+k*36,165+(k%2)*15,23,palette,seed(j*30+k));
            }
          }
        }
      }
      c.globalAlpha=.75;
      if(this.index===0) for(let j=0;j<2;j++) balloon(c,round(278+j*474-cam*.195),round(91+7*sin(t*1.2+j)));
      if(this.index===1) for(let j=0;j<9;j++){
        const x=(j*357+147)%1100-cam*.17+sin(t*.8+j)*4;
        const y=145-((t*4+57*j)%180);
        if(x>0&&x<640) lantern(c,round(x),round(y),t,4+j%6);
      }
      if(this.index===2){
        const u=(t%5)*.72;
        if(u<1) {
          const sx=350-round(222*u),sy=25+round(106*u);
          c.globalAlpha=sin(Math.PI*u);
          for(let i=0;i<24;i++) {
            rect(c,'#d4fcff',sx+2*i,sy-i,3,2);
            c.globalAlpha*=.95;
          }
          c.globalAlpha=sin(Math.PI*u);
          gleam(c,'white',sx,sy,5);
        }
      }
      c.globalAlpha=.75;
      for(let j=0;j<6;j++){
        const x=676-((t*17+cam*.23+559+16*j)%710), y=105+sin(t*2+j)*4+abs(j-2)*6;
        const h=3*sin(t*5+j);
        line(c,p.hills[3],x,y,x-5,y-h,2); line(c,p.hills[3],x,y,x+5,y-h,2);
      }
      c.globalAlpha=1;
    }
    draw(){
      const c=this.c,t=this.clock,cam=round(this.cam),f=this.f;
      c.save();
      this.backdrop(c,t,cam);
      c.translate(-cam,0);
      for(const b of this.blocks){
        if(b.x+b.w<cam-50||b.x>cam+690) continue;
        const x=b.spot,y=round(b.y);
        c.drawImage(b.image,b.x-50,y-175);
        if(b.bug) bug(c,b.bug,y,t);
        if(b.type==='gate')gate(c,x,y,t);
        if(b.type==='flag'){
          const lit=this.save===b;
          rect(c,'#562c52',x-3,y-67,7,67);
          rect(c,'#ffdc85',x-1,y-67,3,67);
          for(let i=0;i<34;i++) rect(c,lit?'#04d2bd':'#50419c',x+3+i,y-57+sin(i*.18-t*5)*2,1,23-max(0,i-23)*2);
          diamond(c,'#fff7c5',x+16,y-46,6,8);
          diamond(c,lit?'#67ffed':'#f8c742',x,y-69,8,12);
          if(lit) glow(c,x,y-69,29,'#60fffa',.85);
          gleam(c,'white',x,y-69,3);
        }
        if(b.type==='spring'){
          rect(c,'#322654',x-19,y-10,38,12); rect(c,'#04b6bd',x-17,y-8,34,5);
          rect(c,'#c3fff4',x-18,y-10,36,3);
          for(let i=0;i<2;i++){
            const sy=y-18-i*10+3*sin(t*6);
            for(let s of [-1,1]) line(c,'#aaffed',x-1,sy-5,x+8*s-1,sy+1,3);
          }
        }
        if(b.type==='lift') for(let s of [b.x+15,b.x+b.w-13]){
          rect(c,'#32c3f7',s-3,y+24,6,8+sin(t*20)*3);
          rect(c,'#adfffa',s-1,y+24,2,12+sin(t*20)*4);
        }
      }
      for(const a of this.coins)
        if(!a.got&&a.x>=cam-14&&a.x<cam+656) coin(c,a.x,a.y+sin(t*3+a.x*.05)*3,t+a.x*.01);
      for(const part of this.fx) if(part.life>0) rect(c,part.col,part.x,part.y,part.life*11,part.life*8);
      if(f.on) oval(c,'#22355375',f.x,f.y,17,3);
      if(this.invincible>0&&sin(t*31)>0)c.globalAlpha=.48;
      fox(c,f.x,f.y,f,t);
      c.restore();
      for(let i=0;i<35;i++){
        const x=((i*151+7500-t*17-cam*.82)%715+715)%715;
        const y=round(98+((i*113+t*16)%280)+sin(i+t*2)*9);
        rect(c,this.p.motes[i%3],x+sin(t+i)*10,y,2+sin(i+t*4),2);
      }
    }
  };
})();

