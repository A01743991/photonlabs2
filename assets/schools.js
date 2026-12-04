'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const canvas = byId('room');
  const ctx = canvas.getContext('2d');
  const devices = [
    {name:'Focos LED', count:12, watts:18},
    {name:'Proyector', count:1, watts:250},
    {name:'Computadoras portátiles', count:12, watts:65},
    {name:'Ventiladores', count:4, watts:60}
  ];
  const switches = devices.map(device => {
    const label = document.createElement('label');
    label.innerHTML = '<span>' + device.name + '<small>' + device.count + ' × ' + device.watts + ' W</small></span>';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('role','switch');
    label.append(input);
    byId('switches').append(label);
    return input;
  });
  const defaultAngle = -.58;
  let angle = defaultAngle;
  let roofView = false;
  const format = value => value.toLocaleString('es-MX',{maximumFractionDigits:1}) + ' W';

  function draw(modules) {
    if (!ctx) return;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const ratio = Math.min(2,window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const scale = Math.min(width / 16,height / 11);
    const sin = Math.sin(angle), cos = Math.cos(angle);
    const faces = [];
    let layer = 0;
    function point(x,y,z) {
      const depth = sin*x + cos*z;
      return [width/2 + scale*(cos*x - sin*z), height*.62 + scale*(.49*depth-.87*y), .87*depth+.49*y];
    }
    // Sort visible faces by depth for an orthographic cutaway.
    function box(x,y,z,w,h,d,color) {
      const vertices = [[0,0,0],[1,0,0],[1,0,1],[0,0,1],[0,1,0],[1,1,0],[1,1,1],[0,1,1]]
        .map(([i,j,k])=>point(x+i*w,y+j*h,z+k*d));
      const sides = [[[4,5,6,7],1],[sin>0?[1,2,6,5]:[0,3,7,4],.78],[cos>0?[3,2,6,7]:[0,1,5,4],.88]];
      for (const [indices,shade] of sides) {
        const pts = indices.map(i=>vertices[i]);
        const rgb = [16,8,0].map(shift=>Math.round(((color>>shift)&255)*shade));
        faces.push({pts,layer,depth:pts.reduce((sum,p)=>sum+p[2],0)/4,fill:'rgb('+rgb.join(',')+')'});
      }
    }
    // Place the open sides toward the viewer so the desks remain visible.
    const wallZ = cos>=0 ? -3.5 : 3.45;
    const wallX = sin>=0 ? -5 : 4.95;
    box(-5,-.18,-3.5,10,.18,7,0xb89874);
    box(-5,0,wallZ,10,3.1,.06,0xd4dedb);
    box(wallX,0,-3.5,.06,3.1,7,0xb9cccd);
    const front = wallZ<0 ? wallZ+.08 : wallZ-.12;
    box(-2.1,1,front,4.2,1.65,.08,switches[1].checked?0xa0dfff:0x39544f);
    for(let i=0;i<12;i++){
      const x=-3.9+(i%4)*2.15, z=-1.8+Math.floor(i/4)*1.8;
      box(x,.7,z,1.5,.12,.75,0xd8ab74);
      for(const leg of [0,1.35]) box(x+leg,0,z+.15,.12,.7,.42,0x536572);
      box(x+.44,.35,z+.93,.58,.12,.5,0x326e87);
      box(x+.62,0,z+1.1,.19,.35,.18,0x52636d);
      box(x+.44,.45,z+1.35,.58,.45,.1,0x397e99);
      box(x+.45,.82,z+.14,.58,.07,.38,0x475668);
      box(x+.45,.87,z+.14,.58,.34,.04,switches[2].checked?0x62c6ef:0x303846);
      box(x+.2,2.98,z,1.1,.08,.22,switches[0].checked?0xffeb96:0xb1bbbe);
    }
    box(-.28,2.55,-.2,.56,.28,.4,0x354957);
    for (const x of [-2.5,2.5]) for(const z of [-1.7,1.7]){
      box(x-.5,2.78,z,.98,.08,.11,switches[3].checked?0x49ae94:0x647783);
      box(x,2.78,z-.47,.1,.08,.96,0x647783);
    }
    if (roofView) {
      layer = 1;
      box(-5,3.1,-3.5,10,.16,7,0xcaced1);
      layer = 2;
      for (let i=0; i<(modules??0); i++) {
        const x=-4.7+(i%6)*1.58, z=-3.15+Math.floor(i/6)*1.6;
        layer = 2;
        box(x,3.27,z,1.43,.08,1.42,0x8595a3);
        layer = 3;
        for (const dx of [.04,.73]) {
          for (const dz of [.04,.50,.96]) {
            box(x+dx,3.35,z+dz,.65,.02,.42,0x365e92);
          }
        }
      }
    }
    for(const face of faces.sort((a,b)=>a.layer-b.layer || a.depth-b.depth)){
      ctx.beginPath();face.pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
      ctx.fillStyle=face.fill;ctx.fill();ctx.strokeStyle='rgba(12,34,50,.16)';ctx.lineWidth=.6;ctx.stroke();
    }
    ctx.fillStyle='#eaf0f7';ctx.font='bold 14px system-ui';ctx.fillText('Azotea · '+(modules??'—')+' paneles',16,24);
    const cell=Math.min(24,(width-32)/24);
    for(let i=0;i<(modules??0);i++){
      const left=16+i*cell;ctx.fillStyle='#639bd2';ctx.fillRect(left,34,cell-2,15);
      ctx.fillStyle='#234b78';ctx.fillRect(left+2,36,(cell-6)/2,11);ctx.fillRect(left+cell/2,36,(cell-6)/2,11);
    }
  }
  function update(){
    const input=byId('modules');
    const n=input.valueAsNumber;
    const valid=Number.isInteger(n)&&n>=1&&n<=24;
    const unit=360*.8*Number(byId('light').value);
    const supply=Math.min(3000,n*unit);
    const load=devices.reduce((sum,d,i)=>sum+(switches[i].checked?d.count*d.watts:0),0);
    byId('generated').textContent=valid?format(supply):'—';
    byId('load').textContent=format(load);
    byId('net').textContent=valid?format(supply-load):'—';
    input.setAttribute('aria-invalid',String(!valid));
    let advice='Activa los equipos que usarías al mismo tiempo para estimar cuántos paneles requieren.';
    if(!valid) advice='Introduce una cantidad entera entre 1 y 24 paneles.';
    else if(load && !unit) advice='Por la noche la generación es cero. Prevé red o batería para sostener '+format(load)+' y define cuántas horas durará la clase.';
    else if(load){
      const required=Math.ceil(load/unit);
      advice='Con esta luz, la carga de '+format(load)+' requiere aproximadamente '+required+' paneles en total. ';
      advice+=supply<load?'Faltan '+format(load-supply)+'. Reduce equipos simultáneos o complementa con la red.':'El conjunto cubre la demanda de marcha en este instante. Revisa el arranque de los ventiladores si los utilizas.';
    }
    byId('advice').textContent=advice;
    draw(valid?n:null);
  }
  document.querySelector('.school-controls').addEventListener('input',update);
  function turn(delta){angle+=delta;update();}
  byId('roof-view').onclick=()=>{
    roofView=!roofView;
    byId('roof-view').setAttribute('aria-pressed',String(roofView));
    byId('roof-view').textContent=roofView?'Ver interior':'Ver azotea';
    update();
  };
  byId('rotate-left').onclick=()=>turn(-.2);
  byId('rotate-right').onclick=()=>turn(.2);
  byId('reset-view').onclick=()=>{angle=defaultAngle;update();};
  let drag=null;
  canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(drag!==null){turn((e.clientX-drag)*.009);drag=e.clientX;}};
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowLeft'?-.2:.2);}};
  new ResizeObserver(update).observe(canvas);
  update();
})();
