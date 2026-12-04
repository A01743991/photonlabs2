'use strict';
let sunLight; // Direction used by the shared software renderer.
function classroom(view) {
  const T=THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(68,1,.08,75);
  scene.background=new T.Color(0xbed3df);
  const mobile=matchMedia('(max-width: 800px), (pointer: coarse)').matches;
  let renderer;
  try {renderer=new T.WebGLRenderer({antialias:!mobile, powerPreference:mobile?"low-power":"default"});}
  catch {renderer=softwareRenderer(mobile?520:1050);}
  renderer.setPixelRatio(mobile?1:Math.min(devicePixelRatio,1.6));
  renderer.shadowMap.enabled=!mobile;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  view.append(renderer.domElement);
  const hemi=new T.HemisphereLight(0xf8fbff,0xab9e89,2);
  sunLight=new T.DirectionalLight(0xfff1d8,2.3);
  sunLight.position.set(-9,4,2);
  sunLight.castShadow=true;
  Object.assign(sunLight.shadow.camera,{left:-9,right:9,top:8,bottom:-8});
  sunLight.shadow.mapSize.set(1024,1024);
  sunLight.shadow.normalBias=.025;
  scene.add(hemi,sunLight);
  const interior=new T.Group(),roof=new T.Group();
  scene.add(interior,roof);
  const mat=(color,settings={})=>new T.MeshStandardMaterial({color,roughness:.76,...settings});
  const finish=classroomFinishes(T);
  if(renderer.isWebGLRenderer){
    scene.environment=finish.reflection;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.12;
  }
  scene.userData.classroomLighting=true;
  const white=mat(0xf0eee6),wall=mat(0xffffff,{map:finish.plaster}),frame=mat(0x797e7f,{metalness:.4}),black=mat(0x272b30);
  const chalk=mat(0xffffff,{map:finish.board,roughness:.26}),glass=mat(0x6994ab),led=mat(0xf6f3e6),display=mat(0x1d2530);
  const unit=new T.BoxGeometry(), rod=new T.CylinderGeometry(1,1,1,8);
  function mesh(parent,geometry,material,x,y,z,sx,sy,sz){
    const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);
    m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  }
  const box=(p,m,x,y,z,w,h,d)=>mesh(p,unit,m,x,y,z,w,h,d);
  function leg(x,y,z,X,Y,Z,r=.025){
    const v=new T.Vector3(X-x,Y-y,Z-z);
    const o=mesh(interior,rod,frame,(x+X)/2,(y+Y)/2,(z+Z)/2,r,v.length(),r);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
  }
  function grain(base,range,grid){
    const c=document.createElement('canvas');c.width=c.height=192;
    const ctx=c.getContext('2d'),pic=ctx.createImageData(192,192);let seed=741;
    for(let i=0;i<pic.data.length;i+=4){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const v=base+(seed/4294967296-.5)*range;
      pic.data.set([v,v-1,v-3,255],i);
    }
    ctx.putImageData(pic,0,0);ctx.strokeStyle=grid;ctx.lineWidth=2;ctx.strokeRect(0,0,192,192);
    const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(14,13);tex.colorSpace=T.SRGBColorSpace;
    return mat(0xffffff,{map:tex});
  }
  const floor=box(interior,mat(0xffffff,{map:finish.floor,roughness:.48}),0,-.07,0,10,.13,9);
  floor.geometry=new T.BoxGeometry(1,1,1,24,1,24);
  const ceiling=box(interior,grain(237,12,'#a7a9a6'),0,3.53,0,10,.08,9);
  ceiling.geometry=floor.geometry;
  for(const z of [-4.5,4.5]){
    box(interior,wall,0,1.75,z,10,3.5,.1).geometry=new T.BoxGeometry(1,1,1,16,4,1);
    box(interior,black,0,.065,z*.98,10,.13,.07);
    box(interior,frame,0,1.73,z*.975,5.95,1.46,.07);
    box(interior,chalk,0,1.73,z*.963,5.89,1.4,.06);
    box(interior,frame,0,.99,z*.955,5.95,.035,.12);
    box(interior,white,0,2.91,z*.88,.48,.19,.30);
    box(interior,frame,0,3.2,z*.88,.065,.53,.08);
    box(interior,black,.15,2.91,z*.84,.11,.08,.025);
  }
  box(interior,wall,5,1.75,0,.1,3.5,9).geometry=new T.BoxGeometry(1,1,1,1,4,16);
  box(interior,wall,-5,.46,0,.12,.92,9);
  const blind=mat(0xd3d2cb),column=mat(0x969698);
  for(let i=0;i<6;i++){
    const z=-3.75+i*1.5;
    box(interior,glass,-5,2.03,z,.08,2.22,1.49);
    box(interior,white,-4.92,1.72,z,.06,.045,1.5);
    box(interior,white,-4.91,2.05,z-.74,.075,2.27,.045);
    const drop=[.62,.93,1.28,.67,.94,.52][i];
    box(interior,blind,-4.87,3.19-drop/2,z,.05,drop,1.45);
  }
  box(interior,white,-4.89,.92,0,.28,.08,9);
  for(const z of [-3.95,.45,4.04])box(interior,column,-4.78,1.75,z,.42,3.5,.42);
  const chairs=[0xc4542c,0x98a052,0x698a95].map(c=>mat(c,{side:T.DoubleSide}));
  // Continuous molded seat and back, widening at the front and tapering at the top.
  const profile=[[.22,.46],[-.12,.43],[-.23,.47],[-.26,.56],[-.34,.93]];
  const verts=[],indices=[];
  profile.forEach(([z,y],j)=>{for(let i=0;i<=8;i++){const u=(i-4)/4;verts.push(u*(j===4?.222:.24),y+.038*u*u,z+.022*u*u);}
    if(j)for(let i=0;i<8;i++){const k=j*9+i;indices.push(k-9,k,k+1,k-9,k+1,k-8);}});
  const shell=new T.BufferGeometry();shell.setAttribute('position',new T.Float32BufferAttribute(verts,3));shell.setIndex(indices);shell.computeVertexNormals();
  const rubber=mat(0x343638,{roughness:.92});
  const wheel=new T.CylinderGeometry(1,1,1,12);
  const door=mat(0xbfbeb0), trim=mat(0x606568);
  box(interior,trim,-3.95,1.19,-4.40,1.13,2.38,.09);
  box(interior,door,-3.95,1.15,-4.33,1.02,2.30,.065);
  box(interior,glass,-3.72,1.54,-4.285,.14,.6,.025);
  box(interior,frame,-3.57,1.04,-4.26,.16,.035,.065);
  for(const side of [-1,1]){
    box(interior,white,side*3.22,2.54,-4.30,.32,.22,.18);
    const grille=mat(0xb1b0a7);
    for(let j=0;j<5;j++)box(interior,grille,side*3.22,2.47+j*.032,-4.20,.25,.009,.014);
  }
  for(let row=0;row<4;row++)for(let col=0;col<3;col++){
    const x=(col-1)*2.9,z=-2.5+row*1.58;
    box(interior,white,x,.755,z,2.12,.056,.73);
    box(interior,frame,x,.693,z,1.81,.052,.066);
    if((row+col)%4===0){
      const book=box(interior,mat(0x496074),x-.53,.798,z+.06,.31,.024,.23);
      book.rotation.y=.17;
      const pages=box(interior,white,x-.53,.813,z+.06,.30,.01,.22);pages.rotation.y=.17;
      const pen=box(interior,black,x-.23,.79,z+.08,.145,.013,.015);pen.rotation.y=-.28;
    }
    for(const side of [-.87,.87]){
      leg(x+side,.12,z,x+side,.73,z,.034);
      box(interior,frame,x+side,.12,z,.085,.06,.61);
      for(const dz of [-.25,.25]){
        const caster=mesh(interior,wheel,rubber,x+side,.054,z+dz,.054,.047,.054);
        caster.rotation.z=Math.PI/2;
      }
    }
    for(const side of [-.53,.53]){
      const cx=x+side,cz=z+.67;
      const chair=mesh(interior,shell,chairs[(row+col+(side>0?1:0))%3],cx,0,cz,1,1,1);chair.rotation.y=Math.PI;
      for(const dx of [-.18,.18])for(const dz of [-.18,.18])leg(cx+dx,.43,cz+dz,cx+dx*1.24,.035,cz+dz*1.3,.019);
    }
  }
  const equipment=new T.Group();interior.add(equipment);
  for(let i=0;i<12;i++){const x=(i%3-1)*2.9,z=Math.floor(i/3)*1.58-2.5;
    box(equipment,black,x,.80,z,.39,.024,.27);const screen=box(equipment,display,x,.94,z-.12,.38,.25,.018);screen.rotation.x=-.13;}
  for(const x of [-3,0,3])for(const z of [-3,-1,1,3]){
    box(interior,frame,x,3.458,z,.65,.06,.65);box(interior,led,x,3.416,z,.60,.025,.60);
  }
  for(const z of [-2.1,2.2]){
    box(interior,white,.7,3.42,z,.92,.12,.92);
    for(let k=0;k<8;k++)box(interior,frame,.7,3.35,z-.24+k*.068,.55,.01,.019);
  }
  box(interior,black,-1.9,2.77,.6,1.06,.61,.07);box(interior,frame,-1.9,3.23,.6,.07,.5,.07);
  // Block sunlight at opaque walls, while admitting window light through the glass.
  interior.traverse(m=>{if(m.material===glass || m===ceiling)m.castShadow=false;});
  box(roof,wall,0,1.69,0,10,3.38,9);box(roof,column,0,3.41,0,10.15,.15,9.15);
  const panels=[];
  function furnishRoof(){
    if(panels.length)return;
    arquitectura.landscape(roof);
    for(let i=0;i<6;i++){
      const z=-3.75+i*1.5;
      box(roof,frame,-5.045,1.94,z,.09,2.00,1.45);
      box(roof,glass,-5.107,1.94,z,.035,1.87,1.36);
    }
    for(let i=0;i<4;i++){
      const x=-3.5+i*2.28;
      box(roof,frame,x,1.96,4.57,1.85,1.7,.08);
      box(roof,glass,x,1.96,4.624,1.75,1.60,.035);
      box(roof,white,x,2.86,4.7,2.06,.06,.48);
      box(roof,frame,x,1.96,4.65,.04,1.60,.035);
    }
    for(let i=0;i<24;i++){
      const assembly=arquitectura.panel(roof);
      assembly.mount.position.set(i%6*1.53-3.82,4.23,Math.floor(i/6)*1.93-2.90);
      assembly.mount.scale.set(1.23,1,1.2);
      panels.push(assembly);
    }
  }
  let roofMode=false,angle=0,pitch=0,zoom=1,last;
  let width=0,height=0,pendingFrame=0;
  function render(){
    if(!pendingFrame) pendingFrame=requestAnimationFrame(()=>{
      pendingFrame=0;
      try { paint(); }
      catch(error){ console.error(error);view.dispatchEvent(new Event('room-unavailable')); }
    });
  }
  function paint(){
    const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
    if(w!==width||h!==height){renderer.setSize(w,h);width=w;height=h;}
    camera.aspect=w/h;
    if(roofMode){const a=.62+angle;camera.position.set(14*Math.sin(a),12+pitch*4,14*Math.cos(a));camera.lookAt(0,2,0);camera.fov=54/zoom;}
    else {camera.position.set(2.85,1.68,3.86);const a=-.35+angle;camera.lookAt(2.85+Math.sin(a),1.60+pitch,3.86-Math.cos(a));camera.fov=73/zoom;}
    camera.updateProjectionMatrix();renderer.render(scene,camera);
  }
  const outside=new Image();
  outside.onload=()=>{
    const tile=document.createElement('canvas');tile.width=outside.width;tile.height=outside.height;
    tile.getContext('2d').drawImage(outside,0,0);
    glass.color.set(0xffffff);glass.map=new T.CanvasTexture(tile);glass.map.colorSpace=T.SRGBColorSpace;
    glass.needsUpdate=true;render();
  };
  window.addEventListener('studio-material',()=>{if(roofMode)render();});
  outside.src='assets/vista-ventana.webp';
  const reset=()=>{angle=pitch=0;zoom=1;render();};
  view.onpointerdown=e=>{last=[e.clientX,e.clientY];view.setPointerCapture(e.pointerId);};
  view.onlostpointercapture=()=>{last=null;};
  view.onpointermove=e=>{if(last){angle-=(e.clientX-last[0])*.005;pitch=Math.max(-.8,Math.min(.8,pitch+(e.clientY-last[1])*.004));last=[e.clientX,e.clientY];render();}};
  view.onwheel=e=>{e.preventDefault();zoom=Math.max(.8,Math.min(1.8,zoom-Math.sign(e.deltaY)*.08));render();};
  renderer.domElement.addEventListener('webglcontextlost',()=>view.dispatchEvent(new Event('room-unavailable')));
  if(window.ResizeObserver)new ResizeObserver(render).observe(view);
  else window.addEventListener('resize',render);
  return {turn(d){angle+=d;render();},reset,roof(v){roofMode=v;if(v)furnishRoof();reset();},update(n,active,tilt,light){
    roof.visible=roofMode;interior.visible=!roofMode;equipment.visible=active[2];led.emissive.set(active[0]?0xfff0c8:0x000000);
    chalk.emissive.set(active[1]?0x18354a:0);display.emissive.set(0x184766);
    scene.userData.roomFill=.31+light*.58+(active[0]?.18:0);
    hemi.intensity=.55+light*1.28+(active[0]?1.1:0);sunLight.intensity=light*2.2;
    panels.forEach((p,i)=>{p.mount.visible=i<n;p.face.rotation.x=tilt;});scene.userData.shadowRevision=[n,roofMode,tilt,...active].join('/');render();
  }};
}
