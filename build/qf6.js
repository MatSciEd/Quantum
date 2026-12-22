(function(){
"use strict";
const {quizEngine,tocBuild,C,redraws,hex,clear,line,dash,REDUCED}=QC;
const $=id=>document.getElementById(id);
const RY=13.6;   /* eV */
function animWhenVisible(el,step){
  let vis=false,raf=0,last=0;
  function loop(t){if(!vis){raf=0;return;}const dt=last?Math.min(0.05,(t-last)/1000):0;last=t;step(dt);raf=requestAnimationFrame(loop);}
  if(!("IntersectionObserver" in window)){vis=true;raf=requestAnimationFrame(loop);return;}
  new IntersectionObserver(es=>es.forEach(e=>{vis=e.isIntersecting;if(vis&&!raf){last=0;raf=requestAnimationFrame(loop);}})).observe(el);
}
function txt(g,s,x,y,col,size,align,base,weight){labelFont(g,size||9.5,weight||400);g.fillStyle=col||C("muted");g.textAlign=align||"center";g.textBaseline=base||"middle";g.fillText(s,x,y);}
function plotCurve(g,f,x0,x1,X,Y,n){g.beginPath();for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;i?g.lineTo(X(x),Y(f(x))):g.moveTo(X(x),Y(f(x)));}}
function lightColor(nm){
  let r=0,g=0,b=0;
  if(nm<380)return "rgb(150,120,200)";
  if(nm<440){r=-(nm-440)/60;b=1;}else if(nm<490){g=(nm-440)/50;b=1;}else if(nm<510){g=1;b=-(nm-510)/20;}
  else if(nm<580){r=(nm-510)/70;g=1;}else if(nm<645){r=1;g=-(nm-645)/65;}else{r=1;}
  const k=nm>700?0.3+0.7*Math.max(0,(780-nm))/80:nm<420?0.3+0.7*(nm-380)/40:1;
  return "rgb("+Math.round(255*Math.pow(r*k,0.8))+","+Math.round(255*Math.pow(g*k,0.8))+","+Math.round(255*Math.pow(b*k,0.8))+")";
}
const region=nm=>nm<380?"ultraviolet":nm>750?"infrared":"visible";
const colorName=nm=>nm<450?"violet":nm<495?"blue":nm<520?"blue-green":nm<570?"green":nm<590?"yellow":nm<620?"orange":"red";
function rgbOf(c){c=(c||"").trim();
  if(c[0]==="#"){if(c.length===4)c="#"+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];const n=parseInt(c.slice(1,7),16);return [n>>16&255,n>>8&255,n&255];}
  const m=c.match(/[\d.]+/g);return m?[+m[0],+m[1],+m[2]]:[128,128,128];}

/* radial samplers for the states used on this page, r in units of a0 */
function sampler(P,rmax){
  const N=3000,cdf=new Float64Array(N+1);for(let i=1;i<=N;i++){const r=(i-0.5)*rmax/N;cdf[i]=cdf[i-1]+P(r);}
  for(let i=0;i<=N;i++)cdf[i]/=cdf[N];
  return ()=>{const u=Math.random();let lo=0,hi=N;while(hi-lo>1){const m=(lo+hi)>>1;if(cdf[m]<u)lo=m;else hi=m;}
    return rmax*(lo+(u-cdf[lo])/Math.max(1e-12,cdf[hi]-cdf[lo]))/N;};
}
const ST={
  "1s":{P:r=>4*r*r*Math.exp(-2*r),rmax:12,mean:1.5,peak:"1.00",ext:5,hmax:6,ang:"s"},
  "2s":{P:r=>r*r*(2-r)*(2-r)*Math.exp(-r)/8,rmax:30,mean:6,peak:"5.24",ext:16,hmax:20,ang:"s"},
  "2p":{P:r=>Math.pow(r,4)*Math.exp(-r)/24,rmax:30,mean:5,peak:"4.00",ext:16,hmax:20,ang:"pz"}
};
Object.keys(ST).forEach(k=>{ST[k].draw=sampler(ST[k].P,ST[k].rmax);});
function samplePoint(k){ /* a 3D position, returned as its side view (x, z) and r */
  const s=ST[k],r=s.draw(),ph=2*Math.PI*Math.random();
  let c;if(s.ang==="s")c=2*Math.random()-1;else{const u=Math.random();c=(Math.random()<0.5?-1:1)*Math.cbrt(u);}
  const sn=Math.sqrt(1-c*c);return {x:r*sn*Math.cos(ph),z:r*c,r};
}

