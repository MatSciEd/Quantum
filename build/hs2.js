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
function clear(g,cv,bg){g.save();g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.restore();
  if(bg){g.fillStyle=bg;g.fillRect(0,0,cv._w,cv._h);} }
function dash(g,arr){g.setLineDash(arr||[]);}
function line(g,x1,y1,x2,y2,col,w){g.strokeStyle=col;g.lineWidth=w||1;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();}
function rr(g,x,y,w,h,r){g.beginPath();
  if(g.roundRect){g.roundRect(x,y,w,h,r);}else{g.rect(x,y,w,h);} }

/* ================= Bloch sphere ================= */
function Sphere(cv,opt){
  opt=opt||{};
  const g=figureSetup(cv),W=cv._w,H=cv._h;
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
    const q=P(p,b);labelFont(g,S.small?9:10.5,500);g.fillStyle=col;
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
      labelFont(g,S.small?9:9.5,500);g.fillStyle=C("muted");g.textAlign="center";g.textBaseline="middle";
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
    if(S.cap){labelFont(g,9.5,500);g.fillStyle=C("faint");g.textAlign="left";g.textBaseline="top";g.fillText(S.cap,8,7);}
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
  labelFont(g,size||9.5,400);g.fillStyle=col||C("muted");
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
    labelFont(g,11,500);g.textAlign="center";g.textBaseline="middle";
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
    if(p.label){labelFont(g,10,500);g.fillStyle=col;g.textAlign="center";g.textBaseline="middle";
      const q=dialPt(d,p.a,d.R*1.13);g.fillText(p.label,q.x,q.y);}
  });
  g.fillStyle=C("ink");g.beginPath();g.arc(d.cx,d.cy,3.2,0,7);g.fill();
  if(o.cap){labelFont(g,9.5,500);g.fillStyle=C("faint");g.textAlign="left";g.textBaseline="top";g.fillText(o.cap,8,7);}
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
      const unit=document.createElement("span");unit.className="u";unit.innerHTML=Q.unit;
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

/* ================= wave helpers ================= */
function drawWaves(g,cv,phDeg,o){
  o=o||{};
  const A=frame(g,cv,{l:14,r:14,t:o.top||16,b:14});
  const rows=o.sumOnly?1:3, rh=A.h/rows;
  const ph=phDeg*D2R, cyc=o.cycles||2.2;
  function wave(f,y0,amp,col,w,dsh,label){
    if(dsh)g.setLineDash(dsh);g.strokeStyle=col;g.lineWidth=w;g.beginPath();
    for(let i=0;i<=240;i++){const x=A.l+A.w*i/240,u=cyc*2*Math.PI*i/240,y=y0-amp*f(u);i?g.lineTo(x,y):g.moveTo(x,y);}
    g.stroke();g.setLineDash([]);
    if(label)axisText(g,label,A.l+4,y0-amp-8,"left","middle",col,9.5);
  }
  if(!o.sumOnly){
    [0,1,2].forEach(k=>line(g,A.l,A.t+rh*k+rh/2,A.r,A.t+rh*k+rh/2,C("grid"),1));
    wave(u=>Math.sin(u),A.t+rh*0.5,rh*0.34,C("zero"),2,null,"wave A");
    wave(u=>Math.sin(u+ph),A.t+rh*1.5,rh*0.34,C("one"),2,null,"wave B, shifted "+phDeg+"°");
    wave(u=>Math.sin(u),A.t+rh*2.5,rh*0.17,C("zero"),1,[3,3]);
    wave(u=>Math.sin(u+ph),A.t+rh*2.5,rh*0.17,C("one"),1,[3,3]);
    wave(u=>Math.sin(u)+Math.sin(u+ph),A.t+rh*2.5,rh*0.17,C("phase"),2.6,null,"A + B");
  }else{
    line(g,A.l,A.t+rh/2,A.r,A.t+rh/2,C("grid"),1);
    wave(u=>Math.sin(u),A.t+rh/2,rh*0.2,C("zero"),1,[3,3]);
    wave(u=>Math.sin(u+ph),A.t+rh/2,rh*0.2,C("one"),1,[3,3]);
    wave(u=>Math.sin(u)+Math.sin(u+ph),A.t+rh/2,rh*0.2,C("phase"),2.6,null,o.label||"A + B");
  }
  return Math.abs(2*Math.cos(ph/2));
}

