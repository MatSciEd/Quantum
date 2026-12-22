(function(){
"use strict";

/* ================= tiny complex / matrix layer ================= */
const cx=(re,im)=>({re:re,im:im||0});
const cadd=(a,b)=>({re:a.re+b.re,im:a.im+b.im});
const cmul=(a,b)=>({re:a.re*b.re-a.im*b.im,im:a.re*b.im+a.im*b.re});
const cscl=(a,s)=>({re:a.re*s,im:a.im*s});
const cconj=a=>({re:a.re,im:-a.im});
const cabs2=a=>a.re*a.re+a.im*a.im;
const carg=a=>Math.atan2(a.im,a.re);
const S2=Math.SQRT1_2;
const REDUCED=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const GATES={
  X:[[cx(0),cx(1)],[cx(1),cx(0)]],
  Y:[[cx(0),cx(0,-1)],[cx(0,1),cx(0)]],
  Z:[[cx(1),cx(0)],[cx(0),cx(-1)]],
  H:[[cx(S2),cx(S2)],[cx(S2),cx(-S2)]],
  S:[[cx(1),cx(0)],[cx(0),cx(0,1)]],
  T:[[cx(1),cx(0)],[cx(0),cx(Math.cos(Math.PI/4),Math.sin(Math.PI/4))]]
};
const AXES={X:[1,0,0],Y:[0,1,0],Z:[0,0,1],H:[S2,0,S2],S:[0,0,1],T:[0,0,1]};
const ANGS={X:Math.PI,Y:Math.PI,Z:Math.PI,H:Math.PI,S:Math.PI/2,T:Math.PI/4};

function rotM(ax,g){
  const n=norm3(ax),c=Math.cos(g/2),s=Math.sin(g/2);
  return [[cx(c,-s*n[2]), cx(-s*n[1],-s*n[0])],
          [cx( s*n[1],-s*n[0]), cx(c, s*n[2])]];
}
function matVec(M,v){
  return [cadd(cmul(M[0][0],v[0]),cmul(M[0][1],v[1])),
          cadd(cmul(M[1][0],v[0]),cmul(M[1][1],v[1]))];
}
function matMul(A,B){
  const R=[[cx(0),cx(0)],[cx(0),cx(0)]];
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)
    R[i][j]=cadd(cmul(A[i][0],B[0][j]),cmul(A[i][1],B[1][j]));
  return R;
}
function blochOf(v){
  const ab=cmul(cconj(v[0]),v[1]);
  return [2*ab.re,2*ab.im,cabs2(v[0])-cabs2(v[1])];
}
function stateOf(th,ph){return [cx(Math.cos(th/2)),cx(Math.cos(ph)*Math.sin(th/2),Math.sin(ph)*Math.sin(th/2))];}
function norm3(a){const m=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/m,a[1]/m,a[2]/m];}
const fmt=(x,n)=>{const v=(Math.abs(x)<5e-7?0:x);return v.toFixed(n===undefined?3:n);};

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
function axisText(g,txt,x,y,align,base,col,size){
  if(SUPRE.test(txt))return supText(g,txt,x,y,col,size,align,base);
  labelFont(g,size||9.5,400);g.fillStyle=col||C("muted");
  g.textAlign=align||"center";g.textBaseline=base||"middle";g.fillText(txt,x,y);
}

/* ================================================================
   BENCH 01 - classical truth tables
   ================================================================ */
(function(){
  const KT=1.380649e-23*300*Math.LN2;
  const defs={
    AND:{n:2,out:i=>[(i>>1)&(i&1)],oname:["a AND b"],rev:false},
    OR:{n:2,out:i=>[((i>>1)|(i&1))],oname:["a OR b"],rev:false},
    XOR:{n:2,out:i=>[((i>>1)^(i&1))],oname:["a XOR b"],rev:false},
    NAND:{n:2,out:i=>[1-(((i>>1)&(i&1)))],oname:["a NAND b"],rev:false},
    NOT:{n:1,out:i=>[1-i],oname:["NOT a"],rev:true},
    CNOT:{n:2,out:i=>[(i>>1),((i>>1)^(i&1))],oname:["a","a XOR b"],rev:true}
  };
  let cur="AND";
  const pal=document.getElementById("clgates");
  Object.keys(defs).forEach(k=>{
    const b=document.createElement("button");b.className="btn gate"+(k===cur?" on":"");b.textContent=k;
    b.onclick=()=>{cur=k;[].forEach.call(pal.children,c=>c.classList.remove("on"));b.classList.add("on");render();};
    pal.appendChild(b);
  });
  function render(){
    const d=defs[cur],N=1<<d.n,rows=[],counts={};
    for(let i=0;i<N;i++){
      const o=d.out(i),key=o.join("");
      counts[key]=(counts[key]||0)+1;
      rows.push({in:i,o:o,key:key});
    }
    let Hout=0;Object.keys(counts).forEach(k=>{const p=counts[k]/N;Hout-=p*Math.log2(p);});
    const Hin=d.n, erased=Hin-Hout;
    const inNames=d.n===2?["a","b"]:["a"];
    let html="<tr>"+inNames.map(s=>"<th>"+s+"</th>").join("")+d.oname.map(s=>"<th>"+s+"</th>").join("")+"<th>Inputs here</th></tr>";
    rows.forEach(r=>{
      const bits=[];for(let k=d.n-1;k>=0;k--)bits.push((r.in>>k)&1);
      const mult=counts[r.key];
      html+="<tr>"+bits.map(b=>"<td>"+b+"</td>").join("")+
        r.o.map(b=>'<td class="out">'+b+"</td>").join("")+
        '<td class="'+(mult>1?"hi":"lo")+'">'+mult+(mult>1?" ← ambiguous":"")+"</td></tr>";
    });
    document.getElementById("cltbl").innerHTML=html;
    const v=document.getElementById("clverdict");
    v.className="verdict "+(d.rev?"good":"bad");
    v.innerHTML=d.rev
      ? "<b>Reversible.</b> Every input has its own output. Read the output, run the table backwards, recover the input. Nothing was forgotten."
      : "<b>Irreversible.</b> "+d.n+" bits in, "+d.oname.length+" bit out. Several inputs land on the same output, so the input cannot be recovered.";
    document.getElementById("clkv").innerHTML=
      "<dt>H(input)</dt><dd>"+Hin.toFixed(3)+" bits</dd>"+
      "<dt>H(output)</dt><dd>"+Hout.toFixed(3)+" bits</dd>"+
      "<dt>erased</dt><dd>"+erased.toFixed(3)+" bits</dd>"+
      "<dt>heat floor</dt><dd>"+(erased*KT*1e21).toFixed(2)+" zJ at 300 K</dd>"+
      "<dt>quantum twin</dt><dd>"+(d.rev?"exists directly":"needs an extra wire")+"</dd>";
  }
  render();
})();

/* ================================================================
   BENCH 02 - one qubit, three pictures
   ================================================================ */