/* ================= hero: positions of the electron in the ground state ================= */
(function(){
  const cv=$("heroH"),g=figureSetup(cv),dots=[];
  for(let i=0;i<260;i++){const p=samplePoint("1s");p.age=Math.random()*2.2;dots.push(p);}
  function draw(){
    const W=cv._w,H=cv._h,cx=W/2,cy=H/2,s=W/8;
    clear(g,cv,null);
    dash(g,[3,4]);g.strokeStyle=C("rule-strong");g.lineWidth=1;g.beginPath();g.arc(cx,cy,s,0,7);g.stroke();dash(g);
    dots.forEach(p=>{const a=Math.max(0,1-p.age/2.2);g.fillStyle=hex(C("zero"),0.15+0.75*a);g.beginPath();g.arc(cx+s*p.x,cy-s*p.z,2.1,0,7);g.fill();});
    g.fillStyle=C("one");g.beginPath();g.arc(cx,cy,4,0,7);g.fill();
    txt(g,"dashed circle, radius a₀",cx,H-8,C("muted"),9);
  }
  draw();redraws.push(draw);
  if(!REDUCED)animWhenVisible(cv,dt=>{dots.forEach(p=>{p.age+=dt;if(p.age>2.2){Object.assign(p,samplePoint("1s"));p.age=0;}});draw();});
})();

