// The wordmark. Each letter is an outline that can grow ferrofluid spikes, driven by sound and by the pointer.
const Mark=(()=>{
  const LET=[
    {x:0,o:['M0 0H30V100H0Z']},
    {x:42,o:['M90.96 78.7A50 50 0 1 1 90.96 21.3L66.4 38.5A20 20 0 1 0 66.4 61.5Z']},
    {x:144,o:['M0 0H30V35H58V0H88V100H58V65H30V100H0Z']},
    {x:244,o:['M50 0A50 50 0 0 1 50 100A50 50 0 0 1 50 0Z','M50 30A20 20 0 0 0 50 70A20 20 0 0 0 50 30Z'],O:true},
    {x:356,o:['M0 0H54A33 33 0 0 1 68 63L90 100H55L37 68H30V100H0Z','M30 26V42H50A8 8 0 0 0 50 26Z']}];
  const W=446,H=100,STEPS=[0,.18,.32,.42,.48,.5,.52,.58,.68,.82],out=[];
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  for(const l of LET)for(const d of l.o){path.setAttribute('d',d);const len=path.getTotalLength(),n=Math.round(len/8.2),pts=[];
    for(let i=0;i<n;i++)for(const t of STEPS){const s=(i+t)/n*len,p=path.getPointAtLength(s),a=path.getPointAtLength((s-.4+len)%len),b=path.getPointAtLength((s+.4)%len),tx=b.x-a.x,ty=b.y-a.y,L=Math.hypot(tx,ty)||1;
      const mid=path.getPointAtLength((i+.5)/n*len);
      pts.push({x:p.x+l.x,y:p.y,nx:ty/L,ny:-tx/L,k:Math.max(0,1-Math.abs(t-.5)*2)**1.7,cx:mid.x+l.x,cy:mid.y,s:i*2.399+l.x})}
    out.push({pts,O:!!l.O})}
  const O={x:294,y:50};
  // force: 0 to 1 for everything. mag: pointer in letter units, with strength
  const draw=(cv,{x,y,k,color,force=0,time=0,mag,skipO})=>{
    const dpr=Math.min(devicePixelRatio||1,2),w=Math.round(cv.clientWidth*dpr),h=Math.round(cv.clientHeight*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.setTransform(k*dpr,0,0,k*dpr,x*dpr,y*dpr);c.fillStyle=color;c.beginPath();
    for(const o of out){if(skipO&&o.O)continue;o.pts.forEach((p,i)=>{
      let a=force*(.55+.45*Math.sin(p.s*3.1+time*5));if(mag&&mag.v>.01){const d=(p.cx-mag.x)**2+(p.cy-mag.y)**2;a+=mag.v*Math.exp(-d/1500)}
      const e=Math.min(1.25,a)*p.k*15,X=p.x+p.nx*e,Y=p.y+p.ny*e;i?c.lineTo(X,Y):c.moveTo(X,Y)});c.closePath()}
    c.fill()};
  return{W,H,O,draw};
})();