(function(){
  const sph=Sphere(document.getElementById("q1Sphere"),{showPhase:true});
  const pc=document.getElementById("q1Pol"),pg=figureSetup(pc);
  const th=document.getElementById("q1theta"),ph=document.getElementById("q1phi");
  let t=0;
  const presets=[["|0⟩",0,0],["|1⟩",180,0],["|+⟩",90,0],["|−⟩",90,180],["|i⟩",90,90]];
  const pp=document.getElementById("q1presets");
  presets.forEach(p=>{const b=document.createElement("button");b.className="btn gate";b.textContent=p[0];
    b.onclick=()=>{th.value=p[1];ph.value=p[2];upd();};pp.appendChild(b);});

  function polar(){
    const T=+th.value*Math.PI/180, P=+ph.value*Math.PI/180;
    const a=Math.cos(T/2), b=Math.sin(T/2);
    const W=pc._w,H=pc._h,cxp=W/2,cyp=H/2,R=Math.min(W,H)*0.34;
    clear(pg,pc,C("bench"));
    dash(pg,[3,3]);
    line(pg,cxp-R*1.25,cyp,cxp+R*1.25,cyp,hex(C("sphere"),0.3),1);
    line(pg,cxp,cyp-R*1.25,cxp,cyp+R*1.25,hex(C("sphere"),0.3),1);
    dash(pg);
    axisText(pg,"H  |0⟩",cxp+R*1.3,cyp-9,"right","middle",C("zero"),9.5);
    axisText(pg,"V  |1⟩",cxp+5,cyp-R*1.3,"left","middle",C("one"),9.5);
    pg.strokeStyle=C("phase");pg.lineWidth=2;pg.beginPath();
    for(let i=0;i<=240;i++){
      const u=i/240*Math.PI*2, x=cxp+R*a*Math.cos(u), y=cyp-R*b*Math.cos(u+P);
      i?pg.lineTo(x,y):pg.moveTo(x,y);
    }
    pg.stroke();
    const x=cxp+R*a*Math.cos(t), y=cyp-R*b*Math.cos(t+P);
    pg.fillStyle=C("phase");pg.beginPath();pg.arc(x,y,4.2,0,7);pg.fill();
    line(pg,cxp,cyp,x,y,hex(C("phase"),0.45),1);
    axisText(pg,"field traced over one cycle",cxp,H-11,"center","middle",C("faint"),9);
  }
  function upd(){
    const T=+th.value*Math.PI/180, P=+ph.value*Math.PI/180;
    const v=stateOf(T,P), r=blochOf(v);
    sph.r=r;sph.len=1;sph.draw();
    document.getElementById("q1thetaV").textContent=th.value+"°";
    document.getElementById("q1phiV").textContent=ph.value+"°";
    const a=v[0],b=v[1];
    document.getElementById("q1read").innerHTML=
      '<span class="k">a =</span> <span class="z">'+fmt(a.re)+'</span><br>'+
      '<span class="k">b =</span> <span class="o">'+fmt(b.re)+(b.im<0?" − ":" + ")+fmt(Math.abs(b.im))+'i</span><br>'+
      '<span class="k">&nbsp;&nbsp;=</span> <span class="o">'+fmt(Math.hypot(b.re,b.im))+'</span> <span class="k">· e<sup>i·<span class="p">'+fmt(carg(b)*180/Math.PI,1)+'°</span></sup></span><br>'+
      '<span class="k">r  =</span> ('+fmt(r[0],2)+", "+fmt(r[1],2)+", "+fmt(r[2],2)+")";
    bars(document.getElementById("q1bars"),cabs2(a),cabs2(b));
    polar();
  }
  th.oninput=ph.oninput=upd;
  redraws.push(upd);
  upd();
  if(!REDUCED)(function loop(){t+=0.028;polar();requestAnimationFrame(loop);})();
})();

/* ================================================================
   BENCH 03 - gate sandbox
   ================================================================ */
(function(){
  const sph=Sphere(document.getElementById("g1Sphere"),{});
  let st=[cx(1),cx(0)], hist=[], anim=null, acc=[[cx(1),cx(0)],[cx(0),cx(1)]];
  const rotSlider=document.getElementById("grot");
  const pal=document.getElementById("gpal");
  const names=["X","Y","Z","H","S","T","Rx","Ry","Rz"];
  names.forEach(n=>{
    const b=document.createElement("button");b.className="btn gate";
    b.innerHTML=n.length>1?n[0]+"<sub>"+n[1]+"</sub>":n;
    b.onclick=()=>apply(n);pal.appendChild(b);
  });
  function gateFor(n){
    const g=+rotSlider.value*Math.PI/180;
    if(GATES[n])return {M:GATES[n],ax:AXES[n],ang:ANGS[n],label:n};
    const ax=n==="Rx"?[1,0,0]:n==="Ry"?[0,1,0]:[0,0,1];
    return {M:rotM(ax,g),ax:ax,ang:g,label:n+"("+(+rotSlider.value)+"°)"};
  }
  function apply(n){
    if(anim)return;
    const G=gateFor(n), from=st.slice();
    hist.push({n:n,label:G.label,M:G.M,before:from.slice()});
    acc=matMul(G.M,acc);
    const t0=performance.now(), dur=420;
    sph.axis=G.ax;
    anim=function(now){
      const k=Math.min(1,(now-t0)/dur), e=k<0.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
      const inter=matVec(rotM(G.ax,G.ang*e),from);
      sph.r=blochOf(inter);sph.len=1;sph.axisT=1;sph.draw();
      if(k<1){requestAnimationFrame(anim);}
      else{st=matVec(G.M,from);anim=null;fade();paint();}
    };
    requestAnimationFrame(anim);
    circuit();
  }
  function fade(){
    const t0=performance.now();
    (function f(now){
      const k=Math.min(1,(now-t0)/380);sph.axisT=1-k;sph.draw();
      if(k<1)requestAnimationFrame(f);else{sph.axis=null;sph.draw();}
    })(performance.now());
  }
  function circuit(){
    const el=document.getElementById("gcirc");
    let h='<span class="ket">|0⟩</span><span class="wire"></span>';
    hist.forEach(x=>{h+='<span class="op'+(x.n==="Z"||x.n==="S"||x.n==="T"||x.n==="Rz"?" ph":"")+'">'+x.label+'</span><span class="wire"></span>';});
    h+='<span class="mtr">measure</span>';
    el.innerHTML=h;
  }
  function matrixBox(){
    const M=acc,cells=[];
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const z=M[i][j];
      cells.push(fmt(z.re,2)+(z.im<0?"−":"+")+fmt(Math.abs(z.im),2)+"i");
    }
    document.getElementById("gmatrix").innerHTML='<div class="matrix">'+cells.map(c=>"<span>"+c+"</span>").join("")+"</div>";
  }
  function paint(){
    const r=blochOf(st);sph.r=r;sph.len=1;sph.draw();
    const a=st[0],b=st[1],p0=cabs2(a),p1=cabs2(b);
    const rel=carg(b)-carg(a);
    document.getElementById("gread").innerHTML=
      '<span class="k">a =</span> <span class="z">'+fmt(a.re)+(a.im<0?" − ":" + ")+fmt(Math.abs(a.im))+'i</span>&nbsp;&nbsp;'+
      '<span class="k">b =</span> <span class="o">'+fmt(b.re)+(b.im<0?" − ":" + ")+fmt(Math.abs(b.im))+'i</span><br>'+
      '<span class="k">relative phase =</span> <span class="p">'+fmt(((rel*180/Math.PI)%360+360)%360,1)+'°</span>'+
      '&nbsp;&nbsp;<span class="k">|r| =</span> '+fmt(Math.hypot(r[0],r[1],r[2]),3);
    bars(document.getElementById("gbars"),p0,p1);
    matrixBox();
  }
  document.getElementById("gundo").onclick=()=>{
    if(anim||!hist.length)return;
    const last=hist.pop();st=last.before.slice();
    acc=[[cx(1),cx(0)],[cx(0),cx(1)]];hist.forEach(x=>{acc=matMul(x.M,acc);});
    circuit();paint();
  };
  document.getElementById("greset").onclick=()=>{
    if(anim)return;st=[cx(1),cx(0)];hist=[];acc=[[cx(1),cx(0)],[cx(0),cx(1)]];circuit();paint();
  };
  document.getElementById("gshoot").onclick=()=>{
    const p1=cabs2(st[1]);let ones=0;
    for(let i=0;i<1000;i++)if(Math.random()<p1)ones++;
    const el=document.getElementById("gread");
    el.innerHTML+='<br><span class="k">1000 shots →</span> 0: <span class="z">'+(1000-ones)+'</span>&nbsp;&nbsp;1: <span class="o">'+ones+'</span>';
  };
  rotSlider.oninput=()=>{document.getElementById("grotV").textContent=rotSlider.value+"°";};
  document.getElementById("grotV").textContent=rotSlider.value+"°";
  redraws.push(paint);
  circuit();paint();
})();