/* ================= 03 levels and lines ================= */
(function(){
  const cv=$("lnCv"),g=figureSetup(cv);let ni=3,nf=2;
  const E=n=>-RY/(n*n),lam=(a,b)=>1240/(RY*(1/(b*b)-1/(a*a)));
  const bi=[],bf=[];
  for(let n=2;n<=7;n++){const b=document.createElement("button");b.className="btn gate";b.textContent=n;b.onclick=()=>{ni=n;upd();};$("lnI").appendChild(b);bi.push(b);}
  for(let n=1;n<=3;n++){const b=document.createElement("button");b.className="btn gate";b.textContent=n;b.onclick=()=>{nf=n;if(ni<=nf)ni=nf+1;upd();};$("lnF").appendChild(b);bf.push(b);}
  const lineCol=nm=>nm<380?C("phase"):nm>750?C("one"):lightColor(nm);
  function draw(){
    const W=cv._w,H=cv._h,nar=cv._narrow;clear(g,cv,C("bench"));
    /* level diagram, above the spectrum on a phone */
    const x0=58,x1=nar?W-24:200,Y=e=>24+((nar?224:H)-48)*(0.6-e)/(14.6);
    for(let n=1;n<=9;n++){const y=Y(E(n));line(g,x0,y,x1,y,n<=3?C("ink-2"):C("rule-strong"),n===ni||n===nf?2:1);
      if(n<=3)txt(g,"n = "+n,x0-6,y,C("muted"),9,"right");}
    dash(g,[4,4]);line(g,x0,Y(0),x1,Y(0),C("rule-strong"),1);dash(g);txt(g,"0 eV",x0-6,Y(0)-8,C("muted"),9,"right");
    const nm=lam(ni,nf),col=lineCol(nm),xa=(x0+x1)/2,ya=Y(E(ni)),yb=Y(E(nf));
    g.strokeStyle=col;g.lineWidth=3;g.beginPath();g.moveTo(xa,ya);g.lineTo(xa,yb-9);g.stroke();
    g.fillStyle=col;g.beginPath();g.moveTo(xa,yb);g.lineTo(xa-6,yb-11);g.lineTo(xa+6,yb-11);g.closePath();g.fill();
    /* spectrum on a log axis */
    const s0=nar?14:250,s1=W-16,L0=Math.log(80),L1=Math.log(2400),SX=l=>s0+(s1-s0)*(Math.log(l)-L0)/(L1-L0),yt=nar?256:70,yb2=nar?356:190;
    for(let l=380;l<750;l+=2){g.fillStyle=lightColor(l);g.globalAlpha=0.22;g.fillRect(SX(l),yt,SX(l+2)-SX(l)+0.6,yb2-yt);}g.globalAlpha=1;
    g.strokeStyle=C("rule-strong");g.lineWidth=1;g.strokeRect(s0,yt,s1-s0,yb2-yt);
    for(let n=nf+1;n<=30;n++){const l=lam(n,nf);if(l<80)continue;g.strokeStyle=lineCol(l);g.lineWidth=n===ni?3.2:1.3;g.globalAlpha=n===ni?1:0.75;
      g.beginPath();g.moveTo(SX(l),yt);g.lineTo(SX(l),yb2);g.stroke();}
    g.globalAlpha=1;
    const lim=1240*nf*nf/RY;dash(g,[2,3]);line(g,SX(lim),yt-8,SX(lim),yb2+8,C("muted"),1);dash(g);
    txt(g,"series limit",SX(lim),yb2+16,C("muted"),8.5,nar&&nf===1?"left":"right");
    txt(g,Math.round(nm)+" nm",SX(nm),yt-12,col,10,"center","middle",600);
    [100,200,500,1000,2000].forEach(l=>{line(g,SX(l),yb2,SX(l),yb2+5,C("muted"),1);txt(g,String(l),SX(l),yb2+28,C("muted"),8.5);});
    txt(g,"wavelength (nm)",(s0+s1)/2,H-10,C("muted"),9);
    txt(g,"ultraviolet",SX(160),yt+12,C("phase"),9);txt(g,"visible",SX(530),yt+12,C("ink-2"),9);txt(g,"infrared",SX(1400),yt+12,C("one"),9);
  }
  function upd(){
    bi.forEach((b,i)=>{const n=i+2;b.disabled=n<=nf;b.classList.toggle("on",n===ni);});
    bf.forEach((b,i)=>b.classList.toggle("on",i+1===nf));
    const e=RY*(1/(nf*nf)-1/(ni*ni)),nm=1240/e,ser={1:"Lyman",2:"Balmer",3:"Paschen"}[nf];
    $("lnRead").innerHTML='<span class="k">Drop</span>'+ni+' → '+nf+', '+ser+' series'+
      '<br><span class="k">Photon energy</span>'+e.toFixed(3)+' eV'+
      '<br><span class="k">Wavelength</span><span class="p">'+nm.toFixed(0)+' nm</span>, '+region(nm)+(region(nm)==="visible"?", "+colorName(nm):"");
    draw();
  }
  redraws.push(draw);upd();
})();

