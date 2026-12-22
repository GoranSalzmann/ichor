// The Ichor earbud: geometry, materials, liquid and studio lighting.
// Units: the round face has radius 1 and looks along +z. The nozzle leaves the back at an angle.
function createStage(canvas){
  const T=THREE,TAU=Math.PI*2,V2=(x,y)=>new T.Vector2(x,y),V3=(x,y,z)=>new T.Vector3(x,y,z);
  const gl=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.15;
  gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(28,1,.5,60);cam.position.z=10;

  /* ---------- studio: strip lights in a coloured or neutral room, blended in 6 steps ---------- */
  const room=new T.Scene(),box=(k,w,h,x,y,z,tint='#ffffff')=>{
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(k),side:T.DoubleSide}));
    m.position.set(x,y,z);m.lookAt(0,0,0);room.add(m);return m};
  const glow=document.createElement('canvas');glow.width=glow.height=128;{const x=glow.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.45,'#999');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,128,128)}
  {const m=box(4,4.2,2.2,-3.2,5.5,5.5);m.material.map=new T.CanvasTexture(glow);m.material.blending=T.AdditiveBlending;m.material.transparent=true}   // soft key, puts a glint on the glass
  box(5,.35,7,-7.5,1,4);          // tall strip left
  box(4,.3,8,8.5,1,1);            // rim strip right
  // The cones are steep, so they mirror what is behind the earbud. That half of the room carries the light.
  const dome=new T.Mesh(new T.SphereGeometry(20,96,64),new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide}));
  dome.geometry.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(dome.geometry.attributes.position.count*3),3));room.add(dome);
  const lobe=(d,x,y,z,p)=>{const l=Math.hypot(x,y,z);return Math.max(0,(d.x*x+d.y*y+d.z*z)/l)**p};
  const pm=new T.PMREMGenerator(gl),envs=[];
  const setRoom=w=>{const i=Math.round(Math.min(1,Math.max(0,w))*5);
    if(!envs[i]){const k=i/5,P=dome.geometry.attributes.position,C=dome.geometry.attributes.color,d=V3(),hot=new T.Color('#ff1a30').multiplyScalar(1.9).lerp(new T.Color('#aebccb').multiplyScalar(1.3),k),amb=new T.Color('#120003').lerp(new T.Color('#1d2024'),k);
      for(let n=0;n<P.count;n++){d.fromBufferAttribute(P,n).normalize();
        const W=2.9*lobe(d,-.75,.75,-.55,6)+.4*lobe(d,0,1,.1,8),H=lobe(d,.8,-.35,-.6,2.2)+.55*lobe(d,-.35,-.9,-.3,4);
        C.setXYZ(n,amb.r+W+hot.r*H,amb.g+W+hot.g*H,amb.b+W+hot.b*H)}
      C.needsUpdate=true;envs[i]=pm.fromScene(room,0).texture}
    scene.environment=envs[i]};
  const key=new T.DirectionalLight('#ffffff',1.6);key.position.set(-3,6,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  key.shadow.radius=5;key.shadow.bias=-.0005;key.shadow.normalBias=.02;Object.assign(key.shadow.camera,{left:-5,right:5,top:4,bottom:-4,near:.5,far:20});scene.add(key);

  /* ---------- housing: a signed distance field turned into a mesh ---------- */
  const A=V3(-.24,-.04,-.78),B=V3(-.56,.05,-1.42),DIR=B.clone().sub(A).normalize();
  const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
  const sdf=(x,y,z)=>{
    const r=Math.hypot(x,y),rd=z>-.3?.05:.26,qx=r-.98+rd,qz=Math.abs(z+.3)-.3+rd;
    let d=Math.min(Math.max(qx,qz),0)+Math.hypot(Math.max(qx,0),Math.max(qz,0))-rd;
    d=smin(d,Math.hypot(x+.17,y+.04,(z+.66)*1.05)-.64,.34);
    const bx=B.x-A.x,by=B.y-A.y,bz=B.z-A.z,px=x-A.x,py=y-A.y,pz=z-A.z,t=Math.min(1,Math.max(0,(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz)));
    d=smin(d,Math.hypot(px-bx*t,py-by*t,pz-bz*t)-.33,.3);
    const w=-smin(.8-r,.34+z,.07);                      // the well that holds the liquid
    return -smin(-d,w,.04);
  };
  const surface=(lo,hi,s)=>{                            // naive surface nets, then snapped to the exact field
    const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/s)+1),[nx,ny,nz]=n,g=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
    for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)g[id(i,j,k)]=sdf(lo[0]+i*s,lo[1]+j*s,lo[2]+k*s);
    const at=new Int32Array(g.length).fill(-1),pos=[],nor=[],ix=[];
    for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
      let c=0,x=0,y=0,z=0;
      for(let e=0;e<12;e++){const ax=e>>2,u=e&1,v=e>>1&1,p=[0,0,0],q=[0,0,0];p[(ax+1)%3]=q[(ax+1)%3]=u;p[(ax+2)%3]=q[(ax+2)%3]=v;q[ax]=1;
        const a=g[id(i+p[0],j+p[1],k+p[2])],b=g[id(i+q[0],j+q[1],k+q[2])];
        if(a<0!==b<0){const t=a/(a-b);x+=p[0]+(q[0]-p[0])*t;y+=p[1]+(q[1]-p[1])*t;z+=p[2]+(q[2]-p[2])*t;c++}}
      if(!c)continue;
      let P=[lo[0]+(i+x/c)*s,lo[1]+(j+y/c)*s,lo[2]+(k+z/c)*s],N;const h=.004;
      for(let r=0;r<4;r++){const d=sdf(...P);N=[sdf(P[0]+h,P[1],P[2])-sdf(P[0]-h,P[1],P[2]),sdf(P[0],P[1]+h,P[2])-sdf(P[0],P[1]-h,P[2]),sdf(P[0],P[1],P[2]+h)-sdf(P[0],P[1],P[2]-h)];
        const L=Math.hypot(...N)||1;N=N.map(v=>v/L);if(r<3){const m=Math.max(-s*.5,Math.min(s*.5,d*.9));P=P.map((v,a)=>v-N[a]*m)}}
      at[id(i,j,k)]=pos.length/3;pos.push(...P);nor.push(...N)}
    const st=[1,nx,nx*ny];
    for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const o=id(i,j,k);
      for(let a=0;a<3;a++){const f=g[o]<0,h=g[o+st[a]]<0;if(f===h)continue;const u=st[(a+1)%3],v=st[(a+2)%3],q=[at[o],at[o-u],at[o-u-v],at[o-v]];
        f?ix.push(q[0],q[1],q[2],q[0],q[2],q[3]):ix.push(q[0],q[2],q[1],q[0],q[3],q[2])}}
    const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.setAttribute('normal',new T.Float32BufferAttribute(nor,3));b.setIndex(ix);return b;
  };
  const shellGeo=surface([-1.1,-1.1,-1.95],[1.1,1.1,.09],.024);

  /* ---------- liquid: a disc raised into cones by the shader ---------- */
  const POOL=.77,N=19,spikes=[],home=[];
  for(let q=-2;q<=2;q++)for(let r=-2;r<=2;r++){if(Math.abs(q+r)>2)continue;
    const x=(q+r/2)*.292,y=r*.292*Math.sqrt(3)/2;home.push({x,y,ring:Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))});spikes.push(V3(x,y,0))}
  const DOME=.62,GR=.8,CR=(GR*GR+DOME*DOME)/(2*DOME);      // glass cap: height, base radius, sphere radius
  const roof=r=>Math.sqrt(CR*CR-r*r)-(CR-DOME);
  const lg=[],li=[],NR=130,NA=300;
  for(let i=0;i<=NR;i++)for(let j=0;j<NA;j++){const r=POOL*(i/NR),a=j/NA*TAU;lg.push(r*Math.cos(a),r*Math.sin(a),0)}
  for(let i=0;i<NR;i++)for(let j=0;j<NA;j++){const a=i*NA+j,b=i*NA+(j+1)%NA,c=a+NA,d=b+NA;li.push(a,c,b,b,c,d)}
  const liquidGeo=new T.BufferGeometry();liquidGeo.setAttribute('position',new T.Float32BufferAttribute(lg,3));liquidGeo.setAttribute('normal',new T.Float32BufferAttribute(lg.map((_,i)=>i%3===2?1:0),3));liquidGeo.setIndex(li);
  liquidGeo.boundingSphere=new T.Sphere(V3(0,0,0),1.2);
  const ferro=new T.MeshPhysicalMaterial({color:'#232327',metalness:.85,roughness:.1,clearcoat:.6,clearcoatRoughness:.05,envMapIntensity:1.2});
  ferro.onBeforeCompile=sh=>{sh.uniforms.sp={value:spikes};
    sh.vertexShader=`uniform vec3 sp[${N}];
    vec3 liq(vec2 p){float r=length(p)/${POOL},h=0.;
      for(int i=0;i<${N};i++){float d=sqrt(dot(p-sp[i].xy,p-sp[i].xy)+.00016);h+=sp[i].z*pow(max(0.,1.-d/.235),1.42);}
      float edge=1.-smoothstep(.93,1.,r);
      return vec3(p,.05*(1.-r*r*r*r)-.03)+normalize(vec3(p*.55,1.))*h*edge;}
    `+sh.vertexShader.replace('#include <beginnormal_vertex>',`vec3 q0=liq(position.xy);
      vec3 objectNormal=normalize(cross(liq(position.xy+vec2(.003,0.))-q0,liq(position.xy+vec2(0.,.003))-q0));`).replace('#include <begin_vertex>','vec3 transformed=q0;')};

  /* ---------- hard parts ---------- */
  const lathe=(p,seg=128,curve)=>{const v=p.map(a=>V2(...a));const g=new T.LatheGeometry(curve?new T.SplineCurve(v).getPoints(curve):v,seg);return g.rotateX(Math.PI/2)};   // profile y becomes z
  const cap=[];for(let i=0;i<=40;i++){const r=GR*Math.sin(i/40*Math.PI/2);cap.push([r,roof(r)])}
  const glassGeo=lathe(cap.map(([r,z])=>[Math.max(r,1e-4),z]).reverse(),160);
  const bezelGeo=lathe([[.98,-.07],[.99,-.05],[.99,.03],[.972,.05],[.94,.05],[.925,.035],[.925,-.03]],200);
  const ringGeo=new T.RingGeometry(.79,.93,160,1);
  const lip=lathe([[.82,.02],[.815,.05],[.8,.062],[.79,.05],[.79,-.02]],160);
  const trayGeo=lathe([[.001,-.2],[.7,-.2],[.775,-.16],[.785,-.03],[.77,-.03],[.76,-.12],[.001,-.12]],128);
  const seam=new T.TorusGeometry(.981,.007,8,200);
  const tipGeo=lathe([[.24,.42],[.235,.74],[.27,.79],[.345,.75],[.45,.58],[.535,.34],[.565,.14],[.55,.03],[.52,.06],[.47,.26],[.36,.46]],96,90);
  const tube=lathe([[.3,-.12],[.3,.06],[.27,.1],[.22,.12],[.22,.62],[.17,.62]],64);
  const mesh=new T.CircleGeometry(.215,40);
  const dot=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#8a8d92';x.fillRect(0,0,256,256);x.fillStyle='#050506';for(let j=0;j<17;j++)for(let i=0;i<17;i++){x.beginPath();x.arc(i*16+(j%2?8:0),j*15.5+4,5,0,TAU);x.fill()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
  const legend=(()=>{const S=1024,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
    const draw=()=>{x.setTransform(1,0,0,1,0,0);x.fillStyle='#0a0a0b';x.fillRect(0,0,S,S);x.fillStyle='#d9dade';x.font='600 30px "Host Grotesk",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';
      const word=(s,mid)=>{const w=[...s].map(ch=>x.measureText(ch).width+3.5),tot=w.reduce((a,b)=>a+b,0),R=S/2*.925;let a=mid-tot/R/2;[...s].forEach((ch,i)=>{const h=a+w[i]/R/2;x.setTransform(1,0,0,1,S/2,S/2);x.rotate(h);x.translate(0,-R);x.fillText(ch,0,0);a+=w[i]/R})};
      word('Ichor One',0);word('Ferrofluid 0.08 ml',Math.PI*.66);word('10 mm driver',-Math.PI*.66);t.needsUpdate=true};
    draw();document.fonts?.load('600 30px "Host Grotesk"').then(draw).catch(()=>{});return t})();

  const mat={
    shell:new T.MeshPhysicalMaterial({color:'#0c0c0e',roughness:.34,metalness:.15,clearcoat:.55,clearcoatRoughness:.18,envMapIntensity:.5}),
    steel:new T.MeshStandardMaterial({color:'#d4d6da',metalness:1,roughness:.16}),
    dark:new T.MeshStandardMaterial({color:'#0a0a0b',metalness:.6,roughness:.45}),
    legend:new T.MeshStandardMaterial({map:legend,metalness:.3,roughness:.42}),
    copper:new T.MeshStandardMaterial({color:'#d9743a',metalness:1,roughness:.24}),
    gold:new T.MeshStandardMaterial({color:'#e8c27a',metalness:1,roughness:.25}),
    cone:new T.MeshPhysicalMaterial({color:'#1b1c20',roughness:.62,metalness:.2,side:T.DoubleSide}),
    grille:new T.MeshStandardMaterial({map:dot,metalness:.8,roughness:.4}),
    tip:new T.MeshPhysicalMaterial({color:'#e4e2df',roughness:.48,sheen:.4,side:T.DoubleSide}),
    glass:new T.MeshPhysicalMaterial({color:'#000000',roughness:0,metalness:0,ior:1.5,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,depthWrite:false,envMapIntensity:.42})};

  /* ---------- one earbud, split into the seven groups that come apart ---------- */
  const make=mirrored=>{
    const root=new T.Group(),in_=new T.Group(),parts={};root.add(in_);if(mirrored)in_.scale.x=-1;
    const part=(n,z,...ms)=>{const g=new T.Group();ms.forEach(m=>{g.add(m);m.castShadow=m.material!==mat.glass&&m.material!==ferro;m.receiveShadow=m.castShadow});in_.add(g);g.userData.z=z;parts[n]=g;return g};
    const M=(g,m,z=0)=>{const o=new T.Mesh(g,m);o.position.z=z;return o};
    const ring=M(ringGeo,mat.legend,.022);if(mirrored)ring.scale.x=-1,ring.material=mat.legend.clone(),ring.material.side=T.DoubleSide;
    part('dome',2.5,M(glassGeo,mat.glass),M(bezelGeo,mat.steel),ring,M(lip,mat.steel));
    part('liquid',1.65,M(liquidGeo,ferro),M(trayGeo,mat.dark));
    const coil=[];for(let l=0;l<3;l++)for(let i=0;i<9;i++)coil.push(M(new T.TorusGeometry(.47+l*.032,.0165,8,90),mat.copper,-.3+i*.031));
    part('coil',1.35,...coil);
    part('magnet',.62,M(lathe([[.2,-.1],[.54,-.1],[.55,-.1],[.58,-.07],[.58,-.06],[.58,.06],[.58,.07],[.55,.1],[.54,.1],[.21,.1],[.2,.1],[.2,.09],[.2,-.1]],128),mat.steel,-.32));
    part('driver',.02,M(lathe([[.62,-.1],[.7,-.1],[.7,.05],[.66,.07],[.62,.05]],96),mat.gold,-.34),M(lathe([[.62,.05],[.56,.09],[.48,.05],[.28,-.05],[.26,-.02],[.16,.05],[.001,.075]],96,60),mat.cone,-.34));
    const slot=new T.Mesh(new T.CapsuleGeometry(.022,.2,6,14),mat.dark);slot.position.set(.1,.975,-.17);slot.rotation.z=Math.PI/2;
    const pins=[-.13,.13].map(y=>{const p=new T.Mesh(new T.CylinderGeometry(.05,.05,.03,28),mat.gold);let z=-1.9;while(sdf(.3,y-.04,z)>.002)z+=.002;const h=.01,X=.3,W=y-.04;p.position.set(X,W,z);p.quaternion.setFromUnitVectors(V3(0,1,0),V3(sdf(X+h,W,z)-sdf(X-h,W,z),sdf(X,W+h,z)-sdf(X,W-h,z),sdf(X,W,z+h)-sdf(X,W,z-h)).normalize());return p});
    part('shell',-1.35,M(shellGeo,mat.shell),M(seam,mat.steel,-.3),slot,...pins);
    const aim=new T.Quaternion().setFromUnitVectors(V3(0,0,1),DIR),noz=new T.Group();
    [M(tube,mat.steel),M(mesh,mat.grille,.6)].forEach(m=>noz.add(m));noz.quaternion.copy(aim);noz.position.copy(B);parts.shell.add(noz);
    const tip=part('tip',0,M(tipGeo,mat.tip));tip.quaternion.copy(aim);tip.position.copy(B);
    root.explode=e=>{for(const n in parts){const g=parts[n];n==='tip'?g.position.copy(B).addScaledVector(DIR,e*.95).add(V3(0,0,-1.35*e)):g.position.z=g.userData.z*e;
      if(n==='coil'||n==='magnet'||n==='driver')g.visible=e>.02}in_.position.z=.75*e};
    root.parts=parts;root.explode(0);scene.add(root);return root;
  };
  const right=make(false),left=make(true);left.visible=false;
  setRoom(0);
  const size=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;gl.setPixelRatio(size.dpr);gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();size.vh=2*10*Math.tan(14*Math.PI/180);size.vw=size.vh*cam.aspect};
  size.dpr=Math.min(devicePixelRatio||1,2);size();
  return{T,gl,scene,cam,right,left,mat,spikes,home,roof,setRoom,size,render:()=>gl.render(scene,cam)};
}