/* ================================================================
   BENCH 04 - Mach-Zehnder
   ================================================================ */
(function(){
  const cvS=document.getElementById("mzCanvas"),gs=figureSetup(cvS);
  const fr=document.getElementById("mzFringe"),gf=figureSetup(fr);
  const sph=Sphere(document.getElementById("mzSphere"),{small:true,scale:0.34});
  const sl=document.getElementById("mzphi");
  let stage=2, sweep=null;
  const segs=[["after H","0"],["after phase","1"],["after 2nd H","2"]];
  const seg=document.getElementById("mzstage");
  segs.forEach((s,i)=>{const b=document.createElement("button");b.textContent=s[0];b.className=i===2?"on":"";
    b.onclick=()=>{stage=i;[].forEach.call(seg.children,c=>c.classList.remove("on"));b.classList.add("on");upd();};
    seg.appendChild(b);});

  function stateAt(phi,k){
    let v=[cx(1),cx(0)];
    v=matVec(GATES.H,v);
    if(k>=1)v=matVec(rotM([0,0,1],phi),v);
    if(k>=2)v=matVec(GATES.H,v);
    return v;
  }
  function schematic(phi){
    const W=cvS._w,nar=cvS._narrow;
    clear(gs,cvS,C("bench"));
    const yU=nar?72:54,yL=nar?122:104,x0=nar?32:44,xC1=nar?66:140,xC2=nar?W-34:430,xD=540,xm=nar?(xC1+xC2)/2:299,rp=nar?28:34;
    const p1=Math.pow(Math.sin(phi/2),2),p0=1-p1;
    /* input */
    line(gs,x0,(yU+yL)/2,xC1,(yU+yL)/2,C("rule-strong"),1.6);
    axisText(gs,"|0⟩",x0-8,(yU+yL)/2,"right","middle",C("muted"),11);
    /* couplers */
    function coupler(x,label){
      gs.fillStyle=C("surface");gs.strokeStyle=C("ink-2");gs.lineWidth=1.3;
      rr(gs,x-13,yU-14,26,(yL-yU)+28,3);gs.fill();gs.stroke();
      labelFont(gs,10,600);gs.fillStyle=C("ink");gs.textAlign="center";gs.textBaseline="middle";
      gs.save();gs.translate(x,(yU+yL)/2);gs.rotate(-Math.PI/2);gs.fillText(label,0,0);gs.restore();
    }
    coupler(xC1,"3 dB");coupler(xC2,"3 dB");
    /* arms */
    [yU,yL].forEach(y=>{
      line(gs,xC1+13,(yU+yL)/2,xC1+rp,y,C("rule-strong"),1.6);
      line(gs,xC1+rp,y,xC2-rp,y,C("rule-strong"),1.6);
      line(gs,xC2-rp,y,xC2-13,(yU+yL)/2,C("rule-strong"),1.6);
    });
    /* phase shifter */
    gs.fillStyle=C("bench");gs.strokeStyle=C("phase");gs.lineWidth=1.5;
    rr(gs,xm-37,yU-13,74,26,3);gs.fill();gs.stroke();
    labelFont(gs,10.5,500);gs.fillStyle=C("phase");gs.textAlign="center";gs.textBaseline="middle";
    gs.fillText("φ = "+Math.round(phi*180/Math.PI)+"°",xm,yU);
    axisText(gs,"phase shifter",xm,yU-24,"center","middle",C("faint"),9);
    axisText(gs,"reference arm",xm,yL+20,"center","middle",C("faint"),9);
    /* detectors */
    /* on a phone they sit below the interferometer */
    if(nar)[[172,p0,"port 0",C("zero"),-6],[202,p1,"port 1",C("one"),6]].forEach(function(d){
      const b0=112,b1=xC2-18;
      line(gs,xC2+d[4],yL+14,xC2+d[4],d[0],C("rule-strong"),1.6);line(gs,xC2+d[4]+1,d[0],b1,d[0],C("rule-strong"),1.6);
      gs.fillStyle=C("surface");gs.strokeStyle=C("rule-strong");gs.lineWidth=1;rr(gs,b0,d[0]-11,b1-b0,22,3);gs.fill();gs.stroke();
      gs.fillStyle=hex(d[3],0.85);rr(gs,b0+1,d[0]-10,(b1-b0-2)*d[1],20,2);gs.fill();
      labelFont(gs,10,500);gs.fillStyle=C("ink");gs.textAlign="left";gs.textBaseline="middle";
      gs.fillText(d[2]+"  "+(d[1]*100).toFixed(1)+"%",8,d[0]);
    });
    else [[yU,p0,"port 0",C("zero")],[yL,p1,"port 1",C("one")]].forEach(function(d){
      line(gs,xC2+13,(yU+yL)/2,xD-4,d[0],C("rule-strong"),1.6);
      gs.fillStyle=C("surface");gs.strokeStyle=C("rule-strong");gs.lineWidth=1;
      rr(gs,xD,d[0]-13,116,26,3);gs.fill();gs.stroke();
      gs.fillStyle=hex(d[3],0.85);
      rr(gs,xD+1,d[0]-12,114*d[1],24,2);gs.fill();
      labelFont(gs,10,500);gs.fillStyle=C("ink");gs.textAlign="left";gs.textBaseline="middle";
      gs.fillText(d[2]+"   "+(d[1]*100).toFixed(1)+"%",xD+124,d[0]);
    });
    /* circuit equivalent */
    const yc=nar?250:186,gap=(W-240)/4,xM=nar?W-80:xC2+40,wM=nar?72:86;   /* phone: boxes 38, 58, 38 and 72 wide with equal gaps */
    line(gs,nar?32:36,yc,nar?xM:W-150,yc,C("rule"),1);
    axisText(gs,"|0⟩",28,yc,"right","middle",C("muted"),11);
    const ops=nar?[["H",51+gap,C("ink-2"),19],["Rᴢ(φ)",99+2*gap,C("phase"),29],["H",147+3*gap,C("ink-2"),19]]:[["H",120,C("ink-2"),27],["Rᴢ(φ)",240,C("phase"),27],["H",380,C("ink-2"),27]];
    ops.forEach(function(o){
      gs.fillStyle=C("surface");gs.strokeStyle=o[2];gs.lineWidth=1.3;
      rr(gs,o[1]-o[3],yc-14,2*o[3],28,3);gs.fill();gs.stroke();
      labelFont(gs,11,500);gs.fillStyle=o[2];gs.textAlign="center";gs.textBaseline="middle";gs.fillText(o[0],o[1],yc);
    });
    gs.strokeStyle=C("zero");gs.lineWidth=1.3;rr(gs,xM,yc-14,wM,28,3);gs.stroke();
    labelFont(gs,10,500);gs.fillStyle=C("zero");gs.fillText("measure",xM+wM/2,yc);
    axisText(gs,"The same device, written as a circuit",nar?8:36,yc+30,"left","middle",C("faint"),8.6);
    axisText(gs,"Optical or microwave interferometer",nar?8:36,nar?14:20,"left","middle",C("faint"),8.6);
  }
  function fringe(phi){
    const A=frame(gf,fr,{l:42,r:58,t:20,b:32});
    /* grid */
    for(let k=0;k<=4;k++){
      const y=A.t+A.h*k/4;
      line(gf,A.l,y,A.r,y,C("grid"),1);
      axisText(gf,(100-k*25)+"%",A.l-7,y,"right","middle",C("faint"),9);
    }
    for(let k=0;k<=4;k++){
      const x=A.l+A.w*k/4;
      axisText(gf,(k*180)+"°",x,A.b+13,"center","middle",C("faint"),9);
    }
    function curve(f,col,w){
      gf.strokeStyle=col;gf.lineWidth=w||2;gf.beginPath();
      for(let i=0;i<=200;i++){
        const p=i/200*Math.PI*4, x=A.l+A.w*i/200, y=A.b-A.h*f(p);
        i?gf.lineTo(x,y):gf.moveTo(x,y);
      }
      gf.stroke();
    }
    curve(p=>Math.pow(Math.cos(p/2),2),C("zero"));
    curve(p=>Math.pow(Math.sin(p/2),2),C("one"));
    const xm=A.l+A.w*(phi/(4*Math.PI));
    dash(gf,[3,3]);line(gf,xm,A.t,xm,A.b,C("rule-strong"),1);dash(gf);
    [[Math.pow(Math.cos(phi/2),2),C("zero")],[Math.pow(Math.sin(phi/2),2),C("one")]].forEach(function(d){
      const y=A.b-A.h*d[0];
      gf.fillStyle=C("bench");gf.beginPath();gf.arc(xm,y,5.2,0,7);gf.fill();
      gf.fillStyle=d[1];gf.beginPath();gf.arc(xm,y,3.6,0,7);gf.fill();
    });
    axisText(gf,"P(0)",A.r+6,A.b-A.h*Math.pow(Math.cos(phi/2),2),"left","middle",C("zero"),9.5);
    axisText(gf,"P(1)",A.r+6,A.b-A.h*Math.pow(Math.sin(phi/2),2),"left","middle",C("one"),9.5);
    axisText(gf,"detector output vs arm phase φ",A.l,A.t-10,"left","middle",C("faint"),9);
    line(gf,A.l,A.b,A.r,A.b,C("rule-strong"),1);
  }
  function upd(){
    const phi=+sl.value*Math.PI/180;
    document.getElementById("mzphiV").textContent=sl.value+"°";
    schematic(phi);fringe(phi);
    const v=stateAt(phi,stage);
    sph.r=blochOf(v);sph.len=1;sph.cap=["after H","after phase","after 2nd H"][stage];sph.draw();
    document.getElementById("mzStageCap").textContent=
      stage===0?"On the equator: a fair coin":stage===1?"Phase walks around the equator, probabilities frozen":"Phase converted into an outcome";
  }
  sl.oninput=()=>{if(sweep){cancelAnimationFrame(sweep);sweep=null;document.getElementById("mzsweep").classList.remove("on");}upd();};
  document.getElementById("mzsweep").onclick=function(){
    const btn=this;
    if(sweep){cancelAnimationFrame(sweep);sweep=null;btn.classList.remove("on");return;}
    btn.classList.add("on");
    (function step(){
      sl.value=(+sl.value+2)%721;upd();sweep=requestAnimationFrame(step);
    })();
  };
  redraws.push(upd);
  upd();
})();