/* ================= 04 measuring the distance ================= */
(function(){
  const cv=$("smCv"),g=figureSetup(cv);let st="1s",pts=[];
  const bs=[];Object.keys(ST).forEach(k=>{const b=document.createElement("button");b.className="btn gate";b.textContent=k;b.onclick=()=>{st=k;pts=[];upd();};$("smO").appendChild(b);bs.push(b);});
  function add(n){for(let i=0;i<n;i++)pts.push(samplePoint(st));if(pts.length>20000)pts=pts.slice(-20000);upd();}
  $("smAdd").onclick=()=>add(200);$("smAdd2").onclick=()=>add(2000);$("smClr").onclick=()=>{pts=[];upd();};
  function draw(){
    const W=cv._w,H=cv._h,nar=cv._narrow,s=ST[st];clear(g,cv,C("bench"));
    /* side view, above the histogram on a phone */
    const hs=nar?120:140,cx=nar?W/2:150,cy=nar?hs+8:H/2,sc=hs*13/14/s.ext;
    g.strokeStyle=C("rule");g.lineWidth=1;g.strokeRect(cx-hs,cy-hs,2*hs,2*hs);
    g.fillStyle=hex(C("zero"),pts.length>3000?0.35:0.6);
    pts.forEach(p=>{const x=cx+sc*p.x,y=cy-sc*p.z;if(Math.abs(x-cx)<hs&&Math.abs(y-cy)<hs)g.fillRect(x-1,y-1,2,2);});
    g.fillStyle=C("one");g.beginPath();g.arc(cx,cy,3.5,0,7);g.fill();
    txt(g,"side view, ±"+s.ext+" a₀",cx,cy+hs-8,C("faint"),8.5);
    /* histogram */
    const h0=nar?18:330,h1=W-14,yb=H-(nar?35:30),yt=nar?272:26,nb=30,bw=s.hmax/nb,cnt=new Array(nb).fill(0);
    pts.forEach(p=>{const i=Math.floor(p.r/bw);if(i<nb)cnt[i]++;});
    let pm=0;for(let i=0;i<=200;i++)pm=Math.max(pm,s.P(s.hmax*i/200));
    const X=r=>h0+(h1-h0)*r/s.hmax,Y=v=>yb-(yb-yt)*v/(pm*1.25);
    line(g,h0,yb,h1,yb,C("rule-strong"),1);
    if(pts.length){g.fillStyle=hex(C("phase"),0.35);cnt.forEach((c,i)=>{const v=c/(pts.length*bw);g.fillRect(X(i*bw)+0.5,Y(v),X(bw)-X(0)-1,yb-Y(v));});}
    g.strokeStyle=C("zero");g.lineWidth=2.2;plotCurve(g,s.P,0,s.hmax,X,Y,300);g.stroke();
    const step=s.hmax>10?5:1;for(let r=0;r<=s.hmax;r+=step){line(g,X(r),yb,X(r),yb+4,C("muted"),1);txt(g,r+"",X(r),yb+14,C("muted"),8.5);}
    txt(g,"distance r (a₀)",(h0+h1)/2,H-6,C("muted"),8.5);
    txt(g,"P(r)",h1,yt,C("zero"),9.5,"right");
  }
  function upd(){
    bs.forEach(b=>b.classList.toggle("on",b.textContent===st));
    const s=ST[st],n=pts.length,m=n?pts.reduce((a,p)=>a+p.r,0)/n:0;
    $("smRead").innerHTML='<span class="k">Measurements</span>'+n+
      '<br><span class="k">Average distance, measured</span><span class="p">'+(n?m.toFixed(2)+' a₀':'none yet')+'</span>'+
      '<br><span class="k">Average distance, exact</span>'+s.mean.toFixed(1)+' a₀'+
      '<br><span class="k">Most likely distance</span>'+s.peak+' a₀';
    draw();
  }
  redraws.push(draw);upd();
})();

