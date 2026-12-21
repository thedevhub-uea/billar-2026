"use strict";
// La jaula ocupa el último hueco de la balda inferior en la lámina del bar.
const whiskyPrice=10;
const whiskyDrainAt=1.94,whiskyRewardAt=3.45,whiskyFinish=4.6;
const whiskyX=1034,whiskyY=420;
const whiskyCenter={x:whiskyX*640/1672,y:(whiskyY+85)*360/941};
function whiskyState(sold){
  return {sold,focus:false,zoom:0,elapsed:sold?whiskyFinish:0};
}
function whiskyActive(){
  const w=shop?.whisky;
  return !!w&&(w.focus||w.zoom>0);
}
function whiskyReady(){
  const w=shop.whisky;
  return w.focus&&w.zoom===1&&!w.sold;
}
function onWhisky(point){
  const u=Math.abs(point.x*1672/640-whiskyX),v=point.y*941/360-whiskyY;
  return v>=0&&v<=171&&u<=47&&(v>41||u*u+(41-v)**2<45**2);
}
function focusWhisky(){
  shop.whisky.focus=true;
  shop.hover=-1;shop.pointer=null;shop.buttons=[];
  shop.owned=drinkPanel();
}
function leaveWhisky(){
  if(shop.whisky.sold)return;
  shop.whisky.focus=false;shop.buttons=[];shop.pointer=null;shop.hover=-1;
}
function buyWhisky(){
  if(!whiskyReady()||shop.wallet.cash<whiskyPrice)return;
  shop.wallet.cash-=whiskyPrice;
  shop.wallet.gripBonus++;
  shop.whisky.sold=true;
  shop.hover=-1;shop.pointer=null;shop.buttons=[];
  saveCheckpoint();
}
function updateWhisky(dt){
  const w=shop.whisky;
  if(!whiskyActive())return;
  if(w.sold&&w.focus){
    w.elapsed+=dt;
    if(w.elapsed<whiskyFinish)return;
    w.focus=false;
    dt=w.elapsed-whiskyFinish;
  }
  w.zoom=clamp01(w.zoom+(w.focus?dt:-dt)/.68);
  if(w.zoom===0&&!w.focus)shop.pointer=null;
}
function whiskyInfo(x,y){
  pixelBox(x+2,y+3,142,46,"#130f10");
  pixelBox(x,y,142,46,"#c99757");pixelBox(x+2,y+2,138,42,"#221918");
  rect(x+4,y+4,134,17,"#693b20");
  label("Whisky",x+71,y+13,11,"#ffdda0","center");
  rect(x+4,y+22,134,20,"#e1cfab");
  label("+1 agarres",x+71,y+32,11,"#392522","center");
}
function drawWhiskyView(now,plane){
  const {top,bottom,height,extra}=shopView(),center=top+height/2;
  const w=shop.whisky,f=ease(w.zoom),scale=mix(1,Math.min(3.56,height/92),f);
  // Todo el escenario viaja a la vez. La interfaz se pinta en pantalla.
  c.save();c.translate(320,center);c.scale(scale,scale);
  c.translate(-mix(320,whiskyCenter.x,f),-mix(center,whiskyCenter.y,f));
  barCamera(now,plane);
  for(let i=0;i<3;i++)drawCoaster(i,plane);
  c.restore();
  const vignette=c.createRadialGradient(320,center,90,320,center,360);
  vignette.addColorStop(0,"#07070a00");vignette.addColorStop(1,"#07070abd");
  c.save();c.globalAlpha=f;rect(-extra,top,640+extra*2,height,vignette);c.restore();
  drawShopBalance();
  if(!w.sold&&f>.66){
    const deploy=ease(clamp01((f-.66)/.34));
    c.save();c.globalAlpha=deploy;
    const disabled=shop.wallet.cash<whiskyPrice;
    whiskyInfo(85,center-23);
    priceTag(whiskyPrice,320,top+32+(1-deploy)*14,disabled);
    shopButton("buyWhisky","Comprar",265,bottom-54-(1-deploy)*14,110,"#28463f",disabled);
    shopButton("leaveWhisky","‹  Barra",15,bottom-43,100);
    c.restore();
  }
}


