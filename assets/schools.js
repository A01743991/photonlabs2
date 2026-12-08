'use strict';
setupPanelMenu(true);
(() => {
  const el=id=>document.getElementById(id);
  const devices=[['Luminarias de plafón',12,36],['Proyector',1,250],['Computadoras portátiles',12,45],['Climatización de casete',1,1100]];
  const state={time:'noon',orientation:'fixed',floors:1};
  const read=id=>el(id).validity.valid ? el(id).valueAsNumber : NaN;
  const selected=()=>solarCatalog[Number(el('panel').value)];
  const panelWatts=()=>selected().p ?? read('base-watts');
  const loads=devices.map(([name,count,power],i)=>{
    const card=document.createElement('div');
    card.className='device';
    card.innerHTML='<span class="icon" aria-hidden="true">'+['💡','📽️','💻','❄️'][i]+'</span><label><input type="checkbox" role="switch">'+name+'</label><details><summary>Editar potencia del equipo</summary><label>W por unidad<input type="number" min="1" max="20000" step="any" value="'+power+'"></label></details><small>'+count+' unidades</small><span class="status"></span>';
    el('switches').append(card);
    const field=card.querySelector('[type=number]');
    return {input:card.querySelector('[type=checkbox]'),status:card.querySelector('.status'),get watts(){return field.validity.valid ? count*field.valueAsNumber : NaN;}};
  });
  const dailyHours=el('daily-hours');
  const schedule=devices.map(([name,count,power],index)=>{
    const label=document.createElement('label');
    const caption=document.createElement('span');
    caption.textContent=name+' · '+count+' × '+power+' W · h/día';
    const input=document.createElement('input');
    Object.assign(input,{type:'number',min:'0',max:'24',step:'any',value:[5,2,3,2][index]});
    label.append(caption,input);
    dailyHours.append(label);
    return {input,caption,get watts(){return loads[index].watts;}};
  });
  const formatValue = (value, digits=2) => value.toLocaleString('es-MX',{maximumFractionDigits:digits});
  const money = value => '$'+formatValue(value,0)+' MXN';
  let quoteRows=[];
  function updateStudy(daily,peak){
    const hsp=read('hsp'), count=read('modules'), series=read('series');
    const targetHours=read('backup'), essential=read('essential');
    const days=read('days-used'), fraction=read('coincidence')/100;
    const rate=read('rate'), extras=read('extras'), wp=panelWatts();
    const production=count*wp/1000*hsp*(read('factor')/100);
    const panelTarget=Math.ceil(daily/(wp/1000*hsp*(read('factor')/100)));
    const panel=selected(),commercial=Boolean(panel.price);
    const branches=count/series;
    const even=Number.isInteger(branches);
    const validArray=Number.isFinite(count+series+hsp+daily+production+panelTarget);
    const vmp=series*panel.v, voc=series*panel.voc;
    const coldVoc=voc*(1+(panel.beta??.0035)*25); // Example minimum cell temperature of 0 °C.
    const imp=branches*panel.i/1000, isc=branches*panel.isc;
    const faults=[];
    if(!even) faults.push('Reparte todos los paneles en ramas de igual longitud.');
    if(even && commercial){
      if(branches!==1) faults.push('La ficha del Growatt indica una sola rama para su entrada FV.');
      if(vmp<150 || vmp>250) faults.push('Vmp fuera de la ventana de 150–250 V.');
      if(coldVoc>=250) faults.push('Voc estimado a 0 °C alcanza o supera 250 V.');
      if(imp>18 || isc>18) faults.push('La corriente del arreglo excede el criterio conservador de 18 A.');
      if(count*wp>4000) faults.push('La entrada supera 4 kWp.');
    }
    const arrangement=even && commercial
      ? series+' paneles en serie por rama · '+branches+(branches===1?' rama. ':' ramas en paralelo. ')+formatValue(vmp)+' Vmp, '+formatValue(imp)+' A, '+formatValue(voc)+' Voc ('+formatValue(coldVoc)+' V a 0 °C) y '+formatValue(isc)+' A de cortocircuito.'+(panel.beta?'':' Corrección térmica ilustrativa de −0.35 %/°C. Confirma el coeficiente de placa.')
      : 'Para verificar voltajes y corrientes, selecciona un panel con ficha y usa ramas iguales.';
    el('array-report').textContent=validArray
      ? 'Objetivo diario: '+formatValue(daily)+' kWh. El mínimo teórico antes de ajustar por aprovechamiento es de '+panelTarget+' paneles con '+hsp+' HSP y '+(100-read('factor'))+' % de pérdidas. Tu azotea tiene '+count+' ('+formatValue(count*wp/1000)+' kWp), con '+formatValue(production)+' kWh/día teóricos. '+(Number.isFinite(fraction)?'Con el aprovechamiento indicado quedan '+formatValue(production*fraction)+' kWh/día para una demanda de '+formatValue(daily)+' kWh/día. ':'')+arrangement
      : 'Revisa el horario, las horas solares y la cantidad de paneles.';
    const compatible=validArray && commercial && !faults.length;
    el('electrical').classList.toggle('attention',!compatible || peak>3000);
    const summary=compatible?'El arreglo pasa los límites FV evaluados.':faults.join(' ') || 'Faltan datos del arreglo comercial.';
    const demand=Number.isFinite(daily)?' Demanda simultánea programada: '+formatValue(peak)+' W. '+(peak>3000?'Supera los 3,000 W de salida. Escalona cargas, especialmente la climatización.':'Dentro de los 3,000 W continuos. Revisa picos de arranque.'):'';
    el('electrical').textContent=summary+demand;
    const modules=Math.max(2,Math.ceil(essential*targetHours/(4560*.9)));
    const validBank=Number.isFinite(modules) && modules<=16;
    el('storage').textContent=validBank
      ? 'Para '+formatValue(essential)+' W durante '+formatValue(targetHours)+' h: 1 en serie × '+modules+' baterías en paralelo, 48 V y '+modules*100+' Ah. Capacidad nominal '+formatValue(modules*4.8)+' kWh; disponible en CA '+formatValue(modules*4.56*.9)+' kWh. Autonomía aproximada '+formatValue(modules*4560*.9/essential)+' h desde carga completa, sin aporte solar. Se suponen 90 % de eficiencia y al menos 200 Ah según el manual del inversor.'
      : 'Revisa los datos del respaldo. Este escenario admite hasta 16 módulos en paralelo.';
    const panelCost=Math.ceil(count/(panel.pack||1))*panel.price;
    const investment=panelCost+13250+modules*37202+extras;
    quoteRows=compatible && validBank && Number.isFinite(investment)?[
      ['Partida','Cantidad','Importe estimado'],
      [panel.name,Math.ceil(count/(panel.pack||1))+(panel.pack?' kits':' módulos'),money(panelCost)],
      ['Growatt SPF 3000TL LVM-ES','1 inversor',money(13250)],
      ['Pylontech US5000',modules+' baterías',money(modules*37202)],
      ['Instalación, protecciones y accesorios','1 lote',money(extras)],
      ['Inversión inicial','',money(investment)]
    ]:[];
    const consumed=Number.isFinite(daily+days)?daily*days:NaN;
    const avoided=Math.min(daily,production*fraction)*days;
    const saving=avoided*rate;
    const eligible=compatible && validBank && peak<=3000 && Number.isFinite(investment+saving);
    el('finance').textContent=eligible
      ? 'Inversión inicial '+money(investment)+' (paneles '+money(panelCost)+', inversor '+money(13250)+', baterías '+money(modules*37202)+' e instalación '+money(extras)+'). Energía de red evitada: '+formatValue(avoided)+' kWh/año. Ahorro: '+money(saving)+'/año. '+(saving>0?'Recuperación simple: '+formatValue(investment/saving,1)+' años.':'Sin recuperación con ahorro cero.')+' Supone uso escalonado dentro del límite, sin pago por excedentes, cargos fijos, mantenimiento ni reposiciones.'
      : peak>3000?'La demanda simultánea supera 3,000 W. Ajusta las cargas programadas antes de cotizar este inversor.':'Para cotizar, usa un arreglo comercial válido y completa los datos de respaldo, calendario, tarifa e instalación.';
    if(!eligible) quoteRows=[];
    return {daily,production,consumed,avoided,eligible,investment,modules,compatible};
  }
  function updateDaily(){
    const totals=schedule.map(({input,watts,caption},i)=>{
      caption.textContent=devices[i][0]+' · '+devices[i][1]+' × '+(Number.isFinite(watts)?formatValue(watts/devices[i][1]):'—')+' W · h/día';
      const valid=input.value!==''&&input.validity.valid;
      input.setAttribute('aria-invalid',String(!valid));
      return valid?input.valueAsNumber*watts:NaN;
    });
    const daily=totals.reduce((sum,wh)=>sum+wh,0)/1000;
    const peak=schedule.reduce((sum,device,i)=>sum+(totals[i]>0?device.watts:0),0);
    const format=new Intl.NumberFormat('es-MX',{maximumFractionDigits:3});
    const study=updateStudy(daily,peak);
    el('daily-total').textContent=Number.isFinite(daily)
      ? format.format(daily)+' kWh al día · Hasta '+format.format(peak)+' W si coinciden todos los equipos programados.'
      : 'Revisa la potencia de cada equipo y usa tiempos de 0 a 24 horas.';
    return {...study,totals};
  }
  function schoolReport(){
    const study=updateDaily();
    const panel=selected();
    const shown=(value,unit)=>Number.isFinite(value)?formatValue(value,3)+unit:'Sin dato válido';
    const catalogLinks=[...el('proyecto').querySelectorAll('li a')];
    if(selected().slug)catalogLinks.unshift(el('panel-product'));
    const nombre=el('report-name').value.trim(), matricula=el('report-id').value.trim();
    const responsable=[nombre,matricula].filter(Boolean).join(' · ');
    return prepararReporte('Cotización solar del aula',[
      {title:'Resumen ejecutivo',text:study.eligible
        ? 'Se propone un sistema para abastecer parte del consumo del aula y dar respaldo a las cargas esenciales: '+read('modules')+' paneles, un inversor Growatt y '+study.modules+' baterías Pylontech. En este escenario se estima evitar '+shown(study.avoided,' kWh de red al año')+' con una inversión de '+money(study.investment)+'.'
        : 'El caso necesita ajustes antes de emitir una propuesta económica. Consulta las observaciones del arreglo, del respaldo y del presupuesto.'},
      {title:'Caso de estudio',text:'Tec de Monterrey, Campus Sinaloa. Escenario académico de 24 estudiantes con laptops compartidas. Jornada de referencia de 08:00 a 13:00. Cantidades y consumos supuestos.'},
      {title:'Inventario y consumo programado',rows:[['Equipo','Cantidad','W por unidad','h/día','kWh/día'],...schedule.map((d,i)=>[devices[i][0],devices[i][1],shown(d.watts/devices[i][1],''),d.input.value || 'Sin dato',shown(study.totals[i]/1000,'')])],text:el('daily-total').textContent},
      {title:'Consumo diario por equipo',chart:Number.isFinite(study.daily)?{unit:'kWh',values:study.totals.map((wh,i)=>[devices[i][0],wh/1000])}:null},
      {title:'Sistema fotovoltaico evaluado',page:true,text:panel.name+' · '+shown(panelWatts(),' Wp por módulo')+'. '+el('array-report').textContent},
      {title:'Especificaciones de los componentes',rows:[
        ['Componente','Datos de referencia'],
        [panel.name,panel.price?panelWatts()+' Wp · '+panel.v+' Vmp · '+panel.i/1000+' A Imp · '+panel.voc+' Voc · '+panel.isc+' A Isc':'Panel didáctico de potencia editable. Sin ficha comercial validada.'],
        ['Growatt SPF 3000TL LVM-ES','3 kW continuos · 120 V CA · banco de 48 V CC · hasta 4 kWp FV · 250 V de circuito abierto máximo · una entrada de una rama.'],
        ['Pylontech US5000','LFP · 48 V y 100 Ah por unidad · 4.8 kWh nominales y 4.56 kWh útiles por módulo.']
      ]},
      {title:'Inversor Growatt SPF 3000TL LVM-ES',text:el('electrical').textContent},
      {title:'Banco Pylontech US5000 y respaldo',text:el('storage').textContent},
      {title:'Presupuesto y ahorro anual',page:true,text:el('finance').textContent,rows:quoteRows.length?quoteRows:null},
      {title:'Consumo anual y energía estimada',chart:study.eligible?{unit:'kWh/año',values:[
        ['Consumo del aula',study.consumed],['Energía de red evitada',study.avoided],['Consumo restante de red',Math.max(0,study.consumed-study.avoided)]
      ]}:null},
      {title:'Supuestos económicos',rows:[['Concepto','Valor utilizado'],['Días de clase al año',shown(read('days-used'),'')],['Generación aprovechable en horario escolar',shown(read('coincidence'),' %')],['Tarifa variable',shown(read('rate'),' MXN/kWh')],['Instalación y accesorios',shown(read('extras'),' MXN')]]},
      {title:'Supuestos y limitaciones',page:true,text:'La energía diaria y la potencia instantánea se evalúan por separado. La autonomía parte de baterías cargadas. El ahorro depende del horario, la tarifa y la energía efectivamente aprovechada. Confirma arranque, tensión de las cargas, sombras, protecciones, precios y garantía antes de instalar.'},
      {title:'Anexo de cálculo',text:'Consumo = cantidad × W × horas ÷ 1,000. Producción diaria = kWp × horas solares pico × factor de rendimiento. Energía evitada = mín(consumo diario, producción diaria aprovechable) × días de clase. Recuperación simple = inversión ÷ ahorro anual.'},
      {title:'Referencias técnicas y comerciales',links:catalogLinks}
    ],responsable);
  }
  window.addEventListener('beforeprint',schoolReport);
  activarDescargaReporte(el('print-study'),schoolReport,'Photon-Labs-Aula.pdf');
  const {daylight,panelNormal,solar,drawAnalysis}=solarStudio(el,state,formatValue,()=>Number(el('light').value));
  const view=el('room');
  let model=null, mode='cut', placing=false;
  function showPlan(){
    model=null;
    view.querySelector('canvas')?.remove();
    el('room-plan').style.display='block';
    el('room-state').textContent='Vista de planta. Los controles solares siguen disponibles.';
    for(const id of ['rotate-left','rotate-right','reset-view','zoom-in','zoom-out']) el(id).disabled=true;
    update();
  }
  view.addEventListener('room-unavailable',showPlan);
  const watts=n=>Number.isFinite(n)?formatValue(n)+' W':'—';
  function layout(n){
    const cols=Math.min(6,Math.ceil(Math.sqrt(n*1.35))),rows=Math.ceil(n/cols);
    const freeX=Math.max(0,4.9-((cols-1)*1.5+1.72)/2);
    const freeZ=Math.max(0,4.4-((rows-1)*1.86+1.72)/2);
    const x=read('offset-x')/100*freeX,z=read('offset-z')/100*freeZ;
    return {freeX,freeZ,positions:Array.from({length:n},(_,i)=>{
      const row=Math.floor(i/cols),inRow=Math.min(cols,n-row*cols);
      return [x+(i%cols-(inRow-1)/2)*1.5,z+(row-(rows-1)/2)*1.86];
    })};
  }
  function update(){
    const n=read('modules'),p=panelWatts(),inv=read('inverter'),factor=read('factor')/100;
    const m=selected(),light=daylight(),normal=panelNormal(light);
    const result=Number.isFinite(n+p+factor+inv)?solar(p,n,light,factor,inv):null;
    const {used}=applyLoadLimit(result?.power,loads,el('school-warning'));
    const demand=loads.some(l=>l.input.checked&&!Number.isFinite(l.watts))?NaN:used;
    loads.forEach(load=>load.status.textContent=load.input.checked?'Encendido · '+watts(load.watts):load.input.disabled?'Encendido bloqueado':'Disponible · '+watts(load.watts));
    el('generated').textContent=watts(result?.power);el('load').textContent=watts(demand);
    el('net').textContent=watts(result?result.power-demand:NaN);
    el('base-input').hidden=!!m.p;
    el('specs').textContent=m.p?m.p+' Wp · '+m.v+' Vmp · '+formatValue(m.i)+' mA. '+(m.p===550?'JA Solar JAM72S30-550/MR. Ficha y precio en el estudio de abajo.':m.name):'Panel experimental · potencia inicial supuesta de 100 W, editable.';
    el('fit').textContent=m.p && Number.isFinite(n)?formatValue(n*m.w*m.h)+' m² de módulos · '+(n*m.w*m.h>63?'Supera los 63 m² de referencia.':'Dentro de los 63 m² de referencia.')+' Azotea de 90 m² con 30 % reservado. Montaje ilustrativo.':'Dimensiones o cantidad pendientes.';
    el('module-reading').textContent=result&&m.v?m.v+' Vmp por módulo · '+formatValue(result.dc/n/m.v*1000)+' mA equivalentes en este escenario.':'Selecciona un panel con ficha para ver sus valores.';
    el('tilt-controls').hidden=state.orientation!=='fixed';el('tilt-value').textContent=read('tilt')+'°';
    el('orientation-note').textContent=({fixed:'La cara activa mira al sur del modelo.',up:'Cara activa horizontal hacia el cielo.',down:'Cara activa hacia el suelo.',optimal:'Seguimiento ideal del sol · '+formatValue(90-light.altitude)+'° de inclinación.'})[state.orientation];
    const clock=String(Math.floor(light.minute/60)).padStart(2,'0')+':'+String(light.minute%60).padStart(2,'0');
    el('hour-readout').textContent=state.time==='night'?'Noche':clock;
    el('solar-hour').setAttribute('aria-valuetext',el('hour-readout').textContent);
    el('sun-note').textContent=light.g?formatValue(light.altitude)+'° de altura solar · '+formatValue(light.g)+' W/m² de irradiancia simulada.':'Sin luz solar directa.';
    el('advice').textContent=!result?'Completa una potencia, cantidad y límites válidos.':result.power===0?'Sin potencia solar disponible en esta posición y horario. Revisa orientación o respaldo.':used>result.power*.9?'Reduce las cargas encendidas para recuperar la reserva operativa del 10 %.':'Potencia disponible para nuevas cargas con reserva del 10 %: '+watts(Math.max(0,result.power*.9-used))+'. Verifica el arranque de la climatización.';
    drawAnalysis(result,p,n,factor,inv,Number.isFinite(demand)?demand:null,light);
    const arrangement=layout(Number.isFinite(n)?n:1);
    if(!Number.isFinite(n)) arrangement.positions=[];
    if(model) model.update(mode,state.floors,arrangement.positions,loads.map(d=>d.input.checked),normal,light);
    else {
      el('plan-interior').style.display=mode==='roof'?'none':'';
      el('plan-roof').style.display=mode==='roof'?'':'none';
      el('plan-title').textContent=mode==='roof'?'Azotea · '+(Number.isFinite(n)?n:'—')+' paneles':'Vista de planta · aula';
      el('plan-panels').innerHTML=arrangement.positions.map(([x,z])=>'<rect x="'+(250+x*43-23)+'" y="'+(155+z*31-21)+'" width="46" height="42" fill="#244c74" stroke="#dce6ee"/>').join('');
    }
    updateDaily();
  }
  function pickMode(next){
    mode=next;place(false);
    for(const [id,value] of [['cut-view','cut'],['interior-view','inside'],['roof-view','roof']]) el(id).setAttribute('aria-pressed',String(value===mode));
    model?.reset();update();
  }
  function place(active){
    placing=active;view.classList.toggle('placing',active);
    el('place-array').setAttribute('aria-pressed',String(active));
    el('place-array').textContent=active?'Cancelar colocación':'Elegir punto en la azotea';
    el('placement-help').textContent=active?'Toca la superficie del techo para centrar el arreglo.':'Elige un punto en el modelo o usa los dos ajustes.';
  }
  el('place-array').onclick=()=>{if(placing)place(false);else{pickMode('roof');place(true);}};
  view.addEventListener('pointerdown',e=>{
    if(!placing)return;
    e.stopImmediatePropagation();
    let hit;
    if(model)hit=model.roofPoint(e.clientX,e.clientY);
    else{
      const svg=el('room-plan'),point=svg.createSVGPoint();point.x=e.clientX;point.y=e.clientY;
      const pos=point.matrixTransform(svg.getScreenCTM().inverse());
      hit=[(pos.x-250)/43,(pos.y-155)/31];
    }
    if(!hit||Math.abs(hit[0])>5||Math.abs(hit[1])>4.5)return;
    const {freeX,freeZ}=layout(read('modules')||1);
    const offset=(v,space)=>space?Math.max(-100,Math.min(100,Math.round(100*v/space))):0;
    el('offset-x').value=offset(hit[0],freeX);el('offset-z').value=offset(hit[1],freeZ);place(false);update();
  },true);
  document.querySelector('main').addEventListener('input',e=>{
    if(e.target.id==='solar-hour')state.time=read('solar-hour')===540?'day':read('solar-hour')===720?'noon':'custom';
    if(['offset-x','offset-z'].includes(e.target.id)&&mode!=='roof')pickMode('roof');
    markButtons();update();
  });
  function markButtons(){
    for(const key of ['time','orientation','floors']){
      document.querySelectorAll('[data-'+key+']').forEach(btn=>btn.setAttribute('aria-pressed',String(String(state[key])===btn.dataset[key])));
    }
  }
  for(const key of ['time','orientation','floors']){
    for(const btn of document.querySelectorAll('[data-'+key+']'))btn.onclick=()=>{
      state[key]=key==='floors'?Number(btn.dataset[key]):btn.dataset[key];
      if(key==='time'&&state.time!=='night')el('solar-hour').value=state.time==='day'?540:720;
      markButtons();update();
    };
  }
  for(const [id,delta] of [['less',-1],['more',1]])el(id).onclick=()=>{
    el('modules').value=Math.min(24,Math.max(1,Math.round(Number(el('modules').value)||0)+delta));update();
  };
  el('roof-view').onclick=()=>pickMode('roof');el('cut-view').onclick=()=>pickMode('cut');el('interior-view').onclick=()=>pickMode('inside');
  el('rotate-left').onclick=()=>model?.turn(-.2);el('rotate-right').onclick=()=>model?.turn(.2);
  el('zoom-in').onclick=()=>model?.magnify(1.1);el('zoom-out').onclick=()=>model?.magnify(1/1.1);
  el('reset-view').onclick=()=>model?.reset();
  view.onkeydown=e=>{
    const actions={ArrowLeft:()=>model?.turn(-.15),ArrowRight:()=>model?.turn(.15),ArrowUp:()=>model?.incline(.1),ArrowDown:()=>model?.incline(-.1),'+':()=>model?.magnify(1.1),'-':()=>model?.magnify(1/1.1)};
    if(actions[e.key]){e.preventDefault();actions[e.key]();}
  };
  markButtons();update();
  async function loadViewer(){
    const load=src=>new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.onload=resolve;script.onerror=reject;script.src=src;document.head.append(script);
    });
    try {
      await Promise.all(['assets/three.min.js','assets/visor-canvas.js?v=studio3','assets/aula-acabados.js?v=aulastudio2','assets/aula-3d.js?v=aulastudio2'].map(load));
      await load('assets/arquitectura.js?v=aulastudio2');
      model=classroom(view);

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
