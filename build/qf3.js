(function(){
"use strict";
const {frame,axisText,quizEngine,tocBuild,C,redraws,hex,clear,line,dash,REDUCED}=QC;
const $=id=>document.getElementById(id);
const HB=1.0546e-34,ME=9.109e-31;
function animWhenVisible(el,step){
  let vis=false,raf=0,last=0;
  function loop(t){if(!vis){raf=0;return;}const dt=last?Math.min(0.05,(t-last)/1000):0;last=t;step(dt);raf=requestAnimationFrame(loop);}
  if(!("IntersectionObserver" in window)){vis=true;raf=requestAnimationFrame(loop);return;}
  new IntersectionObserver(es=>es.forEach(e=>{vis=e.isIntersecting;if(vis&&!raf){last=0;raf=requestAnimationFrame(loop);}})).observe(el);
}
/* canvas text with superscripts: characters such as ⁻¹⁵ are drawn as small raised digits,
   since the fonts carry some superscript digits and not others */
function supText(g,s,x,y,col,size,align,base,weight){
  const S="⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿ",N="0123456789−+n",runs=[];let cur="",up=false;
  for(const ch of s){const k=S.indexOf(ch),u=k>=0;if(u!==up&&cur){runs.push([cur,up]);cur="";}up=u;cur+=u?N[k]:ch;}
  if(cur)runs.push([cur,up]);
  size=size||9.5;g.fillStyle=col||C("muted");g.textBaseline=base||"middle";g.textAlign="left";
  let w=0;runs.forEach(r=>{labelFont(g,r[1]?size*0.72:size,weight||400);r.push(g.measureText(r[0]).width);w+=r[2];});
  let x0=(align==="right"||align==="end")?x-w:(align==="left"||align==="start")?x:x-w/2;
  runs.forEach(r=>{labelFont(g,r[1]?size*0.72:size,weight||400);g.fillText(r[0],x0,r[1]?y-size*0.42:y);x0+=r[2];});
}
const SUPRE=/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿ]/;
function txt(g,s,x,y,col,size,align,base,weight){if(SUPRE.test(s))return supText(g,s,x,y,col,size,align,base,weight);labelFont(g,size||9.5,weight||400);g.fillStyle=col||C("muted");g.textAlign=align||"center";g.textBaseline=base||"middle";g.fillText(s,x,y);}
function sci(v){const e=Math.floor(Math.log10(v)),m=v/Math.pow(10,e);return m.toFixed(2)+" × 10<sup>"+(e<0?"−":"")+Math.abs(e)+"</sup>";}
function plotCurve(g,f,x0,x1,X,Y,n){g.beginPath();for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;i?g.lineTo(X(x),Y(f(x))):g.moveTo(X(x),Y(f(x)));}}

/* ================= hero: a traveling packet ================= */
(function(){
  const cv=$("heroWP"),g=figureSetup(cv);let t=0;
  function draw(){
    const W=cv._w,H=cv._h,x0=14,x1=W-14,yc=H*0.5,A=H*0.32,s=0.13,k=40;
    clear(g,cv,null);line(g,x0,yc,x1,yc,C("grid"),1);
    const c=((t*0.12)%1.6)-0.8,X=u=>x0+(x1-x0)*(u+1)/2;
    g.beginPath();g.moveTo(X(-1),yc);for(let i=0;i<=200;i++){const u=-1+2*i/200,e=Math.exp(-Math.pow(u-c,2)/(4*s*s));g.lineTo(X(u),yc-A*e*e);}g.lineTo(X(1),yc);g.closePath();
    g.fillStyle=hex(C("phase"),0.18);g.fill();
    g.strokeStyle=C("zero");g.lineWidth=2.2;plotCurve(g,u=>Math.exp(-Math.pow(u-c,2)/(4*s*s))*Math.cos(k*(u-c)),-1,1,X,v=>yc-A*v,400);g.stroke();
    txt(g,"real part of ψ",x0,H-24,C("zero"),9.5,"left");txt(g,"|ψ|²",x0,H-10,C("phase"),9.5,"left");
  }
  draw();redraws.push(draw);
  if(!REDUCED)animWhenVisible(cv,dt=>{t+=dt;draw();});
})();

