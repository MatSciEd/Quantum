/* Size and text of the live figures, the same on every page.
   figureSetup(canvas) prepares a canvas and returns its drawing context. A wide figure is drawn as wide
   as its panel allows, so on a phone it is laid out anew with labels of full size, and again when the
   phone is turned. A figure reads its size from canvas._w and canvas._h each time it draws. A drawing
   with parts at fixed places has two layouts. Its canvas carries data-tall, the height of the narrow one,
   and canvas._narrow tells the drawing which one to use. The wide one shrinks to 85 percent of its size
   before the narrow one takes over, and the narrow one needs 286 pixels, the room on a phone 360 pixels
   wide. Small square figures, such as the sphere, only scale.
   labelFont(g, size, weight) sets the label font. Any label drawn with fillText then follows the
   rules of the printed text: variables in the italic of the equations, a real minus sign in front of
   negative numbers, a thin halo where a label crosses a line, and no label running past its canvas. The capital letters that are variables differ
   from chapter to chapter, so build.py passes them in data-symbols (see CAPS in build/mathit.py). */
(function(){
  "use strict";
  const caps=(document.currentScript&&document.currentScript.dataset.symbols)||"";
  const FAMILY="Archivo, 'Helvetica Neue', Arial, sans-serif",MATH="'STIX Two Text', Georgia, serif";
  window.labelFont=function(g,size,weight){g.font=(weight||400)+" "+(size*1.3).toFixed(2)+"px "+FAMILY;};

  const B="A-Za-z\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u0126\u0128-\u017e";  /* letters, without h-bar */
  const LETTER=new RegExp("["+B+"'\u2019]");                         /* a letter or an apostrophe next door means a word */
  const VAR=new RegExp("hf|[\u03b1-\u03bf\u03c1-\u03c9\u03d5\u0127]|[abdhkLnNpPrtxyz"+caps+"]","g");
  /* a label as a list of [text, italic, raised], with e^(−κx) and T_φ set as a power and a subscript */
  function runs(t){
    const k=t.indexOf("^(");
    if(k>=0){
      let d=0,j=k+1;for(;j<t.length;j++){if(t[j]==="(")d++;else if(t[j]===")"&&--d===0)break;}
      return runs(t.slice(0,k)).concat(runs(t.slice(k+2,j)).map(r=>[r[0],r[1],1]),runs(t.slice(j+1)));
    }
    const u=/([A-Z\u03c4])_([a-z\u03c6]{1,2})(?![A-Za-z])/.exec(t);
    if(u)return runs(t.slice(0,u.index+1)).concat([[u[2],false,-1]],runs(t.slice(u.index+u[0].length)));
    const out=[];let i=0,m;VAR.lastIndex=0;
    while((m=VAR.exec(t))){
      if(/[a-z]/i.test(m[0])&&(LETTER.test(t.charAt(m.index-1))||LETTER.test(t.charAt(m.index+m[0].length))))continue;
      if(m[0]==="a"&&/^ [a-z]/.test(t.slice(m.index+1)))continue;        /* the article */
      if(m[0]==="k"&&/\d/.test(t.charAt(m.index-1)))continue;            /* 16k is a number */
      if(/[LNP]/.test(m[0])&&caps.indexOf(m[0])<0)continue;
      if(m.index>i)out.push([t.slice(i,m.index),false]);
      out.push([m[0],true]);i=m.index+m[0].length;
    }
    if(i<t.length)out.push([t.slice(i),false]);
    return out;
  }
  /* the halo has the color of the panel. A label in that same color, such as white on a dark disc, gets none */
  let at=0,col="#ffffff";
  function paper(){
    const n=Date.now();
    if(n-at>400){at=n;col=getComputedStyle(document.documentElement).getPropertyValue("--bench").trim()||"#ffffff";}
    return col;
  }
  function lum(c){
    const h=c[0]==="#",m=h?/^#(..)(..)(..)/.exec(c):/rgba?\((\d+), ?(\d+), ?(\d+)/.exec(c);
    if(!m)return 128;
    const v=m.slice(1).map(x=>h?parseInt(x,16):+x);return .3*v[0]+.59*v[1]+.11*v[2];
  }
  const P=CanvasRenderingContext2D.prototype,draw=P.fillText;
  P.fillText=function(t,x,y,w){
    t=String(t).replace(/(^|[\s(=·])-(?=\d)/g,"$1\u2212");
    const font=this.font,R=runs(t),align=this.textAlign,px=parseFloat((/([\d.]+)px/.exec(font)||[0,12])[1]);
    const face=r=>{const s=((r[2]?px*.74:px)*(r[1]?1.1:1)).toFixed(2)+"px";
      return r[1]?"italic "+(parseInt(font,10)>450?600:400)+" "+s+" "+MATH:font.replace(/[\d.]+px/,s);};
    let tw=0;
    R.forEach(r=>{this.font=face(r);r.w=this.measureText(r[0]).width;tw+=r.w;});
    this.font=font;
    let l=align==="center"?x-tw/2:(align==="right"||align==="end")?x-tw:x;
    const m=this.getTransform();
    if(m.a>0&&m.b===0&&m.c===0){
      const lo=(2-m.e)/m.a,hi=(this.canvas.width-2-m.e)/m.a;
      if(l+tw>hi)l-=Math.min(l+tw-hi,Math.max(0,l-lo));else if(l<lo)l=lo;
    }
    this.textAlign="left";
    const l0=l,put=f=>{l=l0;R.forEach(r=>{this.font=face(r);f.call(this,r[0],l,y-(r[2]===1?px*.36:r[2]===-1?-px*.2:0));l+=r.w;});};
    if(typeof this.fillStyle==="string"&&Math.abs(lum(this.fillStyle)-lum(paper()))>70){
      const s=this.strokeStyle,lw=this.lineWidth,lj=this.lineJoin,al=this.globalAlpha,d=this.getLineDash();
      this.strokeStyle=paper();this.lineWidth=3.2;this.lineJoin="round";this.globalAlpha=al*.85;this.setLineDash([]);
      put(this.strokeText);
      this.strokeStyle=s;this.lineWidth=lw;this.lineJoin=lj;this.globalAlpha=al;this.setLineDash(d);
    }
    put(draw);
    this.font=font;this.textAlign=align;
  };

  /* the width inside the panel that holds a figure */
  const all=[];
  function room(cv){
    const box=cv.closest(".bbody,.herofig,.pzfig")||cv.parentElement,s=getComputedStyle(box);
    return Math.floor(box.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight));
  }
  function size(cv){
    const r=room(cv),want=r>0?Math.min(cv._w0,Math.max(240,r)):cv._w0;
    cv.style.width=want+"px";
    /* a column beside the figure can leave less than the whole panel */
    const got=Math.round(cv.getBoundingClientRect().width),fit=got>0?Math.min(want,Math.max(240,got)):want,
      tall=+cv.dataset.tall||0,
      narrow=tall>0&&fit<cv._w0*.85,w=narrow?Math.max(fit,286):cv._fluid&&!tall?fit:cv._w0;
    if(w===cv._w)return false;
    const dpr=Math.min(window.devicePixelRatio||1,2),h=narrow?tall:cv._h0;
    cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
    cv.getContext("2d").setTransform(dpr,0,0,dpr,0,0);
    cv._w=w;cv._h=h;cv._narrow=narrow;return true;
  }
  window.figureSetup=function(cv){
    cv._w0=cv.width;cv._h0=cv.height;cv._fluid=cv.width>345;
    all.push(cv);size(cv);
    return cv.getContext("2d");
  };
  /* every figure redraws when data-theme is set */
  function redraw(){
    const r=document.documentElement,t=r.getAttribute("data-theme");
    r.setAttribute("data-theme",t||"");if(!t)r.removeAttribute("data-theme");
  }
  let wait=0;
  window.addEventListener("resize",function(){
    clearTimeout(wait);wait=setTimeout(function(){if(all.map(size).some(Boolean))redraw();},120);
  });

  /* draw once more when the web fonts have arrived. Greek letters come in a file of their own, so the text asks for it */
  if(document.fonts&&document.fonts.load){
    Promise.all(["400 12px Archivo","600 12px Archivo","italic 400 12px 'STIX Two Text'","italic 600 12px 'STIX Two Text'"].map(f=>document.fonts.load(f,"a\u03b8\u03c6"))).then(function(){all.forEach(size);redraw();}).catch(function(){});
  }
})();
