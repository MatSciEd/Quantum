(function(){
"use strict";
const {quizEngine,tocBuild,C,redraws,hex,clear,line,dash,REDUCED}=QC;
const $=id=>document.getElementById(id);
const H_EV=4.1357e-15,E1_1NM=0.376;   /* eV·s, and E1 of an electron in a 1 nm box in eV */
function animWhenVisible(el,step){
  let vis=false,raf=0,last=0;
  function loop(t){if(!vis){raf=0;return;}const dt=last?Math.min(0.05,(t-last)/1000):0;last=t;step(dt);raf=requestAnimationFrame(loop);}
  if(!("IntersectionObserver" in window)){vis=true;raf=requestAnimationFrame(loop);return;}
  new IntersectionObserver(es=>es.forEach(e=>{vis=e.isIntersecting;if(vis&&!raf){last=0;raf=requestAnimationFrame(loop);}})).observe(el);
}
function txt(g,s,x,y,col,size,align,base,weight){labelFont(g,size||9.5,weight||400);g.fillStyle=col||C("muted");g.textAlign=align||"center";g.textBaseline=base||"middle";g.fillText(s,x,y);}
function plotCurve(g,f,x0,x1,X,Y,n){g.beginPath();for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;i?g.lineTo(X(x),Y(f(x))):g.moveTo(X(x),Y(f(x)));}}
function walls(g,xl,xr,yt,yb){g.fillStyle=C("ink-2");g.fillRect(xl-8,yt,8,yb-yt+3);g.fillRect(xr,yt,8,yb-yt+3);line(g,xl,yb,xr,yb,C("ink-2"),1.4);}
function lightColor(nm){
  let r=0,g=0,b=0;
  if(nm<380)return "rgb(150,120,200)";
  if(nm<440){r=-(nm-440)/60;b=1;}else if(nm<490){g=(nm-440)/50;b=1;}else if(nm<510){g=1;b=-(nm-510)/20;}
  else if(nm<580){r=(nm-510)/70;g=1;}else if(nm<645){r=1;g=-(nm-645)/65;}else{r=1;}
  const k=nm>700?0.3+0.7*Math.max(0,(780-nm))/80:nm<420?0.3+0.7*(nm-380)/40:1;
  return "rgb("+Math.round(255*Math.pow(r*k,0.8))+","+Math.round(255*Math.pow(g*k,0.8))+","+Math.round(255*Math.pow(b*k,0.8))+")";
}
const colorName=nm=>nm<450?"violet":nm<495?"blue":nm<570?"green":nm<590?"yellow":nm<620?"orange":nm<750?"red":"infrared";

/* ================= hero: three levels ================= */
(function(){
  const cv=$("heroBox"),g=figureSetup(cv);let t=0;
  function draw(){
    const W=cv._w,H=cv._h,xl=60,xr=W-40,yb=H-30,yt=24;
    clear(g,cv,null);walls(g,xl,xr,yt,yb);
    [[1,C("zero")],[2,C("one")],[3,C("phase")]].forEach(([n,col])=>{
      const y=yb-26*n*n-6;dash(g,[3,4]);line(g,xl,y,xr,y,C("rule-strong"),1);dash(g);
      const a=Math.cos(n*n*t);g.strokeStyle=col;g.lineWidth=2.2;plotCurve(g,u=>Math.sin(n*Math.PI*u)*a,0,1,u=>xl+(xr-xl)*u,v=>y-20*v,120);g.stroke();
      txt(g,"n = "+n,xl-14,y,col,9.5,"right","middle",600);
    });
  }
  draw();redraws.push(draw);
  if(!REDUCED)animWhenVisible(cv,dt=>{t+=dt*1.6;draw();});
})();

/* ================= 03 hunting for allowed energies ================= */
(function(){
  const cv=$("shCv"),g=figureSetup(cv),E=$("shE");
  [1,2,3,4].forEach(n=>{const b=document.createElement("button");b.className="btn gate";b.textContent="n = "+n;b.onclick=()=>{E.value=n*n;upd();};$("shJump").appendChild(b);});
  function draw(){
    const W=cv._w,H=cv._h,xl=50,xr=W-50,yc=H/2+6,A=H*0.36,eps=+E.value,k=Math.PI*Math.sqrt(eps);
    clear(g,cv,C("bench"));walls(g,xl,xr,16,H-16);
    line(g,xl,yc,xr,yc,C("grid"),1);
    let m=0;for(let i=0;i<=400;i++)m=Math.max(m,Math.abs(Math.sin(k*i/400)));m=Math.max(m,0.2);
    const end=Math.sin(k)/m,ok=Math.abs(Math.sin(k))<0.03;
    g.strokeStyle=ok?C("zero"):C("phase");g.lineWidth=2.6;plotCurve(g,u=>Math.sin(k*u)/m,0,1,u=>xl+(xr-xl)*u,v=>yc-A*v,400);g.stroke();
    g.fillStyle=ok?C("zero"):C("one");g.beginPath();g.arc(xr,yc-A*end,6,0,7);g.fill();
    if(!ok){dash(g,[3,3]);line(g,xr-14,yc,xr-14,yc-A*end,C("one"),1.4);dash(g);txt(g,"must be 0 at this wall",xr-6,22,C("one"),9.5,"right");}
    else txt(g,"fits: zero at both walls",(xl+xr)/2,22,C("zero"),10,"center","middle",600);
    txt(g,"0",xl,H-6,C("muted"),9);txt(g,"L",xr,H-6,C("muted"),9);
  }
  function upd(){
    const eps=+E.value,v=Math.sin(Math.PI*Math.sqrt(eps)),n=Math.sqrt(eps),ok=Math.abs(v)<0.03;
    $("shEV").innerHTML='<span class="nocap">'+eps.toFixed(2)+' E₁</span>';
    $("shRead").innerHTML='<span class="k">Half-waves that fit</span>√(E/E₁) = '+n.toFixed(3)+
      '<br><span class="k">Value at the right wall</span><span class="'+(ok?'z':'o')+'">'+v.toFixed(3)+'</span>'+(ok?' · allowed, n = '+Math.round(n):' · not allowed')+
      '<br><span class="k">For an electron in a 1 nm box</span>E = '+(eps*E1_1NM).toFixed(3)+' eV';
    draw();
  }
  E.oninput=upd;redraws.push(draw);upd();
})();

/* ================= 04 quantum dot ================= */
(function(){
  const cv=$("qdCv"),g=figureSetup(cv),L=$("qdL"),EG=1.74;
  const conf=Lnm=>{const h=6.62607e-34,me=9.109e-31,e=1.602177e-19;return h*h/(8*Math.pow(Lnm*1e-9,2))*(1/0.13+1/0.45)/me/e;};
  function draw(){
    const W=cv._w,H=cv._h,l=+L.value,E=EG+conf(l),nm=1240/E,col=lightColor(nm),r=l*11;
    clear(g,cv,null);
    const cx=W/2,cy=H/2-6;
    const grd=g.createRadialGradient(cx,cy,r*0.2,cx,cy,r*2.2);grd.addColorStop(0,col);grd.addColorStop(1,"rgba(0,0,0,0)");
    g.globalAlpha=0.55;g.fillStyle=grd;g.beginPath();g.arc(cx,cy,r*2.2,0,7);g.fill();g.globalAlpha=1;
    g.fillStyle=col;g.beginPath();g.arc(cx,cy,r,0,7);g.fill();
    g.fillStyle="rgba(0,0,0,0.18)";const s=6;for(let x=-r;x<=r;x+=s)for(let y=-r;y<=r;y+=s)if(x*x+y*y<(r-2)*(r-2)){g.beginPath();g.arc(cx+x,cy+y,1.2,0,7);g.fill();}
    line(g,cx-r,cy+r+14,cx+r,cy+r+14,C("ink-2"),1.2);txt(g,l.toFixed(1)+" nm",cx,cy+r+26,C("ink-2"),9.5);
    txt(g,"drawn to scale, 1 nm = 11 px",W/2,H-6,C("faint"),8.5);
  }
  function upd(){
    const l=+L.value,c=conf(l),E=EG+c,nm=1240/E;
    $("qdLV").innerHTML='<span class="nocap">'+l.toFixed(1)+' nm</span>';
    $("qdRead").innerHTML='<span class="k">Confinement energy, box model</span>'+c.toFixed(3)+' eV'+
      '<br><span class="k">Photon energy</span>1.74 + '+c.toFixed(2)+' = <span class="p">'+E.toFixed(2)+' eV</span>'+
      '<br><span class="k">Wavelength</span><span class="p">'+Math.round(nm)+' nm</span>, '+colorName(nm);
    draw();
  }
  L.oninput=upd;redraws.push(draw);upd();
})();

/* ================= 05 a superposition of two levels ================= */
(function(){
  const cv=$("mxCv"),g=figureSetup(cv),Wt=$("mxW");let t=0,play=!REDUCED;
  const T=H_EV/(3*E1_1NM)*1e15;   /* sloshing period in fs for the 1 nm box */
  const p1=u=>Math.SQRT2*Math.sin(Math.PI*u),p2=u=>Math.SQRT2*Math.sin(2*Math.PI*u);
  function dens(u){const w=+Wt.value/100,c1=Math.sqrt(1-w),c2=Math.sqrt(w);return c1*c1*p1(u)*p1(u)+c2*c2*p2(u)*p2(u)+2*c1*c2*p1(u)*p2(u)*Math.cos(2*Math.PI*t/T);}
  function mean(){let s=0;for(let i=0;i<400;i++){const u=(i+0.5)/400;s+=u*dens(u)/400;}return s;}
  function draw(){
    const W=cv._w,H=cv._h,xl=40,xr=W-40,yb=H-26,A=(H-60)/4;
    clear(g,cv,C("bench"));walls(g,xl,xr,14,yb);
    const X=u=>xl+(xr-xl)*u;
    g.beginPath();g.moveTo(X(0),yb);for(let i=0;i<=300;i++){const u=i/300;g.lineTo(X(u),yb-A*dens(u));}g.lineTo(X(1),yb);g.closePath();
    g.fillStyle=hex(C("phase"),0.3);g.fill();g.strokeStyle=C("phase");g.lineWidth=2;plotCurve(g,dens,0,1,X,v=>yb-A*v,300);g.stroke();
    const m=mean();line(g,X(m),yb,X(m),yb-A*4.1,C("one"),1.8);txt(g,"⟨x⟩",X(m)+4,24,C("one"),10,"left");
    txt(g,"t = "+t.toFixed(2)+" fs",xr-6,24,C("muted"),9.5,"right");
    txt(g,"0",xl,H-8,C("muted"),9);txt(g,"L = 1 nm",xr,H-8,C("muted"),9,"right");
  }
  function upd(){
    $("mxWV").textContent=Wt.value+"%";
    $("mxRead").innerHTML='<span class="k">Energy step, 1 nm box</span>E₂ − E₁ = '+(3*E1_1NM).toFixed(3)+' eV'+
      '<br><span class="k">Sloshing period <span class="nocap">h/(E₂ − E₁)</span></span><span class="p">'+T.toFixed(2)+' fs</span>'+
      '<br><span class="k">Average position now</span>⟨x⟩ = '+mean().toFixed(3)+' L';
    draw();
  }
  $("mxPlay").onclick=function(){play=!play;this.textContent=play?"Pause":"Play";};
  if(REDUCED)$("mxPlay").textContent="Play";
  Wt.oninput=upd;redraws.push(draw);upd();
  animWhenVisible(cv,dt=>{if(!play)return;t+=dt*T/2.5;upd();});
})();

/* ================= check-ups ================= */
const near=(v,x,tol)=>Math.abs(v-x)<=tol;
quizEngine([
  {id:"q1",sec:"10.1",type:"mc",q:"A wave function wiggles slowly on the left side of a region and quickly on the right side. Where is the particle's kinetic energy larger?",
   opts:[["On the left, where ψ is smoother","Smooth means small curvature, and kinetic energy is proportional to the curvature."],
         ["On the right, where ψ wiggles quickly",null],
         ["The same everywhere","Kinetic energy is read from the local curvature, which differs between the two sides."],
         ["Where ψ is largest","The size of ψ sets the probability, not the kinetic energy."]],
   ans:1,
   sol:"Quick wiggles mean a short local wavelength, so a large momentum h/λ and a large curvature. Kinetic energy, −(ħ²/2m)ψ″/ψ, is larger there."},
  {id:"q2",sec:"10.2",type:"mc",q:"In a region where E is less than V, what does the wave function do?",
   opts:[["It oscillates with a short wavelength","Oscillation needs E > V. Here the kinetic energy would be negative."],
         ["It is exactly zero","Only an infinitely high wall makes it exactly zero. For a finite V it decays."],
         ["It bends away from the axis and dies off exponentially",null],
         ["It grows without limit","A growing solution exists in the mathematics, but it cannot be normalized, so the decaying one is chosen."]],
   ans:2,
   sol:"ψ″ = (2m/ħ²)(V − E)ψ has the same sign as ψ there, so ψ curves away from the axis. When the forbidden region goes on forever, only the decaying solution e^(−κx) can be normalized. Inside a finite barrier a growing part can appear too, which we use for tunneling in chapter 11."},
  {id:"q3",sec:"10.3",type:"num",unit:"eV",q:"An electron is trapped in a box of length 2.0 nm. What is its ground state energy E₁, in eV?",
   ok:v=>near(v,0.094,0.0015),
   hint:v=>near(v,0.188,0.003)?"Energy goes as 1/L², not 1/L. Doubling L divides E₁ by 4.":near(v,0.376,0.003)?"0.376 eV is for a 1 nm box.":"Use E₁ = h²/(8mL²), or scale 0.376 eV by (1 nm/L)².",
   sol:"E₁ = 0.376 eV × (1.0/2.0)² = 0.094 eV."},
  {id:"q4",sec:"10.3",type:"num",unit:"",q:"In a box, how many times larger than E₁ is the energy of level n = 3?",
   ok:v=>near(v,9,0.01),
   hint:v=>near(v,3,0.01)?"Energy goes as n², not n.":"Use E_n = n² E₁.",
   sol:"E₃ = 3² E₁ = 9 E₁."},
  {id:"q5",sec:"10.3",type:"mc",q:"Why can a particle in a box not have zero energy?",
   opts:[["The walls push on it all the time","Inside the box V = 0, so there is no push there."],
         ["n = 0 would make ψ zero everywhere, and a confined particle must have a momentum spread",null],
         ["Zero energy is allowed but unlikely","No allowed state has E = 0. The lowest is E₁."],
         ["The particle is always heated by its surroundings","This is true even with no surroundings at all."]],
   ans:1,
   sol:"sin(0 · πx/L) = 0 is no particle at all, so the lowest state is n = 1 with E₁ > 0. The uncertainty principle says the same thing. Confined to L, the particle has a momentum spread of about ħ/L and so some kinetic energy."},
  {id:"q6",sec:"10.4",type:"mc",q:"Two CdSe quantum dots differ only in size. Which one glows bluer?",
   opts:[["The smaller one",null],
         ["The larger one","A larger box gives a smaller confinement energy, so lower-energy, redder light."],
         ["Neither, the color is set by the material","The material sets the band gap, but confinement adds an energy that depends on size."],
         ["Both glow white","Each dot emits a narrow color set by its size."]],
   ans:0,
   sol:"Confinement energy grows as 1/L², so the smaller dot emits photons of higher energy, which are bluer."},
  {id:"q7",sec:"10.4",type:"num",unit:"eV",q:"In the box model a 3.0 nm dot has a confinement energy of 0.41 eV. What is the confinement energy of a 6.0 nm dot of the same material?",
   ok:v=>near(v,0.1025,0.004),
   hint:v=>near(v,0.205,0.005)?"Energy goes as 1/L², so doubling L divides it by 4, not 2.":near(v,1.64,0.02)?"A bigger box means less confinement energy, not more.":"Scale by (3.0/6.0)².",
   sol:"0.41 eV × (3.0/6.0)² = 0.41/4 = 0.10 eV."},
  {id:"q8",sec:"10.5",type:"mc",q:"A particle is in a single energy eigenstate of a box. How does its probability density change with time?",
   opts:[["It sloshes back and forth","Sloshing needs a superposition of two levels with different energies."],
         ["It does not change at all",null],
         ["It spreads out like a free packet","The walls hold it. An eigenstate keeps the same shape forever."],
         ["It decays to zero","Probability is conserved. The particle stays in the box."]],
   ans:1,
   sol:"ψ_n(x) e^(−iE_n t/ħ) only turns its phase, and |e^(−iE_n t/ħ)|² = 1. So |ψ|² is the same at every time, which is why these states are called stationary."},
  {id:"q9",sec:"10.5",type:"num",unit:"fs",q:"An electron in a 2.0 nm box is in an equal superposition of n = 1 and n = 2. What is the sloshing period, in fs?",
   ok:v=>v>=14.3&&v<=15,
   hint:v=>near(v,3.67,0.1)?"3.7 fs is for the 1 nm box. The energies here are four times smaller, so the period is four times longer.":near(v,44,1)?"Use E₂ − E₁ = 3E₁, not E₁ alone.":"E₁ = 0.094 eV, E₂ − E₁ = 3E₁ = 0.282 eV, and T = h/(E₂ − E₁) with h = 4.136 × 10<sup>−15</sup> eV·s.",
   sol:"E₂ − E₁ = 3 × 0.094 = 0.282 eV. T = 4.136 × 10<sup>−15</sup>/0.282 = 1.47 × 10<sup>−14</sup> s = 14.7 fs."}
],"qf4-quiz-v1");

tocBuild();
})();
