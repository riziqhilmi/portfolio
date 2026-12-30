// Three.js supplies the geometry, transforms and orthographic cameras. The small
// decorations share a Canvas2D projection pass so they also work without WebGL.
(() => {
  'use strict';
  if (typeof THREE === 'undefined') return;
  const {Scene, Mesh, MeshBasicMaterial, Matrix4, Vector3, MathUtils, BufferGeometry, BufferAttribute, OrthographicCamera} = THREE;
  const {sin,cos,PI} = Math;
  const {clamp,lerp} = MathUtils;
  const $ = sel => document.querySelector(sel);
  const page = document.documentElement, hero = $('#home');
  const rig = $('.rig'), badge = $('.pendant'), cord = $('.cord');
  const keys = [$('.code'),$('.terminal')], wave=$('#wave'), rack=$('#rack');
  const phone = matchMedia('(max-width:760px)');
  let paused = page.classList.contains('paused');
  let dark = page.dataset.theme !== 'light';
  let showHero = false, showRack = false, raf = 0, last = 0, time = 0;
  let dx = 0, dy = 0, px = 0, py = 0, drag = null;
  let yaw = 0, ry = 0, selected = 0;
  let swing = 0, speed = 0, drop = 0, vy = 0;
  let width, height, strapHeight, badgeWidth, ratio;
  const start = () => {
    if (!raf && !document.hidden && (showHero || showRack)) raf = requestAnimationFrame(frame);
  };
  const watch = new IntersectionObserver(entries => {
    entries.forEach(({target,isIntersecting})=>{
      if (target === hero) showHero = isIntersecting;
      else showRack = isIntersecting;
    });
    start();
  });
  watch.observe(hero);
  watch.observe(rack);
  window.addEventListener('portfolio:change',()=>{
    paused = page.classList.contains('paused');
    dark = page.dataset.theme !== 'light';
    if (paused) { drag=null; px=py=dx=dy=yaw=ry=swing=speed=drop=vy=0; }
    start();
  });
  document.addEventListener('visibilitychange',start);
  window.addEventListener('portfolio:server',e=>{selected=e.detail; start()});
  hero.addEventListener('pointermove',e=>{
    if (paused || e.pointerType==='touch') return;
    const b = hero.getBoundingClientRect();
    dx = clamp((e.clientX - b.left)/b.width*2-1,-1,1);
    dy = clamp((e.clientY - b.top)/b.height*2-1,-1,1);
  });
  hero.addEventListener('pointerleave',()=>{dx=dy=0});
  rack.addEventListener('pointermove',e=>{
    if (paused) return;
    const b=rack.getBoundingClientRect();
    yaw=clamp((e.clientX-b.left)/b.width-.5,-.5,.5);
  });
  rack.addEventListener('pointerleave',()=>{yaw=0});

  // A damped pendulum. The top of the strap stays anchored during a drag.
  badge.addEventListener('pointerdown',e=>{
    if(e.target.closest('a') || !e.isPrimary || e.button!==0) return;
    badge.removeAttribute('data-dragged');
    if(paused) return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,offset:swing,down:drop};
    badge.setPointerCapture(e.pointerId);
    speed=vy=0;
  });
  badge.addEventListener('pointermove',e=>{
    if(!drag || e.pointerId!==drag.id) return;
    const x=e.clientX-drag.x,y=e.clientY-drag.y;
    if (Math.hypot(x,y)>5) badge.setAttribute('data-dragged','');
    swing=clamp(drag.offset+x/badgeWidth,-.34,.34);
    drop=clamp(drag.down+y/badgeWidth*.5,-.07,.13);
  });
  badge.addEventListener('lostpointercapture',()=>{
    drag=null;
    setTimeout(()=>badge.removeAttribute('data-dragged'),350);
  });
  $('.flip').addEventListener('click',()=>{if(!paused) speed=-.7});
  function animateCard(t,dt){
    if(!drag && !paused){
      speed+=(-62*swing-8.6*speed)*dt;
      swing+=speed*dt;
      vy+=(-98*drop-11*vy)*dt;
      drop+=vy*dt;
    }
    const x=badgeWidth*(swing*.46+sin(t*.96)*.009+px*.012);
    const y=badgeWidth*(drop+.007*sin(t*1.44)-swing*swing*.48);
    const angle=.1+sin(t*.96+.3)*.026-px*.048-swing*1.02;
    const matrix=new Matrix4().makeTranslation(x,y,0);
    matrix.multiply(new Matrix4().makeRotationZ(angle))
      .multiply(new Matrix4().makeRotationX(-py*.11+sin(t*.75)*.018))
      .multiply(new Matrix4().makeRotationY(px*.215+sin(t*.8)*.04));
    badge.style.transform='matrix3d('+matrix.elements.join(',')+')';
    badge.style.setProperty('--gx',(21+px*52+sin(t)*12)+'%');
    badge.style.setProperty('--gy',(12+py*39)+'%');
    const delta=badgeWidth*.165;
    const anchorX=x+delta*sin(angle), anchorY=y+delta*(1-cos(angle));
    const length=strapHeight+anchorY;
    const offsetX=anchorX-strapHeight*.115;
    cord.style.transform='translate('+anchorX+'px,'+anchorY+'px) rotate('+
      Math.atan2(-offsetX,length)+'rad) scaleY('+(Math.hypot(offsetX,length)/strapHeight)+')';
  }

  // Particle sheet, projected in a single batch per row. Depth changes both
  // point size and the amount of parallax. Reuse typed arrays between frames.
  const view = new OrthographicCamera(-1,1,1,-1,.1,20);
  view.position.set(0,1.06,4);
  view.lookAt(0,0,0);
  view.updateMatrixWorld();
  const sheet=new BufferGeometry();
  const projection=new Matrix4().multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
  const particleCtx=wave.getContext('2d');
  const stars=[];
  let seed=357;
  const rnd=()=> (seed=(seed*16807)%2147483647)/2147483647;
  for (let n=0;n<200;n++) stars.push([rnd(),rnd(),rnd(),rnd()*PI*2]);
  let rows,cols,points,palette;
  function setupWave(){
    width=hero.clientWidth; height=hero.clientHeight;
    ratio=Math.min(devicePixelRatio||1,1.65,Math.sqrt(2.6e6/Math.max(1,width*height)));
    wave.width=Math.round(width*ratio);wave.height=Math.round(height*ratio);
    particleCtx.setTransform(ratio,0,0,ratio,0,0);
    cols=Math.min(238,Math.ceil(width/6.6))+12; rows=phone.matches?30:44;
    points=new Float32Array(rows*cols*3);
    sheet.setAttribute('position',new BufferAttribute(points,3));
    for(let row=0;row<rows;row++) for(let col=0;col<cols;col++){
      const k=(row*cols+col)*3;
      points[k]=(col/(cols-1)-.5)*2.18;
      points[k+2]=(row/(rows-1)-.5)*1.65;
    }
    palette=particleCtx.createLinearGradient(0,0,width,height*.12);
    palette.addColorStop(0,'#4588ff');palette.addColorStop(.24,'#4054ff');
    palette.addColorStop(.53,'#506eff');palette.addColorStop(.74,'#488fff');
    palette.addColorStop(1,'#765aff');
  }
  const p=new Vector3();
  function paintWave(t){
    const c=particleCtx, mobile=phone.matches;
    c.clearRect(0,0,width,height);
    const count=Math.min(stars.length,Math.ceil(width*.125));
    for(let i=0;i<count;i++){
      const [x,y,r,phase]=stars[i];
      const u=x*width+13*r*px+sin(t*.27+phase)*6;
      const v=y*height+11*r*py+cos(t*.33+phase)*7;
      const fade=(mobile ? y<.5 : x>.045&&x<.47&&y<.84) ? .26 : 1;
      const a=(.26+.21*sin(t*.97+phase)+r*.42)*fade;
      c.globalAlpha=a;
      c.fillStyle=dark ? (r>.7?'#b7d9ff':'#4a81ff') : '#1b50dc';
      const s=.35+1.15*r;
      c.beginPath();c.arc(u,v,s,0,2*PI);c.fill();
      if(r>.88){
        c.globalAlpha=a*.46;
        c.fillRect(u-.45,v-4,.9,8);c.fillRect(u-4,v-.45,8,.9);
        c.globalAlpha=a*.12;c.beginPath();c.arc(u,v,s*3.65,0,2*PI);c.fill();
      }
    }
    const attr=sheet.attributes.position;
    c.fillStyle=c.strokeStyle=palette;
    const spatial=mobile ? .65 : 1;
    for(let i=0;i<rows;i++){
      const f=i/(rows-1), d=f-.5, depth=points[i*cols*3+2];
      const size=(1.03+f*1.5)*(mobile ? .76 : 1);
      const intensity=Math.pow(Math.sin(f*PI),.9)*(.58+.15*cos(d*9))*(dark?1:.7);
      const line=new Path2D();
      c.beginPath();
      for(let j=0;j<cols;j++){
        const index=i*cols+j,k=index*3;
        const u=points[k]*.5+.5;
        const ripple=.053*sin(13*u-.55*t+d*3.7)+.049*cos(9*u+.31*t+d*6.7);
        const base=.86-.41*u*u*u+.148*sin(5.9*u-.47+1.32*d);
        const h=(base+ripple+.125*sin(u*6.4-2.1+.28*t)*d)*spatial+(mobile ? .32 : 0);
        attr.setY(index,(1-2*h)+.027*py*Math.cos(5*u+d)+depth*.03);
        p.fromBufferAttribute(attr,index).applyMatrix4(projection);
        const x=(p.x+1)*.5*width+depth*px*17+sin(f*2.6+t*.47)*10;
        const y=(1-p.y)*.5*height;
        if(!j)line.moveTo(x,y);else line.lineTo(x,y);
        if(x<0||x>width||y>height+3)continue;
        c.rect(x-size/2,y-size/2,size,size);
      }
      c.globalAlpha=intensity;
      c.fill();
      c.globalAlpha=intensity*.28;
      c.lineWidth=.7;c.stroke(line);
    }
    c.globalAlpha=1;
  }

  // Rounded 3D caps and rack units. The original local Three.js build only
  // includes BufferGeometry, so we build the z-sections of each bevel here.
  function solid(w,h,depth,radius,bevel) {
    const sectionCount=Math.ceil(depth*(depth>60 ? .78 : 1.45)), data=[];
    for(let i=0;i<=sectionCount;i++){
      const z=depth*(i/sectionCount-.5);
      const edge=clamp((Math.abs(z)-depth*.5+bevel)/bevel,0,1);
      const inset=bevel*(1-Math.sqrt(1-edge*edge));
      data.push(-w/2+inset,-h/2+inset,z,w/2-inset,h/2-inset,z);
    }
    const geo=new BufferGeometry();
    geo.setAttribute('position',new BufferAttribute(new Float32Array(data),3));
    geo.userData={radius,depth,bevel,sectionCount};
    return geo;
  }
  function gradient(c,x1,y1,x2,y2,colors){
    const g=c.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function outline(c,x,y,w,h,r,fill,stroke,l=1){
    c.beginPath();c.roundRect(x,y,w,h,r);
    if(fill){ c.fillStyle=fill;c.fill() }
    if(stroke){ c.strokeStyle=stroke;c.lineWidth=l;c.stroke() }
  }
  function keyFace(c,code){
    const colors=code?['#80c3ff','#5085ff','#2754f8','#1031c8']:['#abbaff','#7f8bff','#514bea','#2f32bc'];
    outline(c,-34,-34,68,68,13,gradient(c,-34,-40,23,40,colors),'#cde8ffce',1.35);
    outline(c,-31,-31,62,62,11,gradient(c,0,-31,0,29,['#ffffff38','#ffffff00','#06104e1c']),'#eff8ff32',.8);
    const symbol=code ? 'M-12 -10L-22 0 -12 10M12 -10L22 0 12 10M4 -15L-4 15' : 'M-17 -12L-4 0 -17 12M2 12H17';
    const path=new Path2D(symbol);
    c.lineCap=c.lineJoin='round';
    c.lineWidth=code?5:5.5;
    c.save();c.translate(0,2);c.strokeStyle='#0a1978ad';c.stroke(path);c.restore();
    c.strokeStyle='#f7fcff';c.stroke(path);
  }
  function rackFace(c,i,active,t){
    outline(c,-69,-14,138,28,4,gradient(c,0,-14,0,14,active?['#5583ff','#2647cc']:['#475d9b','#1a2a55']),'#c8deffa6',.95);
    outline(c,-65,-10,130,20,3,gradient(c,-65,0,65,0,['#142853','#0b183b','#121f44']),'#081842');
    for(let k=0;k<12;k++) outline(c,-56+k*4,-5,1.9,10,.95,'#415884');
    outline(c,1,-3.5,26,7,1,'#030a20','#304578',.7);
    outline(c,3,-1.5,22,3,1,active?'#789dff':'#233356');
    for(let k=0;k<3;k++){
      const lit=active||sin(t*2.7+k+i*4)>.62;
      c.fillStyle=lit?['#64c5ff','#83f2ff','#45ebac'][k]:'#344263';
      c.shadowColor=c.fillStyle;c.shadowBlur=lit?8:0;
      c.beginPath();c.arc(38+k*9,0,2.2,0,PI*2);c.fill();
    }
    c.shadowBlur=0;
  }
  function model(canvas,kind){
    const server=kind==='rack', code=kind==='code';
    const c=canvas.getContext('2d'), scene=new Scene();
    const cam=new OrthographicCamera(-1,1,1,-1,1,1000);
    cam.position.z=400;cam.updateMatrixWorld();
    const geometry=server?solid(148,38,87,9,5):solid(80,80,26,19,6);
    const {sectionCount,radius}=geometry.userData;
    const vertices=geometry.attributes.position;
    const objects=Array.from({length:server?3:1},(_,i)=>{
      const obj=new Mesh(geometry,new MeshBasicMaterial());
      obj.position.y=server?(1-i)*46:0;scene.add(obj);
      return obj;
    });
    const m=new Matrix4(),vp=new Matrix4();
    let w,h;
    function resize(){
      const scale=Math.min(2.5,Math.max(devicePixelRatio,1.8));
      w=canvas.width=Math.round(canvas.clientWidth*scale);
      h=canvas.height=Math.round(canvas.clientHeight*scale);
      const s=(server?Math.min(w/225,h/218):w/125);
      cam.left=-w*.5/s;cam.right=w*.5/s;cam.top=h*.5/s;cam.bottom=-h*.5/s;
      cam.updateProjectionMatrix();vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    }
    function draw(t,dt){
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
      if (server) {
        scene.rotation.set(.39+sin(t*.78)*.045,-.51+sin(.65*t)*.14+ry*.8,0,'XYZ');
        scene.position.y=sin(t*1.5)*3;
        objects.forEach((obj,i)=>{
          const offset=i===selected?14:0;
          obj.position.z=lerp(obj.position.z,offset,paused?1:Math.min(1,dt*9));
        });
      } else {
        const b=code?1:-1;
        scene.rotation.set(.26+py*.24+cos(t*1.24)*.135,b*(.41+sin(t*.87)*.16)+px*.28,b*.28+sin(t*1.23)*.065,'ZXY');
        scene.position.y=b*(sin(t*1.46)*6+py*4);
        scene.position.x=-b*(px*4+sin(t)*1.5);
      }
      scene.updateMatrixWorld(true);
      // Back to front in camera space. All sections share the same normal.
      for (let i=objects.length-1;i>=0;i--){
        m.multiplyMatrices(vp,objects[i].matrixWorld);
        const a=m.elements;
        const active=selected===i;
        const body=server?(active?['#162789','#2c58eb','#739eff','#314de4','#122996']:['#111c3b','#263867','#6178ae','#324675','#14213f']):
          code?['#0a1ab3','#1f44eb','#79baff','#183dda','#0a148e']:['#26147e','#4e3ec7','#9eb5ff','#473ac1','#181760'];
        const applyZ=z=>c.setTransform(a[0]*w/2,-a[1]*h/2,-a[4]*w/2,a[5]*h/2,(1+a[12]+a[8]*z)*w/2,(1-a[13]-a[9]*z)*h/2);
        applyZ(0);
        const side=gradient(c,-(server?74:40),0,server?74:40,0,body);
        for(let j=0;j<=sectionCount;j++){
          const z=vertices.getZ(2*j),x=vertices.getX(2*j),y=vertices.getY(2*j);
          const inset=y-vertices.getY(2*Math.floor(sectionCount/2));
          applyZ(z);
          const edge=j===1||j===sectionCount-2;
          outline(c,x,y,-2*x,-2*y,radius-inset,side,edge?'#b8ddffaf':null,.85);
        }
        if(server)rackFace(c,i,active,t);
        else keyFace(c,code);
      }
      canvas.classList.add('ready');
    }
    return {resize,draw};
  }
  const caps=[model(keys[0],'code'),model(keys[1],'terminal')];
  const machines=model(rack,'rack');
  function resize(){
    setupWave();
    badgeWidth=rig.offsetWidth;
    strapHeight=Math.max(10,rig.offsetTop-badgeWidth*.105+3);
    cord.style.height=strapHeight+'px';
    caps.forEach(cap=>cap.resize());machines.resize();
    start();
  }
  const resizeObserver=new ResizeObserver(resize);
  [hero,rig,rack].forEach(el=>resizeObserver.observe(el));
  resize();
  let lastWave=-1, lastRack=-1;
  function frame(now){
    raf=0;
    if(document.hidden || !(showHero||showRack))return;
    const dt=Math.min(.04,(now-last)/1000);
    if(!paused && dt<.015){start();return}
    last=now;
    if(!paused)time+=dt;
    px=lerp(px,dx,dt*5);py=lerp(py,dy,dt*5);ry=lerp(ry,yaw,dt*6);
    if(showHero){
      animateCard(time,dt);
      if (paused || now-lastWave>(phone.matches ? 39 : 32) || lastWave<0) {
        paintWave(time);caps.forEach(cap=>cap.draw(time,dt));lastWave=now;
      }
    }
    if(showRack && (paused || now-lastRack>32 || lastRack<0)){
      machines.draw(time,Math.min(.06,(now-lastRack)/1000));
      lastRack=now;
    }
    if(!paused)start();
  }
})();