/* ================================================================
   BENCH 05 - reversible logic
   ================================================================ */
(function(){
  let mode="TOFFOLI", bits=[1,1,0];
  const sel=document.getElementById("revsel");
  [["CNOT",2],["TOFFOLI",3]].forEach(function(m){
    const b=document.createElement("button");b.className="btn gate"+(m[0]===mode?" on":"");b.textContent=m[0];
    b.onclick=()=>{mode=m[0];[].forEach.call(sel.children,c=>c.classList.remove("on"));b.classList.add("on");render();};
    sel.appendChild(b);
  });
  const bitrow=document.getElementById("revbits");
  function out(v){
    if(mode==="CNOT")return [v[0],v[0]^v[1]];
    return [v[0],v[1],v[2]^(v[0]&v[1])];
  }
  function render(){
    const n=mode==="CNOT"?2:3;
    bitrow.innerHTML="";
    for(let i=0;i<n;i++){
      const b=document.createElement("button");
      b.className="btn gate"+(bits[i]?" on":"");
      b.textContent=["a","b","c"][i]+" = "+bits[i];
      b.onclick=()=>{bits[i]^=1;render();};
      bitrow.appendChild(b);
    }
    const names=["a","b","c"].slice(0,n), onames=names.map(s=>s+"′");
    let html="<tr>"+names.map(s=>"<th>"+s+"</th>").join("")+onames.map(s=>"<th>"+s+"</th>").join("")+"</tr>";
    for(let i=0;i<(1<<n);i++){
      const v=[];for(let k=n-1;k>=0;k--)v.push((i>>k)&1);
      const o=out(v);
      const on=v.every((x,j)=>x===bits[j]);
      html+="<tr>"+v.map(x=>'<td'+(on?' class="hi"':'')+'>'+x+"</td>").join("")+
        o.map((x,j)=>'<td class="out'+(on?" hi":"")+'">'+x+"</td>").join("")+"</tr>";
    }
    document.getElementById("revtbl").innerHTML=html;
    const o=out(bits.slice(0,n));
    const v=document.getElementById("revverdict");
    if(mode==="CNOT"){
      v.innerHTML="<b>CNOT.</b> b′ = a XOR b, and a is untouched. Two in, two out, and applying it twice returns the input. The XOR is there, it just had to keep a copy of a.";
      document.getElementById("revnote").innerHTML='<span class="k">now:</span> a='+bits[0]+" b="+bits[1]+' <span class="k">→</span> a′='+o[0]+" b′="+o[1];
    }else{
      v.innerHTML="<b>Toffoli.</b> c′ = c XOR (a AND b). Set the third wire to 0 and it reads out <span class='inl'>a AND b</span> while a and b survive. NAND comes the same way with c = 1, and NAND is universal, so every classical circuit is reachable.";
      document.getElementById("revnote").innerHTML='<span class="k">now:</span> a='+bits[0]+" b="+bits[1]+" c="+bits[2]+
        ' <span class="k">→</span> c′='+o[2]+(bits[2]===0?' <span class="k">= a AND b</span>':' <span class="k">= NAND</span>');
    }
  }
  render();
})();

/* ================================================================
   BENCH 06 - two qubits
   ================================================================ */
