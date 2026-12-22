(function(){
"use strict";
const {frame,axisText,quizEngine,tocBuild,C,redraws,hex,clear,line,dash,D2R,REDUCED}=QC;
const $=id=>document.getElementById(id);
function animWhenVisible(el,step){
  let vis=false,raf=0,last=0;
  function loop(t){if(!vis){raf=0;return;}const dt=last?Math.min(0.05,(t-last)/1000):0;last=t;step(dt);raf=requestAnimationFrame(loop);}
  if(!("IntersectionObserver" in window)){vis=true;raf=requestAnimationFrame(loop);return;}
  new IntersectionObserver(es=>es.forEach(e=>{vis=e.isIntersecting;if(vis&&!raf){last=0;raf=requestAnimationFrame(loop);}})).observe(el);
}
function sci(v){const e=Math.floor(Math.log10(v)),m=v/Math.pow(10,e);return m.toFixed(2)+" × 10<sup>"+(e<0?"−":"")+Math.abs(e)+"</sup>";}
function txt(g,s,x,y,col,size,align,base,weight){labelFont(g,size||9.5,weight||400);g.fillStyle=col||C("muted");g.textAlign=align||"center";g.textBaseline=base||"middle";g.fillText(s,x,y);}
function arrowLine(g,x1,y1,x2,y2,col,w){
  const L=Math.hypot(x2-x1,y2-y1);g.strokeStyle=col;g.fillStyle=col;g.lineWidth=w||2;g.lineCap="round";
  if(L<3){g.beginPath();g.arc(x1,y1,2,0,7);g.fill();g.lineCap="butt";return;}
  const a=Math.atan2(y2-y1,x2-x1),hl=Math.min(8,L*0.45);
  g.beginPath();g.moveTo(x1,y1);g.lineTo(x2-hl*0.7*Math.cos(a),y2-hl*0.7*Math.sin(a));g.stroke();g.lineCap="butt";
  g.beginPath();g.moveTo(x2,y2);g.lineTo(x2-hl*Math.cos(a-0.42),y2-hl*Math.sin(a-0.42));g.lineTo(x2-hl*Math.cos(a+0.42),y2-hl*Math.sin(a+0.42));g.closePath();g.fill();
}

/* ---------- the shapes used on this page, on 0 < x < 1 (in units of L) ---------- */
const gauss=(x,m,s)=>Math.exp(-Math.pow((x-m)/s,2)/2);
const RAW={
  "flat":x=>1,
  "wire, lowest":x=>Math.SQRT2*Math.sin(Math.PI*x),
  "wire, second":x=>Math.SQRT2*Math.sin(2*Math.PI*x),
  "one bump":x=>gauss(x,0.5,0.1),
  "two bumps":x=>gauss(x,0.25,0.07)+gauss(x,0.75,0.07)
};
const NAMES=Object.keys(RAW);
/* normalized densities, tabulated */
const NG=1000,TAB={};
NAMES.forEach(n=>{const d=new Float64Array(NG+1);let s=0;for(let i=0;i<=NG;i++){const v=RAW[n](i/NG);d[i]=v*v;}
  for(let i=0;i<NG;i++)s+=(d[i]+d[i+1])/2/NG;for(let i=0;i<=NG;i++)d[i]/=s;TAB[n]=d;});
const dens=(n,x)=>{const t=Math.max(0,Math.min(1,x))*NG,i=Math.min(NG-1,Math.floor(t)),f=t-i;return TAB[n][i]*(1-f)+TAB[n][i+1]*f;};
function integ(n,a,b,fn){if(b<a){const t=a;a=b;b=t;}const m=400;let s=0;for(let i=0;i<m;i++){const x=a+(b-a)*(i+0.5)/m;s+=(fn?fn(x):1)*dens(n,x);}return s*(b-a)/m;}
const moments=n=>{const m=integ(n,0,1,x=>x),m2=integ(n,0,1,x=>x*x);return [m,Math.sqrt(Math.max(0,m2-m*m))];};
const dmax=n=>{let m=0;for(let i=0;i<=NG;i++)m=Math.max(m,TAB[n][i]);return m;};
function sample(n){const M=dmax(n);for(;;){const x=Math.random();if(Math.random()*M<dens(n,x))return x;}}
function shapeButtons(el,cur,cb){return NAMES.map(n=>{const b=document.createElement("button");b.className="btn";b.textContent=n;b.onclick=()=>cb(n);el.appendChild(b);return b;});}

/* ================= hero: a moving packet ================= */
(function(){
  const cv=$("heroWF"),g=figureSetup(cv);let t=0;
  function draw(){
    const W=cv._w,H=cv._h,x0=18,x1=W-18,yc=H*0.46,A=H*0.3,k=4,s=0.24;
    clear(g,cv,null);
    line(g,x0,yc,x1,yc,C("grid"),1);
    const X=u=>x0+(x1-x0)*(u+1)/2;
    g.beginPath();g.moveTo(X(-1),yc);
    for(let i=0;i<=200;i++){const u=-1+2*i/200,e=Math.exp(-u*u/(2*s*s));g.lineTo(X(u),yc-A*e*e*0.95);}
    g.lineTo(X(1),yc);g.closePath();g.fillStyle=hex(C("phase"),0.18);g.fill();
    [["im",C("one"),1.2,0.5],["re",C("zero"),2.4,1]].forEach(c=>{
      g.strokeStyle=c[1];g.lineWidth=c[2];g.globalAlpha=c[3];g.beginPath();
      for(let i=0;i<=300;i++){const u=-1+2*i/300,e=Math.exp(-u*u/(2*s*s)),ph=k*u*6-t,v=c[0]==="re"?Math.cos(ph):Math.sin(ph);i?g.lineTo(X(u),yc-A*e*v):g.moveTo(X(u),yc-A*e*v);}
      g.stroke();g.globalAlpha=1;});
    txt(g,"real part of ψ",x0,H-40,C("zero"),9.5,"left");txt(g,"imaginary part",x0,H-26,C("one"),9.5,"left");txt(g,"|ψ|², the density",x0,H-12,C("phase"),9.5,"left");
  }
  draw();redraws.push(draw);
  if(!REDUCED)animWhenVisible(cv,dt=>{t+=dt*4;draw();});
})();

/* ================= 02 areas ================= */
(function(){
  const cv=$("arCv"),g=figureSetup(cv),A=$("arA"),B=$("arB");let cur="wire, lowest";
  const btn=shapeButtons($("arShape"),cur,n=>{cur=n;upd();});
  function draw(){
    const a=Math.min(+A.value,+B.value),b=Math.max(+A.value,+B.value),F=frame(g,cv,{l:44,r:16,t:20,b:34}),M=Math.max(dmax(cur),1)*1.12;
    const X=x=>F.l+F.w*x,Y=v=>F.b-F.h*v/M;
    for(let v=0;v<=M;v+=M>3?1:0.5){line(g,F.l,Y(v),F.r,Y(v),C("grid"),1);axisText(g,String(v),F.l-6,Y(v),"right","middle");}
    [0,0.25,0.5,0.75,1].forEach(x=>axisText(g,x===0?"0":x===1?"L":x+"L",X(x),F.b+11,"center","middle"));
    axisText(g,"position x",(F.l+F.r)/2,F.b+26,"center","middle");axisText(g,"|ψ|², in units of 1/L",F.l,F.t-10,"left","middle");
    g.beginPath();g.moveTo(X(a),Y(0));for(let i=0;i<=200;i++){const x=a+(b-a)*i/200;g.lineTo(X(x),Y(dens(cur,x)));}g.lineTo(X(b),Y(0));g.closePath();
    g.fillStyle=hex(C("zero"),0.25);g.fill();
    g.strokeStyle=C("zero");g.lineWidth=2.4;g.beginPath();for(let i=0;i<=400;i++){const x=i/400;i?g.lineTo(X(x),Y(dens(cur,x))):g.moveTo(X(x),Y(dens(cur,x)));}g.stroke();
    [[a,"a",-1],[b,"b",1]].forEach(p=>{dash(g,[3,3]);line(g,X(p[0]),F.t,X(p[0]),F.b,C("one"),1.2);dash(g);axisText(g,p[1],X(p[0])+6*p[2],F.t+4,p[2]<0?"right":"left","middle",C("one"),10.5);});
  }
  function upd(){
    btn.forEach((b,i)=>b.classList.toggle("on",NAMES[i]===cur));
    const a=Math.min(+A.value,+B.value),b=Math.max(+A.value,+B.value),P=integ(cur,a,b),T=integ(cur,0,1);
    $("arAV").textContent=(+A.value).toFixed(2)+" L";$("arBV").textContent=(+B.value).toFixed(2)+" L";
    $("arRead").innerHTML='<span class="k">Probability between a and b</span>∫ |ψ|² dx = <span class="z">'+P.toFixed(3)+'</span>'+
      '<br><span class="k">The same as a percentage</span>'+(100*P).toFixed(1)+'%'+
      '<br><span class="k">Total area, 0 to L</span>'+T.toFixed(3);
    draw();
  }
  A.oninput=upd;B.oninput=upd;redraws.push(draw);upd();
})();

/* ================= 03 sampling ================= */
(function(){
  const cv=$("smCv"),g=figureSetup(cv);let cur="two bumps",xs=[];
  const btn=shapeButtons($("smShape"),cur,n=>{cur=n;xs=[];upd();});
  function draw(){
    const F=frame(g,cv,{l:44,r:16,t:20,b:34}),M=dmax(cur)*1.15,nb=50,bins=new Array(nb).fill(0);
    const X=x=>F.l+F.w*x,Y=v=>F.b-F.h*v/M;
    xs.forEach(x=>bins[Math.min(nb-1,Math.floor(x*nb))]++);
    [0,0.25,0.5,0.75,1].forEach(x=>axisText(g,x===0?"0":x===1?"L":x+"L",X(x),F.b+11,"center","middle"));
    axisText(g,"measured position",(F.l+F.r)/2,F.b+26,"center","middle");
    if(xs.length){g.fillStyle=hex(C("zero"),0.5);bins.forEach((c,k)=>{const h=c/xs.length*nb;g.fillRect(X(k/nb)+0.5,Y(h),F.w/nb-1,F.b-Y(h));});}
    dash(g,[4,3]);g.strokeStyle=C("phase");g.lineWidth=1.8;g.beginPath();for(let i=0;i<=300;i++){const x=i/300;i?g.lineTo(X(x),Y(dens(cur,x))):g.moveTo(X(x),Y(dens(cur,x)));}g.stroke();dash(g);
    axisText(g,"dashed: |ψ|²   bars: your measurements",F.l,F.t-10,"left","middle");
    const [m,s]=moments(cur);
    line(g,X(m),F.t,X(m),F.b,C("one"),2);axisText(g,"⟨x⟩",X(m)+4,F.t+8,"left","middle",C("one"),10);
    g.fillStyle=hex(C("one"),0.12);g.fillRect(X(m-s),F.t,X(m+s)-X(m-s),F.b-F.t);
  }
  function upd(){
    btn.forEach((b,i)=>b.classList.toggle("on",NAMES[i]===cur));
    const [m,s]=moments(cur),N=xs.length;
    let sm=0,ss=0;xs.forEach(x=>{sm+=x;ss+=x*x;});const mu=N?sm/N:0,sd=N>1?Math.sqrt(Math.max(0,ss/N-mu*mu)):0;
    $("smRead").innerHTML='<span class="k">Measurements so far</span>'+N.toLocaleString()+
      '<br><span class="k">Their average · their spread</span>'+(N?mu.toFixed(3)+' L · '+sd.toFixed(3)+' L':'none yet')+
      '<br><span class="k">Predicted from the wave function</span>⟨x⟩ = <span class="o">'+m.toFixed(3)+' L</span> · Δx = <span class="o">'+s.toFixed(3)+' L</span>';
    draw();
  }
  const add=k=>{for(let i=0;i<k;i++)xs.push(sample(cur));upd();};
  $("sm10").onclick=()=>add(10);$("sm100").onclick=()=>add(100);$("sm1000").onclick=()=>add(1000);$("smReset").onclick=()=>{xs=[];upd();};
  redraws.push(draw);upd();
})();

/* ================= 04 plane wave ================= */
(function(){
  const cv=$("pwCv"),g=figureSetup(cv),K=$("pwK");let t=0;
  function draw(){
    const W=cv._w,H=cv._h,k=+K.value,x0=30,x1=W-20,y1=70,y2=170,R=W<480?18:24,n=W<480?13:21;
    clear(g,cv,C("bench"));
    line(g,x0,y1,x1,y1,C("grid"),1);line(g,x0,y2,x1,y2,C("grid"),1);
    const ph=x=>k*2*Math.PI*x-0.8*k*k*t;     /* x from 0 to 1 spans 1 nm; k in turns per nm */
    for(let i=0;i<n;i++){const u=i/(n-1),x=x0+(x1-x0)*u,a=ph(u);
      g.strokeStyle=C("grid");g.lineWidth=0.8;g.beginPath();g.arc(x,y1,R,0,7);g.stroke();
      arrowLine(g,x,y1,x+R*Math.cos(a),y1-R*Math.sin(a),C("phase"),1.8);}
    g.strokeStyle=C("zero");g.lineWidth=2.4;g.beginPath();
    for(let i=0;i<=300;i++){const u=i/300,x=x0+(x1-x0)*u,y=y2-34*Math.cos(ph(u));i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();
    txt(g,"ψ at each place, as an arrow",x0,14,C("phase"),9.5,"left");
    txt(g,"real part",x0,y2-46,C("zero"),9.5,"left");
    txt(g,"|ψ|² = 1 everywhere",x1,14,C("muted"),9.5,"right");
    txt(g,"0",x0,H-10,C("muted"),9);txt(g,"1 nm",x1,H-10,C("muted"),9,"right");
  }
  function upd(){
    const kt=+K.value,k=kt*2*Math.PI,hb=1.0546e-34;
    $("pwKV").innerHTML='<span class="nocap">'+(k).toFixed(2)+' nm<sup>−1</sup></span>';
    $("pwRead").innerHTML=kt===0?'<span class="k"><span class="nocap">k = 0</span></span>no turning, no momentum, λ is infinite':
      '<span class="k">Wavelength <span class="nocap">λ = 2π/|k|</span></span><span class="z">'+(1/Math.abs(kt)).toFixed(3)+' nm</span>'+
      '<br><span class="k">Momentum <span class="nocap">p = ħk</span></span>'+sci(hb*Math.abs(k)*1e9)+' kg·m/s'+
      '<br><span class="k">Direction</span>'+(kt>0?'to the right':'to the left');
    draw();
  }
  K.oninput=upd;redraws.push(draw);upd();
  if(!REDUCED)animWhenVisible(cv,dt=>{t+=dt;draw();});
})();

/* ================= 05 two plane waves ================= */
(function(){
  const cv=$("twCv"),g=figureSetup(cv),K1=$("twK1"),K2=$("twK2"),P=$("twP");
  function draw(){
    const W=cv._w,H=cv._h,k1=+K1.value,k2=+K2.value,ph=+P.value*D2R,x0=30,x1=W-20,rows=[46,126,238];
    clear(g,cv,C("bench"));
    rows.forEach(y=>line(g,x0,y,x1,y,C("grid"),1));
    const X=u=>x0+(x1-x0)*u,L=4;   /* 4 nm across */
    function curve(f,y0,amp,col,w,d){if(d)dash(g,d);g.strokeStyle=col;g.lineWidth=w;g.beginPath();for(let i=0;i<=500;i++){const u=i/500,v=f(u*L);i?g.lineTo(X(u),y0-amp*v):g.moveTo(X(u),y0-amp*v);}g.stroke();dash(g);}
    curve(x=>Math.cos(2*Math.PI*k1*x),rows[0],18,C("zero"),1.6);
    curve(x=>Math.cos(2*Math.PI*k2*x+ph),rows[0],18,C("one"),1.6,[4,3]);
    curve(x=>Math.cos(2*Math.PI*k1*x)+Math.cos(2*Math.PI*k2*x+ph),rows[1],14,C("ink-2"),1.8);
    g.beginPath();g.moveTo(X(0),rows[2]);
    for(let i=0;i<=500;i++){const u=i/500,x=u*L,d=2+2*Math.cos(2*Math.PI*(k1-k2)*x-ph);g.lineTo(X(u),rows[2]-12*d);}
    g.lineTo(X(1),rows[2]);g.closePath();g.fillStyle=hex(C("phase"),0.28);g.fill();
    txt(g,"real parts of ψ₁ and ψ₂",x0,12,C("muted"),9,"left");
    txt(g,"real part of the sum",x0,rows[1]-34,C("muted"),9,"left");
    txt(g,"density |ψ₁ + ψ₂|²",x0,rows[2]-56,C("phase"),9,"left");
    txt(g,"0",x0,H-8,C("muted"),9);txt(g,"4 nm",x1,H-8,C("muted"),9,"right");
  }
  function upd(){
    const k1=+K1.value*2*Math.PI,k2=+K2.value*2*Math.PI,dk=Math.abs(k1-k2);
    $("twK1V").innerHTML='<span class="nocap">'+k1.toFixed(1)+' nm<sup>−1</sup></span>';$("twK2V").innerHTML='<span class="nocap">'+k2.toFixed(1)+' nm<sup>−1</sup></span>';$("twPV").textContent=P.value+"°";
    $("twRead").innerHTML='<span class="k">Difference <span class="nocap">|k₁ − k₂|</span></span>'+dk.toFixed(2)+' nm<sup>−1</sup>'+
      '<br><span class="k">Stripe spacing <span class="nocap">2π/|k₁ − k₂|</span></span><span class="p">'+(dk<1e-9?'none, the density is flat':(2*Math.PI/dk).toFixed(2)+' nm')+'</span>';
    draw();
  }
  K1.oninput=upd;K2.oninput=upd;P.oninput=upd;redraws.push(draw);upd();
})();

/* ================= check-ups ================= */
const near=(v,x,tol)=>Math.abs(v-x)<=tol;
quizEngine([
  {id:"q1",sec:"8.1",type:"mc",q:"What does |ψ(x)|² tell you at a point x?",
   opts:[["The probability that the particle is exactly at x","On a line that probability is zero. |ψ|² must be multiplied by a length dx to give a probability."],
         ["The probability per unit length of finding the particle near x",null],
         ["How much of the particle's mass is at x","The particle is never split up. It is always detected whole, at one place."],
         ["It is always 1 where the particle can be","Only the total area under |ψ|² is 1. The value at a point can be bigger or smaller than 1."]],
   ans:1,
   sol:"|ψ(x)|² is a probability density. The probability of finding the particle between x and x + dx is |ψ(x)|² dx."},
  {id:"q2",sec:"8.2",type:"num",unit:"1/√nm",q:"A particle is equally likely anywhere between x = 0 and x = 2 nm, so ψ = A there and 0 elsewhere. What is A, in units of 1/√nm?",
   ok:v=>near(v,0.707,0.005),
   hint:v=>near(v,0.5,0.005)?"0.5 is A². The question asks for A itself.":near(v,2,0.01)||near(v,1.414,0.01)?"Normalization needs A² × 2 nm = 1.":"Use ∫ A² dx = A² × (2 nm) = 1.",
   sol:"A² × 2 nm = 1, so A² = 0.5 per nm and A = 1/√2 = 0.707 per √nm."},
  {id:"q3",sec:"8.2",type:"num",unit:"%",q:"For ψ = A e^(−|x|/a) from Example 8.3, what is the probability, in percent, of finding the electron within a/2 of the point?",
   ok:v=>near(v,63.2,0.6),near:v=>near(v,0.632,0.006),nearMsg:"That is the right value as a fraction. As a percentage it is 63.2%.",
   hint:v=>near(v,86.5,0.6)?"86.5% is the probability within a. Here the limit is a/2.":near(v,39.3,0.6)?"You may have dropped the factor 2 in the exponent. |ψ|² = A² e^(−2|x|/a).":"Follow Example 8.3 with the upper limit a/2 instead of a. The result is 1 − e^(−1).",
   sol:"P = 2A² ∫₀^(a/2) e^(−2x/a) dx = 2(1/a)(a/2)(1 − e^(−1)) = 1 − e^(−1) = 0.632, so 63.2%."},
  {id:"q4",sec:"8.3",type:"num",unit:"",q:"A particle on 0 < x < 1 has density |ψ|² = 2x. What is its average position ⟨x⟩?",
   ok:v=>near(v,0.667,0.005),
   hint:v=>near(v,0.5,0.005)?"0.5 is the middle, but the density is larger on the right, so the average sits further right.":near(v,1,0.01)?"You integrated 2x itself. ⟨x⟩ = ∫ x · 2x dx.":"Compute ∫₀¹ x · 2x dx.",
   sol:"⟨x⟩ = ∫₀¹ 2x² dx = 2/3 ≈ 0.667. The density is normalized, since ∫₀¹ 2x dx = 1."},
  {id:"q5",sec:"8.3",type:"mc",q:"For the two-bump wave function, ⟨x⟩ = L/2 falls in the gap where |ψ|² is almost zero. What does this mean?",
   opts:[["The particle is most often found at L/2","The density at L/2 is almost zero, so it is rarely found there."],
         ["⟨x⟩ is the average of many measurements, and no single measurement need be near it",null],
         ["The calculation must be wrong","It is right. The two bumps are symmetric about L/2, so their average is L/2."],
         ["The particle moves back and forth through L/2","Nothing here says how the particle moves. ⟨x⟩ is only an average over many measurements."]],
   ans:1,
   sol:"Half the measurements land near L/4 and half near 3L/4. Their average is L/2, a place where almost none of them land. An expectation value is an average, not a likely value."},
  {id:"q6",sec:"8.4",type:"num",unit:"nm<sup>−1</sup>",q:"An electron has a de Broglie wavelength of 0.50 nm. What is its wave number k, in nm<sup>−1</sup>?",
   ok:v=>near(v,12.57,0.07),
   hint:v=>near(v,2,0.01)?"1/λ = 2 counts turns per nm. k counts radians, so multiply by 2π.":"Use k = 2π/λ.",
   sol:"k = 2π/0.50 nm = 12.6 nm<sup>−1</sup>."},
  {id:"q7",sec:"8.4",type:"mc",q:"A particle has the wave function ψ = A e^(ikx) over a long region. Where is it most likely to be found?",
   opts:[["At the crests of the wave","The real part has crests, but the density |ψ|² = A² has none."],
         ["Equally likely anywhere in the region",null],
         ["Near x = 0","Nothing singles out x = 0. The density is the same everywhere."],
         ["It moves, so it cannot be found","It can be found. Each measurement gives one place, equally likely anywhere."]],
   ans:1,
   sol:"|A e^(ikx)|² = A², the same at every x. A plane wave has a definite momentum ħk and no preferred position. That trade-off is the subject of chapter 9."},
  {id:"q8",sec:"8.5",type:"num",unit:"nm",q:"Two plane waves with k₁ = 10 nm<sup>−1</sup> and k₂ = 12 nm<sup>−1</sup> are added. How far apart are the bright stripes of the density, in nm?",
   ok:v=>near(v,3.14,0.03),
   hint:v=>near(v,0.5,0.01)?"That is 1/|k₁ − k₂|. Multiply by 2π.":near(v,0.57,0.02)||near(v,0.29,0.02)?"Use the difference of the wave numbers, not their sum.":"Use period = 2π/|k₁ − k₂|.",
   sol:"|k₁ − k₂| = 2 nm<sup>−1</sup>, so the period is 2π/2 = 3.14 nm."},
  {id:"q9",sec:"8.5",type:"mc",q:"You change only the relative phase between the two plane waves. What happens to the stripes in the density?",
   opts:[["They slide sideways, keeping the same spacing",null],
         ["They get closer together","The spacing is 2π/|k₁ − k₂|, which does not involve the phase."],
         ["They disappear","They disappear only when k₁ = k₂."],
         ["Nothing at all","The phase appears in cos((k₁ − k₂)x − φ), so it shifts where the bright stripes are."]],
   ans:0,
   sol:"|ψ|² = 2 + 2 cos((k₁ − k₂)x − φ). Changing φ shifts the whole cosine sideways. The spacing depends only on k₁ − k₂."},
  {id:"q10",sec:"8.6",type:"mc",q:"A detector finds an electron near x₀. A moment later you measure its position again. What do you expect?",
   opts:[["A fresh random position drawn from the original |ψ|²","The first measurement changed ψ. The original density no longer applies."],
         ["A position near x₀",null],
         ["Exactly the average ⟨x⟩ of the original ψ","The original ψ is gone after the first measurement."],
         ["Nothing, since the electron was used up","Detecting position does not destroy the electron here. It changes its wave function."]],
   ans:1,
   sol:"After the first measurement, ψ collapsed to a narrow peak around x₀. A second measurement right away finds the electron near x₀ again. Over time the peak spreads out."},
  {id:"q11",sec:"8.6",type:"mc",q:"Which statement about the wave function is right?",
   opts:[["ψ is a cloud of electron material spread through space","An electron is always detected whole, at one place, never as a fraction of a cloud."],
         ["ψ only expresses our ignorance of where the particle already is","Then the amplitudes could not interfere. The stripes of section 8.5 show that they do."],
         ["ψ is an amplitude at each place, whose squared magnitude gives the probability of finding the particle there",null],
         ["ψ is the path the particle follows","ψ gives no path, only amplitudes for finding the particle at each place."]],
   ans:2,
   sol:"ψ(x) is an amplitude. Amplitudes from different places or paths combine and can interfere. Squaring the total gives the probability density of where the particle will be detected."}
],"qf2-quiz-v1");

tocBuild();
})();