// El dibujo se rasteriza a la resolución nativa del fondo. La transformación
// de la balda afecta por igual al cristal, al contenido y al herraje.
let whiskySprite;
function drawWhiskyOnShelf(visit,left,top,width,height){
  if(!visit||height<=0)return;
  const w=visit.whisky;
  const hover=visit.hover==="whisky"&&!w.sold&&!w.focus;
  const t=w.sold?Math.min(w.elapsed,whiskyRewardAt):0;
  whiskySprite??={surface:makeSurface(216,330),pixels:makeSurface(108,165),key:null};
  const {surface:[sprite,g]}=whiskySprite;
  const key=hover?-1:Math.round(t*60);
  if(key!==whiskySprite.key){
    g.clearRect(0,0,sprite.width,sprite.height);
    g.save();g.translate(102,5);
    paintWhisky(g,t,hover);
    g.restore();
    // Agrupar las pinceladas en los mismos bloques de dos píxeles de la balda.
    // La cámara amplía ese dibujo, sin añadir detalle al hacer zoom.
    const [grid,ctx]=whiskySprite.pixels;
    ctx.imageSmoothingEnabled=true;
    ctx.clearRect(0,0,108,165);ctx.drawImage(sprite,0,0,108,165);
    g.globalAlpha=.48;g.imageSmoothingEnabled=true;
    g.drawImage(grid,0,0,216,330);g.globalAlpha=1;g.imageSmoothingEnabled=false;
    whiskySprite.key=key;
  }
  c.save();
  c.translate(left,top);c.scale(width/1672,height/(240*941/360));
  c.drawImage(sprite,whiskyX-102,whiskyY-5);
  c.restore();
}
function paintWhisky(g,t,hover){
  const art=whiskyArt??=makeWhiskyLayers();
  const px=(x,y,w,h,color)=>paintRect(g,Math.round(x),Math.round(y),w,h,color);
  if(hover){
    for(let i=0;i<171;i++){
      const r=i<8?10:i<45?Math.round(45*Math.sqrt(1-((i-45)/40)**2)):i<155?46:48;
      px(-r-3,i,2*r+7,1,"#ffffff");
    }
    px(-8,-2,17,3,"#ffffff");px(-44,170,89,3,"#ffffff");
  }
  g.drawImage(art.whiskyGlass,-56,-5);
  const level=1-ease(clamp01((t-whiskyDrainAt)/(whiskyRewardAt-whiskyDrainAt)));
  if(level>0){
    const surface=Math.round(148-78*level);
    const h=149-surface;
    g.drawImage(art.whiskyAmber,0,5+surface,112,h,-56,surface,112,h);
    const r=surface<72?26:29;
    px(-r,surface,2*r,1,"#78441e");px(-r+3,surface,16,1,"#a16a38");
    px(6,surface,13,1,"#84512b");
    if(level<1)for(let i=0;i<8;i++){
      const yy=147-((t*42+i*19)%72);
      if(yy>surface+3)px(-22+(i*17)%42,yy,2,2,"#b0763e");
    }
  }
  g.drawImage(art.whiskyLabel,-56,-5);
  // Sombra de los barrotes sobre el vidrio mientras la puerta sigue cerrada.
  if(t<1.6){
    g.save();g.globalAlpha=.27*(1-ease(clamp01((t-1.15)/.45)));
    g.drawImage(art.whiskyDoor,-37,55);g.restore();
  }
  // La puerta gira alrededor de la bisagra derecha. Cada barra conserva
  // su vertical y se acerca al observador según la distancia al eje.
  const f=clamp01((t-1.15)/.82);
  const angle=ease(f)*2.12+.05*Math.sin(f*3*Math.PI)*Math.sin(f*Math.PI);
  if(!angle)g.drawImage(art.whiskyDoor,-40,51);
  else{
    // Proyección de la puerta, incluso de canto. Se invierte el orden
    // de las columnas cuando se ve el reverso de los barrotes.
    const sin=Math.sin(angle),cos=Math.cos(angle);
    const xAt=u=>38+(u-38)*cos*480/(480-(38-u)*sin);
    const end=Math.round(xAt(-40)),start=Math.round(xAt(41));
    const edge=Math.round(50*480/(480-78*sin));
    px(end-1,101-edge,3,2*edge,"#15191b");
    for(let x=Math.min(start,end);x<Math.max(start,end);x++){
      const dx=x+.5-38;
      const u=Math.max(-78,Math.min(3,dx*480/(480*cos-dx*sin)));
      const q=480/(480+u*sin);
      const src=Math.max(0,Math.min(80,Math.floor(u+78)));
      const half=Math.round(50*q);
      g.drawImage(art.whiskyDoor,src,0,1,100,x,101-half,1,2*half);
    }
  }
  g.drawImage(art.whiskyFrame,-56,-5);
  drawWhiskyLock(g,art.whiskyLock,t);
}
// El arco cuelga del cerradero y conserva su pata izquierda en el cuerpo.
// Primero gira la llave, luego se libera la pata corta y sale del ojal.
function lockPose(t){
  const step=(a,b)=>ease(clamp01((t-a)/(b-a)));
  const insert=step(.02,.33),withdraw=step(.69,.94);
  const turn=step(.33,.56)-step(.62,.75);
  const drop=step(.55,.71),swivel=step(.78,1.08);
  const free=step(.88,1.12);
  // El cierre se desprende por delante de la balda y cae fuera del plano.
  const fall=Math.max(0,t-1.08);
  const x=-32-9*free-36*fall;
  const angle=.07*turn-.12*free-2.95*fall;
  const y=103+8*drop+510*fall*fall;
  return {x,y,angle,insert,withdraw,turn,drop,swivel};
}
function drawWhiskyLock(g,lock,t){
  if(t>=1.74)return;
  const p=lockPose(t);
  const px=(x,y,w,h,color)=>paintRect(g,x,y,w,h,color);
  g.save();
  g.translate(Math.round(p.x),Math.round(p.y));g.rotate(p.angle);
  const pull=Math.round(p.drop*8);
  const spin=Math.cos(p.swivel*2.35);
  // El arco rota en torno al vástago largo una vez que ha salido del pestillo.
  if(!p.swivel)g.drawImage(lock,0,0,26,17,-13,-23-pull,26,17);
  else{
    // Se acorta la separación, pero el grosor de cada pata es constante.
    const tip=Math.round(-7+14*spin);
    g.drawImage(lock,3,7,6,10,-10,-16-pull,6,10);
    g.save();g.translate(-7,-pull);g.scale(spin,1);
    g.drawImage(lock,0,0,26,10,-6,-23,26,10);
    g.restore();
    g.drawImage(lock,17,7,6,10,tip-3,-16-pull,6,10);
    if(Math.abs(spin)<.39){
      px(-9,-20-pull,5,7,"#937c51");px(-8,-20-pull,2,6,"#d1ba81");
    }
  }
  px(-9,-12-pull,5,9+pull,"#464031");
  px(-8,-11-pull,2,9+pull,"#b19b69");
  g.drawImage(lock,0,17,26,19,-13,-6,26,19);
  if(p.turn){
    g.save();g.translate(0,3);g.rotate(p.turn*Math.PI/2);
    px(-4,-5,9,10,"#986226");px(-2,-4,4,8,"#402d1b");
    g.restore();
  }
  if(t>0&&t<.94){
    // Escorzo de la llave. La paleta desaparece dentro del bombín.
    g.save();
    g.globalAlpha=clamp01(Math.min(t/.11,(.94-t)/.11));
    g.translate(0,3);
    const depth=p.insert-p.withdraw;
    g.rotate(-.53+p.turn*.37);
    g.translate(-28*(1-depth),0);
    const length=27-11*depth;
    px(-length,-2,length,5,"#392a1c");px(-length,-2,length,3,"#a47b46");
    px(-length,-2,length,1,"#e8c989");
    if(depth<.94){
      const blade=Math.round(9*(1-depth));
      px(0,-2,blade,4,"#bf9c5c");px(1,-2,blade,1,"#e4ce9b");
      if(blade>4){px(1,1,2,3,"#967744");px(blade-3,1,3,5,"#85623a")}
    }
    px(-length+6,-3,3,7,"#725031");px(-length+6,-3,2,2,"#f1cd87");
    g.translate(-length,0);
    g.rotate(p.turn*1.14);
    for(const [w,color] of [[6,"#392c21"],[4,"#b78d49"],[1,"#f8d690"]]){
      g.beginPath();g.ellipse(-5,0,6,9,0,0,2*Math.PI);
      g.lineWidth=w;g.strokeStyle=color;g.stroke();
    }
    g.restore();
  }
  g.restore();
}