(function(){
  const sA=Sphere(document.getElementById("e2A"),{small:true,scale:0.33});
  const sB=Sphere(document.getElementById("e2B"),{small:true,scale:0.33});
  const ac=document.getElementById("e2Amp"),ga=figureSetup(ac);
  let psi=[cx(1),cx(0),cx(0),cx(0)], ops=[];

  function apply1(M,q){
    const out=[cx(0),cx(0),cx(0),cx(0)];
    for(let i=0;i<4;i++){
      const bit=q===0?(i>>1)&1:i&1;
      for(let o=0;o<2;o++){
        const j=q===0?((o<<1)|(i&1)):((i&2)|o);
        out[j]=cadd(out[j],cmul(M[o][bit],psi[i]));
      }
    }
    psi=out;
  }
  function cnot(){const p=psi.slice();psi=[p[0],p[1],p[3],p[2]];}
  function reduced(q){
    const rho=[[cx(0),cx(0)],[cx(0),cx(0)]];
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      let s=cx(0);
      for(let k=0;k<2;k++){
        const a=q===0?(i<<1)|k:(k<<1)|i, b=q===0?(j<<1)|k:(k<<1)|j;
        s=cadd(s,cmul(psi[a],cconj(psi[b])));
      }
      rho[i][j]=s;
    }
    return [2*rho[0][1].re, -2*rho[0][1].im, (rho[0][0].re-rho[1][1].re)];
  }
  function amps(){
    const A=frame(ga,ac,{l:34,r:12,t:16,b:26});
    const zero=A.t+A.h/2, sc=A.h/2-6;
    line(ga,A.l,zero,A.r,zero,C("rule-strong"),1);
    [1,0.5,-0.5,-1].forEach(function(v){
      const y=zero-sc*v;dash(ga,[2,3]);line(ga,A.l,y,A.r,y,C("grid"),1);dash(ga);
      axisText(ga,v.toFixed(1),A.l-6,y,"right","middle",C("faint"),8.6);
    });
    const lbl=["|00⟩","|01⟩","|10⟩","|11⟩"], bw=A.w/4;
    for(let i=0;i<4;i++){
      const a=psi[i], m=Math.hypot(a.re,a.im), sgn=(a.re<-1e-9||(Math.abs(a.re)<1e-9&&a.im<0))?-1:1;
      const val=m*sgn, x=A.l+bw*i+bw*0.22, w=bw*0.56;
      const h=Math.abs(val)*sc;
      ga.fillStyle=val>=0?C("zero"):C("one");
      if(m>1e-9){rr(ga,x,val>=0?zero-h:zero,w,Math.max(h,1.5),3);ga.fill();}
      axisText(ga,lbl[i],x+w/2,A.b+11,"center","middle",m>1e-9?C("ink-2"):C("faint"),9.5);
      if(m>1e-9)axisText(ga,(val).toFixed(3),x+w/2,val>=0?zero-h-8:zero+h+8,"center","middle",C("muted"),8.8);
    }
    axisText(ga,"signed amplitude of each basis state",A.l,A.t-7,"left","middle",C("faint"),9);
  }
  function conc(){
    const t=cadd(cmul(psi[0],psi[3]),cscl(cmul(psi[1],psi[2]),-1));
    return 2*Math.hypot(t.re,t.im);
  }
  function circuit(){
    let h='<span class="ket">|00⟩</span><span class="wire"></span>';
    ops.forEach(o=>{h+='<span class="op">'+o+'</span><span class="wire"></span>';});
    h+='<span class="mtr">measure both</span>';
    document.getElementById("e2circ").innerHTML=h;
  }
  function paint(){
    const rA=reduced(0), rB=reduced(1);
    const lA=Math.hypot(rA[0],rA[1],rA[2]), lB=Math.hypot(rB[0],rB[1],rB[2]);
    sA.r=lA>1e-6?rA.map(v=>v/lA):[0,0,1];sA.len=lA;sA.draw();
    sB.r=lB>1e-6?rB.map(v=>v/lB):[0,0,1];sB.len=lB;sB.draw();
    amps();
    const c=conc();
    const v=document.getElementById("e2verdict");
    v.className="verdict "+(c>0.02?"bad":"good");
    v.innerHTML="<b>Arrow length on each sphere: "+lA.toFixed(3)+" and "+lB.toFixed(3)+".</b><br>"+
      (c>0.98?"Maximally entangled. Neither qubit has a direction of its own, yet the pair is in a perfectly definite state. Everything you know lives in the correlation."
       :c>0.02?"Partly entangled. Concurrence "+c.toFixed(3)+". The arrows have started to shrink."
       :"Separable. Each qubit has a full length arrow, so each has a state of its own and the pair carries no correlation.");
    circuit();
  }
  const pal=document.getElementById("e2pal");
  [["H on A",()=>apply1(GATES.H,0)],["H on B",()=>apply1(GATES.H,1)],
   ["X on A",()=>apply1(GATES.X,0)],["X on B",()=>apply1(GATES.X,1)],
   ["T on A",()=>apply1(GATES.T,0)],["CNOT A→B",()=>cnot()]].forEach(function(o){
    const b=document.createElement("button");b.className="btn gate";b.textContent=o[0];
    b.onclick=()=>{o[1]();ops.push(o[0]);paint();document.getElementById("e2tbl").innerHTML="";};
    pal.appendChild(b);
  });
  document.getElementById("e2reset").onclick=()=>{psi=[cx(1),cx(0),cx(0),cx(0)];ops=[];paint();document.getElementById("e2tbl").innerHTML="";};
  document.getElementById("e2shoot").onclick=()=>{
    const p=psi.map(cabs2), cum=[], lbl=["00","01","10","11"];
    let s=0;p.forEach(v=>{s+=v;cum.push(s);});
    const n=[0,0,0,0];
    for(let i=0;i<400;i++){const u=Math.random();for(let k=0;k<4;k++){if(u<=cum[k]){n[k]++;break;}}}
    let h="<tr><th>outcome</th><th>shots</th><th>expected</th></tr>";
    for(let k=0;k<4;k++)h+="<tr><td>|"+lbl[k]+"⟩</td><td class='out'>"+n[k]+"</td><td class='lo'>"+(p[k]*400).toFixed(0)+"</td></tr>";
    document.getElementById("e2tbl").innerHTML=h;
  };
  redraws.push(paint);
  /* open on the Bell state so the point is visible at rest */
  apply1(GATES.H,0);ops.push("H on A");cnot();ops.push("CNOT A→B");
  paint();
})();

/* ================================================================
   BENCH 07 - Grover
   ================================================================ */
(function(){
  const cv=document.getElementById("grCanvas"),g=figureSetup(cv);
  let marked=2, step=0;
  const lbl=["|00⟩","|01⟩","|10⟩","|11⟩"];
  const stepNames=["uniform superposition","oracle: flip the sign of the marked item",
                   "diffusion: reflect about the mean","measure"];
  const mr=document.getElementById("grmark");
  lbl.forEach(function(L,i){
    const b=document.createElement("button");b.className="btn gate"+(i===marked?" on":"");b.innerHTML=L;
    b.onclick=()=>{marked=i;step=0;[].forEach.call(mr.children,c=>c.classList.remove("on"));b.classList.add("on");draw();};
    mr.appendChild(b);
  });
  function amps(k){
    let a=[0.5,0.5,0.5,0.5];
    if(k>=1)a[marked]*=-1;
    if(k>=2){const m=(a[0]+a[1]+a[2]+a[3])/4;a=a.map(v=>2*m-v);}
    return a;
  }
  function draw(){
    const a=amps(step), A=frame(g,cv,{l:42,r:16,t:26,b:34});
    const zero=A.t+A.h*0.52, sc=A.h*0.45;
    [1,0.5,0,-0.5].forEach(function(v){
      const y=zero-sc*v;
      if(v!==0){dash(g,[2,3]);line(g,A.l,y,A.r,y,C("grid"),1);dash(g);}
      axisText(g,v.toFixed(1),A.l-7,y,"right","middle",C("faint"),9);
    });
    line(g,A.l,zero,A.r,zero,C("rule-strong"),1.2);
    if(step===1||step===2){
      const mm=amps(1).reduce((x,y)=>x+y,0)/4, y=zero-sc*mm;
      dash(g,[6,4]);line(g,A.l,y,A.r,y,C("phase"),1.6);dash(g);
      axisText(g,(step===1?"mean = ":"reflect about mean = ")+mm.toFixed(3),A.r-4,y-10,"right","middle",C("phase"),9.5);
    }
    const bw=A.w/4;
    for(let i=0;i<4;i++){
      const x=A.l+bw*i+bw*0.2, w=bw*0.6, h=Math.abs(a[i])*sc;
      const isM=(i===marked);
      g.fillStyle=a[i]>=0?(isM?C("one"):C("zero")):(isM?C("one"):C("zero"));
      g.globalAlpha=isM?1:0.72;
      if(Math.abs(a[i])>1e-9){rr(g,x,a[i]>=0?zero-h:zero,w,Math.max(h,2),3);g.fill();}
      g.globalAlpha=1;
      axisText(g,lbl[i],x+w/2,A.b+12,"center","middle",isM?C("one"):C("muted"),9.8);
      axisText(g,a[i].toFixed(3),x+w/2,a[i]>=0?zero-h-9:zero+h+9,"center","middle",C("ink-2"),9);
      if(step===3&&Math.abs(a[i])>1e-9)
        axisText(g,"P = "+(a[i]*a[i]*100).toFixed(0)+"%",x+w/2,A.t+8,"center","middle",isM?C("one"):C("faint"),9.5);
    }
    axisText(g,"Step "+(step+1)+" of 4 · "+stepNames[step],A.l,A.t-12,"left","middle",C("faint"),8.8);
    const v=document.getElementById("grverdict");
    const txt=[
      "<b>Start.</b> One H on each qubit. All four amplitudes equal 0.5, so every box is equally likely.",
      "<b>The oracle ran once.</b> It flipped the sign of the marked amplitude. Every probability is still 25 percent, so a measurement now would tell you nothing. The information is hidden in a sign.",
      "<b>Reflect about the mean.</b> The marked amplitude was far below the mean and is thrown far above it. The other three land exactly on zero. They did not fail, they cancelled.",
      "<b>Measure.</b> The marked item appears with probability 1. Classically four boxes need 2.25 openings on average. This took one."][step];
    v.className="verdict "+(step===3?"good":"");
    v.innerHTML=txt;
    document.getElementById("grread").innerHTML=
      '<span class="k">amplitudes:</span> ['+a.map(x=>x.toFixed(3)).join(", ")+"]<br>"+
      '<span class="k">probabilities:</span> ['+a.map(x=>(x*x).toFixed(3)).join(", ")+"]";
  }
  document.getElementById("grnext").onclick=()=>{step=(step+1)%4;draw();};
  document.getElementById("grprev").onclick=()=>{step=(step+3)%4;draw();};
  redraws.push(draw);draw();
})();

