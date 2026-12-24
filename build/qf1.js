(function(){
"use strict";
const {frame,axisText,quizEngine,tocBuild,C,redraws,hex,clear,line,dash,rr,D2R,REDUCED}=QC;
const $=id=>document.getElementById(id);
function barRows(el,rows,labW){
  el.innerHTML=rows.map(r=>'<div class="pb"'+(labW?' style="grid-template-columns:'+labW+'px minmax(0,1fr) 52px"':'')+'><span class="lbl">'+r[0]+
    '</span><span class="track"><span class="fill" style="width:'+(Math.max(0,Math.min(1,r[1]))*100).toFixed(1)+'%;background:'+r[2]+
    '"></span></span><span class="val">'+(r[1]*100).toFixed(1)+'%</span></div>').join("");
}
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
/* scientific notation as HTML, e.g. 3.3 × 10<sup>15</sup> */
function sci(v,d){if(v===0)return "0";const e=Math.floor(Math.log10(Math.abs(v))),m=v/Math.pow(10,e);
  if(e>=-2&&e<=3)return String(+v.toPrecision(d||3));return m.toFixed((d||3)-1)+" × 10<sup>"+(e<0?"−":"")+Math.abs(e)+"</sup>";}
function sciPlain(v,d){if(v===0)return "0";const e=Math.floor(Math.log10(Math.abs(v))),m=v/Math.pow(10,e);
  if(e>=-2&&e<=3)return v.toPrecision(d||3);const sup="⁰¹²³⁴⁵⁶⁷⁸⁹";return m.toFixed((d||3)-1)+"×10"+(e<0?"⁻":"")+String(Math.abs(e)).split("").map(c=>sup[+c]).join("");}
/* color of visible light, roughly */
function lightColor(nm){
  let r=0,g=0,b=0;
  if(nm<380)return "rgb(150,120,200)";
  if(nm<440){r=-(nm-440)/60;b=1;}else if(nm<490){g=(nm-440)/50;b=1;}else if(nm<510){g=1;b=-(nm-510)/20;}
  else if(nm<580){r=(nm-510)/70;g=1;}else if(nm<645){r=1;g=-(nm-645)/65;}else{r=1;}
  const k=nm>680?0.3+0.7*(700-nm)/20:nm<420?0.3+0.7*(nm-380)/40:1;
  return "rgb("+Math.round(255*Math.pow(r*k,0.8))+","+Math.round(255*Math.pow(g*k,0.8))+","+Math.round(255*Math.pow(b*k,0.8))+")";
}
/* two-slit probability density on the screen, y in px from the center */
function slitP(y,fringe,watch){const env=y===0?1:Math.pow(Math.sin(Math.PI*y/130)/(Math.PI*y/130),2);return watch?env:env*Math.pow(Math.cos(Math.PI*y/fringe),2);}
function sampleY(fringe,watch,Y){for(;;){const y=(Math.random()*2-1)*Y;if(Math.random()<slitP(y,fringe,watch))return y;}}

/* ================= hero: fringes from single dots ================= */
(function(){
  const cv=$("heroDS"),g=figureSetup(cv),b1=$("hs1"),b2=$("hs2");let dots=[],both=true;
  function draw(){
    const W=cv._w,H=cv._h;clear(g,cv,null);
    /* the wall from above, with one or two gaps, and the screen from the front */
    const x0=W/2,yw=62,ys=104,hs=H-ys-24,gap=both?[-14,14]:[-14];
    g.fillStyle=C("zero");g.beginPath();g.arc(x0,16,5,0,7);g.fill();txt(g,"source",x0+12,16,C("muted"),9,"left");
    g.strokeStyle=hex(C("zero"),0.55);g.lineWidth=1;dash(g,[4,4]);
    gap.forEach(d=>{line(g,x0,22,x0+d,yw-5,hex(C("zero"),0.55),1);[-78,-26,26,78].forEach(e=>line(g,x0+d,yw+5,x0+e,ys-4,hex(C("zero"),0.55),1));});
    dash(g);
    g.fillStyle=C("ink-2");let a=48;gap.forEach(d=>{g.fillRect(a,yw-3,x0+d-4-a,6);a=x0+d+4;});g.fillRect(a,yw-3,W-48-a,6);
    txt(g,both?"two slits":"one slit",W-44,yw-14,C("muted"),9,"right");
    g.fillStyle=C("surface");g.strokeStyle=C("rule-strong");g.lineWidth=1;rr(g,24,ys,W-48,hs,6);g.fill();g.stroke();
    g.fillStyle=hex(C("zero"),0.85);
    dots.forEach(d=>g.fillRect(x0+d[0]-1,ys+hs/2+d[1]-1,2.2,2.2));
    txt(g,"the screen after "+dots.length+" particle"+(dots.length===1?"":"s"),x0,H-11,C("muted"),9);
  }
  function add(n){for(let i=0;i<n;i++){const y=sampleY(26,!both,140);dots.push([y,(Math.random()*2-1)*120]);}}
  function open(v){both=v;[[b1,!v],[b2,v]].forEach(q=>{q[0].classList.toggle("on",q[1]);q[0].setAttribute("aria-pressed",q[1]);});dots=[];if(REDUCED)add(2500);draw();}
  b1.onclick=()=>open(false);b2.onclick=()=>open(true);
  if(REDUCED){add(2500);draw();redraws.push(draw);return;}
  let t=0;draw();redraws.push(draw);
  animWhenVisible(cv,dt=>{t+=dt;const n=dots.length<200?1:dots.length<1000?4:10;if(t>0.03){t=0;add(n);if(dots.length>3200)dots=[];draw();}});
})();

/* ================= 02 photoelectric ================= */
(function(){
  const cv=$("peCv"),g=figureSetup(cv),pc=$("pePlot"),pg=figureSetup(pc),L=$("peL"),I=$("peI");
  const METALS=[["cesium",2.1],["sodium",2.3],["zinc",4.3],["platinum",5.6]];let mi=1;
  let photons=[],electrons=[],flashes=[],spawn=0,count=0,rateT=0,rate=0;
  const btn=METALS.map((m,i)=>{const b=document.createElement("button");b.className="btn";b.textContent=m[0]+", W = "+m[1]+" eV";b.onclick=()=>{mi=i;upd();};$("peMetal").appendChild(b);return b;});
  const E=()=>1240/(+L.value),Wf=()=>METALS[mi][1];
  const PLY=196,PX0=50,PX1=300;
  function scene(){
    const W=cv._w,H=cv._h,col=lightColor(+L.value);
    clear(g,cv,C("bench"));
    /* lamp */
    g.fillStyle=C("surface");g.strokeStyle=C("rule-strong");g.lineWidth=1.2;rr(g,14,14,58,30,5);g.fill();g.stroke();
    g.fillStyle=col;g.beginPath();g.arc(60,29,8,0,7);g.fill();
    txt(g,"lamp",43,56,C("muted"),9);
    if(+L.value<380)txt(g,"ultraviolet, invisible to the eye",80,24,C("muted"),8.5,"left");
    /* the beam, faint, so the scene reads even before photons fly */
    g.globalAlpha=0.06+0.12*(+I.value/100);g.fillStyle=col;g.beginPath();g.moveTo(60,36);g.lineTo(PX1-20,PLY);g.lineTo(PX0+20,PLY);g.closePath();g.fill();g.globalAlpha=1;
    /* metal */
    g.fillStyle=hex(C("ink-2"),0.75);g.fillRect(PX0,PLY,PX1-PX0,14);
    txt(g,METALS[mi][0]+" plate",(PX0+PX1)/2,PLY+26,C("ink-2"),9.5,"center","middle",600);
    flashes.forEach(f=>{g.fillStyle=hex(C("one"),Math.max(0,f.t)*1.8);g.beginPath();g.arc(f.x,PLY,3+10*(0.4-f.t),0,7);g.fill();});
    photons.forEach(p=>{g.strokeStyle=col;g.lineWidth=2;g.beginPath();
      for(let k=0;k<=10;k++){const s=k/10,x=p.x-s*14*p.ux,y=p.y-s*14*p.uy,o=3*Math.sin(s*Math.PI*3);g.lineTo(x-o*p.uy,y+o*p.ux);}g.stroke();});
    electrons.forEach(e=>{g.fillStyle=C("zero");g.beginPath();g.arc(e.x,e.y,3.6,0,7);g.fill();});
    txt(g,"electrons out ≈ "+Math.round(rate)+" per second (on screen)",W-8,H-10,C("muted"),8.5,"right");
  }
  function step(dt){
    const br=+I.value/100;
    spawn+=dt*br*28;
    while(spawn>=1){spawn-=1;const tx=PX0+20+Math.random()*(PX1-PX0-40),sx=60,sy=36,d=Math.hypot(tx-sx,PLY-sy);photons.push({x:sx,y:sy,ux:(tx-sx)/d,uy:(PLY-sy)/d});}
    const ke=E()-Wf();
    photons.forEach(p=>{p.x+=p.ux*300*dt;p.y+=p.uy*300*dt;
      if(p.y>=PLY){p.dead=true;if(ke>0){const k=ke*(0.25+0.75*Math.random()),v=60+260*Math.sqrt(k/4),a=(-90+(Math.random()*2-1)*35)*D2R;electrons.push({x:p.x,y:PLY-4,vx:v*Math.cos(a),vy:v*Math.sin(a)});count++;}
        else flashes.push({x:p.x,t:0.4});}});
    photons=photons.filter(p=>!p.dead);
    electrons.forEach(e=>{e.x+=e.vx*dt;e.y+=e.vy*dt;});electrons=electrons.filter(e=>e.y>-10&&e.x>-10&&e.x<cv._w+10);
    flashes.forEach(f=>f.t-=dt);flashes=flashes.filter(f=>f.t>0);
    rateT+=dt;if(rateT>1){rate=0.5*rate+0.5*count/rateT;count=0;rateT=0;}
    scene();
  }
  function plot(){
    const A=frame(pg,pc,{l:40,r:12,t:22,b:36}),fmax=1.6,emax=4;
    const X=f=>A.l+A.w*f/fmax,Y=e=>A.b-A.h*e/emax;
    [0,1,2,3,4].forEach(e=>{line(pg,A.l,Y(e),A.r,Y(e),C("grid"),1);axisText(pg,String(e),A.l-6,Y(e),"right","middle");});
    [0,0.4,0.8,1.2,1.6].forEach(f=>axisText(pg,f.toFixed(1),X(f),A.b+11,"center","middle"));
    axisText(pg,"frequency, 10¹⁵ Hz",(A.l+A.r)/2,A.b+26,"center","middle");
    axisText(pg,"fastest electron, eV",A.l,A.t-11,"left","middle");
    const h=4.1357;
    METALS.forEach((m,i)=>{const f0=m[1]/h;pg.globalAlpha=i===mi?1:0.22;line(pg,X(f0),Y(0),X(fmax),Y(h*fmax-m[1]),i===mi?C("zero"):C("muted"),i===mi?2.4:1.4);pg.globalAlpha=1;});
    const f=299.792458/(+L.value),ke=E()-Wf();
    dash(pg,[3,3]);line(pg,X(f),A.t,X(f),A.b,hex(C("phase"),0.7),1);dash(pg);
    pg.fillStyle=ke>0?C("one"):C("faint");pg.beginPath();pg.arc(X(f),Y(Math.max(0,ke)),5,0,7);pg.fill();
    axisText(pg,"slope h",X(1.42),Y(h*1.42-Wf())+14,"center","middle",C("zero"),9);
  }
  function upd(){
    btn.forEach((b,i)=>b.classList.toggle("on",i===mi));
    const e=E(),w=Wf(),ke=e-w;
    $("peLV").innerHTML='<span class="nocap">'+L.value+" nm</span>";$("peIV").textContent=I.value+"%";
    $("peRead").innerHTML='<span class="k">One photon carries</span>E = 1240/'+L.value+' = <span class="p">'+e.toFixed(2)+' eV</span>'+
      '<br><span class="k">Work function of '+METALS[mi][0]+'</span>W = '+w.toFixed(1)+' eV'+
      (ke>0?'<br><span class="k">Fastest electron</span>KE<sub>max</sub> = '+e.toFixed(2)+' − '+w.toFixed(1)+' = <span class="z">'+ke.toFixed(2)+' eV</span>'+
            '<br><span class="k">Stopping voltage</span><span class="z">'+ke.toFixed(2)+' V</span>':
            '<br><span class="k">Fastest electron</span><span class="o">none. E is less than W.</span>')+
      '<br><span class="k">Longest wavelength that works</span>1240/'+w.toFixed(1)+' = '+Math.round(1240/w)+' nm';
    plot();scene();
  }
  L.oninput=upd;I.oninput=upd;redraws.push(upd);upd();
  if(!REDUCED)animWhenVisible(cv,step);
})();

/* ================= 04 de Broglie ruler ================= */
(function(){
  const cv=$("dbCv"),g=figureSetup(cv),V=$("dbV");
  const PARTS=[["electron",9.109e-31],["neutron",1.675e-27],["C₆₀ molecule",1.197e-24],["dust grain, 1 µg",1e-9],["baseball",0.145]];let pi=0;
  const REFS=[[1e-15,"proton"],[2.15e-10,"atom spacing"],[5e-7,"visible light"],[1e-4,"human hair"],[1,"one meter"]];
  const btn=PARTS.map((p,i)=>{const b=document.createElement("button");b.className="btn";b.textContent=p[0];b.onclick=()=>{pi=i;upd();};$("dbPart").appendChild(b);return b;});
  const speed=()=>Math.pow(10,7*(+V.value)/1000);
  function draw(lam){
    const W=cv._w,nar=cv._narrow,lo=-36,hi=1,x0=24,x1=W-24,X=l=>x0+(x1-x0)*(Math.log10(l)-lo)/(hi-lo),y=nar?122:110,by=nar?10:5;
    clear(g,cv,C("bench"));
    line(g,x0,y,x1,y,C("ink-2"),1.5);
    for(let k=lo;k<=hi;k++){const x=x0+(x1-x0)*(k-lo)/(hi-lo);line(g,x,y,x,y+(k%by===0?9:5),C("ink-2"),1);if(k%by===0)txt(g,"10"+(k<0?"⁻":"")+String(Math.abs(k)).split("").map(c=>"⁰¹²³⁴⁵⁶⁷⁸⁹"[+c]).join("")+" m",x,y+27,C("muted"),9);}
    /* on a phone the names climb like stairs, each to the left of its line */
    if(nar)REFS.forEach((r,i)=>{const x=X(r[0]),h=20+18*i;line(g,x,y-4,x,y-h-6,C("rule-strong"),1);txt(g,r[1],x-5,y-h,C("muted"),9,"right");});
    else REFS.forEach((r,i)=>{const x=X(r[0]);line(g,x,y-4,x,y-26-(i%2)*18,C("rule-strong"),1);txt(g,r[1],x,y-32-(i%2)*18,C("muted"),9);});
    const off=lam<Math.pow(10,lo),x=off?6:X(lam);     /* shorter than the ruler, so the marker points off its left end */
    g.fillStyle=C("one");g.beginPath();if(off){g.moveTo(x,y);g.lineTo(x+14,y-7);g.lineTo(x+14,y+7);}else{g.moveTo(x,y+1);g.lineTo(x-7,y+16);g.lineTo(x+7,y+16);}g.closePath();g.fill();
    txt(g,"λ of the "+PARTS[pi][0]+(off?", off the scale":""),x,y+49,C("one"),10,x<120?"left":x>W-120?"right":"center","middle",600);
  }
  function upd(){
    btn.forEach((b,i)=>b.classList.toggle("on",i===pi));
    const m=PARTS[pi][1],v=speed(),p=m*v,lam=6.62607e-34/p,ke=0.5*m*v*v/1.602177e-19;
    $("dbVV").innerHTML='<span class="nocap">'+(v<1e4?String(+v.toPrecision(2)):sci(v,2))+' m/s</span>';
    $("dbRead").innerHTML='<span class="k">Momentum <span class="nocap">p = mv</span></span>'+sci(p,3)+' kg·m/s'+
      '<br><span class="k">Wavelength <span class="nocap">λ = h/p</span></span><span class="o">'+(lam>1e-12&&lam<1e-6?(lam*1e9).toPrecision(3)+' nm':sci(lam,3)+' m')+'</span>'+
      (pi===0?'<br><span class="k">Same as an electron pulled through</span>'+sci(ke,3)+' V':'')+
      '<br><span class="k">Compared with the spacing of atoms</span>'+sci(lam/2.15e-10,2)+' times';
    draw(lam);
  }
  V.oninput=upd;redraws.push(upd);upd();
})();

/* ================= 05 diffraction from a row of atoms ================= */
(function(){
  const cv=$("dfCv"),g=figureSetup(cv),V=$("dfV"),d=0.215,N=12;
  function draw(){
    const lam=1.226/Math.sqrt(+V.value),A=frame(g,cv,{l:40,r:16,t:22,b:34});
    const X=t=>A.l+A.w*t/90,Y=v=>A.b-A.h*v;
    [0,0.5,1].forEach(v=>{line(g,A.l,Y(v),A.r,Y(v),C("grid"),1);});
    [0,15,30,45,60,75,90].forEach(t=>axisText(g,t+"°",X(t),A.b+11,"center","middle"));
    axisText(g,"angle θ from the incoming beam",(A.l+A.r)/2,A.b+26,"center","middle");
    axisText(g,"scattered intensity",A.l,A.t-11,"left","middle");
    g.strokeStyle=C("one");g.lineWidth=2;g.beginPath();
    for(let i=0;i<=900;i++){const t=90*i/900,psi=Math.PI*d*Math.sin(t*D2R)/lam,s=Math.sin(psi),I=Math.abs(s)<1e-6?1:Math.pow(Math.sin(N*psi)/(N*s),2);i?g.lineTo(X(t),Y(I)):g.moveTo(X(t),Y(I));}
    g.stroke();
    for(let n=1;n<=4;n++){const sv=n*lam/d;if(sv<=1){const t=Math.asin(sv)/D2R;axisText(g,"n = "+n+", "+t.toFixed(1)+"°",X(t),Y(1)-9,t>80?"right":"center","middle",C("one"),9.5);}}
    if(lam>d)axisText(g,"λ > d, so no bright direction other than straight back",(A.l+A.r)/2,Y(0.55),"center","middle",C("muted"),10);
  }
  function upd(){
    const v=+V.value,lam=1.226/Math.sqrt(v),s=lam/d;
    $("dfVV").textContent=v+" V";
    $("dfRead").innerHTML='<span class="k">Electron wavelength</span>1.226/√'+v+' = <span class="o">'+lam.toFixed(3)+' nm</span>'+
      '<br><span class="k">Atom spacing in nickel</span>d = 0.215 nm'+
      '<br><span class="k">First bright direction</span>'+(s<=1?'sin θ = λ/d = '+s.toFixed(3)+', θ = <span class="o">'+(Math.asin(s)/D2R).toFixed(1)+'°</span>':'none, since λ/d = '+s.toFixed(2)+' is more than 1');
    draw();
  }
  $("df54").onclick=()=>{V.value=54;upd();};
  V.oninput=upd;redraws.push(draw);upd();
})();

/* ================= 06 double slit ================= */
(function(){
  const cv=$("dsCv"),g=figureSetup(cv),D=$("dsD"),WT=$("dsWatch");
  let hits=[],fly=null,open="both";
  const both=()=>open==="both",smooth=()=>WT.checked||!both();      /* no fringes with one slit, or when the path is known */
  const YC=156,YM=136;let XS,XB,XS0,XS1,XH;
  function place(){const n=cv._narrow,W=cv._w;XS=n?20:36;XB=n?84:190;XS0=n?W*0.54:410;XS1=n?XS0+36:470;XH=XS1+(n?8:20);}
  const fringe=()=>120/(+D.value);
  function draw(){
    place();
    const W=cv._w,nar=cv._narrow,sep=7*(+D.value),watch=WT.checked&&both(),sm=smooth();
    clear(g,cv,C("bench"));
    g.fillStyle=C("zero");g.beginPath();g.arc(XS,YC,6,0,7);g.fill();txt(g,"source",XS,YC+20,C("muted"),9);
    /* barrier */
    g.fillStyle=C("ink-2");
    g.fillRect(XB-3,YC-YM,6,YM-sep/2-5);g.fillRect(XB-3,YC-sep/2+5,6,sep-10);g.fillRect(XB-3,YC+sep/2+5,6,YM-sep/2-5);
    if(!both()){const y=YC+(open==="upper"?1:-1)*sep/2;g.fillRect(XB-3,y-6,6,12);g.fillStyle=C("one");g.fillRect(XB-9,y-9,5,18);}
    if(watch){[YC-sep/2,YC+sep/2].forEach(y=>{g.strokeStyle=C("one");g.lineWidth=1.5;g.beginPath();g.arc(XB+14,y,6,0,7);g.stroke();});if(nar){txt(g,"detectors",4,YC-YM+6,C("one"),9,"left");txt(g,"at the slits",4,YC-YM+21,C("one"),9,"left");}else txt(g,"detectors at the slits",XB+24,YC-YM+6,C("one"),9,"left");}
    /* screen strip */
    g.fillStyle=C("surface");g.strokeStyle=C("rule-strong");g.lineWidth=1;g.fillRect(XS0,YC-YM,XS1-XS0,2*YM);g.strokeRect(XS0,YC-YM,XS1-XS0,2*YM);
    g.fillStyle=hex(C("zero"),0.8);
    const show=hits.length>6000?hits.slice(-6000):hits;
    show.forEach(h=>g.fillRect(XS0+2+h[1]*(XS1-XS0-4)-1,YC+h[0]-1,2,2));
    txt(g,"screen",(XS0+XS1)/2,YC+YM+12,C("muted"),9);
    /* histogram */
    const nb=68,bins=new Array(nb).fill(0);
    hits.forEach(h=>{const k=Math.floor((h[0]+YM)/(2*YM)*nb);if(k>=0&&k<nb)bins[k]++;});
    const mx=Math.max(1,...bins),bw=2*YM/nb;
    g.fillStyle=hex(C("zero"),0.55);
    bins.forEach((c,k)=>g.fillRect(XH,YC-YM+k*bw,(W-XH-12)*c/mx,bw-0.6));
    /* the predicted curve, scaled to the tallest bin */
    if(hits.length>40){
      let pm=0;for(let y=-YM;y<=YM;y+=0.5)pm=Math.max(pm,slitP(y,fringe(),sm));
      g.strokeStyle=C("phase");g.lineWidth=1.6;dash(g,[4,3]);g.beginPath();
      for(let i=0;i<=200;i++){const y=-YM+2*YM*i/200,v=slitP(y,fringe(),sm)/pm;i?g.lineTo(XH+(W-XH-12)*v,YC+y):g.moveTo(XH+(W-XH-12)*v,YC+y);}
      g.stroke();dash(g);
    }
    txt(g,"how many landed at each height",nar?W-6:XH,YC-YM-9,C("muted"),9,nar?"right":"left");
    if(fly){g.fillStyle=C("one");g.beginPath();g.arc(fly.x,fly.y,4.5,0,7);g.fill();}
  }
  function paint(){
    $("dsDV").textContent=(+D.value).toFixed(1)+" units";
    $("dsRead").innerHTML='<span class="k">Particles on the screen</span>'+hits.length.toLocaleString()+
      '<br><span class="k">What to expect</span>'+(!both()?'one smooth hump. A single slit makes no fringes':WT.checked?'one smooth hump, no fringes':'bright fringes '+(fringe()/10).toFixed(1)+' mm apart on this screen. Δy = λL/d, so a larger d brings them closer')+
      (hits.length&&hits.length<30?'<br><span class="k">So far</span>scattered dots, no visible pattern':'');
  }
  function addN(n){const w=smooth(),f=fringe();for(let i=0;i<n;i++)hits.push([sampleY(f,w,YM),Math.random()]);paint();draw();}
  function send1(){
    if(REDUCED||fly){addN(1);return;}
    const y=sampleY(fringe(),smooth(),YM),slit=!both()?(open==="upper"?-1:1):WT.checked?(Math.random()<0.5?-1:1):0,sep=7*(+D.value),xr=Math.random();
    const yb=YC+slit*sep/2,t0=performance.now();
    (function f(now){const u=Math.min(1,(now-t0)/700);
      if(u<0.5){const s=u/0.5;fly={x:XS+(XB-XS)*s,y:YC+(yb-YC)*s};}else{const s=(u-0.5)/0.5;fly={x:XB+(XS0+2+xr*(XS1-XS0-4)-XB)*s,y:yb+(YC+y-yb)*s};}
      draw();if(u<1)requestAnimationFrame(f);else{fly=null;hits.push([y,xr]);paint();draw();}})(t0);
  }
  $("ds1").onclick=send1;$("ds10").onclick=()=>addN(10);$("ds100").onclick=()=>addN(100);$("ds1000").onclick=()=>addN(1000);
  $("dsReset").onclick=()=>{hits=[];paint();draw();};
  const sb=[...$("dsSlits").querySelectorAll("button")];
  sb.forEach(b=>b.onclick=()=>{open=b.dataset.s;WT.disabled=!both();sb.forEach(q=>{q.classList.toggle("on",q===b);q.setAttribute("aria-pressed",q===b);});hits=[];paint();draw();});
  WT.onchange=()=>{hits=[];paint();draw();};D.oninput=()=>{hits=[];paint();draw();};
  redraws.push(draw);paint();draw();
})();

/* ================= check-ups ================= */
const near=(v,x,tol)=>Math.abs(v-x)<=tol;
quizEngine([
  {id:"q1",sec:"7.1",type:"num",unit:"nm",q:"A light wave has a frequency of 5.0 × 10<sup>14</sup> Hz. What is its wavelength, in nanometers?",
   ok:v=>near(v,600,3),
   hint:v=>near(v,6e-7,1e-8)?"That is the right answer in meters. Convert to nanometers, where 1 nm = 10<sup>−9</sup> m.":"Use λ = c/f with c = 3.00 × 10<sup>8</sup> m/s, then convert meters to nanometers.",
   sol:"λ = (3.00 × 10<sup>8</sup>)/(5.0 × 10<sup>14</sup>) = 6.0 × 10<sup>−7</sup> m = 600 nm. That is orange light."},
  {id:"q2",sec:"7.2",type:"num",unit:"eV",q:"What is the energy of one photon of wavelength 620 nm, in electron volts?",
   ok:v=>near(v,2.00,0.02),
   hint:v=>near(v,0.5,0.01)?"You divided the wavelength by 1240. It goes the other way, E = 1240/λ.":"Use E (in eV) = 1240/λ (in nm).",
   sol:"E = 1240/620 = 2.00 eV."},
  {id:"q3",sec:"7.2",type:"mc",q:"Light above the threshold frequency shines on a metal. You double the brightness and keep the color. What happens?",
   opts:[["The electrons come out twice as fast","Each electron still gets one photon of the same energy hf, so its top energy is unchanged."],
         ["Twice as many electrons come out, with the same top energy",null],
         ["The top energy of the electrons doubles","KE_max = hf − W depends on the frequency only. Brightness does not appear in it."],
         ["Nothing changes","Brighter light means more photons each second, so more electrons are freed."]],
   ans:1,
   sol:"Doubling the brightness doubles the number of photons arriving each second, so twice as many electrons are freed. Each photon still has energy hf, so the fastest electron still has hf − W."},
  {id:"q4",sec:"7.2",type:"num",unit:"V",q:"Ultraviolet light of wavelength 200 nm falls on zinc, whose work function is 4.3 eV. What stopping voltage is needed?",
   ok:v=>near(v,1.9,0.06),
   hint:v=>near(v,6.2,0.05)?"6.2 eV is the photon energy. Subtract the work function.":near(v,4.3,0.05)?"4.3 eV is the work function. The stopping voltage equals the electron's leftover energy.":"Find E = 1240/200, subtract W, and the result in eV equals the stopping voltage in volts.",
   sol:"E = 1240/200 = 6.20 eV. KE_max = 6.20 − 4.3 = 1.90 eV, so 1.9 V stops the fastest electron."},
  {id:"q5",sec:"7.3",type:"num",unit:"× 10<sup>15</sup> per second",q:"A green laser puts out 5.0 mW at 532 nm. How many photons leave it each second, in units of 10<sup>15</sup>?",
   ok:v=>v>=13&&v<=13.8,
   hint:v=>near(v,1.34,0.05)?"Right digits, wrong power of ten. The question asks in units of 10<sup>15</sup>.":near(v,2.33,0.05)?"2.33 eV is the energy of one photon. Convert it to joules and divide the power by it.":"Photon energy 1240/532 eV, times 1.602 × 10<sup>−19</sup> J per eV. Then divide 5.0 × 10<sup>−3</sup> J/s by it.",
   sol:"One photon: 1240/532 = 2.33 eV = 3.73 × 10<sup>−19</sup> J. Photons per second: (5.0 × 10<sup>−3</sup>)/(3.73 × 10<sup>−19</sup>) = 1.34 × 10<sup>16</sup>, which is 13.4 × 10<sup>15</sup>."},
  {id:"q6",sec:"7.4",type:"num",unit:"nm",q:"An electron is accelerated from rest through 150 V. What is its de Broglie wavelength, in nanometers?",
   ok:v=>near(v,0.100,0.002),
   hint:v=>near(v,0.0082,0.0005)?"You divided by 150 instead of by √150.":"Use λ = 1.226 nm/√V.",
   sol:"λ = 1.226/√150 = 1.226/12.25 = 0.100 nm."},
  {id:"q7",sec:"7.4",type:"mc",q:"Why does nobody see a baseball diffract when it passes through a doorway?",
   opts:[["Baseballs are particles, so they have no wavelength","Everything with momentum has a de Broglie wavelength, including a baseball."],
         ["Its wavelength is about 10<sup>−34</sup> m, far too small for any opening to matter",null],
         ["Air molecules wash out the wave","Even in a vacuum the effect would be far too small to see."],
         ["Diffraction only happens to charged particles","Neutrons and whole molecules diffract too, and they have no net charge."]],
   ans:1,
   sol:"λ = h/(mv) ≈ 10<sup>−34</sup> m for a thrown baseball. Diffraction is visible only when an opening or obstacle is not much bigger than the wavelength. A doorway is 10<sup>34</sup> times too big."},
  {id:"q8",sec:"7.5",type:"num",unit:"°",q:"Electrons accelerated through 150 V (λ = 0.100 nm) hit a row of nickel atoms 0.215 nm apart. At what angle is the first bright direction?",
   ok:v=>v>=27&&v<=28.5,
   hint:v=>near(v,0.465,0.01)?"0.465 is sin θ. Take the inverse sine to get the angle.":near(v,62.3,1)?"That is 90° minus the answer. θ is measured from the incoming beam, with sin θ = λ/d.":"Use sin θ = λ/d for n = 1.",
   sol:"sin θ = 0.100/0.215 = 0.465, so θ = 27.7°. Compared with 54 V, the faster electrons have a shorter wavelength and scatter to a smaller angle."},
  {id:"q9",sec:"7.6",type:"num",unit:"mm",q:"Light of wavelength 500 nm passes two slits 0.20 mm apart. How far apart are the bright fringes on a screen 2.0 m away, in millimeters?",
   ok:v=>near(v,5.0,0.05),
   hint:v=>near(v,0.005,0.0002)?"That is the answer in meters. Convert to millimeters.":"Use Δy = λL/d, with every length in meters.",
   sol:"Δy = (5.00 × 10<sup>−7</sup> × 2.0)/(2.0 × 10<sup>−4</sup>) = 5.0 × 10<sup>−3</sup> m = 5.0 mm."},
  {id:"q10",sec:"7.6",type:"mc",q:"You add detectors that record which slit each electron passes through. What happens to the pattern on the screen?",
   opts:[["The fringes stay, but each electron is recorded twice","Each electron is recorded at one slit only. It never splits."],
         ["The fringes disappear, leaving one smooth hump",null],
         ["The fringes get sharper","Path information removes interference. It cannot make it stronger."],
         ["No electrons reach the screen","They still reach the screen. Only the pattern of where they land changes."]],
   ans:1,
   sol:"With which-path information there is no second amplitude to add. The probabilities from the two slits add instead of the amplitudes, so there is nothing to cancel, and the fringes vanish."},
  {id:"q11",sec:"7.6",type:"mc",q:"One electron goes through the double slit when the screen is empty. What does the screen show?",
   opts:[["A faint copy of the full fringe pattern","A single electron is never spread out on the screen. It makes one dot."],
         ["One dot, at a place that cannot be predicted, though some places are more likely than others",null],
         ["Two dots, one behind each slit","One electron makes one dot, and not necessarily behind a slit."],
         ["One dot, always at the center","The center is the most likely place, but the dot can land anywhere the pattern is not zero."]],
   ans:1,
   sol:"Each electron is detected whole, at one place. Where is random. The pattern only shows up as the shape of the pile of many dots, just like the probabilities in chapters 4 and 5."},
  {id:"q12",sec:"7.7",type:"mc",q:"Which statement best describes wave-particle duality?",
   opts:[["An electron is a particle that rides on a wave","There is no separate wave carrying a particle along. There is one object, described by amplitudes."],
         ["Electrons are waves while moving and particles when they stop","In the double slit the electrons are moving the whole time, yet each one is detected as a single dot."],
         ["Each detection happens at one place, and the probability of where is found by adding amplitudes and squaring",null],
         ["Whether something is a wave or a particle depends on its mass","Mass sets how big the wavelength is, but every object follows the same rule."]],
   ans:2,
   sol:"Detections are always particle events, one click or one dot. The probability of each detection follows wave rules. You add the amplitudes for every path and then square. In chapter 8 we call the amplitude at each place the wave function."}
],"qf1-quiz-v1");

tocBuild();
})();
