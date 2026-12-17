// Crisp initial contact over a warmer card tap, with a lighter click for controls.
// All sound is generated locally. Reuse the samples and let Web Audio schedule
// each contact rather than waking the main thread for a whole deal.
(() => {
  'use strict';

  const rate = 48000;
  // Resonant frequency, decay time in ms, relative strength. The short,
  // unevenly spaced resonances keep the attack percussive instead of pitched.
  const modes = {
    card: [
      [140, 9.3, .22], [239, 7.4, .35], [363, 6.4, .52], [544, 5.9, .42],
      [823, 4, .32], [1060, 3, .27], [1583, 2.3, .26],
      [2250, 1.65, .23], [3273, 1, .14], [4610, .55, .08]
    ],
    ui: [
      [568, 3.7, .22], [862, 3.6, .34], [1264, 2.7, .34],
      [1610, 2, .36], [2408, 1.7, .28], [3173, 1.2, .2], [4585, .63, .12]
    ],
    edge: [
      [460, 4.8, .25], [623, 3.5, .29], [1005, 2.5, .44],
      [1711, 2, .4], [2408, 1.5, .31], [3231, 1.2, .18], [4832, .7, .14]
    ]
  };
  const choose = (lo, hi) => lo + Math.random() * (hi - lo);
  const fraction = v => Math.max(0, Math.min(1, Number(v) / 100 || 0));
  let context, buses;
  const samples={}, instrumentBank=new Map();
  const mono=(length,sampleRate)=>context?context.createBuffer(1,length,sampleRate):
    new AudioBuffer({length,numberOfChannels:1,sampleRate});
  let level = {card: .8, ui: .55, music: 0}, silent = false;
  let bandNow, musicUnlocked=false;
  const active = new Set();

  function render(bus) {
    const card = bus === 'card', edge = bus === 'edge';
    const buffer = mono(Math.round(rate * (card ? .084 : .044)), rate);
    const out = buffer.getChannelData(0);
    const contacts = new Float32Array(out.length);
    // A firmer first contact and a short travel time give the tap a clear edge.
    const bottom = Math.round(rate * (card ? choose(.0025, .0033) : choose(.0015, .002)));
    contacts[0] = card ? .79 : .88;
    contacts[bottom] = 1;
    contacts[Math.round(bottom * 2.28)] = card ? .16 : .11;
    let grain = 0;
    for (let i = 0; i < out.length; ++i) {
      grain = .63 * grain + .37 * choose(-1, 1);
      contacts[i] += grain * .075 * Math.exp(-i / (rate * (card ? .004 : .002)));
    }
    for (const [hz, decay, gain] of modes[bus]) {
      const w = 2 * Math.PI * hz * choose(.975, 1.025) / rate;
      const r = Math.exp(-1000 / (rate * decay));
      const a = 2 * Math.cos(w) * r, b = r * r;
      const drive = Math.sin(w) * gain * choose(.93, 1.07);
      let last = 0, prev = 0;
      for (let i = 0; i < out.length; ++i) {
        const y = drive * contacts[i] + a * last - b * prev;
        out[i] += y;
        prev = last;
        last = y;
      }
    }
    // Keep the transient short and clear without raising the output peaks.
    let filtered = 0, peak = 0, tooth = 0, fibre = 0;
    for (let i = 0; i < out.length; ++i) {
      // The stiff edge snaps first, with a softer paper scrape behind it.
      // Two noise bands are synthesized once, never during an animation.
      const ms = 1000 * i / rate;
      const noise = choose(-1, 1);
      tooth += (noise - tooth) * .46;
      fibre += (tooth - fibre) * .18;
      const snap = (tooth - fibre) * (edge ? .88 : .47) * Math.exp(-ms / 1.65);
      const scrape = fibre * (card ? .22 : edge ? .64 : .08) *
        Math.min(ms * .45, 1) * Math.exp(-ms / (edge ? 7.1 : 5.3));
      filtered += (out[i] + snap + scrape - filtered) * (card ? .48 : .58);
      const fade = Math.min(1, i / 4, (out.length - i - 1) / 128);
      out[i] = Math.tanh(1.12 * filtered) * fade;
      peak = Math.max(peak, Math.abs(out[i]));
    }
    const scale = (card ? .53 : edge ? .38 : .245) / peak;
    for (let i = 0; i < out.length; ++i) out[i] *= scale;
    return buffer;
  }

  // A card brushing another card produces a moving band of friction, with
  // roughness varying as the pressure shifts between the thumb and the edge.
  // Cache short independent grains so dealing never computes a sound per frame.
  const paperLengths={glide:.168,lift:.075,leaf:.023,air:.142,flex:.101};
  function paper(kind) {
    const length=paperLengths[kind];
    const buffer=mono(Math.floor(length*rate),rate);
    const out=buffer.getChannelData(0);
    const speed=choose(.8,1.22),scatter=choose(0,1);
    const leaf=kind==='leaf',lift=kind==='lift',air=kind==='air',flex=kind==='flex';
    let treble=0,body=0,bottom=0,felt=0,low=0,grain=1,target=1,next=0,peak=.001;
    for(let i=0;i<out.length;i++){
      const x=i/out.length;
      if(i>=next){
        next=i+Math.floor(choose(11,155)*speed);
        target=choose(.27,1.3);
      }
      grain+=.033*(target-grain);
      const moving=Math.sin(Math.PI*x);
      treble+=(choose(-1,1)-treble)*(.37+.14*moving);
      body+=(treble-body)*speed*(air?.104:.31);
      bottom+=(body-bottom)*(.05+.037*moving);
      felt+=(body-felt)*(.042+.07*moving);
      low+=(felt-low)*.012;
      const noise=leaf?(treble-body)*.7+body-bottom:
        (treble-body)*(air?.008:.125)+(body-bottom)*.41+(felt-low)*1.22;
      const grainRoll=.8+.14*Math.sin(2*Math.PI*(scatter+x*speed*9))+.06*Math.sin(57*x*x);
      const shape=leaf?Math.exp(-6*x):lift?(1-x)*(.37+.74*Math.exp(-((x-.31)**2)/.024)):
        air?moving*moving:moving*(1.22-.73*x)+.21*Math.exp(-38*x);
      const tip=leaf?.19*Math.sin(115*x*speed)*Math.exp(-15*x):0;
      const fade=Math.min(1,i/(leaf?5:69),(out.length-i-1)/80);
      if(flex){
        // A bowed card springs flat. The stiff corner snaps, followed by a
        // softer, lower vibration travelling across the face of the card.
        const phase=2*Math.PI*speed*(15*x+5*(1-Math.exp(-12*x)));
        const bodyTone=(.31*Math.sin(phase)+.13*Math.sin(2.41*phase+.4))*Math.exp(-8*x);
        const snap=.86*Math.exp(-54*x)+.42*Math.exp(-((x-.19)**2)/.001);
        out[i]=(bodyTone+noise*grain*(snap+moving*(1-x)*.6))*fade;
      }else out[i]=(noise*grainRoll*grain*shape+tip)*fade;
      peak=Math.max(peak,Math.abs(out[i]));
    }
    const level=({glide:.142,lift:.21,leaf:.43,air:.076,flex:.28})[kind]/peak;
    for(let i=0;i<out.length;i++)out[i]*=level;
    return buffer;
  }

  const kit=['keys','brush','kick','bass','sax','saxSoft','snare','hat','ride'];
  const materials=[...Object.keys(modes),...Object.keys(paperLengths)];
  function fillBank(kind){
    const bank=samples[kind]??=[];
    const friction=Object.hasOwn(paperLengths,kind);
    while(bank.length<(friction?5:4))bank.push(friction?paper(kind):render(kind));
  }

  // AudioBuffer does not need a running AudioContext. Bake samples in small
  // idle batches while the intro is showing. A very early click completes
  // any missing work synchronously, retaining Web Audio user activation.
  function prewarm(){
    if(!window.requestIdleCallback||!window.AudioBuffer||!window.AudioContext)return;
    const queue=[...materials,...Object.keys(strokes),...kit,'trumpet'];
    function chunk(deadline){
      if(document.hidden||silent||context)return;
      const start=performance.now();
      do{
        const name=queue.shift();
        if(materials.includes(name))fillBank(name);
        else if(Object.hasOwn(strokes,name))bake(name);
        else if(level.music||name==='trumpet')sample(name);
      }while(queue.length&&performance.now()-start<5&&deadline.timeRemaining()>4);
      if(queue.length)requestIdleCallback(chunk);
    }
    requestIdleCallback(chunk);
  }
  function unlock() {
    musicUnlocked=true;
    ensureContext();
    syncJazz();
  }

  function ensureContext() {
    if (silent || !window.AudioContext) return;
    try {
      if (!context || context.state === 'closed') {
        context = new AudioContext({latencyHint: 'interactive'});
        nextCard=0;
        buses = {};
        for (const name of ['card', 'ui', 'music']) {
          const bus = context.createGain();
          bus.gain.value = level[name];
          if(name==='card'&&context.createWaveShaper){
            // Keep the normal attack intact. Round only the peaks of
            // overlapping deals or several players acting together.
            const soft=context.createWaveShaper();
            soft.curve=Float32Array.from({length:1025},(_,i)=>{
              const x=i/512-1,v=Math.abs(x);
              return v<.66?x:Math.sign(x)*(.66+.18*Math.tanh((v-.66)/.18));
            });
            bus.connect(soft).connect(context.destination);
          }else bus.connect(context.destination);
          buses[name] = bus;
        }
        for(const kind of materials)fillBank(kind);
        syncJazz();
      }
      if (context.state === 'suspended' || context.state === 'interrupted') {
        context.resume().catch(() => {});
      }
    } catch {
      // A browser without an output device can still play the game.
      context?.close().catch(() => {});
      context = null;
    }
  }

  function set(cardVolume, uiVolume, muted, musicVolume=0) {
    level = {card: fraction(cardVolume), ui: fraction(uiVolume), music: fraction(musicVolume)};
    silent = !!muted;
    if(silent||!level.card)nextCard=0;
    if (!context) return;
    const now = context.currentTime;
    for (const name of ['card', 'ui', 'music']) {
      const gain = buses[name].gain;
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(silent ? 0 : level[name], now, name==='music'?.012:.003);
    }
    // Cancel pending deals too, so unmuting can't restart an old sequence.
    for (const voice of active) {
      if (silent || !level[voice.bus]) voice.source.stop(now + .012);
    }
    syncJazz();
  }

  function click(bus, start, speed, weight, surface=bus, pan=0) {
    const source = context.createBufferSource();
    const volume = context.createGain();
    source.buffer=typeof surface==='string'?variation(samples[surface]):surface;
    source.playbackRate.value = speed * choose(.97, 1.03);
    volume.gain.value = weight * choose(.93, 1);
    source.connect(volume);
    const stereo = pan && context.createStereoPanner ? context.createStereoPanner() : null;
    if(stereo){
      stereo.pan.value = pan;
      volume.connect(stereo).connect(buses[bus]);
    }else volume.connect(buses[bus]);
    const voice = {source, start, bus};
    active.add(voice);
    source.onended = () => {
      source.disconnect();
      volume.disconnect();
      stereo?.disconnect();
      active.delete(voice);
    };
    source.start(start);
  }

  // A single playable sample for each card. Mix picked layers ahead of time,
  // so two consecutive cards can have different edges, bends and landings
  // without multiplying the number of live audio nodes. Each recipe lists
  // [material, delay in ms, speed, weight].
  const strokes={
    pick:[['leaf',0,1.1,.43],['lift',0,1.3,.72]],
    draw:[['edge',0,.92,.66],['leaf',4,1,.64],['lift',1,1.28,.69],['glide',12,1.05,.92],
      ['flex',37,1.09,.58],['edge',135,1.14,.52],['card',141,1.08,.66]],
    deal:[['edge',0,1.06,.6],['leaf',2,1.36,.58],['glide',8,1.29,.91],
      ['flex',49,1.24,.57],['card',129,.96,.74],['leaf',134,1.03,.39]],
    take:[['lift',0,1.04,.84],['leaf',4,.87,.47],['flex',37,1.03,.82],
      ['glide',51,1.12,.7],['edge',186,.97,.69],['leaf',194,.81,.36]],
    give:[['edge',0,.96,.59],['leaf',2,.92,.61],['flex',7,.85,.81],['glide',10,.89,.94],
      ['air',54,.87,.91],['edge',162,1.12,.51],['card',169,.94,.71]],
    play:[['flex',0,.92,.83],['glide',0,1.52,.91],['leaf',64,1.16,.44],
      ['card',99,.91,.91],['edge',104,1.14,.47],['leaf',117,.86,.28]],
    flip:[['lift',0,1.25,.78],['flex',23,.81,.85],['air',38,.91,.89],
      ['edge',101,1.27,.6],['leaf',107,1.24,.46],['card',202,1,.87]],
    return:[['leaf',0,.84,.57],['glide',0,.99,.91],['flex',93,1.08,.59],
      ['card',197,.86,.88],['leaf',204,1.13,.53]],
    setAside:[['glide',0,1.28,.98],['flex',12,1.21,.61],['edge',123,.88,.5],['card',137,.96,.73]],
    move:[['glide',0,1.51,.9],['leaf',42,1.16,.32],['edge',106,.93,.56],['card',113,1.13,.53]],
    rotate:[['leaf',0,1.1,.47],['glide',6,1.12,.85],['flex',31,1.1,.74],['edge',148,.87,.73]],
    sort:[['leaf',0,.98,.64],['glide',1,1.92,.7],['edge',60,1.2,.46]],
    drop:[['card',0,.87,.87],['leaf',5,.93,.45],['air',11,1.33,.3]]
  };
  const aliases={place:'play',collect:'return',useAside:'play',reorder:'move'};
  function variation(bank){
    const step=1+Math.floor(Math.random()*(bank.length-1));
    bank.last=((bank.last??0)+step)%bank.length;
    return bank[bank.last];
  }
  function bake(kind){
    if(samples[kind])return;
    const layers=strokes[kind],bank=samples[kind]=[];
    for(let variant=0;variant<6;variant++){
      const frames=layers.map(([name,ms,speed,weight])=>{
        const data=variation(samples[name]).getChannelData(0);
        const start=Math.round(ms*rate/1000*choose(.957,1.037));
        const step=speed*choose(.93,1.07);
        return {data,start,step,weight:weight*choose(.87,1.04),end:start+Math.floor((data.length-1)/step)};
      });
      const buffer=mono(Math.max(...frames.map(f=>f.end)),rate);
      const mix=buffer.getChannelData(0);
      for(const {data,start,step,weight,end} of frames){
        for(let i=start,pos=0;i<end;i++,pos+=step){
          const j=pos|0;
          mix[i]+=weight*(data[j]+(pos-j)*(data[j+1]-data[j]));
        }
      }
      // Softly saturate the two contacts of a stiff card hitting the felt.
      for(let i=0;i<mix.length;i++)mix[i]=.67*Math.tanh(2.02*mix[i]);
      bank.push(buffer);
    }
  }

  let nextCard=0;
  // Several packs can contain thousands of cards. Beyond a regular deck,
  // mix one individual paper strike per card into a short, dense cascade
  // rather than allocating thousands of live Web Audio nodes at once.
  function cascade(kind,n,now){
    const duration=Math.min(1.45,.78+.12*Math.log2(n/64));
    const length=Math.round(duration*rate),buffer=mono(length+rate*.27,rate);
    const dst=buffer.getChannelData(0);
    const slot=length/n,span=Math.min(1152,Math.round(slot*3.4));
    for(let i=0;i<n-1;i++){
      const leaf=variation(samples.leaf).getChannelData(0);
      const start=Math.floor(slot*(i+choose(0,.18))),gain=choose(.48,.87);
      for(let j=0;j<Math.min(span,leaf.length);j++)dst[start+j]+=leaf[j]*gain*(1-j/span);
    }
    const landing=variation(samples[kind]).getChannelData(0);
    for(let i=0;i<Math.min(landing.length,dst.length-length);i++)dst[length+i]+=landing[i];
    for(let i=0;i<dst.length;i++)dst[i]=.64*Math.tanh(1.45*dst[i]);
    click('card',now,1,1,buffer);
  }
  function card(kind='drop',count=1){
    if(silent||!level.card||!Number.isSafeInteger(count)||count<=0||count>5000)return;
    if(Object.hasOwn(aliases,kind))kind=aliases[kind];
    if(kind!=='cut'&&kind!=='shuffle'&&!Object.hasOwn(strokes,kind))return;
    ensureContext();
    if(!context)return;
    if(kind==='cut'||kind==='shuffle')return packet(kind);
    bake(kind);
    const now=context.currentTime;
    if(count>64)return cascade(kind,count,now);
    const n=count,side=Math.random()<.5?-1:1;
    const spacing=kind==='sort'||kind==='return'?18:
      kind==='move'||kind==='flip'||kind==='rotate'?26:
      kind==='deal'||kind==='draw'||kind==='take'?52:41;
    const gap=Math.min(spacing,Math.max(12,470/n))/1000;
    // Interleave fast successive requests without cancelling a card already
    // in flight. The limit keeps controls responsive after a full-table deal.
    const start=Math.max(now,nextCard);
    const batchGain=n===1?1:Math.min(.86,Math.sqrt(gap/.045)*.84);
    for(let i=0;i<n;i++){
      const fraction=n===1?.5:i/(n-1);
      const spread=(fraction-.5)*.76;
      const pan=kind==='return'?-.34+spread*.35:kind==='give'?side*.34+spread*.45:
        kind==='setAside'?-.43+spread*.32:spread;
      const speed=(i%2?1.036:.988)*(1+.07*(fraction-.5));
      const accent=i===0||i===n-1?1:i%2?.92:.97;
      click('card',start+i*gap,speed,batchGain*accent,kind,pan);
    }
    nextCard=start+(start-now>.13?.012:.024);
  }

  // Deck operations exchange two packets. Match the sound of their
  // contacts to the fixed 300 ms shuffle and 500 ms cut animation.
  function packet(kind){
    const now=context.currentTime,jitter=choose(.925,1.075);
    const play=(material,ms,speed,weight,pan=0)=>click('card',now+ms/1000,speed*jitter,weight,material,pan);
    if(kind==='cut'){
      play('lift',0,.8,.86,-.23);
      play('glide',28,1.19,.72,-.4);play('card',175,.8,.74,-.37);
      play('lift',215,.85,.67,-.3);
      play('glide',241,.94,.99,-.08);
      play('card',386,1.07,.56,-.17);play('leaf',454,.91,.45,-.11);
      play('card',470,.86,.96,-.18);
    }else{
      play('lift',0,.89,.66,-.24);play('glide',8,1.63,.79,-.38);
      play('card',69,1,.32,-.3);play('air',118,1.05,.65);
      for(let i=0;i<23;i++){
        const bias=i%2?1:-1;
        play('leaf',88+9.9*i-.116*i*i+choose(-1.1,1.1),.79+i*.024+bias*.082,
          choose(.39,.63),-.16+bias*(.29-i*.011));
      }
      play('card',270,.82,.96,-.17);
    }
  }

  function hover(){
    if(silent||!level.ui||document.hidden)return;
    ensureContext();
    if(context)click('ui',context.currentTime,1.34,.52);
  }

  function ui() {
    if (silent || !level.ui) return;
    ensureContext();
    if (context) click('ui', context.currentTime, 1, 1);
  }

  // Each chord lists an upright bass root, third, fifth and a piano voicing.
  // All pitches are concert MIDI numbers. Both charts and heads are original.
  const chords={
    F:[41,45,36,[57,60,62,67]], F7:[41,45,36,[57,63,67,72]],
    D7:[38,42,33,[54,60,63,69]], Gm:[31,34,38,[53,58,62,69]],
    C7:[36,40,31,[52,58,62,69]], Ca:[36,40,31,[52,58,63,68]],
    Am:[33,36,40,[55,60,64,71]], Bb:[34,38,41,[50,57,60,67]],
    Bm:[34,37,41,[49,55,58,65]], G7:[31,35,38,[53,59,64,69]],
    Eo:[40,43,34,[55,58,62,67]], A7:[33,37,40,[49,55,58,64]],
    Dm:[38,41,33,[53,60,64,69]], Eb:[39,43,34,[55,58,60,65]],
    Cm:[36,39,43,[51,58,62,67]], Fm:[41,44,36,[56,63,67,72]],
    B7:[34,38,41,[50,56,60,67]], Ab:[32,36,39,[54,60,63,70]],
    Ga:[31,35,38,[53,56,59,63]], Do:[38,41,32,[53,56,60,65]],
    C6:[36,39,43,[51,57,62,67]], Bo:[35,38,41,[50,56,59,65]]
  };
  // The Lobby, F major, relaxed AABA. A breath at the end of each phrase
  // leaves space for short piano answers and a brush sweep. Entries are
  // [beat, note, held beats] with optional durations for the longer notes.
  const lobby={
    tempo:84, swing:.61,
    changes:[
      'F','D7','Gm','C7','Am','D7','Gm','C7',
      'F','D7','Gm','C7','F','F7','Bb','Bm',
      'Am','D7','Gm','C7','Eo','A7','Dm','G7',
      'F','D7','Gm','C7','Bb','Bm','F','Ca'
    ],
    head:[
      [[.62,60],[1,62],[1.64,64],[2,67,1.22],[3.63,65]],
      [[0,66,1.25],[1.64,63],[2,60,1.32]],
      [[.64,58],[1,62],[1.64,65],[2,69,1.52]],
      [[.1,67],[.6,64],[1,62,1.36]],
      [[0,60],[.6,64],[1,67,1.63],[3,71]],
      [[0,69,1.35],[1.62,66],[2,63,1.13],[3.65,62]],
      [[0,58,1.55],[2.62,57],[3,55,1.45]],[],
      [[0,57],[.63,60],[1,62],[1.61,64],[2,69,1.32],[3.62,65]],
      [[0,66,1.48],[2.6,69],[3,72,1.05]],
      [[.61,70],[1,69],[1.61,65],[2,62,1.35],[3.62,60]],
      [[0,58],[.63,57],[1,55,1.6]],
      [[1,60],[1.62,62],[2,64],[2.6,65],[3,67]],
      [[0,69,1.32],[1.65,67],[2,63,1.39]],
      [[0,62,1.42],[2.6,60],[3,58,1.11]],[[.6,61],[1,65,1.6]],
      [[0,64],[.63,67],[1,71,1.38],[2.6,72],[3,71]],
      [[0,69,1.26],[1.61,66],[2,60,1.25]],
      [[0,62,1.1],[1.62,65],[2,70,1.19],[3.62,69]],
      [[0,67,1.3],[2,64,1.32]],
      [[.63,62],[1,64],[1.6,67],[2,70,1.11],[3.6,67]],
      [[0,64],[.63,61],[1,57,1.35],[3.64,60]],
      [[0,62,1.48],[2.61,65],[3,69]],[],
      [[.63,60],[1,62],[1.62,64],[2,67,1.32],[3.6,65]],
      [[0,66],[.62,69],[1,72,1.32],[3,69]],
      [[0,70,1.31],[1.62,69],[2,65],[2.6,62],[3,58]],
      [[0,57,1.25],[1.61,55],[2,52,1.4]],
      [[.61,53],[1,58],[1.62,60],[2,62,1.32],[3.6,65]],
      [[0,68,1.37],[2.61,65],[3,61]],
      [[0,60,1.24],[1.6,57],[2,53,1.68]],[]
    ]
  };
  // Dealer's Walk, C minor. Twelve-bar blues variations, a contrasting
  // bridge in E-flat and a final chorus, with walking quarter-note bass.
  const room={
    tempo:110, swing:.65,
    changes:[
      'Cm','Fm','Cm','Ca','Fm','Fm','Cm','Ab','Do','Ga','C6','Ga',
      'Cm','Fm','Cm','Ca','Fm','Bo','Cm','Ab','Do','Ga','C6','C7',
      'Fm','B7','Eb','Ab','Dm','G7','Do','Ga',
      'Cm','Fm','Cm','Ca','Fm','Bo','Cm','Ab','Do','Ga','C6','Ga'
    ],
    head:[
      [[0,55],[.67,58],[1,60,1.14],[2.66,63],[3,62]],
      [[.05,60,1.42],[2.64,56],[3,53]],
      [[.66,55],[1,58],[1.65,60],[2,63,1.3]],
      [[0,64,1.2],[1.64,63],[2,58],[2.65,55],[3,52]],
      [[0,53],[.67,56],[1,60,1.08],[2.62,63],[3,65]],
      [[0,67,1.25],[1.66,65],[2,63],[2.64,60],[3,56]],
      [[.65,55],[1,58],[1.65,60],[2,62],[2.66,63],[3,67,1.2]],
      [[.65,66],[1,63],[1.67,60],[2,56,1.08]],
      [[0,53],[.66,56],[1,60,1.24],[2.67,62],[3,65]],
      [[0,63,1.19],[1.64,62],[2,59,1.07],[3,55]],
      [[0,60,1.82],[2.64,57],[3,55,1.04]],[],
      [[.64,55],[1,58],[1.67,60],[2,67,1.12],[3.62,63]],
      [[0,65],[.64,63],[1,60],[1.66,56],[2,53,1.36]],
      [[.63,55],[1,58],[1.66,60],[2,62],[2.62,63],[3,67]],
      [[0,68,1.24],[1.64,64],[2,58,1.14]],
      [[0,60],[.65,63],[1,65,1.04],[2.66,67],[3,68]],
      [[0,71,1.11],[1.65,68],[2,65],[2.65,62],[3,59]],
      [[0,60,1.56],[2.66,63],[3,67]],
      [[0,70,1.14],[1.61,66],[2,63],[2.65,60],[3,56]],
      [[0,53,1.25],[1.65,56],[2,60,1.22]],
      [[.66,59],[1,62],[1.65,65],[2,63],[2.65,62],[3,59]],
      [[0,60,1.72],[2.63,57],[3,55,1.14]],[],
      [[.64,56],[1,60],[1.67,63],[2,67,1.43]],
      [[0,68,1.21],[1.68,65],[2,62,1.38]],
      [[0,63],[.66,65],[1,67,1.26],[2.68,70],[3,72]],
      [[0,70],[.66,66],[1,63],[1.66,60],[2,56,1.12]],
      [[.64,57],[1,60],[1.67,64],[2,69,1.45]],
      [[0,71,1.31],[1.67,69],[2,67,1.2]],
      [[.66,65],[1,62],[1.67,60],[2,56,1.4]],
      [[0,55],[.67,56],[1,59,1.21],[2.68,62],[3,65]],
      [[0,67],[.65,70],[1,72,1.06],[2.62,70],[3,67]],
      [[.66,68],[1,65],[1.62,63],[2,60,1.19]],
      [[.64,55],[1,58],[1.67,60],[2,62],[2.65,63],[3,67]],
      [[0,68,1.22],[1.64,64],[2,58,1.33]],
      [[0,56],[.65,60],[1,63,1.32],[2.65,65],[3,68]],
      [[0,71],[.65,68],[1,65],[1.62,62],[2,59,1.2]],
      [[0,60,1.28],[1.63,63],[2,67],[2.65,70],[3,72]],
      [[0,70,1.13],[1.64,66],[2,63,1.28]],
      [[0,62,1.2],[1.64,60],[2,56],[2.64,53],[3,50]],
      [[0,55],[.63,56],[1,59],[1.63,62],[2,65],[2.66,63],[3,59]],
      [[0,60,2.6]],[]
    ]
  };
  const tau=2*Math.PI;
  const pitch=key=>440*2**((key-69)/12);
  // Draw once, then play short pitched samples from a shared local bank.
  // The sustained reed voices have their own attacks and vibrato rates.
  function sample(kind){
    if(instrumentBank.has(kind))return instrumentBank.get(kind);
    const length={keys:2.46,bass:1.92,brush:.52,kick:.24,trumpet:1.9,sax:2.44,
      saxSoft:2.42,ride:1.15,hat:.16,snare:.29}[kind];
    const sr=24000,buffer=mono(Math.round(sr*length),sr);
    const data=buffer.getChannelData(0);
    let last=0,soft=0,phase=0,slow=0,breath=0;
    const reed=kind==='sax'||kind==='saxSoft';
    const light=kind==='saxSoft';
    for(let i=0;i<data.length;i++){
      const t=i/sr,n=choose(-1,1);
      last+=.58*(n-last);soft+=.31*(last-soft);
      let v=0;
      if(kind==='keys'){
        // A felt hammer touching two slightly detuned strings. The upper
        // inharmonic partials die first, leaving a slowly beating fundamental.
        const p=tau*pitch(64)*t;
        v=(.388*Math.sin(p)+.338*Math.sin(1.0028*p)+.28*Math.sin(2.001*p)*Math.exp(-1.26*t)
           +.15*Math.sin(3.004*p)*Math.exp(-2.4*t)+.11*Math.sin(4.012*p)*Math.exp(-6*t)
           +.065*Math.sin(6.03*p)*Math.exp(-9*t)+.22*soft*Math.exp(-91*t))*
          Math.exp(-1.9*t)*Math.min(1,t/.005);
      }else if(kind==='bass'){
        const p=tau*pitch(36)*(t+.001*(1-Math.exp(-44*t)));
        v=(.66*Math.sin(p)+.44*Math.sin(p*2.001)*Math.exp(-t*1.4)+.24*Math.sin(p*3.002)*Math.exp(-t*3)
          +.23*Math.sin(p*4.009)*Math.exp(-t*8)+.32*soft*Math.exp(-t*62))*
          Math.exp(-2.6*t)*Math.min(1,t/.006);
      }else if(reed){
        slow+=.05*(soft-slow);
        breath+=.002*(n-breath);
        const wobble=Math.sin(tau*(light?4.65:5.17)*t+.2*Math.sin(tau*1.87*t));
        const bent=(light?.012:.028)*Math.exp(-29*t);
        phase+=tau*pitch(61)/sr*(1-bent+.0048*Math.min(1,t*3.8)*wobble+.018*breath);
        const h=Math.sin(phase);
        const body=.548*h+.363*Math.sin(phase*2+.42)+.224*Math.sin(phase*3-.18);
        const buzz=.136*Math.sin(phase*4)+.124*Math.sin(phase*5+.8)+.082*Math.sin(phase*6-.3)
          +.047*Math.sin(phase*7)+.028*Math.sin(phase*9+.58);
        const rush=(last-slow+.1*n)*(.56*Math.exp(-42*t)+.048+.036*Math.abs(h));
        const edge=(light?.45:.77)+.34*Math.exp(-6*t);
        const tone=(body+edge*buzz)*Math.min(1,t/(light?.042:.028));
        v=(tone*(.91+.038*wobble+.23*breath)+rush)*Math.min(1,t/.012);
      }else if(kind==='brush'){
        v=(n-last+.46*(last-soft))*(.42*Math.exp(-55*t)+.58*Math.exp(-8*t))*Math.min(1,t/.009);
      }else if(kind==='snare'){
        const wire=(n-last+.42*(last-soft))*Math.exp(-23*t);
        const skin=(.36*Math.sin(tau*(168*t+.32*(1-Math.exp(-40*t))))+.29*Math.sin(tau*251*t))*Math.exp(-26*t);
        v=(skin+wire)*Math.min(1,t/.002);
      }else if(kind==='hat'){
        v=(n-last+.08*Math.sin(tau*6125*t)+.06*Math.sin(tau*4928*t))*Math.exp(-29*t)*Math.min(1,t/.004);
      }else if(kind==='ride'){
        const ring=.07*Math.sin(tau*1503*t)+.052*Math.sin(tau*2252*t)+.06*Math.sin(tau*3131*t)
          +.045*Math.sin(tau*5544*t)+.04*Math.sin(tau*2397*t);
        const stick=.34*Math.sin(tau*953*t)*Math.exp(-109*t);
        v=(stick+(n-last)*(.47*Math.exp(-3*t)+.76*Math.exp(-38*t))+ring*Math.exp(-6*t))*Math.min(1,t/.003);
      }else if(kind==='kick'){
        v=.76*Math.sin(tau*(48*t+.65*(1-Math.exp(-49*t))))*Math.exp(-22*t);
      }else if(kind==='trumpet'){
        phase+=tau*pitch(74)/sr*(1-.033*Math.exp(-62*t)+.004*Math.min(1,t*5)*Math.sin(tau*5.4*t)+.003*soft);
        const edge=.74+.26*Math.exp(-6*t);
        v=(.45*Math.sin(phase)+.32*Math.sin(phase*2+.19)+edge*(.23*Math.sin(phase*3)+
          .18*Math.sin(phase*4+.14)+.108*Math.sin(phase*5)+.056*Math.sin(phase*6)+
          .026*Math.sin(phase*7))+.028*(last-soft))*Math.min(1,t/.018);
      }
      data[i]=v*Math.min(1,(data.length-1-i)/800);
    }
    instrumentBank.set(kind,buffer);
    return buffer;
  }

  const basePitch={keys:64,bass:36,trumpet:74,sax:61,saxSoft:61};
  function note(output,kind,start,key,duration,gain,pan,bank){
    const source=context.createBufferSource(),volume=context.createGain();
    const root=basePitch[kind]||60;
    source.buffer=sample(kind);
    source.playbackRate.value=2**((key-root)/12);
    const stereo=context.createStereoPanner();
    stereo.pan.value=pan;
    volume.gain.value=gain;
    const end=start+duration;
    if(kind==='sax'||kind==='saxSoft'){
      // Detune the last part of a long held note as the player releases it.
      const release=Math.min(.19,duration*.35);
      source.detune.setValueAtTime(0,end-release);
      source.detune.linearRampToValueAtTime(duration>.52?-29:-6,end);
      volume.gain.setValueAtTime(gain*.83,start);
      volume.gain.linearRampToValueAtTime(gain,start+duration*.26);
      volume.gain.linearRampToValueAtTime(gain*.9,end-release);
    }else volume.gain.setValueAtTime(gain,start+duration*.8);
    volume.gain.linearRampToValueAtTime(0,end);
    source.connect(volume).connect(stereo).connect(output);
    const voice={source,bus:bank===active?'ui':'music',start,brass:kind==='trumpet'};
    bank.add(voice);
    source.onended=()=>{
      bank.delete(voice);source.disconnect();volume.disconnect();stereo.disconnect();
    };
    source.start(start);source.stop(end+.01);
  }
  function bar(band,index,time){
    const {score,beat}=band;
    const walking=score===room;
    const {changes,head,swing}=score;
    const [root,third,fifth,chord]=chords[changes[index]];
    const next=chords[changes[(index+1)%changes.length]][0];
    const play=(kind,at,key,len,volume,pan,out=band.main)=>
      note(out,kind,time+at*beat,key,len*beat,volume,pan,band.voices);
    const push=(kind,at,key,len,volume,pan)=>play(kind,at,key,len,volume,pan,band.push);
    const walk=walking||index%4===3||index%8===5;
    play('bass',0,root,walk?.94:1.82,.157,0);
    if(walk)play('bass',1.01,third,.88,.121,-.03);
    play('bass',2.012,fifth,walk?.94:1.36,.142,0);
    if(walk)play('bass',3.02,next+(fifth>next?1:-1),.9,.132,.01);

    const comp=[[0,2+swing],[swing,2.03],[.02,3+swing],[1.02,2+swing]];
    const placement=comp[(index+(walking?1:0))%4];
    placement.forEach((at,hit)=>{
      const length=walking?(hit?.77:1.09):(hit?.95:1.84);
      chord.forEach((key,i)=>play('keys',at+i*.012,key,length,(hit?.041:.054)*choose(.85,1),-.49+i*.11));
    });
    const phrase=head[index];
    // The middle chorus alternates piano and sax, leaving room for each
    // line to finish. Most notes lift a little before the next attack.
    const piano=walking?index>=12&&index<24:index>=16&&index<20;
    phrase.forEach(([at,key,span],j)=>{
      const until=(phrase[j+1]?.[0]??4)-at;
      const length=span??Math.min(until*.97,.85);
      const accent=at%1<.2;
      const volume=choose(.92,1)*(accent?.098:.085);
      if(piano)play('keys',at+.02,key+12,length+.57,volume*1.23,.01);
      else play(accent?'sax':'saxSoft',at+.03,key,length,volume,.23);
    });
    if(!phrase.length){
      [2,3,2,1].forEach((degree,i)=>{
        play('keys',[.04,swing,1.025,2+swing][i],chord[degree]+12,1.17,.079,.17);
      });
    }

    const turnaround=!phrase.length||index%8===7;
    for(let i=0;i<4;i++){
      const even=i%2===0;
      play('brush',i+.01,choose(56,62),.59,even?.029:.046,-.26);
      if(even)play('kick',i,60,.31,walking?.077:.055,0);
      else{
        play('hat',i+.002,choose(58,61),.29,.062,-.49);
        play('ride',i+swing,choose(58,62),1.24,walking?.059:.026,.39);
        if(walking)play('snare',i+.02,choose(59,61),.36,.038,-.18);
      }
      play('ride',i+.006,choose(57,60),1.8,walking?(even?.056:.082):(even?.023:.04),.41);
      if(turnaround&&i>1)play('snare',i+swing,62,.25,.056,-.14);
      if(!walking)continue;

      // A second, phase-aligned drum and piano part is always ready so a
      // short clock warning can enter and leave without restarting a song.
      push('kick',i,60,.36,.103,-.02);
      push('snare',i+swing,choose(58,61),.41,even?.082:.118,-.3);
      push('hat',i+.33,62,.24,.083,.26);
      if(!even){
        push('snare',i+.32,63,.26,.055,-.19);
        push('ride',i+.01,62,1.4,.108,.49);
      }
      const note=chord[(index+i)%4];
      push('keys',i+swing,note+12,.5,.091,.04);
      push('keys',i+swing+.013,note,.49,.069,-.23);
    }
  }

  let tense=false;
  function dynamics(band){
    if(!band||band.score!==room)return;
    const now=context.currentTime;
    const push=band.push.gain,main=band.main.gain;
    for(const param of [push,main]){
      if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(now);
      else{const value=param.value;param.cancelScheduledValues(now);param.setValueAtTime(value,now)}
    }
    if(tense){
      // More syncopation and a crescendo up to the last beat. Stop the ramp
      // as soon as the player finishes, including early manual passes.
      push.linearRampToValueAtTime(.82,now+.12);
      push.linearRampToValueAtTime(1.49,now+4.7);
      main.linearRampToValueAtTime(1.32,now+3);
    }else{
      push.linearRampToValueAtTime(0,now+.19);
      main.linearRampToValueAtTime(1,now+.25);
    }
  }
  function pressure(enabled){
    if(tense===!!enabled)return;
    tense=!!enabled;
    dynamics(bandNow);
  }

  function stopJazz(){
    const band=bandNow;
    if(!band)return;
    bandNow=undefined;clearInterval(band.timer);
    const now=context.currentTime,end=now+.3;
    const fader=band.gain.gain;
    if(fader.cancelAndHoldAtTime)fader.cancelAndHoldAtTime(now);
    else fader.cancelScheduledValues(now);
    fader.setTargetAtTime(0,now,.047);
    for(const v of band.voices)v.source.stop(end);
    setTimeout(()=>{for(const node of band.nodes)node.disconnect()},390);
  }

  function syncJazz(){
    const screen=document.body?.dataset.screen;
    if(!musicUnlocked||!context||silent||!level.music||document.hidden||
        !['home','table'].includes(screen))return stopJazz();
    const score=screen==='table'?room:lobby;
    if(bandNow?.score===score)return;
    stopJazz();
    const gain=context.createGain(),duck=context.createGain();
    const main=context.createGain(),push=context.createGain();
    push.gain.value=0;
    main.connect(gain);push.connect(gain);
    gain.connect(duck).connect(buses.music);
    const nodes=[gain,duck,main,push];
    // Short damped room reflections sit below the direct instruments.
    for(const [delay,pan,mix] of [[.038,-.62,.096],[.071,.73,.065],[.116,.12,.036]]){
      const roomTap=context.createDelay(.14),filter=context.createBiquadFilter();
      filter.type='lowpass';filter.frequency.value=3500;
      const level=context.createGain(),stereo=context.createStereoPanner();
      roomTap.delayTime.value=delay;level.gain.value=mix;stereo.pan.value=pan;
      gain.connect(roomTap).connect(filter).connect(level).connect(stereo).connect(duck);
      nodes.push(roomTap,filter,level,stereo);
    }
    const band=bandNow={gain,main,push,nodes,duck,score,beat:60/score.tempo,voices:new Set()};
    for(const kind of kit)sample(kind);
    let index=0,time=context.currentTime+.06;
    gain.gain.setValueAtTime(0,context.currentTime);
    gain.gain.linearRampToValueAtTime(1,time+.65);
    if(tense)dynamics(band);
    const schedule=()=>{
      const now=context.currentTime;
      if(time<now)time=now+.04;
      while(time<now+1.2){
        bar(band,index,time);
        time+=band.beat*4;index=(index+1)%score.changes.length;
      }
    };
    schedule();
    band.timer=setInterval(schedule,380);
  }
  document.addEventListener('visibilitychange',syncJazz);
  window.addEventListener('pagehide',stopJazz);
  window.addEventListener('pageshow',syncJazz);
  new MutationObserver(syncJazz).observe(document.body,{attributes:true,attributeFilter:['data-screen']});

  function win(){
    if(silent||!level.ui||document.hidden)return;
    ensureContext();
    if(!context)return;
    for(const voice of active){
      if(voice.brass)voice.source.stop(context.currentTime);
    }
    sample('trumpet');
    const now=context.currentTime;
    if(bandNow){
      const duck=bandNow.duck.gain;
      duck.cancelScheduledValues(now);duck.setTargetAtTime(.24,now,.04);
      duck.setTargetAtTime(1,now+1.58,.25);
    }
    // A short two-trumpet call with room reflections, ending on a major triad.
    const line=[[0,65,60,.13],[.15,69,65,.13],[.30,72,69,.22],[.58,74,70,.13],[.74,77,72,.82]];
    for(const [at,high,low,span] of line){
      for(const [key,volume,pan,lag] of [[high,.179,.24,0],[low+.054,.131,-.28,.008]]){
        const start=now+at+lag;
        note(buses.ui,'trumpet',start,key,span,volume,pan,active);
        note(buses.ui,'trumpet',start+.072,key-.03,span+.07,volume*.19,-pan,active);
        note(buses.ui,'trumpet',start+.151,key+.03,span+.12,volume*.074,pan,active);
      }
    }
    note(buses.ui,'trumpet',now+.75,69,.76,.082,-.07,active);
  }
  window.CardSound = Object.freeze({unlock, set, card, ui, hover, win, pressure});
  prewarm();
})();