/* ================================================================
   BENCH 08 - Ramsey
   ================================================================ */
(function(){
  const sph=Sphere(document.getElementById("rmSphere"),{small:true,scale:0.34});
  const fr=document.getElementById("rmFringe"),gf=figureSetup(fr);
  const se=document.getElementById("rmSens"),gs=figureSetup(se);
  const B=document.getElementById("rmB"),TAU=document.getElementById("rmTau"),T2=document.getElementById("rmT2");
  let playing=null;
  const TMAX=400;
  const w=()=>(+B.value/100)*0.02;
  const p1=(t)=>0.5*(1-Math.exp(-t/(+T2.value))*Math.cos(w()*t));

  function circuit(){
    document.getElementById("rmcirc").innerHTML=
      '<span class="ket">|0⟩</span><span class="wire"></span><span class="op">H</span><span class="wire"></span>'+
      '<span class="op ph">free evolution τ &nbsp;·&nbsp; φ = γBτ</span><span class="wire"></span>'+
      '<span class="op">H</span><span class="wire"></span><span class="mtr">measure</span>';
  }
  function fringe(){
    const A=frame(gf,fr,{l:42,r:50,t:22,b:30});
    for(let k=0;k<=4;k++){
      const y=A.t+A.h*k/4;line(gf,A.l,y,A.r,y,C("grid"),1);
      axisText(gf,(100-25*k)+"%",A.l-6,y,"right","middle",C("faint"),9);
    }
    /* envelope */
    gf.strokeStyle=hex(C("phase"),0.75);gf.lineWidth=1.2;dash(gf,[5,4]);
    [1,-1].forEach(function(s){
      gf.beginPath();
      for(let i=0;i<=200;i++){const t=i/200*TMAX,y=A.b-A.h*(0.5+s*0.5*Math.exp(-t/(+T2.value)));
        const x=A.l+A.w*i/200;i?gf.lineTo(x,y):gf.moveTo(x,y);}
      gf.stroke();
    });
    dash(gf);
    gf.strokeStyle=C("one");gf.lineWidth=2;gf.beginPath();
    for(let i=0;i<=400;i++){const t=i/400*TMAX,x=A.l+A.w*i/400,y=A.b-A.h*p1(t);i?gf.lineTo(x,y):gf.moveTo(x,y);}
    gf.stroke();
    const t=+TAU.value, xm=A.l+A.w*t/TMAX, ym=A.b-A.h*p1(t);
    dash(gf,[3,3]);line(gf,xm,A.t,xm,A.b,C("rule-strong"),1);dash(gf);
    gf.fillStyle=C("bench");gf.beginPath();gf.arc(xm,ym,5.4,0,7);gf.fill();
    gf.fillStyle=C("one");gf.beginPath();gf.arc(xm,ym,3.6,0,7);gf.fill();
    line(gf,A.l,A.b,A.r,A.b,C("rule-strong"),1);
    for(let k=0;k<=4;k++)axisText(gf,(k*TMAX/4)+(k===4?" ns":""),A.l+A.w*k/4,A.b+13,"center","middle",C("faint"),9);
    axisText(gf,"P(1) after the second H",A.l,A.t-10,"left","middle",C("faint"),9);
    axisText(gf,"P(1)",A.r+6,ym,"left","middle",C("one"),9.5);
    axisText(gf,"contrast",A.r+6,A.b-A.h*(0.5+0.5*Math.exp(-TMAX/(+T2.value)))-2,"left","middle",C("phase"),9);
  }
  function sens(){
    const A=frame(gs,se,{l:42,r:50,t:20,b:30});
    const T=+T2.value;
    const f=t=>1/(Math.sqrt(Math.max(t,1e-6))*Math.exp(-t/T));
    const best=T/2, fb=f(best);
    let hi=0;for(let i=1;i<=200;i++){hi=Math.max(hi,Math.min(f(i/200*TMAX)/fb,4));}
    gs.strokeStyle=C("zero");gs.lineWidth=2;gs.beginPath();
    let started=false;
    for(let i=1;i<=300;i++){
      const t=i/300*TMAX, y=A.b-A.h*Math.min(f(t)/fb,4)/4.2, x=A.l+A.w*t/TMAX;
      if(!started){gs.moveTo(x,y);started=true;}else gs.lineTo(x,y);
    }
    gs.stroke();
    const xb=A.l+A.w*best/TMAX;
    dash(gs,[4,3]);line(gs,xb,A.t,xb,A.b,C("phase"),1.4);dash(gs);
    axisText(gs,"τ = T₂*/2",xb+5,A.t+8,"left","middle",C("phase"),9.5);
    const t=+TAU.value, xm=A.l+A.w*t/TMAX, ym=A.b-A.h*Math.min(f(t)/fb,4)/4.2;
    gs.fillStyle=C("bench");gs.beginPath();gs.arc(xm,ym,5.4,0,7);gs.fill();
    gs.fillStyle=C("zero");gs.beginPath();gs.arc(xm,ym,3.6,0,7);gs.fill();
    line(gs,A.l,A.b,A.r,A.b,C("rule-strong"),1);
    for(let k=0;k<=4;k++)axisText(gs,(k*TMAX/4)+(k===4?" ns":""),A.l+A.w*k/4,A.b+13,"center","middle",C("faint"),9);
    axisText(gs,"minimum detectable field, lower is better",A.l,A.t-9,"left","middle",C("faint"),9);
    axisText(gs,"best",A.l-6,A.b-A.h/4.2,"right","middle",C("faint"),9);
  }
  function paint(){
    const t=+TAU.value, T=+T2.value, phi=w()*t, c=Math.exp(-t/T);
    document.getElementById("rmBV").textContent=(+B.value/100).toFixed(2)+" a.u.";
    document.getElementById("rmTauV").textContent=t+" ns";
    document.getElementById("rmT2V").textContent=T+" ns";
    sph.r=[Math.cos(phi),Math.sin(phi),0];sph.len=c;sph.draw();
    fringe();sens();
    const v=document.getElementById("rmverdict");
    const best=T/2;
    v.className="verdict "+(Math.abs(t-best)<T*0.12?"good":"");
    v.innerHTML="<b>Accumulated phase "+(phi*180/Math.PI).toFixed(0)+"°. Fringe contrast "+(c*100).toFixed(1)+"%.</b><br>"+
      (c<0.1?"The arrow has almost collapsed to the center. The environment has scrambled the phase and the fringe is gone."
       :Math.abs(t-best)<T*0.12?"Close to the optimum at τ = T₂*/2 = "+best.toFixed(0)+" ns. This is the best trade between phase accumulated and coherence left."
       :t<best?"Shorter than optimal. The arrow is still long, but it has not accumulated much phase per unit of field."
       :"Longer than optimal. Plenty of phase, but the contrast has decayed faster than the signal grew.");
    const fs=x=>1/(Math.sqrt(Math.max(x,1e-6))*Math.exp(-x/T));
    const relSens=t>0?Math.min(1,fs(best)/fs(t)):0;
    document.getElementById("rmread").innerHTML=
      '<span class="k">P(1) =</span> <span class="o">'+p1(t).toFixed(4)+'</span><br>'+
      '<span class="k">optimal τ =</span> <span class="p">'+best.toFixed(0)+' ns</span><br>'+
      '<span class="k">sensitivity vs best =</span> '+(relSens*100).toFixed(1)+"%";
  }
  [B,TAU,T2].forEach(el=>el.oninput=()=>{if(playing){cancelAnimationFrame(playing);playing=null;document.getElementById("rmplay").classList.remove("on");}paint();});
  document.getElementById("rmplay").onclick=function(){
    const btn=this;
    if(playing){cancelAnimationFrame(playing);playing=null;btn.classList.remove("on");return;}
    btn.classList.add("on");TAU.value=0;
    (function step(){
      TAU.value=+TAU.value+2.5;
      if(+TAU.value>=TMAX){TAU.value=TMAX;paint();playing=null;btn.classList.remove("on");return;}
      paint();playing=requestAnimationFrame(step);
    })();
  };
  circuit();redraws.push(()=>{circuit();paint();});paint();
})();