/* ================= 02 build a packet ================= */
(function(){
  const cv=$("bpCv"),g=figureSetup(cv),N=$("bpN"),S=$("bpS"),K0=6;
  function comps(){
    const n=+N.value,s=+S.value,out=[];
    if(n===1){out.push([K0,1]);return out;}
    const dk=5*s/(n-1);
    for(let j=0;j<n;j++){const k=K0+(j-(n-1)/2)*dk;out.push([k,Math.exp(-Math.pow(k-K0,2)/(4*s*s))]);}
    return out;
  }
  function draw(){
    const W=cv._w,H=cv._h,cs=comps(),ws=cs.reduce((a,c)=>a+c[1],0),xl=30,xr=W-16,XR=15;
    clear(g,cv,C("bench"));
    /* spectrum */
    const kx=k=>xl+(xr-xl)*(k-(K0-9))/18,yb=64;
    line(g,xl,yb,xr,yb,C("rule-strong"),1);
    cs.forEach(c=>{g.fillStyle=C("one");g.fillRect(kx(c[0])-1.5,yb-44*c[1],3,44*c[1]);});
    txt(g,"amplitude of each wave against its wave number k",xl,12,C("one"),9,"left");
    [K0-8,K0-4,K0,K0+4,K0+8].forEach(k=>txt(g,k.toFixed(0),kx(k),yb+10,C("muted"),8.5));
    /* sum */
    const X=x=>xl+(xr-xl)*(x+XR)/(2*XR),y1=150,y2=278;
    line(g,xl,y1,xr,y1,C("grid"),1);line(g,xl,y2,xr,y2,C("grid"),1);
    const show=cs.length<=5?cs:[cs[Math.floor(cs.length/2)-1],cs[Math.floor(cs.length/2)],cs[Math.floor(cs.length/2)+1]];
    show.forEach(c=>{g.strokeStyle=hex(C("muted"),0.55);g.lineWidth=1;plotCurve(g,x=>c[1]*Math.cos(c[0]*x),-XR,XR,X,v=>y1-30*v,600);g.stroke();});
    txt(g,cs.length<=5?"the waves being added":"three of the waves being added",xl,y1-42,C("muted"),9,"left");
    const re=x=>cs.reduce((a,c)=>a+c[1]*Math.cos(c[0]*x),0)/ws,im=x=>cs.reduce((a,c)=>a+c[1]*Math.sin(c[0]*x),0)/ws;
    g.beginPath();g.moveTo(X(-XR),y2);for(let i=0;i<=800;i++){const x=-XR+2*XR*i/800,d=re(x)*re(x)+im(x)*im(x);g.lineTo(X(x),y2-60*d);}g.lineTo(X(XR),y2);g.closePath();g.fillStyle=hex(C("phase"),0.25);g.fill();
    g.strokeStyle=C("zero");g.lineWidth=1.8;plotCurve(g,re,-XR,XR,X,v=>y2-60*v,1200);g.stroke();
    txt(g,"their sum: real part, and the density |ψ|² shaded",xl,y2-74,C("zero"),9,"left");
    txt(g,"−15 nm",xl,H-6,C("muted"),8.5,"left");txt(g,"+15 nm",xr,H-6,C("muted"),8.5,"right");txt(g,"0",X(0),H-6,C("muted"),8.5);
  }
  function upd(){
    const n=+N.value,s=+S.value,dk=n>1?5*s/(n-1):0;
    $("bpNV").textContent=n;$("bpSV").innerHTML='<span class="nocap">'+s.toFixed(1)+' nm<sup>−1</sup></span>';
    $("bpRead").innerHTML=n===1?'<span class="k">One wave</span>a plane wave, the same density everywhere':
      '<span class="k">Spacing of the wave numbers</span><span class="nocap">δk</span> = '+dk.toFixed(3)+' nm<sup>−1</sup>'+
      '<br><span class="k">Packets repeat every <span class="nocap">2π/δk</span></span><span class="z">'+(2*Math.PI/dk).toFixed(1)+' nm</span>'+(2*Math.PI/dk>30?' (off the edge)':'')+
      '<br><span class="k">Width of each packet, about 1/(2 × spread)</span>'+(1/(2*s)).toFixed(2)+' nm';
    draw();
  }
  N.oninput=upd;S.oninput=upd;redraws.push(draw);upd();
})();

