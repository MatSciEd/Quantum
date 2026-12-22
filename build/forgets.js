(function(){
"use strict";
const REDUCED=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function norm3(a){const m=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/m,a[1]/m,a[2]/m];}
const D2R=Math.PI/180, R2D=180/Math.PI;
/* ================= theme-aware colors ================= */
const CV={};
function readVars(){
  const cs=getComputedStyle(document.documentElement);
  ["--ink","--ink-2","--muted","--faint","--rule","--rule-strong","--zero","--one","--phase","--surface","--bench","--surface-2","--grid","--sphere"]
    .forEach(k=>CV[k]=cs.getPropertyValue(k).trim());
}
readVars();
const C=k=>CV["--"+k];
const redraws=[];
const redrawAll=()=>{readVars();redraws.forEach(f=>{try{f();}catch(e){}});};
if(window.matchMedia){
  const mq=window.matchMedia("(prefers-color-scheme: dark)");
  (mq.addEventListener?mq.addEventListener("change",redrawAll):mq.addListener(redrawAll));
}
new MutationObserver(redrawAll).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});

/* ================= canvas helpers ================= */
function setup(cv){
  const w=cv.width,h=cv.height,dpr=Math.min(window.devicePixelRatio||1,2);
  cv.style.width=w+"px";cv.style.height=h+"px";
  cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
  const g=cv.getContext("2d");g.scale(dpr,dpr);
  cv._w=w;cv._h=h;return g;
}
function clear(g,cv,bg){g.save();g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.restore();
  if(bg){g.fillStyle=bg;g.fillRect(0,0,cv._w,cv._h);} }
function mono(g,size,weight){g.font=(weight||400)+" "+(size*1.2)+"px 'IBM Plex Mono', ui-monospace, monospace";}
/* keep canvas text inside its canvas: a label that would run past an edge is nudged back in */
;(function(){const P=CanvasRenderingContext2D.prototype,f=P.fillText;if(P._edgeSafe)return;P._edgeSafe=true;
  P.fillText=function(t,x,y,w){const m=this.getTransform();
    if(m.a>0&&m.b===0&&m.c===0){const tw=this.measureText(t).width,a=this.textAlign,
      l=a==="center"?x-tw/2:(a==="right"||a==="end")?x-tw:x,lo=(2-m.e)/m.a,hi=(this.canvas.width-2-m.e)/m.a;
      if(l+tw>hi)x-=Math.min(l+tw-hi,Math.max(0,l-lo));else if(l<lo)x+=lo-l;}
    return f.call(this,t,x,y,w);};})();
function dash(g,arr){g.setLineDash(arr||[]);}
function line(g,x1,y1,x2,y2,col,w){g.strokeStyle=col;g.lineWidth=w||1;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();}
function rr(g,x,y,w,h,r){g.beginPath();
  if(g.roundRect){g.roundRect(x,y,w,h,r);}else{g.rect(x,y,w,h);} }

/* ================= Bloch sphere ================= */
function Sphere(cv,opt){
  opt=opt||{};
  const g=setup(cv),W=cv._w,H=cv._h;
  const S={az:opt.az!==undefined?opt.az:-0.72,el:opt.el!==undefined?opt.el:0.30,
           r:[0,0,1],len:1,axis:null,axisT:0,cap:opt.cap,
           labels:opt.labels!==false,small:!!opt.small,ghost:null};
  const R=Math.min(W,H)*(opt.scale||0.345);
  const cxp=W/2, cyp=H/2+(opt.dy||0);

  function basis(){
    const ca=Math.cos(S.az),sa=Math.sin(S.az),ce=Math.cos(S.el),se=Math.sin(S.el);
    return {right:[-sa,ca,0],up:[-ca*se,-sa*se,ce],fwd:[ca*ce,sa*ce,se]};
  }
  function P(p,b){
    const d=p[0]*b.fwd[0]+p[1]*b.fwd[1]+p[2]*b.fwd[2];
    return {x:cxp+R*(p[0]*b.right[0]+p[1]*b.right[1]+p[2]*b.right[2]),
            y:cyp-R*(p[0]*b.up[0]+p[1]*b.up[1]+p[2]*b.up[2]), d:d};
  }
  function circlePts(kind,a){
    const pts=[];
    for(let i=0;i<=96;i++){
      const t=i/96*Math.PI*2;
      if(kind==="lat"){const s=Math.sin(a);pts.push([s*Math.cos(t),s*Math.sin(t),Math.cos(a)]);}
      else{pts.push([Math.sin(t)*Math.cos(a),Math.sin(t)*Math.sin(a),Math.cos(t)]);}
    }
    return pts;
  }
  function poly(pts,b,colFront,colBack,w){
    for(let i=0;i<pts.length-1;i++){
      const p1=P(pts[i],b),p2=P(pts[i+1],b);
      const front=(p1.d+p2.d)/2>0;
      g.strokeStyle=front?colFront:colBack;g.lineWidth=w||1;
      g.beginPath();g.moveTo(p1.x,p1.y);g.lineTo(p2.x,p2.y);g.stroke();
    }
  }
  function arrow(from,to,col,b,w){
    const a=P(from,b),c=P(to,b);
    g.strokeStyle=col;g.lineWidth=w||2.4;g.lineCap="round";
    g.beginPath();g.moveTo(a.x,a.y);g.lineTo(c.x,c.y);g.stroke();g.lineCap="butt";
    const ang=Math.atan2(c.y-a.y,c.x-a.x),hl=9,hw=4.4;
    g.fillStyle=col;g.beginPath();
    g.moveTo(c.x,c.y);
    g.lineTo(c.x-hl*Math.cos(ang-0.42),c.y-hl*Math.sin(ang-0.42));
    g.lineTo(c.x-hl*Math.cos(ang+0.42),c.y-hl*Math.sin(ang+0.42));
    g.closePath();g.fill();
  }
  function tag(p,txt,col,b,off){
    const q=P(p,b);mono(g,S.small?9:10.5,500);g.fillStyle=col;
    g.textAlign="center";g.textBaseline="middle";
    g.fillText(txt,q.x+(off?off[0]:0),q.y+(off?off[1]:0));
  }

  S.draw=function(){
    const b=basis();
    clear(g,cv,null);
    /* ball */
    g.fillStyle=C("surface");g.globalAlpha=0.55;
    g.beginPath();g.arc(cxp,cyp,R,0,7);g.fill();g.globalAlpha=1;
    /* equatorial disc */
    const eq=circlePts("lat",Math.PI/2);
    g.beginPath();
    eq.forEach((p,i)=>{const q=P(p,b);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y);});
    g.closePath();g.fillStyle=C("zero");g.globalAlpha=0.055;g.fill();g.globalAlpha=1;

    const back=hex(C("sphere"),0.16), front=hex(C("sphere"),0.42);
    if(!S.small){
      [Math.PI/4,Math.PI/2,3*Math.PI/4].forEach(a=>poly(circlePts("lat",a),b,front,back,a===Math.PI/2?1.25:0.8));
      for(let k=0;k<4;k++)poly(circlePts("lon",k*Math.PI/4),b,hex(C("sphere"),0.26),hex(C("sphere"),0.10),0.8);
    }else{
      poly(circlePts("lat",Math.PI/2),b,front,back,1.1);
      poly(circlePts("lon",0),b,hex(C("sphere"),0.2),hex(C("sphere"),0.08),0.8);
      poly(circlePts("lon",Math.PI/2),b,hex(C("sphere"),0.2),hex(C("sphere"),0.08),0.8);
    }
    /* rim */
    g.strokeStyle=hex(C("sphere"),0.5);g.lineWidth=1;g.beginPath();g.arc(cxp,cyp,R,0,7);g.stroke();

    /* axes */
    const AX=[[[1,0,0],"x"],[[0,1,0],"y"],[[0,0,1],"z"]];
    AX.forEach(function(A){
      const p1=P(A[0].map(v=>-v*1.14),b),p2=P(A[0].map(v=>v*1.14),b);
      dash(g,[3,3]);line(g,p1.x,p1.y,p2.x,p2.y,hex(C("sphere"),0.35),1);dash(g);
    });
    if(S.labels){
      tag([0,0,1.34],"|0⟩",C("zero"),b);
      tag([0,0,-1.34],"|1⟩",C("one"),b);
      if(!S.small){
        tag([1.3,0,0],"|+⟩",C("muted"),b);
        tag([-1.3,0,0],"|−⟩",C("muted"),b);
        tag([0,1.3,0],"|i⟩",C("muted"),b);
        tag([0,-1.3,0],"|−i⟩",C("muted"),b);
      }
    }

    /* rotation axis being applied */
    if(S.axis&&S.axisT>0.02){
      const n=norm3(S.axis);
      const p1=P(n.map(v=>-v*1.24),b),p2=P(n.map(v=>v*1.24),b);
      g.globalAlpha=Math.min(1,S.axisT);
      dash(g,[5,4]);line(g,p1.x,p1.y,p2.x,p2.y,C("phase"),1.8);dash(g);
      g.globalAlpha=1;
    }

    const r=S.r,L=S.len;
    const rv=[r[0]*L,r[1]*L,r[2]*L];

    /* phase construction */
    if(opt.showPhase&&L>0.02&&Math.hypot(rv[0],rv[1])>0.03){
      const foot=[rv[0],rv[1],0];
      dash(g,[2,3]);
      const a=P(rv,b),f=P(foot,b),o=P([0,0,0],b);
      line(g,a.x,a.y,f.x,f.y,hex(C("phase"),0.75),1);
      line(g,o.x,o.y,f.x,f.y,hex(C("phase"),0.75),1);
      dash(g);
      const phi=Math.atan2(rv[1],rv[0]);
      const arc=[];for(let i=0;i<=40;i++){const t=phi*i/40;arc.push([0.36*Math.cos(t),0.36*Math.sin(t),0]);}
      g.strokeStyle=C("phase");g.lineWidth=1.6;g.beginPath();
      arc.forEach((p,i)=>{const q=P(p,b);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y);});g.stroke();
      tag([0.52*Math.cos(phi/2),0.52*Math.sin(phi/2),0.04],"φ",C("phase"),b);
      /* theta arc */
      const st=Math.hypot(rv[0],rv[1]),ct=rv[2],th=Math.atan2(st,ct),ux=rv[0]/(st||1),uy=rv[1]/(st||1);
      const arc2=[];for(let i=0;i<=40;i++){const t=th*i/40;arc2.push([0.5*Math.sin(t)*ux,0.5*Math.sin(t)*uy,0.5*Math.cos(t)]);}
      g.strokeStyle=C("zero");g.lineWidth=1.6;g.beginPath();
      arc2.forEach((p,i)=>{const q=P(p,b);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y);});g.stroke();
      tag([0.63*Math.sin(th/2)*ux,0.63*Math.sin(th/2)*uy,0.63*Math.cos(th/2)],"θ",C("zero"),b);
    }

    /* point cloud */
    if(S.points&&S.points.length){
      S.points.forEach(function(p){const q=P(p,b);g.fillStyle=hex(p[3]||C("zero"),q.d>0?0.8:0.22);g.beginPath();g.arc(q.x,q.y,2.1,0,7);g.fill();});
    }
    /* ghost (previous state) */
    if(S.ghost){
      g.globalAlpha=0.28;arrow([0,0,0],S.ghost,C("muted"),b,1.8);g.globalAlpha=1;
    }

    /* state vector */
    if(S.noArrow){}else if(L<0.035){
      const o=P([0,0,0],b);
      g.fillStyle=C("muted");g.beginPath();g.arc(o.x,o.y,4,0,7);g.fill();
      g.strokeStyle=hex(C("muted"),0.5);dash(g,[2,3]);g.lineWidth=1;
      g.beginPath();g.arc(cxp,cyp,R*0.985,0,7);g.stroke();dash(g);
      mono(g,S.small?9:9.5,500);g.fillStyle=C("muted");g.textAlign="center";g.textBaseline="middle";
      g.fillText("no direction",cxp,cyp+19);
    }else{
      const col=rv[2]>=0?C("zero"):C("one");
      arrow([0,0,0],rv,col,b,2.6);
      if(L<0.985){
        const q=P(rv,b);g.strokeStyle=hex(col,0.5);g.lineWidth=1;dash(g,[2,2]);
        const e=P(r,b);g.beginPath();g.moveTo(q.x,q.y);g.lineTo(e.x,e.y);g.stroke();dash(g);
      }
    }
    if(S.cap){mono(g,9.5,500);g.fillStyle=C("faint");g.textAlign="left";g.textBaseline="top";g.fillText(S.cap,8,7);}
  };

  /* drag */
  let drag=null;
  cv.style.cursor="grab";
  cv.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,az:S.az,el:S.el};cv.setPointerCapture(e.pointerId);cv.style.cursor="grabbing";});
  cv.addEventListener("pointermove",e=>{
    if(!drag)return;
    S.az=drag.az-(e.clientX-drag.x)*0.0115;
    S.el=Math.max(-1.35,Math.min(1.35,drag.el+(e.clientY-drag.y)*0.0115));
    S.draw();
  });
  const end=()=>{drag=null;cv.style.cursor="grab";};
  cv.addEventListener("pointerup",end);cv.addEventListener("pointercancel",end);
  redraws.push(()=>S.draw());
  return S;
}
function hex(c,a){
  c=(c||"#888").trim();
  if(c[0]==="#"){
    if(c.length===4)c="#"+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];
    const n=parseInt(c.slice(1),16);
    return "rgba("+((n>>16)&255)+","+((n>>8)&255)+","+(n&255)+","+a+")";
  }
  if(c.indexOf("rgb")===0)return c.replace(/rgba?\(([^)]+)\)/,(m,p)=>{const v=p.split(",").map(s=>s.trim());return "rgba("+v[0]+","+v[1]+","+v[2]+","+a+")";});
  return c;
}