/* ================= hero ================= */
(function(){
  const cv=document.getElementById("heroWave"),g=figureSetup(cv),cap=document.getElementById("heroCap");
  let t=0;
  function draw(){const ph=(180-180*Math.cos(t*0.35));const s=drawWaves(g,cv,Math.round(ph),{top:18});
    cap.textContent=s>1.7?"In step: the waves add":s<0.3?"Out of step: the waves cancel":"Two waves, adding and cancelling";}
  if(REDUCED){t=4;draw();return;}
  (function loop(){t+=1/60;draw();requestAnimationFrame(loop);})();
})();

/* ================= 01 waves ================= */
(function(){
  const cv=document.getElementById("wvCanvas"),g=figureSetup(cv),sl=document.getElementById("wvPh");
  const pp=document.getElementById("wvPresets");
  [["in step",0],["quarter",90],["half, cancel",180],["three quarters",270]].forEach(p=>{const b=document.createElement("button");b.className="btn gate";b.textContent=p[0];b.onclick=()=>{sl.value=p[1];upd();};pp.appendChild(b);});
  function upd(){const ph=+sl.value,s=drawWaves(g,cv,ph,{});document.getElementById("wvPhV").textContent=ph+"°";
    document.getElementById("wvPct").innerHTML=s.toFixed(2)+"<small>"+(s<0.05?"The sum is a flat line":s>1.95?"Twice as tall: fully in step":"Height of the sum, where 2 is the most")+"</small>";}
  sl.oninput=upd;redraws.push(upd);upd();
})();

