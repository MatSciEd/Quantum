(function(){
"use strict";
const {Sphere,bars,frame,axisText,quizEngine,tocBuild,C,redraws,hex,clear,line,dash,D2R,R2D,REDUCED}=QC;
const $=id=>document.getElementById(id);
const f3=v=>(Math.abs(v)<5e-4?0:v).toFixed(3);
const sgn=v=>(v<-5e-4?"−":"")+Math.abs(v).toFixed(3);
function vecOf(thDeg,phDeg){const T=thDeg*D2R,P=(phDeg||0)*D2R;return [Math.sin(T)*Math.cos(P),Math.sin(T)*Math.sin(P),Math.cos(T)];}
/* bars with any labels: rows of [label, value 0..1, color] */
function barRows(el,rows,labW){
  el.innerHTML=rows.map(r=>'<div class="pb"'+(labW?' style="grid-template-columns:'+labW+'px minmax(0,1fr) 52px"':'')+'><span class="lbl">'+r[0]+
    '</span><span class="track"><span class="fill" style="width:'+(Math.max(0,Math.min(1,r[1]))*100).toFixed(1)+'%;background:'+r[2]+
    '"></span></span><span class="val">'+(r[1]*100).toFixed(1)+'%</span></div>').join("");
}
/* a canvas arrow */
function arrowLine(g,x1,y1,x2,y2,col,w){
  const L=Math.hypot(x2-x1,y2-y1);g.strokeStyle=col;g.fillStyle=col;g.lineWidth=w||2;g.lineCap="round";
  if(L<3){g.beginPath();g.arc(x1,y1,2.5,0,7);g.fill();g.lineCap="butt";return;}
  const a=Math.atan2(y2-y1,x2-x1),hl=Math.min(10,L*0.45),hw=0.42;
  g.beginPath();g.moveTo(x1,y1);g.lineTo(x2-hl*0.7*Math.cos(a),y2-hl*0.7*Math.sin(a));g.stroke();g.lineCap="butt";
  g.beginPath();g.moveTo(x2,y2);g.lineTo(x2-hl*Math.cos(a-hw),y2-hl*Math.sin(a-hw));g.lineTo(x2-hl*Math.cos(a+hw),y2-hl*Math.sin(a+hw));g.closePath();g.fill();
}
/* run an animation loop only while the element is on screen */
function animWhenVisible(el,step){
  let vis=false,raf=0,last=0;
  function loop(t){if(!vis){raf=0;return;}const dt=last?Math.min(0.05,(t-last)/1000):0;last=t;step(dt);raf=requestAnimationFrame(loop);}
  if(!("IntersectionObserver" in window)){vis=true;raf=requestAnimationFrame(loop);return;}
  new IntersectionObserver(es=>es.forEach(e=>{vis=e.isIntersecting;if(vis&&!raf){last=0;raf=requestAnimationFrame(loop);}})).observe(el);
}
function txt(g,s,x,y,col,size,align,base,weight){labelFont(g,size||9.5,weight||400);g.fillStyle=col||C("muted");g.textAlign=align||"center";g.textBaseline=base||"middle";g.fillText(s,x,y);}

/* ================= hero ================= */
(function(){
  const cv=$("heroSphere");
  const sph=Sphere(cv,{showPhase:false,scale:0.33,noSide:true});
  let t=0.4,spin=true;
  cv.addEventListener("pointerdown",()=>{spin=false;});
  if(REDUCED){sph.r=vecOf(55,40);sph.draw();return;}
  sph.r=vecOf(60,14);sph.draw();
  animWhenVisible(cv,()=>{if(spin)sph.az=-0.72+Math.sin(t*0.12)*0.5;t+=0.016;sph.r=vecOf(60+18*Math.sin(t*0.4),t*35);sph.draw();});
})();

/* ================= 02 weighted coin ================= */
(function(){
  const P=$("cnP"),cv=$("cnChart"),g=figureSetup(cv);
  let fr=[],heads=0,last=[];
  const p=()=>+P.value/100;
  function flip(n){
    const q=p();
    for(let i=0;i<n;i++){const h=Math.random()<q;if(h)heads++;fr.push(heads/(fr.length+1));last.push(h?1:0);}
    if(last.length>40)last=last.slice(-40);
    paint();
  }
  function reset(){fr=[];heads=0;last=[];paint();}
  function paint(){
    const q=p(),N=fr.length;
    $("cnPV").textContent=q.toFixed(2);
    const f=frame(g,cv,{l:60,r:14,t:14,b:38});
    const nmax=Math.max(1000,Math.pow(10,Math.ceil(Math.log10(Math.max(N,1))))),L=Math.log10(nmax);
    const X=n=>f.l+f.w*Math.log10(n)/L,Y=v=>f.b-f.h*v;
    [0,0.25,0.5,0.75,1].forEach(v=>{line(g,f.l,Y(v),f.r,Y(v),C("grid"),1);axisText(g,v.toFixed(2),f.l-6,Y(v),"right","middle");});
    for(let k=0;k<=L;k++){const x=X(Math.pow(10,k));line(g,x,f.t,x,f.b,C("grid"),1);axisText(g,Math.pow(10,k).toLocaleString(),x,f.b+11,"center","middle");}
    axisText(g,"number of flips N  (each grid step is ×10)",(f.l+f.r)/2,f.b+27,"center","middle");
    g.save();g.translate(12,(f.t+f.b)/2);g.rotate(-Math.PI/2);axisText(g,"fraction heads",0,0,"center","middle");g.restore();
    /* the band p ± spread of the fraction, √(p(1−p)/N) */
    g.beginPath();
    const ks=[];for(let i=0;i<=120;i++)ks.push(Math.pow(10,L*i/120));
    ks.forEach((n,i)=>{const s=Math.sqrt(q*(1-q)/n),y=Y(Math.min(1,q+s));i?g.lineTo(X(n),y):g.moveTo(X(n),y);});
    ks.slice().reverse().forEach(n=>{const s=Math.sqrt(q*(1-q)/n);g.lineTo(X(n),Y(Math.max(0,q-s)));});
    g.closePath();g.fillStyle=hex(C("zero"),0.13);g.fill();
    dash(g,[6,5]);line(g,f.l,Y(q),f.r,Y(q),C("zero"),1.6);dash(g);
    axisText(g,"p = "+q.toFixed(2),f.r-4,Y(q)+(q>0.85?11:-10),"right","middle",C("zero"),9.5);
    if(N){
      const idx=[];let i=0;while(i<N){idx.push(i);i+=Math.max(1,Math.floor(i/250));}
      if(idx[idx.length-1]!==N-1)idx.push(N-1);
      g.strokeStyle=C("one");g.lineWidth=1.8;g.beginPath();
      idx.forEach((j,k)=>{const x=X(j+1),y=Y(fr[j]);k?g.lineTo(x,y):g.moveTo(x,y);});g.stroke();
      g.fillStyle=C("one");g.beginPath();g.arc(X(N),Y(fr[N-1]),3.5,0,7);g.fill();
    }else axisText(g,"no flips yet",(f.l+f.r)/2,(f.t+f.b)/2,"center","middle",C("faint"),10);
    const ex=N*q,sp=Math.sqrt(N*q*(1-q));
    $("cnRead").innerHTML=N?
      '<span class="k">Flips so far</span>N = '+N.toLocaleString()+', heads = '+heads.toLocaleString()+
      '<br><span class="k">Fraction of heads</span><span class="o">'+(heads/N).toFixed(3)+'</span> &nbsp;(p = '+q.toFixed(2)+')'+
      '<br><span class="k">Expected heads N × p, ± spread</span>'+ex.toFixed(1)+' ± '+sp.toFixed(1):
      '<span class="k">Flips so far</span>none. Press a button to flip.';
    $("cnRow").innerHTML=last.map(r=>'<span class="coin '+(r?"z":"o")+'">'+(r?"H":"T")+'</span>').join("");
  }
  $("cn1").onclick=()=>flip(1);$("cn10").onclick=()=>flip(10);$("cn100").onclick=()=>flip(100);$("cn1000").onclick=()=>flip(1000);
  $("cnReset").onclick=reset;P.oninput=reset;
  redraws.push(paint);paint();
})();

/* ================= 03a two polarizers over a lamp, Figure 4.2 ================= */
(function(){
  const cl=$("pzLamp"),cf=$("pzField"),A=$("pzA");if(!cl||!cf||!A)return;
  const gl=figureSetup(cl),gf=figureSetup(cf),LAMP="#fff4cc",r=62,ya=112,xa=118,xb=182;
  let t=0,spin=false,drag=false,ang=+A.value;
  function rrect(g,x,y,w,h,q){g.beginPath();g.moveTo(x+q,y);g.arcTo(x+w,y,x+w,y+h,q);g.arcTo(x+w,y+h,x,y+h,q);g.arcTo(x,y+h,x,y,q);g.arcTo(x,y,x+w,y,q);g.closePath();}
  /* lines on a filter run along its axis, measured from vertical */
  function hatch(cx,deg){const a=deg*D2R,ux=Math.sin(a),uy=-Math.cos(a),vx=-uy,vy=ux;
    gl.save();gl.beginPath();gl.arc(cx,ya,r,0,7);gl.clip();gl.strokeStyle="rgba(0,0,0,.35)";gl.lineWidth=1;
    for(let k=-8;k<=8;k++){const ox=cx+k*8*vx,oy=ya+k*8*vy;gl.beginPath();gl.moveTo(ox-90*ux,oy-90*uy);gl.lineTo(ox+90*ux,oy+90*uy);gl.stroke();}
    gl.restore();}
  function lamp(){
    const al=ang,c=Math.cos(al*D2R),b=0.5*c*c;
    clear(gl,cl,null);
    rrect(gl,12,20,276,184,8);gl.fillStyle=LAMP;gl.fill();gl.strokeStyle=C("rule-strong");gl.lineWidth=1;gl.stroke();
    /* one filter alone passes half of the lamp's light */
    [xa,xb].forEach(x=>{gl.fillStyle="rgba(0,0,0,.5)";gl.beginPath();gl.arc(x,ya,r,0,7);gl.fill();});
    /* the overlap passes half times cos^2 of the angle between the axes */
    gl.save();gl.beginPath();gl.arc(xa,ya,r,0,7);gl.clip();
    gl.fillStyle=LAMP;gl.beginPath();gl.arc(xb,ya,r,0,7);gl.fill();
    gl.fillStyle="rgba(0,0,0,"+(1-b).toFixed(3)+")";gl.beginPath();gl.arc(xb,ya,r,0,7);gl.fill();gl.restore();
    hatch(xa,0);hatch(xb,al);
    [xa,xb].forEach(x=>{gl.strokeStyle="#444";gl.lineWidth=1.2;gl.beginPath();gl.arc(x,ya,r,0,7);gl.stroke();});
    const a=al*D2R;
    gl.fillStyle=C("phase");gl.beginPath();gl.arc(xb+(r+1)*Math.sin(a),ya-(r+1)*Math.cos(a),6.5,0,7);gl.fill();
    txt(gl,"first, fixed",78,218,C("muted"),9.5);txt(gl,"second, turns",224,218,C("phase"),9.5,"center","middle",500);
  }
  function field(){
    const al=ang,a=al*D2R,cx=150,cy=118,E=78,s=REDUCED?1:Math.cos(t);
    const ux=Math.sin(a),uy=-Math.cos(a),vx=-Math.cos(a),vy=-Math.sin(a),pa=E*Math.cos(a),pc=E*Math.sin(a);
    clear(gf,cf,null);
    dash(gf,[6,4]);line(gf,cx-104*ux,cy-104*uy,cx+104*ux,cy+104*uy,C("phase"),1.6);dash(gf);
    txt(gf,"axis",cx+112*ux,cy+112*uy,C("phase"),9.5,"center","middle",500);
    /* the field that leaves the first filter: its full swing, faint, and its value now */
    gf.globalAlpha=0.16;line(gf,cx,cy-E,cx,cy+E,C("ink-2"),7);gf.globalAlpha=1;
    /* the full swing of each part, faint, so the split shows at every moment */
    gf.globalAlpha=0.25;line(gf,cx-pa*ux,cy-pa*uy,cx+pa*ux,cy+pa*uy,C("zero"),7);line(gf,cx-pc*vx,cy-pc*vy,cx+pc*vx,cy+pc*vy,C("muted"),5);gf.globalAlpha=1;
    gf.globalAlpha=0.45;arrowLine(gf,cx,cy,cx,cy-E*s,C("ink-2"),5);gf.globalAlpha=1;
    if(Math.abs(pa)>2&&Math.abs(pc)>2){dash(gf,[3,3]);
      line(gf,cx,cy-E*s,cx+pa*s*ux,cy+pa*s*uy,C("muted"),1);line(gf,cx,cy-E*s,cx+pc*s*vx,cy+pc*s*vy,C("muted"),1);dash(gf);}
    if(Math.abs(pc)>2){dash(gf,[5,3]);arrowLine(gf,cx,cy,cx+pc*s*vx,cy+pc*s*vy,C("muted"),2.4);dash(gf);
      txt(gf,"absorbed",cx+(pc+22)*vx,cy+(pc+12)*vy,C("muted"),9.5);}
    if(Math.abs(pa)>2){arrowLine(gf,cx,cy,cx+pa*s*ux,cy+pa*s*uy,C("zero"),3.4);
      const k=pa>0?1:-1;txt(gf,"passes",cx+(pa+k*24)*ux,cy+(pa+k*12)*uy,C("zero"),9.5,"center","middle",600);}
    else txt(gf,"nothing passes",cx,cy+E+14,C("zero"),9.5,"center","middle",600);
    gf.fillStyle=C("ink-2");gf.beginPath();gf.arc(cx,cy,2.5,0,7);gf.fill();
  }
  function upd(){
    const al=ang,c=Math.cos(al*D2R);
    A.value=Math.round(al);$("pzAV").textContent=Math.round(al)+"°";
    $("pzRead").innerHTML='<span class="k">Field that passes the second filter</span><span class="z">'+Math.round(100*Math.abs(c))+'%</span> of the field that reaches it'+
      '<br><span class="k">Light in the overlap</span><span class="z">'+Math.round(100*c*c)+'%</span> of the light through one filter';
    lamp();field();
  }
  function fromPointer(e){const b=cl.getBoundingClientRect(),x=(e.clientX-b.left)*cl._w/b.width,y=(e.clientY-b.top)*cl._h/b.height;return [x,y];}
  cl.addEventListener("pointerdown",e=>{const [x,y]=fromPointer(e);if(Math.hypot(x-xb,y-ya)<r+14){drag=true;spin=false;cl.setPointerCapture(e.pointerId);cl.style.cursor="grabbing";}});
  cl.addEventListener("pointermove",e=>{if(!drag)return;const [x,y]=fromPointer(e);
    let d=Math.atan2(x-xb,-(y-ya))*R2D;d=((d%180)+180)%180;ang=d;upd();});
  const stop=()=>{drag=false;cl.style.cursor="grab";};
  cl.addEventListener("pointerup",stop);cl.addEventListener("pointercancel",stop);
  A.oninput=()=>{spin=false;ang=+A.value;upd();};
  document.querySelectorAll("[data-pz]").forEach(bt=>bt.onclick=()=>{spin=false;ang=+bt.dataset.pz;upd();});
  $("pzSpin").onclick=()=>{spin=!spin;};
  redraws.push(()=>{lamp();field();});upd();
  animWhenVisible(cf,dt=>{if(!REDUCED)t+=dt*2.4;
    if(spin){ang=(ang+dt*20)%180;upd();}else if(!REDUCED)field();});
})();

/* ================= 03 the polarizer ================= */
(function(){
  const cv=$("plCv"),g=figureSetup(cv),A=$("plA");let t=0;
  function draw(){
    const a=+A.value*D2R,W=cv._w,H=cv._h,cx=W/2,cy=H/2,R=W*0.40;
    clear(g,cv,null);
    g.fillStyle=hex(C("phase"),0.07);g.beginPath();g.arc(cx,cy,R,0,7);g.fill();
    g.strokeStyle=hex(C("phase"),0.55);g.lineWidth=1.4;g.beginPath();g.arc(cx,cy,R,0,7);g.stroke();
    const ux=Math.cos(a),uy=-Math.sin(a),vx=-uy,vy=ux;
    for(let k=-4;k<=4;k++){const off=k*R*0.2,half=Math.sqrt(Math.max(R*R-off*off,0))*0.96;
      line(g,cx+off*vx-half*ux,cy+off*vy-half*uy,cx+off*vx+half*ux,cy+off*vy+half*uy,hex(C("phase"),k===0?0.85:0.22),k===0?1.8:1);}
    txt(g,"axis",cx+(R+13)*ux,cy+(R+13)*uy,C("phase"),9.5,"center","middle",500);
    dash(g,[3,4]);line(g,cx-R,cy,cx+R,cy,C("rule-strong"),1);dash(g);
    const E=R*0.86,s=REDUCED?1:Math.cos(t),T=E*Math.cos(a);
    /* the full swing of the incoming field, and its current value */
    g.globalAlpha=0.22;line(g,cx-E,cy,cx+E,cy,C("ink-2"),6);g.globalAlpha=1;
    arrowLine(g,cx,cy,cx+E*s,cy,C("ink-2"),2.4);
    /* projection of the field's tip onto the axis */
    dash(g,[3,3]);line(g,cx+E,cy,cx+T*ux,cy+T*uy,C("muted"),1);dash(g);
    g.globalAlpha=0.28;line(g,cx-T*ux,cy-T*uy,cx+T*ux,cy+T*uy,C("zero"),7);g.globalAlpha=1;
    arrowLine(g,cx,cy,cx+T*s*ux,cy+T*s*uy,C("zero"),3.2);
    /* angle */
    g.strokeStyle=C("phase");g.lineWidth=1.6;g.beginPath();g.arc(cx,cy,30,-a,0,false);g.stroke();
    txt(g,"α",cx+42*Math.cos(a/2),cy-42*Math.sin(a/2),C("phase"),11,"center","middle",600);
    txt(g,"E (incoming)",cx+E,cy+14,C("ink-2"),9,"right","top");
    txt(g,"the part along the axis",8,H-10,C("zero"),9,"left","middle",500);
  }
  function upd(){
    const al=+A.value,c=Math.cos(al*D2R),I=c*c;
    $("plAV").textContent=al+"°";
    $("plPct").innerHTML=(100*I).toFixed(1)+"%<small>of the intensity gets through</small>";
    $("plRead").innerHTML='<span class="k">Part of the field along the axis</span>E cos α = <span class="z">'+sgn(c)+'</span> E'+
      '<br><span class="k">Fraction of the intensity</span>cos²α = ('+sgn(c)+')² = <span class="z">'+f3(I)+'</span>';
    draw();
  }
  A.oninput=upd;redraws.push(draw);upd();
  if(!REDUCED)animWhenVisible(cv,dt=>{t+=dt*2.4;draw();});
})();

/* ================= 04 single photons ================= */
(function(){
  const cv=$("phCv"),g=figureSetup(cv),A=$("phA");
  let sent=0,passed=0,absorbed=0,queue=0,flying=[],flashes=[],spawnT=0;
  let XS,XP,XD,Y,SPEED;
  function place(){const n=cv._narrow,W=cv._w;XS=n?30:60;XP=n?W*0.52:330;XD=n?W-28:585;Y=n?148:112;SPEED=n?220:430;}
  const prob=()=>Math.pow(Math.cos(+A.value*D2R),2);
  function reset(){sent=passed=absorbed=queue=0;flying=[];flashes=[];paint();draw();}
  function addInstant(n){const q=prob();for(let i=0;i<n;i++){sent++;if(Math.random()<q)passed++;else absorbed++;}}
  function send(n){
    if(REDUCED){addInstant(n);paint();draw();return;}
    if(n>=1000){addInstant(n-60);paint();queue+=60;}else queue+=n;
  }
  function spawn(){sent++;flying.push({x:XS+18,pass:Math.random()<prob()});}
  function step(dt){
    if(queue>0){spawnT-=dt;const per=queue>40?3:queue>5?1:1;
      if(spawnT<=0){for(let k=0;k<per&&queue>0;k++){spawn();queue--;}spawnT=queue>40?0.015:queue>5?0.045:0.3;}}
    flying.forEach(p=>{
      const nx=p.x+SPEED*dt;
      if(!p.pass&&p.x<XP-6&&nx>=XP-6){p.dead=true;absorbed++;flashes.push({x:XP,c:"one",t:0.45});}
      else if(p.pass&&nx>=XD-22){p.dead=true;passed++;flashes.push({x:XD,c:"zero",t:0.45});}
      p.x=nx;
    });
    const before=flying.length;flying=flying.filter(p=>!p.dead);
    flashes.forEach(f=>f.t-=dt);flashes=flashes.filter(f=>f.t>0);
    if(before!==flying.length)paint();
    draw();
  }
  function draw(){
    place();
    const W=cv._w,al=+A.value*D2R;
    clear(g,cv,C("bench"));
    dash(g,[2,5]);line(g,XS,Y,XD-22,Y,C("rule-strong"),1);dash(g);
    /* source */
    g.fillStyle=C("surface");g.strokeStyle=C("rule-strong");g.lineWidth=1.2;g.beginPath();g.rect(XS-26,Y-18,44,36);g.fill();g.stroke();
    txt(g,"source",XS-4,Y+32,C("muted"),9);
    /* polarizer slab */
    g.fillStyle=hex(C("phase"),0.16);g.fillRect(XP-6,Y-44,12,88);g.strokeStyle=hex(C("phase"),0.7);g.strokeRect(XP-6,Y-44,12,88);
    txt(g,"polarizer",XP,Y+58,C("phase"),9,"center","middle",500);
    /* detector */
    const fl=flashes.filter(f=>f.c==="zero").reduce((m,f)=>Math.max(m,f.t),0);
    g.fillStyle=fl?hex(C("zero"),0.25+fl):C("surface");g.strokeStyle=C("zero");g.lineWidth=1.4;g.beginPath();g.rect(XD-22,Y-22,44,44);g.fill();g.stroke();
    txt(g,"detector",XD,Y+36,C("muted"),9);
    txt(g,String(passed),XD,Y,C("zero"),11,"center","middle",600);
    flashes.filter(f=>f.c==="one").forEach(f=>{g.fillStyle=hex(C("one"),f.t*1.6);g.beginPath();g.arc(XP,Y,6+20*(0.45-f.t),0,7);g.fill();});
    /* inset: seen along the beam */
    const ix=cv._narrow?36:118,iy=cv._narrow?54:40,ir=26;
    g.fillStyle=C("surface");g.beginPath();g.arc(ix,iy,ir,0,7);g.fill();g.strokeStyle=C("rule-strong");g.lineWidth=1;g.stroke();
    line(g,ix-ir,iy,ix+ir,iy,C("phase"),2);
    arrowLine(g,ix-ir*0.85*Math.cos(al),iy+ir*0.85*Math.sin(al),ix+ir*0.85*Math.cos(al),iy-ir*0.85*Math.sin(al),C("zero"),2);
    txt(g,"seen along the beam",ix+ir+10,iy-9,C("muted"),9,"left");
    txt(g,"axis: horizontal line",ix+ir+10,iy+5,C("phase"),9,"left");
    txt(g,"photon: arrow at α = "+A.value+"°",ix+ir+10,iy+19,C("zero"),9,"left");
    /* photons */
    flying.forEach(p=>{g.fillStyle=C("zero");g.beginPath();g.arc(p.x,Y,4.6,0,7);g.fill();});
    txt(g,"sent "+sent+" · passed "+passed+" · absorbed "+absorbed,W-8,12,C("muted"),9,"right");
  }
  function paint(){
    const q=prob(),done=passed+absorbed;
    $("phAV").textContent=A.value+"°";
    const sp=done?Math.sqrt(q*(1-q)/done):0;
    $("phRead").innerHTML='<span class="k">Predicted, one photon</span>P(pass) = cos²'+A.value+'° = <span class="z">'+f3(q)+'</span>'+
      (done?'<br><span class="k">Fraction that passed</span><span class="z">'+(passed/done).toFixed(3)+'</span> of '+done+' &nbsp;(expected '+q.toFixed(3)+' ± '+sp.toFixed(3)+')':
       '<br><span class="k">Fraction that passed</span>no photons yet');
    barRows($("phBars"),[["passed",done?passed/done:0,C("zero")],["absorbed",done?absorbed/done:0,C("one")]],76);
  }
  $("ph1").onclick=()=>send(1);$("ph100").onclick=()=>send(100);$("ph1000").onclick=()=>send(1000);
  $("phReset").onclick=reset;A.oninput=reset;
  redraws.push(()=>{paint();draw();});paint();draw();
  if(!REDUCED)animWhenVisible(cv,step);
})();

/* ================= 05 the state vector ================= */
(function(){
  const cv=$("svCv"),g=figureSetup(cv),A=$("svA");
  let mode="prep",out=null,shown=null,anim=null,repeats=0;
  const W=()=>cv._w,cx=()=>W()*0.5,cy=()=>cv._h*0.68,R=()=>W()*0.40;
  function target(){return mode==="prep"?+A.value:(out===1?90:(+A.value>90?180:0));}
  function draw(){
    const ang=(shown===null?target():shown)*D2R,x0=cx(),y0=cy(),r=R();
    clear(g,cv,null);
    g.strokeStyle=C("grid");g.lineWidth=1.2;g.beginPath();g.arc(x0,y0,r,Math.PI,0);g.stroke();
    txt(g,"radius 1",x0-r*0.72,y0-r*0.72-8,C("faint"),8.5,"right","middle");
    arrowLine(g,x0-r-6,y0,x0+r+14,y0,C("rule-strong"),1.2);arrowLine(g,x0,y0+28,x0,y0-r-14,C("rule-strong"),1.2);
    txt(g,"|0⟩",x0+r+16,y0+12,C("zero"),10.5,"right","top",600);
    txt(g,"|1⟩",x0+8,y0-r-12,C("one"),10.5,"left","middle",600);
    if(mode!=="prep"){const p=+A.value*D2R;g.globalAlpha=0.3;arrowLine(g,x0,y0,x0+r*Math.cos(p),y0-r*Math.sin(p),C("muted"),2);g.globalAlpha=1;}
    const a=Math.cos(ang),b=Math.sin(ang),tx=x0+r*a,ty=y0-r*b;
    dash(g,[4,3]);line(g,tx,ty,tx,y0,C("zero"),1.2);line(g,tx,ty,x0,ty,C("one"),1.2);dash(g);
    g.lineCap="round";line(g,x0,y0,tx,y0,C("zero"),6);line(g,x0,y0,x0,ty,C("one"),6);g.lineCap="butt";
    arrowLine(g,x0,y0,tx,ty,C("phase"),3);
    if(Math.abs(a)>0.08)txt(g,"a = "+sgn(a).replace(/0+$/,"").replace(/\.$/,""),(x0+tx)/2,y0+16,C("zero"),9.5,"center","middle",600);
    if(Math.abs(b)>0.08)txt(g,"b = "+sgn(b).replace(/0+$/,"").replace(/\.$/,""),x0+(a<0?8:-8),(y0+ty)/2,C("one"),9.5,a<0?"left":"right","middle",600);
    if(mode==="prep"&&ang>0.05){g.strokeStyle=C("phase");g.lineWidth=1.5;g.beginPath();g.arc(x0,y0,28,-ang,0);g.stroke();
      txt(g,"α",x0+40*Math.cos(ang/2),y0-40*Math.sin(ang/2),C("phase"),10.5,"center","middle",600);}
  }
  function upd(){
    const al=+A.value,ang=target()*D2R,a=Math.cos(ang),b=Math.sin(ang),P0=a*a;
    $("svAV").textContent=al+"°";
    if(mode==="prep"){
      $("svAmps").innerHTML='<span class="z">a</span> = cos α = '+sgn(a)+' &nbsp; <span class="o">b</span> = sin α = '+sgn(b)+
        '<br><span class="k">Check</span> a² + b² = '+f3(a*a)+' + '+f3(b*b)+' = 1';
      $("svCap").textContent="Prepared, not yet measured";
    }else{
      $("svAmps").innerHTML='<span class="z">a</span> = '+Math.round(a)+' &nbsp; <span class="o">b</span> = '+Math.round(b)+
        '<br><span class="k">Now</span> the state is |'+out+'⟩'+(a<-0.5?' (an overall minus sign changes no probability)':'');
      $("svCap").textContent=repeats>1?"Measured again · "+out+" again ("+repeats+" times)":"Measured "+out+" · collapsed to |"+out+"⟩";
    }
    bars($("svBars"),P0,1-P0);
  }
  function animate(from,to){
    if(REDUCED){shown=null;draw();return;}
    const t0=performance.now();
    if(anim)cancelAnimationFrame(anim);
    (function f(now){const u=Math.min(1,(now-t0)/320),e=u*(2-u);shown=from+(to-from)*e;draw();if(u<1)anim=requestAnimationFrame(f);else{shown=null;anim=null;draw();}})(t0);
  }
  $("svM").onclick=()=>{
    const from=target();
    if(mode==="prep"){const a=Math.cos(+A.value*D2R);out=Math.random()<a*a?0:1;mode="meas";repeats=1;}
    else repeats++;
    const o=$("svOut");o.textContent=out;o.className="outcome "+(out?"o":"z");
    upd();animate(from,target());
  };
  function prep(){mode="prep";out=null;repeats=0;const o=$("svOut");o.textContent="·";o.className="outcome";shown=null;upd();draw();}
  $("svR").onclick=prep;A.oninput=prep;
  redraws.push(draw);prep();
})();

/* ================= 06 three polarizers ================= */
(function(){
  const cv=$("tpCv"),g=figureSetup(cv),B=$("tpB"),ON=$("tpOn");let lastRun=null;
  let XS,XP,XD,Y,R;
  /* on a phone the four gaps between the parts are equal */
  function place(){const n=cv._narrow,W=cv._w;XS=n?28:36;XD=n?W-24:598;Y=n?66:92;R=n?Math.min(30,W*0.07):32;
    const gap=(W-90-6*R)/4;XP=n?[0,1,2].map(i=>46+gap*(i+1)+R*(2*i+1)):[170,320,470];}
  function stages(){const b=+B.value;return ON.checked?[1,Math.pow(Math.cos(b*D2R),2),Math.pow(Math.cos((90-b)*D2R),2)]:[1,1,0];}
  function disk(x,ang,on,label){
    const a=ang*D2R,ux=Math.cos(a),uy=-Math.sin(a),vx=-uy,vy=ux;
    g.globalAlpha=on?1:0.35;
    g.fillStyle=C("surface");g.beginPath();g.arc(x,Y,R,0,7);g.fill();
    g.strokeStyle=hex(C("phase"),0.7);g.lineWidth=1.3;if(!on)dash(g,[3,3]);g.beginPath();g.arc(x,Y,R,0,7);g.stroke();dash(g);
    if(on)for(let k=-2;k<=2;k++){const off=k*R*0.33,half=Math.sqrt(Math.max(R*R-off*off,0))*0.9;
      line(g,x+off*vx-half*ux,Y+off*vy-half*uy,x+off*vx+half*ux,Y+off*vy+half*uy,C("phase"),k===0?2:1);}
    g.globalAlpha=1;
    txt(g,label,x,Y+R+13,on?C("phase"):C("faint"),9.5,"center","middle",500);
  }
  function draw(){
    place();
    const H=cv._h,s=stages(),b=+B.value,nar=cv._narrow;
    clear(g,cv,C("bench"));
    let rem=1;const segs=[[XS+18,XP[0]-R,1]];
    for(let i=0;i<3;i++){rem*=s[i];segs.push([XP[i]+R,(i<2?XP[i+1]:XD-20)-(i<2?R:0),rem]);}
    segs.forEach(sg=>{
      if(sg[2]>1e-4){g.globalAlpha=0.35+0.65*sg[2];line(g,sg[0],Y,sg[1],Y,C("zero"),Math.max(1.5,9*sg[2]));g.globalAlpha=1;}
      else{dash(g,[3,4]);line(g,sg[0],Y,sg[1],Y,C("rule-strong"),1);dash(g);}
      txt(g,(100*sg[2]).toFixed(sg[2]>0&&sg[2]<0.1?1:0)+"%",(sg[0]+sg[1])/2,nar?Y-R-11:Y-17,sg[2]>1e-4?C("zero"):C("one"),9.5,"center","middle",600);
    });
    g.fillStyle=C("surface");g.strokeStyle=C("rule-strong");g.lineWidth=1.2;g.beginPath();g.rect(XS-24,Y-16,42,32);g.fill();g.stroke();
    txt(g,"source",XS-3,Y+R+13,C("muted"),9);txt(g,"H",XS-3,Y,C("zero"),10,"center","middle",600);
    disk(XP[0],0,true,"0°");disk(XP[1],b,ON.checked,ON.checked?"β = "+b+"°":"removed");disk(XP[2],90,true,"90°");
    g.fillStyle=rem>1e-4?hex(C("zero"),0.2+0.6*rem):C("surface");g.strokeStyle=C("zero");g.lineWidth=1.4;g.beginPath();g.rect(XD-20,Y-20,40,40);g.fill();g.stroke();
    txt(g,"detector",XD,Y+R+13,C("muted"),9);
    /* stage probabilities under each filter */
    const lab=ON.checked?["cos²0° = 1","cos²"+b+"° = "+s[1].toFixed(3),"cos²"+(90-b)+"° = "+s[2].toFixed(3)]:["cos²0° = 1","","cos²90° = 0"];
    if(nar){txt(g,"P =",XS-3,Y+R+33,C("muted"),9);lab.forEach((t,i)=>{if(t)t.split(" = ").forEach((u,k)=>txt(g,k?"= "+u:u,XP[i],Y+R+33+15*k,C("muted"),9));});}
    else lab.forEach((t,i)=>{if(t)txt(g,"P = "+t,XP[i],Y+R+33,C("muted"),9);});
    txt(g,"percentages above the beam: photons still going",8,H-10,C("muted"),9,"left");
  }
  function upd(){
    const s=stages(),b=+B.value,tot=s[0]*s[1]*s[2];
    $("tpBV").textContent=ON.checked?b+"°":"off";B.disabled=!ON.checked;
    $("tpPct").innerHTML=(100*tot).toFixed(1)+"%<small>reach the detector</small>";
    $("tpRead").innerHTML=(ON.checked?'<span class="k">Stage by stage</span>1 × cos²'+b+'° × cos²'+(90-b)+'°<br>= 1 × '+s[1].toFixed(3)+' × '+s[2].toFixed(3)+' = <span class="z">'+tot.toFixed(4)+'</span>':
      '<span class="k">Stage by stage</span>1 × cos²90° = 1 × 0 = <span class="o">0</span>')+
      (lastRun?'<br><span class="k">Your run of 1000</span><span class="z">'+lastRun+'</span> reached the detector':'');
    draw();
  }
  $("tpRun").onclick=()=>{const s=stages();let n=0;for(let i=0;i<1000;i++){if(Math.random()<s[0]&&Math.random()<s[1]&&Math.random()<s[2])n++;}lastRun=n;upd();};
  B.oninput=()=>{lastRun=null;upd();};ON.onchange=()=>{lastRun=null;upd();};
  redraws.push(draw);upd();
})();

/* ================= 07 complex amplitudes ================= */
(function(){
  const cv=$("cxCv"),g=figureSetup(cv),T=$("cxT"),Ph=$("cxP");
  const PRE=[["|0⟩",0,0],["|1⟩",180,0],["|+⟩",90,0],["|−⟩",90,180],["|+i⟩",90,90],["|−i⟩",90,270]];
  PRE.forEach(p=>{const b=document.createElement("button");b.className="btn gate";b.textContent=p[0];b.onclick=()=>{T.value=p[1];Ph.value=p[2];upd();};$("cxPre").appendChild(b);});
  function plane(x0,y0,u,title,ty){
    const s=u*1.35;
    dash(g,[3,3]);g.strokeStyle=hex(C("rule-strong"),0.8);g.lineWidth=1;g.beginPath();g.arc(x0,y0,u,0,7);g.stroke();dash(g);
    line(g,x0-s,y0,x0+s,y0,C("rule-strong"),1);line(g,x0,y0+s*0.92,x0,y0-s*0.92,C("rule-strong"),1);
    txt(g,"Re",x0+s,y0+9,C("faint"),8.5,"right","middle");txt(g,"Im",x0+5,y0-s*0.92+4,C("faint"),8.5,"left","middle");
    txt(g,title,x0,ty,C("ink-2"),10,"center","middle",600);
  }
  function draw(){
    const th=+T.value*D2R,ph=+Ph.value*D2R,W=cv._w,H=cv._h;
    const a=Math.cos(th/2),m=Math.sin(th/2),br=m*Math.cos(ph),bi=m*Math.sin(ph);
    clear(g,cv,C("bench"));
    /* on a phone the sum goes below a and b, drawn to the same scale */
    const nar=cv._narrow,u=nar?Math.min(62,W/5.4-4):62,xs=nar?[W/4,3*W/4,W/2]:[W/6,W/2,5*W/6];
    const y0=nar?28+1.25*u:H/2+4,yc=nar?y0+1.25*u+16:H-12,ys=nar?yc+42+1.25*u:y0,yt=nar?ys+1.25*u+16:yc;
    plane(xs[0],y0,u,"a",14);plane(xs[1],y0,u,"b",14);plane(xs[2],ys,u,"a + b",nar?yc+28:14);
    arrowLine(g,xs[0],y0,xs[0]+u*a,y0,C("zero"),2.8);
    arrowLine(g,xs[1],y0,xs[1]+u*br,y0-u*bi,C("one"),2.8);
    if(m>0.04&&ph>0.05){g.strokeStyle=C("phase");g.lineWidth=1.4;g.beginPath();g.arc(xs[1],y0,16,-ph,0,false);g.stroke();
      txt(g,"φ",xs[1]+25*Math.cos(ph/2),y0-25*Math.sin(ph/2),C("phase"),10,"center","middle",600);}
    /* head to tail: a, then b from a's tip */
    g.globalAlpha=0.45;arrowLine(g,xs[2],ys,xs[2]+u*a,ys,C("zero"),2);arrowLine(g,xs[2]+u*a,ys,xs[2]+u*(a+br),ys-u*bi,C("one"),2);g.globalAlpha=1;
    arrowLine(g,xs[2],ys,xs[2]+u*(a+br),ys-u*bi,C("phase"),3);
    const mag=Math.hypot(a+br,bi);
    txt(g,"|a| = "+a.toFixed(2),xs[0],yc,C("zero"),9.5,"center","middle",500);
    txt(g,"|b| = "+m.toFixed(2)+", φ = "+Ph.value+"°",xs[1],yc,C("one"),9.5,"center","middle",500);
    txt(g,"|a + b| = "+mag.toFixed(2),xs[2],yt,C("phase"),9.5,"center","middle",500);
  }
  function upd(){
    const th=+T.value*D2R,ph=+Ph.value*D2R,P0=Math.pow(Math.cos(th/2),2),Pp=(1+Math.sin(th)*Math.cos(ph))/2;
    $("cxTV").textContent=T.value+"°";$("cxPV").textContent=Ph.value+"°";
    bars($("cxBars01"),P0,1-P0);
    barRows($("cxBarsPM"),[["P(+)",Pp,C("zero")],["P(−)",1-Pp,C("one")]]);
    draw();
  }
  T.oninput=upd;Ph.oninput=upd;redraws.push(upd);upd();
})();

/* ================= 08 the Bloch sphere ================= */
(function(){
  const cv=$("bsCv"),T=$("bsT"),Ph=$("bsP");
  const sph=Sphere(cv,{showPhase:true,scale:0.31,pole0:"|0⟩ = H",pole1:"|1⟩ = V",side:"|+⟩",side2:"|−⟩",side3:"|+i⟩",side4:"|−i⟩"});
  const PRE=[["|0⟩",0,0],["|1⟩",180,0],["|+⟩",90,0],["|−⟩",90,180],["|+i⟩",90,90],["|−i⟩",90,270],["0.6|0⟩ + 0.8|1⟩",106,0]];
  PRE.forEach(p=>{const b=document.createElement("button");b.className="btn gate";b.textContent=p[0];b.onclick=()=>{T.value=p[1];Ph.value=p[2];upd();};$("bsPre").appendChild(b);});
  function upd(){
    const th=+T.value,ph=+Ph.value,a=Math.cos(th*D2R/2),m=Math.sin(th*D2R/2),z=Math.cos(th*D2R),P0=(1+z)/2;
    $("bsTV").textContent=th+"°";$("bsPV").textContent=ph+"°";
    sph.r=vecOf(th,ph);sph.draw();
    $("bsAmps").innerHTML='<span class="z">a</span> = cos(θ/2) = '+f3(a)+
      '<br><span class="o">b</span> = e<sup>iφ</sup> sin(θ/2), size '+f3(m)+' at angle <span class="p">'+ph+'°</span>'+
      '<br><span class="k">Height</span> z = cos θ = '+sgn(z)+' &nbsp;→&nbsp; P(0) = (1 + z)/2 = <span class="z">'+f3(P0)+'</span>';
    bars($("bsBars"),P0,1-P0);
  }
  T.oninput=upd;Ph.oninput=upd;redraws.push(upd);upd();
})();

/* ================= check-ups ================= */
const near=(v,x,tol)=>Math.abs(v-x)<=tol;
quizEngine([
  {id:"q1",sec:"4.1",type:"num",unit:"patterns",q:"How many different patterns can a register of 10 bits hold?",
   ok:v=>v===1024,
   hint:v=>v===20?"That is 2 × 10. Each bit doubles the count, so multiply 2 by itself 10 times.":v===100?"That is 10². The rule is 2 to the power 10, not 10 squared.":"Each bit doubles the count. Multiply 2 by itself 10 times. You can type 2^10.",
   sol:"2<sup>10</sup> = 1024. Each extra bit doubles the count, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024."},
  {id:"q2",sec:"4.2",type:"mc",q:"A fair coin gives 7 heads in 10 flips. What does this tell you?",
   opts:[["The coin must be unfair","For 10 flips of a fair coin the spread is √(10 × 0.5 × 0.5) ≈ 1.6 heads. Seven is less than two spreads from 5, and that happens often."],
         ["Not much. With only 10 flips, a result this far from 5 is common",null],
         ["The next flip is more likely to be tails","A coin has no memory. Each flip has the same probability whatever came before."],
         ["The probability of heads is 0.7","0.7 is the fraction in this short run. The probability is the fraction over very many flips, and 10 flips is too few to pin it down."]],
   ans:1,
   sol:"Expected 5 heads, with spread √(10 × 0.5 × 0.5) ≈ 1.6. Seven is less than two spreads away, so it is not surprising. To test a coin you need many more flips."},
  {id:"q3",sec:"4.2",type:"num",unit:"times",q:"An outcome has probability 0.25. How many times do you expect it in 400 trials?",
   ok:v=>near(v,100,0.5),
   hint:v=>near(v,25,0.5)?"25 is the probability written as a percentage. Multiply the probability by the number of trials.":"Expected count = N × p.",
   sol:"400 × 0.25 = 100. The spread is √(400 × 0.25 × 0.75) ≈ 8.7, so a real run usually gives between about 91 and 109."},
  {id:"q4",sec:"4.3",type:"num",unit:"%",q:"Polarized light meets a polarizer whose axis is 60° from the polarization. What percentage of the intensity gets through?",
   ok:v=>near(v,25,0.6),near:v=>near(v,0.25,0.005),nearMsg:"That is the right value as a fraction. As a percentage it is 25%.",
   hint:v=>near(v,50,1)?"50% is cos 60°, the part of the field. Intensity goes as the square of the field, cos²60°.":"Use I / I₀ = cos²α with α = 60°.",
   sol:"cos 60° = 0.5, so cos²60° = 0.25. One quarter, 25%, of the intensity gets through. Half of the field survives, but intensity goes as the square of the field."},
  {id:"q5",sec:"4.3",type:"mc",q:"Two polarizers are crossed, with their axes at 90° to each other. Polarized light passes the first one fully. What fraction of the intensity leaves the second?",
   opts:[["Half","Half would be at 45°. At 90° the part of the field along the axis is E cos 90° = 0."],
         ["None",null],
         ["All of it, since the first one already let it through","The second filter has its own axis. The light leaving the first is polarized along the first axis, which is at 90° to the second."],
         ["A quarter","A quarter is cos²60°. Here the angle is 90°."]],
   ans:1,
   sol:"cos 90° = 0, so the part of the field along the second axis is zero and nothing passes. This is why crossed polarizers look black."},
  {id:"q6",sec:"4.4",type:"mc",q:"A single photon polarized at 60° from a polarizer's axis arrives. What happens?",
   opts:[["A quarter of the photon passes","Photons never split. Each one passes whole or is absorbed whole."],
         ["It passes with probability 0.25. Otherwise it is absorbed",null],
         ["It always passes, but with a quarter of its energy","A photon's energy is set by its color, and it cannot lose three quarters of it and keep going. It passes whole or not at all."],
         ["It is always absorbed, since 60° is more than 45°","There is no cut-off angle. Any angle short of 90° gives some probability of passing."]],
   ans:1,
   sol:"P(pass) = cos²60° = 0.25. One photon gives one click or none. Only a pile of many photons shows the 25%."},
  {id:"q7",sec:"4.5",type:"num",unit:"%",q:"A qubit is in the state 0.8|0⟩ + 0.6|1⟩. What is the probability, in percent, of measuring 1?",
   ok:v=>near(v,36,0.6),near:v=>near(v,0.36,0.005),nearMsg:"That is the right value as a fraction. As a percentage it is 36%.",
   hint:v=>near(v,60,1)?"0.6 is the amplitude. The probability is the amplitude squared.":near(v,64,1)?"64% is the probability of 0, from 0.8². The question asks for 1.":"P(1) = b², where b is the number in front of |1⟩.",
   sol:"b = 0.6, so P(1) = 0.6² = 0.36, which is 36%. Check: P(0) = 0.8² = 0.64, and 0.64 + 0.36 = 1."},
  {id:"q8",sec:"4.5",type:"mc",q:"You measure a qubit and get 1. Right away you measure it again in the same way. What do you get?",
   opts:[["1, for certain",null],
         ["0 or 1 with the original probabilities","The first measurement changed the state to |1⟩. The original probabilities no longer apply."],
         ["0, since the state flips","Nothing flips it. After the measurement the state is |1⟩, which gives 1 with probability 1."],
         ["It cannot be predicted","It can. After the first measurement the state is |1⟩, so b = 1 and P(1) = 1."]],
   ans:0,
   sol:"The first measurement collapsed the state to |1⟩. Now a = 0 and b = 1, so P(1) = 1² = 1. Photons do the same. A photon that leaves the side exit of a polarizing beam splitter leaves a second beam splitter by the side exit every time."},
  {id:"q9",sec:"4.6",type:"num",unit:"%",q:"A horizontal photon meets a polarizer at 60° and then one at 90°. What is the probability, in percent, that it passes both?",
   ok:v=>v>=18&&v<=19.5,near:v=>near(v,0.1875,0.004),nearMsg:"That is the right value as a fraction. As a percentage it is 18.75%.",
   hint:v=>near(v,25,0.6)?"25% is the probability at the first filter alone, cos²60°. The photon then has to pass the second filter too.":near(v,75,1)?"75% is cos²30°, the probability at the second filter. Multiply the two stages.":near(v,6.25,0.3)?"That is 0.25 × 0.25. After the first filter the photon is at 60°, so the second filter is only 30° away.":"Multiply the probability at each filter. After the first filter the photon is polarized at 60°.",
   sol:"First filter, 60° away: cos²60° = 0.25. The photon is now at 60°. Second filter at 90°, which is 30° away: cos²30° = 0.75. Both: 0.25 × 0.75 = 0.1875, about 18.75%. This is the same as Example 4.8, with the two stages in the other order."},
  {id:"q10",sec:"4.6",type:"mc",q:"Why does a 45° filter placed between crossed polarizers let light through?",
   opts:[["The middle filter adds light","A polarizer only absorbs. It never adds light."],
         ["The middle measurement turns the photon's polarization to 45°, and 45° is not perpendicular to the last filter",null],
         ["The middle filter bends the light around the last filter","Polarizers do not bend light. The beam goes straight through."],
         ["Some photons were vertical all along, and the middle filter reveals them","Every photon left the first filter horizontal. Without the middle filter none pass. The measurements themselves change the polarization."]],
   ans:1,
   sol:"Each measurement sets the state to the direction measured. After the 45° filter the photon is at 45°, and from there it passes the 90° filter with probability ½. Without the middle filter it reaches the last filter horizontal, at 90° to the axis, and never passes."},
  {id:"q11",sec:"4.7",type:"num",unit:"",q:"What is |1 + i|², the squared magnitude of the complex number 1 + i?",
   ok:v=>near(v,2,0.01),
   hint:v=>near(v,1.414,0.01)?"That is |1 + i| = √2. The question asks for its square.":v===0?"Do not square i itself here. The real part and the imaginary part are the two sides of a right triangle, 1 and 1.":"Use |x + iy|² = x² + y² with x = 1 and y = 1.",
   sol:"x = 1 and y = 1, so |1 + i|² = 1² + 1² = 2. The magnitude is √2 ≈ 1.41 and the phase is 45°."},
  {id:"q12",sec:"4.7",type:"mc",q:"The states (|0⟩ + i|1⟩)/√2 and (|0⟩ − i|1⟩)/√2 differ only in the sign in front of i. Which statement is true?",
   opts:[["They are the same state, since P(0) = P(1) = ½ for both","Equal probabilities in one measurement do not make two states the same. Their relative phases, +90° and −90°, are different."],
         ["A 0-or-1 measurement cannot tell them apart, but another measurement can",null],
         ["No measurement can tell them apart","They are the two circular polarizations, which turn in opposite senses. A filter for one circular polarization blocks the other."],
         ["A 0-or-1 measurement tells them apart every time","Both have |a|² = |b|² = ½, so a 0-or-1 measurement gives the same probabilities for both."]],
   ans:1,
   sol:"Both give 0 half the time, so a 0-or-1 measurement sees no difference. Even the 45° measurement gives ½ for both. A filter for circular polarization, built from a polarizer and a thin crystal plate, passes one of them every time and blocks the other every time. On the sphere of section 4.8 they sit at opposite points."},
  {id:"q13",sec:"4.8",type:"num",unit:"%",q:"A state sits at θ = 135° on the Bloch sphere. What is P(0), in percent?",
   ok:v=>v>=14&&v<=15.2,near:v=>near(v,0.146,0.003),nearMsg:"That is the right value as a fraction. As a percentage it is about 14.6%.",
   hint:v=>near(v,50,1)?"That is cos²135°. On the sphere the amplitude uses half the angle, cos(θ/2). Or use the height rule.":near(v,85.4,1)?"That is P(1). θ = 135° is below the equator, so 0 is the less likely outcome.":"Use P(0) = (1 + cos θ)/2.",
   sol:"cos 135° = −0.707, so P(0) = (1 − 0.707)/2 = 0.146, about 14.6%. The amplitude gives the same, cos²(67.5°) = 0.383² = 0.146."},
  {id:"q14",sec:"4.8",type:"num",unit:"°",q:"A photon is polarized at α = 30° from horizontal. What is its polar angle θ on the Bloch sphere, in degrees?",
   ok:v=>near(v,60,0.5),
   hint:v=>near(v,30,0.5)?"30° is the polarization angle. On the sphere every angle doubles.":near(v,15,0.5)?"Halving goes the wrong way. Polarization angles double on the sphere.":"Use θ = 2α.",
   sol:"θ = 2 × 30° = 60°. As a check, from the polarization picture P(0) = cos²30° = 0.75, and from the sphere (1 + cos 60°)/2 = 0.75."}
],"fy1-quiz-v1");

tocBuild();
})();
