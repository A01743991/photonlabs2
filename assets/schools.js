'use strict';
(() => {
  const el=id=>document.getElementById(id);
  const devices=[['Luminarias de plafón',12,36],['Proyector',1,250],['Computadoras portátiles',12,65],['Climatización de casete',1,1600]];
  const loads=devices.map(([name,count,power])=>{
    const label=document.createElement('label'),input=document.createElement('input');
    label.innerHTML='<span>'+name+'<small>'+count+' × '+power+' W de referencia</small></span>';
    input.type='checkbox';input.setAttribute('role','switch');label.append(input);el('switches').append(label);
    return {input,watts:count*power};
  });
  const dailyHours=el('daily-hours');
  const schedule=devices.map(([name,count,power],index)=>{
    const label=document.createElement('label');
    const caption=document.createElement('span');
    caption.textContent=name+' · '+count+' × '+power+' W · h/día';
    const input=document.createElement('input');
    Object.assign(input,{type:'number',min:'0',max:'24',step:'any',value:[5,2,3,4][index]});
    label.append(caption,input);
    dailyHours.append(label);
    return {input,watts:count*power};
  });
  function updateDaily(){
    const totals=schedule.map(({input,watts})=>{
      const valid=input.value!==''&&input.validity.valid;
      input.setAttribute('aria-invalid',String(!valid));
      return valid?input.valueAsNumber*watts:NaN;
    });
    const daily=totals.reduce((sum,wh)=>sum+wh,0)/1000;
    const peak=schedule.reduce((sum,device,i)=>sum+(totals[i]>0?device.watts:0),0);
    const format=new Intl.NumberFormat('es-MX',{maximumFractionDigits:3});
    el('daily-total').textContent=Number.isFinite(daily)
      ? format.format(daily)+' kWh al día · Hasta '+format.format(peak)+' W si coinciden todos los equipos programados.'
      : 'Escribe un tiempo de 0 a 24 horas para cada equipo.';
  }
  dailyHours.addEventListener('input',updateDaily);
  updateDaily();
  const view=el('room');
  let model=null;
  function showPlan(){
    model=null;
    view.querySelector('canvas')?.remove();
    el('room-plan').style.display='block';
    el('room-state').textContent='Vista de planta. Puedes alternar aula y azotea y ajustar todos los equipos.';
    for(const id of ['rotate-left','rotate-right','reset-view']) el(id).disabled=true;
    update();
  }
  view.addEventListener('room-unavailable',showPlan);
  const watts=n=>Math.round(n).toLocaleString('es-MX')+' W';
  let roof=false;
  function update(){
    const n=el('modules').valueAsNumber;
    const valid=Number.isInteger(n)&&n>=1&&n<=24;
    const h=Number(el('hour').value),sun=Math.max(0,Math.cos((h-13)*Math.PI/12));
    const light=Number(el('light').value)*sun;
    const orientation=el('orientation').value;
    const incidence=orientation==='down'?0:orientation==='up'?sun:1;
    const perPanel=Number(el('wp').value)*.8*light*incidence;
    const supply=valid?Math.min(3000,n*perPanel):null;
    const {used}=applyLoadLimit(supply,loads,el('school-warning'));
    el('generated').textContent=valid?watts(supply):'—';el('load').textContent=watts(used);
    el('net').textContent=valid?watts(supply-used):'—';
    el('clock').textContent=h+' h';el('modules').setAttribute('aria-invalid',String(!valid));
    let advice='Activa los equipos que usarías durante la clase. Deja margen para variaciones de luz y revisa la potencia de arranque de la climatización.';
    if(!valid) advice='Introduce entre 1 y 24 paneles.';
    else if(!perPanel) advice='La configuración actual genera 0 W. Revisa el horario y la orientación. Para usar el aula de noche se necesita red o almacenamiento.';
    else if(used>2700) advice='La demanda supera el margen del inversor de 3 kW. Reduce las cargas simultáneas o revisa la capacidad del inversor.';
    else if(used) advice='Para sostener '+watts(used)+' con esta luz y la reserva del 10 %, el cálculo da '+Math.ceil(used/(perPanel*.9))+' paneles en total. Confirma espacio útil, sombras y horas de uso antes de comprar.';
    el('advice').textContent=advice;
    const tilt=orientation==='optimal'?Math.acos(sun):orientation==='down'?Math.PI:0;
    if(model) model.update(valid?n:0,loads.map(d=>d.input.checked),tilt,light);
    else {
      el('plan-interior').style.display=roof?'none':'';
      el('plan-roof').style.display=roof?'':'none';
      el('plan-title').textContent=roof?'Azotea · '+(valid?n:'—')+' paneles':'Vista de planta · aula';
      el('plan-panels').innerHTML=Array.from({length:valid?n:0},(_,i)=>
        '<rect x="'+(55+i%6*65)+'" y="'+(32+Math.floor(i/6)*55)+'" width="55" height="43" fill="#244c74" stroke="#dce6ee"/>').join('');
    }
  }
  document.querySelector('aside.school-controls').addEventListener('input',update);
  el('roof-view').onclick=()=>{roof=!roof;el('roof-view').setAttribute('aria-pressed',String(roof));el('roof-view').textContent=roof?'Ver interior':'Ver azotea';model?.roof(roof);update();};
  el('rotate-left').onclick=()=>model?.turn(-.20);el('rotate-right').onclick=()=>model?.turn(.20);
  el('reset-view').onclick=()=>model?.reset();
  view.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();model?.turn(e.key==='ArrowLeft'?-.2:.2);}};
  update();
  async function loadViewer(){
    const load=src=>new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.onload=resolve;script.onerror=reject;script.src=src;document.head.append(script);
    });
    try {
      await Promise.all(['assets/three.min.js','assets/visor-canvas.js?v=studio3','assets/aula-acabados.js','assets/aula-3d.js?v=studio3'].map(load));
      await load('assets/arquitectura.js');
      model=classroom(view);
      model.roof(roof);
      update();
      requestAnimationFrame(()=>{
        if(!model)return;
        el('room-plan').style.display='none';
        el('room-state').textContent='';
        for(const id of ['rotate-left','rotate-right','reset-view']) el(id).disabled=false;
      });
    } catch(error){console.error(error);showPlan();}
  }
  loadViewer();
})();