/* ================= 02 phase ================= */
(function(){
  const sph=Sphere(document.getElementById("phSphere"),{scale:0.34,pole0:"0",pole1:"1",noSide:true,showPhase:true});
  const cv=document.getElementById("phWave"),g=figureSetup(cv),sl=document.getElementById("phSl");
  function upd(){const ph=+sl.value;sph.r=[Math.cos(ph*D2R),Math.sin(ph*D2R),0];sph.len=1;sph.draw();
    const A=frame(g,cv,{l:14,r:14,t:16,b:14});line(g,A.l,A.t+A.h/2,A.r,A.t+A.h/2,C("grid"),1);
    g.strokeStyle=hex(C("muted"),0.5);g.lineWidth=1;g.setLineDash([3,3]);g.beginPath();
    for(let i=0;i<=240;i++){const x=A.l+A.w*i/240,y=A.t+A.h/2-A.h*0.36*Math.cos(2.2*2*Math.PI*i/240);i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();g.setLineDash([]);
    g.strokeStyle=C("phase");g.lineWidth=2.4;g.beginPath();
    for(let i=0;i<=240;i++){const x=A.l+A.w*i/240,y=A.t+A.h/2-A.h*0.36*Math.cos(2.2*2*Math.PI*i/240+ph*D2R);i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();
    axisText(g,"the arrow's wave, shifted "+ph+"°",A.l+4,A.t+2,"left","middle",C("phase"),9.5);
    axisText(g,"reference wave",A.r-4,A.b-2,"right","middle",C("muted"),9);
    document.getElementById("phV").textContent=ph+"°";}
  sl.oninput=upd;redraws.push(upd);upd();
})();

/* ================= 03 two roads ================= */
(function(){
  const cv=document.getElementById("mzCanvas"),g=figureSetup(cv),fr=document.getElementById("mzFringe"),gf=figureSetup(fr),sl=document.getElementById("mzPh");
  let last=null,sweep=null;
  const p0=ph=>(1+Math.cos(ph*D2R))/2;
  function schematic(ph){
    const W=cv._w,nar=cv._narrow;clear(g,cv,C("bench"));
    const yU=58,yL=118,x0=nar?8:40,xF=nar?74:150,xJ=nar?W-42:450,xD=560,xm=nar?(xF+xJ)/2:310,rp=nar?32:40;
    line(g,x0,(yU+yL)/2,xF,(yU+yL)/2,C("rule-strong"),2);
    axisText(g,"qubit in",x0,(yU+yL)/2-14,"left","middle",C("muted"),9.5);
    function tipbox(x,label){g.fillStyle=C("surface");g.strokeStyle=C("ink-2");g.lineWidth=1.3;rr(g,x-16,yU-14,32,(yL-yU)+28,4);g.fill();g.stroke();
      labelFont(g,9.5,600);g.fillStyle=C("ink");g.textAlign="center";g.textBaseline="middle";g.save();g.translate(x,(yU+yL)/2);g.rotate(-Math.PI/2);g.fillText(label,0,0);g.restore();}
    tipbox(xF,"tip sideways");tipbox(xJ,"tip sideways");
    [yU,yL].forEach(y=>{line(g,xF+16,(yU+yL)/2,xF+rp,y,C("rule-strong"),2);line(g,xF+rp,y,xJ-rp,y,C("rule-strong"),2);line(g,xJ-rp,y,xJ-16,(yU+yL)/2,C("rule-strong"),2);});
    axisText(g,"upper road",xm,yU-24,"center","middle",C("faint"),9);axisText(g,"lower road",xm,yL+18,"center","middle",C("faint"),9);
    g.fillStyle=C("bench");g.strokeStyle=C("phase");g.lineWidth=1.5;rr(g,xm-40,yU-13,80,26,3);g.fill();g.stroke();
    labelFont(g,10.5,500);g.fillStyle=C("phase");g.textAlign="center";g.textBaseline="middle";g.fillText("delay "+ph+"°",xm,yU);
    const P=p0(ph);
    /* on a phone the detectors sit below the roads */
    if(nar)[[166,P,"detector 0",C("zero"),-7],[196,1-P,"detector 1",C("one"),7]].forEach(d=>{
      const b0=118,b1=xJ-20;
      line(g,xJ+d[4],yL+14,xJ+d[4],d[0],C("rule-strong"),2);line(g,xJ+d[4]+(d[4]<0?1:1),d[0],b1,d[0],C("rule-strong"),2);
      g.fillStyle=C("surface");g.strokeStyle=C("rule-strong");g.lineWidth=1;rr(g,b0,d[0]-11,b1-b0,22,3);g.fill();g.stroke();
      g.fillStyle=hex(d[3],0.85);rr(g,b0+1,d[0]-10,(b1-b0-2)*d[1],20,2);g.fill();
      labelFont(g,10,500);g.fillStyle=d[3];g.textAlign="left";g.textBaseline="middle";g.fillText(d[2]+"  "+Math.round(100*d[1])+"%",8,d[0]);});
    else [[yU,P,"detector 0",C("zero")],[yL,1-P,"detector 1",C("one")]].forEach(d=>{
      line(g,xJ+16,(yU+yL)/2,xD-4,d[0],C("rule-strong"),2);
      g.fillStyle=C("surface");g.strokeStyle=C("rule-strong");g.lineWidth=1;rr(g,xD,d[0]-11,120,22,3);g.fill();g.stroke();
      g.fillStyle=hex(d[3],0.85);rr(g,xD+1,d[0]-10,118*d[1],20,2);g.fill();
      labelFont(g,10,500);g.fillStyle=d[3];g.textAlign="left";g.textBaseline="middle";g.fillText(d[2]+"  "+Math.round(100*d[1])+"%",xD,d[0]-22);});
    /* waves from each road, and their sum */
    const wy=nar?246:190,ww=(W-60)/3,wx=nar?[8,30+ww,52+2*ww]:[40,270,500],we=nar?wx.map(x=>x+ww):[230,460,W-20];
    if(nar)[["upper road","(shifted)"],["lower road"],["at detector 0"]].forEach((t,k)=>t.forEach((s,j)=>axisText(g,s,(wx[k]+we[k])/2,wy+37+14*j,"center","middle",C("muted"),8.6)));
    else axisText(g,"Wave from the upper road (shifted) + wave from the lower road = what reaches detector 0",40,158,"left","middle",C("faint"),8.4);
    function w(f,x0,x1,col,wd,dsh){if(dsh)g.setLineDash(dsh);g.strokeStyle=col;g.lineWidth=wd;g.beginPath();for(let i=0;i<=120;i++){const x=x0+(x1-x0)*i/120,y=wy-22*f(2*2*Math.PI*i/120);i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();g.setLineDash([]);}
    w(u=>Math.sin(u+ph*D2R),wx[0],we[0],C("phase"),1.8);w(u=>Math.sin(u),wx[1],we[1],C("zero"),1.8);
    w(u=>(Math.sin(u+ph*D2R)+Math.sin(u))/2,wx[2],we[2],C("zero"),2.4);w(u=>Math.sin(u+ph*D2R)/2,wx[2],we[2],C("phase"),1,[2,3]);w(u=>Math.sin(u)/2,wx[2],we[2],C("zero"),1,[2,3]);
    labelFont(g,12,500);g.fillStyle=C("muted");g.textAlign="center";g.textBaseline="middle";g.fillText("+",(we[0]+wx[1])/2,wy);g.fillText("=",(we[1]+wx[2])/2,wy);
  }
  function fringe(ph){
    const A=frame(gf,fr,{l:40,r:14,t:20,b:30});
    [0,0.5,1].forEach(v=>{line(gf,A.l,A.b-A.h*v,A.r,A.b-A.h*v,C("grid"),1);axisText(gf,Math.round(100*v)+"%",A.l-6,A.b-A.h*v,"right","middle",C("faint"),9);});
    [0,90,180,270,360].forEach(d=>axisText(gf,d+"°",A.l+A.w*d/360,A.b+12,"center","middle",C("faint"),9));
    function curve(f,col){gf.strokeStyle=col;gf.lineWidth=2;gf.beginPath();for(let i=0;i<=200;i++){const d=360*i/200,x=A.l+A.w*i/200,y=A.b-A.h*f(d);i?gf.lineTo(x,y):gf.moveTo(x,y);}gf.stroke();}
    curve(d=>p0(d),C("zero"));curve(d=>1-p0(d),C("one"));
    const xm=A.l+A.w*ph/360;gf.setLineDash([3,3]);line(gf,xm,A.t,xm,A.b,C("rule-strong"),1);gf.setLineDash([]);
    [[p0(ph),C("zero")],[1-p0(ph),C("one")]].forEach(d=>{gf.fillStyle=C("bench");gf.beginPath();gf.arc(xm,A.b-A.h*d[0],5.2,0,7);gf.fill();gf.fillStyle=d[1];gf.beginPath();gf.arc(xm,A.b-A.h*d[0],3.6,0,7);gf.fill();});
    axisText(gf,"Probability of each detector vs delay",A.l,A.t-10,"left","middle",C("faint"),8.6);
    axisText(gf,"detector 0",A.l+A.w*0.5,A.b-24,"center","middle",C("zero"),9);axisText(gf,"detector 1",A.l+A.w*0.5,A.t+24,"center","middle",C("one"),9);
  }
  function upd(){const ph=+sl.value;document.getElementById("mzPhV").textContent=ph+"°";schematic(ph);fringe(ph);
    document.getElementById("mzread").innerHTML='<span class="k">Probability of detector 0</span>(1 + cos '+ph+'°) / 2 = <span class="z">'+Math.round(100*p0(ph))+'%</span>'+(last!==null?'<br><span class="k">'+last.label+'</span>'+last.text:'');}
  document.getElementById("mzLook").onclick=()=>{const d=Math.random()<p0(+sl.value)?0:1;last={label:"one qubit sent",text:"detector <span class='"+(d?"o":"z")+"'>"+d+"</span> fired"};upd();};
  document.getElementById("mzMany").onclick=()=>{let z=0;for(let i=0;i<200;i++)if(Math.random()<p0(+sl.value))z++;last={label:"200 qubits sent",text:"detector 0 fired <span class='z'>"+z+"</span> times, detector 1 fired <span class='o'>"+(200-z)+"</span> times"};upd();};
  document.getElementById("mzSweep").onclick=function(){const btn=this;if(sweep){cancelAnimationFrame(sweep);sweep=null;btn.classList.remove("on");return;}btn.classList.add("on");(function step(){sl.value=(+sl.value+2)%361;last=null;upd();sweep=requestAnimationFrame(step);})();};
  sl.oninput=()=>{if(sweep){cancelAnimationFrame(sweep);sweep=null;document.getElementById("mzSweep").classList.remove("on");}last=null;upd();};
  redraws.push(upd);upd();
})();

/* ================= 04 scores ================= */
(function(){
  const cv=document.getElementById("scCanvas"),g=figureSetup(cv);
  const sl=[0,1,2,3].map(i=>document.getElementById("sc"+i));
  let lastLook=null;
  function scores(){const a=sl.map(s=>+s.value/100);const n=Math.hypot.apply(null,a)||1;return a.map(v=>v/n);}
  function draw(){
    const a=scores(),A=frame(g,cv,{l:40,r:14,t:26,b:34});
    const zero=A.t+A.h*0.5,sc=A.h*0.44;
    [1,0.5,0,-0.5,-1].forEach(v=>{const y=zero-sc*v;if(v)g.setLineDash([2,3]);line(g,A.l,y,A.r,y,v?C("grid"):C("rule-strong"),v?1:1.2);g.setLineDash([]);axisText(g,v.toFixed(1),A.l-6,y,"right","middle",C("faint"),9);});
    const lbl=["00","01","10","11"],bw=A.w/4;
    a.forEach((v,i)=>{const x=A.l+bw*i+bw*0.2,w=bw*0.6,h=Math.abs(v)*sc;
      g.fillStyle=v>=0?C("zero"):C("one");if(Math.abs(v)>1e-6){rr(g,x,v>=0?zero-h:zero,w,Math.max(h,2),3);g.fill();}
      axisText(g,lbl[i],x+w/2,A.b+12,"center","middle",C("ink-2"),10);
      axisText(g,"score "+(v>=0?"+":"")+v.toFixed(2),x+w/2,v>=0?zero-h-9:zero+h+9,"center","middle",C("muted"),9);
      axisText(g,Math.round(100*v*v)+"%",x+w/2,A.t+6,"center","middle",v*v>0.001?C("ink"):C("faint"),9.5);});
    axisText(g,cv._w<420?"Percent at the top = score × score":"Scores above or below zero · probability = score × score",A.l,A.t-14,"left","middle",C("faint"),8.6);
    sl.forEach((s,i)=>document.getElementById("sc"+i+"V").textContent=(a[i]>=0?"+":"")+a[i].toFixed(2));
    document.getElementById("scread").innerHTML='<span class="k">The probabilities add up to</span>'+Math.round(100*a.reduce((s,v)=>s+v*v,0))+'%'+
      (lastLook!==null?'<br><span class="k">You looked and read</span><span class="z">'+lbl[lastLook]+'</span>':'');
  }
  sl.forEach(s=>s.oninput=()=>{lastLook=null;draw();});
  document.getElementById("scLook").onclick=()=>{const a=scores();let u=Math.random(),c=0;for(let i=0;i<4;i++){c+=a[i]*a[i];if(u<=c){lastLook=i;break;}}if(lastLook===null)lastLook=3;draw();};
  document.getElementById("scEq").onclick=()=>{sl.forEach(s=>s.value=50);lastLook=null;draw();};
  redraws.push(draw);draw();
})();

/* ================= 05 four boxes ================= */
(function(){
  const cv=document.getElementById("grCanvas"),g=figureSetup(cv);
  let marked=2,step=0;const lbl=["box 1","box 2","box 3","box 4"];
  const mr=document.getElementById("grmark");
  lbl.forEach((L,i)=>{const b=document.createElement("button");b.className="btn gate"+(i===marked?" on":"");b.textContent=L;b.onclick=()=>{marked=i;step=0;[].forEach.call(mr.children,c=>c.classList.remove("on"));b.classList.add("on");draw();};mr.appendChild(b);});
  function amps(k){let a=[0.5,0.5,0.5,0.5];if(k>=1)a[marked]*=-1;if(k>=2){const m=(a[0]+a[1]+a[2]+a[3])/4;a=a.map(v=>2*m-v);}return a;}
  const names=["every box gets the same score","the machine flips the sign of the prize box","flip every score about the average","look"];
  function draw(){
    const a=amps(step),A=frame(g,cv,{l:42,r:16,t:26,b:34}),zero=A.t+A.h*0.52,sc=A.h*0.45;
    [1,0.5,0,-0.5].forEach(v=>{const y=zero-sc*v;if(v){g.setLineDash([2,3]);line(g,A.l,y,A.r,y,C("grid"),1);g.setLineDash([]);}axisText(g,v.toFixed(1),A.l-7,y,"right","middle",C("faint"),9);});
    line(g,A.l,zero,A.r,zero,C("rule-strong"),1.2);
    if(step===1||step===2){const mm=amps(1).reduce((x,y)=>x+y,0)/4,y=zero-sc*mm;g.setLineDash([6,4]);line(g,A.l,y,A.r,y,C("phase"),1.6);g.setLineDash([]);axisText(g,"average = "+mm.toFixed(2),A.r-4,y-10,"right","middle",C("phase"),9.5);}
    const bw=A.w/4;
    a.forEach((v,i)=>{const x=A.l+bw*i+bw*0.2,w=bw*0.6,h=Math.abs(v)*sc,isM=i===marked;
      g.fillStyle=isM?C("one"):C("zero");g.globalAlpha=isM?1:0.72;if(Math.abs(v)>1e-9){rr(g,x,v>=0?zero-h:zero,w,Math.max(h,2),3);g.fill();}g.globalAlpha=1;
      axisText(g,lbl[i]+(isM?" ★":""),x+w/2,A.b+12,"center","middle",isM?C("one"):C("muted"),9.8);
      axisText(g,v.toFixed(2),x+w/2,v>=0?zero-h-9:zero+h+9,"center","middle",C("ink-2"),9);
      if(step===3)axisText(g,Math.round(v*v*100)+"%",x+w/2,A.t+6,"center","middle",isM?C("one"):C("faint"),9.5);});
    axisText(g,"Step "+(step+1)+" of 4 · "+names[step],A.l,A.t-12,"left","middle",C("faint"),8.6);
    const v=document.getElementById("grverdict");v.className="verdict "+(step===3?"good":"");
    v.innerHTML=["<b>Start.</b> Four boxes, four equal scores of 0.5. Every box has a 25% probability.",
      "<b>Ask the machine once.</b> It flips the sign of the prize box. Every probability is still 25%, since (−0.5)² = 0.25. If you looked now you would learn nothing.",
      "<b>Flip about the average.</b> The average was 0.25. The three scores at 0.5 land at 0. The one at −0.5 lands at +1.",
      "<b>Look.</b> The prize box comes up with 100% probability. One question to the machine, and the answer is certain. Opening boxes one at a time takes 2.25 tries on average."][step];
  }
  document.getElementById("grnext").onclick=()=>{step=(step+1)%4;draw();};document.getElementById("grprev").onclick=()=>{step=(step+3)%4;draw();};
  redraws.push(draw);draw();
})();

/* ================= quick checks ================= */
quizEngine([
  {id:"q1",sec:"2.1",type:"mc",q:"Two waves of the same size meet with a shift of 180 degrees. What do you get?",
   opts:[["A wave twice as tall","That is what a shift of 0 gives. At 180 degrees one wave rises where the other falls."],["A flat line: they cancel",null],["The same wave as before","Both waves are still there and both push the medium. At 180 degrees they push in opposite directions at every moment."],["A wave with twice the frequency","Adding two waves of the same frequency never changes the frequency. It only changes the height."]],
   ans:1,sol:"<b>A flat line.</b> At a 180 degree shift, wherever wave A is at its peak wave B is at its trough. Their sum is zero everywhere. This is what noise-cancelling headphones do, and it is the move every quantum algorithm is built on."},
  {id:"q2",sec:"2.3",type:"num",unit:"percent",q:"The delay on the upper road is 60 degrees. What is the probability, in units of percent, that detector 0 fires?",
   ok:v=>v>=74&&v<=76,
   hint:v=>v===50?"50% is the answer for a 90 degree delay, where cos is zero. At 60 degrees cos is 0.5."
          :v===60?"The delay is 60 degrees, but the probability comes from cos(60°), which is 0.5."
          :v===25?"That is the probability of detector 1. The question asks for detector 0."
          :"Use (1 + cos(delay)) / 2. cos(60°) = 0.5.",
   sol:"(1 + cos 60°) / 2 = (1 + 0.5) / 2 = <b>75%</b>. Check it on the bench by setting the delay to 60 and read detector 0."},
  {id:"q3",sec:"2.4",type:"mc",q:"A pattern has a score of −0.6. What is the probability of reading that pattern?",
   opts:[["−60%. A negative probability","There is no such thing as a negative probability. The probability is the score squared, and squares are never negative."],["36%",null],["60%","Close. The probability is the score squared, not the score itself. 0.6 × 0.6 = 0.36."],["0%. Negative scores never come up","A negative score is just as likely as a positive one of the same size. The sign only matters when scores meet and cancel."]],
   ans:1,sol:"<b>36%.</b> Probability = score × score = (−0.6) × (−0.6) = 0.36. The minus sign disappears when you square. It matters only when this score is added to another score, where a −0.6 can wipe out a +0.6."},
  {id:"q4",sec:"2.5",type:"num",unit:"tries",q:"Four boxes, one prize. Using the score trick, how many questions to the machine does it take to find the prize for certain?",
   ok:v=>v===1,
   hint:v=>v===4?"That is checking every box. The score trick does better than that."
          :v===2?"Two tries is roughly the classical average. The bench needed fewer."
          :v>=3?"Fewer. Step through the bench and count how many times the machine was asked."
          :"Count the steps on the bench where the machine flips a sign.",
   sol:"<b>One.</b> The machine flips the prize box's sign once. The flip about the average then moves all of the probability onto that box. Opening boxes one at a time takes 2.25 tries on average, since you might open one, two, or three wrong boxes first."}
],"hs2-quiz-v1");

tocBuild();

})();