/* ================= 05 orbital slices ================= */
(function(){
  const cv=$("orCv"),g=figureSetup(cv);
  const OR=[
    {k:"1s",n:1,l:0,f:(x,z,r)=>Math.exp(-r)},
    {k:"2s",n:2,l:0,f:(x,z,r)=>(2-r)*Math.exp(-r/2)},
    {k:"2p_z",n:2,l:1,f:(x,z,r)=>z*Math.exp(-r/2)},
    {k:"2p_x",n:2,l:1,f:(x,z,r)=>x*Math.exp(-r/2)},
    {k:"3s",n:3,l:0,f:(x,z,r)=>(27-18*r+2*r*r)*Math.exp(-r/3)},
    {k:"3p_z",n:3,l:1,f:(x,z,r)=>(6-r)*z*Math.exp(-r/3)},
    {k:"3d_z²",n:3,l:2,f:(x,z,r)=>(3*z*z-r*r)*Math.exp(-r/3)},
    {k:"3d_xz",n:3,l:2,f:(x,z,r)=>x*z*Math.exp(-r/3)}
  ];
  const EXT={1:5,2:13,3:24};let cur=OR[0];const bs=[];
  OR.forEach(o=>{const b=document.createElement("button");b.className="btn gate";b.innerHTML=o.k.replace(/_(\w+²?)/,"<sub>$1</sub>");b.onclick=()=>{cur=o;upd();};$("orB").appendChild(b);bs.push(b);});
  function draw(){
    const Wd=cv.width,Hd=cv.height,L=EXT[cur.n],img=g.createImageData(Wd,Hd),d=img.data;
    const bg=rgbOf(C("bench")),cp=rgbOf(C("zero")),cn=rgbOf(C("one"));
    const val=new Float32Array(Wd*Hd);let mx=0;
    for(let j=0;j<Hd;j++){const z=L*(1-2*(j+0.5)/Hd);for(let i=0;i<Wd;i++){const x=L*(2*(i+0.5)/Wd-1),r=Math.hypot(x,z),v=cur.f(x,z,r);val[j*Wd+i]=v;if(Math.abs(v)>mx)mx=Math.abs(v);}}
    for(let p=0;p<Wd*Hd;p++){const v=val[p]/mx,t=Math.min(1,Math.abs(v)),c=v>=0?cp:cn;
      d[4*p]=bg[0]+(c[0]-bg[0])*t;d[4*p+1]=bg[1]+(c[1]-bg[1])*t;d[4*p+2]=bg[2]+(c[2]-bg[2])*t;d[4*p+3]=255;}
    g.putImageData(img,0,0);
    const W=cv._w,H=cv._h;
    g.fillStyle=C("ink");g.beginPath();g.arc(W/2,H/2,2.5,0,7);g.fill();
    txt(g,"x →",W-8,H-10,C("muted"),9,"right");txt(g,"z ↑",10,12,C("muted"),9,"left");
    txt(g,"±"+L+" a₀",W-8,12,C("muted"),9,"right");
  }
  function upd(){
    bs.forEach((b,i)=>b.classList.toggle("on",OR[i]===cur));
    const o=cur,lname=["s","p","d"][o.l];
    $("orRead").innerHTML='<span class="k">Quantum numbers</span>n = '+o.n+', l = '+o.l+' ('+lname+')'+
      '<br><span class="k">Energy</span><span class="z">E<sub>'+o.n+'</sub> = '+(-RY/(o.n*o.n)).toFixed(2).replace("-","−")+' eV</span>'+
      '<br><span class="k">Nodes</span>'+(o.n-1)+' in all, '+(o.n-o.l-1)+' sphere'+(o.n-o.l-1===1?'':'s')+' and '+o.l+' through the proton'+
      '<br><span class="k">Colors</span><span class="z">ψ &gt; 0</span> · <span class="o">ψ &lt; 0</span>';
    draw();
  }
  redraws.push(draw);upd();
})();

