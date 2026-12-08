'use strict';
// Reutiliza el logo del sitio para imprimir con la misma identidad.
const logoReporte = new Image();
logoReporte.src = 'assets/photon-logo.webp';
logoReporte.alt = 'Photon Labs';
async function imprimirReporte(preparar) {
  await Promise.all([logoReporte.decode().catch(() => {}), document.fonts.ready]);
  preparar();
  window.print();
}
function prepararReporte(titulo, secciones, responsable) {
  let report=document.getElementById('reporte-photon');
  if(!report){report=document.createElement('article');report.id='reporte-photon';document.body.append(report);}
  function node(tag,value){const n=document.createElement(tag);n.textContent=value;return n;}
  const brand=node('header','');
  brand.append(logoReporte,node('b','PHOTON LABS'),node('small',new Date().toLocaleDateString('es-MX',{dateStyle:'long'})));
  report.replaceChildren(brand,node('h1',titulo),node('p','Estudio preliminar · TE1020'));
  if(responsable) report.append(node('p',responsable));
  for(const item of secciones){
    const section=node('section','');if(item.page)section.className='report-page';
    section.append(node('h2',item.title));
    if(item.text)section.append(node('p',item.text));
    if(item.rows){
      const table=node('table','');
      const heading=table.createTHead().insertRow();
      item.rows[0].forEach(value=>{
        const th=node('th',value);
        th.scope='col';
        heading.append(th);
      });
      const body=table.createTBody();
      for(const row of item.rows.slice(1)){
        const tr=body.insertRow();
        row.forEach(value=>tr.append(node('td',value)));
      }
      section.append(table);
    }
    if(item.chart){
      const {unit,values}=item.chart;
      const maximum=Math.max(0,...values.map(([,value])=>value));
      const figure=node('figure','');
      for(const [label,value] of values){
        const row=node('div','');
        row.className='report-bar';
        const track=node('div','');
        const fill=node('span','');
        track.setAttribute('aria-hidden','true');
        fill.style.width=(maximum ? 100*value/maximum : 0)+'%';
        track.append(fill);
        row.append(node('span',label),track,node('b',new Intl.NumberFormat('es-MX',{maximumFractionDigits:3}).format(value)+' '+unit));
        figure.append(row);
      }
      section.append(figure);
    }
    if(item.links?.length){
      const list=node('ul','');
      for(const link of item.links){
        const li=node('li',''), a=node('a',link.textContent);
        a.href=link.href;
        li.append(a);
        list.append(li);
      }
      section.append(list);
    }
    report.append(section);
  }
}