/* ================= 04 squeeze a packet ================= */
(function(){
  const cv=$("unCv"),g=figureSetup(cv),X0=$("unX");let shape="Gaussian";
  const SH=["Gaussian","sharp peak"],btn=SH.map(n=>{const b=document.createElement("button");b.className="btn";b.textContent=n;b.onclick=()=>{shape=n;upd();};$("unShape").appendChild(b);return b;});
  function widths(){const dx=+X0.value;return shape==="Gaussian"?[dx,1/(2*dx)]:[dx,1/(Math.SQRT2*dx)];}
  function draw(){
    const W=cv._w,H=cv._h,dx=+X0.value,a=Math.SQRT2*dx,gw=(W-60)/2,yb=H-34,hh=H-80;
    clear(g,cv,C("bench"));
    [[24,"position x, nm",1.5,x=>shape==="Gaussian"?Math.exp(-x*x/(2*dx*dx)):Math.exp(-2*Math.abs(x)/a),C("zero"),"|ψ(x)|²"],
     [24+gw+36,"wave number k, nm⁻¹",40,k=>{const sk=1/(2*dx);return shape==="Gaussian"?Math.exp(-k*k/(2*sk*sk)):1/Math.pow(1+k*k*a*a,2);},C("one"),"|A(k)|²"]].forEach(P=>{
      const xl=P[0],xr=xl+gw,R=P[2],X=u=>xl+gw*(u+R)/(2*R);
      line(g,xl,yb,xr,yb,C("rule-strong"),1);
      g.beginPath();g.moveTo(X(-R),yb);for(let i=0;i<=400;i++){const u=-R+2*R*i/400;g.lineTo(X(u),yb-hh*P[3](u));}g.lineTo(X(R),yb);g.closePath();
      g.fillStyle=hex(P[4],0.22);g.fill();g.strokeStyle=P[4];g.lineWidth=2;plotCurve(g,P[3],-R,R,X,v=>yb-hh*v,400);g.stroke();
      txt(g,P[5],xl,16,P[4],10,"left","middle",600);txt(g,P[1],(xl+xr)/2,H-10,C("muted"),9);
      txt(g,"−"+R,xl,yb+12,C("muted"),8.5,"left");txt(g,"+"+R,xr,yb+12,C("muted"),8.5,"right");txt(g,"0",X(0),yb+12,C("muted"),8.5);
    });
  }
  function upd(){
    btn.forEach((b,i)=>b.classList.toggle("on",SH[i]===shape));
    const [dx,dk]=widths(),dp=HB*dk*1e9;
    $("unXV").innerHTML='<span class="nocap">'+dx.toFixed(2)+' nm</span>';
    $("unRead").innerHTML='<span class="k">Width in position, <span class="nocap">Δx</span></span>'+dx.toFixed(3)+' nm'+
      '<br><span class="k">Width in wave number, <span class="nocap">Δk</span></span>'+dk.toFixed(2)+' nm<sup>−1</sup>'+
      '<br><span class="k">Product <span class="nocap">Δx Δk</span></span><span class="p">'+(dx*dk).toFixed(3)+'</span>'+(shape==="Gaussian"?' (the smallest possible)':' (more than ½)')+
      '<br><span class="k">For an electron, speed spread <span class="nocap">ħΔk/m</span></span>'+sci(dp/ME)+' m/s';
    draw();
  }
  X0.oninput=upd;redraws.push(draw);upd();
})();

