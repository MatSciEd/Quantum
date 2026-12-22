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

/* ================= helpers for page 3 ================= */
const P0=ang=>(1+Math.cos(ang))/2;                    /* ang in radians */
function fringeChart(g,cv,o){
  const A=frame(g,cv,{l:40,r:16,t:22,b:34});
  const X=t=>A.l+A.w*t/o.tmax,Y=v=>A.b-A.h*v;
  [0,0.5,1].forEach(v=>{line(g,A.l,Y(v),A.r,Y(v),C("grid"),1);axisText(g,Math.round(100*v)+"%",A.l-6,Y(v),"right","middle",C("faint"),9);});
  for(let k=0;k<=4;k++)axisText(g,Math.round(o.tmax*k/4)+(k===4?" "+(o.unit||""):""),X(o.tmax*k/4),A.b+12,"center","middle",C("faint"),9);
  (o.series||[]).forEach(s=>{g.strokeStyle=s.col;g.lineWidth=s.w||2;if(s.dash)g.setLineDash(s.dash);g.beginPath();
    for(let i=0;i<=300;i++){const t=o.tmax*i/300,x=X(t),y=Y(Math.max(0,Math.min(1,s.f(t))));i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();g.setLineDash([]);
    if(s.label){const t=o.tmax*(s.lx===undefined?0.85:s.lx);axisText(g,s.label,X(t),Y(s.f(t))-10,"center","middle",s.col,9);}});
  if(o.mark!==undefined){g.setLineDash([3,3]);line(g,X(o.mark),A.t,X(o.mark),A.b,C("rule-strong"),1);g.setLineDash([]);
    (o.series||[]).filter(s=>s.dot).forEach(s=>{const y=Y(s.f(o.mark));g.fillStyle=C("bench");g.beginPath();g.arc(X(o.mark),y,5.4,0,7);g.fill();g.fillStyle=s.col;g.beginPath();g.arc(X(o.mark),y,3.6,0,7);g.fill();});}
  axisText(g,(o.title||"PROBABILITY OF READING 0").toUpperCase(),A.l,A.t-11,"left","middle",C("faint"),8.6);
  axisText(g,o.xlabel||"wait time →",A.r,A.b+27,"right","middle",C("faint"),9);
  return {X:X,Y:Y,A:A};
}
function clockDial(g,cv,angDeg,o){
  o=o||{};
  drawDial(g,cv,{ticks:12,pointers:[{a:angDeg,c:o.col||C("phase"),w:3}],cap:o.cap,
    extra:function(gg,d){
      if(o.trail){gg.strokeStyle=hex(o.col||C("phase"),0.35);gg.lineWidth=5;gg.beginPath();gg.arc(d.cx,d.cy,d.R*0.62,-Math.PI/2,(angDeg-90)*D2R,angDeg<0);gg.stroke();}
      const s=dialPt(d,0,d.R*0.86);gg.strokeStyle=hex(C("muted"),0.7);gg.lineWidth=1.5;gg.setLineDash([4,3]);gg.beginPath();gg.moveTo(d.cx,d.cy);gg.lineTo(s.x,s.y);gg.stroke();gg.setLineDash([]);
      mono(gg,9.5,500);gg.fillStyle=C("faint");gg.textAlign="center";gg.textBaseline="middle";const q=dialPt(d,0,d.R*1.14);gg.fillText("start",q.x,q.y);
    }});
}

/* ================= hero ================= */
(function(){
  const cv=document.getElementById("heroDial"),g=setup(cv),cap=document.getElementById("heroCap");let a=0,t=0;
  if(REDUCED){clockDial(g,cv,140,{trail:true});return;}
  (function loop(){t+=1/60;const rate=90+70*Math.sin(t*0.5);a=(a+rate/60)%360;clockDial(g,cv,a,{trail:true});
    cap.textContent=rate>130?"stronger field: the hand turns faster":rate<50?"weaker field: the hand turns slower":"seen from above, the arrow is a clock hand";requestAnimationFrame(loop);})();
})();

/* ================= 01 the clock ================= */
(function(){
  const cv=document.getElementById("ckDial"),g=setup(cv),B=document.getElementById("ckB");
  let a=0,turns=0,playing=true;
  function draw(){clockDial(g,cv,a%360,{trail:true});document.getElementById("ckBV").textContent=B.value+"%";
    document.getElementById("ckread").innerHTML='<span class="k">turning rate</span>'+(+B.value*3.6).toFixed(0)+'° per second'+
      '<br><span class="k">turns so far</span><span class="p">'+(a/360).toFixed(2)+'</span>'+
      '<br><span class="k">double the field</span>double the rate. That is the rule.';}
  document.getElementById("ckPlay").onclick=function(){playing=!playing;this.textContent=playing?"Pause":"Play";};
  document.getElementById("ckReset").onclick=()=>{a=0;draw();};
  B.oninput=draw;
  if(REDUCED){playing=false;document.getElementById("ckPlay").textContent="Play";a=140;}
  (function loop(){if(playing)a+=(+B.value*3.6)/60;draw();requestAnimationFrame(loop);})();
})();

/* ================= 02 stopwatch ================= */
(function(){
  const cv=document.getElementById("rmDial"),g=setup(cv),ch=document.getElementById("rmChart"),gc=setup(ch);
  const B=document.getElementById("rmB"),T=document.getElementById("rmT");
  const TMAX=100;const rate=b=>b*0.09;                 /* degrees per unit wait */
  let last=null;
  document.getElementById("rmCirc").innerHTML='<span class="ket">arrow up</span><span class="wire"></span><span class="op">tip sideways</span><span class="wire"></span><span class="op ph">wait, while the field turns it</span><span class="wire"></span><span class="op">tip back</span><span class="wire"></span><span class="mtr">look</span>';
  function upd(){
    const b=+B.value,t=+T.value,ang=rate(b)*t;
    clockDial(g,cv,ang%360,{trail:true,cap:"turned "+Math.round(ang)+"°"});
    fringeChart(gc,ch,{tmax:TMAX,mark:t,series:[{f:tt=>P0(rate(b)*tt*D2R),col:C("zero"),w:2.4,dot:true,label:"probability of 0",lx:0.12}]});
    document.getElementById("rmBV").textContent=b;document.getElementById("rmTV").textContent=t;
    const p=P0(ang*D2R);
    document.getElementById("rmread").innerHTML='<span class="k">angle turned</span>'+Math.round(ang)+'° = '+(ang/360).toFixed(2)+' turns'+
      '<br><span class="k">probability of reading 0</span>(1 + cos '+Math.round(ang%360)+'°) / 2 = <span class="z">'+Math.round(100*p)+'%</span>'+
      (last!==null?'<br><span class="k">you ran it once and read</span><span class="'+(last?"o":"z")+'">'+last+'</span>':'');
  }
  document.getElementById("rmLook").onclick=()=>{const ang=rate(+B.value)*(+T.value);last=Math.random()<P0(ang*D2R)?0:1;const o=document.getElementById("rmOut");o.textContent=last;o.className="outcome "+(last?"o":"z");upd();};
  B.oninput=T.oninput=()=>{last=null;const o=document.getElementById("rmOut");o.textContent="·";o.className="outcome";upd();};
  redraws.push(upd);upd();
})();

/* ================= 03 counting ================= */
(function(){
  const cv=document.getElementById("esChart"),g=setup(cv);
  const NS=[10,100,1000,10000];let N=100,hidden=0,runs=[];
  const TW=30,rate=0.09;                                /* fixed wait; field maps to angle = rate*field*TW */
  function newField(){hidden=25+Math.random()*30;runs=[];draw();}  /* keeps the fringe on a steep part */
  const row=document.getElementById("esN");
  NS.forEach(n=>{const b=document.createElement("button");b.className="btn gate"+(n===N?" on":"");b.textContent=n.toLocaleString();b.onclick=()=>{N=n;[].forEach.call(row.children,c=>c.classList.remove("on"));b.classList.add("on");draw();};row.appendChild(b);});
  function run(){
    const p=P0(rate*hidden*TW*D2R);let z=0;for(let i=0;i<N;i++)if(Math.random()<p)z++;
    const ph=z/N,se=Math.sqrt(Math.max(ph*(1-ph),1e-4)/N);
    const angOf=pp=>Math.acos(Math.max(-1,Math.min(1,2*pp-1)))*R2D;
    const est=angOf(ph)/(rate*TW), lo=angOf(Math.min(1,ph+se))/(rate*TW), hi=angOf(Math.max(0,ph-se))/(rate*TW);
    runs.push({N:N,est:est,lo:lo,hi:hi,z:z});if(runs.length>8)runs.shift();draw();
  }
  function draw(){
    const A=frame(g,cv,{l:40,r:16,t:22,b:34});
    const Bmin=10,Bmax=70,Y=b=>A.b-A.h*(b-Bmin)/(Bmax-Bmin);
    [10,30,50,70].forEach(b=>{line(g,A.l,Y(b),A.r,Y(b),C("grid"),1);axisText(g,b+"",A.l-6,Y(b),"right","middle",C("faint"),9);});
    const n=Math.max(runs.length,1),slot=A.w/8;
    if(runs.length){g.setLineDash([5,4]);line(g,A.l,Y(hidden),A.r,Y(hidden),C("one"),1.4);g.setLineDash([]);axisText(g,"hidden field "+hidden.toFixed(1),A.r-4,Y(hidden)-9,"right","middle",C("one"),9);}
    runs.forEach((r,i)=>{const x=A.l+slot*(i+0.5);
      line(g,x,Y(Math.min(Bmax,r.hi)),x,Y(Math.max(Bmin,r.lo)),C("zero"),2);line(g,x-6,Y(Math.min(Bmax,r.hi)),x+6,Y(Math.min(Bmax,r.hi)),C("zero"),2);line(g,x-6,Y(Math.max(Bmin,r.lo)),x+6,Y(Math.max(Bmin,r.lo)),C("zero"),2);
      g.fillStyle=C("zero");g.beginPath();g.arc(x,Y(Math.max(Bmin,Math.min(Bmax,r.est))),4,0,7);g.fill();
      axisText(g,r.N>=1000?(r.N/1000)+"k":r.N+"",x,A.b+12,"center","middle",C("faint"),9);});
    axisText(g,"FIELD ESTIMATE WITH ERROR BAR, ONE PER RUN",A.l,A.t-11,"left","middle",C("faint"),8.6);
    axisText(g,"looks per run →",A.r,A.b+27,"right","middle",C("faint"),9);
    if(!runs.length)axisText(g,"press Run and count",A.l+A.w/2,A.t+A.h/2,"center","middle",C("faint"),11);
    const r=runs[runs.length-1];
    document.getElementById("esread").innerHTML=r?
      '<span class="k">last run</span>'+r.z.toLocaleString()+' zeros in '+r.N.toLocaleString()+' looks'+
      '<br><span class="k">field estimate</span><span class="z">'+r.est.toFixed(1)+'</span> ± '+((r.hi-r.lo)/2).toFixed(1)+
      '<br><span class="k">hidden field</span>'+hidden.toFixed(1)+
      '<br><span class="k">rule of thumb</span>error ≈ 1 / (2√'+r.N.toLocaleString()+') = '+(100/(2*Math.sqrt(r.N))).toFixed(1)+'% on the probability'
      :'<span class="k">status</span>a field is hidden. Pick a number of looks and run.';
  }
  document.getElementById("esRun").onclick=run;document.getElementById("esNew").onclick=newField;
  redraws.push(draw);newField();
})();

/* ================= 04 forgetting ================= */
(function(){
  const cv=document.getElementById("dcChart"),g=setup(cv),NZ=document.getElementById("dcNz");
  const TMAX=100,rate=0.09*40;
  function upd(){
    const nz=+NZ.value/100,T2=nz<0.01?1e9:12/nz;        /* coherence time in wait units */
    const best=T2/2;
    fringeChart(g,cv,{tmax:TMAX,mark:best<TMAX?best:undefined,series:[
      {f:t=>0.5+0.5*Math.exp(-t/T2),col:C("phase"),w:1.2,dash:[4,3],label:"how big the swings can be",lx:0.78},
      {f:t=>0.5-0.5*Math.exp(-t/T2),col:C("phase"),w:1.2,dash:[4,3]},
      {f:t=>0.5*(1-Math.exp(-t/T2)*Math.cos(rate*t*D2R)),col:C("one"),w:2.4}]});
    document.getElementById("dcNzV").textContent=NZ.value+"%";
    document.getElementById("dcread").innerHTML='<span class="k">the swings fade after about</span>'+(T2>1e8?"never, no noise":T2.toFixed(0)+" wait units")+
      '<br><span class="k">best waiting time for a sensor</span><span class="p">'+(T2>1e8?"as long as you like":best.toFixed(0)+" wait units")+'</span>'+
      '<br><span class="k">why not longer</span>more angle, but a shallower swing. Half the fade time is the sweet spot.';
  }
  NZ.oninput=upd;redraws.push(upd);upd();
})();

/* ================= quick checks ================= */
quizEngine([
  {id:"q1",sec:"3.1",type:"mc",q:"You double the field around a qubit. What happens to its clock hand?",
   opts:[["It turns twice as fast",null],["It swings to line up with the field and stops","That is a compass needle. A qubit's arrow does not settle. It keeps going round."],["It turns at the same speed, but points somewhere else","The field sets the speed of turning. Where the hand points is set by how long it has been turning."],["It stops turning","A field is what makes it turn. More field, more turning."]],
   ans:0,sol:"<b>Twice as fast.</b> The turning rate is a fixed number times the field. Doubling the field doubles the rate. This is the rule that makes a qubit a ruler for fields."},
  {id:"q2",sec:"3.2",type:"num",unit:"percent",q:"You wait exactly long enough for the hand to make half a turn, 180 degrees. Then tip back and look. What is the probability, in units of percent, of reading 0?",
   ok:v=>v<=1,
   hint:v=>v===50?"50% is a quarter turn, 90 degrees, where cos is zero. Half a turn is 180 degrees."
          :v===100?"100% is for no turn at all, or a full turn. Half a turn is the opposite case."
          :"Use (1 + cos 180°) / 2. What is cos 180°?",
   sol:"cos 180° = −1, so (1 + (−1)) / 2 = <b>0%</b>. After half a turn the hand points opposite to where it started, and tipping back sends it straight down. You read 1 every time."},
  {id:"q3",sec:"3.3",type:"num",unit:"times better",q:"You had 100 looks. Now you take 10,000. How many times smaller is the error on the probability?",
   ok:v=>v>=9.5&&v<=10.5,
   hint:v=>v===100?"That would be true if the error shrank in proportion to the looks. It shrinks with the square root."
          :v===2?"More than that. 10,000 is a hundred times 100. Take the square root of a hundred."
          :"The error shrinks with the square root of the number of looks. 10,000 / 100 = 100, and √100 = ?",
   sol:"A hundred times the looks, and the square root of a hundred is <b>10</b>. So ten times better. This is why quantum sensors run the experiment millions of times a second. Every factor of 100 in speed buys only a factor of 10 in precision."},
  {id:"q4",sec:"3.4",type:"mc",q:"The surroundings get noisier, so the swings fade sooner. What should a sensor designer do to the waiting time?",
   opts:[["Make it shorter",null],["Make it longer, to collect more angle","More angle helps only while the swings are still visible. With more noise they fade sooner, so a long wait reads a flat line."],["Leave it the same","The best wait is half the fade time. If the fade time drops, so does the best wait."],["Wait until the swings have completely faded","At that point the probability is 50% no matter what the field is, and the sensor reads nothing."]],
   ans:0,sol:"<b>Shorter.</b> The best waiting time is about half the time it takes the swings to fade. More noise means faster fading, so a shorter wait. The real fix is to make the surroundings quieter, which is a materials problem."}
],"hs3-quiz-v1");

tocBuild();

})();