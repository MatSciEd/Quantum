(function(){
"use strict";
const REDUCED=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function norm3(a){const m=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/m,a[1]/m,a[2]/m];}
const D2R=Math.PI/180, R2D=180/Math.PI;
const KS=[2,3,4,5,6,8,12,16,32,64];
const h2=p=>{p=Math.min(Math.max(p,1e-12),1-1e-12);return -p*Math.log2(p)-(1-p)*Math.log2(1-p);};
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

    /* ghost (previous state) */
    if(S.ghost){
      g.globalAlpha=0.28;arrow([0,0,0],S.ghost,C("muted"),b,1.8);g.globalAlpha=1;
    }

    /* state vector */
    if(L<0.035){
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
/* canvas text with superscripts: characters such as ⁻¹⁵ are drawn as small raised digits,
   since the fonts carry some superscript digits and not others */
function supText(g,s,x,y,col,size,align,base,weight){
  const S="⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿ",N="0123456789−+n",runs=[];let cur="",up=false;
  for(const ch of s){const k=S.indexOf(ch),u=k>=0;if(u!==up&&cur){runs.push([cur,up]);cur="";}up=u;cur+=u?N[k]:ch;}
  if(cur)runs.push([cur,up]);
  size=size||9.5;g.fillStyle=col||C("muted");g.textBaseline=base||"middle";g.textAlign="left";
  let w=0;runs.forEach(r=>{mono(g,r[1]?size*0.72:size,weight||400);r.push(g.measureText(r[0]).width);w+=r[2];});
  let x0=(align==="right"||align==="end")?x-w:(align==="left"||align==="start")?x:x-w/2;
  runs.forEach(r=>{mono(g,r[1]?size*0.72:size,weight||400);g.fillText(r[0],x0,r[1]?y-size*0.42:y);x0+=r[2];});
}
const SUPRE=/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿ]/;
function axisText(g,txt,x,y,align,base,col,size){
  if(SUPRE.test(txt))return supText(g,txt,x,y,col,size,align,base);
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
   HERO - the dial grows from 2 positions to a continuum
   ================================================================ */
(function(){
  const cv=document.getElementById("heroDial"),g=setup(cv),cap=document.getElementById("heroCap");
  const seq=[2,4,8,16,32,64,1000];
  let idx=0,t=0,ptr=30;
  function draw(){
    const k=seq[idx];
    const shown=k>128?null:k;
    let a=ptr;
    if(k<=128)a=Math.round(ptr/(360/k))*(360/k);
    drawDial(g,cv,{ticks:k,pointer:a,pointerColor:C("zero")});
    cap.textContent=k>128?"a continuum · how many bits?":k+" positions · "+Math.log2(k).toFixed(0)+" bits";
  }
  if(REDUCED){idx=3;draw();return;}
  (function loop(){
    t+=1/60;ptr=(ptr+0.35)%360;
    if(t>2.2){t=0;idx=(idx+1)%seq.length;}
    draw();requestAnimationFrame(loop);
  })();
  redraws.push(draw);
})();

/* ================================================================
   BENCH 01 - register
   ================================================================ */
(function(){
  const bits=[0,1,1,0];
  const reg=document.getElementById("reg");
  function render(){
    reg.innerHTML="";
    bits.forEach(function(b,i){
      const el=document.createElement("button");el.className="tg"+(b?" on":"");
      el.innerHTML='<span>'+["a","b","c","d"][i]+'</span><span class="knob"></span><span class="val">'+b+'</span>';
      el.setAttribute("aria-label","switch "+["a","b","c","d"][i]+" is "+b);
      el.onclick=()=>{bits[i]^=1;render();};
      reg.appendChild(el);
    });
    const v=bits.reduce((s,b)=>s*2+b,0);
    document.getElementById("regread").innerHTML=
      '<span class="k">pattern</span>'+bits.join("")+'<br><span class="k">as a number</span>'+v+
      '<br><span class="k">capacity</span>4 switches → 2<sup>4</sup> = 16 patterns → <span class="z">4 bits</span>';
    const a=bits[0],b=bits[1];
    document.getElementById("gatetbl").innerHTML=
      "<tr><th>a</th><th>b</th><th>NOT a</th><th>a XOR b</th></tr>"+
      [[0,0],[0,1],[1,0],[1,1]].map(r=>{
        const on=r[0]===a&&r[1]===b;
        return "<tr>"+[r[0],r[1],1-r[0],r[0]^r[1]].map((x,j)=>'<td class="'+(on?"hi":"")+(j>=2?" out":"")+'">'+x+"</td>").join("")+"</tr>";
      }).join("");
  }
  render();
})();

/* ================================================================
   BENCH 02 - k-position dial
   ================================================================ */
(function(){
  const cv=document.getElementById("kDial"),g=setup(cv),sl=document.getElementById("kSl");
  let ptr=45;
  const names={2:"a switch, or BPSK",4:"QPSK",8:"8-PSK",16:"16-QAM",32:"32-QAM",64:"64-QAM"};
  function upd(){
    const k=KS[+sl.value], step=360/k, a=Math.round(ptr/step)*step%360;
    drawDial(g,cv,{ticks:k,pointer:a,pointerColor:C("zero")});
    document.getElementById("kV").textContent=k;
    document.getElementById("kread").innerHTML=
      '<span class="k">positions</span>'+k+
      '<br><span class="k">bits per symbol</span>log<sub>2</sub> '+k+' = <span class="z">'+Math.log2(k).toFixed(2)+'</span>'+
      '<br><span class="k">pointer at</span>position '+Math.round(a/step)%k+' of '+k+
      (names[k]?'<br><span class="k">in a comms course</span>'+names[k]:'');
  }
  sl.oninput=upd;dialClick(cv,a=>{ptr=a;upd();});
  redraws.push(upd);upd();
})();

/* ================================================================
   BENCH 03 - analog dial with noise
   ================================================================ */
(function(){
  const cv=document.getElementById("aDial"),g=setup(cv),sl=document.getElementById("nzSl");
  let ptr=200;
  function upd(){
    const dz=+sl.value, n=Math.floor(360/dz), bits=Math.log2(360/dz);
    drawDial(g,cv,{ticks:0,pointer:ptr,pointerColor:C("one"),fuzz:dz,cells:dz});
    document.getElementById("nzV").textContent=dz+"°";
    document.getElementById("aread").innerHTML=
      '<span class="k">positions the reader can tell apart</span>360° / '+dz+'° ≈ '+n+
      '<br><span class="k">bits the dial really holds</span>log<sub>2</sub>(360/'+dz+') = <span class="o">'+bits.toFixed(2)+'</span>'+
      '<br><span class="k">usable as whole bits</span>'+Math.floor(bits)+' bits, '+(1<<Math.floor(bits))+' positions';
  }
  sl.oninput=upd;dialClick(cv,a=>{ptr=a;upd();});
  redraws.push(upd);upd();
})();

/* ================================================================
   BENCH 04 - quantum dial
   ================================================================ */
(function(){
  const cv=document.getElementById("qDial"),g=setup(cv),sl=document.getElementById("qSl");
  let ticks=0, lastShots=null;
  const snaps=[["2 positions",2],["4 positions",4],["8 positions",8],["anywhere",0]];
  const row=document.getElementById("qsnap");
  snaps.forEach(function(s){
    const b=document.createElement("button");b.className="btn gate"+(s[1]===0?" on":"");b.textContent=s[0];
    b.onclick=()=>{ticks=s[1];[].forEach.call(row.children,c=>c.classList.remove("on"));b.classList.add("on");snap();upd();};
    row.appendChild(b);
  });
  function snap(){if(ticks){const st=360/ticks;sl.value=Math.round(+sl.value/st)*st%360;}}
  function paintDial(){
    const th=+sl.value;
    drawDial(g,cv,{ticks:ticks||0,pointer:th,pointerColor:th<=90||th>=270?C("zero"):C("one"),
      labels:{t:"|0⟩",b:"|1⟩",r:"|+⟩",l:"|−⟩"}});
  }
  function upd(){
    const th=+sl.value,p0=p0of(th);
    document.getElementById("qV").textContent=th+"°";
    paintDial();
    bars(document.getElementById("qbars"),p0,1-p0);
    document.getElementById("qread").innerHTML=
      '<span class="k">reading rule</span>P(0) = cos<sup>2</sup>('+th+'°/2) = <span class="z">'+p0.toFixed(3)+'</span>'+
      (lastShots?'<br><span class="k">last 200 readings</span>0 × <span class="z">'+lastShots[0]+'</span>&nbsp;&nbsp;1 × <span class="o">'+lastShots[1]+'</span>':'')+
      '<br><span class="k">bits per reading</span>1, every time';
  }
  sl.oninput=()=>{lastShots=null;snap();upd();};
  dialClick(cv,a=>{sl.value=Math.round(a);lastShots=null;snap();upd();});
  document.getElementById("qOnce").onclick=function(){
    const p0=p0of(+sl.value), r=Math.random()<p0?0:1, o=document.getElementById("qOut");
    o.textContent=r;o.className="outcome "+(r?"o":"z");
  };
  document.getElementById("qMany").onclick=function(){
    const p0=p0of(+sl.value);let z=0;for(let i=0;i<200;i++)if(Math.random()<p0)z++;
    lastShots=[z,200-z];upd();
  };
  redraws.push(upd);upd();
})();

/* ================================================================
   BENCH 05 - guessing game
   ================================================================ */
(function(){
  const cv=document.getElementById("gChart"),g=setup(cv);
  const KG=[2,3,4,6,8,16,32];
  let k=4, played={};
  const row=document.getElementById("gk");
  KG.forEach(function(kk){
    const b=document.createElement("button");b.className="btn gate"+(kk===k?" on":"");b.textContent=kk;
    b.onclick=()=>{k=kk;[].forEach.call(row.children,c=>c.classList.remove("on"));b.classList.add("on");upd();};
    row.appendChild(b);
  });
  function stats(kk){
    let p0=[];for(let j=0;j<kk;j++)p0.push(p0of(360*j/kk));
    const py0=p0.reduce((s,v)=>s+v,0)/kk;
    const succ=(Math.max.apply(null,p0)+Math.max.apply(null,p0.map(v=>1-v)))/kk;
    const I=h2(py0)-p0.reduce((s,v)=>s+h2(v),0)/kk;
    return {p0:p0,succ:succ,I:I};
  }
  function play(){
    const s=stats(k), guess0=s.p0.indexOf(Math.max.apply(null,s.p0)), guess1=s.p0.indexOf(Math.min.apply(null,s.p0));
    let hits=0, log=[];
    for(let r=0;r<1000;r++){
      const j=Math.floor(Math.random()*k), y=Math.random()<s.p0[j]?0:1, gs=y===0?guess0:guess1, hit=gs===j;
      if(hit)hits++;
      if(r>=995)log.push({j:j,y:y,g:gs,hit:hit});
    }
    played[k]=hits/1000;
    document.getElementById("glog").innerHTML='<b>last five rounds</b><br>'+log.map(x=>
      "Alice set "+x.j+" · Bob read "+x.y+" · guessed "+x.g+" · <span class='"+(x.hit?"hit'>right":"miss'>wrong")+"</span>").join("<br>");
    upd();
  }
  function upd(){
    const s=stats(k);
    document.getElementById("gread").innerHTML=
      '<span class="k">classical dial, '+k+' positions</span>Bob right 100% · gets log<sub>2</sub>'+k+' = '+Math.log2(k).toFixed(2)+' bits'+
      '<br><span class="k">quantum dial, '+k+' positions</span>Bob right <span class="o">'+(100*s.succ).toFixed(1)+'%</span> at best (2/k = '+(200/k).toFixed(1)+'%)'+
      (played[k]!==undefined?'<br><span class="k">your 1000 rounds</span><span class="o">'+(100*played[k]).toFixed(1)+'%</span> right':'')+
      '<br><span class="k">bits Bob actually gets</span><span class="p">'+s.I.toFixed(3)+'</span> per measurement, ceiling 1';
    chart();
  }
  function chart(){
    const A=frame(g,cv,{l:44,r:20,t:22,b:42});
    const X=kk=>A.l+A.w*(Math.log2(kk)-1)/4;
    const hTop=A.h*0.46, gap=26, hBot=A.h-hTop-gap;
    /* top: success rate */
    const t0=A.t, Yt=v=>t0+hTop*(1-v);
    [0,0.5,1].forEach(v=>{line(g,A.l,Yt(v),A.r,Yt(v),C("grid"),1);axisText(g,(v*100)+"%",A.l-6,Yt(v),"right","middle",C("faint"),9);});
    line(g,A.l,Yt(1),A.r,Yt(1),C("zero"),2);
    g.strokeStyle=C("one");g.lineWidth=2;g.beginPath();
    for(let kk=2;kk<=32;kk+=0.25){const x=X(kk),y=Yt(2/kk);kk===2?g.moveTo(x,y):g.lineTo(x,y);}g.stroke();
    KG.forEach(kk=>{
      const s=stats(kk);g.fillStyle=C("one");g.beginPath();g.arc(X(kk),Yt(s.succ),3,0,7);g.fill();
      if(played[kk]!==undefined){g.fillStyle=C("bench");g.beginPath();g.arc(X(kk),Yt(played[kk]),6,0,7);g.fill();
        g.strokeStyle=C("one");g.lineWidth=1.5;g.beginPath();g.arc(X(kk),Yt(played[kk]),5,0,7);g.stroke();}
    });
    axisText(g,"BOB IS RIGHT",A.l,A.t-11,"left","middle",C("faint"),8.6);
    axisText(g,"classical dial",A.r-4,Yt(1)+10,"right","middle",C("zero"),9);
    axisText(g,"quantum dial, 2/k",A.r-4,Yt(2/32)-10,"right","middle",C("one"),9);
    /* bottom: bits */
    const b0=A.t+hTop+gap, Yb=v=>b0+hBot*(1-v/5);
    [0,1,2,3,4,5].forEach(v=>{line(g,A.l,Yb(v),A.r,Yb(v),C("grid"),1);axisText(g,v+"",A.l-6,Yb(v),"right","middle",C("faint"),9);});
    g.strokeStyle=C("zero");g.lineWidth=2;g.beginPath();
    for(let kk=2;kk<=32;kk+=0.25){const x=X(kk),y=Yb(Math.log2(kk));kk===2?g.moveTo(x,y):g.lineTo(x,y);}g.stroke();
    dash(g,[5,4]);line(g,A.l,Yb(1),A.r,Yb(1),C("phase"),1.6);dash(g);
    g.strokeStyle=C("one");g.lineWidth=2;g.beginPath();
    KG.forEach((kk,i)=>{const x=X(kk),y=Yb(stats(kk).I);i?g.lineTo(x,y):g.moveTo(x,y);});g.stroke();
    KG.forEach(kk=>{g.fillStyle=C("one");g.beginPath();g.arc(X(kk),Yb(stats(kk).I),3,0,7);g.fill();});
    axisText(g,"BITS PER MEASUREMENT",A.l,b0-11,"left","middle",C("faint"),8.6);
    axisText(g,"classical, log₂k",X(11),Yb(Math.log2(11))-11,"center","middle",C("zero"),9);
    axisText(g,"one-bit ceiling (Holevo)",A.r-4,Yb(1)-9,"right","middle",C("phase"),9);
    axisText(g,"quantum",A.r-4,Yb(stats(32).I)-10,"right","middle",C("one"),9);
    KG.forEach(kk=>axisText(g,kk+"",X(kk),A.b+12,"center","middle",C("faint"),9));
    axisText(g,"positions k on the dial",A.r,A.b+27,"right","middle",C("faint"),9);
    /* current k marker */
    dash(g,[2,3]);line(g,X(k),A.t,X(k),A.b,C("rule-strong"),1);dash(g);
  }
  document.getElementById("gPlay").onclick=play;
  redraws.push(upd);upd();
})();

/* ================================================================
   BENCH 05b - two positions, rotatable detector (Helstrom)
   ================================================================ */
(function(){
  const cv=document.getElementById("hDial"),g=setup(cv),sep=document.getElementById("hSep"),mu=document.getElementById("hMu");
  function upd(){
    const D=+sep.value, m=+mu.value;
    const P=0.5*(Math.pow(Math.cos((0-m)*D2R/2),2)+Math.pow(Math.sin((D-m)*D2R/2),2));
    const best=0.5*(1+Math.sin(D*D2R/2));
    document.getElementById("hSepV").textContent=D+"°";document.getElementById("hMuV").textContent=m+"°";
    drawDial(g,cv,{ticks:0,pointers:[{a:0,c:C("zero"),label:"A"},{a:D,c:C("one"),label:"B"}],
      extra:function(gg,d){
        const p1=dialPt(d,m,d.R*1.08),p2=dialPt(d,m+180,d.R*1.08);
        dash(gg,[6,4]);line(gg,p1.x,p1.y,p2.x,p2.y,C("phase"),1.8);dash(gg);
        gg.fillStyle=C("phase");gg.beginPath();gg.arc(p1.x,p1.y,5,0,7);gg.fill();
        mono(gg,9.5,500);gg.fillStyle=C("phase");gg.textAlign="center";gg.textBaseline="middle";
        const q=dialPt(d,m,d.R*1.24);gg.fillText("detector",q.x,q.y);
      }});
    const close=Math.abs(P-best)<0.004;
    document.getElementById("hread").innerHTML=
      '<span class="k">Bob is right</span><span class="'+(close?"z":"o")+'">'+(100*P).toFixed(1)+'%</span> of the time at this detector angle'+
      '<br><span class="k">best possible, Helstrom</span>½(1 + sin('+D+'°/2)) = '+(100*best).toFixed(1)+'%'+
      '<br><span class="k">'+(close?'found it':'keep turning')+'</span>'+(close?'this is the best any detector can do':'the optimum is a specific angle. It is not halfway between A and B.');
  }
  sep.oninput=mu.oninput=upd;redraws.push(upd);upd();
})();

/* ================================================================
   BENCH 06 - recover the angle from N copies
   ================================================================ */
(function(){
  const cv=document.getElementById("eDial"),g=setup(cv),ch=document.getElementById("eChart"),gc=setup(ch);
  const sl=document.getElementById("eN");
  let hidden=70, est=null, runs=[], revealed=false;
  function newAngle(){hidden=20+Math.floor(Math.random()*140);est=null;revealed=false;upd();}
  function run(){
    const N=1<<+sl.value, p=p0of(hidden);let z=0;for(let i=0;i<N;i++)if(Math.random()<p)z++;
    const ph=z/N, th=2*Math.acos(Math.sqrt(Math.min(1,Math.max(0,ph))))*R2D, sig=R2D/Math.sqrt(N);
    est={N:N,z:z,th:th,sig:sig,err:Math.abs(th-hidden)};revealed=true;runs.push({N:N,err:est.err});upd();
  }
  function upd(){
    const N=1<<+sl.value;
    document.getElementById("eNV").textContent=N;
    const ptrs=[];
    if(revealed)ptrs.push({a:hidden,c:C("muted"),w:1.6,label:"true"});
    if(est)ptrs.push({a:est.th,c:C("zero"),label:"estimate"});
    drawDial(g,cv,{ticks:0,pointers:ptrs,labels:{t:"|0⟩",b:"|1⟩"},
      extra:est?function(gg,d){
        const a0=(est.th-est.sig-90)*D2R,a1=(est.th+est.sig-90)*D2R;
        gg.beginPath();gg.moveTo(d.cx,d.cy);gg.arc(d.cx,d.cy,d.R,a0,a1);gg.closePath();
        gg.fillStyle=hex(C("zero"),0.18);gg.fill();
      }:null});
    document.getElementById("eread").innerHTML=est?
      '<span class="k">readings</span>'+est.z+' zeros in '+est.N+
      '<br><span class="k">estimate</span><span class="z">'+est.th.toFixed(1)+'°</span> ± '+est.sig.toFixed(1)+'°'+
      '<br><span class="k">true angle</span>'+hidden+'° (off by '+est.err.toFixed(1)+'°)'+
      '<br><span class="k">error rule</span>57.3° / √N = '+est.sig.toFixed(1)+'°'
      :'<span class="k">status</span>angle hidden. Measure '+N+' copies to estimate it.';
    chart();
  }
  function chart(){
    const A=frame(gc,ch,{l:40,r:14,t:20,b:42});
    const X=N=>A.l+A.w*(Math.log2(N)-2)/12, Y=e=>A.b-A.h*(Math.log10(Math.max(e,0.1))+1)/3.2;
    [0.1,1,10,100].forEach(e=>{line(gc,A.l,Y(e),A.r,Y(e),C("grid"),1);axisText(gc,e+"°",A.l-5,Y(e),"right","middle",C("faint"),9);});
    [4,64,1024,16384].forEach(N=>axisText(gc,N>=1024?(N/1024)+"k":N+"",X(N),A.b+12,"center","middle",C("faint"),9));
    gc.strokeStyle=C("zero");gc.lineWidth=1.6;gc.beginPath();
    for(let l=2;l<=14;l+=0.5){const N=Math.pow(2,l),x=X(N),y=Y(R2D/Math.sqrt(N));l===2?gc.moveTo(x,y):gc.lineTo(x,y);}gc.stroke();
    runs.forEach(r=>{gc.fillStyle=hex(C("one"),0.85);gc.beginPath();gc.arc(X(r.N),Y(r.err),3.5,0,7);gc.fill();});
    axisText(gc,"ERROR OF THE ESTIMATE",A.l,A.t-9,"left","middle",C("faint"),8.6);
    axisText(gc,"57.3°/√N",X(4096),Y(R2D/64)-12,"center","middle",C("zero"),9);
    axisText(gc,"copies measured, N",A.r,A.b+27,"right","middle",C("faint"),9);
    line(gc,A.l,A.b,A.r,A.b,C("rule-strong"),1);
  }
  sl.oninput=upd;document.getElementById("eRun").onclick=run;document.getElementById("eNew").onclick=newAngle;
  redraws.push(upd);upd();
})();

/* ================================================================
   BENCH 07 - sphere
   ================================================================ */
(function(){
  const sph=Sphere(document.getElementById("sph"),{showPhase:true});
  const th=document.getElementById("sTh"),ph=document.getElementById("sPh");
  function upd(){
    const T=+th.value*D2R,P=+ph.value*D2R;
    sph.r=[Math.sin(T)*Math.cos(P),Math.sin(T)*Math.sin(P),Math.cos(T)];sph.len=1;sph.draw();
    const p0=Math.pow(Math.cos(T/2),2);
    document.getElementById("sThV").textContent=th.value+"°";document.getElementById("sPhV").textContent=ph.value+"°";
    bars(document.getElementById("sbars"),p0,1-p0);
    document.getElementById("sread").innerHTML=
      '<span class="k">numbers needed to write the state down</span>2, namely θ = '+th.value+'° and φ = '+ph.value+'°'+
      '<br><span class="k">bits a reading returns</span>1'+
      '<br><span class="k">what the phase changes</span><span class="p">nothing you can see here</span>';
  }
  th.oninput=ph.oninput=upd;redraws.push(upd);upd();
})();

/* ================================================================
   BENCH 08 - register scaling
   ================================================================ */
(function(){
  const cv=document.getElementById("rChart"),g=setup(cv),sl=document.getElementById("rN");
  const fmtBig=x=>x<1e6?x.toLocaleString():x.toExponential(2).replace("e+","×10^");
  function upd(){
    const n=+sl.value;
    document.getElementById("rNV").textContent=n;
    const A=frame(g,cv,{l:52,r:22,t:22,b:42});
    const X=k=>A.l+A.w*(k-1)/29, Y=v=>A.b-A.h*Math.log10(Math.max(v,1))/10;
    for(let e=0;e<=10;e+=2){line(g,A.l,Y(Math.pow(10,e)),A.r,Y(Math.pow(10,e)),C("grid"),1);axisText(g,e===0?"1":"10"+sup(e),A.l-7,Y(Math.pow(10,e)),"right","middle",C("faint"),9);}
    [1,5,10,15,20,25,30].forEach(k=>axisText(g,k+"",X(k),A.b+12,"center","middle",C("faint"),9));
    function curve(f,col,w,dsh){g.strokeStyle=col;g.lineWidth=w;if(dsh)dash(g,dsh);g.beginPath();
      for(let k=1;k<=30;k+=0.25){const x=X(k),y=Y(f(k));k===1?g.moveTo(x,y):g.lineTo(x,y);}g.stroke();dash(g);}
    curve(k=>Math.pow(2,k+1)-2,C("phase"),2.2);
    curve(k=>2*k,C("one"),2);
    curve(k=>k,C("zero"),2.2);
    curve(k=>k,C("ink"),1.4,[3,4]);
    dash(g,[2,3]);line(g,X(n),A.t,X(n),A.b,C("rule-strong"),1);dash(g);
    [[Math.pow(2,n+1)-2,C("phase")],[2*n,C("one")],[n,C("zero")]].forEach(d=>{
      g.fillStyle=C("bench");g.beginPath();g.arc(X(n),Y(d[0]),5.4,0,7);g.fill();
      g.fillStyle=d[1];g.beginPath();g.arc(X(n),Y(d[0]),3.6,0,7);g.fill();});
    axisText(g,"NUMBERS TO WRITE THE REGISTER DOWN",A.l,A.t-11,"left","middle",C("faint"),8.6);
    axisText(g,"entangled qubits, 2ⁿ⁺¹−2",X(12),Y(Math.pow(2,13))-13,"center","middle",C("phase"),9);
    axisText(g,"independent qubits, 2n",X(21),Y(42)-12,"center","middle",C("one"),9);
    axisText(g,"switches, n  =  bits you can read, n",X(21),Y(21)+13,"center","middle",C("zero"),9);
    axisText(g,"register size n",A.r,A.b+27,"right","middle",C("faint"),9);
    line(g,A.l,A.b,A.r,A.b,C("rule-strong"),1);
    document.getElementById("rread").innerHTML=
      '<span class="k">'+n+' switches</span>'+n+' bits to describe, '+n+' to read'+
      '<br><span class="k">'+n+' independent qubits</span>'+(2*n)+' real numbers'+
      '<br><span class="k">'+n+' entangled qubits</span><span class="p">'+fmtBig(Math.pow(2,n+1)-2)+'</span> real numbers'+
      '<br><span class="k">bits you can read out</span><span class="z">'+n+'</span>, always';
  }
  function sup(e){const m={"2":"²","4":"⁴","6":"⁶","8":"⁸","10":"¹⁰"};return m[String(e)]||"";}
  sl.oninput=upd;redraws.push(upd);upd();
})();

/* ================================================================
   BENCH 09 - superdense coding
   ================================================================ */
(function(){
  const rows=[["00","do nothing (I)","|00⟩"],["01","flip it (X)","|01⟩"],["10","phase flip (Z)","|10⟩"],["11","both (Z then X)","|11⟩"]];
  let cur=2;
  const bt=document.getElementById("sdbits");
  rows.forEach(function(r,i){
    const b=document.createElement("button");b.className="btn gate"+(i===cur?" on":"");b.textContent=r[0];
    b.onclick=()=>{cur=i;[].forEach.call(bt.children,c=>c.classList.remove("on"));b.classList.add("on");upd();};
    bt.appendChild(b);
  });
  function upd(){
    const r=rows[cur];
    document.getElementById("sdcirc").innerHTML=
      '<span class="ket">shared pair</span><span class="wire"></span><span class="op ph">Alice: '+r[1]+'</span><span class="wire"></span>'+
      '<span class="op">send 1 qubit</span><span class="wire"></span><span class="mtr">Bob: measure the pair</span>';
    document.getElementById("sdtbl").innerHTML=
      "<tr><th>Alice wants to send</th><th>she applies to her qubit</th><th>Bob reads</th></tr>"+
      rows.map((x,i)=>"<tr>"+[x[0],x[1],x[2]].map((c,j)=>'<td class="'+(i===cur?"on":"")+(j===2?" out":"")+'">'+c+"</td>").join("")+"</tr>").join("");
    document.getElementById("sdread").innerHTML=
      '<span class="k">qubits that traveled after Alice chose</span>1'+
      '<br><span class="k">bits delivered</span><span class="z">2</span>, with certainty'+
      '<br><span class="k">qubits Bob holds at the end</span>2, so the one-bit-per-qubit rule survives';
  }
  redraws.push(upd);upd();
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

quizEngine([
    {id:"q1",sec:"6.2",type:"num",unit:"positions",
     q:"How many positions does a dial need to hold 7 bits?",
     ok:v=>v===128,
     hint:v=>v===7?"That is the number of bits. The question asks for positions."
            :v===14?"Bits do not add up to positions. Each extra bit doubles the positions."
            :"Bits = log₂(positions), so positions = 2 to the power of the bits.",
     sol:"2<sup>7</sup> = 128. And 129 positions would still hold only 7 bits, since the extra position cannot be used without confusing it with a neighbor once noise is present. That is the next section."},
    {id:"q2",sec:"6.3",type:"num",unit:"bits",
     q:"The reader noise is 5 degrees. How many bits does the dial hold?",
     ok:v=>v>=6&&v<=6.2,
     hint:v=>v===72?"72 is the number of positions the reader can tell apart. Take log₂ of it."
            :v===5?"That is the noise. Start from 360° / 5°."
            :"Usable positions = 360° / δ. Then bits = log₂ of that.",
     sol:"360 / 5 = 72 usable positions, and log<sub>2</sub> 72 = 6.17 bits. Rounding down to whole bits gives 6 bits, which is 64 positions. The other 8 positions go unused."},
    {id:"q3",sec:"6.4",type:"mc",
     q:"The pointer is at 90 degrees, three o'clock. What do you get when you measure?",
     opts:[
       ["90 degrees","No measurement ever returns the angle. As item 2 in the box at the top of this chapter says, a reading is a 0 or a 1."],
       ["0.5","0.5 is the probability of reading a 0. It is not something the measurement hands you. You get a 0 or a 1."],
       ["A 0 or a 1, each with probability ½",null],
       ["Always 0, since the pointer is closer to |0⟩ than to |1⟩","At 90 degrees the pointer is exactly halfway between the poles. cos²(45°) = 0.5."]],
     ans:2,
     sol:"A 0 or a 1, each with probability cos<sup>2</sup>(45°) = 0.5. A fair coin. You do not get \"90 degrees\", and no single measurement ever will."},
    {id:"q4",sec:"6.5",type:"mc",
     q:"Alice uses 4 positions on the quantum dial. Classically that is 2 bits. What does Bob get from one measurement?",
     opts:[
       ["2 bits, the same as the classical dial","The ceiling is one bit per qubit per measurement, however many positions Alice uses. That is the dashed line in the chart."],
       ["At most 1 bit, and he guesses the position right half the time",null],
       ["Nothing. A single measurement is a pure guess","Not nothing. The two pole positions are told apart perfectly. It is the two equator positions that look like coin flips."],
       ["4 bits, one for each position","Bits grow as log₂ of the positions, and even that only holds for a classical dial."]],
     ans:1,
     sol:"At most 1 bit, and with the best detector he guesses the position correctly half the time, which is 2/k with k = 4. The four positions are two opposite pairs, the two poles and two points on the equator. A detector can tell one opposite pair apart with certainty, but the other pair then gives coin flips."},
    {id:"q5",sec:"6.6",type:"num",unit:"copies",
     q:"You want the angle to about one degree. Roughly how many copies do you need?",
     ok:v=>v>=2500&&v<=4500,
     near:v=>v>=1000&&v<=10000,
     hint:v=>v===57||v===57.3?"57.3° is the error for a single copy. Set 57.3°/√N equal to 1° and solve for N."
            :v<100?"Far too few. The error shrinks only as the square root of the number of copies."
            :"The error is 57.3° / √N. Set that equal to 1° and solve for N.",
     sol:"The error is 57.3° / √N. For one degree, √N = 57.3, so N ≈ 3300. A quantum sensor is a device that prepares and measures that many copies every second."},
    {id:"q6",sec:"6.8",type:"mc",
     q:"50 qubits. How many numbers does it take to describe the register, and how many bits can you read out?",
     opts:[
       ["50 and 50","That is the count for 50 switches. Entangled qubits need far more numbers to describe."],
       ["About 2<sup>51</sup> and 50",null],
       ["100 and 100","100 is the count for 50 independent qubits. And the readout is never more than one bit per qubit."],
       ["2<sup>50</sup> and 2<sup>50</sup>","The description is exponential, but the readout is not. Measuring 50 qubits returns 50 bits."]],
     ans:1,
     sol:"About 2<sup>51</sup>, which is two quadrillion real numbers, and 50 bits. The first number is why nobody can simulate 50 qubits on a laptop. The second is why that fact alone does not make a quantum computer useful."}
  ],"hmb-quiz-v1");

})();