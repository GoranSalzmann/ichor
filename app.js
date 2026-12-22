{
const $=id=>document.getElementById(id),root=document.documentElement;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*(3-2*t)};

/* ---------- finishes and bag ---------- */
const FIN={
  black:{n:'Black',d:'Anodised, satin',c:'#0c0c0e',m:.15,r:.34,cc:.55},
  steel:{n:'Raw',d:'Bare metal, will mark',c:'#d3d5d9',m:.9,r:.36,cc:0},
  red:{n:'Arterial',d:'Eight coats of lacquer',c:'#d0021b',m:.1,r:.3,cc:1}};
let finish='black',bag={};
$('fins').insertAdjacentHTML('beforeend',Object.entries(FIN).map(([k,f])=>`<label><input type="radio" name="fin" id="fin-${k}" value="${k}"><i style="background:${k==='steel'?'linear-gradient(135deg,#f3f4f6,#8b8e95)':k==='red'?'linear-gradient(135deg,#ff4a55,#a30014)':'linear-gradient(135deg,#4a4a50,#050506)'}"></i>${f.n}<span>${f.d}</span></label>`).join(''));
let stage=null;
const setFinish=k=>{finish=k;$('fin-'+k).checked=true;$('said').textContent='';if(stage){const f=FIN[k],m=stage.mat.shell;m.color.set(f.c);m.metalness=f.m;m.roughness=f.r;m.clearcoat=f.cc}};
$('fins').addEventListener('change',e=>setFinish(e.target.value));
const drawBag=()=>{const ks=Object.keys(bag).filter(k=>bag[k]>0),n=ks.reduce((a,k)=>a+bag[k],0);$('count').textContent=n;
  $('lines').innerHTML=ks.map(k=>`<li><span>Ichor One, ${FIN[k].n}</span><button data-k="${k}" data-d="-1" aria-label="Remove one ${FIN[k].n}">−</button><b>${bag[k]}</b><button data-k="${k}" data-d="1" aria-label="Add one ${FIN[k].n}">+</button></li>`).join('');
  $('tot').hidden=!n;$('sum').textContent='£'+(n*249).toLocaleString('en-GB');$('note').textContent=n?"Ichor is a made-up brand, so this is where it ends. There's no checkout.":'Empty. Pick a shell and add a pair.'};
$('add').onclick=()=>{bag[finish]=(bag[finish]||0)+1;drawBag();$('said').textContent=`Added a pair in ${FIN[finish].n}.`};
$('lines').onclick=e=>{const b=e.target.closest('button');if(!b)return;const{k,d}=b.dataset;bag[k]+=+d;drawBag();($('lines').querySelector(`[data-k="${k}"][data-d="${d}"]`)||$('close')).focus()};
$('bagbtn').onclick=()=>$('bag').showModal();$('close').onclick=()=>$('bag').close();$('bag').onclick=e=>{if(e.target===$('bag'))$('bag').close()};

/* ---------- sound ---------- */
const plays=[...document.querySelectorAll('[data-play]')];
const showPlay=(on,wait)=>plays.forEach((b,i)=>{b.classList.toggle('playing',on);b.setAttribute('aria-pressed',on);b.querySelector('span').textContent=wait?'Loading':i?(on?'Pause the demo':'Play the demo'):(on?'Sound on':'Sound off')});
const toggle=async()=>{try{if(!Track.playing)showPlay(false,true);showPlay(await Track.toggle())}catch(e){console.warn(e);plays.forEach(b=>b.querySelector('span').textContent='Sound blocked')}};
plays.forEach(b=>b.onclick=toggle);
(window.requestIdleCallback||(f=>setTimeout(f,1500)))(()=>Track.load().catch(()=>{}));
$('stems').innerHTML=Track.names.map(n=>`<button id="stem-${n}" data-n="${n}" aria-pressed="true"><span>${n[0].toUpperCase()+n.slice(1)}</span><span class="st">On</span></button>`).join('');
const stemEls=Object.fromEntries(Track.names.map(n=>[n,$('stem-'+n)]));
$('stems').onclick=e=>{const b=e.target.closest('button');if(!b)return;const n=b.dataset.n,v=!Track.on[n];Track.stem(n,v);b.setAttribute('aria-pressed',v);b.querySelector('.st').textContent=v?'On':'Muted';if(!Track.playing)toggle()};

/* ---------- stage ---------- */
try{stage=createStage($('stage'))}catch(e){console.warn('No 3D here, showing the flat page',e);root.classList.add('flat')}

/* The camera path. One pose per stop, blended by scroll.
   px,py: position as a share of the half screen. s: face size as a share of screen height (or width on phones). */