/* ================= 06 spreading ================= */
(function(){
  const cv=$("spCv"),g=figureSetup(cv),X0=$("spX"),T=$("spT"),K0=2;let play=false;
  const v=HB*K0*1e9/ME;           /* m/s */
  const tau=()=>2*ME*Math.pow(+X0.value*1e-9,2)/HB;   /* s */
  function draw(){
    const W=cv._w,H=cv._h,x0=+X0.value,t=+T.value*1e-15,dx=x0*Math.sqrt(1+Math.pow(t/tau(),2)),c=v*t*1e9;
    const xl=20,xr=W-16,yb=H-34,XL=-5,XR=25,X=x=>xl+(xr-xl)*(x-XL)/(XR-XL),A=H-80;
    clear(g,cv,C("bench"));line(g,xl,yb,xr,yb,C("rule-strong"),1);
    for(let x=0;x<=25;x+=5){line(g,X(x),yb,X(x),yb+4,C("ink-2"),1);txt(g,x+" nm",X(x),yb+14,C("muted"),8.5);}
    g.strokeStyle=hex(C("muted"),0.6);g.lineWidth=1;dash(g,[3,3]);plotCurve(g,x=>Math.exp(-x*x/(2*x0*x0)),XL,XR,X,u=>yb-A*u,800);g.stroke();dash(g);
    const h=x0/dx;
    g.beginPath();g.moveTo(X(XL),yb);for(let i=0;i<=800;i++){const x=XL+(XR-XL)*i/800;g.lineTo(X(x),yb-A*h*Math.exp(-Math.pow(x-c,2)/(2*dx*dx)));}g.lineTo(X(XR),yb);g.closePath();
    g.fillStyle=hex(C("phase"),0.3);g.fill();g.strokeStyle=C("phase");g.lineWidth=2;plotCurve(g,x=>h*Math.exp(-Math.pow(x-c,2)/(2*dx*dx)),XL,XR,X,u=>yb-A*u,800);g.stroke();
    txt(g,"dashed: the packet at t = 0",xl,14,C("muted"),9,"left");
    txt(g,"t = "+(+T.value).toFixed(1)+" fs",xr,14,C("phase"),10,"right","middle",600);
  }
  function upd(){
    const x0=+X0.value,t=+T.value*1e-15,ta=tau(),dx=x0*Math.sqrt(1+Math.pow(t/ta,2));
    $("spXV").innerHTML='<span class="nocap">'+x0.toFixed(2)+' nm</span>';$("spTV").innerHTML='<span class="nocap">'+(+T.value).toFixed(1)+' fs</span>';
    $("spRead").innerHTML='<span class="k">Spreading time <span class="nocap">τ = 2mΔx₀²/ħ</span></span><span class="p">'+(ta*1e15).toFixed(2)+' fs</span>'+
      '<br><span class="k">Width now</span>Δx = '+dx.toFixed(2)+' nm, '+(dx/x0).toFixed(1)+' times the start'+
      '<br><span class="k">Center moves at <span class="nocap">ħk₀/m</span></span>'+(v/1e3).toFixed(0)+' km/s, so '+(v*t*1e9).toFixed(1)+' nm so far';
    draw();
  }
  $("spPlay").onclick=function(){play=!play;this.textContent=play?"Pause":"Play";if(play&&+T.value>=40)T.value=0;if(REDUCED){T.value=40;play=false;this.textContent="Play";upd();}};
  $("spReset").onclick=()=>{T.value=0;upd();};
  X0.oninput=upd;T.oninput=upd;redraws.push(draw);upd();
  animWhenVisible(cv,dt=>{if(!play)return;T.value=Math.min(40,+T.value+dt*5);upd();if(+T.value>=40){play=false;$("spPlay").textContent="Play";}});
})();

