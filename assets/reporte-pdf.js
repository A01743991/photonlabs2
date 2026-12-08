'use strict';

function crearArchivoReporte({titulo, secciones, responsable}) {
  const pdf = new window.jspdf.jsPDF({unit:'pt', format:'letter', compress:true});
  const left = 46, width = 520, bottom = 744;
  const navy = '#10233f', green = '#126849';
  let y = 47;

  function espacio(height) {
    if (y + height > bottom) {
      pdf.addPage();
      y = 47;
    }
  }

  function fuente(size, bold) {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(size);
  }

  function parrafo(text, size=10.5, bold=false, color=navy) {
    fuente(size,bold);
    pdf.setTextColor(color);
    for (const line of pdf.splitTextToSize(String(text),width)) {
      espacio(size+4);
      pdf.text(line,left,y+size);
      y += size+4;
    }
    y += 6;
  }

  function tabla(rows) {
    const columns = rows[0].length;
    const sizes = (columns===2 ? [.38,.62] : columns===3 ? [.54,.21,.25] : [.34,.15,.17,.15,.19]).map(n=>n*width);
    function drawRow(lines,height,heading) {
      if (heading) pdf.setFillColor('#e5edf2').rect(left,y,width,height,'F');
      pdf.setTextColor(navy);
      let x=left;
      lines.forEach((cell,index)=>{
        pdf.text(cell,x+5,y+13,{lineHeightFactor:1.2});
        x+=sizes[index];
      });
      pdf.setDrawColor('#b7c7d4').line(left,y+height,left+width,y+height);
      y+=height;
    }
    function measures(row,heading) {
      fuente(9.5,heading);
      const lines=row.map((v,i)=>pdf.splitTextToSize(String(v),sizes[i]-10));
      return [lines,10+Math.max(...lines.map(cell=>cell.length))*11.4];
    }
    const header=measures(rows[0],true);
    espacio(header[1]+23);
    drawRow(...header,true);
    for (const row of rows.slice(1)) {
      const cells=measures(row,false);
      if (y+cells[1]>bottom) {
        espacio(cells[1]);
        fuente(9.5,true);
        drawRow(...header,true);
        fuente(9.5,false);
      }
      drawRow(...cells,false);
    }
    y+=10;
  }

  function grafica({unit,values}) {
    const max=Math.max(0,...values.map(([,v])=>v));
    const format=new Intl.NumberFormat('es-MX',{maximumFractionDigits:3});
    fuente(9.5,false);
    for (const [label,value] of values) {
      espacio(20);
      pdf.setTextColor(navy).text(label,left,y+10);
      pdf.setFillColor('#e5edf2').rect(left+213,y+2,174,9,'F');
      if (max>0 && value>0) pdf.setFillColor(green).rect(left+213,y+2,174*value/max,9,'F');
      pdf.text(format.format(value)+' '+unit,left+width,y+10,{align:'right'});
      y+=20;
    }
  }

  if (logoReporte.complete && logoReporte.naturalWidth) {
    const canvas=document.createElement('canvas');
    canvas.width=132;
    canvas.height=88;
    canvas.getContext('2d').drawImage(logoReporte,0,0,132,88);
    pdf.addImage(canvas,'PNG',left,y-13,44,29.33);
  }
  fuente(13,true);
  pdf.setTextColor(navy).text('PHOTON LABS',left+53,y+6);
  fuente(9,false);
  pdf.text(new Date().toLocaleDateString('es-MX',{dateStyle:'long'}),left+width,y+6,{align:'right'});
  y+=23;
  pdf.setDrawColor('#ffb51b').setLineWidth(2).line(left,y,left+width,y);
  y+=12;
  parrafo(titulo,24,true);
  parrafo('Estudio preliminar · TE1020');
  if (responsable) parrafo(responsable);
  for (const item of secciones) {
    if (item.page) {
      pdf.addPage();
      y=47;
    }
    espacio(48);
    y+=6;
    parrafo(item.title,13,true,green);
    if (item.text) parrafo(item.text);
    if (item.rows) tabla(item.rows);
    if (item.chart) grafica(item.chart);
    if (item.links) {
      fuente(10.5,false);
      pdf.setTextColor('#174f69');
      for (const link of item.links) {
        espacio(17);
        pdf.textWithLink(link.textContent,left,y+10,{url:link.href});
        y+=17;
      }
    }
  }
  pdf.setProperties({title:titulo,author:'Photon Labs'});
  return pdf.output('blob');
}

function activarDescargaReporte(boton, preparar, nombre) {
  const abrir=document.createElement('a');
  abrir.textContent='Abrir PDF en otra pestaña';
  abrir.className='report-open';
  abrir.target='_blank';
  abrir.rel='noopener';
  abrir.hidden=true;
  const estado=document.createElement('span');
  estado.setAttribute('role','status');
  boton.after(abrir,estado);

  boton.addEventListener('click',()=>{
    try {
      const blob=crearArchivoReporte(preparar());
      if (abrir.href) URL.revokeObjectURL(abrir.href);
      abrir.href=URL.createObjectURL(blob);
      abrir.hidden=false;
      estado.textContent='';
      const descargar=document.createElement('a');
      descargar.href=abrir.href;
      descargar.download=nombre;
      boton.after(descargar);
      descargar.click();
      descargar.remove();
    } catch (error) {
      console.error(error);
      estado.textContent=' No se pudo generar el PDF. Vuelve a intentarlo.';
    }
  });
}
