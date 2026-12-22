(function(){
"use strict";
const {quizEngine,tocBuild,C,redraws,hex,clear,line,dash,REDUCED}=QC;
const $=id=>document.getElementById(id);
const K0=5.12317;          /* κ in nm⁻¹ for an electron 1 eV below the top, √(2 m_e · 1 eV)/ħ */
const HC_EVCM=1.239842e-4; /* hc in eV·cm */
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
function plotCurve(g,f,x0,x1,X,Y,n){g.beginPath();for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;i?g.lineTo(X(x),Y(f(x))):g.moveTo(X(x),Y(f(x)));}}
const fmt=v=>{if(v>=0.01)return v.toPrecision(2);const e=Math.floor(Math.log10(v)),m=v/Math.pow(10,e);return m.toFixed(1)+" × 10<sup>−"+(-e)+"</sup>";};
const SUP={"0":"⁰","2":"²","4":"⁴","6":"⁶","8":"⁸"};

/* ---- a rectangular barrier from x = 0 to a, wave coming in from the left with amplitude 1 ----
   inside, ψ = C e^(−κx) + D e^(κx); anchored on the right as e^(ik(x − a)) and then divided by A */
function barrier(k,kap,a){
  const cr=0.5,ci=-0.5*k/kap,dr=0.5,di=0.5*k/kap,eP=Math.exp(kap*a),eM=Math.exp(-kap*a);
  const p0r=cr*eP+dr*eM,p0i=ci*eP+di*eM;
  const d0r=kap*(-cr*eP+dr*eM),d0i=kap*(-ci*eP+di*eM);
  /* d0/(ik) = −i d0/k */
  const qr=d0i/k,qi=-d0r/k;
  const Ar=(p0r+qr)/2,Ai=(p0i+qi)/2,Br=(p0r-qr)/2,Bi=(p0i-qi)/2,A2=Ar*Ar+Ai*Ai;
  const div=(xr,xi)=>[(xr*Ar+xi*Ai)/A2,(xi*Ar-xr*Ai)/A2];
  const [rr,ri]=div(Br,Bi);
  function psi(x){
    if(x<0){const c=Math.cos(k*x),s=Math.sin(k*x);return [c+rr*c+ri*s, s-rr*s+ri*c];}
    if(x>a){const c=Math.cos(k*(x-a)),s=Math.sin(k*(x-a));return div(c,s);}
    const u=x-a,em=Math.exp(-kap*u),ep=Math.exp(kap*u);return div(cr*em+dr*ep,ci*em+di*ep);
  }
  return {psi,T:1/A2};
}

/* ================= hero: a wave meeting a barrier ================= */
(function(){
  const cv=$("heroTun"),g=figureSetup(cv);let t=0;
  const k=2*Math.PI/0.9,kap=2.4,a=0.5,B=barrier(k,kap,a),x0=-1.6,x1=2.1;
  function draw(){
    const W=cv._w,H=cv._h,X=x=>12+(W-24)*(x-x0)/(x1-x0),yc=H/2+10,A=H*0.2;
    clear(g,cv,null);
    g.fillStyle=hex(C("one"),0.16);g.fillRect(X(0),40,X(a)-X(0),H-90);
    line(g,X(0)-2,yc,X(a)+2,yc,C("rule-strong"),1);
    line(g,12,yc,W-12,yc,C("grid"),1);
    const c=Math.cos(t),s=Math.sin(t);
    dash(g,[3,4]);g.strokeStyle=C("faint");g.lineWidth=1.2;
    plotCurve(g,x=>{const p=B.psi(x);return Math.hypot(p[0],p[1]);},x0,x1,X,v=>yc-A*v,300);g.stroke();dash(g);
    g.strokeStyle=C("zero");g.lineWidth=2.4;
    plotCurve(g,x=>{const p=B.psi(x);return p[0]*c+p[1]*s;},x0,x1,X,v=>yc-A*v,400);g.stroke();
    txt(g,"barrier",X(a/2),30,C("one"),9.5,"center","middle",600);
    txt(g,"in",X(-1.2),H-26,C("muted"),9.5);txt(g,"out",X(1.6),H-26,C("muted"),9.5);
  }
  draw();redraws.push(draw);
  if(!REDUCED)animWhenVisible(cv,dt=>{t+=dt*3;draw();});
})();

/* ================= 01 finite well, 1 nm wide ================= */
(function(){
  const cv=$("fwCv"),g=figureSetup(cv),V=$("fwV"),L=1.0;
  function levels(V0){
    const z0=L/2*K0*Math.sqrt(V0),out=[];
    for(let j=0;j<40;j++){
      const lo=j*Math.PI/2;if(lo>=z0)break;
      const hi=Math.min((j+1)*Math.PI/2-1e-9,z0);
      const f=j%2===0?z=>z*Math.tan(z)-Math.sqrt(Math.max(0,z0*z0-z*z)):z=>-z/Math.tan(z)-Math.sqrt(Math.max(0,z0*z0-z*z));
      let a=lo+1e-9,b=hi;for(let i=0;i<80;i++){const m=(a+b)/2;if(f(m)>0)b=m;else a=m;}
      const z=(a+b)/2,kk=2*z/L,E=Math.pow(kk/K0,2);out.push({E,k:kk,kap:K0*Math.sqrt(Math.max(V0-E,1e-9)),odd:j%2===1});
    }
    return out;
  }
  function wf(s,x){ /* x measured from the center of the well, in nm */
    const h=L/2,ax=Math.abs(x);
    if(ax<=h)return s.odd?Math.sin(s.k*x):Math.cos(s.k*x);
    const edge=s.odd?Math.sin(s.k*h)*Math.sign(x):Math.cos(s.k*h);
    return edge*Math.exp(-s.kap*(ax-h));
  }
  function draw(){
    const W=cv._w,H=cv._h,V0=+V.value,lv=levels(V0),xl=-1.4,xr=1.4;
    const X=x=>30+(W-60)*(x-xl)/(xr-xl),Emax=V0*1.15,Y=E=>H-24-(H-50)*E/Emax;
    clear(g,cv,C("bench"));
    g.fillStyle=hex(C("ink-2"),0.08);g.fillRect(X(xl),Y(V0),X(-L/2)-X(xl),Y(0)-Y(V0));g.fillRect(X(L/2),Y(V0),X(xr)-X(L/2),Y(0)-Y(V0));
    g.strokeStyle=C("ink-2");g.lineWidth=2;g.beginPath();g.moveTo(X(xl),Y(V0));g.lineTo(X(-L/2),Y(V0));g.lineTo(X(-L/2),Y(0));g.lineTo(X(L/2),Y(0));g.lineTo(X(L/2),Y(V0));g.lineTo(X(xr),Y(V0));g.stroke();
    const amp=Math.min(26,(Y(0)-Y(V0))/(2.4*Math.max(1,lv.length)));
    const cols=[C("zero"),C("one"),C("phase")];
    lv.forEach((s,i)=>{
      const y=Y(s.E);dash(g,[3,4]);line(g,X(xl),y,X(xr),y,C("rule-strong"),1);dash(g);
      let m=0;for(let j=0;j<=200;j++)m=Math.max(m,Math.abs(wf(s,xl+(xr-xl)*j/200)));
      g.strokeStyle=cols[i%3];g.lineWidth=2.2;plotCurve(g,x=>wf(s,x)/m,xl,xr,X,v=>y-amp*v,300);g.stroke();
      const lab=s.E.toFixed(2)+" eV";labelFont(g,9,600);const tw=g.measureText(lab).width;
      g.fillStyle=C("bench");g.fillRect(X(xr)-tw-6,y-17,tw+6,14);txt(g,lab,X(xr)-2,y-10,cols[i%3],9,"right","middle",600);
    });
    txt(g,"V₀ = "+V0.toFixed(2)+" eV",X(xl)+4,Y(V0)-12,C("ink-2"),9.5,"left");
    txt(g,"well, 1 nm",X(0),H-10,C("muted"),9);
  }
  function upd(){
    const V0=+V.value,lv=levels(V0),g0=lv[0];
    $("fwVV").innerHTML='<span class="nocap">'+V0.toFixed(2)+' eV</span>';
    $("fwRead").innerHTML='<span class="k">Bound states</span>'+lv.length+
      '<br><span class="k">Ground state energy</span><span class="z">'+g0.E.toFixed(3)+' eV</span> (infinite walls 0.376 eV)'+
      '<br><span class="k">Penetration depth <span class="nocap">1/κ</span>, ground state</span>'+(1/g0.kap).toFixed(3)+' nm';
    draw();
  }
  V.oninput=upd;redraws.push(draw);upd();
})();

/* ================= 02 tunneling through a 3 eV barrier ================= */
(function(){
  const cv=$("tbCv"),g=figureSetup(cv),Aw=$("tbA"),Ee=$("tbE"),V0=3;let logS=false;
  function draw(){
    const W=cv._w,H=cv._h,a=+Aw.value,E=+Ee.value,k=K0*Math.sqrt(E),kap=K0*Math.sqrt(V0-E),B=barrier(k,kap,a);
    const xl=-1.5,xr=3.0,X=x=>30+(W-50)*(x-xl)/(xr-xl),yb=H-26,yt=18;
    const Y=logS?(v=>{const l=Math.log10(Math.max(v,1e-10));return yb-(yb-yt)*(l+8)/9;}):(v=>yb-(yb-yt)*v/4.2);
    clear(g,cv,C("bench"));
    g.fillStyle=hex(C("one"),0.16);g.fillRect(X(0),yt-6,X(a)-X(0),yb-yt+6);
    line(g,X(xl),yb,X(xr),yb,C("rule-strong"),1);
    if(logS){[0,-2,-4,-6,-8].forEach(l=>{const y=yb-(yb-yt)*(l+8)/9;dash(g,[2,4]);line(g,X(xl),y,X(xr),y,C("grid"),1);dash(g);txt(g,l===0?"1":"10⁻"+SUP[String(-l)],X(xl)-2,y,C("faint"),8,"right");});}
    else{[1,2,3,4].forEach(v=>{const y=Y(v);dash(g,[2,4]);line(g,X(xl),y,X(xr),y,C("grid"),1);dash(g);txt(g,String(v),X(xl)-4,y,C("faint"),8,"right");});}
    const dens=x=>{const p=B.psi(x);return p[0]*p[0]+p[1]*p[1];};
    g.strokeStyle=C("zero");g.lineWidth=2.4;plotCurve(g,dens,xl,xr,X,Y,500);g.stroke();
    txt(g,"|ψ|²"+(logS?", log scale":""),X(xl)+6,yt+4,C("muted"),9,"left");
    txt(g,"barrier",X(0)+5,yb+12,C("one"),9,"left","middle",600);
    txt(g,"0",X(0),yb+12,C("muted"),8.5,"right");
  }
  function upd(){
    const a=+Aw.value,E=+Ee.value,kap=K0*Math.sqrt(V0-E),B=barrier(K0*Math.sqrt(E),kap,a),est=Math.exp(-2*kap*a);
    $("tbAV").innerHTML='<span class="nocap">'+a.toFixed(2)+' nm</span>';
    $("tbEV").innerHTML='<span class="nocap">'+E.toFixed(2)+' eV</span>';
    $("tbRead").innerHTML='<span class="k"><span class="nocap">κ</span> inside</span>'+kap.toFixed(2)+' nm<sup>−1</sup>, 2κa = '+(2*kap*a).toFixed(2)+
      '<br><span class="k">Transmission T, full calculation</span><span class="p">'+fmt(B.T)+'</span>'+
      '<br><span class="k">Estimate <span class="nocap">e<sup>−2κa</sup></span></span>'+fmt(est);
    draw();
  }
  $("tbLog").onclick=function(){logS=!logS;this.classList.toggle("on",logS);draw();};
  Aw.oninput=upd;Ee.oninput=upd;redraws.push(draw);upd();
})();

/* ================= 03 STM scan ================= */
(function(){
  const cv=$("stCv"),g=figureSetup(cv),D=$("stD"),Wf=$("stW"),P=0.3,H0=0.03;let xt=0,dir=1;
  const half=()=>cv._w<480?0.75:1.35;                         /* a phone shows fewer atoms, at the same size */
  const kapOf=()=>K0*Math.sqrt(+Wf.value);
  const bump=x=>H0*Math.pow(Math.cos(Math.PI*x/P),2);          /* surface height in nm, highest over each atom */
  const cur=x=>Math.exp(-2*kapOf()*(+D.value+H0-bump(x)-0.5));  /* current compared with a 0.5 nm gap over an atom */
  function draw(){
    const W=cv._w,H=cv._h,x1=half(),x0=-x1,X=x=>20+(W-40)*(x-x0)/(x1-x0),ya=150,r=W<480?20:24,yt=222,yb=H-12;
    clear(g,cv,C("bench"));
    for(let n=-5;n<=5;n++){const x=n*P;if(x<x0-0.2||x>x1+0.2)continue;
      g.fillStyle=hex(C("zero"),0.22);g.beginPath();g.arc(X(x),ya,r,0,7);g.fill();g.strokeStyle=C("zero");g.lineWidth=1.2;g.stroke();}
    const apex=ya-r-(+D.value)*100;
    g.fillStyle=C("ink-2");g.beginPath();g.moveTo(X(xt)-30,0);g.lineTo(X(xt)+30,0);g.lineTo(X(xt)+3,apex-4);g.lineTo(X(xt)-3,apex-4);g.closePath();g.fill();
    g.beginPath();g.arc(X(xt),apex-4,4,0,7);g.fill();
    dash(g,[2,3]);line(g,X(xt),apex,X(xt),ya-r-H0*100*(bump(xt)/H0),C("one"),1.4);dash(g);
    txt(g,"tip",X(xt)+38,14,C("ink-2"),9,"left");
    line(g,X(x0),yb,X(x1),yb,C("rule-strong"),1);
    const Y=v=>yb-(yb-yt)*Math.min(v,1.15)/1.15;
    dash(g,[2,4]);line(g,X(x0),Y(1),X(x1),Y(1),C("grid"),1);dash(g);
    txt(g,"current",X(x0)+2,yt-8,C("muted"),9,"left");txt(g,"1 = over an atom at 0.5 nm",X(x1),yt-8,C("faint"),8.5,"right");
    g.strokeStyle=hex(C("phase"),0.35);g.lineWidth=1.4;plotCurve(g,cur,x0,x1,X,Y,400);g.stroke();
    const xs=dir>0?x0:xt,xe=dir>0?xt:x1;
    g.strokeStyle=C("phase");g.lineWidth=2.4;plotCurve(g,cur,xs,xe,X,Y,200);g.stroke();
    g.fillStyle=C("phase");g.beginPath();g.arc(X(xt),Y(cur(xt)),4,0,7);g.fill();
  }
  function upd(){
    const d=+D.value,kap=kapOf();
    $("stDV").innerHTML='<span class="nocap">'+d.toFixed(2)+' nm</span>';
    $("stWV").innerHTML='<span class="nocap">'+(+Wf.value).toFixed(1)+' eV</span>';
    $("stRead").innerHTML='<span class="k">Decay constant <span class="nocap">κ</span></span>'+kap.toFixed(1)+' nm<sup>−1</sup>'+
      '<br><span class="k">Factor per extra 0.1 nm of gap</span><span class="p">'+Math.exp(-0.2*kap).toFixed(3)+'</span>'+
      '<br><span class="k">Current over an atom, compared with 0.5 nm</span>'+fmt(Math.exp(-2*kap*(d-0.5)));
    draw();
  }
  D.oninput=upd;Wf.oninput=upd;redraws.push(draw);upd();
  animWhenVisible(cv,dt=>{if(REDUCED)return;xt+=dir*dt*0.35;const e=half()-0.05;if(xt>e){xt=e;dir=-1;}if(xt<-e){xt=-e;dir=1;}draw();});
})();

/* ================= 04 harmonic oscillator ================= */
(function(){
  const cv=$("hoCv"),g=figureSetup(cv);let n=0;const NMAX=5;
  function psi(m,u){ /* normalized oscillator functions in units of b */
    let p0=Math.pow(Math.PI,-0.25)*Math.exp(-u*u/2);if(m===0)return p0;
    let p1=Math.SQRT2*u*p0;for(let j=1;j<m;j++){const p2=Math.sqrt(2/(j+1))*u*p1-Math.sqrt(j/(j+1))*p0;p0=p1;p1=p2;}return p1;
  }
  const outside=[];
  for(let m=0;m<=NMAX;m++){const ut=Math.sqrt(2*m+1);let s=0;const N=4000,du=(8-ut)/N;for(let i=0;i<N;i++){const u=ut+(i+0.5)*du;s+=psi(m,u)*psi(m,u)*du;}outside.push(2*s);}
  for(let m=0;m<=NMAX;m++){const b=document.createElement("button");b.className="btn gate";b.textContent="n = "+m;b.onclick=()=>{n=m;upd();};$("hoN").appendChild(b);}
  function draw(){
    const W=cv._w,H=cv._h,u0=-5.6,u1=5.6,X=u=>30+(W-60)*(u-u0)/(u1-u0),Emax=6.4,Y=E=>H-20-(H-34)*E/Emax;
    clear(g,cv,C("bench"));
    const ut=Math.sqrt(2*n+1),yE=Y(n+0.5);
    g.fillStyle=hex(C("one"),0.10);g.fillRect(X(u0),14,X(-ut)-X(u0),H-34);g.fillRect(X(ut),14,X(u1)-X(ut),H-34);
    g.strokeStyle=C("ink-2");g.lineWidth=2;plotCurve(g,u=>u*u/2,-Math.sqrt(2*Emax),Math.sqrt(2*Emax),X,Y,200);g.stroke();
    for(let m=0;m<=NMAX;m++){const t=Math.sqrt(2*m+1),y=Y(m+0.5);dash(g,[3,4]);line(g,X(-t),y,X(t),y,m===n?C("one"):C("rule-strong"),m===n?1.4:1);dash(g);}
    let mx=0;for(let i=0;i<=200;i++)mx=Math.max(mx,Math.abs(psi(n,u0+(u1-u0)*i/200)));
    g.strokeStyle=C("zero");g.lineWidth=2.6;plotCurve(g,u=>psi(n,u)/mx,u0,u1,X,v=>yE-30*v,400);g.stroke();
    for(let m=0;m<=NMAX;m++){const y=Y(m+0.5),lab=(m+0.5)+" hf";labelFont(g,9,m===n?600:400);const tw=g.measureText(lab).width;
      g.fillStyle=C("bench");g.fillRect(X(u1)-tw-6,y+3,tw+6,14);txt(g,lab,X(u1)-2,y+10,m===n?C("one"):C("muted"),9,"right","middle",m===n?600:400);}
    if(W<480)txt(g,"forbidden",X(u0),Y(4),C("one"),9,"left");
    else{txt(g,"forbidden",X(u0)+6,24,C("one"),9,"left");txt(g,"forbidden",X(u1)-6,24,C("one"),9,"right");}
    txt(g,"0",X(0),H-8,C("muted"),9);
  }
  function upd(){
    [...$("hoN").children].forEach((b,i)=>b.classList.toggle("on",i===n));
    $("hoRead").innerHTML='<span class="k">Energy</span><span class="z">E<sub>'+n+'</sub> = ('+n+' + ½)hf = '+(n+0.5)+' hf</span>'+
      '<br><span class="k">Nodes</span>'+n+
      '<br><span class="k">Found beyond the turning points</span><span class="o">'+(100*outside[n]).toFixed(1)+'%</span>';
    draw();
  }
  redraws.push(draw);upd();
})();

/* ================= 05 isotopes on the HCl spring ================= */
(function(){
  const cv=$("isCv"),g=figureSetup(cv);let t=0;
  const AT={H:1.007825,D:2.014102,T:3.016049},BT={"³⁵Cl":34.968853,"³⁷Cl":36.965903};
  const MEAS={"H³⁵Cl":2886,"D³⁵Cl":2091};
  const mu=(a,b)=>a*b/(a+b),MU0=mu(AT.H,BT["³⁵Cl"]),NU0=2886;
  let A="H",B="³⁵Cl";
  function mk(box,list,get,set){Object.keys(list).forEach(k=>{const b=document.createElement("button");b.className="btn gate";b.dataset.k=k;b.innerHTML=k.replace(/³⁵/,"<sup>35</sup>").replace(/³⁷/,"<sup>37</sup>");b.onclick=()=>{set(k);upd();};$(box).appendChild(b);});}
  mk("isA",AT,()=>A,k=>{A=k;});mk("isB",BT,()=>B,k=>{B=k;});
  const nu=()=>NU0*Math.sqrt(MU0/mu(AT[A],BT[B]));
  function spring(x0,x1,y,col){const n=14,amp=8;g.strokeStyle=col;g.lineWidth=1.8;g.beginPath();g.moveTo(x0,y);for(let i=1;i<n;i++){g.lineTo(x0+(x1-x0)*i/n,y+(i%2?-amp:amp));}g.lineTo(x1,y);g.stroke();}
  function draw(){
    const W=cv._w,H=cv._h,m1=AT[A],m2=BT[B],nar=W<480,s=(nar?30:40)*Math.sin(t),cx=nar?W*0.68:W/2,y=H/2,L0=nar?Math.min(180,cx-57):180;
    const x1=cx-L0*m2/(m1+m2)-s*m2/(m1+m2),x2=cx+L0*m1/(m1+m2)+s*m1/(m1+m2);
    clear(g,cv,C("bench"));
    const r1=12+5*Math.cbrt(m1),r2=9+3.4*Math.cbrt(m2);
    spring(x1+r1,x2-r2,y,C("ink-2"));
    g.fillStyle=C("zero");g.beginPath();g.arc(x1,y,r1,0,7);g.fill();
    g.fillStyle=C("one");g.beginPath();g.arc(x2,y,r2,0,7);g.fill();
    dash(g,[2,4]);line(g,cx,y-56,cx,y+56,C("rule-strong"),1);dash(g);
    txt(g,A,x1,y,"#fff",11,"center","middle",600);txt(g,"Cl",x2,y,"#fff",11,"center","middle",600);
    txt(g,"center of mass stays put",cx,H-12,C("faint"),8.5);
  }
  function upd(){
    [...$("isA").children].forEach(b=>b.classList.toggle("on",b.dataset.k===A));
    [...$("isB").children].forEach(b=>b.classList.toggle("on",b.dataset.k===B));
    const m=mu(AT[A],BT[B]),v=nu(),name=A+B,ms=MEAS[name];
    $("isRead").innerHTML='<span class="k">Reduced mass <span class="nocap">μ</span></span>'+m.toFixed(3)+' u'+
      '<br><span class="k">Spring model, line at</span><span class="p">'+Math.round(v)+' cm<sup>−1</sup></span>, λ = '+(1e4/v).toFixed(2)+' μm'+
      '<br><span class="k">Zero-point energy <span class="nocap">½hf</span></span>'+(HC_EVCM*v/2).toFixed(3)+' eV'+
      '<br><span class="k">Measured</span>'+(ms?ms+' cm<sup>−1</sup>':'not listed here');
    draw();
  }
  redraws.push(draw);upd();
  animWhenVisible(cv,dt=>{if(REDUCED)return;t+=dt*2*Math.PI*nu()*2.99792458e10/1e14;draw();});
})();

/* ================= check-ups ================= */
const near=(v,x,tol)=>Math.abs(v-x)<=tol;
quizEngine([
  {id:"q1",sec:"11.1",type:"num",unit:"nm",q:"An electron in a well has an energy 4.0 eV below the top of the walls. What is its penetration depth 1/κ, in nm?",
   ok:v=>v>=0.094&&v<=0.101,
   hint:v=>near(v,0.049,0.003)?"κ grows as √(V₀ − E), not as V₀ − E. Four times the energy gap gives twice κ.":near(v,0.39,0.01)?"A larger energy gap gives a larger κ and so a shorter depth, not a longer one.":near(v,0.195,0.005)?"0.195 nm is for an electron 1 eV below the top.":"κ = 5.12 nm<sup>−1</sup> × √4.0 = 10.2 nm<sup>−1</sup>. Then take 1/κ.",
   sol:"κ = 5.12 nm<sup>−1</sup> × √4.0 = 10.2 nm<sup>−1</sup>, so 1/κ = 0.098 nm, half the depth for a 1 eV gap."},
  {id:"q2",sec:"11.1",type:"mc",q:"A finite well and a box with infinite walls have the same width. How does the ground state energy of the finite well compare?",
   opts:[["It is higher, since the walls push harder","A lower wall pushes less, not more."],
         ["It is lower, since ψ leaks into the walls and bends less",null],
         ["It is the same, since the width is the same","The leak gives ψ more room than the width alone."],
         ["It is zero","A trapped particle always has some kinetic energy, as in chapter 10."]],
   ans:1,
   sol:"The wave function spreads into the walls, so it has more room and bends less. Less curvature means less kinetic energy, so every level of the finite well sits below the matching level of the box."},
  {id:"q3",sec:"11.2",type:"mc",q:"Inside a barrier of finite width, with E below V₀, which form does the wave function have?",
   opts:[["A sine wave, like inside a box","A sine needs E > V. Inside the barrier E < V."],
         ["Only the decaying exponential e^(−κx)","That holds only when the forbidden region goes on forever. This barrier ends."],
         ["A combination C e^(−κx) + D e^(κx) of a decaying and a growing exponential",null],
         ["Exactly zero","ψ is zero only inside a wall of infinite height."]],
   ans:2,
   sol:"Where E < V, ψ″ = κ²ψ, whose solutions are e^(−κx) and e^(κx). A finite barrier has a far side, so the growing part is allowed and is needed to match the wave that leaves."},
  {id:"q4",sec:"11.2",type:"num",unit:"",q:"A barrier lets through T = 0.01 of the particles, and T ≈ e^(−2κa) holds. Estimate T for a barrier of the same height but twice as wide. Give a decimal.",
   ok:v=>v>=0.00009&&v<=0.00011,
   hint:v=>near(v,0.005,0.0005)?"T is not proportional to 1/a. The exponent doubles, so T is squared.":near(v,0.1,0.01)?"A wider barrier lets fewer particles through, not more.":"Doubling a doubles the exponent, and e^(−2x) = (e^(−x))².",
   sol:"e^(−2κ · 2a) = (e^(−2κa))² = 0.01² = 0.0001."},
  {id:"q5",sec:"11.2",type:"mc",q:"An electron and a proton have the same energy and meet the same barrier. Why does the proton almost never tunnel?",
   opts:[["The proton has a positive charge","Charge does not appear in κ for a given barrier."],
         ["κ grows as √m, and the proton is 1836 times heavier, so its exponent is 43 times larger",null],
         ["The proton is too big to fit through","The barrier is a region of high energy, not a hole of some size."],
         ["Only electrons are described by wave functions","Protons, atoms and molecules all have wave functions."]],
   ans:1,
   sol:"κ = √(2m(V₀ − E))/ħ, so κ is √1836 ≈ 43 times larger for the proton. The exponent 2κa is 43 times larger, and e^(−2κa) is fantastically smaller."},
  {id:"q6",sec:"11.3",type:"num",unit:"",q:"An STM tip with W = 4.5 eV is pulled back by 0.20 nm. What fraction of the current is left? Give a decimal.",
   ok:v=>v>=0.009&&v<=0.015,
   hint:v=>near(v,0.11,0.01)?"That is one step of 0.1 nm. The gap grew by two such steps.":(v>0.15&&v<1)?"The current falls exponentially with the gap, not in proportion to it.":"Each 0.1 nm multiplies the current by about 0.11. Apply that twice.",
   sol:"e^(−2 × 10.9 × 0.20) = e^(−4.3) = 0.013, about 1/77. The rule of thumb, ten times per 0.1 nm, gives 0.01."},
  {id:"q7",sec:"11.4",type:"num",unit:"eV",q:"The levels of an oscillator are 0.36 eV apart. How far above the bottom of the well is its ground state, in eV?",
   ok:v=>v>=0.175&&v<=0.185,
   hint:v=>near(v,0,0.01)?"The ground state is not at the bottom. That is the point of zero-point energy.":near(v,0.36,0.01)?"0.36 eV is the step between levels. The ground state is half a step up.":near(v,0.54,0.01)?"0.54 eV is level n = 1.":"Use E₀ = ½hf with hf = 0.36 eV.",
   sol:"E₀ = ½hf = ½ × 0.36 eV = 0.18 eV, the zero-point energy. This is close to HCl."},
  {id:"q8",sec:"11.4",type:"mc",q:"Why can a particle on a spring not sit perfectly still at the bottom of the well?",
   opts:[["The spring always shakes it","An ideal spring adds no shaking. The reason is the particle's own wave nature."],
         ["Sitting still would need Δx = 0 and Δp = 0 at once, which the uncertainty principle forbids",null],
         ["The bottom is a forbidden region","At the bottom V = 0, below any allowed energy, so it is not forbidden."],
         ["It could, but only at high temperature","Zero-point energy remains even at absolute zero."]],
   ans:1,
   sol:"Δx Δp ≥ ħ/2. Squeezing Δx raises (Δp)²/(2m), and the best balance between kinetic and potential energy is the Gaussian ground state with E₀ = ½hf."},
  {id:"q9",sec:"11.5",type:"num",unit:"",q:"By what factor is the vibrational frequency of DCl smaller than that of HCl? Use μ(HCl) = 0.980 u and μ(DCl) = 1.904 u, and give f(DCl)/f(HCl).",
   ok:v=>v>=0.70&&v<=0.73,
   hint:v=>near(v,0.515,0.02)?"f changes as 1/√μ, not as 1/μ. Take the square root.":near(v,1.39,0.03)?"DCl is heavier, so its frequency is lower. Take the ratio the other way.":"f(DCl)/f(HCl) = √(μ(HCl)/μ(DCl)).",
   sol:"√(0.980/1.904) = 0.717. Using the H and D masses alone gives 1/√2 = 0.707, close since Cl hardly moves."},
  {id:"q10",sec:"11.5",type:"mc",q:"HCl and DCl share the same bond and the same well. Which takes more energy to pull apart from its lowest level?",
   opts:[["HCl, since H is lighter","Lighter means more zero-point energy, so HCl starts higher in the well and needs less."],
         ["DCl, since its smaller zero-point energy leaves it lower in the well",null],
         ["Both the same, since the well is the same","The well is the same, but the levels start at different heights."],
         ["Neither can be pulled apart","Enough energy breaks any bond."]],
   ans:1,
   sol:"½hf is about 0.05 eV smaller for DCl, so it sits lower and needs that much more energy to reach the top of the well. This is the origin of the kinetic isotope effect."}
],"qf5-quiz-v1");

tocBuild();
})();
