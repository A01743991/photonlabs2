'use strict';
const solarCatalog=[{p:null,v:null,i:null,w:1,h:1.6},{p:20,v:18.5,i:1090,w:.350,h:.440},{p:115,v:19,i:6040,w:.668,h:1.030},{p:360,v:38.4,i:9380,w:1.002,h:1.980},{p:550,v:41.96,i:13110,w:1.134,h:2.278}];
function solarStudio($,state,fmt,transmission=()=>1){
const radians = Math.PI / 180;
function daylight(minute=Number($('solar-hour').value), night=state.time==='night') {
  const stops = [[420,8,180], [540,30,700], [720,75,1000], [900,42,760], [1140,5,90]];
  const end = stops.findIndex((stop, i) => i > 0 && minute <= stop[0]);
  const [startMinute, startAltitude, startG] = stops[end - 1];
  const [endMinute, endAltitude, endG] = stops[end];
  const mix = (minute - startMinute) / (endMinute - startMinute);
  const altitude = startAltitude + mix * (endAltitude-startAltitude);
  const azimuth = (minute <= 720 ? (720-minute)/300 : (720-minute)/420) * 83 * radians;
  const angle = altitude * radians;
  return {minute, altitude, g:night ? 0 : (startG + mix*(endG-startG))*transmission(),
    direction:{x:Math.cos(angle)*Math.sin(azimuth), y:Math.sin(angle), z:Math.cos(angle)*Math.cos(azimuth)}};
}
function panelNormal(light) {
  if (state.orientation === 'optimal') return light.direction;
  if (state.orientation === 'down') return {x:0,y:-1,z:0};
  const tilt = state.orientation === 'fixed' ? Number($('tilt').value)*radians : 0;
  return {x:0,y:Math.cos(tilt),z:Math.sin(tilt)};
}
function solar(p,n,light,factor,inv) {
  const normal=panelNormal(light), sun=light.direction;
  const capture=Math.max(0, Math.min(1, normal.x*sun.x+normal.y*sun.y+normal.z*sun.z));
  const dc = p*n*light.g/1000*capture;
  return {dc,power:Math.min(dc*factor,inv)};
}
function drawAnalysis(r, p, n, factor, inverter, demand, light) {
  $('curve-figure').hidden=!r;
  $('power-bars').hidden=!r || demand===null;
  if (!r) {
    $('curve-note').textContent='Completa la potencia del panel y los ajustes del sistema para ver la curva.';
    return;
  }
  const series=Array.from({length:49},(_,i)=>solar(p,n,daylight(420+15*i,false),factor,inverter).power);
  const peak=Math.max(...series);
  const ceiling=Math.max(1,Math.ceil(peak));
  const coords=series.map((w,i)=>[i*15,114-110*w/ceiling].join(' '));
  const line='M'+coords.join(' L');
  $('axis-max').textContent=fmt(ceiling)+' W';
  $('curve-area').setAttribute('d',line+' L720 114 H0 Z');
  $('curve-line').setAttribute('d',line);
  const marker=$('curve-marker');
  marker.style.display=state.time==='night'?'none':'';
  marker.setAttribute('x1',light.minute-420);
  marker.setAttribute('x2',light.minute-420);
  const caption='Máximo simulado de '+fmt(peak)+' W entre las 07:00 y las 19:00.';
  $('curve-summary').textContent=caption;
  $('curve-note').textContent=(state.time==='night'?'Ahora es de noche. La curva muestra el escenario diurno. ':$('hour-readout').textContent+' · '+fmt(r.power)+' W disponibles. ')+caption;
  if(demand===null) return;
  for(const [id,value] of [['solar',r.power],['load',demand]]) {
    const bar=$('bar-'+id);
    bar.max=Math.max(1,r.power,demand);
    bar.value=value;
    $(bar.id+'-text').textContent=fmt(value)+' W';
  }
}
return {daylight,panelNormal,solar,drawAnalysis};
}
