// 风屿奇旅 · Original score & sound effects. No audio files or network access.
(() => {
  'use strict';
  // Each bar is eight eighth notes. Numbers are scale degrees, letters start
  // at the tenth degree. A dash holds the preceding note and dots are rests.
  const scores = [
    {
      tonic: 62, tempo: 110, swing: .065,
      harmony: '1564412513654265' + '6425145564512451',
      tune: [
        '..35.6-8','9--.57--','6-3-2.13','5---....',
        '..46.8-9','a--.853-','4.6-5432','5---..23',
        '5-35.6-8','7--.5-32','3-6-89a-','9---.875',
        '6-.4.68-','9-8-6-42','5-7-9--7','8---....',
        '..6-8.9a','b--.a-86','9.8-6-42','5---.357',
        '8-5-3.58','6--.4864','5-9-7.52','5---....',
        '.36-8-9a','b-86.4-6','9-7-57-9','a---..85',
        '6.42.46-','8-6-5-43','2-57.9-7','8----...'
      ]
    },
    {
      tonic: 60, tempo: 96, swing: .13,
      harmony: '4615425136452615' + '4165243516544251',
      tune: [
        '.34-65.4','3--.1.36','5-8-5---','2---...3',
        '4.6-8-64','2-.46.8-','7---.25-','3---....',
        '.57-.975','6-38.6-3','4.68.6-4','5---.235',
        '6-4-2.46','8--.98.6','5.31.3-5','2----...',
        '.68-6-48','a-.85-3-','.68-9a-8','7---....',
        '.24-6-48','a-98.6-4','3.57.9-7','5---...5',
        '8-3-5.8-','9--.7.52','3-6-8.9a','b---a-86',
        '8-64..46','9-.86.4-','5.72.5-7','8----...'
      ]
    },
    {
      tonic: 58, tempo: 88, swing: 0,
      harmony: '6415263514362451' + '4265314564156425',
      tune: [
        '6---.389','a---8-64','5---..38','9----...',
        '.24-6--8','a---9-83','7-.53--2','5----...',
        '.35-8.9-','a---.864','7-53..75','6----.38',
        '9---6-42','4-68.6-4','5--29-7-','8----...',
        '..46b---','9-86.4-2','3-6-8.9a','9---..75',
        '7--.953-','5---38-a','b-86.468','9----...',
        'a---8-63','4---6.89','a-8-5-38','9-----..',
        '.36-8-63','4---..68','9--86-42','5----...'
      ]
    }
  ];
  const scale = [0,2,4,5,7,9,11];
  const chord = [
    [], [1,3,5,9], [2,4,6,8], [3,5,7,9], [4,6,8,10], [5,7,9,12], [6,8,10,12]
  ];
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  let ctx, master, fx, room, scoreBus, air, waves, timer;
  let scene = 'menu', world = 0, muted = false;
  let cursor = 0, due = 0, saved = null, lastCoin = -1, streak = 0;
  const lastFx = Object.create(null);

  function volume(dest, amount) {
    const out = ctx.createGain();
    out.gain.value = amount;
    out.connect(dest);
    return out;
  }
  function init() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -13;
    limiter.ratio.value = 4;
    limiter.knee.value = 10;
    limiter.connect(ctx.destination);
    master = volume(limiter, muted || document.hidden ? 0 : .82);
    fx = volume(master, 1);
    const wave = partials => ctx.createPeriodicWave(
      new Float32Array(partials.length + 1), new Float32Array([0,...partials]));
    waves = {
      flute: wave([1,.23,.12,.052,.024,.008]),
      harp: wave([1,.56,.19,.04,.12,.05,.024,.04]),
      wood: wave([1,.22,.30,.07,.03]),
      chip: wave([1,.73,.32,0,-.18,-.19,-.1,0,.07,.09,.05]),
      pulse: wave([1,0,.33,0,.2,0,.14,0,.11,0,.09])
    };
    const rate = ctx.sampleRate;
    air = ctx.createBuffer(1,Math.round(.85*rate),rate);
    const noise = air.getChannelData(0);
    for (let i=0; i<noise.length; i++) noise[i] = 2*Math.random()-1;
    // Short stereo reflections with a diffuse tail.
    const ir = ctx.createBuffer(2,Math.round(.94*rate),rate);
    for (let ch=0; ch<2; ch++) {
      const a = ir.getChannelData(ch);
      let z=0;
      for (let i=Math.round((.019+.006*ch)*rate); i<a.length; i++) {
        z = .72*z + .28*(Math.random()*2-1);
        a[i] = z*(1-i/a.length)**4;
      }
    }
    room = ctx.createConvolver();
    room.buffer = ir;
    room.connect(volume(master,.25));
    fx.connect(volume(room,.5));
    ctx.onstatechange = () => { if (ctx.state === 'running') start(); };
  }
  // Short-lived voice envelopes. Web Audio schedules and frees the sources.
  function voice(out, source, when, len, level, attack, pan=0, hold=0) {
    let target = out;
    if (pan && ctx.createStereoPanner) {
      target = ctx.createStereoPanner();
      target.pan.value = pan;
      target.connect(out);
    }
    const env = volume(target,0);
    const g = env.gain;
    g.setValueAtTime(0,when);
    g.linearRampToValueAtTime(level,when+attack);
    if (hold>0) g.linearRampToValueAtTime(.8*level,when+attack+hold);
    g.exponentialRampToValueAtTime(.0001,when+len);
    source.connect(env);
  }
  function note(out, t, type, f, length, gain, pan=0, attack=.006, end=0, hold=0) {
    const osc = ctx.createOscillator();
    if (waves[type]) osc.setPeriodicWave(waves[type]);
    else osc.type = type;
    osc.frequency.setValueAtTime(f,t);
    if (end) osc.frequency.exponentialRampToValueAtTime(end,t+length*.82);
    voice(out,osc,t,length,gain,attack,pan,hold);
    osc.start(t);
    osc.stop(t+length+.012);
  }
  function breeze(out, t, freq, end, len, gain, pan=0, attack=.01) {
    const src=ctx.createBufferSource(), filter=ctx.createBiquadFilter();
    src.buffer=air;
    filter.type='bandpass';
    filter.Q.value=.92;
    filter.frequency.setValueAtTime(freq,t);
    filter.frequency.exponentialRampToValueAtTime(end,t+len);
    src.connect(filter);
    voice(out,filter,t,len,gain,attack,pan);
    src.start(t,Math.random()*.12);
    src.stop(t+len+.01);
  }
  function beatLength() {
    if (scene==='menu') return 30/91;
    if (scene==='win') return 30/98;
    return 30 / (scores[world].tempo + (scene==='pixel' ? 32 : 0));
  }
  function score(t, step, e) {
    const chip = scene==='pixel', calm = scene==='menu'||scene==='win';
    const s = scores[world], i=step%8, bar=Math.floor(step/8)%32;
    const b = Math.floor(bar/8), repeat=Math.floor(step/256)%2;
    const c=+s.harmony[bar], parts=chord[c];
    const pitch = d => hz(s.tonic + scale[(d-1)%7] + 12*Math.floor((d-1)/7));
    const tones = parts.map(pitch);
    const bass = tones[0]/(c>=4 ? 4 : 2);
    const play = (...args) => note(scoreBus,t,...args);
    const wind = (...args) => breeze(scoreBus,t,...args);
    const quiet = calm || (b===2 && bar%8<4) || (repeat && b===0);
    const cadence = bar%8===7 && i>=4;
    const cell = s.tune[bar], d=parseInt(cell[i],16);

    if (d) {
      let span=1;
      while (cell[i+span]==='-') span++;
      const f=pitch(d);
      if (chip) {
        play(b%2 ? 'pulse' : 'chip',f,e*(span+.04),.065,0,.004,0,e*(span-.32));
      } else if (quiet || world===2 && b%2===0) {
        play('harp',f,.74+span*e,.081,.09,.008);
        play('sine',2.005*f,.26+span*.09,.027,-.16,.004);
      } else {
        play('flute',f*.998,span*e+.19,.073,.1,.032,f*1.004,span*e*.68);
        play('sine',f*2.002,.35,.024,-.18,.011);
      }
    }
    // Plucked strings answer the lead. Chord inversions keep the inner
    // voices below the melody, and the last half-bar of each phrase rests.
    const strings = [
      '0.213.12','0.12.312','0.12.13.','0.213.1.'
    ][(world+b+repeat)%4];
    const p = +strings[i];
    if (!cadence && Number.isFinite(p)) {
      const f = tones[p] / (c>=3 || p>1 ? 2 : 1);
      if (chip) play('pulse',f,.15,.026,-.28,.003,0,.055);
      else play('harp',f,.8,.044,-.31,.007);
    }
    if (!chip && i===0 && (calm || b!==0 || world===2)) {
      for (let k=1;k<4;k++) {
        const f=tones[k]/2;
        play('flute',f,10*e,.013,k%2 ? .45 : -.42,.22,f*.996,4*e);
      }
    }
    if (!cadence && (i===0 || i===4 || (i===7 && !quiet && bar%2))) {
      const f = i===4 ? bass*1.5 : bass;
      if (chip) play('triangle',f,e*1.9,.085,0,.005,0,.09);
      else play('wood',f,e*(i===0 ? 4.5 : 3),i===0 ? .084 : .056,0,.012);
    }
    if (cadence || calm || (quiet && !chip)) return;
    if (i===0 || i===4 || (i===3 && b===3)) {
      play('sine',155,.21,.098,0,.005,48);
    } else if (i===2 || i===6) {
      wind(2300,820,.14,.052,-.22,.003);
      play(chip?'triangle':'wood',chip?255:365,.08,.029,-.18,.003,235);
    } else {
      wind(7800,4500,i===7 ? .13 : .083,i===5 ? .026 : .02,.28,.003);
    }
  }
  function tick() {
    if (!scoreBus || ctx.state!=='running') return;
    const now=ctx.currentTime, e=beatLength();
    // If drawing stalls, skip missed beats instead of replaying a burst.
    if (due<now-.035) {
      const skip=Math.ceil((now-due)/e);
      cursor+=skip;
      due+=skip*e;
    }
    while (due<now+.31) {
      const swing = scene==='pixel' ? .025 : scores[world].swing;
      score(due+(cursor%2)*swing*e,cursor,e);
      due+=e;
      cursor++;
    }
  }
  function start() {
    if (!ctx || timer || muted || document.hidden || scene==='pause' || ctx.state!=='running') return;
    scoreBus=volume(master,.001);
    scoreBus.gain.setTargetAtTime(scene==='pixel' ? .66 : .8,ctx.currentTime,.035);
    if (scene!=='pixel') scoreBus.connect(room);
    due = ctx.currentTime+(scene==='win' ? 1.08 : .035);
    tick();
    timer=window.setInterval(tick,70);
  }
  function stop() {
    if (timer) window.clearInterval(timer);
    timer=null;
    if (!scoreBus) return;
    const old=scoreBus;
    old.gain.setTargetAtTime(0,ctx.currentTime,.032);
    window.setTimeout(()=>old.disconnect(),230);
    scoreBus=null;
  }
  function switchScene(name,index=world) {
    const next = scores[index] ? +index : 0;
    if (name===scene && next===world) return;
    stop();
    if (name==='pause') saved={scene,world,cursor};
    else {
      cursor = scene==='pause' && saved && saved.scene===name && saved.world===next ? saved.cursor : 0;
      saved=null;
    }
    scene=name;
    world=next;
    start();
  }
  function sync() {
    if (!ctx) return;
    const off=muted||document.hidden;
    master.gain.setTargetAtTime(off ? 0 : .82,ctx.currentTime,.018);
    if (off) stop(); else start();
  }
  function unlock() {
    if (muted || document.hidden) return;
    if (!ctx) {
      try { init(); } catch (_) { ctx=null; return; }
    }
    if (!ctx) return;
    if (ctx.state==='suspended' || ctx.state==='interrupted') ctx.resume().catch(()=>{});
    start();
  }
  function sound(name) {
    if (!ctx || muted || document.hidden || ctx.state==='closed') return;
    const t=ctx.currentTime+.006;
    if (t-(lastFx[name]??-10) < (name==='glide' ? .38 : .037)) return;
    lastFx[name]=t;
    const chip=scene==='pixel';
    const swoop = (f,g,d,v,type='flute',offset=0) =>
      note(fx,t+offset,chip ? 'pulse' : type,f,d,v*(chip ? .7 : 1),0,.007,g,.018);
    const puff = (f,g,d,v) => breeze(fx,t,f,g,d,v,0,.024);
    const bells=(notes,space,d,v) => notes.forEach((n,i)=>{
      const f=hz(n), on=t+i*space;
      note(fx,on,chip ? 'chip' : 'flute',f,d,v*(chip ? .62 : 1),i%2 ? .15 : -.15);
      if (!chip) note(fx,on,'sine',f*2.008,d*.48,v*.34,i%2 ? -.2 : .2,.003);
    });
    switch(name) {
      case 'jump': swoop(292,735,.205,.095); puff(700,2450,.19,.05); break;
      case 'double': swoop(523,1060,.21,.085); bells([86,90],.063,.31,.047); break;
      case 'dash': puff(4800,380,.36,.215); swoop(290,85,.19,.067,'sine'); break;
      case 'stomp': swoop(250,48,.23,.155,'wood'); puff(1900,220,.15,.12); break;
      case 'checkpoint': bells([69,74,78,81],.085,.72,.105); break;
      case 'win':
        bells([74,78,81,86,85,88,90],.122,1.1,.111);
        [50,57,62,69,74].forEach(n=>note(fx,t+.731,'flute',hz(n),1.65,.068,0,.038));
        break;
      case 'pop': swoop(427,943,.103,.086,'sine'); break;
      case 'coin': {
        streak=t-lastCoin<.61?(streak+1)%6:0;
        lastCoin=t;
        const n=[78,81,83,86,88,90][streak];
        bells([n,n+7],.056,.344,.076);
        break;
      }
      case 'hit': swoop(240,63,.33,.142,'harp'); swoop(322,112,.21,.082,'wood'); puff(2200,360,.27,.15); break;
      case 'portal': puff(350,5450,.69,.12); bells([62,69,74,78,81,86,90],.072,.88,.084); break;
      case 'star': bells([78,81,86,90,93],.068,.78,.086); break;
      case 'click': swoop(754,1050,.071,.092,'sine'); break;
      case 'bounce': swoop(152,676,.30,.157,'wood'); swoop(355,1399,.24,.052,'sine',.064); break;
      case 'heart': bells([74,81,78,86],.087,.55,.085); break;
      case 'glide': puff(3600,960,.69,.106); break;
      case 'fall': swoop(560,101,.6,.095); swoop(745,134,.54,.043,'sine',.078); break;
    }
  }
  document.addEventListener('visibilitychange',sync);
  function mute(value) {
    const toggledOn=muted && !value;
    muted=!!value;
    if (toggledOn) unlock();
    sync();
  }
  window.music={unlock,mute,scene:switchScene,play:sound};
})();