/* ================= check-ups ================= */
const near=(v,x,tol)=>Math.abs(v-x)<=tol;
quizEngine([
  {id:"q1",sec:"12.1",type:"num",unit:"eV",q:"What is the potential energy V = −ke²/r of the electron at r = a₀ = 0.0529 nm, in eV? Use ke² = 1.44 eV·nm.",
   ok:v=>v>=-27.5&&v<=-26.9,
   hint:v=>near(v,27.2,0.4)?"The proton attracts the electron, so V is negative.":near(v,-13.6,0.2)?"−13.6 eV is the total energy E. The potential energy alone is twice as negative, and the kinetic energy makes up the difference.":"V = −1.44 eV·nm / 0.0529 nm.",
   sol:"V = −1.44/0.0529 eV = −27.2 eV. The kinetic energy is +13.6 eV, and the total is −13.6 eV."},
  {id:"q2",sec:"12.1",type:"mc",q:"Why does the electron not fall into the proton?",
   opts:[["The proton repels it at short distances","The Coulomb force between them is attractive at every distance."],
         ["Confining it to a smaller radius raises its kinetic energy as 1/r², faster than the attraction deepens as −1/r",null],
         ["It moves too fast to be caught","A classical electron would radiate, slow down and spiral in. Speed alone does not save it."],
         ["There is no force inside an atom","The Coulomb force acts at all distances."]],
   ans:1,
   sol:"By the uncertainty principle, an electron held within radius r has kinetic energy of about ħ²/(2mr²). At small r this beats −ke²/r, so the total energy has a minimum at a₀ instead of falling forever."},
  {id:"q3",sec:"12.2",type:"num",unit:"eV",q:"What is the energy E₃ of level n = 3 of hydrogen, in eV?",
   ok:v=>v>=-1.52&&v<=-1.50,
   hint:v=>near(v,1.51,0.02)?"Bound states have negative energies.":near(v,-4.53,0.05)?"Divide by n², not by n.":"E₃ = −13.6 eV/3².",
   sol:"E₃ = −13.6/9 eV = −1.51 eV."},
  {id:"q4",sec:"12.2",type:"num",unit:"eV",q:"How much energy frees an electron that is in level n = 3?",
   ok:v=>v>=1.50&&v<=1.52,
   hint:v=>near(v,13.6,0.2)?"13.6 eV frees it from n = 1. This electron starts higher.":near(v,-1.51,0.02)?"The energy you must supply is positive.":"Raise it from E₃ to E = 0.",
   sol:"0 − (−1.51 eV) = 1.51 eV."},
  {id:"q5",sec:"12.3",type:"num",unit:"nm",q:"What wavelength does hydrogen emit when the electron drops from n = 4 to n = 2, in nm?",
   ok:v=>v>=483&&v<=489,
   hint:v=>near(v,2.55,0.03)?"2.55 eV is the photon energy. Convert with λ = 1240 eV·nm / E.":near(v,97.3,1.5)?"That is the drop to n = 1.":near(v,656,3)?"656 nm is the drop from n = 3.":"hf = 13.6 × (1/4 − 1/16) eV, then λ = 1240/hf.",
   sol:"hf = 13.6 × (1/4 − 1/16) eV = 2.55 eV, so λ = 1240/2.55 nm = 486 nm, the blue-green Balmer line."},
  {id:"q6",sec:"12.3",type:"mc",q:"Why are all the lines of the Lyman series in the ultraviolet?",
   opts:[["Every drop to n = 1 releases at least 10.2 eV, more than a visible photon carries",null],
         ["Lyman lines come from heavier atoms","They come from hydrogen. The lower level, n = 1, is what sets them apart."],
         ["n = 1 is the highest level","n = 1 is the lowest level, the ground state."],
         ["Ultraviolet photons are emitted more often","How often a line appears does not set its wavelength."]],
   ans:0,
   sol:"The smallest drop to n = 1 is from n = 2, which gives 10.2 eV, or 122 nm. Visible photons carry only about 1.7 to 3.3 eV."},
  {id:"q7",sec:"12.4",type:"mc",q:"In the ground state, at what distance from the proton is the electron most likely to be found?",
   opts:[["At r = 0, where |ψ|² is largest","|ψ|² is a probability per volume, and a shell near r = 0 has almost no volume."],
         ["At r = a₀",null],
         ["At r = 2a₀","At 2a₀ the factor e^(−2r/a₀) has already cut P(r) well below its peak."],
         ["Equally likely at any distance","P(r) starts at zero, peaks and then falls."]],
   ans:1,
   sol:"P(r) = 4πr²|ψ|² grows as r² and falls as e^(−2r/a₀). Its slope is zero at r = a₀, which is the most likely distance."},
  {id:"q8",sec:"12.5",type:"num",unit:"",q:"How many orbitals does level n = 3 of hydrogen have?",
   ok:v=>v===9,
   hint:v=>v===3?"Count every m for each l, not only the l values.":v===18?"That counts both spins. Count orbitals.":"l = 0, 1, 2 gives 1 + 3 + 5 orbitals.",
   sol:"l = 0 gives one (3s), l = 1 gives three (3p), l = 2 gives five (3d). 1 + 3 + 5 = 9 = 3²."},
  {id:"q9",sec:"12.5",type:"num",unit:"",q:"How many nodes does a 3d orbital have in all?",
   ok:v=>v===2,
   hint:v=>v===3?"The rule is n − 1, not n.":v===0?"Every orbital above 1s has nodes. Use n − 1.":"Count n − 1. Then check that l = 2 of them pass through the proton and n − l − 1 = 0 are spheres.",
   sol:"n − 1 = 2. Both pass through the proton, since l = 2, and there is no spherical node, since n − l − 1 = 0."}
],"qf6-quiz-v1");

tocBuild();
})();