/* ================================================================
   BENCH 09 - SQL vs Heisenberg
   ================================================================ */
(function(){
  const cv=document.getElementById("slCanvas"),g=figureSetup(cv);
  const sl=document.getElementById("slN"),nz=document.getElementById("slnoise");
  function draw(){
    const A=frame(g,cv,{l:52,r:94,t:24,b:36});
    const Nmax=10;
    const X=k=>A.l+A.w*k/Nmax;
    const Ymin=-10.5, Ymax=0.6;
    const Y=v=>A.b-A.h*(v-Ymin)/(Ymax-Ymin);
    for(let d=0;d>=-10;d-=2){
      const y=Y(d);line(g,A.l,y,A.r,y,C("grid"),1);
      axisText(g,d===0?"1":"2"+sup(d),A.l-8,y,"right","middle",C("faint"),9);
    }
    for(let k=0;k<=Nmax;k+=2){
      axisText(g,String(1<<k),X(k),A.b+14,"center","middle",C("faint"),9);
      dash(g,[2,4]);line(g,X(k),A.t,X(k),A.b,C("grid"),1);dash(g);
    }
    const noisy=nz.checked;
    function curve(f,col,w){
      g.strokeStyle=col;g.lineWidth=w||2.2;g.beginPath();
      for(let k=0;k<=Nmax;k+=0.05){
        const x=X(k),y=Y(f(k));
        (k===0)?g.moveTo(x,y):g.lineTo(x,y);
      }
      g.stroke();
    }
    /* log2 of phase uncertainty. independent: -k/2 ; GHZ: -k  */
    const fInd=k=>-k/2;
    /* with dephasing, a GHZ state must use tau/N, costing a factor sqrt(N): -k + k/2 = -k/2 for large k */
    const fGhz=k=>noisy?Math.max(-k, -k/2-0.5):-k;
    curve(fInd,C("zero"));
    curve(fGhz,C("phase"));
    const k=+sl.value;
    dash(g,[3,3]);line(g,X(k),A.t,X(k),A.b,C("rule-strong"),1);dash(g);
    [[fInd(k),C("zero"),"independent"],[fGhz(k),C("phase"),"GHZ"]].forEach(function(d){
      const y=Y(d[0]);
      g.fillStyle=C("bench");g.beginPath();g.arc(X(k),y,5.6,0,7);g.fill();
      g.fillStyle=d[1];g.beginPath();g.arc(X(k),y,3.8,0,7);g.fill();
      axisText(g,d[2],A.r+7,y,"left","middle",d[1],9.5);
    });
    axisText(g,"Phase uncertainty δφ, relative to one probe",A.l,A.t-11,"left","middle",C("faint"),8.8);
    axisText(g,"number of probes N →",A.r,A.b+30,"right","middle",C("faint"),9);
    line(g,A.l,A.b,A.r,A.b,C("rule-strong"),1);
    const N=1<<k;
    document.getElementById("slNV").textContent=N;
    document.getElementById("slread").innerHTML=
      '<span class="k">N =</span> '+N+'<br>'+
      '<span class="k">independent δφ =</span> <span class="z">'+Math.pow(2,fInd(k)).toExponential(2)+'</span><br>'+
      '<span class="k">GHZ δφ =</span> <span class="p">'+Math.pow(2,fGhz(k)).toExponential(2)+'</span><br>'+
      '<span class="k">advantage =</span> '+Math.pow(2,fInd(k)-fGhz(k)).toFixed(1)+"×"+
      (noisy?'<br><span class="k">(dephasing included)</span>':"");
  }
  function sup(d){const m={"-2":"⁻²","-4":"⁻⁴","-6":"⁻⁶","-8":"⁻⁸","-10":"⁻¹⁰"};return m[String(d)]||"";}
  sl.oninput=draw;nz.onchange=draw;
  redraws.push(draw);draw();
})();

/* ================================================================
   hero sphere
   ================================================================ */
(function(){
  const sph=Sphere(document.getElementById("heroSphere"),{showPhase:true,scale:0.33});
  let t=0.6, spin=true;
  document.getElementById("heroSphere").addEventListener("pointerdown",()=>{spin=false;});
  if(REDUCED){sph.r=[Math.sin(1.05)*Math.cos(0.7),Math.sin(1.05)*Math.sin(0.7),Math.cos(1.05)];sph.draw();return;}
  (function loop(){
    if(spin){sph.az=-0.72+Math.sin(t*0.12)*0.5;}
    t+=0.016;
    const th=Math.PI*0.33+0.16*Math.sin(t*0.42);
    sph.r=[Math.sin(th)*Math.cos(t*0.62),Math.sin(th)*Math.sin(t*0.62),Math.cos(th)];
    sph.draw();
    requestAnimationFrame(loop);
  })();
})();

/* ================================================================
   table of contents + scroll spy
   ================================================================ */
