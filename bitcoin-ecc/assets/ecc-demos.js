(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const svgNS = 'http://www.w3.org/2000/svg';
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 520px)');
  const clipName = svg => svg.id + '-bounds';
  const number = value => Number(value.toFixed(2));
  function svgNode(name, attrs, parent, label) {
    const node = document.createElementNS(svgNS, name);
    for (const [key,value] of Object.entries(attrs || {})) node.setAttribute(key,value);
    if (label !== undefined) node.textContent = label;
    if (parent) parent.appendChild(node);
    return node;
  }
  const realView = {xmin:-2.8,xmax:4.35,ymin:-9,ymax:9,xticks:[-2,-1,0,1,2,3,4],yticks:[-8,-4,0,4,8]};
  const modView = {xmin:-3,xmax:99,ymin:-3,ymax:99,xticks:[0,24,48,72,96],yticks:[0,24,48,72,96]};
  function frame(view) {
    const width = narrow.matches ? 400 : 600, height = narrow.matches ? 264 : 300;
    const left = 35, right = width-18, top = 17, bottom = height-30;
    const x = n => left + (n-view.xmin)*(right-left)/(view.xmax-view.xmin);
    const y = n => bottom - (n-view.ymin)*(bottom-top)/(view.ymax-view.ymin);
    return {width,height,left,right,top,bottom,x,y};
  }
  function drawGrid(svg,view) {
    const f = frame(view);
    svg.setAttribute('viewBox', '0 0 '+f.width+' '+f.height);
    const group = svgNode('g',{},svg);
    for (const value of view.xticks) {
      const at = f.x(value);
      svgNode('line',{x1:at,y1:f.top,x2:at,y2:f.bottom,class:'ecc-grid'},group);
      svgNode('text',{x:at,y:f.bottom+17,'text-anchor':'middle',class:'ecc-coordinate'},group,value);
    }
    for (const value of view.yticks) {
      const at = f.y(value);
      svgNode('line',{x1:f.left,y1:at,x2:f.right,y2:at,class:'ecc-grid'},group);
      svgNode('text',{x:f.left-8,y:at+4,'text-anchor':'end',class:'ecc-coordinate'},group,value);
    }
    const axisY = f.y(0), axisX = f.x(0);
    svgNode('line',{x1:f.left,y1:axisY,x2:f.right,y2:axisY,class:'ecc-axis'},group);
    svgNode('line',{x1:axisX,y1:f.top,x2:axisX,y2:f.bottom,class:'ecc-axis'},group);
    svgNode('text',{x:f.right+6,y:axisY-4,class:'ecc-coordinate'},group,'x');
    svgNode('text',{x:axisX+6,y:f.top-3,class:'ecc-coordinate'},group,'y');
    return group;
  }
  function makeClip(svg,f) {
    const defs = svgNode('defs',{},svg);
    const clip = svgNode('clipPath',{id:clipName(svg)},defs);
    svgNode('rect',{x:f.left,y:f.top,width:f.right-f.left,height:f.bottom-f.top},clip);
  }
  function drawRealCurve(svg,f) {
    const path = [];
    const tip = -Math.cbrt(7);
    for (let i=-160;i<=160;i++) {
      const x = tip + (realView.xmax-tip)*(i/160)**2;
      const y = Math.sign(i)*Math.sqrt(Math.max(0,x**3+7));
      path.push((i===-160?'M':'L')+f.x(x).toFixed(2)+' '+f.y(y).toFixed(2));
    }
    return svgNode('path',{d:path.join(' '),class:'ecc-function','clip-path':'url(#'+clipName(svg)+')'},svg);
  }
  function marker(parent,f,point,label,fill,dx=10,dy=-10) {
    const group=svgNode('g',{},parent);
    svgNode('circle',{cx:f.x(point.x),cy:f.y(point.y),r:6,class:'ecc-focus',style:'fill:'+fill},group);
    svgNode('text',{x:f.x(point.x)+dx,y:f.y(point.y)+dy,'text-anchor':dx<0?'end':'start',class:'ecc-mark-text'},group,label);
    return group;
  }
  function animateStroke(path,duration=480) {
    if (motionPreference.matches || !path.animate) return;
    const length = path.getTotalLength();
    path.animate([{strokeDasharray:length,strokeDashoffset:length},{strokeDasharray:length,strokeDashoffset:0}],{duration,easing:'ease-out'});
  }
  // The curve over F97 has 78 affine points and the point at infinity.
  const p = 97, G = {x:1,y:28}, affine = [];
  const mod = v => ((v%p)+p)%p;
  for (let x=0;x<p;x++) {
    for (let y=0;y<p;y++) if (mod(y*y-x*x*x-7)===0) affine.push({x,y});
  }
  function inverse(v) {
    let a = mod(v), b = p, u = 1, w = 0;
    while (b) {
      const q = Math.floor(a/b);
      [a,b] = [b,a-q*b];
      [u,w] = [w,u-q*w];
    }
    if (a!==1) throw new Error('Undefined modular inverse');
    return mod(u);
  }
  function plus(a,b) {
    if (!a) return b;
    if (!b) return a;
    if (a.x===b.x && mod(a.y+b.y)===0) return null;
    const slope = a.x===b.x ? mod(3*a.x*a.x*inverse(2*a.y)) : mod((b.y-a.y)*inverse(b.x-a.x));
    const x = mod(slope*slope-a.x-b.x);
    return {x,y:mod(slope*(a.x-x)-a.y)};
  }
  function drawField(svg,f) {
    const group=svgNode('g',{},svg);
    affine.forEach(a=>svgNode('circle',{cx:f.x(a.x),cy:f.y(a.y),r:2.6,class:'ecc-field'},group));
    return group;
  }
  if (byId('ecc-curve-plot')) {
  // Curve explorer. Each modular dot starts on one of the real branches.
  const curveSvg=byId('ecc-curve-plot');
  let fieldMode=false, curveGrid, realPath, dots=[], realHomes=[], probeGroup;
  let probe={x:0,y:Math.sqrt(7)};
  function placeProbe(point) {
    probe=point;
    probeGroup?.remove();
    const f=frame(fieldMode?modView:realView);
    probeGroup=marker(curveSvg,f,probe,'P','var(--accent)',f.x(probe.x)>f.right-30?-10:10,f.y(probe.y)<f.top+19?19:-10);
    byId('ecc-coord').textContent='P = ('+number(probe.x)+', '+number(probe.y)+')';
  }
  function updateCurve(resetProbe) {
    curveGrid?.remove();
    curveGrid=drawGrid(curveSvg,fieldMode?modView:realView);
    curveSvg.insertBefore(curveGrid,realPath);
    realPath.style.opacity=fieldMode?0:1;
    const f=frame(fieldMode?modView:realView);
    dots.forEach((dot,i)=>{
      const pt=fieldMode?affine[i]:realHomes[i];
      dot.setAttribute('cx',f.x(pt.x)); dot.setAttribute('cy',f.y(pt.y));
      dot.style.opacity=fieldMode?0.94:0;
    });
    byId('ecc-real').setAttribute('aria-pressed',!fieldMode);
    byId('ecc-mod').setAttribute('aria-pressed',fieldMode);
    byId('ecc-field-label').textContent=fieldMode?'แตะจุดเพื่อดูพิกัด · มี 78 จุดบนตาราง':'แตะกราฟเพื่อดูพิกัดบนเส้น';
    placeProbe(resetProbe?(fieldMode?G:{x:0,y:Math.sqrt(7)}):probe);
  }
  function setupCurve() {
    curveSvg.replaceChildren(); curveSvg.dataset.ready='false';
    const f=frame(realView); makeClip(curveSvg,f);
    realPath=drawRealCurve(curveSvg,f); realPath.classList.add('ecc-line-morph');
    dots=[]; realHomes=[];
    const group=svgNode('g',{'clip-path':'url(#'+clipName(curveSvg)+')'},curveSvg);
    affine.forEach(pt=>{
      const x=-Math.cbrt(7)+(realView.xmax+Math.cbrt(7))*pt.x/96;
      realHomes.push({x,y:(pt.y>48?1:-1)*Math.sqrt(Math.max(0,x**3+7))});
      dots.push(svgNode('circle',{r:3.2,class:'ecc-morph',fill:'var(--lab-hot)'},group));
    });
    updateCurve(false);
    requestAnimationFrame(()=>{curveSvg.dataset.ready='true';});
  }
  function switchCurve(value) {
    if(fieldMode===value) return;
    fieldMode=value; updateCurve(true);
  }
  byId('ecc-real').addEventListener('click',()=>switchCurve(false));
  byId('ecc-mod').addEventListener('click',()=>switchCurve(true));
  function pointAtX(x,upper) {
    const value=Math.max(-Math.cbrt(7), Math.min(Math.cbrt(realView.ymax**2-7),x));
    return {x:value,y:(upper?1:-1)*Math.sqrt(Math.max(0,value**3+7))};
  }
  function chartPointer(event) {
    const ctm=curveSvg.getScreenCTM();
    if(!ctm) return;
    const at=new DOMPoint(event.clientX,event.clientY).matrixTransform(ctm.inverse());
    const view=fieldMode?modView:realView, f=frame(view);
    if(fieldMode) {
      let closest=affine[0], distance=Infinity;
      for(const pt of affine) {
        const d=(f.x(pt.x)-at.x)**2+(f.y(pt.y)-at.y)**2;
        if(d<distance) { distance=d; closest=pt; }
      }
      placeProbe(closest);
    } else {
      const x=view.xmin+(at.x-f.left)*(view.xmax-view.xmin)/(f.right-f.left);
      placeProbe(pointAtX(x,at.y<=f.y(0)));
    }
  }
  curveSvg.addEventListener('pointerdown',chartPointer);
  curveSvg.addEventListener('keydown',event=>{
    if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const dir=(event.key==='ArrowRight'||event.key==='ArrowUp')?1:-1;
    if(fieldMode) {
      const i=affine.findIndex(pt=>pt.x===probe.x&&pt.y===probe.y);
      placeProbe(affine[(i+dir+affine.length)%affine.length]);
    } else {
      const vertical=event.key==='ArrowUp'||event.key==='ArrowDown';
      placeProbe(pointAtX(probe.x+(vertical?0:dir*.16),vertical?dir===1:probe.y>=0));
    }
  });
  setupCurve();
  narrow.addEventListener('change',()=>setupCurve());
  }
  if (byId('ecc-add-plot')) {
  // Real-plane group law, with the third intersection called R before reflection.
  const addSvg=byId('ecc-add-plot');
  const P={x:-1,y:Math.sqrt(6)}, Q={x:2,y:-Math.sqrt(15)};
  let stage=0,doubling=false;
  const captions=[
    ['เลือกจุด P และ Q บนเส้นโค้ง','ลากเส้นตรงผ่าน P และ Q','เส้นตัดโค้งอีกครั้งที่จุด R','สะท้อน R ข้ามแกน x ได้จุด P + Q'],
    ['เลือกจุด P ซ้ำสองครั้ง','ลากเส้นสัมผัสที่ P','เส้นสัมผัสตัดโค้งอีกครั้งที่ R','สะท้อน R ข้ามแกน x ได้จุด 2P']
  ];
  function drawAddition(animate=false) {
    addSvg.replaceChildren();
    const f=frame(realView); makeClip(addSvg,f); drawGrid(addSvg,realView); drawRealCurve(addSvg,f);
    const slope=doubling?3*P.x**2/(2*P.y):(Q.y-P.y)/(Q.x-P.x);
    const intercept=P.y-slope*P.x;
    const rx=slope*slope-P.x-(doubling?P.x:Q.x);
    const R={x:rx,y:slope*rx+intercept};
    if(stage>=1) {
      const xa=realView.xmin, xb=realView.xmax;
      const d='M'+f.x(xa)+' '+f.y(slope*xa+intercept)+' L'+f.x(xb)+' '+f.y(slope*xb+intercept);
      const line=svgNode('path',{d,fill:'none',stroke:'var(--ink)','stroke-width':1.8,'clip-path':'url(#'+clipName(addSvg)+')'},addSvg);
      if(animate&&stage===1) animateStroke(line);
    }
    marker(addSvg,f,P,'P','var(--ink)',-10,-8);
    if(!doubling) marker(addSvg,f,Q,'Q','var(--ink)',-10,20);
    if(stage>=2) marker(addSvg,f,R,'R','var(--lab-hot)',12,R.y<0?5:-10);
    if(stage>=3) {
      const sum={x:rx,y:-R.y};
      const line=svgNode('path',{d:'M'+f.x(rx)+' '+f.y(R.y)+' V'+f.y(sum.y),class:'ecc-path'},addSvg);
      const result=marker(addSvg,f,sum,doubling?'2P':'P + Q','var(--accent)',-10,sum.y<0?20:-9);
      if(animate&&!motionPreference.matches&&result.animate) {
        animateStroke(line);
        result.animate([{transform:'translateY('+(f.y(R.y)-f.y(sum.y))+'px)',opacity:.3},{transform:'translateY(0)',opacity:1}],{duration:570,easing:'ease-out'});
      }
    }
    const caption=captions[Number(doubling)][stage];
    byId('ecc-step-number').textContent='STEP '+(stage+1)+' / 4';
    byId('ecc-step-caption').textContent=caption;
    byId('ecc-next').disabled=stage===3;
    byId('ecc-add-mode').setAttribute('aria-pressed',!doubling);
    byId('ecc-double-mode').setAttribute('aria-pressed',doubling);
    addSvg.setAttribute('aria-label',caption);
  }
  byId('ecc-add-mode').addEventListener('click',()=>{doubling=false;stage=0;drawAddition();});
  byId('ecc-double-mode').addEventListener('click',()=>{doubling=true;stage=0;drawAddition();});
  byId('ecc-next').addEventListener('click',()=>{stage=Math.min(3,stage+1);drawAddition(true);});
  byId('ecc-reset').addEventListener('click',()=>{stage=0;drawAddition();});

  drawAddition();
  narrow.addEventListener('change',()=>drawAddition());
  }
  if (byId('ecc-mult-plot')) {
  // A null point denotes the group identity O. It has no position on the affine chart.
  const multSvg=byId('ecc-mult-plot'), range=byId('ecc-secret');
  const multiples=[null];
  for(let k=1;k<=20;k++) multiples.push(plus(multiples[k-1],G));
  let timer, playback=null;
  const gLabel=k=>k===1?'G':k+'G';
  function powersFor(d) {
    const bits=[];
    for(let k=1;k<=d;k*=2) if((d&k)!==0) bits.unshift(k);
    return bits;
  }
  function fastSteps(d) {
    const bits=powersFor(d), steps=[{k:1,pt:G,note:'เริ่มจาก G'}];
    let pt=G;
    for(let k=2;k<=bits[0];k*=2) {
      pt=plus(pt,pt);
      steps.push({k,pt,note:gLabel(k/2)+' + '+gLabel(k/2)+' = '+gLabel(k)});
    }
    let k=bits[0];
    for(const bit of bits.slice(1)) {
      pt=plus(pt,multiples[bit]);
      steps.push({k:k+bit,pt,note:gLabel(k)+' + '+gLabel(bit)+' = '+gLabel(k+bit)});
      k+=bit;
    }
    return steps;
  }
  function simpleSteps(d) {
    return Array.from({length:d},(_,i)=>({k:i+1,pt:multiples[i+1],note:'บวก G ครั้งที่ '+(i+1)+' จาก '+d}));
  }
  function drawMultiply(steps,index,animate=false,active=false) {
    multSvg.replaceChildren();
    const d=Number(range.value), f=frame(modView);
    drawGrid(multSvg,modView); drawField(multSvg,f);
    const shown=steps.slice(0,index+1), last=shown[shown.length-1], pt=last.pt;
    if(shown.length>1) {
      const dPath=shown.map((s,i)=>(i?'L':'M')+f.x(s.pt.x)+' '+f.y(s.pt.y)).join(' ');
      svgNode('path',{d:dPath,class:'ecc-path'},multSvg);
      for(const s of shown.slice(1,-1)) svgNode('circle',{cx:f.x(s.pt.x),cy:f.y(s.pt.y),r:3.7,fill:'var(--lab-hot)'},multSvg);
    }
    const firstIsEnd=last.k===1;
    if(!firstIsEnd) marker(multSvg,f,G,'G','var(--ink)',8,18);
    const finished=index===steps.length-1;
    const tag=finished?(d===1?'G = Q':'Q'):(firstIsEnd?'G':gLabel(last.k));
    const markerGroup=marker(multSvg,f,pt,tag,'var(--accent)',f.x(pt.x)>f.right-40?-10:10,f.y(pt.y)<f.top+25?20:-10);
    if(animate&&!motionPreference.matches&&markerGroup.animate) {
      const prev=shown.length>1?shown[shown.length-2].pt:null;
      if(prev) {
        const dx=f.x(prev.x)-f.x(pt.x),dy=f.y(prev.y)-f.y(pt.y);
        markerGroup.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}],{duration:175,easing:'ease-out'});
      } else {
        markerGroup.animate([{opacity:.2},{opacity:1}],{duration:175});
      }
    }
    const bits=powersFor(d).map(gLabel).join(' + ');
    byId('ecc-mult-equation').textContent=gLabel(d)+(bits!==gLabel(d)?' = '+bits:'');
    const status=byId('ecc-mult-status');
    // Keep automatic intermediate announcements quiet for assistive technology.
    status.setAttribute('aria-live',active&&!finished?'off':'polite');
    status.textContent=finished?'Q = ('+pt.x+', '+pt.y+')':last.note;
    byId('ecc-secret-val').value=String(d);
    multSvg.setAttribute('aria-label',finished?'Public Key ของ '+d+'G อยู่ที่ ('+pt.x+', '+pt.y+')':last.note);
  }
  function playMultiply(fast) {
    clearTimeout(timer);
    const d=Number(range.value), steps=fast?fastSteps(d):simpleSteps(d);
    let i=motionPreference.matches?steps.length-1:0;
    function tick() {
      playback={steps,index:i};
      drawMultiply(steps,i,true,true);
      if(i+1<steps.length) { i++;timer=setTimeout(tick,fast?510:210); }
    }
    tick();
  }
  function showDestination() {
    clearTimeout(timer);
    const steps=fastSteps(Number(range.value));
    playback={steps,index:steps.length-1};
    drawMultiply(steps,steps.length-1);
  }
  range.addEventListener('input',()=>playMultiply(false));
  byId('ecc-jumps').addEventListener('click',()=>playMultiply(false));
  byId('ecc-fast').addEventListener('click',()=>playMultiply(true));
  motionPreference.addEventListener('change',()=>{if(motionPreference.matches) showDestination();});
  narrow.addEventListener('change',()=>{ if(playback) drawMultiply(playback.steps,playback.index); });
  showDestination();
  }
})();
