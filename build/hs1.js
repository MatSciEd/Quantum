(function(){
"use strict";
const REDUCED=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function norm3(a){const m=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/m,a[1]/m,a[2]/m];}
const D2R=Math.PI/180, R2D=180/Math.PI;
const KS=[2,3,4,5,6,8,12,16,32,64];
function gauss(){let u=0,v=0;while(u===0)u=Math.random();while(v===0)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
function tocBuild(){
  const toc=document.getElementById("toc");if(!toc)return;
  const secs=[].slice.call(document.querySelectorAll("section[data-title]"));
  secs.forEach(function(s){const a=document.createElement("a");a.href="#"+s.id;a.textContent=s.dataset.title;a.dataset.for=s.id;toc.appendChild(a);});
  const links={};[].forEach.call(toc.children,a=>links[a.dataset.for]=a);
  if("IntersectionObserver" in window){
    const io=new IntersectionObserver(function(ents){ents.forEach(function(e){if(e.isIntersecting){
      Object.keys(links).forEach(k=>links[k].classList.remove("on"));links[e.target.id].classList.add("on");}});},{rootMargin:"-45% 0px -50% 0px"});
    secs.forEach(s=>io.observe(s));
  }
}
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
      tag([0,0,1.34],opt.pole0||"|0⟩",C("zero"),b);
      tag([0,0,-1.34],opt.pole1||"|1⟩",C("one"),b);
      if(!S.small&&!opt.noSide){
        tag([1.3,0,0],opt.side||"|+⟩",C("muted"),b);
        tag([-1.3,0,0],opt.side2||"|−⟩",C("muted"),b);
        tag([0,1.3,0],opt.side3||"|i⟩",C("muted"),b);
        tag([0,-1.3,0],opt.side4||"|−i⟩",C("muted"),b);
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
    if(S.second){arrow([0,0,0],S.second.r,S.second.c||C("phase"),b,2.6);
      if(S.second.label){tag(S.second.r.map(v=>v*1.18),S.second.label,S.second.c||C("phase"),b);}}
    if(S.mainLabel){tag(rv.map(v=>v*1.18),S.mainLabel,rv[2]>=0?C("zero"):C("one"),b);}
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

/* ================= shared bits for page 1 ================= */
function rotAxis(v,ax,ang){const n=norm3(ax),c=Math.cos(ang),s=Math.sin(ang),d=n[0]*v[0]+n[1]*v[1]+n[2]*v[2];
  const cr=[n[1]*v[2]-n[2]*v[1],n[2]*v[0]-n[0]*v[2],n[0]*v[1]-n[1]*v[0]];
  return [v[0]*c+cr[0]*s+n[0]*d*(1-c),v[1]*c+cr[1]*s+n[1]*d*(1-c),v[2]*c+cr[2]*s+n[2]*d*(1-c)];}
const TIP_AXIS=[Math.SQRT1_2,0,Math.SQRT1_2];
const p0h=h=>(1+h)/2;                                   /* height rule */
function vecOf(thDeg,phDeg){const T=thDeg*D2R,P=(phDeg||0)*D2R;return [Math.sin(T)*Math.cos(P),Math.sin(T)*Math.sin(P),Math.cos(T)];}
function pctBars(el,p0){bars(el,p0,1-p0);}
function drawRuler(g,cv,h,col){
  clear(g,cv,C("bench"));
  const W=cv._w,H=cv._h,x=W*0.42,top=24,bot=H-24;
  const Y=v=>bot-(bot-top)*(v+1)/2;
  line(g,x,top,x,bot,C("rule-strong"),2);
  [-1,-0.5,0,0.5,1].forEach(v=>{line(g,x-6,Y(v),x+6,Y(v),C("ink-2"),1.2);axisText(g,(v>0?"+":"")+v.toFixed(1),x+12,Y(v),"left","middle",C("muted"),9.5);});
  g.fillStyle=hex(col,0.25);g.fillRect(x-14,Y(h),28,Y(-1)-Y(h));
  g.fillStyle=col;g.beginPath();g.moveTo(x-14,Y(h));g.lineTo(x-4,Y(h)-6);g.lineTo(x-4,Y(h)+6);g.closePath();g.fill();
  axisText(g,"height "+(h>=0?"+":"")+h.toFixed(2),x,H-8,"center","middle",col,9.5);
}

/* ================= hero ================= */
(function(){
  const sph=Sphere(document.getElementById("heroSphere"),{showPhase:false,scale:0.33,pole0:"0",pole1:"1",noSide:true});
  let t=0.4,spin=true;
  document.getElementById("heroSphere").addEventListener("pointerdown",()=>{spin=false;});
  if(REDUCED){sph.r=vecOf(55,40);sph.draw();return;}
  (function loop(){if(spin)sph.az=-0.72+Math.sin(t*0.12)*0.5;t+=0.016;sph.r=vecOf(60+18*Math.sin(t*0.4),t*35);sph.draw();requestAnimationFrame(loop);})();
})();

/* ================= 01 switches ================= */
(function(){
  const bits=[1,0,1,1];const reg=document.getElementById("reg");
  function render(){
    reg.innerHTML="";
    bits.forEach(function(b,i){const el=document.createElement("button");el.className="tg"+(b?" on":"");
      el.innerHTML='<span>'+["8s","4s","2s","1s"][i]+'</span><span class="knob"></span><span class="val">'+b+'</span>';
      el.setAttribute("aria-label","switch worth "+[8,4,2,1][i]+" is "+b);el.onclick=()=>{bits[i]^=1;render();};reg.appendChild(el);});
    const v=bits.reduce((s,b)=>s*2+b,0);
    document.getElementById("regread").innerHTML=
      '<span class="k">the pattern</span>'+bits.join("")+
      '<br><span class="k">as a number</span>'+bits.map((b,i)=>b?[8,4,2,1][i]:null).filter(x=>x!==null).join(" + ")+(v?" = ":"")+'<span class="z">'+v+'</span>'+
      '<br><span class="k">patterns four switches can make</span>2 × 2 × 2 × 2 = <span class="z">16</span>';
    let h="<tr><th>switches</th><th>patterns</th></tr>";
    [1,2,3,4,5,8,10,20].forEach(n=>{h+="<tr><td"+(n===4?' class="hi"':'')+">"+n+"</td><td class='out"+(n===4?" hi":"")+"'>"+(Math.pow(2,n)).toLocaleString()+"</td></tr>";});
    document.getElementById("pattbl").innerHTML=h;
  }
  render();
})();

/* ================= 02 coins ================= */
(function(){
  const W=document.getElementById("cnW");let last=[];
  function paint(){
    const p=+W.value/100;
    document.getElementById("cnWV").textContent=W.value+"%";
    document.getElementById("cnRow").innerHTML=last.length?last.map(r=>'<span class="coin '+(r?"o":"z")+'">'+r+'</span>').join(""):'<span style="font-family:\'IBM Plex Mono\',monospace;font-size:.866rem;color:var(--faint)">no flips yet</span>';
    const z=last.filter(r=>r===0).length,n=last.length;
    pctBars(document.getElementById("cnbars"),n?z/n:p);
    document.getElementById("cnread").innerHTML=
      '<span class="k">the weight, which you never see directly</span>'+W.value+'% heads'+
      (n?'<br><span class="k">what the pile of '+n+' flips says</span><span class="z">'+Math.round(100*z/n)+'% heads</span>, '+z+' of '+n:'<br><span class="k">what one flip says</span>a 0 or a 1, and nothing about the weight');
  }
  document.getElementById("cnOne").onclick=()=>{const r=Math.random()<+W.value/100?0:1;const o=document.getElementById("cnOut");o.textContent=r;o.className="outcome "+(r?"o":"z");last.push(r);if(last.length>100)last.shift();paint();};
  document.getElementById("cnMany").onclick=()=>{last=[];for(let i=0;i<100;i++)last.push(Math.random()<+W.value/100?0:1);paint();};
  W.oninput=()=>{last=[];const o=document.getElementById("cnOut");o.textContent="·";o.className="outcome";paint();};
  redraws.push(paint);paint();
})();

/* ================= 03 the arrow ================= */
(function(){
  const sph=Sphere(document.getElementById("arSphere"),{scale:0.35,pole0:"0",pole1:"1",noSide:true});
  const rc=document.getElementById("arRuler"),rg=setup(rc);
  const TH=document.getElementById("arTh");
  const presets=[["straight up",0],["a bit tilted",30],["sideways",90],["mostly down",140],["straight down",180]];
  const pp=document.getElementById("arPresets");
  presets.forEach(p=>{const b=document.createElement("button");b.className="btn gate";b.textContent=p[0];b.onclick=()=>{TH.value=p[1];upd();};pp.appendChild(b);});
  function upd(){
    const th=+TH.value,h=Math.cos(th*D2R),p=p0h(h);
    sph.r=vecOf(th,25);sph.len=1;sph.draw();
    drawRuler(rg,rc,h,h>=0?C("zero"):C("one"));
    document.getElementById("arThV").textContent=th+"°";
    document.getElementById("arPct").innerHTML=Math.round(100*p)+"%<small>probability of reading 0 · (1 + "+(h>=0?"":"−")+Math.abs(h).toFixed(2)+") / 2</small>";
    pctBars(document.getElementById("arbars"),p);
  }
  TH.oninput=upd;redraws.push(upd);upd();
})();

/* ================= 04 looking ================= */
(function(){
  const sph=Sphere(document.getElementById("lkSphere"),{scale:0.35,pole0:"0",pole1:"1",noSide:true});
  const TH=document.getElementById("lkTh");
  let looked=null,anim=null;
  function state(){return looked===null?vecOf(+TH.value,25):(looked===0?[0,0,1]:[0,0,-1]);}
  function paint(){
    sph.r=state();sph.len=1;sph.ghost=looked!==null?vecOf(+TH.value,25):null;sph.draw();
    document.getElementById("lkThV").textContent=TH.value+"°";
    const p=p0h(Math.cos(+TH.value*D2R));
    document.getElementById("lkCap").textContent=looked===null?"prepared, not yet looked at":"looked at: the arrow is now at "+looked+" and stays there";
    document.getElementById("lkread").innerHTML=
      '<span class="k">probability of 0 from the height</span>'+Math.round(100*p)+'%'+
      (looked===null?'<br><span class="k">arrow</span>tilted, no one has looked':'<br><span class="k">arrow</span>at pole '+looked+'. Look again and you get '+looked+' for certain.');
  }
  function look(){
    if(looked===null){const p=p0h(Math.cos(+TH.value*D2R));looked=Math.random()<p?0:1;}
    const o=document.getElementById("lkOut");o.textContent=looked;o.className="outcome "+(looked?"o":"z");paint();
  }
  document.getElementById("lkLook").onclick=look;
  document.getElementById("lkReset").onclick=()=>{looked=null;const o=document.getElementById("lkOut");o.textContent="·";o.className="outcome";paint();};
  document.getElementById("lkMany").onclick=()=>{const p=p0h(Math.cos(+TH.value*D2R));let z=0;for(let i=0;i<200;i++)if(Math.random()<p)z++;
    document.getElementById("lkread").innerHTML+='<br><span class="k">200 fresh arrows, each looked at once</span>0 × <span class="z">'+z+'</span>&nbsp;&nbsp;1 × <span class="o">'+(200-z)+'</span> &nbsp;(expected about '+Math.round(200*p)+' zeros)';};
  TH.oninput=()=>{looked=null;const o=document.getElementById("lkOut");o.textContent="·";o.className="outcome";paint();};
  redraws.push(paint);paint();
})();

/* ================= 05 turning ================= */
(function(){
  const sph=Sphere(document.getElementById("gtSphere"),{scale:0.35,pole0:"0",pole1:"1",noSide:true});
  let r=[0,0,1],hist=[],anim=null;
  const GATES={X:{ax:[1,0,0],ang:Math.PI,label:"Flip"},H:{ax:[Math.SQRT1_2,0,Math.SQRT1_2],ang:Math.PI,label:"Tip"},Z:{ax:[0,0,1],ang:Math.PI/2,label:"Quarter"}};
  const rotate=rotAxis;
  function apply(k){
    if(anim)return;const G=GATES[k],from=r.slice();hist.push({k:k,before:from});
    const t0=performance.now();sph.axis=G.ax;
    anim=function(now){const f=Math.min(1,(now-t0)/450),e=f<0.5?2*f*f:1-Math.pow(-2*f+2,2)/2;
      sph.r=rotate(from,G.ax,G.ang*e);sph.axisT=1;sph.draw();
      if(f<1)requestAnimationFrame(anim);else{r=rotate(from,G.ax,G.ang);anim=null;fade();paint();}};
    requestAnimationFrame(anim);
  }
  function fade(){const t0=performance.now();(function f(now){const k=Math.min(1,(now-t0)/400);sph.axisT=1-k;sph.draw();if(k<1)requestAnimationFrame(f);else{sph.axis=null;sph.draw();}})(performance.now());}
  function paint(){
    sph.r=r;sph.len=1;sph.draw();
    const p=p0h(r[2]);
    document.getElementById("gtPct").innerHTML=Math.round(100*p)+"%<small>probability of reading 0</small>";
    let h='<span class="ket">start at 0</span><span class="wire"></span>';hist.forEach(x=>{h+='<span class="op'+(x.k==="Z"?" ph":"")+'">'+GATES[x.k].label+'</span><span class="wire"></span>';});h+='<span class="mtr">look</span>';
    document.getElementById("gtCirc").innerHTML=h;
  }
  document.getElementById("gtX").onclick=()=>apply("X");document.getElementById("gtH").onclick=()=>apply("H");document.getElementById("gtZ").onclick=()=>apply("Z");
  document.getElementById("gtUndo").onclick=()=>{if(anim||!hist.length)return;r=hist.pop().before;paint();};
  document.getElementById("gtReset").onclick=()=>{if(anim)return;r=[0,0,1];hist=[];paint();};
  document.getElementById("gtLook").onclick=()=>{if(anim)return;const p=p0h(r[2]),out=Math.random()<p?0:1;r=[0,0,out?-1:1];hist.push({k:null,before:r});hist.pop();paint();
    document.getElementById("gtPct").innerHTML=out+"<small>you read a "+out+". the arrow is now at that pole</small>";};
  redraws.push(paint);paint();
})();

/* ================= 06 hidden direction ================= */
(function(){
  const sph=Sphere(document.getElementById("hdSphere"),{scale:0.35,pole0:"0",pole1:"1",noSide:true,showPhase:false});
  const PH=document.getElementById("hdPh");
  let tipped=false,outA=null,outB=null,anim=null,frac=0;
  const start=()=>[vecOf(90,0),vecOf(90,+PH.value)];
  function current(){const [A0,B0]=start();const e=tipped?1:frac;return [rotAxis(A0,TIP_AXIS,Math.PI*e),rotAxis(B0,TIP_AXIS,Math.PI*e)];}
  function paint(){
    const ph=+PH.value,[A,B]=current();
    sph.r=A;sph.len=1;sph.ghost=null;sph.mainLabel="A";sph.second={r:B,c:C("phase"),label:"B"};sph.draw();
    const pa=p0h(A[2]),pb=p0h(B[2]);
    document.getElementById("hdPhV").textContent=ph+"°"+(ph===0?" (toward you, same as A)":ph===180?" (away from you)":ph===90||ph===270?" (to the side)":"");
    document.getElementById("hdA").innerHTML=(outA===null?Math.round(100*pa)+"%":outA)+"<small>"+(outA===null?"arrow A reads 0":"arrow A read this")+"</small>";
    document.getElementById("hdB").innerHTML=(outB===null?Math.round(100*pb)+"%":outB)+"<small>"+(outB===null?"arrow B reads 0":"arrow B read this")+"</small>";
    const side=Math.abs(Math.sin(ph*D2R))>0.99;
    document.getElementById("hdCap").textContent=tipped?"after the tip · drag to look around":anim?"turning around the dashed axis":"both arrows flat, before the tip · drag to look around";
    document.getElementById("hdread").innerHTML=tipped
      ?'<span class="k">after the same tip</span>A is at height '+A[2].toFixed(2)+', B is at height '+B[2].toFixed(2)+'.'+
        (Math.abs(ph-180)<3?' <span class="z">Opposite poles. A look now tells them apart every time.</span>'
        :side?' B pointed to the side, and the tilted axis leaves left and right alone, so B is still flat and still a coin.'
        :' Different heights, so a look now separates them most of the time.')
      :'<span class="k">before any tip</span>both arrows are flat. Same height, same probabilities, different hidden direction. The tip is a half turn around the dashed axis.';
  }
  function tip(){
    if(anim||tipped)return;
    const t0=performance.now();sph.axis=TIP_AXIS;sph.axisT=1;
    anim=function(now){const f=Math.min(1,(now-t0)/900);frac=f<0.5?2*f*f:1-Math.pow(-2*f+2,2)/2;paint();
      if(f<1)requestAnimationFrame(anim);else{tipped=true;anim=null;frac=1;
        const [A,B]=current();outA=Math.random()<p0h(A[2])?0:1;outB=Math.random()<p0h(B[2])?0:1;
        document.getElementById("hdTip").textContent="Reset both arrows";paint();
        const t1=performance.now();(function fade(n){const k=Math.min(1,(n-t1)/500);sph.axisT=1-k;sph.draw();if(k<1)requestAnimationFrame(fade);else{sph.axis=null;sph.draw();}})(performance.now());}};
    requestAnimationFrame(anim);
  }
  function reset(){tipped=false;frac=0;outA=outB=null;sph.axis=null;document.getElementById("hdTip").textContent="Tip both sideways, then look";paint();}
  document.getElementById("hdTip").onclick=function(){if(tipped)reset();else tip();};
  PH.oninput=()=>{if(anim)return;reset();};
  redraws.push(paint);paint();
})();

/* ================= quick checks ================= */
quizEngine([
  {id:"q1",sec:"1.1",type:"num",unit:"patterns",q:"Five switches. How many different patterns can they make?",
   ok:v=>v===32,
   hint:v=>v===10?"That is 5 + 5. Each switch doubles the count instead of adding to it."
          :v===25?"That is 5 × 5. Try 2 × 2 × 2 × 2 × 2."
          :v===16?"16 is four switches. Add one more and it doubles."
          :"Each switch doubles the number of patterns. Start from 2 and double it five times.",
   sol:"2 × 2 × 2 × 2 × 2 = <b>32</b>. Every switch you add doubles the count, which is why 10 switches already give 1024 patterns."},
  {id:"q2",sec:"1.3",type:"num",unit:"percent",q:"The arrow tip sits at a height of +0.5 on the ruler. What is the probability, in units of percent, of reading 0?",
   ok:v=>v>=74&&v<=76,
   hint:v=>v===50?"50% would be a height of exactly 0, sideways. This arrow is above the middle."
          :v===25?"That is the probability of reading 1. The question asks for 0."
          :v===0.75?"Right idea. The question asks for a percentage."
          :"Use the rule: probability of 0 = (1 + height) / 2.",
   sol:"(1 + 0.5) / 2 = 0.75, so <b>75%</b>. If you know cosine, a height of 0.5 is a tilt of 60° from straight up, since cos 60° = 0.5."},
  {id:"q3",sec:"1.4",type:"mc",q:"You prepare a tilted arrow, look, and read a 0. You look again right away. What do you get?",
   opts:[["A 0, for certain",null],
         ["A 0 or a 1, with the same probabilities as before","Looking moved the arrow to the 0 pole. It no longer has a tilt, so the outcome is certain. Try it on the bench. Look, then Look again."],
         ["A 1, since it alternates","Nothing alternates. Once the arrow is at a pole it stays there until you prepare it again."],
         ["It depends on how long you wait","In this chapter nothing moves the arrow between looks. Waiting matters in chapter 3, where fields turn the arrow."]],
   ans:0,
   sol:"<b>A 0, for certain.</b> The first look snapped the arrow to straight up. A second look reads the height of an arrow that is already at +1, so the probability of 0 is 100%. To get a tilt back you have to prepare a tilted arrow again."},
  {id:"q4",sec:"1.6",type:"mc",q:"Two arrows point sideways, one toward you and one away from you. Which of these tells them apart?",
   opts:[["Looking at each one directly","Both are sideways, so both have height 0 and both read 0 half the time. Looking cannot separate them."],
         ["Looking at each one many times","Many looks tell you the probability more precisely, and it is 50% for both. Still no difference."],
         ["Tipping both sideways first, then looking",null],
         ["Nothing. They are the same arrow","They are not. The bench above showed one becoming a certain 0 and the other a certain 1 after the same tip."]],
   ans:2,
   sol:"<b>Tip first, then look.</b> A look only reads height. The two arrows differ in their hidden direction, and a tip sideways turns hidden direction into height. After the tip one arrow points up and the other down, and a look tells them apart every time."}
],"hs1-quiz-v1");

tocBuild();

})();