/* ================= probability bars ================= */
function bars(el,p0,p1){
  el.innerHTML=
   '<div class="pb"><span class="lbl">P(0)</span><span class="track"><span class="fill" style="width:'+(p0*100).toFixed(1)+'%;background:'+C("zero")+'"></span></span><span class="val">'+(p0*100).toFixed(1)+'%</span></div>'+
   '<div class="pb"><span class="lbl">P(1)</span><span class="track"><span class="fill" style="width:'+(p1*100).toFixed(1)+'%;background:'+C("one")+'"></span></span><span class="val">'+(p1*100).toFixed(1)+'%</span></div>';
}

/* ================= chart frame helper ================= */
function frame(g,cv,m){
  clear(g,cv,C("bench"));
  return {l:m.l,r:cv._w-m.r,t:m.t,b:cv._h-m.b,w:cv._w-m.l-m.r,h:cv._h-m.t-m.b};
}
function axisText(g,txt,x,y,align,base,col,size){
  mono(g,size||9.5,400);g.fillStyle=col||C("muted");
  g.textAlign=align||"center";g.textBaseline=base||"middle";g.fillText(txt,x,y);
}

/* ================= dial renderer ================= */
function dialGeom(cv){const W=cv._w,H=cv._h;return {cx:W/2,cy:H/2,R:Math.min(W,H)*0.37};}
function dialPt(d,angDeg,rad){const a=angDeg*D2R;return {x:d.cx+(rad===undefined?d.R:rad)*Math.sin(a),y:d.cy-(rad===undefined?d.R:rad)*Math.cos(a)};}
function drawDial(g,cv,o){
  const d=dialGeom(cv);
  clear(g,cv,null);
  /* face */
  g.fillStyle=C("surface");g.globalAlpha=0.7;g.beginPath();g.arc(d.cx,d.cy,d.R,0,7);g.fill();g.globalAlpha=1;
  /* cells (resolution) */
  if(o.cells){
    const n=Math.max(1,Math.floor(360/o.cells)), step=360/n;
    for(let i=0;i<n;i++){
      g.beginPath();
      g.arc(d.cx,d.cy,d.R*1.06,(i*step-90)*D2R,((i+1)*step-90)*D2R);
      g.arc(d.cx,d.cy,d.R*0.94,((i+1)*step-90)*D2R,(i*step-90)*D2R,true);
      g.closePath();
      g.fillStyle=i%2?hex(C("zero"),0.30):hex(C("zero"),0.08);g.fill();
    }
  }
  /* ring */
  g.strokeStyle=hex(C("sphere"),0.55);g.lineWidth=1.2;g.beginPath();g.arc(d.cx,d.cy,d.R,0,7);g.stroke();
  /* ticks */
  if(o.ticks&&o.ticks>0&&o.ticks<=128){
    for(let i=0;i<o.ticks;i++){
      const a=i*360/o.ticks, p1=dialPt(d,a,d.R*0.9), p2=dialPt(d,a,d.R*1.0);
      line(g,p1.x,p1.y,p2.x,p2.y,hex(C("ink"),0.7),o.ticks>24?1:1.6);
    }
  }else if(o.ticks>128){
    g.strokeStyle=hex(C("ink"),0.5);g.lineWidth=5;g.beginPath();g.arc(d.cx,d.cy,d.R*0.95,0,7);g.stroke();
  }
  /* fuzz wedge */
  if(o.fuzz&&o.pointer!==null&&o.pointer!==undefined){
    const a0=(o.pointer-o.fuzz/2-90)*D2R,a1=(o.pointer+o.fuzz/2-90)*D2R;
    g.beginPath();g.moveTo(d.cx,d.cy);g.arc(d.cx,d.cy,d.R,a0,a1);g.closePath();
    g.fillStyle=hex(C("one"),0.22);g.fill();
  }
  /* labels */
  if(o.labels){
    mono(g,11,500);g.textAlign="center";g.textBaseline="middle";
    const L=o.labels, r=d.R*1.22;
    if(L.t){g.fillStyle=L.tc||C("zero");const p=dialPt(d,0,r);g.fillText(L.t,p.x,p.y);}
    if(L.b){g.fillStyle=L.bc||C("one");const p=dialPt(d,180,r);g.fillText(L.b,p.x,p.y);}
    if(L.r){g.fillStyle=C("muted");const p=dialPt(d,90,r);g.fillText(L.r,p.x,p.y);}
    if(L.l){g.fillStyle=C("muted");const p=dialPt(d,270,r);g.fillText(L.l,p.x,p.y);}
  }
  if(o.extra)o.extra(g,d);
  /* pointer(s) */
  const ptrs=o.pointers||(o.pointer!==null&&o.pointer!==undefined?[{a:o.pointer,c:o.pointerColor}]:[]);
  ptrs.forEach(function(p){
    const col=p.c||C("ink"), tip=dialPt(d,p.a,d.R*0.86);
    g.strokeStyle=col;g.lineWidth=p.w||2.6;g.lineCap="round";
    g.beginPath();g.moveTo(d.cx,d.cy);g.lineTo(tip.x,tip.y);g.stroke();g.lineCap="butt";
    g.fillStyle=col;g.beginPath();g.arc(tip.x,tip.y,4.2,0,7);g.fill();
    if(p.label){mono(g,10,500);g.fillStyle=col;g.textAlign="center";g.textBaseline="middle";
      const q=dialPt(d,p.a,d.R*1.13);g.fillText(p.label,q.x,q.y);}
  });
  g.fillStyle=C("ink");g.beginPath();g.arc(d.cx,d.cy,3.2,0,7);g.fill();
  if(o.cap){mono(g,9.5,500);g.fillStyle=C("faint");g.textAlign="left";g.textBaseline="top";g.fillText(o.cap,8,7);}
}
function dialClick(cv,fn){
  const d=()=>dialGeom(cv);
  let down=false;
  function ang(e){
    const r=cv.getBoundingClientRect(), sx=cv._w/r.width, sy=cv._h/r.height;
    const x=(e.clientX-r.left)*sx-d().cx, y=(e.clientY-r.top)*sy-d().cy;
    return ((Math.atan2(x,-y)*R2D)+360)%360;
  }
  cv.style.cursor="crosshair";
  cv.addEventListener("pointerdown",e=>{down=true;cv.setPointerCapture(e.pointerId);fn(ang(e));});
  cv.addEventListener("pointermove",e=>{if(down)fn(ang(e));});
  const up=()=>{down=false;};
  cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
}
const p0of=thDeg=>Math.pow(Math.cos(thDeg*D2R/2),2);


