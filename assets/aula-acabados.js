'use strict';
function classroomFinishes(T) {
  function texture(w,h,paint) {
    const c=document.createElement('canvas');c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(c);
    tex.colorSpace=T.SRGBColorSpace;
    return tex;
  }
  function shade(ctx,x,y,rx,ry,opacity) {
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
    const fade=ctx.createRadialGradient(0,0,.08,0,0,1);
    fade.addColorStop(0,'rgba(40,31,21,'+opacity+')');fade.addColorStop(1,'rgba(40,31,21,0)');
    ctx.fillStyle=fade;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  const floor=texture(1024,1024,(ctx,w,h)=>{
    const pixels=ctx.createImageData(w,h);let seed=913;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const across=x/w,along=y/h;
      const v=178+36*(1-across)+(seed/4294967296-.5)*37
        -16*Math.exp(-14*Math.min(across,1-across,along,1-along));
      const k=(y*w+x)*4;
      pixels.data[k]=v+4;pixels.data[k+1]=v+2;pixels.data[k+2]=v-2;pixels.data[k+3]=255;
    }
    ctx.putImageData(pixels,0,0);
    ctx.strokeStyle='rgba(90,85,76,.35)';ctx.lineWidth=1;
    for(let i=1;i<16;i++){ctx.beginPath();ctx.moveTo(i*w/16,0);ctx.lineTo(i*w/16,h);ctx.stroke();}
    for(let i=1;i<14;i++){ctx.beginPath();ctx.moveTo(0,i*h/14);ctx.lineTo(w,i*h/14);ctx.stroke();}
    // The top face of BoxGeometry maps +Z to the bottom of the texture.
    for(let row=0;row<4;row++)for(let col=0;col<3;col++){
      const x=((col-1)*2.9/10+.5)*w,y=((-2.5+row*1.58)/9+.5)*h;
      shade(ctx,x+6,y+4,136,77,.29);
      for(const side of [-.87,.87])shade(ctx,x+side*w/10,y,13,43,.45);
      for(const dx of [-.53,.53])shade(ctx,x+dx*w/10,y+.67*h/9,38,37,.23);
    }
  });
  const plaster=texture(256,128,(ctx,w,h)=>{
    const gradient=ctx.createLinearGradient(0,0,w,h);
    gradient.addColorStop(0,'#fffdf4');gradient.addColorStop(.45,'#eae8df');gradient.addColorStop(1,'#c9c5ba');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
    const edge=ctx.createLinearGradient(0,0,0,h);
    edge.addColorStop(0,'rgba(40,36,30,.15)');edge.addColorStop(.12,'transparent');
    edge.addColorStop(.85,'transparent');edge.addColorStop(1,'rgba(46,36,28,.14)');
    ctx.fillStyle=edge;ctx.fillRect(0,0,w,h);
  });
  const board=texture(512,160,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#d9dfda');g.addColorStop(.24,'#fffef5');g.addColorStop(.58,'#e6e9df');g.addColorStop(1,'#cfd4cb');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  });
  const reflection=texture(256,128,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#dedfd8');g.addColorStop(.52,'#c8c7ba');g.addColorStop(.58,'#847c70');g.addColorStop(1,'#62615a');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    for(let i=0;i<5;i++){ctx.fillStyle='#ffffff';ctx.fillRect(i*27+5,32,22,28);}
  });
  reflection.mapping=T.EquirectangularReflectionMapping;
  return {floor,plaster,board,reflection};
}
