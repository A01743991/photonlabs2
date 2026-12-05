'use strict';
// Build a fresh print document from the values currently on screen.
function prepararReporte(titulo, secciones) {
  let report=document.getElementById('reporte-photon');
  if(!report){report=document.createElement('article');report.id='reporte-photon';document.body.append(report);}
  function node(tag,value){const n=document.createElement(tag);n.textContent=value;return n;}
  const brand=node('header','');const logo=new Image();logo.src='assets/photon-logo.webp';logo.alt='Photon Labs';
  brand.append(logo,node('b','PHOTON LABS'),node('small',new Date().toLocaleDateString('es-MX',{dateStyle:'long'})));
  report.replaceChildren(brand,node('h1',titulo),node('p','Estudio preliminar · TE1020 · Axel López · A01743991'));
  for(const item of secciones){
    const section=node('section','');if(item.page)section.className='report-page';
    section.append(node('h2',item.title));
    if(item.text)section.append(node('p',item.text));
    if(item.rows){
      const table=node('table','');
      for(const [i,row] of item.rows.entries()){
        const tr=table.insertRow();row.forEach(v=>tr.append(node(i?'td':'th',v)));
      }
      section.append(table);
    }
    for(const link of item.links||[]){const a=node('a',link.textContent);a.href=link.href;section.append(a,document.createTextNode(' · '));}
    report.append(section);
  }
}