// Las piezas estáticas se dibujan una sola vez. Los originales de cada
// pieza se pueden sustituir por su documento de Krita sin perder el movimiento.
let whiskyArt;
function makeWhiskyLayers(){
  const art={};
  let g;
  function layer(key,w=112,h=180,ox=56,oy=5){
    const [image,ctx]=makeSurface(w,h);
    g=ctx;g.translate(ox,oy);
    art[key]=edited[key]||image;
  }
  const px=(x,y,w,h,color)=>paintRect(g,Math.round(x),Math.round(y),Math.round(w),Math.round(h),color);
  const dark="#0e1212",steel="#222626",glint="#575448",warm="#725239";
  // Contornos escalonados, sin suavizado.
  function oval(x,y,rx,ry,col){
    for(let i=-ry;i<=ry;i++){
      const n=Math.floor(rx*Math.sqrt(1-i*i/(ry+.4)**2));
      px(x-n,y+i,n*2+1,1,col);
    }
  }
  function line(a,b,x,y,w,col){
    const steps=Math.max(1,Math.abs(x-a),Math.abs(y-b));
    for(let j=0;j<=steps;j++)px(mix(a,x,j/steps),mix(b,y,j/steps),w,w,col);
  }
  // Hierro ennegrecido. Los reflejos se concentran en los cantos superiores
  // y en el lado izquierdo, que recibe luz de la lámpara de la barra.
  const rng=seedRandom(6208);
  function post(x,y,h,w=5){
    px(x,y,w,h,dark);px(x+1,y,w-3,h,steel);
    px(x,y,2,h,"#373834");px(x,y+3,2,8,glint);
    for(let i=0;i<8;i++){
      const v=y+Math.floor((h-8)*rng());
      px(x,v,2,2+Math.floor(rng()*6),rng()>.45?"#4a473b":"#292a27");
    }
    px(x,y+h-5,w,5,"#151917");
  }
  function rivet(x,y){
    oval(x,y,3,3,"#171818");
    px(x-2,y-2,4,4,"#664933");px(x-2,y-2,3,2,"#967144");
  }
  function hoop(y,r,h){
    for(let x=-r;x<=r;x++){
      const v=y+Math.floor(4.5*Math.sqrt(1-(x/r)**2));
      px(x,v,1,h,dark);px(x,v+1,1,h-4,x<9?"#30312b":"#1d2221");
      px(x,v+1,1,2,x<-21?"#585041":"#424135");
      px(x,v+h-4,1,1,"#43372c");
    }
    for(const [x,w] of [[-39,6],[-29,11],[4,6],[32,5]]){
      px(x,y+(x<-30?3:5),w,2,x<0?"#836443":"#574d40");
    }
    for(let i=0;i<13;i++){
      const x=Math.floor(rng()*80)-40;
      px(x,y+Math.round(h*.7),2+Math.floor(rng()*3),2,rng()<.5?"#161a19":"#41372b");
    }
  }
  layer("whiskyGlass");
  oval(0,168,53,4,"#060b0bbb");oval(-1,166,45,4,dark);
  oval(0,46,43,33,"#101a19");px(-43,44,87,117,"#10191a");
  for(let x=-41;x<=41;x+=16)px(x,42,4,118,"#0c1112");
  oval(0,157,46,7,dark);
  // Decantador de hombros redondeados y tapón tallado.
  function radius(y){
    return y<55?10:y<61?13+Math.floor((y-55)*1.15):
      y<74?Math.min(34,21+Math.floor(14*Math.sin((y-61)*.12))):y<148?34:34-Math.floor((y-148)*.8);
  }
  for(let y=36;y<=155;y++){
    const r=radius(y);
    px(-r,y,r*2+1,1,"#3e3224");
    px(-r+2,y,r*2-4,1,"#4c402c");
    px(-r+4,y,r*2-9,1,"#2b2c24");
    px(-r+7,y,r*2-15,1,"#1b2420");
    px(r-7,y,4,1,"#362e23");
    if(y>=73&&y<149){
      px(-24,y,5,1,"#2b2f24");px(18,y,3,1,"#252c24");
      if(y>137)px(-25+(y-138),y,49-2*(y-138),1,"#343225");
    }
    if(y<95||y>118)px(-r+1,y,2,1,y<75?"#77573a":"#59432c");
  }
  px(-15,28,30,11,"#422f21");px(-13,26,26,13,"#57402b");
  px(-13,27,25,3,"#82643e");px(-11,27,6,9,"#927246");
  px(-8,28,3,5,"#b49460");px(2,30,10,9,"#463326");
  px(-12,39,24,4,"#241c16");px(-8,44,3,12,"#715030");
  px(-11,49,22,10,"#49231b");px(-9,49,7,9,"#643225");
  px(-11,55,22,2,"#866139");
  layer("whiskyAmber");
  for(let y=70;y<=148;y++){
    const r=Math.min(29,radius(y)-5);
    const base=y>138,edge=y<80;
    px(-r,y,r*2+1,1,"#3a2117");
    px(-r+3,y,r*2-6,1,base?"#512918":"#492416");
    px(-r+6,y,r*2-13,1,edge||base?"#5f3019":"#562818");
    px(-r+8,y,9,1,edge||base?"#733e20":"#643119");
    px(14,y,4,1,"#62351d");
    if(y>141)px(-21+y-141,y,41-(y-141)*2,1,y<146?"#76401f":"#885830");
  }
  for(let i=0;i<45;i++){
    const x=-25+Math.floor(rng()*43),y=74+Math.floor(rng()*69);
    px(x,y,2+Math.floor(rng()*4),2+Math.floor(rng()*4),rng()<.5?"#a46b2e31":"#2f181533");
  }
  layer("whiskyLabel");
  // Facetas interrumpidas y filetes de papel envejecido.
  line(-28,71,-20,63,3,"#997047");px(-22,63,8,3,"#855b33");
  px(-29,72,5,6,"#ae7a44");px(-26,73,4,3,"#bd9254");
  px(-30,80,3,7,"#725132");px(-25,79,3,4,"#966134");
  px(24,78,2,5,"#745132");px(-26,139,3,6,"#89582e");
  for(const s of [-1,1]){
    line(s*19,146,s*26,140,3,"#94603580");line(s*22,148,s*26,143,3,"#412715");
    px(s*28,89,2,47,"#ab734233");
  }
  px(-21,149,43,2,"#56412a");px(-18,148,9,3,"#815a33");
  // Etiqueta con esquinas recortadas, medallón y espiga de cebada.
  function plaque(r,y,h,color){
    px(-r+5,y,2*r-10,h,color);px(-r,y+5,2*r,h-10,color);
    px(-r+3,y+3,2*r-6,h-6,color);
  }
  plaque(28,88,43,"#302116");plaque(26,90,39,"#815632");
  plaque(24,92,35,"#452d1d");plaque(22,94,31,"#795432");
  for(let i=0;i<25;i++){
    const x=Math.floor(rng()*35)-19,y=95+Math.floor(rng()*26);
    px(x,y,2+Math.floor(rng()*5),2+Math.floor(rng()*4),rng()<.5?"#ab82553d":"#53341f45");
  }
  for(let y=-13;y<=13;y++){
    const w=Math.round(11*(1-Math.abs(y)/14));
    px(-w,108+y,2*w+1,1,"#4a3622");
  }
  for(let i=0;i<3;i++)for(const s of [-1,1]){
    const y=114-i*4;
    line(0,y,s*(5-i),y-3,2,"#986936");
  }
  px(-1,99,3,6,"#996a36");px(-8,122,17,2,"#4b3220");
  oval(0,129,6,6,"#412119");oval(0,128,5,5,"#692c1c");
  px(-2,125,5,3,"#894629");px(-2,125,2,2,"#9d5730");
  layer("whiskyFrame");
  oval(0,9,10,9,"#3d3b33");oval(0,10,9,8,"#151918");
  oval(0,9,5,5,"#0e1919");px(-6,2,7,2,"#735c40");
  for(const s of [-1,1]){
    for(const span of [42,23]){
      for(let j=0;j<=32;j++){
        const a=j/32*Math.PI/2;
        const x=s*Math.round(span*Math.sin(a)),y=43-Math.round(28*Math.cos(a));
        px(x-3,y,6,6,dark);px(x-3,y,4,4,steel);
        px(x-3,y,2,3,s<0?glint:"#3d403a");
        if(j>=9&&j<14&&s<0)px(x-3,y,3,2,warm);
      }
    }
  }
  px(-12,13,24,7,dark);px(-10,14,20,4,"#37352c");px(-8,14,9,2,warm);
  post(-46,47,114,8);post(39,47,114,8);
  hoop(40,47,10);hoop(150,47,8);hoop(157,48,10);
  for(const j of [-35,0,35])rivet(j,165-(j?2:0));
  for(const v of [60,130]){
    post(34,v,15,10);px(35,v+2,7,3,"#514537");rivet(39,v+8);
    px(36,v+13,7,2,"#554334");
  }
  // La hembrilla fija y la lengüeta de la puerta se alinean bajo el arco.
  px(-46,86,17,9,dark);px(-45,87,16,6,"#393a32");rivet(-42,90);
  px(-35,87,7,7,"#65513a");px(-33,89,3,3,"#151714");
  layer("whiskyDoor",81,100,40,-51);
  for(const x of [-40,-26,-16,11,22,34])post(x,52,99,x===-40||x===34?6:5);
  for(const y of [51,145]){
    px(-40,y,81,6,dark);px(-40,y,81,2,"#393b35");
    px(-31,y,14,2,"#63543e");px(18,y,9,2,"#393d34");
    rivet(-37,y+2);rivet(36,y+2);
  }
  for(const x of [-40,34]){
    const s=x<0?1:-1;
    for(const y of [57,143]){
      const up=y<100?1:-1;
      for(let i=0;i<10;i++){
        const w=Math.round(10*Math.pow(1-i*.1,2));
        if(w)px(x+3-(s<0?w:0),y+up*i,w,2,"#292c26");
      }
      px(x+1,y+up*2,4,3,"#67553b");
    }
  }
  px(-38,84,13,13,"#171a18");px(-36,86,10,9,"#443e31");
  px(-33,87,4,6,"#111614");
  // Latón claro en el candado. El resto de herrajes se queda en sombra.
  layer("whiskyLock",26,36,13,23);
  for(const s of [-1,1]){
    px(s*7-3,-16,6,10,dark);px(s*7-2,-16,4,10,"#8b774c");
    px(s*7-2,-15,2,8,"#e3cf94");
    line(s*7,-16,s*4,-20,4,"#645035");
    line(s*7-1,-16,s*4-1,-20,2,"#e7d59a");
  }
  px(-5,-21,11,5,"#897047");px(-5,-21,10,2,"#f0d99b");
  px(-11,-6,22,19,"#402618");px(-13,-4,26,15,"#5a3415");
  px(-12,-4,24,14,"#ac6823");px(-10,-5,19,15,"#d18b2e");
  px(-10,-5,19,3,"#f2ba4b");px(-9,-5,8,2,"#ffdf85");
  px(-11,-3,4,13,"#ecad3a");px(-11,-3,2,9,"#ffce5b");
  px(8,-2,3,12,"#91531e");px(-10,10,20,2,"#7f491d");
  px(6,7,3,2,"#edac3d");px(-10,7,3,2,"#ffe18b");
  oval(0,3,6,7,"#a06020");oval(0,2,5,6,"#e4a542");
  oval(0,1,3,3,"#392517");px(-2,2,4,6,"#3b2614");
  return art;
}
