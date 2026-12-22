// The demo loop: eight bars in F minor at 122 bpm, synthesised in the browser as four stems.
// Each stem is rendered once, then looped, so the page can measure them separately.
const Track=(()=>{
  const BPM=122,BEAT=60/BPM,STEP=BEAT/4,BARS=8,LEN=BARS*4*BEAT,TAIL=2.5,RATE=44100;
  const seeded=n=>{let a=n;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
  const noise=(c,sec,seed)=>{const b=c.createBuffer(1,sec*RATE,RATE),d=b.getChannelData(0),r=seeded(seed);for(let i=0;i<d.length;i++)d[i]=r()*2-1;return b};
  const room=(c,sec,seed)=>{const b=c.createBuffer(2,sec*RATE,RATE);for(let k=0;k<2;k++){const d=b.getChannelData(k),r=seeded(seed+k);for(let i=0;i<d.length;i++)d[i]=(r()*2-1)*(1-i/d.length)**3.2*Math.min(1,i/220)}return b};
  const drive=(c,k)=>{const w=c.createWaveShaper(),v=new Float32Array(1025);for(let i=0;i<1025;i++){const x=i/512-1;v[i]=Math.tanh(x*k)/Math.tanh(k)}w.curve=v;w.oversample='2x';return w};
  const env=(p,t,a,peak,d)=>{p.setValueAtTime(.0001,t);p.linearRampToValueAtTime(peak,t+a);p.exponentialRampToValueAtTime(.0001,t+a+d)};
  const hz=m=>440*2**((m-69)/12);
  const duck=(p,depth)=>{for(let b=0;b<BARS*4+4;b++){const t=b*BEAT;p.setValueAtTime(depth,t);p.linearRampToValueAtTime(1,t+BEAT*.62)}};

  const stems={
    drums(c,out){
      const bus=drive(c,1.7);bus.connect(out);const N=noise(c,1,3),verb=c.createConvolver(),wet=c.createGain();verb.buffer=room(c,1.1,9);wet.gain.value=.5;verb.connect(wet).connect(out);
      const kick=(t,v)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(190,t);o.frequency.exponentialRampToValueAtTime(52,t+.07);o.frequency.exponentialRampToValueAtTime(43,t+.32);
        g.gain.setValueAtTime(v,t);g.gain.setValueAtTime(v,t+.05);g.gain.exponentialRampToValueAtTime(.0001,t+.36);o.connect(g).connect(bus);o.start(t);o.stop(t+.4);
        const n=c.createBufferSource(),f=c.createBiquadFilter(),q=c.createGain();n.buffer=N;f.type='highpass';f.frequency.value=2500;env(q.gain,t,.0005,.25*v,.012);n.connect(f).connect(q).connect(bus);n.start(t,.1,.03)};
      const clap=(t,v)=>{for(const d of[0,.011,.023,.034]){const n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();n.buffer=N;f.type='bandpass';f.frequency.value=1700;f.Q.value=.9;env(g.gain,t+d,.001,v*(d===.034?1:.6),d===.034?.17:.02);n.connect(f).connect(g);g.connect(out);g.connect(verb);n.start(t+d,.2+d,.25)}};
      for(let s=0;s<BARS*16;s++){const t=s*STEP,b=s>>4,i=s&15;
        if(i%4===0&&!(b===7&&i>=12))kick(t,.95);if((b&3)===3&&i===14)kick(t,.6);
        if(i===4||i===12)clap(t,.42);if((b&1)&&i===15)clap(t,.13)}
    },
    bass(c,out){
      const pump=c.createGain(),lp=c.createBiquadFilter(),lp2=c.createBiquadFilter(),d=drive(c,2.2);lp.type=lp2.type='lowpass';lp.Q.value=5;lp2.Q.value=.6;lp.connect(lp2).connect(d).connect(pump).connect(out);duck(pump.gain,.12);
      const root=[29,29,29,29,32,32,27,27],pat=[0,0,1,1,0,1,1,.6,0,1,1,0,0,1,.8,1],oct=[0,0,0,12,0,0,0,0,0,0,12,0,0,0,0,7];
      for(let s=0;s<BARS*16;s++){const i=s&15,b=s>>4;if(!pat[i])continue;const t=s*STEP,f=hz(root[b]+oct[i]),g=c.createGain();
        for(const[type,mul,v]of[['sawtooth',1,.5],['square',1.004,.28],['sine',1,.7]]){const o=c.createOscillator(),q=c.createGain();o.type=type;o.frequency.value=f*mul;q.gain.value=v;o.connect(q).connect(g);o.start(t);o.stop(t+STEP*1.5)}
        env(g.gain,t,.004,.55*pat[i],STEP*1.3);g.connect(lp);
        const top=260+560*(.5-.5*Math.cos(b/8*Math.PI*2))+(oct[i]?420:0);for(const q of[lp,lp2]){q.frequency.setValueAtTime(top*2.2,t);q.frequency.exponentialRampToValueAtTime(top*.45,t+STEP*1.2)}}
    },
    synth(c,out){
      const pump=c.createGain(),lp=c.createBiquadFilter(),hp=c.createBiquadFilter(),dl=c.createDelay(2),fb=c.createGain(),dw=c.createGain(),verb=c.createConvolver(),vw=c.createGain();
      duck(pump.gain,.3);lp.type='lowpass';lp.Q.value=2.5;hp.type='highpass';hp.frequency.value=170;verb.buffer=room(c,2.2,31);vw.gain.value=.55;dl.delayTime.value=BEAT*.75;fb.gain.value=.42;dw.gain.value=.4;
      lp.connect(hp).connect(pump);hp.connect(dl);dl.connect(fb).connect(dl);dl.connect(dw).connect(pump);hp.connect(verb);verb.connect(vw).connect(pump);pump.connect(out);
      for(let b=0;b<=BARS;b++)lp.frequency.linearRampToValueAtTime(700+2300*(.5-.5*Math.cos(b/BARS*Math.PI*2)),Math.max(.001,b*4*BEAT));
      const chord=[[56,60,63,67],[56,60,63,67],[56,60,63,67],[56,60,63,67],[55,60,63,68],[55,60,63,68],[55,58,62,65],[55,58,62,65]],hit=[3,6,11,14],hook=[[2,79],[5,75],[7,72],[10,79],[13,77],[15,75]];
      for(let b=0;b<BARS;b++){
        for(const i of hit)chord[b].forEach((m,k)=>{const t=(b*16+i)*STEP,g=c.createGain(),p=c.createStereoPanner();p.pan.value=(k-1.5)*.4;env(g.gain,t,.004,.13,i===14?.42:.2);for(const dt of[-9,7]){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=hz(m);o.detune.value=dt;o.connect(g);o.start(t);o.stop(t+.6)}g.connect(p).connect(lp)});
        if(b>=4||b===3)for(const[i,m]of hook){const t=(b*16+i)*STEP,o=c.createOscillator(),o2=c.createOscillator(),q=c.createGain(),g=c.createGain();o.frequency.value=o2.frequency.value=0;o.frequency.setValueAtTime(hz(m),t);o2.frequency.setValueAtTime(hz(m)*2,t);env(q.gain,t,.001,hz(m)*2.2,.12);o2.connect(q).connect(o.frequency);env(g.gain,t,.002,.13,.3);o.connect(g).connect(hp);o.start(t);o2.start(t);o.stop(t+.5);o2.stop(t+.5)}
      }
    },
    hats(c,out){
      const N=noise(c,1,77),hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=7200;hp.connect(out);const r=seeded(5);
      const hat=(t,v,d,pan)=>{const n=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner(),b=c.createBiquadFilter();b.type='peaking';b.frequency.value=9800;b.gain.value=9;b.Q.value=2;n.buffer=N;p.pan.value=pan;env(g.gain,t,.001,v,d);n.connect(b).connect(g).connect(p).connect(hp);n.start(t,r()*.5,d+.05)};
      for(let s=0;s<BARS*16;s++){const i=s&15,b=s>>4,t=s*STEP+(i&1?STEP*.1:0);
        if(i%4===2)hat(t,.42,.16,.1);else hat(t,[.2,.11,0,.15][i%4]*(.8+.4*r()),.035,-.2);
        if((b&1)&&i>=13)hat(t+STEP/2,.12,.02,.4)}
    }};
  // Average loudness (RMS) each stem is set to before mixing
  const TRIM={drums:.15,bass:.115,synth:.072,hats:.021};
  const render=async name=>{
    const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext,c=new OAC(2,Math.ceil((LEN+TAIL)*RATE),RATE);stems[name](c,c.destination);
    const raw=await c.startRendering(),n=Math.round(LEN*RATE),out=new AudioBuffer({numberOfChannels:2,length:n,sampleRate:RATE});let sum=1e-9;
    for(let k=0;k<2;k++){const a=raw.getChannelData(k),o=out.getChannelData(k);o.set(a.subarray(0,n));for(let i=n;i<a.length;i++)o[i-n]+=a[i];for(const v of o)sum+=v*v}
    const gain=TRIM[name]/Math.sqrt(sum/n/2),soft=v=>Math.tanh(v*gain/.8)*.8;   // the tail wraps round, so the loop has no gap
    for(let k=0;k<2;k++){const o=out.getChannelData(k);for(let i=0;i<n;i++)o[i]=soft(o[i])}
    let top=0;const d=out.getChannelData(0);for(let i=0;i+1024<n;i+=1024){let e=0;for(let j=0;j<1024;j++)e+=d[i+j]**2;top=Math.max(top,Math.sqrt(e/1024))}
    return{buffer:out,top};
  };

  const names=['drums','bass','synth','hats'],level={drums:0,bass:0,synth:0,hats:0},on={drums:true,bass:true,synth:true,hats:true};
  let ac,bus,master,hushLP,nodes={},playing=false,hush=0,loading=null;
  const load=()=>loading||=Promise.all(names.map(render));
  const start=async()=>{
    ac=new(window.AudioContext||window.webkitAudioContext)();const waking=ac.resume();const made=await load();await waking;
    bus=ac.createGain();hushLP=ac.createBiquadFilter();hushLP.type='lowpass';hushLP.frequency.value=20000;master=ac.createGain();master.gain.value=0;const lim=ac.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=12;lim.attack.value=.002;lim.release.value=.12;lim.knee.value=4;const trim=ac.createGain();trim.gain.value=.55;
    bus.connect(hushLP).connect(master).connect(lim).connect(trim).connect(ac.destination);
    const t=ac.currentTime+.06;names.forEach((n,i)=>{const s=ac.createBufferSource(),g=ac.createGain(),a=ac.createAnalyser();a.fftSize=1024;a.smoothingTimeConstant=0;s.buffer=made[i].buffer;s.loop=true;g.gain.value=on[n]?1:0;s.connect(g);g.connect(a);g.connect(bus);s.start(t);nodes[n]={g,a,top:made[i].top,d:new Float32Array(1024)}});
  };
  const mix=()=>{if(!master)return;const t=ac.currentTime;master.gain.setTargetAtTime(playing?(1-hush)**1.6:0,t,.06);hushLP.frequency.setTargetAtTime(20000*.012**hush,t,.06)};
  return{names,level,on,render,load,LEN,RATE,TRIM,
    get playing(){return playing},
    async toggle(){if(!ac)await start();else await ac.resume();playing=!playing;mix();return playing},
    stem(n,v){on[n]=v;nodes[n]?.g.gain.setTargetAtTime(v?1:0,ac.currentTime,.02)},
    set hush(v){if(Math.abs(v-hush)>.004||(v!==hush&&(v===0||v===1))){hush=v;mix()}},
    measure(){for(const n of names){const x=nodes[n];if(!x||!playing){level[n]=0;continue}x.a.getFloatTimeDomainData(x.d);let e=0;for(const v of x.d)e+=v*v;level[n]=Math.min(1,Math.sqrt(e/1024)/x.top)}return level}};
})();