/* ================= check-ups ================= */
const near=(v,x,tol)=>Math.abs(v-x)<=tol;
quizEngine([
  {id:"q1",sec:"9.1",type:"mc",q:"Why can a single plane wave e^(ikx) not describe an electron that is known to be in a small region?",
   opts:[["Its wavelength is too short","Any wavelength gives the same problem. The issue is where the density is large."],
         ["Its density |ψ|² is the same everywhere, so it puts the electron nowhere in particular",null],
         ["It has no momentum","It has a definite momentum, ħk. What it lacks is a position."],
         ["It cannot be complex","Wave functions can be complex. That is not the issue."]],
   ans:1,
   sol:"|e^(ikx)|² = 1 at every x. To make the density large in one region and small elsewhere you need many waves that reinforce there and cancel elsewhere, which is a wave packet."},
  {id:"q2",sec:"9.2",type:"num",unit:"nm",q:"Waves with wave numbers spaced δk = 0.50 nm<sup>−1</sup> apart are added. How far apart are the repeated packets, in nm?",
   ok:v=>near(v,12.57,0.1),
   hint:v=>near(v,2,0.01)?"2 nm is 1/δk. The repeat distance is 2π/δk.":"The waves are back in step when δk · x = 2π.",
   sol:"x = 2π/δk = 2π/0.50 = 12.6 nm."},
  {id:"q3",sec:"9.3",type:"num",unit:"nm",q:"An electron's wave numbers follow a Gaussian with Δk = 2.0 nm<sup>−1</sup>. What is the width Δx of its packet, in nm?",
   ok:v=>near(v,0.25,0.005),
   hint:v=>near(v,0.5,0.005)?"0.5 nm is 1/Δk. For Gaussians Δx = 1/(2Δk).":near(v,4,0.05)?"The widths go opposite ways. A wider Δk means a narrower packet.":"Use Δx = 1/(2Δk).",
   sol:"Δx = 1/(2 × 2.0 nm<sup>−1</sup>) = 0.25 nm."},
  {id:"q4",sec:"9.4",type:"num",unit:"km/s",q:"An electron is confined to Δx = 1.0 nm. What is the smallest possible spread in its speed, in km/s?",
   ok:v=>v>=57&&v<=59,
   hint:v=>near(v,115.8,2)?"You used ħ/Δx. The bound is ħ/(2Δx).":near(v,57900,600)?"That is in m/s. Convert to km/s.":"Δv = ħ/(2 m Δx), with m = 9.11 × 10<sup>−31</sup> kg.",
   sol:"Δp ≥ ħ/(2Δx) = 1.055 × 10<sup>−34</sup>/(2 × 10<sup>−9</sup>) = 5.3 × 10<sup>−26</sup> kg·m/s. Δv = Δp/m = 5.8 × 10<sup>4</sup> m/s = 58 km/s. Ten times wider than in Example 9.3, so ten times slower."},
  {id:"q5",sec:"9.4",type:"mc",q:"What is the origin of the uncertainty principle?",
   opts:[["Measuring instruments always disturb what they measure","Disturbance by measurement is real, but the principle holds for the wave function itself, before anything is measured."],
         ["A narrow wave function must be built from many wave numbers, so it has a wide spread of momentum",null],
         ["Particles move too fast to be located","Even a packet at rest on average has Δx Δp ≥ ħ/2."],
         ["Our instruments are not yet precise enough","No improvement in instruments can beat it. It is a property of waves."]],
   ans:1,
   sol:"Position and wave number are linked by the Fourier transform. A function narrow in x is wide in k. With p = ħk this gives Δx Δp ≥ ħ/2, whatever the apparatus."},
  {id:"q6",sec:"9.4",type:"mc",q:"Electron A is confined to 0.1 nm and electron B to 1 nm. How do their least kinetic energies compare?",
   opts:[["A has about 10 times more","Δp scales as 1/Δx, but the energy goes as Δp², so as 1/Δx²."],
         ["A has about 100 times more",null],
         ["They are the same","Confinement costs more energy the tighter it is."],
         ["B has more, since it has more room","More room means a smaller momentum spread and less energy."]],
   ans:1,
   sol:"Δp ≥ ħ/(2Δx), and kinetic energy is about Δp²/(2m), so it scales as 1/Δx². Ten times tighter costs a hundred times more energy, about 1 eV against 0.01 eV."},
  {id:"q7",sec:"9.5",type:"num",unit:"mm",q:"Light of wavelength 500 nm passes a slit 0.050 mm wide. How far from the center is the first dark band on a screen 1.0 m away, in mm?",
   ok:v=>near(v,10,0.15),
   hint:v=>near(v,0.01,0.0002)?"That is the answer in meters, or the angle in radians. Multiply the angle by the distance and convert to mm.":"Use sin θ ≈ θ = λ/a, then distance = L θ.",
   sol:"θ = λ/a = 5.0 × 10<sup>−7</sup>/5.0 × 10<sup>−5</sup> = 0.010 rad. On the screen, 1.0 m × 0.010 = 0.010 m = 10 mm."},
  {id:"q8",sec:"9.6",type:"num",unit:"fs",q:"An electron packet starts with Δx₀ = 1.0 nm. What is its spreading time τ, in femtoseconds?",
   ok:v=>v>=16.5&&v<=18,
   hint:v=>near(v,0.173,0.01)?"0.17 fs is τ for 0.1 nm. τ grows as Δx₀², so ten times wider means a hundred times longer.":near(v,1.73,0.05)?"τ grows as the square of Δx₀.":"Use τ = 2mΔx₀²/ħ.",
   sol:"τ = 2 × 9.11 × 10<sup>−31</sup> × (10<sup>−9</sup>)²/(1.055 × 10<sup>−34</sup>) = 1.73 × 10<sup>−14</sup> s = 17 fs, a hundred times longer than for a 0.1 nm packet."},
  {id:"q9",sec:"9.6",type:"mc",q:"Two free electron packets start with widths 0.2 nm and 2 nm. Which one spreads faster?",
   opts:[["The 0.2 nm packet",null],
         ["The 2 nm packet","A wider packet has a smaller momentum spread, so a smaller speed spread."],
         ["Both spread at the same rate","τ = 2mΔx₀²/ħ depends strongly on the starting width."],
         ["Neither spreads, since no force acts","No force is needed. The packet already contains a spread of speeds."]],
   ans:0,
   sol:"The narrow packet has the larger momentum spread, Δp ≥ ħ/(2Δx₀), so its parts move apart faster. Its τ is a hundred times shorter."}
],"qf3-quiz-v1");

tocBuild();
})();
