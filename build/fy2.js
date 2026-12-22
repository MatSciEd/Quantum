(function(){
"use strict";
const {Sphere,bars,frame,axisText,quizEngine,tocBuild,C,redraws,hex,clear,line,dash,rr,norm3,D2R,REDUCED}=QC;
const $=id=>document.getElementById(id);
const f3=v=>(Math.abs(v)<5e-4?0:v).toFixed(3);
const sgn=v=>(v<-5e-4?"−":"")+Math.abs(v).toFixed(3);
const R2=Math.SQRT1_2;
function vecOf(thDeg,phDeg){const T=thDeg*D2R,P=(phDeg||0)*D2R;return [Math.sin(T)*Math.cos(P),Math.sin(T)*Math.sin(P),Math.cos(T)];}
function barRows(el,rows,labW){
  el.innerHTML=rows.map(r=>'<div class="pb"'+(labW?' style="grid-template-columns:'+labW+'px minmax(0,1fr) 52px"':'')+'><span class="lbl">'+r[0]+
    '</span><span class="track"><span class="fill" style="width:'+(Math.max(0,Math.min(1,r[1]))*100).toFixed(1)+'%;background:'+r[2]+
    '"></span></span><span class="val">'+(r[1]*100).toFixed(1)+'%</span></div>').join("");
}
function arrowLine(g,x1,y1,x2,y2,col,w){
  const L=Math.hypot(x2-x1,y2-y1);g.strokeStyle=col;g.fillStyle=col;g.lineWidth=w||2;g.lineCap="round";
  if(L<3){g.beginPath();g.arc(x1,y1,2.5,0,7);g.fill();g.lineCap="butt";return;}
  const a=Math.atan2(y2-y1,x2-x1),hl=Math.min(10,L*0.45),hw=0.42;
  g.beginPath();g.moveTo(x1,y1);g.lineTo(x2-hl*0.7*Math.cos(a),y2-hl*0.7*Math.sin(a));g.stroke();g.lineCap="butt";
  g.beginPath();g.moveTo(x2,y2);g.lineTo(x2-hl*Math.cos(a-hw),y2-hl*Math.sin(a-hw));g.lineTo(x2-hl*Math.cos(a+hw),y2-hl*Math.sin(a+hw));g.closePath();g.fill();
}
function animWhenVisible(el,step){
  let vis=false,raf=0,last=0;
  function loop(t){if(!vis){raf=0;return;}const dt=last?Math.min(0.05,(t-last)/1000):0;last=t;step(dt);raf=requestAnimationFrame(loop);}
  if(!("IntersectionObserver" in window)){vis=true;raf=requestAnimationFrame(loop);return;}
  new IntersectionObserver(es=>es.forEach(e=>{vis=e.isIntersecting;if(vis&&!raf){last=0;raf=requestAnimationFrame(loop);}})).observe(el);
}
function txt(g,s,x,y,col,size,align,base,weight){labelFont(g,size||9.5,weight||400);g.fillStyle=col||C("muted");g.textAlign=align||"center";g.textBaseline=base||"middle";g.fillText(s,x,y);}
function rotAxis(v,ax,ang){const n=norm3(ax),c=Math.cos(ang),s=Math.sin(ang),d=n[0]*v[0]+n[1]*v[1]+n[2]*v[2];
  const cr=[n[1]*v[2]-n[2]*v[1],n[2]*v[0]-n[0]*v[2],n[0]*v[1]-n[1]*v[0]];
  return [v[0]*c+cr[0]*s+n[0]*d*(1-c),v[1]*c+cr[1]*s+n[1]*d*(1-c),v[2]*c+cr[2]*s+n[2]*d*(1-c)];}

/* ---------- amplitudes as [ar, ai, br, bi] ---------- */
const GATES={
  X:{f:q=>[q[2],q[3],q[0],q[1]],axis:[1,0,0],ang:Math.PI},
  Z:{f:q=>[q[0],q[1],-q[2],-q[3]],axis:[0,0,1],ang:Math.PI},
  H:{f:q=>[(q[0]+q[2])*R2,(q[1]+q[3])*R2,(q[0]-q[2])*R2,(q[1]-q[3])*R2],axis:[R2,0,R2],ang:Math.PI},
  S:{f:q=>[q[0],q[1],-q[3],q[2]],axis:[0,0,1],ang:Math.PI/2}
};
function phaseB(q,ph){const c=Math.cos(ph),s=Math.sin(ph);return [q[0],q[1],q[2]*c-q[3]*s,q[2]*s+q[3]*c];}
function blochOf(q){return [2*(q[0]*q[2]+q[1]*q[3]),2*(q[0]*q[3]-q[1]*q[2]),q[0]*q[0]+q[1]*q[1]-q[2]*q[2]-q[3]*q[3]];}
/* remove the global phase: make a real and positive, or b if a is zero */
function tidy(q){
  const ma=Math.hypot(q[0],q[1]);let c,s;
  if(ma>1e-6){c=q[0]/ma;s=-q[1]/ma;}else{const mb=Math.hypot(q[2],q[3]);c=q[2]/mb;s=-q[3]/mb;}
  const r=[q[0]*c-q[1]*s,q[0]*s+q[1]*c,q[2]*c-q[3]*s,q[2]*s+q[3]*c];
  return r.map(v=>Math.abs(v)<1e-9?0:v);
}
function cfmt(re,im){
  if(Math.abs(im)<5e-4)return sgn(re);
  if(Math.abs(re)<5e-4)return sgn(im)+"i";
  return sgn(re)+(im<0?" − ":" + ")+Math.abs(im).toFixed(3)+"i";
}
/* the pattern the electric field traces, seen along the beam: (Re a e^{-iu}, Re b e^{-iu}) */
function fieldPath(q,u){return [q[0]*Math.cos(u)+q[1]*Math.sin(u),q[2]*Math.cos(u)+q[3]*Math.sin(u)];}
function drawField(g,cv,q,t,o){
  o=o||{};
  const W=cv._w,H=cv._h,cx=W/2,cy=H/2+(o.dy||0),R=Math.min(W,H)*(o.scale||0.36);
  clear(g,cv,null);
  g.strokeStyle=C("grid");g.lineWidth=1;g.beginPath();g.arc(cx,cy,R,0,7);g.stroke();
  dash(g,[2,4]);line(g,cx-R-8,cy,cx+R+8,cy,C("rule-strong"),1);line(g,cx,cy-R-8,cx,cy+R+8,C("rule-strong"),1);dash(g);
  txt(g,"H",cx+R+10,cy-9,C("zero"),9.5,"left","middle",600);txt(g,"V",cx+8,cy-R-10,C("one"),9.5,"left","middle",600);
  if(o.extra)o.extra(cx,cy,R);
  g.strokeStyle=o.col||C("phase");g.lineWidth=2.6;g.beginPath();
  for(let i=0;i<=120;i++){const p=fieldPath(q,2*Math.PI*i/120);const x=cx+R*p[0],y=cy-R*p[1];i?g.lineTo(x,y):g.moveTo(x,y);}
  g.stroke();
  const p=fieldPath(q,t);
  arrowLine(g,cx,cy,cx+R*p[0],cy-R*p[1],hex(o.col||C("phase"),0.9),1.8);
}
/* is the traced pattern a line? then give its angle in degrees, in (−90, 90] */
function lineAngle(q){const t=tidy(q);if(Math.abs(t[3])>2e-3)return null;let a=Math.atan2(t[2],t[0])/D2R;if(a>90)a-=180;if(a<=-90)a+=180;return a;}

/* ================= hero ================= */
(function(){
  const cv=$("heroSphere");
  const sph=Sphere(cv,{showPhase:false,scale:0.33,noSide:true});
  const ax=[R2,0,R2];sph.axis=ax;sph.axisT=1;
  let t=0.6,spin=true;
  cv.addEventListener("pointerdown",()=>{spin=false;});
  if(REDUCED){sph.r=rotAxis([0,0,1],ax,1.2);sph.draw();return;}
  sph.r=rotAxis([0,0,1],ax,t);sph.draw();
  animWhenVisible(cv,dt=>{if(spin)sph.az=-0.72+Math.sin(t*0.1)*0.4;t+=dt*0.9;sph.r=rotAxis([0,0,1],ax,t);sph.draw();});
})();

/* ================= 02 wave plate ================= */
(function(){
  const cv=$("wpCv"),g=figureSetup(cv),IN=$("wpIn"),AX=$("wpAx");let kind=180,t=0;
  const KB=$("wpKind"),kinds=[["half-wave plate",180],["quarter-wave plate",90]];
  const kbtn=kinds.map(k=>{const b=document.createElement("button");b.className="btn";b.textContent=k[0];b.onclick=()=>{kind=k[1];upd();};KB.appendChild(b);return b;});
  [["Z: half-wave, axis 0°",180,0],["H: half-wave, axis 22.5°",180,22.5],["X: half-wave, axis 45°",180,45],["S: quarter-wave, axis 0°",90,0]].forEach(p=>{
    const b=document.createElement("button");b.className="btn gate";b.textContent=p[0];b.onclick=()=>{kind=p[1];AX.value=p[2];upd();};$("wpPre").appendChild(b);});
  function out(){
    const a=Math.cos(+IN.value*D2R),b=Math.sin(+IN.value*D2R),gm=+AX.value*D2R,cg=Math.cos(gm),sg=Math.sin(gm),G=kind*D2R;
    const p=a*cg+b*sg,q=-a*sg+b*cg,qr=q*Math.cos(G),qi=q*Math.sin(G);
    return [p*cg-qr*sg,-qi*sg,p*sg+qr*cg,qi*cg];
  }
  function draw(){
    const al=+IN.value*D2R,gm=+AX.value*D2R;
    drawField(g,cv,out(),t,{scale:0.36,col:C("one"),extra:(cx,cy,R)=>{
      const ux=Math.cos(gm),uy=-Math.sin(gm);
      dash(g,[7,5]);line(g,cx-(R+14)*ux,cy-(R+14)*uy,cx+(R+14)*ux,cy+(R+14)*uy,C("phase"),2);dash(g);
      txt(g,"plate axis",cx+(R+16)*ux,cy+(R+16)*uy-10,C("phase"),9,"center","middle",500);
      const vx=Math.cos(al),vy=-Math.sin(al);
      g.globalAlpha=0.6;dash(g,[4,3]);line(g,cx-R*vx,cy-R*vy,cx+R*vx,cy+R*vy,C("zero"),2.4);dash(g);g.globalAlpha=1;
      txt(g,"in",cx+0.62*R*vx-12*vy,cy+0.62*R*vy+12*vx,C("zero"),9.5,"center","middle",600);
    }});
    txt(g,"dashed: going in · solid: coming out",cv._w/2,cv._h-8,C("muted"),8.5);
  }
  function upd(){
    kbtn.forEach((b,i)=>b.classList.toggle("on",kinds[i][1]===kind));
    $("wpInV").textContent=IN.value+"°";$("wpAxV").textContent=(+AX.value).toFixed(1)+"°";
    const a=Math.cos(+IN.value*D2R),b=Math.sin(+IN.value*D2R),o=tidy(out()),la=lineAngle(o);
    $("wpAmps").innerHTML='<span class="k">Going in</span><span class="z">a</span> = '+sgn(a)+' &nbsp; <span class="o">b</span> = '+sgn(b)+
      '<br><span class="k">Coming out</span><span class="z">a′</span> = '+cfmt(o[0],o[1])+' &nbsp; <span class="o">b′</span> = '+cfmt(o[2],o[3])+
      '<br><span class="k">Pattern</span>'+(la!==null?'a line at '+la.toFixed(1)+'°':(Math.abs(Math.hypot(o[0],o[1])-Math.hypot(o[2],o[3]))<2e-3&&Math.abs(o[2])<2e-3?'a circle (circular polarization)':'an ellipse'));
    draw();
  }
  IN.oninput=upd;AX.oninput=upd;redraws.push(draw);upd();
  if(!REDUCED)animWhenVisible(cv,dt=>{t+=dt*3;draw();});
})();

/* ================= 03 gate sandbox ================= */
(function(){
  const cv=$("gsSphere"),pc=$("gsPol"),pg=figureSetup(pc);
  const sph=Sphere(cv,{scale:0.31,pole0:"|0⟩ = H",pole1:"|1⟩ = V",side:"|+⟩",side2:"|−⟩",side3:"|+i⟩",side4:"|−i⟩"});
  let q=[1,0,0,0],log=["|0⟩"],anim=null,t=0;
  const STARTS={"|0⟩":[1,0,0,0],"|1⟩":[0,0,1,0],"|+⟩":[R2,0,R2,0],"|−⟩":[R2,0,-R2,0]};
  function paint(){
    const T=tidy(q),P0=T[0]*T[0]+T[1]*T[1];
    $("gsAmps").innerHTML='<span class="z">a</span> = '+cfmt(T[0],T[1])+' &nbsp; <span class="o">b</span> = '+cfmt(T[2],T[3])+
      '<br><span class="k">Check</span> |a|² + |b|² = '+f3(P0)+' + '+f3(1-P0)+' = 1';
    bars($("gsBars"),P0,1-P0);
    $("gsLog").innerHTML="<b>so far</b> &nbsp;"+log.join(" → ");
  }
  function drawPol(){drawField(pg,pc,tidy(q),t,{scale:0.36,col:C("phase")});}
  function apply(name){
    const G=GATES[name],from=blochOf(q);
    q=G.f(q);log.push(name);if(log.length>16)log=[log[0],"…"].concat(log.slice(-13));
    sph.ghost=from;sph.axis=G.axis;sph.axisT=1;paint();
    if(REDUCED){sph.r=blochOf(q);sph.draw();drawPol();return;}
    if(anim)cancelAnimationFrame(anim);
    const t0=performance.now(),dur=650,to=blochOf(q);
    (function f(now){const u=Math.min(1,(now-t0)/dur),e=u<0.5?2*u*u:1-2*(1-u)*(1-u);
      sph.r=u<1?rotAxis(from,G.axis,G.ang*e):to;sph.draw();if(u<1)anim=requestAnimationFrame(f);else anim=null;})(t0);
  }
  ["X","Z","H","S"].forEach(n=>{const b=document.createElement("button");b.className="btn gate";b.style.minWidth="54px";b.textContent=n;b.onclick=()=>apply(n);$("gsGates").appendChild(b);});
  Object.keys(STARTS).forEach(k=>{const b=document.createElement("button");b.className="btn gate ghost";b.textContent=k;
    b.onclick=()=>{q=STARTS[k].slice();log=[k];sph.ghost=null;sph.axisT=0;sph.r=blochOf(q);sph.draw();paint();drawPol();};$("gsStart").appendChild(b);});
  sph.r=blochOf(q);sph.draw();paint();drawPol();
  redraws.push(()=>{paint();drawPol();});
  if(!REDUCED)animWhenVisible(pc,dt=>{t+=dt*3;drawPol();});
})();

/* ================= 05 two waves ================= */
(function(){
  const cv=$("wvCv"),g=figureSetup(cv),P=$("wvP");
  function draw(){
    const ph=+P.value*D2R,A=frame(g,cv,{l:16,r:16,t:14,b:10}),rows=3,rh=A.h/rows,cyc=2.2;
    function wave(f,y0,amp,col,w,dsh,label){
      if(dsh)dash(g,dsh);g.strokeStyle=col;g.lineWidth=w;g.beginPath();
      for(let i=0;i<=240;i++){const x=A.l+A.w*i/240,u=cyc*2*Math.PI*i/240,y=y0-amp*f(u);i?g.lineTo(x,y):g.moveTo(x,y);}
      g.stroke();dash(g);
      if(label)axisText(g,label,A.l+4,y0-rh*0.42,"left","middle",col,9.5);
    }
    [0,1,2].forEach(k=>line(g,A.l,A.t+rh*k+rh/2,A.r,A.t+rh*k+rh/2,C("grid"),1));
    const a1=rh*0.2;
    wave(u=>Math.sin(u),A.t+rh*0.5,a1,C("zero"),2,null,"wave 1");
    wave(u=>Math.sin(u-ph),A.t+rh*1.5,a1,C("one"),2,null,"wave 2, behind by φ = "+P.value+"°");
    wave(u=>Math.sin(u),A.t+rh*2.5,a1,C("zero"),1,[3,3]);
    wave(u=>Math.sin(u-ph),A.t+rh*2.5,a1,C("one"),1,[3,3]);
    wave(u=>Math.sin(u)+Math.sin(u-ph),A.t+rh*2.5,a1,C("phase"),2.8,null,"sum");
  }
  function upd(){
    const ph=+P.value,amp=Math.abs(2*Math.cos(ph*D2R/2));
    $("wvPV").textContent=ph+"°";
    $("wvRead").innerHTML='<span class="k">Amplitude of the sum, in units of one wave</span>|2 cos('+(ph/2)+'°)| = <span class="p">'+amp.toFixed(3)+'</span>'+
      '<br><span class="k">Intensity, compared with one wave</span>× '+(amp*amp).toFixed(3)+
      '<br><span class="k">Fraction of the brightest, cos²(<span class="nocap">φ</span>/2)</span><span class="p">'+(amp*amp/4).toFixed(3)+'</span>';
    draw();
  }
  P.oninput=upd;redraws.push(draw);upd();
})();

/* ================= 06 the interferometer ================= */
(function(){
  const cv=$("mzCv"),g=figureSetup(cv),fr=$("mzFr"),gf=figureSetup(fr),P=$("mzP"),BL=$("mzBlock");
  let n=[0,0,0],flash=[0,0,0],last=null;
  const probs=()=>{const ph=+P.value*D2R;return BL.checked?[0.25,0.25,0.5]:[Math.pow(Math.cos(ph/2),2),Math.pow(Math.sin(ph/2),2),0];};
  let B1,MU,MD,B2,D0,D1,DL,BK;
  function place(){
    const n=cv._narrow,W=cv._w,l=n?66:150,r=n?W-96:430;
    B1=[l,238];MU=[l,92];MD=[r,238];B2=[r,92];D0=[n?W-28:574,92];D1=[r,26];BK=[n?l+27:222,92];DL=[n?(BK[0]+r-16)/2:290,92];
  }
  function splitter(x,y){g.save();g.translate(x,y);g.rotate(-Math.PI/4);g.fillStyle=C("surface");g.strokeStyle=C("rule-strong");g.lineWidth=1.2;
    g.fillRect(-17,-17,34,34);g.strokeRect(-17,-17,34,34);g.restore();line(g,x-17,y+17,x+17,y-17,C("phase"),2);}
  function mirror(x,y){g.lineCap="round";line(g,x-16,y+16,x+16,y-16,C("ink-2"),5);g.lineCap="butt";}
  function draw(){
    place();
    const nar=cv._narrow,blk=BL.checked,p=probs();
    clear(g,cv,C("bench"));
    const beam=(x1,y1,x2,y2,on)=>{if(on){g.globalAlpha=0.75;line(g,x1,y1,x2,y2,C("zero"),2.4);g.globalAlpha=1;}else{dash(g,[3,4]);line(g,x1,y1,x2,y2,C("rule-strong"),1.2);dash(g);}};
    beam(nar?6:30,B1[1],B1[0],B1[1],true);
    beam(B1[0],B1[1],MU[0],MU[1],true);beam(MU[0],MU[1],blk?BK[0]:B2[0],B2[1],true);if(blk)beam(BK[0],B2[1],B2[0],B2[1],false);
    beam(B1[0],B1[1],MD[0],MD[1],true);beam(MD[0],MD[1],B2[0],B2[1],true);
    beam(B2[0],B2[1],D0[0]-24,D0[1],p[0]>1e-3);beam(B2[0],B2[1],D1[0],D1[1]+16,p[1]>1e-3);
    splitter(B1[0],B1[1]);splitter(B2[0],B2[1]);mirror(MU[0],MU[1]);mirror(MD[0],MD[1]);
    txt(g,"photon in",nar?6:30,B1[1]+(nar?-20:18),C("muted"),9,"left");
    txt(g,"beam splitter 1",B1[0],B1[1]+34,C("muted"),9);
    if(nar)txt(g,"beam splitter 2",B2[0]+8,B2[1]-34,C("muted"),9,"left");else txt(g,"beam splitter 2",B2[0]-24,B2[1]-30,C("muted"),9,"right");
    txt(g,"upper path, 1",DL[0],MU[1]+(nar&&blk?47:28),C("faint"),9);txt(g,"lower path, 0",(B1[0]+MD[0])/2,B1[1]+18,C("faint"),9);
    /* delay */
    g.fillStyle=C("surface");g.strokeStyle=C("phase");g.lineWidth=1.5;rr(g,DL[0]-30,DL[1]-14,60,28,3);g.fill();g.stroke();
    txt(g,"φ = "+P.value+"°",DL[0],DL[1],C("phase"),10,"center","middle",600);
    if(blk){g.fillStyle=C("ink-2");g.fillRect(BK[0]-5,BK[1]-20,10,40);txt(g,"block",BK[0],BK[1]-30,C("ink-2"),9,"center","middle",600);
      txt(g,String(n[2]),BK[0],BK[1]+30,C("muted"),9.5,"center","middle",600);}
    /* detectors */
    [[D0,0,C("zero"),"D0"],[D1,1,C("one"),"D1"]].forEach(d=>{
      const [x,y]=d[0],f=flash[d[1]];
      g.fillStyle=f>0?hex(d[2],0.2+0.7*f):C("surface");g.strokeStyle=d[2];g.lineWidth=1.5;rr(g,x-24,y-16,48,32,4);g.fill();g.stroke();
      txt(g,d[3]+"  "+n[d[1]],x,y,f>0.5?C("bench"):d[2],n[d[1]]>999?8.4:10,"center","middle",600);
    });
    if(nar){txt(g,"P(D0)",D0[0],D0[1]+30,C("zero"),9.5);txt(g,(100*p[0]).toFixed(1)+"%",D0[0],D0[1]+46,C("zero"),9.5);}
    else txt(g,"P(D0) = "+(100*p[0]).toFixed(1)+"%",D0[0],D0[1]+30,C("zero"),9.5);
    txt(g,"P(D1) = "+(100*p[1]).toFixed(1)+"%",D1[0]+(nar?-34:34),D1[1],C("one"),9.5,nar?"right":"left");
  }
  function fringe(){
    const A=frame(gf,fr,{l:44,r:14,t:20,b:28}),ph=+P.value,blk=BL.checked;
    [0,0.5,1].forEach(v=>{line(gf,A.l,A.b-A.h*v,A.r,A.b-A.h*v,C("grid"),1);axisText(gf,Math.round(100*v)+"%",A.l-6,A.b-A.h*v,"right","middle",C("faint"),9);});
    [0,90,180,270,360].forEach(d=>axisText(gf,d+"°",A.l+A.w*d/360,A.b+12,"center","middle",C("faint"),9));
    function curve(f,col){gf.strokeStyle=col;gf.lineWidth=2;gf.beginPath();for(let i=0;i<=200;i++){const d=360*i/200,x=A.l+A.w*i/200,y=A.b-A.h*f(d);i?gf.lineTo(x,y):gf.moveTo(x,y);}gf.stroke();}
    if(blk){curve(()=>0.25,C("zero"));dash(gf,[5,4]);curve(()=>0.25,C("one"));dash(gf);}
    else{curve(d=>Math.pow(Math.cos(d*D2R/2),2),C("zero"));curve(d=>Math.pow(Math.sin(d*D2R/2),2),C("one"));}
    const xm=A.l+A.w*ph/360;dash(gf,[3,3]);line(gf,xm,A.t,xm,A.b,C("rule-strong"),1);dash(gf);
    axisText(gf,blk?"Upper path blocked · both detectors at 25% for every φ":"Probability of each detector against the delay φ",A.l,A.t-10,"left","middle",C("faint"),8.6);
    if(!blk){axisText(gf,"D0",A.l+A.w*0.5,A.b-15,"center","middle",C("zero"),9.5);axisText(gf,"D1",A.l+A.w*0.5,A.t+15,"center","middle",C("one"),9.5);}
  }
  function paint(){
    const p=probs(),tot=n[0]+n[1]+n[2];
    $("mzPV").textContent=P.value+"°";
    $("mzRead").innerHTML='<span class="k">Predicted, one photon</span>'+(BL.checked?'D0 <span class="z">0.250</span> · D1 <span class="o">0.250</span> · block 0.500':
        'P(D0) = cos²('+(+P.value/2)+'°) = <span class="z">'+f3(p[0])+'</span>')+
      (last!==null?'<br><span class="k">Last photon</span>'+(last===2?'hit the block':'clicked <span class="'+(last?'o':'z')+'">D'+last+'</span>'):'')+
      (tot?'<br><span class="k">Photons sent</span>'+tot:'');
    barRows($("mzBars"),[["D0",tot?n[0]/tot:0,C("zero")],["D1",tot?n[1]/tot:0,C("one")]].concat(BL.checked?[["block",tot?n[2]/tot:0,C("ink-2")]]:[]),64);
  }
  function send(k){const p=probs();for(let i=0;i<k;i++){const r=Math.random(),d=r<p[0]?0:r<p[0]+p[1]?1:2;n[d]++;last=d;}
    flash=[0,0,0];if(k===1)flash[last]=1;else{flash[0]=n[0]?1:0;flash[1]=n[1]?1:0;}paint();draw();}
  function reset(){n=[0,0,0];last=null;flash=[0,0,0];paint();draw();fringe();}
  $("mz1").onclick=()=>send(1);$("mz100").onclick=()=>send(100);$("mzReset").onclick=reset;
  P.oninput=reset;BL.onchange=reset;
  redraws.push(()=>{draw();fringe();});reset();
  if(!REDUCED)animWhenVisible(cv,dt=>{if(flash[0]+flash[1]>0){flash=flash.map(f=>Math.max(0,f-dt*1.6));draw();}});
})();

/* ================= 07 the interferometer on the sphere ================= */
(function(){
  const cv=$("psCv"),P=$("psP");
  const sph=Sphere(cv,{scale:0.31,pole0:"|0⟩ · D0",pole1:"|1⟩ · D1",side:"|+⟩",side2:"|−⟩",side3:"|+i⟩",side4:"|−i⟩"});
  let step=0,anim=null;
  const NAMES=["Start","After the first H","After the delay","After the second H"];
  function amps(k){const ph=+P.value*D2R;let q=[1,0,0,0];if(k>=1)q=GATES.H.f(q);if(k>=2)q=phaseB(q,ph);if(k>=3)q=GATES.H.f(q);return q;}
  const btns=NAMES.map((nm,k)=>{const b=document.createElement("button");b.className="btn";b.textContent=k?k+" · "+["","first H","delay φ","second H"][k]:"0 · start";
    b.onclick=()=>go(k);$("psSteps").appendChild(b);return b;});
  function paint(){
    const q=amps(step),T=q,P0=T[0]*T[0]+T[1]*T[1],ph=+P.value;
    btns.forEach((b,k)=>b.classList.toggle("on",k===step));
    $("psPV").textContent=ph+"°";$("psCap").textContent=NAMES[step];
    const lines=[
      'a = 1 &nbsp; b = 0',
      'a = (1 + 0)/√2 = 0.707 &nbsp; b = (1 − 0)/√2 = 0.707',
      'a = 0.707 &nbsp; b = 0.707 e<sup>iφ</sup> = '+cfmt(T[2],T[3]),
      'a = (1 + e<sup>iφ</sup>)/2 = '+cfmt(T[0],T[1])+'<br>b = (1 − e<sup>iφ</sup>)/2 = '+cfmt(T[2],T[3])];
    $("psAmps").innerHTML=lines[step]+'<br><span class="k">P(0) = |a|²</span><span class="z">'+f3(P0)+'</span>'+(step===3?' = cos²('+(ph/2)+'°)':'');
    bars($("psBars"),P0,1-P0);
  }
  function go(k){
    const from=blochOf(amps(step)),to=blochOf(amps(k));
    let axis=null,ang=0;
    if(k===step+1){if(k===2){axis=[0,0,1];ang=+P.value*D2R;}else{axis=GATES.H.axis;ang=Math.PI;}}
    step=k;paint();sph.ghost=k?from:null;sph.axis=axis;sph.axisT=axis?1:0;
    if(!axis||REDUCED){sph.r=to;sph.draw();return;}
    if(anim)cancelAnimationFrame(anim);
    const t0=performance.now(),dur=700;
    (function f(now){const u=Math.min(1,(now-t0)/dur),e=u<0.5?2*u*u:1-2*(1-u)*(1-u);
      sph.r=u<1?rotAxis(from,axis,ang*e):to;sph.draw();if(u<1)anim=requestAnimationFrame(f);else anim=null;})(t0);
  }
  P.oninput=()=>{paint();sph.ghost=null;sph.axisT=0;sph.r=blochOf(amps(step));sph.draw();};
  redraws.push(paint);go(0);
})();

/* ================= check-ups ================= */
const near=(v,x,tol)=>Math.abs(v-x)<=tol;
quizEngine([
  {id:"q1",sec:"5.2",type:"mc",q:"How is a wave plate different from a polarizer?",
   opts:[["A wave plate absorbs the part of the field across its axis","That is what a polarizer does. A wave plate absorbs nothing."],
         ["A wave plate delays the part across its axis and lets all the light through",null],
         ["A wave plate measures the polarization, so the state collapses","Nothing is absorbed or detected in a wave plate, so nothing is measured. The state changes smoothly, as a gate."],
         ["A wave plate bends the beam to a new direction","The beam goes straight through. Only the polarization changes."]],
   ans:1,
   sol:"A polarizer absorbs part of the light, which is a measurement. A wave plate only delays one part of the field relative to the other. All the light comes out, so it changes the state without measuring it. That is what a gate must do."},
  {id:"q2",sec:"5.2",type:"num",unit:"°",q:"Light polarized at 30° passes a half-wave plate with its axis horizontal. What is its polarization angle afterwards, in degrees?",
   ok:v=>near(v,-30,0.5)||near(v,150,0.5)||near(v,330,0.5),
   hint:v=>near(v,30,0.5)?"30° is the angle going in. The plate mirrors the polarization across its axis.":near(v,60,0.5)?"The mirror line is the horizontal axis, so the angle changes sign.":"A half-wave plate mirrors the polarization across its axis. Here the axis is horizontal.",
   sol:"Mirroring across the horizontal axis takes 30° to −30°. A polarization direction is a line, so −30° and 150° describe the same polarization. In amplitudes, cos 30°|0⟩ + sin 30°|1⟩ becomes cos 30°|0⟩ − sin 30°|1⟩, the Z gate."},
  {id:"q3",sec:"5.3",type:"num",unit:"",q:"Apply H to the state 0.8|0⟩ + 0.6|1⟩. What is the new amplitude a′? Give three decimals.",
   ok:v=>near(v,0.990,0.006),
   hint:v=>near(v,1.4,0.01)?"1.4 is a + b. The recipe divides by √2.":near(v,0.141,0.006)?"0.141 is b′ = (a − b)/√2. The question asks for a′ = (a + b)/√2.":"Use a′ = (a + b)/√2 with a = 0.8 and b = 0.6.",
   sol:"a′ = (0.8 + 0.6)/√2 = 1.4/1.414 = 0.990. Also b′ = (0.8 − 0.6)/√2 = 0.141. Check: 0.990² + 0.141² = 1."},
  {id:"q4",sec:"5.3",type:"mc",q:"Which gate turns |0⟩ into |1⟩?",
   opts:[["X",null],
         ["Z","Z changes the sign of b. For |0⟩, b = 0, so nothing changes."],
         ["H","H turns |0⟩ into |+⟩, an equal superposition, not into |1⟩."],
         ["S","S multiplies b by i. For |0⟩, b = 0, so nothing changes."]],
   ans:0,
   sol:"X swaps the amplitudes, so a = 1, b = 0 becomes a = 0, b = 1, which is |1⟩. On the sphere it is a half turn about the x axis, which carries the north pole to the south pole."},
  {id:"q5",sec:"5.3",type:"mc",q:"Apply S twice to |+⟩. Which state comes out?",
   opts:[["|+⟩, since S twice is a full turn","S is a quarter turn. Twice is a half turn about z, not a full turn."],
         ["|−⟩",null],
         ["|+i⟩","That is after one S."],
         ["|1⟩","S only turns the point around the vertical axis, so the height and P(0) never change."]],
   ans:1,
   sol:"Each S multiplies b by i. Twice multiplies it by i × i = −1, which is the Z gate. So (|0⟩ + |1⟩)/√2 becomes (|0⟩ − |1⟩)/√2 = |−⟩. On the sphere, two quarter turns about z take |+⟩ halfway around the equator."},
  {id:"q6",sec:"5.4",type:"mc",q:"Apply H to |−⟩. What do you get?",
   opts:[["|0⟩","That is H on |+⟩. With |−⟩ the minus sign makes the |0⟩ contributions cancel."],
         ["|1⟩",null],
         ["|+⟩","H turns |0⟩ into |+⟩. Here the input is |−⟩."],
         ["An equal mix, P(0) = P(1) = ½","The contributions do not just mix. One pair cancels and the other adds up."]],
   ans:1,
   sol:"For |−⟩, a = 0.707 and b = −0.707. Then a′ = (0.707 − 0.707)/√2 = 0 and b′ = (0.707 + 0.707)/√2 = 1. The result is |1⟩, as in Example 5.6."},
  {id:"q7",sec:"5.4",type:"num",unit:"%",q:"Start with |0⟩ and apply H three times. What is P(1), in percent?",
   ok:v=>near(v,50,0.6),near:v=>near(v,0.5,0.005),nearMsg:"That is the right value as a fraction. As a percentage it is 50%.",
   hint:v=>near(v,0,0.5)?"Two H's undo each other, but there is a third one.":near(v,100,0.5)?"Three H's do not give X. Two of them cancel, which leaves one H.":"Pair up the first two H's. They undo each other.",
   sol:"The first two H's undo each other and give back |0⟩. The third H turns |0⟩ into |+⟩, so P(1) = ½, which is 50%."},
  {id:"q8",sec:"5.5",type:"num",unit:"",q:"Two equal waves, each of amplitude 1, have a phase difference of 90°. What is the amplitude of their sum? Give two decimals.",
   ok:v=>near(v,1.414,0.01),
   hint:v=>near(v,2,0.01)?"2 is the amplitude when the waves are in step, φ = 0.":near(v,0,0.01)?"0 is for opposite waves, φ = 180°.":near(v,2,0.2)||near(v,1,0.05)?"Use 2 cos(φ/2) with φ = 90°.":"The sum has amplitude 2 cos(φ/2).",
   sol:"2 cos(90°/2) = 2 cos 45° = 2 × 0.707 = 1.41, which is √2. The intensity is then 2, twice that of one wave and half of the brightest possible, 4."},
  {id:"q9",sec:"5.5",type:"mc",q:"Two loudspeakers play the same steady tone. At one spot in the room the sound is almost silent. What explains it?",
   opts:[["At that spot the two waves arrive about half a cycle apart and cancel",null],
         ["One of the speakers has stopped","Both still play. Move a little and the sound comes back."],
         ["The two waves used up each other's energy","The energy is not lost. It shows up at other spots, where the waves arrive in step and the sound is louder."],
         ["Sound cannot interfere, only light can","Every kind of wave interferes. Sound, water and light all add in the same way."]],
   ans:0,
   sol:"The two waves travel different distances to that spot. If the difference is about half a wavelength, the phase difference is about 180° and the sum is close to zero. That is destructive interference. Where the difference is a whole wavelength, the sound is louder than either speaker alone."},
  {id:"q10",sec:"5.6",type:"num",unit:"%",q:"In the interferometer the delay is φ = 90°. What is the probability, in percent, that a photon reaches D0?",
   ok:v=>near(v,50,0.6),near:v=>near(v,0.5,0.005),nearMsg:"That is the right value as a fraction. As a percentage it is 50%.",
   hint:v=>near(v,0,0.5)?"0% would be φ = 180°.":near(v,100,0.5)?"100% would be φ = 0.":"Use P(D0) = cos²(φ/2).",
   sol:"P(D0) = cos²(45°) = 0.5, so 50%. The other half go to D1."},
  {id:"q11",sec:"5.6",type:"mc",q:"The upper path is blocked, and you slowly change φ. What happens to the share of photons that reach D0?",
   opts:[["It stays at about one quarter of the photons sent",null],
         ["It follows cos²(φ/2) as before","With one path blocked there is only one contribution at each detector, so nothing can cancel or reinforce."],
         ["It drops to zero","Photons on the lower path still reach both detectors."],
         ["It goes up, since the block removes the cancelling path","Cancelling needs two contributions. With only one path open there is neither cancelling nor reinforcing."]],
   ans:0,
   sol:"Half the photons hit the block. The other half reach the second beam splitter along the lower path alone and go to each detector with probability ½. So each detector gets one quarter, whatever φ is. The interference is gone."},
  {id:"q12",sec:"5.7",type:"mc",q:"In the interferometer, what is P(0) right after the delay, before the second H?",
   opts:[["cos²(φ/2)","That is after the second H. The delay only turns the point around the equator."],
         ["½, for every φ",null],
         ["1","After the first H the point is on the equator, not at the pole."],
         ["It depends on φ in some other way","A turn about the vertical axis never changes the height, and P(0) depends only on the height."]],
   ans:1,
   sol:"The first H puts the point on the equator, where P(0) = ½. The delay is a turn about the vertical axis, which keeps the point on the equator. So P(0) stays ½ whatever φ is. Only the second H turns the phase into height."},
  {id:"q13",sec:"5.7",type:"num",unit:"%",q:"Set φ = 120° in the sphere bench. What is P(0) after the second H, in percent?",
   ok:v=>near(v,25,0.6),near:v=>near(v,0.25,0.005),nearMsg:"That is the right value as a fraction. As a percentage it is 25%.",
   hint:v=>near(v,75,0.6)?"75% is P(1). Check which one is cos²(φ/2).":near(v,50,0.6)?"50% is before the second H.":"Use P(0) = cos²(φ/2) = (1 + cos φ)/2.",
   sol:"cos²(60°) = 0.25, or (1 + cos 120°)/2 = (1 − 0.5)/2 = 0.25. So 25%."}
],"fy2-quiz-v1");

tocBuild();
})();
