'use strict';
let sunLight; // Direction used by the shared software renderer.
function classroom(view) {
  const T=THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(68,1,.08,75);
  scene.background=new T.Color(0xbed3df);
  const mobile=matchMedia('(max-width: 800px), (pointer: coarse)').matches;
  let renderer;
  try {renderer=new T.WebGLRenderer({antialias:true, powerPreference:mobile?"low-power":"default"});}
  catch {renderer=softwareRenderer(mobile?520:1050);}
  renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.25:1.65));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  view.append(renderer.domElement);
  const hemi=new T.HemisphereLight(0xf8fbff,0xab9e89,2);
  sunLight=new T.DirectionalLight(0xfff1d8,2.3);
  sunLight.position.set(-9,4,2);
  sunLight.castShadow=true;
  Object.assign(sunLight.shadow.camera,{left:-9,right:9,top:8,bottom:-8});
  sunLight.shadow.mapSize.set(mobile?512:1024,mobile?512:1024);
  sunLight.shadow.camera.far=55;sunLight.shadow.camera.updateProjectionMatrix();
  sunLight.shadow.normalBias=.025;
  scene.add(hemi,sunLight);
  const interior=new T.Group(),roof=new T.Group();
  scene.add(interior,roof);
  const mat=(color,settings={})=>new T.MeshStandardMaterial({color,roughness:.76,...settings});
  const finish=classroomFinishes(T);
  if(renderer.isWebGLRenderer){
    scene.environment=finish.reflection;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.0;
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
  const frontBoard=chalk.clone();
  for(const z of [-4.5,4.5]){
    box(interior,wall,0,1.75,z,10,3.5,.1).geometry=new T.BoxGeometry(1,1,1,16,4,1);
    box(interior,black,0,.065,z*.98,10,.13,.07);
    box(interior,frame,0,1.73,z*.975,5.95,1.46,.07);
    box(interior,z<0?frontBoard:chalk,0,1.73,z*.963,5.89,1.4,.06);
    box(interior,frame,0,.99,z*.955,5.95,.035,.12);
    box(interior,white,0,2.91,z*.88,.48,.19,.30);
    box(interior,frame,0,3.2,z*.88,.065,.53,.08);
    box(interior,black,.15,2.91,z*.84,.11,.08,.025);
  }
  box(interior,wall,5,1.75,0,.1,3.5,9).geometry=new T.BoxGeometry(1,1,1,1,4,16);
  box(interior,wall,-5,.46,0,.12,.92,9);
  const panes=[];
  const blind=mat(0xd3d2cb),column=mat(0x969698);
  for(let i=0;i<6;i++){
    const z=-3.75+i*1.5;
    panes.push(box(interior,glass,-5,2.03,z,.08,2.22,1.49));
    box(interior,white,-4.92,1.72,z,.06,.045,1.5);
    box(interior,white,-4.91,2.05,z-.74,.075,2.27,.045);
    const drop=[.62,.93,1.28,.67,.94,.52][i];
    box(interior,blind,-4.87,3.19-drop/2,z,.05,drop,1.45);
  }
  box(interior,white,-4.89,.92,0,.28,.08,9);
  box(interior,wall,-5,3.35,0,.12,.30,9);
  for(const pane of panes){
    box(interior,frame,-4.88,1.0,pane.position.z,.06,.047,1.46);
    box(interior,frame,-4.88,2.66,pane.position.z,.06,.036,1.46);
  }
  for(const z of [-3.95,.45,4.04])box(interior,column,-4.78,1.75,z,.42,3.5,.42);
  const chairs=[0xc4542c,0x98a052,0x698a95].map(c=>mat(c,{side:T.DoubleSide}));
  // Continuous molded seat and back, widening at the front and tapering at the top.
  const profile=[[.25,.47,.211],[.22,.465,.239],[.12,.443,.244],[-.09,.429,.239],[-.19,.446,.222],[-.236,.49,.212],[-.256,.565,.218],[-.28,.68,.236],[-.304,.84,.243],[-.31,.905,.236],[-.307,.923,.217]];
  const verts=[],indices=[],stride=11,layerSize=profile.length*stride;
  for(let back=0;back<2;back++)profile.forEach(([z,y,half],row)=>{
    for(let i=0;i<stride;i++){
      const u=(i-5)/5,edge=u*u,t=row/(profile.length-1);
      verts.push(u*half,y+.029*edge*(1-t)-back*.009*(1-t)-.015*edge*t,z+.05*edge*t-back*.009*t);
      if(i&&row){
        const k=verts.length/3-1;
        if(back)indices.push(k-1,k,k-stride,k-1,k-stride,k-stride-1);
        else indices.push(k-1,k-stride,k,k-1,k-stride-1,k-stride);
      }
    }
  });
  function rim(a,b){indices.push(a,b,b+layerSize,a,b+layerSize,a+layerSize);}
  for(let i=1;i<stride;i++){rim(i-1,i);rim(layerSize-i,layerSize-i-1);}
  for(let j=1;j<profile.length;j++){rim((j-1)*stride,j*stride);rim(j*stride-1,(j+1)*stride-1);}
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
      const cx=x+side+.045*Math.sin(row+col),cz=z+.66+.06*Math.cos(col+row+side);
      const swivel=new T.Group();swivel.position.set(cx,0,cz);swivel.rotation.y=.12*Math.sin(2*row+col+side);interior.add(swivel);
      const chair=mesh(swivel,shell,chairs[(row+col+(side>0?1:0))%3],0,0,0,1,1,1);chair.rotation.y=Math.PI;
      for(const dx of [-.18,.18])for(const dz of [-.18,.18])leg(cx+dx,.43,cz+dz,cx+dx*1.24,.035,cz+dz*1.3,.019);
      box(interior,frame,cx,.418,cz,.39,.026,.26);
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
  box(interior,black,-1.9,2.77,.6,1.06,.61,.07);box(interior,display,-1.9,2.77,.644,.99,.54,.018);box(interior,frame,-1.9,3.23,.6,.07,.5,.07);
  // Block sunlight at opaque walls, while admitting window light through the glass.
  interior.traverse(m=>{if(m.material===glass || m===ceiling)m.castShadow=false;});
  // A cutaway exposes the furnished classroom without looking through opaque walls.
  const west=[],east=[],north=[],south=[],overhead=[];
  for(const m of interior.children){
    if(m===floor)continue;
    const {x,y,z}=m.position;
    if(m===ceiling || (x===-1.9 && y>2.4) || (y>3.3 && Math.abs(z)<3.95))overhead.push(m);
    else if(Math.abs(x)>4.7)(x<0?west:east).push(m);
    else if(Math.abs(z)>3.86)(z<0?north:south).push(m);
  }
  box(interior,white,2.85,.76,-3.65,1.60,.055,.66);
  for(const x of [2.18,3.52])for(const z of [-3.91,-3.39])leg(x,.06,z,x,.73,z,.03);
  const laptop=box(interior,black,2.8,.805,-3.65,.38,.027,.25);
  box(interior,display,laptop.position.x,.93,-3.77,.36,.22,.02).rotation.x=-.15;
  const campus=new T.Group(),facade=new T.Group(),deck=new T.Group(),lower=new T.Group();
  scene.add(campus,facade,deck,lower);
  const block=arquitectura.block;
  arquitectura.landscape(campus);
  campus.scale.set(1.13,1,1.12);campus.position.y=-.14;
  block(campus,0,.016,.1,10.5,.12,9.5,0xcfc8b5,'masonry');
  block(facade,0,1.71,0,10,3.42,9,0xe2ddcf,'plaster');
  const windows=[];
  for(const z of [-1,1])for(let i=0;i<3;i++){
    const x=-3.25+i*3.25;
    arquitectura.glazing(facade,x,1.85,z*4.55,2.68,1.65,z<0?Math.PI:0,2,windows);
    block(facade,x,2.86,z*4.73,2.95,.085,.57,0xccc5b8,'masonry');
  }
  for(const sign of [-1,1])for(let i=0;i<3;i++)
    arquitectura.glazing(facade,sign*5.05,1.85,-2.96+i*2.96,2.42,1.73,sign*Math.PI/2,2,windows);
  block(facade,0,3.43,0,10.25,.15,9.24,0xb2aea2,'roof');
  const lowerFacade=facade.clone(true);lowerFacade.scale.y=.99;lower.add(lowerFacade);
  // Recessed entry, shaded passage and concrete piers on the lower storey.
  block(lower,2.86,1.24,4.68,1.52,2.48,.11,0x4c5657,'glass');
  block(lower,2.86,2.60,4.97,2.18,.13,1.08,0xc3baaa,'roof');
  for(const x of [1.96,3.76])block(lower,x,1.25,5.42,.09,2.5,.09,0x4e5554);
  for(const sign of [-1,1]){
    block(deck,sign*5.02,3.64,0,.13,.31,9.18,0xe1dbc9,'plaster');
    block(deck,0,3.64,sign*4.55,10.05,.31,.13,0xe1dbc9,'plaster');
  }
  const panels=[];
  let mode='cut',floors=1,angle=0,pitch=0,zoom=1,panX=0,panZ=0;
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  let width=0,height=0,pendingFrame=0;
  function render(){
    if(!pendingFrame)pendingFrame=requestAnimationFrame(()=>{
      pendingFrame=0;
      try{paint();}catch(error){console.error(error);view.dispatchEvent(new Event('room-unavailable'));}
    });
  }
  function paint(){
    const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
    if(w!==width||h!==height){renderer.setSize(w,h);width=w;height=h;}
    camera.aspect=w/h;
    const lift=(floors-1)*3.5;
    if(mode==='inside'){
      const x=clamp(2.85+panX,-4.45,4.45),z=clamp(3.86+panZ,-4.05,4.05),a=-.54+angle;
      camera.position.set(x,1.68+lift,z);camera.lookAt(x+Math.sin(a),1.59+lift+pitch,z-Math.cos(a));camera.fov=72/zoom;
    }else{
      const a=.63+angle,e=clamp((mode==='roof'?.95:.58)+pitch,.16,1.47);
      const distance=(mode==='roof'?25:24)/zoom,cy=1.65+lift*.72;
      camera.position.set(panX+distance*Math.cos(e)*Math.sin(a),cy+distance*Math.sin(e),panZ+distance*Math.cos(e)*Math.cos(a));
      camera.lookAt(panX,cy,panZ);
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(19*Math.PI/180)/Math.min(1,w/h)));
    }
    const cut=mode==='cut';
    for(const [parts,hide] of [[west,camera.position.x<0],[east,camera.position.x>=0],[north,camera.position.z<0],[south,camera.position.z>=0],[overhead,true]])
      parts.forEach(m=>m.visible=!cut||!hide);
    scene.userData.shadowRevision=shadowKey+'/'+[cut&&camera.position.x<0,cut&&camera.position.z<0].join('/');
    camera.updateProjectionMatrix();renderer.render(scene,camera);
  }
  function magnify(multiplier){zoom=clamp(zoom*multiplier,.65,2.4);render();}
  function incline(delta){pitch=clamp(pitch+delta,-.8,.9);render();}
  function reset(){angle=pitch=panX=panZ=0;zoom=1;render();}
  function pan(dx,dy){
    const a=mode==='inside'?angle-.54:angle+.63;
    const speed=(mode==='inside'?4:10)/Math.max(240,view.clientHeight)/zoom;
    panX=clamp(panX-speed*(Math.cos(a)*dx+Math.sin(a)*dy),-7,7);
    panZ=clamp(panZ+speed*(Math.sin(a)*dx-Math.cos(a)*dy),-7,7);render();
  }
  const pointers=new Map();
  view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);};
  view.onlostpointercapture=e=>pointers.delete(e.pointerId);
  view.onpointermove=e=>{
    const old=pointers.get(e.pointerId);if(!old)return;
    const next=[e.clientX,e.clientY],other=[...pointers.entries()].find(([id])=>id!==e.pointerId)?.[1];
    pointers.set(e.pointerId,next);
    const dx=next[0]-old[0],dy=next[1]-old[1];
    if(other){
      const dist=p=>Math.hypot(p[0]-other[0],p[1]-other[1]);
      if(dist(old)>2)magnify(dist(next)/dist(old));
      pan(dx*.5,dy*.5);
    }else if(e.shiftKey||e.buttons===2)pan(dx,dy);
    else{angle-=dx*.005;incline(dy*.004);}
  };
  view.oncontextmenu=e=>e.preventDefault();
  view.onwheel=e=>{e.preventDefault();magnify(Math.exp(-clamp(e.deltaY,-160,160)*.0015));};
  let shadowKey='';
  const outside=new Image();
  outside.onload=()=>{
    const tile=document.createElement('canvas');tile.width=outside.width;tile.height=outside.height;
    tile.getContext('2d').drawImage(outside,0,0);
    glass.color.set(0xffffff);glass.map=new T.CanvasTexture(tile);glass.map.colorSpace=T.SRGBColorSpace;
    glass.needsUpdate=true;
    // Each window reveals a different portion of the same exterior panorama.
    panes.forEach((pane,i)=>{
      const crop=document.createElement('canvas');crop.width=192;crop.height=256;
      const segment=outside.width/3;
      crop.getContext('2d').drawImage(outside,(5-i)*(outside.width-segment)/5,0,segment,outside.height,0,0,192,256);
      const material=glass.clone();material.map=new T.CanvasTexture(crop);material.map.colorSpace=T.SRGBColorSpace;
      pane.material=material;
    });
    render();
  };
  window.addEventListener('studio-material',()=>{render();});
  outside.src='assets/vista-ventana.webp';
  renderer.domElement.addEventListener('webglcontextlost',()=>view.dispatchEvent(new Event('room-unavailable')));
  if(window.ResizeObserver)new ResizeObserver(render).observe(view);
  else window.addEventListener('resize',render);
  return {turn(d){angle+=d;render();},reset,magnify,incline,
    roofPoint(clientX,clientY){
      const r=view.getBoundingClientRect(),ray=new T.Raycaster();
      ray.setFromCamera({x:2*(clientX-r.left)/r.width-1,y:1-2*(clientY-r.top)/r.height},camera);
      const roofY=3.5*floors,pt=new T.Vector3();
      return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-roofY),pt)?[pt.x,pt.z]:null;
    },
    update(nextMode,levels,positions,active,normal,light){
      mode=nextMode;floors=levels;
      const lift=(levels-1)*3.5,day=light.g/1000;
      interior.position.y=facade.position.y=deck.position.y=lift;
      interior.visible=mode!=='roof';facade.visible=deck.visible=mode==='roof';
      campus.visible=mode!=='inside';lower.visible=levels===2 && campus.visible;
      roof.visible=mode==='roof';equipment.visible=active[2];
      while(panels.length<positions.length)panels.push(arquitectura.panel(roof));
      panels.forEach(({mount,face},i)=>{
        mount.visible=i<positions.length;if(!mount.visible)return;
        mount.position.set(positions[i][0],4.20+lift,positions[i][1]);
        face.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3().copy(normal));
      });
      led.emissive.set(active[0]?0xfff0c8:0x000000);
      frontBoard.map=active[1]?finish.projection:finish.board;frontBoard.emissive.set(active[1]?0x132128:0);display.emissive.set(active[2]?0x184766:0);
      scene.userData.classroomLighting=mode!=='roof';
      scene.userData.roomFill=.26+day*.46+(active[0]?.22:0);
      hemi.intensity=.42+day*1.15+(active[0]&&mode!=='roof'?.7:0);
      sunLight.position.copy(light.direction).multiplyScalar(17);
      sunLight.target.position.y=lift;scene.add(sunLight.target);
      sunLight.position.y+=lift;
      sunLight.intensity=day*2.6;sunLight.color.set(light.altitude<30?0xffd1a0:0xfff0d5);
      scene.background.set(day?0x22343e:0x101b29);
      shadowKey=JSON.stringify([mode,levels,positions,normal,light.minute,day,...active]);render();
    }
  };
}