/* ================= decay formulas (verified against Monte Carlo) ================= */
function Crtn(t,g,d){                       /* one telegraph neighbor, flip rate g, kick +-d */
  const D=g*g-d*d;
  if(Math.abs(D)<1e-9)return Math.exp(-g*t)*(1+g*t);
  if(D>0){const mu=Math.sqrt(D);return Math.exp(-g*t)*(Math.cosh(mu*t)+g/mu*Math.sinh(mu*t));}
  const w=Math.sqrt(-D);return Math.exp(-g*t)*(Math.cos(w*t)+g/w*Math.sin(w*t));
}
const Cou=(t,s,tc)=>Math.exp(-s*s*tc*tc*(t/tc-1+Math.exp(-t/tc)));
const CouEcho=(t,s,tc)=>Math.exp(-s*s*tc*tc*(t/tc-3+4*Math.exp(-t/(2*tc))-Math.exp(-t/tc)));
function gauss(){let u=0,v=0;while(u===0)u=Math.random();while(v===0)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
function ouStep(x,s,tc,dt){const a=Math.exp(-dt/tc);return a*x+s*Math.sqrt(1-a*a)*gauss();}
function avgArrow(ph){let c=0,s=0;for(let i=0;i<ph.length;i++){c+=Math.cos(ph[i]);s+=Math.sin(ph[i]);}return [c/ph.length,s/ph.length];}

/* ================= dial with a fan of pointers and their average ================= */
function fanDial(g,cv,phases,opts){
  opts=opts||{};
  const ptrs=phases.map(p=>({a:p*R2D,c:hex(opts.col||C("zero"),0.32),w:1.1}));
  const av=avgArrow(phases), L=Math.hypot(av[0],av[1]), ang=Math.atan2(av[1],av[0])*R2D;
  drawDial(g,cv,{ticks:opts.ticks||0,pointers:ptrs,labels:opts.labels,cap:opts.cap,
    extra:function(gg,d){
      if(opts.ref!==undefined){const p=dialPt(d,opts.ref*R2D,d.R*0.86);
        gg.strokeStyle=hex(C("muted"),0.7);gg.lineWidth=2;gg.setLineDash([4,3]);gg.beginPath();gg.moveTo(d.cx,d.cy);gg.lineTo(p.x,p.y);gg.stroke();gg.setLineDash([]);}
      const tip=dialPt(d,ang,d.R*0.86*L);
      gg.strokeStyle=opts.avgCol||C("one");gg.lineWidth=4;gg.lineCap="round";
      gg.beginPath();gg.moveTo(d.cx,d.cy);gg.lineTo(tip.x,tip.y);gg.stroke();gg.lineCap="butt";
      gg.fillStyle=opts.avgCol||C("one");gg.beginPath();gg.arc(tip.x,tip.y,5,0,7);gg.fill();
      mono(gg,9.5,500);gg.fillStyle=C("faint");gg.textAlign="right";gg.textBaseline="bottom";
      gg.fillText("average length "+L.toFixed(2),cv._w-8,cv._h-7);
    }});
  return L;
}
/* ================= coherence chart ================= */
function decayChart(g,cv,o){
  const A=frame(g,cv,{l:40,r:14,t:22,b:30});
  const ymin=o.ymin===undefined?0:o.ymin, ymax=1.02;
  const X=t=>A.l+A.w*t/o.tmax, Y=v=>A.b-A.h*(v-ymin)/(ymax-ymin);
  [0,0.5,1].concat(ymin<0?[-0.5]:[]).forEach(v=>{line(g,A.l,Y(v),A.r,Y(v),v===0?C("rule-strong"):C("grid"),1);axisText(g,v.toFixed(1),A.l-6,Y(v),"right","middle",C("faint"),9);});
  for(let k=0;k<=4;k++)axisText(g,(o.tmax*k/4).toFixed(o.tmax<5?1:0),X(o.tmax*k/4),A.b+12,"center","middle",C("faint"),9);
  const placed=[];
  (o.series||[]).forEach(function(s){
    if(!s.pts||s.pts.length<2)return;
    g.strokeStyle=s.col;g.lineWidth=s.w||2;if(s.dash)g.setLineDash(s.dash);
    g.beginPath();s.pts.forEach((p,i)=>{const x=X(p[0]),y=Y(Math.max(ymin,Math.min(ymax,p[1])));i?g.lineTo(x,y):g.moveTo(x,y);});g.stroke();g.setLineDash([]);
    if(s.label){const at=s.lx!==undefined?s.pts[Math.min(s.pts.length-1,Math.round(s.lx*(s.pts.length-1)))]:s.pts[s.pts.length-1];
      const al=s.lx!==undefined?"center":"right",lx=Math.min(X(at[0]),A.r-4);let ly=Y(Math.max(ymin,at[1]))-9;
      mono(g,9,400);const lw=g.measureText(s.label).width,lh=13,x0=al==="center"?lx-lw/2:lx-lw;
      /* lift a label above any label already drawn here, so curve names never overprint */
      for(let k=0;k<6&&placed.some(p=>x0<p.x1&&x0+lw>p.x0&&Math.abs(ly-p.y)<lh);k++)ly-=lh;
      placed.push({x0:x0,x1:x0+lw,y:ly});
      axisText(g,s.label,lx,ly,al,"middle",s.col,9);}
  });
  (o.marks||[]).forEach(m=>{g.setLineDash([3,3]);line(g,X(m.t),A.t,X(m.t),A.b,m.col||C("phase"),1.2);g.setLineDash([]);if(m.label)axisText(g,m.label,X(m.t)+4,A.t+6,"left","middle",m.col||C("phase"),9);});
  axisText(g,(o.title||"AVERAGE ARROW LENGTH").toUpperCase(),A.l,A.t-11,"left","middle",C("faint"),8.6);
  axisText(g,o.xlabel||"time →",A.r,A.b+12+13,"right","middle",C("faint"),9);
  return {X:X,Y:Y,A:A};
}
function sampled(f,tmax,n){const p=[];for(let i=0;i<=n;i++){const t=tmax*i/n;p.push([t,f(t)]);}return p;}

/* ================================================================
   HERO - forty copies decohering, on a loop
   ================================================================ */
(function(){
  const cv=document.getElementById("heroDial"),g=setup(cv),cap=document.getElementById("heroCap");
  const N=40;let ph=[],x=[],t=0;
  function reset(){ph=new Array(N).fill(0);x=[];for(let i=0;i<N;i++)x.push(gauss()*0.9);t=0;}
  reset();
  if(REDUCED){for(let k=0;k<60;k++)step();fanDial(g,cv,ph,{});return;}
  function step(){const dt=0.03;for(let i=0;i<N;i++){ph[i]+=x[i]*dt;x[i]=ouStep(x[i],0.9,1.6,dt);}t+=dt;}
  (function loop(){
    step();const L=fanDial(g,cv,ph,{});
    cap.textContent=L>0.7?"forty copies, one noisy field":L>0.25?"the pointers disagree, the average shrinks":"what a measurement sees is the average";
    if(t>7.5)reset();
    requestAnimationFrame(loop);
  })();
  redraws.push(()=>fanDial(g,cv,ph,{}));
})();

/* ================================================================
   BENCH 01 - the neighborhood
   ================================================================ */
(function(){
  const cv=document.getElementById("nbCanvas"),g=setup(cv);
  const Q=document.getElementById("nbQ"),M=document.getElementById("nbM"),T=document.getElementById("nbT");
  let ch=[],mg=[],playing=true,hist=[];
  const R=cv._w*0.46, NM=3.0;                 /* canvas radius = 3 nm */
  function spawn(){
    ch=[];mg=[];
    for(let i=0;i<12;i++){const r=0.55+Math.random()*2.3,a=Math.random()*Math.PI*2;ch.push({r0:r,a0:a,r:r,a:a,q:Math.random()<0.5?-1:1,vr:0,va:0});}
    for(let i=0;i<12;i++){const r=0.55+Math.random()*2.3,a=Math.random()*Math.PI*2;mg.push({r0:r,a0:a,r:r,a:a,o:Math.random()*Math.PI*2,vo:0,vr:0,va:0});}
    hist=[];
  }
  function fields(){
    let Ex=0,Ey=0,Bx=0,By=0;
    const nq=+Q.value,nm=+M.value;
    for(let i=0;i<nq;i++){const c=ch[i],x=c.r*Math.cos(c.a),y=c.r*Math.sin(c.a),r3=Math.pow(c.r,3);Ex+=-c.q*x/r3;Ey+=-c.q*y/r3;}
    for(let i=0;i<nm;i++){const m=mg[i],x=m.r*Math.cos(m.a),y=m.r*Math.sin(m.a),rx=-x/m.r,ry=-y/m.r;
      const mx=Math.cos(m.o),my=Math.sin(m.o),dot=mx*rx+my*ry,r3=Math.pow(m.r,3);
      Bx+=(3*dot*rx-mx)/r3;By+=(3*dot*ry-my)/r3;}
    return {Ex:Ex,Ey:Ey,Bx:Bx,By:By};
  }
  function step(){
    const j=+T.value/100,dt=0.05;
    ch.forEach(c=>{c.vr=0.9*c.vr+j*0.12*gauss();c.va=0.9*c.va+j*0.12*gauss();c.r+= (c.vr-(c.r-c.r0)*0.3)*dt*4;c.a+=(c.va-(c.a-c.a0)*0.3)*dt*4;c.r=Math.max(0.45,c.r);});
    mg.forEach(m=>{m.vo=0.9*m.vo+j*0.5*gauss();m.o+=m.vo*dt*4;m.vr=0.9*m.vr+j*0.08*gauss();m.r+=(m.vr-(m.r-m.r0)*0.3)*dt*4;m.r=Math.max(0.45,m.r);if(Math.random()<j*0.004)m.o+=Math.PI;});
  }
  function draw(){
    clear(g,cv,C("bench"));
    const cx=cv._w/2,cy=cv._h/2,sc=R/NM;
    [1,2,3].forEach(nm=>{g.strokeStyle=C("grid");g.lineWidth=1;g.setLineDash([2,4]);g.beginPath();g.arc(cx,cy,nm*sc,0,7);g.stroke();g.setLineDash([]);
      axisText(g,nm+" nm",cx+nm*sc-2,cy+9,"right","middle",C("faint"),8.5);});
    const nq=+Q.value,nm=+M.value;
    for(let i=0;i<nq;i++){const c=ch[i],x=cx+c.r*Math.cos(c.a)*sc,y=cy+c.r*Math.sin(c.a)*sc;
      g.fillStyle=c.q>0?hex(C("one"),0.9):hex(C("phase"),0.9);g.beginPath();g.arc(x,y,7,0,7);g.fill();
      mono(g,10,600);g.fillStyle="#fff";g.textAlign="center";g.textBaseline="middle";g.fillText(c.q>0?"+":"−",x,y+0.5);}
    for(let i=0;i<nm;i++){const m=mg[i],x=cx+m.r*Math.cos(m.a)*sc,y=cy+m.r*Math.sin(m.a)*sc,ox=Math.cos(m.o)*9,oy=Math.sin(m.o)*9;
      g.strokeStyle=C("zero");g.lineWidth=2.2;g.lineCap="round";g.beginPath();g.moveTo(x-ox,y-oy);g.lineTo(x+ox,y+oy);g.stroke();g.lineCap="butt";
      g.fillStyle=C("zero");g.beginPath();g.arc(x+ox,y+oy,3,0,7);g.fill();}
    const f=fields();
    function arrow(vx,vy,col,scale,label){
      const L=Math.hypot(vx,vy);if(L<1e-9)return;
      const s=Math.min(1,L*scale)*R*0.5/ (L||1), tx=cx+vx*s,ty=cy+vy*s;
      g.strokeStyle=col;g.lineWidth=3;g.lineCap="round";g.beginPath();g.moveTo(cx,cy);g.lineTo(tx,ty);g.stroke();g.lineCap="butt";
      const an=Math.atan2(ty-cy,tx-cx);g.fillStyle=col;g.beginPath();g.moveTo(tx,ty);g.lineTo(tx-9*Math.cos(an-0.4),ty-9*Math.sin(an-0.4));g.lineTo(tx-9*Math.cos(an+0.4),ty-9*Math.sin(an+0.4));g.closePath();g.fill();
      mono(g,9.5,500);g.fillStyle=col;g.textAlign="center";g.textBaseline="middle";g.fillText(label,tx+14*Math.cos(an),ty+14*Math.sin(an));
    }
    arrow(f.Ex,f.Ey,C("one"),0.25,"E");
    arrow(f.Bx,f.By,C("zero"),0.25,"B");
    g.fillStyle=C("ink");g.beginPath();g.arc(cx,cy,5,0,7);g.fill();
    mono(g,9.5,500);g.fillStyle=C("ink");g.textAlign="center";g.textBaseline="top";g.fillText("qubit",cx,cy+8);
    axisText(g,"CHARGES + −   MAGNETS ↔   FIELDS AT THE QUBIT",8,10,"left","middle",C("faint"),8.4);
    return f;
  }
  function readout(f){
    const E=Math.hypot(f.Ex,f.Ey),B=Math.hypot(f.Bx,f.By);
    hist.push([E,B]);if(hist.length>90)hist.shift();
    const mE=hist.reduce((s,h)=>s+h[0],0)/hist.length,mB=hist.reduce((s,h)=>s+h[1],0)/hist.length;
    const sE=Math.sqrt(hist.reduce((s,h)=>s+(h[0]-mE)**2,0)/hist.length),sB=Math.sqrt(hist.reduce((s,h)=>s+(h[1]-mB)**2,0)/hist.length);
    document.getElementById("nbQV").textContent=Q.value;document.getElementById("nbMV").textContent=M.value;document.getElementById("nbTV").textContent=T.value+"%";
    document.getElementById("nbread").innerHTML=
      '<span class="k">electric field, relative</span><span class="o">'+E.toFixed(2)+'</span> · swing ±'+sE.toFixed(2)+
      '<br><span class="k">magnetic field, relative</span><span class="z">'+B.toFixed(2)+'</span> · swing ±'+sB.toFixed(2)+
      '<br><span class="k">who feels what</span>a spin qubit feels B, an electric-dipole qubit feels E';
  }
  spawn();
  document.getElementById("nbNew").onclick=()=>{spawn();readout(draw());};
  document.getElementById("nbPlay").onclick=function(){playing=!playing;this.textContent=playing?"Pause":"Play";};
  [Q,M,T].forEach(el=>el.oninput=()=>readout(draw()));
  if(REDUCED){playing=false;document.getElementById("nbPlay").textContent="Play";}
  (function loop(){if(playing)step();readout(draw());requestAnimationFrame(loop);})();
})();

/* ================================================================
   BENCH 02 - a clock in a wobbling field
   ================================================================ */
(function(){
  const cv=document.getElementById("ckDial"),g=setup(cv),ch=document.getElementById("ckChart"),gc=setup(ch);
  const OFF=document.getElementById("ckOff"),NZ=document.getElementById("ckNz");
  let t=0,ref=0,err=0,x=0,playing=true,trace=[];
  const W0=50;                               /* reference rate, degrees per second */
  function reset(){t=0;ref=0;err=0;x=0;trace=[];}
  function step(){
    const dt=1/60,off=+OFF.value,sg=+NZ.value*0.6;
    ref+=W0*dt;
    err+=(off+x)*dt;
    x=ouStep(x,sg,0.8,dt);
    t+=dt;trace.push([t,err]);if(trace.length>1800)trace.shift();
  }
  function draw(){
    drawDial(g,cv,{ticks:12,pointers:[{a:ref,c:C("muted"),w:2},{a:ref+err,c:C("zero"),w:3}],
      extra:function(gg,d){
        const a0=(ref-90)*D2R,a1=(ref+err-90)*D2R;
        gg.beginPath();gg.moveTo(d.cx,d.cy);gg.arc(d.cx,d.cy,d.R*0.45,a0,a1,err<0);gg.closePath();
        gg.fillStyle=hex(C("phase"),0.25);gg.fill();
      }});
    const A=frame(gc,ch,{l:44,r:14,t:20,b:30});
    const t0=Math.max(0,t-30),X=tt=>A.l+A.w*(tt-t0)/30;
    let m=90;trace.forEach(p=>{m=Math.max(m,Math.abs(p[1]));});
    const Y=v=>A.t+A.h/2-A.h/2*v/m;
    [-m,0,m].forEach(v=>{line(gc,A.l,Y(v),A.r,Y(v),v===0?C("rule-strong"):C("grid"),1);axisText(gc,Math.round(v)+"°",A.l-6,Y(v),"right","middle",C("faint"),9);});
    gc.strokeStyle=C("phase");gc.lineWidth=2;gc.beginPath();
    trace.forEach((p,i)=>{const xx=X(p[0]),yy=Y(p[1]);i?gc.lineTo(xx,yy):gc.moveTo(xx,yy);});gc.stroke();
    axisText(gc,"PHASE ERROR, QUBIT MINUS REFERENCE",A.l,A.t-10,"left","middle",C("faint"),8.6);
    axisText(gc,"last 30 seconds →",A.r,A.b+13,"right","middle",C("faint"),9);
    document.getElementById("ckOffV").textContent=(+OFF.value>0?"+":"")+OFF.value+"°/s";
    document.getElementById("ckNzV").textContent=NZ.value+"%";
    document.getElementById("ckread").innerHTML=
      '<span class="k">phase error now</span><span class="p">'+err.toFixed(0)+'°</span>'+
      '<br><span class="k">from the steady offset</span>'+(+OFF.value*t).toFixed(0)+'° (predictable)'+
      '<br><span class="k">from the wobble</span>'+(err-(+OFF.value)*t).toFixed(0)+'° (different every run)';
  }
  document.getElementById("ckPlay").onclick=function(){playing=!playing;this.textContent=playing?"Pause":"Play";};
  document.getElementById("ckReset").onclick=()=>{reset();draw();};
  OFF.oninput=NZ.oninput=draw;
  if(REDUCED){playing=false;document.getElementById("ckPlay").textContent="Play";for(let k=0;k<600;k++)step();}
  (function loop(){if(playing)step();draw();requestAnimationFrame(loop);})();
})();

/* ================================================================
   BENCH 03 - one flipping neighbor
   ================================================================ */
(function(){
  const cv=document.getElementById("rtDial"),g=setup(cv),ch=document.getElementById("rtChart"),gc=setup(ch);
  const Dsl=document.getElementById("rtD"),Gsl=document.getElementById("rtG");
  const N=24,TMAX=12;let ph=[],s=[],t=0,trace=[],running=true;
  const dval=()=>+Dsl.value/100, gval=()=>+Gsl.value/20;
  function reset(){ph=new Array(N).fill(0);s=[];for(let i=0;i<N;i++)s.push(Math.random()<0.5?-1:1);t=0;trace=[[0,1]];running=true;}
  function step(){const dt=0.03,d=dval(),gg=gval();for(let i=0;i<N;i++){ph[i]+=d*s[i]*dt;if(Math.random()<gg*dt)s[i]=-s[i];}t+=dt;const av=avgArrow(ph);trace.push([t,av[0]]);if(t>=TMAX)running=false;}
  function draw(){
    fanDial(g,cv,ph,{ticks:12,extra:null});
    /* neighbor glyph for run 1 */
    const d=dialGeom(cv);mono(g,9,500);g.textAlign="left";g.textBaseline="top";g.fillStyle=C("faint");g.fillText("run 1's neighbor",8,8);
    [0,1].forEach(k=>{g.strokeStyle=C("muted");g.lineWidth=1;g.strokeRect(10+k*18,22,14,14);});
    const site=s[0]>0?1:0;g.fillStyle=C("phase");g.beginPath();g.arc(17+site*18,29,4.5,0,7);g.fill();
    const dd=dval(),gg=gval(),th=sampled(tt=>Crtn(tt,gg,dd),TMAX,240);
    decayChart(gc,ch,{tmax:TMAX,ymin:-0.6,title:"average arrow, x component",
      series:[{pts:th,col:C("muted"),dash:[4,3],w:1.5,label:"exact",lx:0.55},{pts:trace,col:C("one"),w:2.2,label:"24 runs"}]});
    document.getElementById("rtDV").textContent="±"+dd.toFixed(2);document.getElementById("rtGV").textContent=gg.toFixed(2)+" per unit time";
    const slow=gg<dd;
    document.getElementById("rtread").innerHTML=
      '<span class="k">regime</span><span class="regime '+(slow?"slow":"fast")+'">'+(slow?"slow neighbor":"fast neighbor")+'</span>'+
      (slow?'<br><span class="k">what to expect</span>two branches, and the average swings through zero and back'
           :'<br><span class="k">what to expect</span>a smooth fade with lifetime about 2g/δ² = '+(2*gg/(dd*dd)).toFixed(1))+
      '<br><span class="k">time</span>'+t.toFixed(1)+' of '+TMAX;
  }
  document.getElementById("rtPlay").onclick=()=>{reset();};
  Dsl.oninput=Gsl.oninput=()=>{reset();};
  reset();
  if(REDUCED){while(running)step();running=false;}
  (function loop(){if(running)step();draw();requestAnimationFrame(loop);})();
})();

/* ================================================================
   BENCH 04 - many neighbors, the bell curve
   ================================================================ */
(function(){
  const cv=document.getElementById("mnDial"),g=setup(cv),ch=document.getElementById("mnChart"),gc=setup(ch);
  const NS=[1,2,5,20,100];let Nn=1;
  const K=40,TMAX=8,G=0.6,D=1.0;             /* each neighbor flips at rate G; total kick size D */
  let ph=[],s=[],t=0,trace=[],running=true;
  const row=document.getElementById("mnN");
  NS.forEach(n=>{const b=document.createElement("button");b.className="btn gate"+(n===Nn?" on":"");b.textContent=n;
    b.onclick=()=>{Nn=n;[].forEach.call(row.children,c=>c.classList.remove("on"));b.classList.add("on");histo();reset();};row.appendChild(b);});
  function histo(){
    const bins=new Array(25).fill(0);
    for(let k=0;k<2000;k++){let x=0;for(let i=0;i<Nn;i++)x+=Math.random()<0.5?-1:1;x/=Math.sqrt(Nn);const b=Math.round((x+3)/6*24);if(b>=0&&b<25)bins[b]++;}
    const mx=Math.max.apply(null,bins);
    document.getElementById("mnHist").innerHTML=bins.map(v=>'<i style="height:'+(100*v/mx).toFixed(1)+'%"></i>').join("");
    let m4=0,m2=0;for(let k=0;k<4000;k++){let x=0;for(let i=0;i<Nn;i++)x+=Math.random()<0.5?-1:1;x/=Math.sqrt(Nn);m2+=x*x;m4+=x*x*x*x;}
    const kurt=(m4/4000)/Math.pow(m2/4000,2);
    document.getElementById("mnread").innerHTML=
      '<span class="k">shape of the field distribution</span>'+(Nn===1?"two spikes":Nn<=5?"lumpy, on its way to a bell":"a bell curve")+
      '<br><span class="k">width σ</span>the same for every N here, by construction'+
      '<br><span class="k">peakedness (3 = Gaussian)</span>'+kurt.toFixed(2);
  }
  function reset(){ph=new Array(K).fill(0);s=[];for(let i=0;i<K;i++){const a=[];for(let j=0;j<Nn;j++)a.push(Math.random()<0.5?-1:1);s.push(a);}t=0;trace=[[0,1]];running=true;}
  function step(){const dt=0.03,kick=D/Math.sqrt(Nn);
    for(let i=0;i<K;i++){let f=0;const a=s[i];for(let j=0;j<Nn;j++){f+=a[j];if(Math.random()<G*dt)a[j]=-a[j];}ph[i]+=kick*f*dt;}
    t+=dt;const av=avgArrow(ph);trace.push([t,Math.hypot(av[0],av[1])]);if(t>=TMAX)running=false;}
  function draw(){
    fanDial(g,cv,ph,{ticks:12});
    const th=sampled(tt=>Cou(tt,D,1/(2*G)),TMAX,200), one=sampled(tt=>Math.abs(Crtn(tt,G,D)),TMAX,200);
    decayChart(gc,ch,{tmax:TMAX,series:[
      {pts:one,col:C("muted"),dash:[2,3],w:1.2,label:"one neighbor",lx:0.3},
      {pts:th,col:C("phase"),dash:[5,3],w:1.6,label:"bell-curve limit",lx:0.62},
      {pts:trace,col:C("one"),w:2.2,label:Nn+(Nn===1?" neighbor":" neighbors")}]});
  }
  histo();reset();
  if(REDUCED){while(running)step();running=false;}
  (function loop(){if(running)step();draw();requestAnimationFrame(loop);})();
})();

/* ================================================================
   BENCH 05 - motional narrowing
   ================================================================ */
(function(){
  const ch=document.getElementById("mwChart"),gc=setup(ch);
  const S=document.getElementById("mwS"),Tc=document.getElementById("mwT");
  const sval=()=>+S.value/100, tval=()=>0.02*Math.pow(10,3*(+Tc.value)/100);
  function draw(){
    const s=sval(),tc=tval(),TMAX=8;
    const exact=sampled(t=>Cou(t,s,tc),TMAX,300), slow=sampled(t=>Math.exp(-s*s*t*t/2),TMAX,300), fast=sampled(t=>Math.exp(-s*s*tc*t),TMAX,300);
    let T2=TMAX;for(let i=0;i<exact.length;i++){if(exact[i][1]<Math.exp(-1)){T2=exact[i][0];break;}}
    decayChart(gc,ch,{tmax:TMAX,series:[
      {pts:slow,col:C("one"),dash:[4,3],w:1.4,label:"slow limit e^(−(σt)²/2)",lx:0.22},
      {pts:fast,col:C("zero"),dash:[4,3],w:1.4,label:"fast limit e^(−σ²τc t)",lx:0.7},
      {pts:exact,col:C("phase"),w:2.4,label:"this noise"}],
      marks:T2<TMAX?[{t:T2,label:"1/e at "+T2.toFixed(2)}]:[]});
    document.getElementById("mwSV").textContent=s.toFixed(2)+" rad per unit time";
    document.getElementById("mwTV").textContent=tc<0.1?tc.toFixed(3):tc.toFixed(2);
    const ratio=s*tc, fast_=ratio<0.3, slow_=ratio>3;
    document.getElementById("mwread").innerHTML=
      '<span class="k">σ × τc, the deciding number</span>'+ratio.toFixed(2)+' &nbsp;<span class="regime '+(fast_?"fast":slow_?"slow":"")+'">'+(fast_?"fast noise":slow_?"slow noise":"in between")+'</span>'+
      '<br><span class="k">time to fall to 1/e</span><span class="p">'+(T2<TMAX?T2.toFixed(2):"> "+TMAX)+'</span>'+
      '<br><span class="k">fast-limit prediction 1/(σ²τc)</span>'+(1/(s*s*tc)).toFixed(2)+
      '<br><span class="k">try this</span>keep σ, drag τc to the left. The arrow lives longer.';
  }
  S.oninput=Tc.oninput=draw;redraws.push(draw);draw();
})();

/* ================================================================
   BENCH 06 - T1 and T2, the Bloch ball deforms
   ================================================================ */
(function(){
  const sph=Sphere(document.getElementById("t1Sphere"),{scale:0.36});
  const MIX=document.getElementById("t1Mix"),TT=document.getElementById("t1T");
  const base=[];const NP=220;
  for(let i=0;i<NP;i++){const y=1-2*(i+0.5)/NP,r=Math.sqrt(1-y*y),a=i*2.399963;base.push([r*Math.cos(a),y,r*Math.sin(a)]);}
  let playing=null;
  function upd(){
    const m=+MIX.value/100,t=+TT.value/100*3;
    const G1=m*1.0,Gp=(1-m)*1.0,G2=G1/2+Gp;
    const ex=Math.exp(-G2*t),ez=Math.exp(-G1*t);
    sph.points=base.map(p=>[p[0]*ex,p[1]*ex,1+(p[2]-1)*ez,p[2]>=0?C("zero"):C("one")]);
    const rx=ex,rz=1-ez,RL=Math.hypot(rx,rz)||1;sph.r=[rx/RL,0,rz/RL];sph.len=RL;sph.draw();
    document.getElementById("t1MixV").textContent=m<0.2?"mostly rate wobble":m>0.8?"mostly flips":"a mix";
    document.getElementById("t1TV").textContent=t.toFixed(2);
    const T1=G1>1e-9?(1/G1).toFixed(2):"∞",Tp=Gp>1e-9?(1/Gp).toFixed(2):"∞",T2=(1/G2).toFixed(2);
    document.getElementById("t1read").innerHTML=
      '<span class="k">T₁, from flips</span>'+T1+
      '<br><span class="k">T_φ, from rate wobble</span>'+Tp+
      '<br><span class="k">T₂ = 1 / (1/2T₁ + 1/T_φ)</span><span class="p">'+T2+'</span>'+
      '<br><span class="k">equator arrow now</span>'+ex.toFixed(2)+' of its length'+
      '<br><span class="k">the cloud</span>'+(m<0.2?"flattens into a line along the axis, poles kept":m>0.8?"sinks toward the ground pole, poles not kept":"flattens and sinks");
  }
  MIX.oninput=TT.oninput=()=>{if(playing){cancelAnimationFrame(playing);playing=null;document.getElementById("t1Play").textContent="Play";}upd();};
  document.getElementById("t1Play").onclick=function(){
    const btn=this;if(playing){cancelAnimationFrame(playing);playing=null;btn.textContent="Play";return;}
    btn.textContent="Stop";TT.value=0;
    (function step(){TT.value=+TT.value+0.5;if(+TT.value>=100){TT.value=100;upd();playing=null;btn.textContent="Play";return;}upd();playing=requestAnimationFrame(step);})();
  };
  redraws.push(upd);upd();
})();

/* ================================================================
   BENCH 07 - spin echo
   ================================================================ */
(function(){
  const cv=document.getElementById("ecDial"),g=setup(cv),ch=document.getElementById("ecChart"),gc=setup(ch);
  const Tc=document.getElementById("ecT"),ON=document.getElementById("ecOn");
  const K=40,TMAX=4,S=1.0;let ph=[],x=[],t=0,trace=[],running=false,flipped=false;
  const tval=()=>0.05*Math.pow(10,3*(+Tc.value)/100);
  function reset(){ph=new Array(K).fill(0);x=[];for(let i=0;i<K;i++)x.push(gauss()*S);t=0;trace=[[0,1]];flipped=false;running=true;}
  function step(){const dt=0.03,tc=tval();for(let i=0;i<K;i++){ph[i]+=x[i]*dt;x[i]=ouStep(x[i],S,tc,dt);}t+=dt;
    if(ON.checked&&!flipped&&t>=TMAX/2){for(let i=0;i<K;i++)ph[i]=-ph[i];flipped=true;}
    const av=avgArrow(ph);trace.push([t,Math.hypot(av[0],av[1])]);if(t>=TMAX)running=false;}
  function draw(){
    fanDial(g,cv,ph,{ticks:12,cap:flipped?"after the flip":"before the flip"});
    const tc=tval(),free=sampled(tt=>Cou(tt,S,tc),TMAX,200);
    decayChart(gc,ch,{tmax:TMAX,series:[
      {pts:free,col:C("one"),dash:[4,3],w:1.5,label:"no flip, exact",lx:0.75},
      {pts:trace,col:C("zero"),w:2.2,label:"this run"}],
      marks:ON.checked?[{t:TMAX/2,label:"flip"}]:[]});
    document.getElementById("ecBar").style.width=(100*t/TMAX)+"%";
    document.getElementById("ecTV").textContent=tc<0.1?tc.toFixed(3):tc.toFixed(2);
    const ratio=S*tc;
    document.getElementById("ecread").innerHTML=
      '<span class="k">noise regime</span><span class="regime '+(ratio>3?"slow":ratio<0.3?"fast":"")+'">'+(ratio>3?"slow":ratio<0.3?"fast":"in between")+'</span>'+
      '<br><span class="k">arrow at the end, no flip</span>'+Cou(TMAX,S,tc).toFixed(2)+
      '<br><span class="k">arrow at the end, with flip</span><span class="z">'+CouEcho(TMAX,S,tc).toFixed(2)+'</span>'+
      (running?'<br><span class="k">time</span>'+t.toFixed(1)+' of '+TMAX:'<br><span class="k">this run ended at</span>'+(trace.length?trace[trace.length-1][1].toFixed(2):"–"));
  }
  document.getElementById("ecPlay").onclick=()=>reset();
  Tc.oninput=()=>{if(!running)draw();};ON.onchange=()=>{if(!running)draw();};
  reset();
  if(REDUCED){while(running)step();}
  (function loop(){if(running)step();draw();requestAnimationFrame(loop);})();
})();

/* ================================================================
   BENCH 08 - sweet spot
   ================================================================ */
(function(){
  const cv=document.getElementById("ssChart"),g=setup(cv);
  const Bs=document.getElementById("ssB"),Ns=document.getElementById("ssN");
  const w=B=>1-0.9*B*B;
  function draw(){
    const B=+Bs.value/100,dB=+Ns.value/100;
    const A=frame(g,cv,{l:46,r:16,t:22,b:36});
    const X=b=>A.l+A.w*(b+1.1)/2.2,Y=v=>A.b-A.h*v/1.05;
    [0,0.5,1].forEach(v=>{line(g,A.l,Y(v),A.r,Y(v),C("grid"),1);axisText(g,v.toFixed(1),A.l-6,Y(v),"right","middle",C("faint"),9);});
    [-1,-0.5,0,0.5,1].forEach(b=>axisText(g,b.toFixed(1),X(b),A.b+12,"center","middle",C("faint"),9));
    /* field wobble band */
    g.fillStyle=hex(C("one"),0.16);g.fillRect(X(B-dB),A.t,X(B+dB)-X(B-dB),A.h);
    /* resulting rate band */
    let lo=1e9,hi=-1e9;for(let k=0;k<=40;k++){const v=w(B-dB+2*dB*k/40);lo=Math.min(lo,v);hi=Math.max(hi,v);}
    g.fillStyle=hex(C("phase"),0.18);g.fillRect(A.l,Y(hi),A.w,Y(lo)-Y(hi));
    /* curve */
    g.strokeStyle=C("zero");g.lineWidth=2.4;g.beginPath();for(let k=0;k<=200;k++){const b=-1.1+2.2*k/200,x=X(b),y=Y(w(b));k?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();
    /* operating point + tangent */
    const slope=-1.8*B;g.strokeStyle=C("ink-2");g.lineWidth=1.2;g.setLineDash([5,4]);g.beginPath();g.moveTo(X(B-0.3),Y(w(B)-0.3*slope));g.lineTo(X(B+0.3),Y(w(B)+0.3*slope));g.stroke();g.setLineDash([]);
    g.fillStyle=C("bench");g.beginPath();g.arc(X(B),Y(w(B)),7,0,7);g.fill();g.fillStyle=C("phase");g.beginPath();g.arc(X(B),Y(w(B)),5,0,7);g.fill();
    axisText(g,"QUBIT CLOCK RATE VS BIAS FIELD",A.l,A.t-11,"left","middle",C("faint"),8.6);
    axisText(g,"bias field B →",A.r,A.b+27,"right","middle",C("faint"),9);
    axisText(g,"field wobble",X(B),A.t+8,"center","middle",C("one"),9);
    axisText(g,"rate wobble",A.l+4,Y((lo+hi)/2)-(hi-lo>0.06?0:10),"left","middle",C("phase"),9);
    axisText(g,"sweet spot",X(0),Y(1)-12,"center","middle",C("zero"),9);
    const first=Math.abs(slope)*dB,second=0.9*dB*dB;
    document.getElementById("ssBV").textContent=B.toFixed(2);document.getElementById("ssNV").textContent="±"+dB.toFixed(2);
    document.getElementById("ssread").innerHTML=
      '<span class="k">slope at the operating point</span>'+slope.toFixed(2)+
      '<br><span class="k">rate wobble, first order</span><span class="p">'+first.toFixed(3)+'</span> = |slope| × δB'+
      '<br><span class="k">rate wobble, second order</span>'+second.toFixed(4)+' = curvature × δB²'+
      '<br><span class="k">compared with biasing at B = −1</span>'+(first>1e-6?(1.8*dB/first).toFixed(1)+'× smaller':"first order gone, only second order left");
  }
  Bs.oninput=Ns.oninput=draw;redraws.push(draw);draw();
})();

/* ================================================================
   BENCH 09 - three platforms
   ================================================================ */
(function(){
  const cv=document.getElementById("plChart"),g=setup(cv);
  const P=[
    {name:"Spin in diamond (NV center)",sub:"nuclear spins of carbon-13 atoms, a few nanometers away",
     s:1.0,tc:40,s2:null,
     facts:[["nearest neighbor","<b>Nuclear spins</b> of the 1% of carbon atoms that are carbon-13. Magnetic, 1/r³."],
            ["fast or slow","<b>Slow.</b> Nuclear spins flip on millisecond timescales, far slower than the electron pointer turns."],
            ["what it costs","T₂* of a few microseconds. The pointers fan out with a bell-shaped spread."],
            ["what helps","The <b>echo</b>, which stretches T₂ to hundreds of microseconds or more. And growing the diamond from carbon-12 only, which removes the neighbors altogether."]]},
    {name:"Superconducting transmon",sub:"charged defects hopping inside the oxide layers of the chip",
     s:1.0,tc:15,s2:null,
     facts:[["nearest neighbor","<b>Two-level defects</b> in amorphous oxide, a charge that tunnels between two sites. Electric."],
            ["fast or slow","<b>Slow, and with a twist.</b> The defects come in all speeds, which gives 1/f noise. The slow ones dominate the dephasing."],
            ["what it costs","Tens to hundreds of microseconds, with the exact number set by the chip's surfaces and interfaces."],
            ["what helps","The <b>sweet spot</b>, built into the transmon design so the rate barely depends on charge at all. Cleaner surfaces. Keeping the qubit's field away from lossy interfaces."]]},
    {name:"Molecular spin qubit in a liquid",sub:"solvent dipoles reorienting in picoseconds, plus hydrogen nuclei on the ligands",
     s:2.6,tc:0.03,s2:{s:0.55,tc:40,label:"ligand nuclear spins"},
     facts:[["nearest neighbor","<b>Solvent dipoles</b>, electric, which make large fields but reorient in picoseconds. And <b>hydrogen nuclei</b> on the ligands, magnetic and slow."],
            ["fast or slow","<b>Both.</b> The solvent field is fast and already motionally narrowed, which is why a huge field can do little harm. The nuclear spins are slow and usually set the limit."],
            ["what it costs","Microseconds at room temperature in favorable cases, set mostly by the slow nuclear spins."],
            ["what helps","<b>Deuteration</b> of the ligands and solvent, which swaps hydrogen for a nucleus with a smaller magnet. The echo, for the slow part. And keeping the solvent mobile, since freezing it turns fast noise into slow noise."]]}];
  let cur=0;
  const row=document.getElementById("plat");
  P.forEach((p,i)=>{const b=document.createElement("button");b.className=i===cur?"on":"";b.innerHTML="<b>"+p.name+"</b><small>"+p.sub+"</small>";
    b.onclick=()=>{cur=i;[].forEach.call(row.children,c=>c.classList.remove("on"));b.classList.add("on");draw();};row.appendChild(b);});
  function draw(){
    const p=P[cur],TMAX=10;
    const series=[{pts:sampled(t=>Cou(t,p.s,p.tc),TMAX,300),col:p.s*p.tc>3?C("one"):C("zero"),w:2.4,label:(p.s*p.tc>3?"slow noise":"fast noise")}];
    if(p.s2)series.push({pts:sampled(t=>Cou(t,p.s2.s,p.s2.tc),TMAX,300),col:C("one"),dash:[4,3],w:1.6,label:p.s2.label});
    decayChart(g,cv,{tmax:TMAX,series:series,title:"average arrow length, relative time units"});
    document.getElementById("plFacts").innerHTML=p.facts.map(f=>"<dt>"+f[0]+"</dt><dd>"+f[1]+"</dd>").join("")+
      "<dt>this model</dt><dd>σ = "+p.s.toFixed(2)+", τ<sub>c</sub> = "+p.tc+", so σ×τ<sub>c</sub> = "+(p.s*p.tc).toFixed(2)+
      (p.s2?"; the dashed curve uses σ = "+p.s2.s+", τ<sub>c</sub> = "+p.s2.tc:"")+"</dd>";
  }
  redraws.push(draw);draw();
})();

/* ================================================================
   table of contents + scroll spy
   ================================================================ */
(function(){
  const toc=document.getElementById("toc");
  const secs=[].slice.call(document.querySelectorAll("section[data-title]"));
  secs.forEach(function(s){const a=document.createElement("a");a.href="#"+s.id;a.textContent=s.dataset.title;a.dataset.for=s.id;toc.appendChild(a);});
  const links={};[].forEach.call(toc.children,a=>links[a.dataset.for]=a);
  if("IntersectionObserver" in window){
    const io=new IntersectionObserver(function(ents){ents.forEach(function(e){if(e.isIntersecting){
      Object.keys(links).forEach(k=>links[k].classList.remove("on"));links[e.target.id].classList.add("on");}});},
      {rootMargin:"-45% 0px -50% 0px"});
    secs.forEach(s=>io.observe(s));
  }
})();

/* ================================================================
   QUICK CHECKS - answer first, then feedback and the solution
   quizEngine(bank, storageKey) renders every .quiz[data-q] mount
   ================================================================ */
function quizEngine(QUIZ,KEY){
  let state={};
  try{state=JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch(e){state={};}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}}
  function st(id){return state[id]||(state[id]={tries:0,done:false,first:null,solved:false});}

  function parseNum(s){
    s=String(s||"").trim().replace(/,/g,"").replace(/\s+/g,"").replace(/°|%|ns$/g,"");
    if(!s)return NaN;
    if(/^-?[\d.]+$/.test(s))return parseFloat(s);
    if(/^[\d.^*+\-/()]+$/.test(s)){
      try{const v=Function('"use strict";return ('+s.replace(/\^/g,"**")+")")();return typeof v==="number"&&isFinite(v)?v:NaN;}catch(e){return NaN;}
    }
    return NaN;
  }

  function render(Q,mount){
    const S=st(Q.id);
    mount.innerHTML="";
    const head=document.createElement("div");head.className="qh";
    head.innerHTML='<span>Quick check · section '+Q.sec+'</span><span class="st" id="'+Q.id+'st"></span>';
    const qt=document.createElement("div");qt.className="qt";qt.innerHTML=Q.q;
    mount.appendChild(head);mount.appendChild(qt);
    const fb=document.createElement("div");fb.className="fb";fb.hidden=true;
    const acts=document.createElement("div");acts.className="acts";
    const sol=document.createElement("div");sol.className="sol";sol.hidden=true;sol.innerHTML="<b>Solution.</b> "+Q.sol;
    const showSol=document.createElement("button");showSol.className="btn ghost";showSol.textContent="Show solution";
    const again=document.createElement("button");again.className="btn ghost";again.textContent="Try again";again.hidden=true;
    let inputs=[];

    function status(){
      const el=document.getElementById(Q.id+"st");
      if(!el)return;
      el.textContent=S.done?(S.first?"correct first time":"correct after "+S.tries+(S.tries===1?" try":" tries")):S.solved?"solution shown":(S.tries?S.tries+(S.tries===1?" try":" tries"):"");
      tally();
    }
    function finish(correct,msg){
      S.tries++;
      if(correct&&!S.done){S.done=true;if(S.first===null)S.first=(S.tries===1);}
      if(!correct&&S.first===null)S.first=false;
      save();
      fb.hidden=false;fb.className="fb "+(correct?"ok":"no");
      fb.innerHTML=(correct?"<b>Correct.</b> ":"<b>Not quite.</b> ")+msg;
      if(correct){sol.hidden=false;showSol.hidden=true;again.hidden=true;inputs.forEach(i=>i.disabled=true);}
      else{again.hidden=false;}
      status();
    }
    function reveal(){S.solved=true;save();sol.hidden=false;showSol.hidden=true;status();}

    if(Q.type==="mc"){
      const opts=document.createElement("div");opts.className="opts";
      Q.opts.forEach(function(o,i){
        const b=document.createElement("button");b.className="opt";b.type="button";
        b.innerHTML='<span class="L">'+"abcd"[i]+'</span><span>'+o[0]+'</span>';
        b.onclick=function(){
          if(S.done)return;
          [].forEach.call(opts.children,c=>c.classList.remove("wrong"));
          const correct=(i===Q.ans);
          b.classList.add(correct?"right":"wrong");
          if(correct){[].forEach.call(opts.children,c=>c.disabled=true);}
          finish(correct,correct?"":o[1]);
        };
        opts.appendChild(b);inputs.push(b);
      });
      mount.appendChild(opts);
      again.onclick=()=>{[].forEach.call(opts.children,c=>c.classList.remove("wrong"));fb.hidden=true;again.hidden=true;};
    }else{
      const row=document.createElement("div");row.className="num";
      const inp=document.createElement("input");inp.type="text";inp.inputMode="decimal";inp.placeholder="your answer";inp.id=Q.id+"in";inp.setAttribute("aria-label","answer for "+Q.id);
      const unit=document.createElement("span");unit.className="u";unit.textContent=Q.unit;
      const chk=document.createElement("button");chk.className="btn";chk.textContent="Check";
      function submit(){
        if(S.done)return;
        const v=parseNum(inp.value);
        if(isNaN(v)){fb.hidden=false;fb.className="fb no";fb.innerHTML="Enter a number. Powers like <b>2^7</b> are fine.";return;}
        if(Q.ok(v))finish(true,"");
        else if(Q.near&&Q.near(v))finish(true,Q.nearMsg||"Close enough.");
        else finish(false,Q.hint(v));
      }
      chk.onclick=submit;inp.addEventListener("keydown",e=>{if(e.key==="Enter")submit();});
      row.appendChild(inp);row.appendChild(unit);row.appendChild(chk);
      mount.appendChild(row);inputs.push(inp,chk);
      again.onclick=()=>{fb.hidden=true;again.hidden=true;inp.focus();};
    }
    showSol.onclick=reveal;
    acts.appendChild(again);acts.appendChild(showSol);
    mount.appendChild(fb);mount.appendChild(acts);mount.appendChild(sol);
    if(S.done){sol.hidden=false;showSol.hidden=true;inputs.forEach(i=>i.disabled=true);
      if(Q.type==="mc"){const b=mount.querySelectorAll(".opt")[Q.ans];if(b)b.classList.add("right");}
      fb.hidden=false;fb.className="fb ok";fb.innerHTML="<b>Correct.</b> Answered earlier.";}
    else if(S.solved){sol.hidden=false;showSol.hidden=true;}
    status();
  }
  function tally(){
    const el=document.getElementById("quizTally");if(!el)return;
    const done=QUIZ.filter(Q=>st(Q.id).done).length, first=QUIZ.filter(Q=>st(Q.id).done&&st(Q.id).first).length;
    el.className="verdict "+(done===QUIZ.length?"good":"");
    el.innerHTML="<b>Your quick checks.</b> "+done+" of "+QUIZ.length+" answered correctly"+(done?", "+first+" on the first try":"")+"."+
      (done<QUIZ.length?" The unanswered ones are back in sections "+QUIZ.filter(Q=>!st(Q.id).done).map(Q=>Q.sec).join(", ")+".":" Every section's question is done.")+
      ' <button class="btn ghost" id="quizReset" style="margin-left:8px">Reset</button>';
    const r=document.getElementById("quizReset");
    if(r)r.onclick=()=>{state={};save();QUIZ.forEach(Q=>{const m=document.querySelector('.quiz[data-q="'+Q.id+'"]');if(m)render(Q,m);});tally();};
  }
  QUIZ.forEach(Q=>{const m=document.querySelector('.quiz[data-q="'+Q.id+'"]');if(m)render(Q,m);});
  tally();
}

quizEngine([
  {id:"q1",sec:"14.2",type:"num",unit:"ns",
   q:"A qubit ticks at 1 GHz. Its field is 1% too high. How long until its pointer is a quarter turn ahead of a perfect reference?",
   ok:v=>v>=22&&v<=28,
   hint:v=>Math.abs(v-250)<=10?"250 ns would be right for a 1 MHz error. Here the error is 1% of 1 GHz, which is 10 MHz."
          :Math.abs(v-100)<=5?"100 ns is one full extra cycle at 10 MHz. The question asks for a quarter turn."
          :Math.abs(v-0.25)<0.05?"A quarter of a cycle, yes, but of the 10 MHz error, not of the 1 GHz clock. Convert to time."
          :"The extra rate is 1% × 1 GHz = 10 MHz. A quarter turn is a quarter of one cycle at that extra rate.",
   sol:"The extra rate is 10 MHz, so the qubit gains one full cycle on the reference every 100 ns. A quarter turn takes a quarter of that, <b>25 ns</b>. A one percent field error costs you the phase in a few tens of nanoseconds. That is why nobody tolerates a steady offset and everybody calibrates it away."},
  {id:"q2",sec:"14.3",type:"mc",
   q:"A single slow neighbor. The average arrow has just shrunk to zero. What happens next?",
   opts:[
     ["It stays at zero. The phase is gone.","With one slow neighbor the runs are in two clean branches, not a blur. Watch the dial: the branches keep turning and meet again on the far side."],
     ["It grows back.",null],
     ["It flips to point the opposite way and stays there.","It does swing negative, since the two branches meet on the far side, but it does not stay. The neighbor keeps flipping and the branches keep moving."],
     ["The qubit relaxes to |0⟩.","Nothing here kicks the pointer off the equator. A rate wobble changes only the phase, never the latitude."]],
   ans:1,
   sol:"<b>It grows back.</b> One slow neighbor splits the runs into a fast branch and a slow branch. When they are a half turn apart the average is zero. When they are a full turn apart it is back to full length. The average oscillates. Only with many neighbors, or a fast one, does the fan turn into a blur that never returns."},
  {id:"q3",sec:"14.5",type:"mc",
   q:"Warming the solvent around a molecular qubit makes its dipoles reorient faster, with the same size of field. What happens to T₂ from that noise?",
   opts:[
     ["It gets shorter. More motion, more noise.","The size of the field did not change. Only its memory time did, and a shorter memory time means the kicks cancel before they add up."],
     ["It gets longer.",null],
     ["It stays the same. Only the size of the field matters.","Size is only half the story. The damage rate is σ² × τ_c, and the memory time τ_c just dropped."],
     ["It drops to zero. Fast noise destroys phase instantly.","The opposite. Noise that changes faster than the pointer can respond averages out. That is motional narrowing."]],
   ans:1,
   sol:"<b>It gets longer.</b> The damage rate for fast noise is σ²τ<sub>c</sub>. Keep σ and shrink τ<sub>c</sub> and the rate falls. This is why a molecule in a warm, mobile solvent can hold its phase despite sitting in enormous fluctuating electric fields, and why freezing the solvent can make things worse, since the same fields are now slow."},
  {id:"q4",sec:"14.6",type:"num",unit:"µs",
   q:"A qubit has T₁ = 100 µs and pure dephasing time T_φ = 50 µs. What is T₂?",
   ok:v=>v>=38&&v<=42,
   hint:v=>Math.abs(v-33.3)<1?"That is 1/(1/T₁ + 1/T_φ). The relaxation term enters as 1/(2T₁), not 1/T₁."
          :Math.abs(v-50)<1?"That is T_φ alone. Flips cost phase too, at half their rate."
          :Math.abs(v-150)<1?"Times do not add. Rates add: 1/T₂ = 1/(2T₁) + 1/T_φ."
          :Math.abs(v-66.7)<1?"Close to 1/(1/T₁ + 1/(2T_φ)). The factor of two goes on T₁, not on T_φ."
          :"Rates add. 1/T₂ = 1/(2T₁) + 1/T_φ. Then invert.",
   sol:"1/T₂ = 1/(2 × 100) + 1/50 = 0.005 + 0.020 = 0.025 per µs, so <b>T₂ = 40 µs</b>. Even with no rate wobble at all, T₂ could never exceed 2T₁ = 200 µs, since every flip also scrambles the phase."},
  {id:"q5",sec:"14.7",type:"mc",
   q:"Which noise does the echo remove?",
   opts:[
     ["Noise that holds still for the whole sequence",null],
     ["Noise that changes faster than the sequence","If the field error in the second half differs from the first half, the mirror trick does not cancel it. Fast noise is what the echo cannot touch."],
     ["All noise, if the flip is done well","A perfect flip still only reverses what was accumulated. It cannot cancel an error that has not happened yet and is about to be different."],
     ["Only magnetic noise, never electric","The echo does not care what makes the field. It cares only whether the field error is the same before and after the flip."]],
   ans:0,
   sol:"<b>Noise that holds still for the whole sequence.</b> The flip mirrors every pointer. The same field error that pushed a pointer ahead in the first half pushes it back in the second half. If the field error changed in between, the two halves no longer cancel. Slow noise is undone. Fast noise is not, but fast noise was already the gentler kind."},
  {id:"q6",sec:"14.8",type:"mc",
   q:"At the sweet spot the slope of the rate-versus-field curve is zero. Is the qubit now immune to field wobble?",
   opts:[
     ["Yes, completely. Zero slope means zero sensitivity.","Zero slope kills the first-order shift. The curve is still curved, so a wobble δB still shifts the rate by curvature × δB²."],
     ["No. A second-order shift proportional to δB² remains.",null],
     ["No. The sweet spot only works against magnetic noise.","Sweet spots exist for whichever field the curve is drawn against. The transmon's sweet spot is against charge, an electric effect."],
     ["No. At the sweet spot T₁ becomes zero.","The sweet spot is about the rate, which is a T₂ matter. It does nothing to flips one way or the other."]],
   ans:1,
   sol:"<b>No, a second-order shift remains.</b> At the top of the curve the shift goes as δB², which for a small wobble is far smaller than δB but is not zero. The bench shows the horizontal band shrinking to a sliver, not vanishing. The transmon design flattens the curve so hard that even the second-order term is negligible, which is why it can ignore charge noise almost entirely."},
  {id:"q7",sec:"14.9",type:"mc",
   q:"Which platform's dominant field noise is already motionally narrowed, so that a large field does little harm?",
   opts:[
     ["The spin in diamond, from carbon-13 nuclear spins","Those nuclear spins flip on millisecond timescales, far slower than the pointer turns. That is slow noise, and it is why the echo helps so much there."],
     ["The transmon, from charged defects in its oxides","The defects that matter are the slow ones, which is what gives 1/f noise. Slow, not narrowed."],
     ["The molecular qubit in a liquid, from solvent dipoles",null],
     ["None of them. Motional narrowing is only a theoretical limit.","It is the everyday situation in liquids. Solvent dipoles reorient in picoseconds, thousands of times faster than the qubit pointer turns."]],
   ans:2,
   sol:"<b>The molecular qubit in a liquid.</b> Solvent dipoles make large electric fields but reorient in picoseconds, so the qubit feels only their average. Its coherence is then set by the slow part of its environment, the hydrogen nuclei on the ligands, which is why deuteration helps and why freezing the solvent, which turns fast noise into slow noise, can make things worse rather than better."}
],"waf-quiz-v1");

})();