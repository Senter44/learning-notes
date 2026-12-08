(function sceneRuntime(geometry) {
  'use strict';
  const heights = {hero:268,scale:255,stack:292};
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const states = [];
  const addListener = (mq, fn) => mq.addEventListener ? mq.addEventListener('change',fn) : mq.addListener(fn);
  const setMode = (s, mode, reason='') => {
    s.host.dataset.renderMode = mode;
    s.host.dataset.fallbackReason = reason;
    s.host.classList.toggle('ecc-webgl', mode === 'webgl');
  };
  function build(s) {
    const T = window.THREE;
    const H = heights[s.kind];
    const renderer = new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    s.renderer=renderer;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if ('outputColorSpace' in renderer && T.SRGBColorSpace) renderer.outputColorSpace = T.SRGBColorSpace;
    else if ('outputEncoding' in renderer && T.sRGBEncoding) renderer.outputEncoding = T.sRGBEncoding;
    renderer.setClearColor(0x000000,0);
    const canvas=renderer.domElement;
    canvas.setAttribute('aria-hidden','true');
    s.wrap.append(canvas);
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(0,680,0,-H,.1,2400);
    camera.position.z=900;
    const geometryData = geometry(s.kind);
    const origin=[0,0,0];
    const group = (xyz) => {
      const g=new T.Group();
      g.position.set(xyz[0],-xyz[1],xyz[2]);
      scene.add(g);
      return {g, xyz};
    };
    const primary=group(s.kind==='hero'?[140,138,0]:origin);
    const sphere=s.kind==='hero'?group([521,117,0]):primary;
    const sparks=s.kind==='hero'?group(origin):primary;
    const groups=[...new Set([primary,sphere,sparks])];
    for(const block of groups) Object.assign(block,{tri:[],triColor:[],strokes:[],strokeColor:[],marks:[]});
    const vec=(p,block)=>[p[0]-block.xyz[0],block.xyz[1]-p[1],p[2]-block.xyz[2]];
    const color=(value)=>{const c=new T.Color(value);return Number(T.REVISION)<152?c.convertSRGBToLinear():c;};
    const pushLine=(a,b,c,block)=>{
      const rgb=color(c);
      block.strokes.push(...vec(a,block),...vec(b,block));
      block.strokeColor.push(rgb.r,rgb.g,rgb.b,rgb.r,rgb.g,rgb.b);
    };
    for (const face of geometryData.polys) {
      const coords=face.p.map(p=>new T.Vector2(p[0],-p[1]));
      const tris=T.ShapeUtils.triangulateShape(coords,[]);
      const c=color(face.fill);
      for(const triangle of tris) for(const index of triangle){primary.tri.push(...vec(face.p[index],primary));primary.triColor.push(c.r,c.g,c.b);}
      if(face.stroke) face.p.forEach((p,i)=>{const q=face.p[(i+1)%face.p.length];pushLine([p[0],p[1],p[2]+.25],[q[0],q[1],q[2]+.25],face.stroke,primary);});
    }
    geometryData.lines.forEach((ln,i)=>{
      const block=s.kind==='hero' && i>0?sphere:primary;
      for(let j=1;j<ln.p.length;j++) pushLine(ln.p[j-1],ln.p[j],ln.color,block);
    });
    geometryData.dots.forEach((point,i)=>{
      const isSpark=s.kind==='hero' && i>=geometryData.dots.length-3;
      const block=isSpark?sparks:sphere;
      block.marks.push([vec(point.p,block),point.radius,point.color,point.opacity]);
    });
    for(const block of groups){
      const make=(arr,carr)=>{
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(carr,3));
        return geo;
      };
      if(block.tri.length){
        block.g.add(new T.Mesh(make(block.tri,block.triColor),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})));
      }
      if(block.strokes.length){
        block.g.add(new T.LineSegments(make(block.strokes,block.strokeColor),new T.LineBasicMaterial({vertexColors:true})));
      }
      // Round nodes are physical discs so their size follows the diagram on mobile.
      if(block.marks.length){
        const verts=[],cols=[];
        block.marks.forEach(([[x,y,z],r,c])=>{
          const col=color(c);
          for(let i=0;i<9;i++){
            const a=2*Math.PI*i/9, b=2*Math.PI*(i+1)/9;
            verts.push(x,y,z+.35,x+r*Math.cos(a),y+r*Math.sin(a),z+.35,x+r*Math.cos(b),y+r*Math.sin(b),z+.35);
            for(let j=0;j<3;j++)cols.push(col.r,col.g,col.b);
          }
        });
        block.g.add(new T.Mesh(make(verts,cols),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
      }
    }
    const resize=()=>{
      const {width,height}=s.wrap.getBoundingClientRect();
      if(width>0 && height>0){renderer.setSize(Math.round(width),Math.round(height),false);renderer.render(scene,camera);}
    };
    const pose=(t)=>{
      if(s.kind==='hero'){
        primary.g.rotation.y=Math.sin(t*.48)*.085;
        primary.g.rotation.x=Math.sin(t*.42)*.035;
        primary.g.position.y=-138+Math.sin(t*.62)*1.5;
        sphere.g.rotation.y=Math.sin(t*.27)*.38;
        sphere.g.rotation.z=Math.sin(t*.23)*.06;
        sparks.g.position.x=(t*.33%1)*144;
      } else if(s.kind==='stack'){
        primary.g.position.y=Math.sin(t*.5)*1.4;
      } else{
        primary.g.position.y=Math.sin(t*.4)*.75;
      }
    };
    s.draw=()=>{pose(s.elapsed);renderer.render(scene,camera);};
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault();s.lost=true;setMode(s,'svg','webgl-context-lost');s.stop();
    });
    canvas.addEventListener('webglcontextrestored',()=>{s.lost=false;sync(s);});
    if('ResizeObserver' in window){const ro=new ResizeObserver(resize);ro.observe(s.wrap);s.observer=ro;}
    else window.addEventListener('resize',resize);
    resize();
  }
  function sync(s) {
    s.stop();
    if(reduced.matches){setMode(s,'svg','reduced-motion');return;}
    if(s.failed || s.lost) return;
    if(!window.THREE){setMode(s,'svg','three-unavailable');return;}
    if(!s.visible || document.hidden) return;
    try {
      if(!s.draw) build(s);
      s.draw();
      setMode(s,'webgl');
      if(s.host.dataset.paused==='true') return;
      const tick=now=>{
        if(s.last && now-s.last<32){s.frame=requestAnimationFrame(tick);return;}
        s.elapsed+=s.last ? Math.min(.09,(now-s.last)/1000) : 0;
        s.last=now;
        s.draw();
        s.frame=requestAnimationFrame(tick);
      };
      s.frame=requestAnimationFrame(tick);
    } catch(err){
      s.failed=true;s.stop();setMode(s,'svg','webgl-unavailable');
      if(s.renderer){s.renderer.domElement.remove();s.renderer.dispose();}
    }
  }
  const init=()=>{
    document.querySelectorAll('[data-scene]').forEach(host=>{
      const kind=host.dataset.scene, wrap=host.querySelector('.ecc-scene-wrap');
      if(!wrap || !heights[kind]) return;
      const s={host,kind,wrap,visible:!('IntersectionObserver' in window),frame:0,last:0,elapsed:0};
      s.stop=()=>{cancelAnimationFrame(s.frame);s.frame=0;s.last=0;};
      states.push(s);
      setMode(s,'svg','awaiting-render');
      if('IntersectionObserver' in window){
        const io=new IntersectionObserver(entries=>{s.visible=entries[0].isIntersecting;sync(s);},{rootMargin:'120px'});
        io.observe(host);
      }
      new MutationObserver(()=>sync(s)).observe(host,{attributes:true,attributeFilter:['data-paused']});
      sync(s);
    });
  };
  const syncAll=()=>states.forEach(sync);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  document.addEventListener('load',event=>{if(event.target.tagName==='SCRIPT' && window.THREE)syncAll();},true);
  window.addEventListener('three-ready',syncAll);
  window.addEventListener('load',syncAll);
  document.addEventListener('visibilitychange',syncAll);
  addListener(reduced,syncAll);
})(function geometry(kind, t = 0) {
  const polys = [], lines = [], dots = [];
  const poly = (p, fill, stroke = '', width = .7, opacity = 1) => polys.push({ p, fill, stroke, width, opacity });
  const line = (p, color, width = 1, opacity = 1) => lines.push({ p, color, width, opacity });
  const dot = (p, radius, color, opacity = 1) => dots.push({ p, radius, color, opacity });
  const mix = (a, b, u) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - u) + parseInt(b.slice(i, i + 2), 16) * u).toString(16).padStart(2, '0')).join('');
  if (kind === 'hero') {
    const rad = Math.PI / 180;
    const trans = ([x, y, z]) => {
      const a = (33 + Math.sin(t * .5) * 3) * rad, b = -17 * rad, c = (-31 + Math.sin(t * .4) * 1.4) * rad;
      const y1 = y * Math.cos(a) - z * Math.sin(a), z1 = y * Math.sin(a) + z * Math.cos(a);
      const x1 = x * Math.cos(b) + z1 * Math.sin(b);
      return [140 + (Math.cos(c) * x1 - Math.sin(c) * y1) * 1.07, 138 + (Math.sin(c) * x1 + Math.cos(c) * y1) * 1.07, -x * Math.sin(b) + z1 * Math.cos(b)];
    };
    const makeFace = (pts, col, edge = '') => poly(pts.map(trans), col, edge, .7);
    const band = (a, b, colors) => a.forEach((p, i) => {
      const j = (i + 1) % a.length;
      makeFace([p, a[j], b[j], b[i]], colors[i % colors.length]);
    });
    const shape = [[-9,-10],[110,-10],[122,-3],[121,4],[111,9],[108,18],[98,18],[96,9],[88,9],[85,25],[73,25],[73,15],[63,15],[59,21],[51,21],[50,9],[-9,9]];
    const bottom = shape.map(([x,y])=>[x,y,-8]), top = shape.map(([x,y])=>[x,y,7]);
    band(bottom, top, ['#814109','#a9580a','#b3630b','#e6a33e','#a65206','#7b3904','#733303','#f1a62a','#9b4b05','#b45d08','#843702','#f4a531','#a75908','#914104','#ae5e0c']);
    makeFace(top, '#fcac32', '#ffcb69');
    makeFace([[-9,-10,7],[109,-10,7],[117,-6,7],[-9,-6,7]], '#ffe29a');
    makeFace([[16,-4,7.3],[98,-4,7.3],[112,-2,7.3],[18,-1.5,7.3]], '#96520f');
    makeFace([[17,-1.5,7.4],[112,-2,7.4],[105,.1,7.4],[17,1.2,7.4]], '#ffd787');
    const ring = (rx, ry, z) => Array.from({length:8}, (_,i) => {
      const ang = (i * 45 + 22.5) * rad;
      return [-37 + rx * Math.cos(ang), ry * Math.sin(ang), z];
    });
    const back = ring(43,43,-9), wall = ring(47,47,-4), outside = ring(47,47,8), ridge = ring(40,40,15);
    const insideRidge = ring(23,23,15), hole = ring(17,17,8), holeBack = ring(17,17,-9);
    band(back,wall,['#ad5a0a','#7a3908','#a95406','#b86912','#d68015','#ffae40','#ecc078','#b46713']);
    band(wall,outside,['#9a4d06','#b96608','#824006','#a75105','#b75d09','#cc7d1d','#d88923','#c17416']);
    band(outside,ridge,['#f4a02b','#d27b13','#f8ad39','#ffd377','#fff1b5','#ffe3a1','#ffc766','#d98922']);
    band(ridge,insideRidge,['#ffc05b','#ffb542','#ffc269','#ffd079','#ffd17a','#ffd37a','#ffcb70','#ffbc55']);
    band(insideRidge,hole,['#ffdb88','#ffd783','#e69a36','#c67715','#ac5d0e','#aa5b0a','#c27a1e','#f5ad45']);
    band(hole,holeBack,['#fac477','#ffcc80','#ffb950','#b2691a','#965519','#7c4208','#a45b0a','#b46c17']);
    // A small glint lies on the front bevel, following the key's rotation.
    line([trans(ridge[4]),trans(ridge[5]),trans(ridge[6])], '#fff0bd', 1.2, .9);
    const phi = (1+Math.sqrt(5))/2;
    const v0 = [[-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],[0,-1,phi],[0,1,phi],[0,-1,-phi],[0,1,-phi],[phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]];
    const norm = a=>{const n=Math.hypot(...a);return a.map(x=>x/n);};
    const vertices = v0.map(norm);
    let faces = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
    for (let depth=0;depth<2;depth++) {
      const cache=new Map();
      const mid=(a,b)=>{const k=[Math.min(a,b),Math.max(a,b)].join(':');if(!cache.has(k)){cache.set(k,vertices.length);vertices.push(norm(vertices[a].map((x,i)=>(x+vertices[b][i])/2)));}return cache.get(k);};
      faces=faces.flatMap(([a,b,c])=>{const d=mid(a,b),e=mid(b,c),f=mid(c,a);return [[a,d,f],[b,e,d],[c,f,e],[d,e,f]];});
    }
    const coordinates = vertices.map(([x,y,z])=>{
      const a=.32 + .13 * t, b=.32, c=-.2;
      const X=x*Math.cos(a)+z*Math.sin(a),Z=-x*Math.sin(a)+z*Math.cos(a);
      const Y=y*Math.cos(b)-Z*Math.sin(b), ZZ=y*Math.sin(b)+Z*Math.cos(b);
      return [521+79*(X*Math.cos(c)-Y*Math.sin(c)),117+79*(X*Math.sin(c)+Y*Math.cos(c)),ZZ*79];
    });
    const already = new Set();
    const globeEdges = [];
    faces.forEach((tri)=>tri.forEach((a,i)=>{
      const b=tri[(i+1)%3], id=[Math.min(a,b),Math.max(a,b)].join(':');
      if(already.has(id))return;already.add(id);
      const p=coordinates[a],q=coordinates[b],d=(p[2]+q[2])/158;
      const color = d>0 ? mix('#a34e0c','#ffba50', Math.min(1,.38+.60*d + .1*Math.sin((a+b)*3))) : mix('#452a1c','#985219',.32+.30*(d+1));
      globeEdges.push({ p:[p,q],color,width:d>.01?.9:.55,opacity:1,d});
    }));
    globeEdges.sort((a,b)=>a.d-b.d).forEach(e=>line(e.p,e.color,e.width,e.opacity));
    coordinates.forEach((p,i)=>{
      if(p[2]>-6){
        const zNorm=(p[2]+6)/85;
        dot(p,.74+zNorm*(i%7===0?1.9:1.1), mix('#bd691b','#ffe0a0',zNorm*.72 + (i%7===0?.23:0)));
      }
    });
    const delta = (t*.36)%1, px=260+delta*145;
    dot([px,119,5],3.35,'#ffb34e');
    dot([px-7,119,5],1.7,'#ffab43',.65);
    dot([px-12,119,5],.95,'#ffaa44',.4);
  } else if (kind === 'scale') {
    [[122,40],[340,141],[565,147]].forEach(([x,height],i)=>{
      const w=25,dx=14,dy=-9,y=181,h=height;
      const shades=[['#6f849e','#35465c','#546b86'],['#ffb13e','#a55715','#df8322'],['#b0c5d7','#516b81','#7994ab']][i];
      const pt=(x,y,z)=>[x,y,z];
      poly([pt(x-w,y-h,1),pt(x+w,y-h,1),pt(x+w,y,1),pt(x-w,y,1)],shades[2],shades[0],.8);
      poly([pt(x+w,y-h,1),pt(x+w+dx,y-h+dy,0),pt(x+w+dx,y+dy,0),pt(x+w,y,1)],shades[1],shades[0],.7);
      poly([pt(x-w,y-h,1),pt(x-w+dx,y-h+dy,0),pt(x+w+dx,y-h+dy,0),pt(x+w,y-h,1)],shades[0],shades[0],.7);
      for(let j=12;j<h;j+=12) line([pt(x-w+2,y-j,2),pt(x+w-2,y-j,2)],i===1?'#a05a19':'#223448',.75,.65);
    });
  } else {
    const center=192, rx=106, ry=30, thickness=8;
    for(let i=0;i<6;i++){
      const y=225-i*35, isBase=i===0;
      const a=[center-rx,y,1+i*20], b=[center-5,y-ry,-1+i*20],c=[center+rx,y-2,1+i*20],d=[center+4,y+ry,4+i*20],lower=p=>[p[0],p[1]+thickness,p[2]];
      const top=isBase?'#e79938':mix('#33445b','#728195',i*.13);
      poly([a,d,lower(d),lower(a)],isBase?'#a6550b':'#263547', isBase?'#eea045':'#66798c',.7);
      poly([d,c,lower(c),lower(d)],isBase?'#834609':'#1b293a',isBase?'#d58a38':'#506379',.65);
      poly([a,b,c,d],top,isBase?'#ffc373':'#90a0b0',.75);
      const small=(f)=>[a,b,c,d,a].map(([x,Y,z])=>[center+(x-center)*f,y+(Y-y)*f,z+1]);
      line(small(.77),isBase?'#ffca84':'#9bafc0',.7,.6);
    }
  }
  return {polys, lines, dots};
});
