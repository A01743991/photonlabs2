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
  const view=el('room'), model=classroom(view);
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
    model.update(valid?n:0,loads.map(d=>d.input.checked),tilt,light);
  }
  document.querySelector('.school-controls').addEventListener('input',update);
  el('roof-view').onclick=()=>{roof=!roof;el('roof-view').setAttribute('aria-pressed',String(roof));el('roof-view').textContent=roof?'Ver interior':'Ver azotea';model.roof(roof);update();};
  el('rotate-left').onclick=()=>model.turn(-.20);el('rotate-right').onclick=()=>model.turn(.20);
  el('reset-view').onclick=model.reset;
  view.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();model.turn(e.key==='ArrowLeft'?-.2:.2);}};
  update();
})();