(function(){
  const toc=document.getElementById("toc");
  const secs=[].slice.call(document.querySelectorAll("section[data-title]"));
  secs.forEach(function(s){
    const a=document.createElement("a");a.href="#"+s.id;a.textContent=s.dataset.title;a.dataset.for=s.id;
    toc.appendChild(a);
  });
  const links={};[].forEach.call(toc.children,a=>links[a.dataset.for]=a);
  if("IntersectionObserver" in window){
    const io=new IntersectionObserver(function(ents){
      ents.forEach(function(e){
        if(e.isIntersecting){
          Object.keys(links).forEach(k=>links[k].classList.remove("on"));
          links[e.target.id].classList.add("on");
        }
      });
    },{rootMargin:"-45% 0px -50% 0px"});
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
  {id:"q1",sec:"13.1",type:"num",unit:"bits erased",
   q:"An <span class='inl'>OR</span> gate with uniform random inputs. How many bits of information does it erase?",
   ok:v=>v>=1.15&&v<=1.22,
   hint:v=>Math.abs(v-1)<0.02?"That is the XOR figure. OR has an unbalanced output, since three of four inputs give 1."
          :Math.abs(v-2)<0.02?"Two bits go in, but the output still carries some information. Subtract H(output) from 2."
          :Math.abs(v-0.81)<0.03?"0.811 is the entropy of the output. The question asks for what was lost: H(in) minus H(out)."
          :"H(in) = 2 bits. The output is 1 three times out of four, so its entropy is −¾ log₂(¾) − ¼ log₂(¼). Erased = 2 minus that.",
   sol:"The output is 1 for three of the four inputs. The information it still carries is its entropy, −¾ log₂(¾) − ¼ log₂(¼) = 0.811 bits, so the gate erases 2 − 0.811 = <b>1.189 bits</b>. Exactly the same as AND, by symmetry of 0 and 1. XOR erases only 1 bit since its output is balanced."},
  {id:"q2",sec:"13.2",type:"mc",
   q:"A qubit sits at θ = 60° and φ = 90° on the Bloch sphere. What is P(1)?",
   opts:[
     ["0.50, since φ = 90° puts it on the equator","φ is longitude and never touches the probabilities. Latitude alone sets them, and θ = 60° is well above the equator."],
     ["0.25",null],
     ["0.75","That is P(0) = cos²(30°). The question asks for P(1)."],
     ["sin²(60°) = 0.75","Watch the half angle. The probability uses θ/2, so sin²(30°), not sin²(60°)."]],
   ans:1,
   sol:"P(1) = sin<sup>2</sup>(θ/2) = sin<sup>2</sup>(30°) = <b>0.25</b>. The phase φ changes the polarization ellipse and the direction of the Bloch vector, but not the probabilities of 0 and 1."},
  {id:"q3",sec:"13.3",type:"mc",
   q:"Which gate leaves P(0) and P(1) unchanged for <em>every</em> input state?",
   opts:[
     ["X","X is a half turn about the x axis. It swaps the poles, so it swaps P(0) and P(1) for most states."],
     ["H","H carries the pole to the equator, so P(1) goes from 0 to 0.5 on |0⟩ alone."],
     ["R<sub>z</sub>(γ), for any angle γ",null],
     ["R<sub>y</sub>(90°)","A quarter turn about y moves latitude, and latitude is what sets the probabilities."]],
   ans:2,
   sol:"<b>R<sub>z</sub>(γ)</b>. Any rotation about the vertical axis preserves latitude, so every measurement probability in the 0/1 basis stays fixed. Z, S, and T are all special cases. The rotation is invisible to a measurement and fully visible after a Hadamard, which is the whole of section 13.4."},
  {id:"q4",sec:"13.4",type:"num",unit:"degrees",
   q:"In the circuit H · R<sub>z</sub>(φ) · H, which arm phase φ makes P(1) = 25%?",
   ok:v=>Math.abs(v-60)<=2||Math.abs(v-300)<=2,
   hint:v=>Math.abs(v-30)<=2?"30° is φ/2. The formula has a half angle in it, so double it."
          :Math.abs(v-120)<=2?"120° gives sin²(60°) = 0.75, which is P(1) = 75%."
          :Math.abs(v-90)<=2?"90° is the 50/50 point, the steepest part of the fringe."
          :"P(1) = sin²(φ/2). Set it equal to 0.25 and solve for φ.",
   sol:"P(1) = sin<sup>2</sup>(φ/2) = 0.25 gives φ/2 = 30°, so <b>φ = 60°</b> (or 300°, the same fringe on the way back down). You can check it on the bench above. Drag the phase slider to 60° and read port 1."},
  {id:"q5",sec:"13.5",type:"mc",
   q:"A Toffoli gate with the third wire set to c = 1. What function appears on that wire afterwards?",
   opts:[
     ["a AND b","That is what you get with c = 0. With c = 1 the AND is flipped."],
     ["a NAND b",null],
     ["a OR b","Toffoli never computes OR directly. Its third wire is c XOR (a AND b)."],
     ["a XOR b","XOR is what CNOT gives you, on the second wire. Toffoli has two controls."]],
   ans:1,
   sol:"The third wire becomes c ⊕ (a AND b). With c = 1 that is NOT(a AND b), which is <b>a NAND b</b>. NAND is universal for classical logic, so one reversible three-wire gate is enough to build any classical circuit on a quantum computer."},
  {id:"q6",sec:"13.6",type:"num",unit:"|r| for qubit A",
   q:"Two qubits are in the state (|00⟩ + |01⟩)/√2. How long is qubit A's Bloch vector?",
   ok:v=>Math.abs(v-1)<0.02,
   hint:v=>Math.abs(v)<0.02?"It looks like a Bell state, but check which bit differs between the two terms. Can the state be factored?"
          :Math.abs(v-0.707)<0.03?"0.707 is the amplitude of each term, not a Bloch vector length. Try writing the state as (a state of A) times (a state of B)."
          :"Try to factor the state into a part for A and a part for B. If it factors, each arrow has full length.",
   sol:"(|00⟩ + |01⟩)/√2 is |0⟩ for A times (|0⟩ + |1⟩)/√2 for B. It factors into a state of each qubit, so it is not entangled. Qubit A is simply |0⟩ with <b>|r| = 1</b>, and qubit B is |+⟩ with |r| = 1. Only when the two terms differ in <em>both</em> bits, as in (|00⟩ + |11⟩)/√2, do the arrows shrink."},
  {id:"q7",sec:"13.7",type:"num",unit:"iterations",
   q:"Grover's search on N = 64 items with one marked. How many iterations should you run before measuring?",
   ok:v=>v===6,
   hint:v=>v===32?"32 is the classical average, N/2. Grover needs about the square root of that."
          :v===8?"8 is √64. Multiply by π/4 and round down."
          :v===7||v===5?"Close. The optimum is ⌊(π/4)√N⌋ = ⌊6.28⌋."
          :"The optimal count is ⌊(π/4)√N⌋.",
   sol:"⌊(π/4)√64⌋ = ⌊6.28⌋ = <b>6 iterations</b>, giving P(success) = 0.9966. Running 7 or more overshoots, since each iteration is a rotation by a fixed angle and the state keeps turning past the marked item."},
  {id:"q8",sec:"13.8",type:"num",unit:"ns",
   q:"A spin qubit has T₂* = 300 ns. What interrogation time τ gives the best field sensitivity?",
   ok:v=>v>=140&&v<=160,
   hint:v=>Math.abs(v-300)<=10?"Waiting the full T₂* leaves only e<sup>−1</sup> = 37% of the contrast. The optimum is earlier."
          :v>300?"Longer than T₂* the fringe has almost vanished. More phase is useless without contrast."
          :"Minimum detectable field ∝ 1/(√τ · e^(−τ/T₂*)). Differentiate, or read the minimum off the bench.",
   sol:"The sensitivity figure of merit is √τ · e<sup>−τ/T₂*</sup>, and its maximum sits at τ = T₂*/2, so <b>150 ns</b>. The same optimum holds for a Gaussian decay. Doubling T₂* moves the optimum to 300 ns and buys a factor of √2 in sensitivity."},
  {id:"q9",sec:"13.9",type:"mc",
   q:"You have 100 independent probe qubits instead of one. Roughly how much finer is your phase resolution?",
   opts:[
     ["100 times","That is the Heisenberg limit, 1/N, and it needs the 100 qubits entangled into a GHZ state. Independent probes only average."],
     ["10 times",null],
     ["2 times","Averaging 100 samples does better than that. The uncertainty falls as 1/√N."],
     ["No better. Each measurement is still one coin flip","Each one is a coin flip, but a hundred coin flips estimate the bias far better than one. That is shot noise averaging."]],
   ans:1,
   sol:"Independent probes reach the standard quantum limit, δφ ∝ 1/√N, so 100 probes give <b>10 times</b> the resolution. Entangling them into a GHZ state would give 100 times in the absence of noise, but GHZ dephasing is N times faster and eats most of that advantage in practice."}
],"bqp-quiz-v1");

})();