let boxes=[],wide=true,vh=0,vw=0,stops=[],heroMark={x:0,y:0,k:1};
const pose=(o)=>({px:0,py:0,s:.5,rx:0,ry:0,rz:0,ex:0,amp:1,room:0,pair:0,...o});
const layout=()=>{
  vw=root.clientWidth;vh=innerHeight;wide=vw>820;
  const g=Math.max(vw*.04,18),hero=$('top').offsetHeight,k=(vw-2*g)/Mark.W;
  heroMark={x:g,k,y:wide?Math.max(96,(hero-k*100)*.44):96};
  const top=id=>$(id).getBoundingClientRect().top+scrollY,H=id=>$(id).offsetHeight,mid=id=>top(id)+(H(id)-vh)/2,ip=top('takeapart'),il=H('takeapart')-vh;
  const ox=(heroMark.x+Mark.O.x*k)/vw*2-1,oy=1-(heroMark.y+50*k)/vh*2;
  stops=wide?[
    [0,pose({px:ox,py:oy,s:Math.min(1.42*k*100/vh,.78),rx:-.5,ry:-.42,rz:.1})],
    [mid('liquid'),pose({px:.72,py:-.16,s:Math.min(1.45,.86*vw/vh),rx:-.95,ry:-.32,rz:.12})],
    [ip-vh*.05,pose({px:.1,py:-.12,s:.62,rx:.2,ry:.7,room:1})],
    [ip+il*.42,pose({px:-.05,py:-.14,s:Math.min(.38,.215*vw/vh),rx:.3,ry:1.08,rz:0,ex:1,room:1,amp:.9})],
    [ip+il*.92,pose({px:-.05,py:-.14,s:Math.min(.38,.215*vw/vh),rx:.22,ry:1.2,rz:0,ex:1,room:1,amp:.9})],
    [mid('quiet'),pose({px:.05,py:.03,s:Math.min(.62,.36*vw/vh),rx:-.62,ry:0,room:1,amp:0})],
    [mid('buy'),pose({px:-.2,py:.03,s:Math.min(.42,.235*vw/vh),rx:-.42,ry:-.5,rz:.1,pair:1,room:1})],
    [top('specs')-vh*.1,pose({px:-.2,py:1.9,s:Math.min(.42,.235*vw/vh),rx:-.9,ry:-.9,rz:.1,pair:1,room:1})]]:[
    [0,pose({px:.04,py:1-(heroMark.y+k*100+(hero-heroMark.y-k*100-215)*.46)/vh*2,s:Math.min(.66*vw,.36*vh)/vh,rx:-.55,ry:-.42,rz:.12})],
    [mid('liquid')-vh*.1,pose({px:.3,py:.56,s:1.12*vw/vh,rx:-.3,ry:-.85,rz:.16})],
    [ip-vh*.05,pose({px:0,py:0,s:.6*vw/vh,rx:-.5,ry:.4,room:1})],
    [ip+il*.42,pose({px:-.47,py:-.18,s:.35*vw/vh,rx:-1.12,ry:-.12,rz:0,ex:1,room:1,amp:.9})],
    [ip+il*.92,pose({px:-.47,py:-.18,s:.35*vw/vh,rx:-1.05,ry:.06,rz:0,ex:1,room:1,amp:.9})],
    [mid('quiet'),pose({px:0,py:.04,s:.74*vw/vh,rx:-.62,room:1,amp:0})],
    [mid('buy'),pose({px:.42,py:.52,s:.44*vw/vh,rx:-.42,ry:-.45,rz:.1,pair:1,room:1})],
    [top('specs')-vh*.1,pose({px:.42,py:2,s:.44*vw/vh,rx:-.9,ry:-.8,rz:.1,pair:1,room:1})]];
  boxes=[...document.querySelectorAll('#parts li')].map(l=>({w:l.offsetWidth,h:l.offsetHeight}));
  stage?.size();
};
const at=y=>{let i=0;while(i<stops.length-2&&y>stops[i+1][0])i++;const[a,A]=stops[i],[b,B]=stops[i+1],t=ease((y-a)/(b-a)),o={};for(const k in A)o[k]=mix(A[k],B[k],t);return o};

/* ---------- pointer as a magnet ---------- */
const ptr={x:0,y:0,v:0,hot:0};
const move=e=>{ptr.x=e.clientX;ptr.y=e.clientY;ptr.hot=1};
addEventListener('pointermove',move,{passive:true});addEventListener('pointerdown',move,{passive:true});
document.addEventListener('pointerleave',()=>ptr.hot=0);addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')ptr.hot=0});addEventListener('pointercancel',()=>ptr.hot=0);

/* ---------- frame ---------- */
const lv={drums:0,bass:0,synth:0,hats:0},cones=stage?stage.home.map((h,i)=>({...h,i,lim:stage.roof(Math.hypot(h.x,h.y))*.92-.03,z:0,v:0})):[];
let cur=null,last=0,y=0,kick=0;
const partEls=[...document.querySelectorAll('#parts li')];partEls.forEach(li=>li.insertAdjacentHTML('beforeend','<i></i>'));
const SPAN={tip:[.4,.6],shell:[-.6,1],driver:[-.34,.72],magnet:[-.32,.6],coil:[-.18,.56],liquid:[0,.82],dome:[0,1.02]};   // where each part's middle sits, and its radius
const labels=(ex)=>{
  const show=ease((ex-.72)/.28),pin=$('pin').getBoundingClientRect();partEls.forEach((li,n)=>{li.style.opacity=show;li.style.visibility=show<.01?'hidden':'visible'});if(show<.01)return;
  const k=stage.right.scale.x,scr=v=>{v.project(stage.cam);return[(v.x+1)/2*vw-pin.left,(1-v.y)/2*vh-pin.top]};
  const pts=partEls.map(li=>{const[z,r]=SPAN[li.dataset.p],c=stage.right.parts[li.dataset.p].localToWorld(new THREE.Vector3(0,0,z)),add=(x,y)=>scr(c.clone().add(new THREE.Vector3(x*r*k,y*r*k,0)));
    const[x,y]=add(0,0);return{x,y,t:add(0,1)[1],u:add(0,-1)[1],r:add(1,0)[0]}});
  if(wide){const above=Math.min(pts[2].t,pts[4].t,pts[6].t)-44,below=Math.max(...pts.map(p=>p.u))+26,w=boxes[0].w;
    partEls.forEach((li,n)=>{const p=pts[n],up=n===2||n===4||n===6,h=boxes[n].h,yy=up?above-h:Math.min(below,vh-h-14),x=clamp(p.x+12,0,vw-pin.left*2-w);li.style.transform=`translate(${x}px,${yy}px)`;
      const line=li.lastChild,shift=p.x-x>-11;line.style.left=(shift?p.x-x:-12)+'px';const a=up?(shift?yy+h+6:yy+4):p.u+8,z=up?p.t-6:yy+(shift?-6:h-4);line.style.top=a-yy+'px';line.style.height=Math.max(0,z-a)+'px'})}
  else{const x=vw*.53-pin.left,H=boxes.map(b=>b.h),ord=pts.map((p,n)=>n).sort((a,b)=>pts[a].y-pts[b].y);let next=0;const ys=[];ord.forEach(n=>{const yy=Math.max(next,pts[n].y-H[n]/2);ys[n]=yy;next=yy+H[n]+9});
    const over=Math.max(0,next-(vh-10));ord.forEach(n=>{partEls[n].style.transform=`translate(${x}px,${ys[n]-over}px)`;const l=partEls[n].lastChild;l.style.left=-(x-pts[n].r-14)+'px';l.style.width=Math.max(0,x-pts[n].r-24)+'px';l.style.height='1.5px';l.style.top='10px'})}
};
const ray=stage&&new THREE.Raycaster(),plane=stage&&new THREE.Plane(),hit=stage&&new THREE.Vector3();
const place=(p,t)=>{
  const S=stage,R=S.right,L=S.left,k=p.s*S.size.vh/2,X=p.px*S.size.vw/2,Y=p.py*S.size.vh/2,sway=calm?0:1;
  R.scale.setScalar(k);R.position.set(X,Y+Math.sin(t*.9)*.03*sway*(1-p.ex),0);
  R.rotation.set(p.rx+Math.sin(t*.7)*.05*sway,p.ry+Math.sin(t*.53)*.07*sway,p.rz);
  if(!calm){R.rotation.y+=(ptr.x/vw-.5)*.16*(1-p.ex);R.rotation.x+=(ptr.y/vh-.5)*.12*(1-p.ex)}
  R.explode(p.ex);
  L.visible=p.pair>.02;if(L.visible){const d=2.2;L.scale.setScalar(k*Math.max(.001,p.pair));L.position.set(X-d*k*p.pair,Y+R.position.y-Y-.16*k,-.4*k);L.rotation.set(R.rotation.x-.12,-R.rotation.y,-p.rz*1.4)}
  S.setRoom(p.room);
};
const liquid=(p,t,dt)=>{
  // where the pointer touches the liquid, in earbud coordinates
  let mx=9,my=9,near=0,held=0;const R=stage.right;R.updateMatrixWorld(true);
  if(ptr.hot){ray.setFromCamera(new THREE.Vector2(ptr.x/vw*2-1,1-ptr.y/vh*2),stage.cam);const g=R.parts.liquid;const n=new THREE.Vector3(0,0,1).transformDirection(g.matrixWorld),o=new THREE.Vector3(0,0,.12).applyMatrix4(g.matrixWorld);plane.setFromNormalAndCoplanarPoint(n,o);
    if(ray.ray.intersectPlane(plane,hit)){g.worldToLocal(hit);mx=hit.x;my=hit.y;near=held=clamp(1.5-Math.hypot(mx,my))}}
  if(!near&&!calm){mx=Math.cos(t*.6)*.42;my=Math.sin(t*.87)*.42;near=.45}            // a slow drifting magnet when nobody is there
  const on=Track.playing,drift=calm?0:1;
  for(const c of cones){
    const own=c.ring===0?lv.drums:c.ring===1?(c.i%2?lv.bass:Math.max(lv.drums*.85,lv.bass*.6)):(c.i%2?lv.hats:lv.synth);
    const idle=.6+.2*Math.sin(t*1.15-Math.hypot(c.x,c.y)*5+c.i*.35)*drift;
    const g=Math.exp(-((c.x-mx)**2+(c.y-my)**2)/.075),m=near*g,sink=1-held*(1-g)*(on?.3:.5);   // liquid is drawn to the pointer and leaves the rest shallow
    const goal=c.lim*Math.min(1,(on?.3+.75*own**.8:idle)*sink+m*.6)*p.amp;
    const st=on?420:150,da=on?26:15;c.v+=((goal-c.z)*st-c.v*da)*dt;c.z=Math.max(0,c.z+c.v*dt);
    const pull=m*.14*p.amp,s=stage.spikes[c.i];s.set(c.x+(mx-c.x)*pull*.5,c.y+(my-c.y)*pull*.5,Math.min(c.z,c.lim*1.06))}
};
let slow=0,frames=0;
const frame=ms=>{
  const t=ms/1000,dt=Math.min(.033,t-last||.016);if(last&&t-last>.03)slow++;frames++;last=t;
  if(stage&&frames===90){if(slow>50&&stage.size.dpr>1){stage.size.dpr=Math.max(1,stage.size.dpr*.66);stage.size()}frames=slow=0}
  y=scrollY;const lvl=Track.measure();
  for(const n of Track.names){const v=lvl[n];lv[n]=v>lv[n]?v:lv[n]*Math.exp(-dt*9);stemEls[n].style.setProperty('--l',(Track.playing&&Track.on[n]?lv[n]:0).toFixed(3))}
  kick=Track.playing?Math.max(lv.drums*.8,lv.synth*.45):0;ptr.v=mix(ptr.v,ptr.hot,1-Math.exp(-dt*7));
  if(stops.length){
    const p=at(y);if(!cur||calm)cur=p;else{const f=1-Math.exp(-dt*11);for(const k in p)cur[k]=mix(cur[k],p[k],f)}
    const q=$('quiet').getBoundingClientRect(),c=(q.top+q.height/2-vh/2)/(q.height*.5);Track.hush=clamp(1.25-Math.abs(c)*1.35);
    if(stage){const gone=cur.py>1.7;$('stage').style.visibility=gone?'hidden':'visible';if(!gone){place(cur,t);liquid(cur,t,dt/2);liquid(cur,t,dt/2);stage.render();labels(cur.ex)}else partEls.forEach(l=>l.style.visibility='hidden')}
  }
  const hero=$('mark').getBoundingClientRect();if(hero.bottom>0){const h=heroMark;Mark.draw($('mark'),{...h,color:'#000',force:kick,time:t,skipO:wide&&!!stage,mag:{x:(ptr.x-hero.left-h.x)/h.k,y:(ptr.y-hero.top-h.y)/h.k,v:ptr.v*.9}})}
  const f=$('mark2').getBoundingClientRect();if(f.top<vh){const k=f.width/(Mark.W+30);Mark.draw($('mark2'),{x:15*k,y:(f.height-100*k)/2,k,color:'#ff2a3c',force:Math.max(kick,.0),time:t,mag:{x:(ptr.x-f.left)/k-15,y:(ptr.y-f.top-(f.height-100*k)/2)/k,v:ptr.v}})}
  requestAnimationFrame(frame);
};

/* ---------- start ---------- */
const boot=d=>{if(d&&FIN[d.finish])finish=d.finish;for(const k in FIN)if(d?.bag?.[k]>0)bag[k]=d.bag[k]|0;setFinish(finish);drawBag()};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({finish,bag}));hot?.ready?hot.ready(boot):boot(hot?.data);
layout();addEventListener('resize',layout);document.fonts?.ready.then(layout);new ResizeObserver(layout).observe(document.body);
requestAnimationFrame(frame);
}
