"use strict";
// Tienda. La vista de prueba usa una copia del inventario y del saldo.
const drinks=[
  {rarity:"Común",name:"LAGER",title:"Lager dorada",price:5,ink:"#20483c",edge:"#83b581"},
  {rarity:"Poco común",name:"CÓCTEL",title:"Cóctel rubí",price:6,ink:"#732e30",edge:"#eb8564"},
  {rarity:"Rara",name:"ZUMO",title:"Zumo tropical",price:7,ink:"#264457",edge:"#f3ad42"}
];
const run={round:1,cash:0,gripBonus:0,inventory:[0,0,0]};
let shop=null;
const clamp01=v=>Math.min(1,Math.max(0,v));
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
function shopView(w=innerWidth,h=innerHeight){
  // Mantener los dos extremos de la barra y el tamaño relativo de los objetos.
  const s=Math.min(Math.max(1,w)/640,Math.max(1,h)/360);
  const height=Math.max(1,h)/s,extra=Math.max(0,w/s/2-320);
  const top=-Math.max(0,height-480)*.42;
  return {s,x:extra*s,y:-top*s,top,bottom:top+height,height,extra};
}
function shopControls(){
  const {s,x}=shopView();
  Object.assign(full.style,{
    width:20*s+"px",height:20*s+"px",left:x+607*s+"px",top:10*s+"px"
  });
  reset.style.display="none";
}
// Guardar en el bar y al preparar la mesa. Las pruebas usan otro monedero.
const checkpointKey="billar-rogue.partida.v1";
function saveCheckpoint(){
  if(shop?.preview)return;
  try{
    const state={...run,sold:shop?shop.sold:null,whiskySold:shop?.whisky.sold??false};
    window.localStorage?.setItem(checkpointKey,JSON.stringify(state));
  }catch{ /* Si el navegador no permite guardar, la partida sigue en memoria. */ }
}
function clearCheckpoint(){
  try{window.localStorage?.removeItem(checkpointKey)}catch{}
}
function restoreCheckpoint(){
  let state;
  try{state=JSON.parse(window.localStorage?.getItem(checkpointKey)??"null")}catch{return}
  if(!state||!Number.isInteger(state.round)||state.round<1||state.round>24||
     !Number.isSafeInteger(state.cash)||state.cash<0||!Array.isArray(state.inventory)||
     state.inventory.length!==3||!state.inventory.every(n=>Number.isInteger(n)&&n>=0)||
     state.inventory.reduce((sum,n)=>sum+n,0)>3)return;
  if(state.sold!==null&&(!Array.isArray(state.sold)||state.sold.length!==3||
     !state.sold.every(b=>typeof b==="boolean")))return;
  const bonus=state.gripBonus??0;
  if(!Number.isSafeInteger(bonus)||bonus<0)return;
  run.gripBonus=bonus;
  run.round=state.round;run.cash=state.cash;run.inventory=state.inventory;
  rack();
  if(state.sold){openShop(false,state.sold,state.whiskySold===true)}
}
function openShop(preview=false,sold=[false,false,false],whiskySold=false){
  if(shop)return;
  const wallet=preview?{gripBonus:run.gripBonus,cash:Math.max(15,run.cash),inventory:run.inventory.slice()}:run;

  shop={wallet,preview,whisky:whiskyState(whiskySold),zoom:0,travel:0,leaving:false,hover:-1,selected:-1,sold,
    lift:[0,0,0],tilt:[0,0,0],settling:null,deploy:0,owned:drinkPanel(),age:0,tip:0,ashTime:-1,ashStart:0,smoking:false,buttons:[],pointer:null,purchase:null};
  aim=null;effect.id=null;dirty=true;shopControls();saveCheckpoint();
}
function closeShop(animate=false){
  if(whiskyActive()){leaveWhisky();return}
  if(shop.travel>0){
    shop.leaving=true;shop.animateExit=animate;changeView(0);return;
  }
  if(animate){startPan(performance.now(),shop.preview,true);return}
  const practice=shop.preview;
  Object.assign(tableDrinks,drinkPanel());shop=null;reset.style.display="grid";canvas.style.cursor="crosshair";
  if(!practice){
    run.round=Math.min(24,run.round+1);
    rack();saveCheckpoint();
  }
  resize();
}
function shopBack(){
  if(whiskyActive()){leaveWhisky();return}
  if(shop.purchase)return;
  if(shop.owned.selected>=0)shop.owned.selected=-1;
  else if(shop.selected>=0) shop.selected=-1;
  else if(shop.zoom)changeView(0);
  else if(shop.preview)closeShop();
}
function coasterArt(i){
  const card=document.createElement("canvas");card.width=card.height=128;
  const g=card.getContext("2d"),d=drinks[i],rand=seedRandom(320+i);
  const gold="#e9b964",cream="#f7e1ad",black="#1c1718";
  const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const disk=(x,y,r,col)=>{
    for(let y0=-r;y0<=r;y0++){
      const span=Math.floor(Math.sqrt(r*r-y0*y0));
      box(x-span,y+y0,2*span+1,1,col);
    }
  };
  const stroke=(pts,col,w=2)=>{
    g.beginPath();g.moveTo(...pts[0]);for(const pt of pts.slice(1))g.lineTo(...pt);
    g.strokeStyle=col;g.lineWidth=w;g.stroke();
  };
  for(const [r,col] of [[63,black],[62,"#a16a38"],[60,cream],[57,d.ink],[54,gold],[53,d.ink],[40,gold],[39,black],[37,d.ink]])disk(64,64,r,col);
  for(let n=0;n<40;n++){
    const a=n*Math.PI/20;
    const x=Math.round(64+Math.cos(a)*49),y=Math.round(64+Math.sin(a)*49);
    if(Math.abs(y-64)<21)disk(x,y,1,cream);
    if(n%2===0)stroke([[64+Math.cos(a)*24,64+Math.sin(a)*24],[64+Math.cos(a)*36,64+Math.sin(a)*36]],"#ffe6ac26",2);
  }
  function arc(word,top){

    [...word].forEach((ch,n)=>{
      const a=(n-(word.length-1)/2)*.191*(top?1:-1);
      g.save();g.translate(64,64);g.rotate(a);pixelLabel(g,ch,0,top?-46:46,11,cream);g.restore();
    });
  }
  arc(d.name,true);arc("DE LA CASA",false);
  for(const x of [18,110]){
    box(x-4,63,9,3,gold);box(x-1,60,3,9,gold);disk(x,64,2,cream);
  }
  if(i===0){
    box(75,49,15,28,black);box(76,52,11,22,cream);box(77,56,6,14,d.ink);
    box(41,43,39,45,black);box(44,46,33,39,cream);box(47,50,27,30,"#ad4e19");
    box(48,51,23,26,"#ed9519");box(50,53,4,22,"#ffe275");box(58,55,3,21,"#ffbe28");
    for(const [x,y,r] of [[47,46,7],[56,42,8],[66,44,8],[74,47,7],[48,52,4],[68,54,4]]){
      disk(x,y,r,cream);disk(x-1,y-2,r-2,"#fff8dd");
    }
    for(const y of [59,65,72])disk(y-3,y,1,cream);
  }else if(i===1){
    box(62,64,4,23,cream);box(52,86,24,3,cream);box(57,84,14,2,cream);
    for(let n=0;n<28;n++){
      box(36+n,43+n,57-n*2,1,cream);
      if(n>1&&n<24)box(40+n,43+n,49-2*n,1,n<7?d.ink:n<10?"#ff9475":"#e94349");
    }
    stroke([[74,35],[58,59]],"#e2bf7b");disk(63,52,5,"#9c152a");disk(62,50,2,"#ffb48e");
    disk(83,43,10,"#88ab49");disk(83,43,8,"#f7e38c");disk(83,43,6,"#aab844");
    stroke([[76,39],[90,47]],cream,1);stroke([[80,50],[86,36]],cream,1);
  }else{
    stroke([[70,59],[77,35],[87,32]],"#f87346",4);
    for(let n=0;n<42;n++){
      const w=19-Math.floor(n/7);
      box(64-w,45+n,w*2,1,cream);
      if(n>2&&n<38)box(67-w,45+n,w*2-6,1,n<8?"#ffc934":n<30?"#f29419":"#cf5c15");
    }
    box(55,58,4,17,"#ffdb68");box(62,54,7,5,"#ffe08a");
    disk(47,45,13,"#ee791b");disk(47,45,11,cream);disk(47,45,9,"#ffa32c");
    for(let a=0;a<Math.PI;a+=Math.PI/4)stroke([[47-10*Math.cos(a),45-10*Math.sin(a)],[47+10*Math.cos(a),45+10*Math.sin(a)]],cream,1);
    stroke([[57,44],[61,34],[69,32],[63,41],[57,44]],"#88b557",3);
  }
  for(let n=0;n<1080;n++){
    const x=Math.floor(rand()*128),y=Math.floor(rand()*128);
    if(Math.hypot(x-64,y-64)<62)box(x,y,rand()<.12?2:1,1,rand()<.5?"#fff1c32b":"#29191039");
  }
  return card;
}

// El mismo tablero y sus tres charcos de luz se ven en ambas cámaras.
const lampX=[91,311,553];
function makeSurface(width,height){
  const s=document.createElement("canvas");s.width=width;s.height=height;
  const g=s.getContext("2d");g.imageSmoothingEnabled=false;
  return [s,g];
}
let barBase;
function buildBar(){
  const [s,g]=makeSurface(1672,941);
  g.drawImage(bar,0,0,1672,941);
  // Fondo entre las botellas. El whisky se dibuja encima, con la puerta móvil.
  g.drawImage(bar,977,420,22,169,1001,420,72,169);
  // Reconstruir el fondo detrás de la ceniza y la manga en movimiento.
  g.drawImage(bar,1482,554,22,58,1457,554,22,58);
  g.drawImage(bar,1350,604,59,23,1413,604,133,23);
  g.save();g.translate(2820,0);g.scale(-1,1);
  g.drawImage(bar,1265,627,146,40,1265,627,146,40);g.restore();
  g.drawImage(bar,1347,569,64,53,1271,547,72,61);
  g.fillStyle="#231c18";g.fillRect(1271,508,52,43);
  g.fillStyle="#171617";g.fillRect(1321,520,34,23);
  // Continuar el pilar y el paño de pared bajo el cuadro de la derecha.
  // Reflejar las vetas contiguas a partir de la última fila limpia.
  g.save();g.translate(0,904);g.scale(1,-1);
  g.drawImage(bar,1571,407,101,45,1571,277,101,175);g.restore();
  const postShade=g.createLinearGradient(0,452,0,627);
  postShade.addColorStop(0,"#0a111100");postShade.addColorStop(1,"#070b0b88");
  g.fillStyle=postShade;g.fillRect(1571,452,101,175);
  // Eliminar los brazos y el vaso de la capa fija por dentro de las mangas.
  g.save();g.beginPath();
  for(const [x,y] of [[1220,531],[1226,514],[1244,505],[1263,507],[1270,496],[1442,496],[1466,497],[1490,498],[1502,509],[1501,532],[1492,545],[1445,547],[1436,572],[1270,572],[1270,553],[1224,553]])g.lineTo(x,y);
  g.closePath();g.clip();
  g.drawImage(bar,1348,570,54,49,1215,494,290,82);
  g.restore();
  return s;
}
// Proyección ortográfica de la sala. El dibujo frontal mide 23 filas
// de encimera y 20 filas entre el frente y los pies (106 en planta).
const frontDepth=20/106,barDepth=23/frontDepth,aisleDepth=208;
const cabinetHeight=167-aisleDepth*frontDepth;
const ashFoot={x:1555*640/1672+10,y:647*360/941};
const coasterRadius=30,coasterThickness=3.2;
function counterPlane(left,top,width,pose){
  const sx=width/640,sy=pose.floorScale*sx/frontDepth;
  const depth=23*sy;
  // x e y son coordenadas de la lámina original, z es la altura sobre la madera.
  return {left,top,width,depth,bottom:top+depth,overhead:pose.overhead,sx,sy,pose,
    point(x,y,z=0){return {x:left+x*sx,y:top+(y-240)*sy-z*pose.turn*sx}},
    radius(r){return {r:r*sx,h:r*sx*pose.floorScale}}};
}
function shopPlane(travel){
  const t=ease(travel),pose=barPose(1-t,0);
  // El giro sigue la fila sobre la que descansan los tres discos.
  const view=shopView();
  const center=(view.top+view.bottom)/2;
  const top=mix(253,center,t)-13*pose.floorScale/frontDepth;
  return counterPlane(0,top,640,pose);
}
function drinkOnWood(plane,i){
  const {x,y}=plane.point(lampX[i],253);
  return {x,y,...plane.radius(coasterRadius),edge:coasterThickness*plane.sx*plane.pose.turn};
}
let fineWood;
function counterGrain(){
  if(fineWood)return fineWood;
  barBase??=buildBar();
  const [s,g]=makeSurface(1672,360),rng=seedRandom(168);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
  g.drawImage(barBase,0,240*941/360,1672,23*941/360,0,0,1672,360);
  // Limpiar la huella del cenicero y la jarra. Se dibujan aparte.
  g.save();g.translate(3000,0);g.scale(-1,1);
  g.drawImage(barBase,1328,240*941/360,172,23*941/360,1328,0,172,360);g.restore();
  for(let i=0;i<34000;i++){
    g.fillStyle=rng()<.54?"#1e0e0918":"#efa75312";
    g.fillRect(Math.floor(rng()*1672),Math.floor(rng()*360),1+Math.floor(rng()**4*35),1);
  }
  fineWood=s;return s;
}
// Las tablas del pasillo comparten el origen y la escala del suelo.
// El tablero las oculta por delante, sin redimensionar la parte visible.
function aisleProjection(plane,floorY){
  const scale=plane.pose.floorScale*plane.sx;
  const back=floorY-(barDepth+aisleDepth)*scale,height=aisleDepth*scale;
  return {back,height,visible:Math.max(0,Math.min(height,plane.top-back))};
}
function drawAisle(plane,aisle,left,width){
  if(aisle.visible<=0)return;
  aisleArt??=edited.aisle||makeAisle();
  c.save();c.beginPath();c.rect(left,aisle.back,width,aisle.visible+.5);c.clip();
  c.drawImage(aisleArt,left,aisle.back,width,aisle.height+.5);
  c.restore();
}
// El zócalo y los zapatos se apoyan en las tablas del pasillo.
// La encimera recorta el conjunto por delante en ambos recorridos.
let cabinetArt,sideArt;
// Las puertas comparten la cuadrícula de 1672 píxeles y la veta del bar.
function makeCabinet(){
  const [s,g]=makeSurface(1672,334),rng=seedRandom(509);
  const box=(x,y,w,h,col)=>paintRect(g,x,y,w,h,col);
  const piece=(x,y,w,h,a,b,d=w,e=h)=>g.drawImage(barBase,x,y,w,h,a,b,d,e);
  box(0,0,1672,334,"#101918");
  for(let i=0;i<6;i++){
    const x=98+i*166;
    // Marco biselado, esquinas talladas y rebaje en sombra.
    const src=i%3===0?0:i%3===1?539:1119;
    const sw=src?480:442;
    piece(src,751,sw,110,x,10,165,104);
    g.save();g.translate(0,304);g.scale(1,-1);
    piece(src,751,sw,110,x,0,165,100);g.restore();
    for(let j=0;j<5;j++)piece(src,835,sw,24,x,110+j*20,165,21);
    // Vetas cortas y pequeños desconchones junto al marco.
    for(let n=0;n<65;n++){
      const u=x+18+Math.floor(rng()*126),v=83+Math.floor(rng()*129);
      box(u,v,2+Math.floor(rng()*4),3+Math.floor(rng()*22),rng()<.4?"#85604318":"#090e141a");
    }
    const k=x+(i%2?26:139);
    box(k-9,127,19,27,"#100e0fad");
    piece(476,757,34,36,k-10,125,21,22);
    box(k-2,146,4,7,"#100d0b");box(k-3,146,2,5,"#745035");
  }
  for(const x of [98,430,762,1094]){
    piece(1099,130,26,293,x-8,11,16,300);
    box(x-8,11,3,300,"#0a111483");
  }
  piece(98,591,996,21,98,1);
  piece(98,398,996,19,98,300);
  box(98,0,996,22,"#09151788");box(98,22,996,9,"#10151666");
  box(98,316,996,18,"#0b1112");
  // Continuación de los montantes existentes, con basas y herrajes de latón.
  for(const [x,w] of [[0,98],[1094,64],[1568,104]]){
    piece(1094,275,64,333,x,0,w,334);
    piece(1061,0,121,43,x,288,w,38);
    piece(450,748,86,52,x,4,w,56);
  }
  piece(0,273,27,330,0,0,28,334);
  box(0,0,1672,334,"#07161a35");
  for(const [y,h,a] of [[0,12,"77"],[12,15,"33"],[277,18,"22"],[295,25,"44"],[320,14,"99"]])
    box(0,y,1672,h,"#070f12"+a);
  return s;
}
// Las alas completan los marcos de los cuadros y prolongan el revestimiento.
function sideWall(){
  const [s,g]=makeSurface(620,627);
  for(let i=0;i<3;i++){
    g.drawImage(cabinetArt,98+332*i,0,332,334,0,i*209,620,209);
  }
  paintRect(g,0,0,620,627,"#07151777");
  g.drawImage(barBase,1094,0,64,627,0,0,64,627);
  g.drawImage(barBase,1094,0,64,627,556,0,64,627);
  return s;
}
function wings(img,left,width,extra,y,h,srcX=0,srcW=img.width,step=srcW*640/1672){
  if(extra<=0||h<=0)return;
  for(const dir of [-1,1]){
    c.save();c.translate(dir<0?left:left+width,y);c.scale(dir,1);
    for(let x=0;x<extra;x+=step){
      const size=Math.min(step,extra-x);
      c.drawImage(img,srcX,0,srcW*size/step,img.height,x-.35,0,size+.7,h);
    }
    c.restore();
  }
}
function drawBackBar(plane,aisle,left,width,now,visit=shop,top=shopView().top){
  barBase??=buildBar();
  cabinetArt??=makeCabinet();
  sideArt??=sideWall();
  const turn=plane.pose.turn,ground=aisle.height/aisleDepth;
  const height=240*turn,join=aisle.back-cabinetHeight*turn;
  const y=Math.min(plane.top,join),extra=Math.max(0,(width-640)/2);
  if(y-height>top){
    const wood=barFurniture().wood;
    for(let v=y-height;v>top;v-=360){
      for(let x=left;x<left+width;x+=640)
        c.drawImage(wood,0,0,Math.min(640,left+width-x)*2,720,x,v-360,Math.min(640,left+width-x)+.4,361);
    }
    rect(left,top,width,y-height-top+1,"#080f13aa");
    rect(left,y-height-7,width,7,"#100e0e");
  }
  if(turn===0){
    drawAisle(plane,aisle,left+extra,640);
    if(extra&&aisle.visible>0){
      c.save();c.beginPath();c.rect(left,aisle.back,width,aisle.visible+.5);c.clip();
      wings(aisleArt,left+extra,640,extra,aisle.back,aisle.height+.5,0,1280,640);
      c.restore();
    }
    return;
  }
  left+=extra;width=640;
  if(extra>0){
    c.save();c.beginPath();c.rect(left-extra,top,640+2*extra,plane.top-top+.5);c.clip();
    wings(sideArt,left,width,extra,y-height,height+.5);
    const frame=Math.min(extra,36);
    c.save();c.translate(left,y-height);c.scale(-1,1);
    c.drawImage(barBase,0,0,frame*1672/640,627,0,0,frame,height+.5);c.restore();
    c.save();c.translate(left+width,y-height);c.scale(-1,1);
    c.drawImage(barBase,1672-frame*1672/640,0,frame*1672/640,627,-frame,0,frame,height+.5);c.restore();
    wings(cabinetArt,left,width,extra,join,cabinetHeight*turn+1,90,680);
    if(aisle.visible>0){
      aisleArt??=edited.aisle||makeAisle();
      wings(aisleArt,left,width,extra,aisle.back,aisle.height+1,0,1280,640);
    }
    c.restore();
  }
  c.save();
  c.drawImage(barBase,0,0,1672,240*941/360,left,y-height,width,height+.5);
  drawWhiskyOnShelf(visit,left,y-height,width,height);
  c.beginPath();c.rect(left,y,width,plane.top-y+.5);c.clip();
  drawAisle(plane,aisle,left,width);
  if(join<plane.top){
    if(turn>0)c.drawImage(cabinetArt,left,join,width,cabinetHeight*turn+.6);
    rect(left,aisle.back,width,5*ground,"#09090a66");
  }
  c.restore();
  // El hueco se prolonga hacia el fondo, por detrás de los dos montantes.
  // El suelo de la barra y el del pasillo comparten origen y escala.
  const ceiling=y-height*155/240,base=aisle.back;
  // La cintura comparte la transformación de la estantería.
  const belt=y+6*height/240;
  const body=.88,leg=cabinetHeight*turn*body;
  c.save();
  c.translate(left,0);c.scale(width/640,1);
  c.beginPath();c.rect(443,ceiling,159,Math.min(base,plane.top)-ceiling+.5);
  c.rect(477,ceiling-10,63,11);c.clip();
  const wall=c.createLinearGradient(443,0,602,0);
  wall.addColorStop(0,"#171917");wall.addColorStop(.15,"#101a19");
  wall.addColorStop(.68,"#101a19");wall.addColorStop(1,"#171715");
  // Continuidad con la luz residual de la lámpara del fondo.
  rect(443,ceiling+14,159,base-ceiling-13,wall);
  for(let n=-10;n<14;n++){
    c.globalAlpha=ease(clamp01((n+10)/21));
    rect(443,ceiling+n,159,1.1,wall);
  }
  c.globalAlpha=1;
  rect(493,ceiling-5,43,20,wall);
  const end=base-98*ground;
  const side=17*ground;
  const floorDepth=base-end;
  if(floorDepth>0){
    c.save();c.beginPath();c.moveTo(443,base);c.lineTo(443+side,end);
    c.lineTo(602-side,end);c.lineTo(602,base);c.closePath();c.clip();
    aisleArt??=edited.aisle||makeAisle();
    c.drawImage(aisleArt,886,0,318,144,443,end,159,floorDepth);
    const shade=c.createLinearGradient(0,end,0,base);
    shade.addColorStop(0,"#101a19");shade.addColorStop(.65,"#101919cb");shade.addColorStop(1,"#0c0b0ce0");
    rect(443,end,159,floorDepth,shade);c.restore();
  }
  for(const x of [444,448,593,599]){
    rect(x,ceiling,2,base-ceiling,"#070b0b55");
    rect(x+2,ceiling,1,base-ceiling,"#64422c33");
  }
  c.restore();
  // El personaje completo comparte un eje y un único plano de apoyo.
  const visibility=ease(clamp01((turn-.09)/.34));
  if(!visibility||belt+leg+30*ground<ceiling)return;
  c.save();c.translate(left,0);c.scale(width/640,1);
  c.beginPath();c.rect(443,ceiling,159,plane.top-ceiling);c.clip();
  c.globalAlpha*=visibility;
  c.translate(519,0);c.scale(body,1);
  // Bajo el cinturón la silueta se pierde en la oscuridad del pasillo.
  const dark=c.createLinearGradient(0,belt-32,0,belt+leg+12);
  dark.addColorStop(0,"#080f1000");dark.addColorStop(.38,"#080f10e0");dark.addColorStop(1,"#080f1000");
  rect(-88,belt-32,180,leg+44,dark);
  c.save();c.translate(-518,belt);c.scale(1,body*height/240);
  c.translate(0,-240);drawBartender(now);c.restore();
  {
    c.save();c.translate(0,belt);c.scale(1,height/240);
    for(const dir of [-1,1]){
      c.save();c.scale(dir,1);
      rect(0,-14,34,8,"#19181588");
      rect(0,-10,33,8,"#191815");
      rect(0,-4,32,9,"#191815");
      rect(1,-11,25,7,"#211c18b0");
      rect(17,-10,5,11,"#121311");
      rect(23,-9,3,7,"#27211b");
      rect(0,-6,32,3,"#191713");
      rect(0,-2,32,7,"#100f0f");
      rect(1,5,28,4,"#121514");
      rect(8,-1,18,2,"#201b17");
      c.restore();
    }
    rect(-6,-2,12,7,"#35291f");rect(-4,-1,8,4,"#191613");rect(-1,0,6,1,"#483626");
    c.restore();
  }
  const shade=c.createLinearGradient(0,belt-28,0,belt+6);
  shade.addColorStop(0,"#090f1000");shade.addColorStop(1,"#090f10");
  rect(-40,belt-28,80,35,shade);
  c.restore();
}
function drawWood(plane,edge=plane.left){
  const {left,top,width,depth}=plane;
  const wood=counterGrain();
  // En panorámica sólo se prolongan los extremos de la madera.
  wings(wood,left,width,left-edge,top,depth+.3);
  c.drawImage(wood,left,top,width,depth);
}
function barCamera(now,plane){
  const {bottom,pose}=plane;
  barBase??=buildBar();
  const floorY=bottom+pose.front;
  const aisle=aisleProjection(plane,floorY);
  const {extra}=shopView();
  drawBackBar(plane,aisle,-extra,640+2*extra,now);
  // Por debajo del borde aparecen las mismas caras que en el trayecto.
  const art=barFurniture();
  c.save();
  c.translate(0,floorY);
  drawBarFloor(art.wood,pose,shopView().bottom-floorY);
  if(pose.front>0)c.drawImage(art.front,0,pose.lip,640,pose.front+.5);
  wings(art.front,0,640,extra,pose.lip,pose.front+.5);
  for(let i=0;i<3;i++)drawStool(i,pose,320,0,640);
  c.restore();
  drawWood(plane,-extra);
  drawBarProps(plane,shop,now);
}
function advanceCamera(seconds){
  // Dejar en la encimera cualquier disco levantado antes de empezar el giro.
  const rest=shop.settling;
  if(rest){
    const used=Math.min(seconds,.105-rest.time);
    rest.time+=used;seconds-=used;
    const k=1-ease(rest.time/.105);
    for(let i=0;i<3;i++){
      shop.lift[i]=rest.lift[i]*k;
      shop.tilt[i]=rest.tilt[i]*k;
    }
    if(rest.time<.105)return true;
    shop.settling=null;
  }
  const step=Math.min(seconds/.85,Math.abs(shop.zoom-shop.travel));
  shop.travel+=Math.sign(shop.zoom-shop.travel)*step;
  if(Math.abs(shop.zoom-shop.travel)<1e-6)shop.travel=shop.zoom;
  if(shop.leaving&&!shop.travel){closeShop(shop.animateExit);return false}
  return true;
}
// El centro del paño describe un arco al girar y penetra unos píxeles en cada pasada.
function wipePose(phase){
  const turn=-.245*Math.cos(phase),slide=3.5*Math.sin(phase-.2);
  const cos=Math.cos(turn),sin=Math.sin(turn);
  return {turn,slide,x:1331+(26+slide)*cos,y:526+(26+slide)*sin};
}
let fogLayer;
const mistColors=["#a19d89","#91a398","#84958e","#758580","#546965"];
function glassMist(phase){
  // Agrupar las celdas antes de escalar evita líneas entre píxeles transparentes.
  const [layer,g]=fogLayer??=makeSurface(38,27);
  g.clearRect(0,0,38,27);
  // Pasadas anteriores en coordenadas del vaso. El vaho reaparece de forma
  // gradual y el recorrido es el mismo independientemente de los FPS.
  const trail=[];
  for(let n=0;n<7;n++)trail.push(wipePose(phase-n*.36));
  for(let x=1332;x<1408;x+=2){
    const u=(x-1332)/68;
    const top=500+Math.round(4*u)*2,bottom=552-Math.round(2*u)*2;
    for(let y=top;y<=bottom;y+=2){
      const v=(y-527-u*2)/(27-u*6);
      if(x<1332+6*Math.sqrt(Math.max(0,1-v*v))||x>1401+7*Math.sqrt(Math.max(0,1-v*v)))continue;
      let clear=0;
      for(let n=0;n<trail.length;n++){
        const w=trail[n],dx=x-w.x,dy=y-w.y;
        const d=(dx/24)**2+((dy-dx*w.turn)/13)**2;
        clear=Math.max(clear,clamp01((1.28-d)*2)*(1-n/7));
      }
      // Franjas de luz cilíndricas y gotas fijas en el vidrio.
      const band=v<-.78?0:v<-.46?1:v<.18?2:v<.6?3:4;
      const tint=mistColors[band];
      const grain=(x*13+y*23+x*y)%31;
      const opacity=(.57+u*.14+(grain<4?.09:0))*(1-clear);
      g.globalAlpha=.1+.9*opacity;
      g.fillStyle=grain===5&&v>-.7&&v<.78?"#b6bdb0":tint;
      g.fillRect((x-1332)/2,(y-500)/2,1,1);
    }
  }
  c.drawImage(layer,1332,500,76,54);
  for(const [x,y] of [[1382,516],[1394,532],[1376,540],[1358,506],[1388,524]]){
    rect(x,y,2,4,"#415755af");rect(x,y,2,2,"#ced0b4b5");
  }
  // Fondo grueso del vaso y reflejos de las lámparas.
  rect(1396,512,2,32,"#354342ac");rect(1398,516,2,22,"#abb2a276");
  rect(1404,516,2,20,"#c4b397a6");rect(1402,512,2,6,"#d6c4a6b0");
  rect(1332,500,12,2,"#c1a982");rect(1344,502,16,2,"#ae9b7a");
  rect(1360,504,18,2,"#948773");rect(1378,506,17,2,"#827968");
  rect(1395,508,9,2,"#8a806b");
  rect(1332,552,18,2,"#95886e");rect(1350,550,25,2,"#776d58");
  rect(1342,506,13,2,"#e6d5aa8a");rect(1355,508,6,2,"#ebd4a56a");
  rect(1378,526,12,2,"#e6ce905e");rect(1390,528,9,2,"#f2d89c95");
  rect(1388,512,5,2,"#f9db9fb5");
}
function polishGlass(phase,mask,joint){
  const {turn,slide}=wipePose(phase),glass=.013*Math.sin(phase-.3);
  const wrist=1292+slide,handY=524;
  const wx=1331+(wrist-1331)*Math.cos(turn)+2*Math.sin(turn);
  const wy=526+(wrist-1331)*Math.sin(turn)-2*Math.cos(turn);
  const gripX=1490+(wx-1490)*Math.cos(glass)-(wy-519)*Math.sin(glass);
  const gripY=519+(wx-1490)*Math.sin(glass)+(wy-519)*Math.cos(glass);
  c.save();
  joint(1224,529,Math.atan2(gripY-524,gripX-1224));
  c.translate(1224,529);c.scale((Math.hypot(gripX-1224,gripY-524)+5)/60,1);
  mask([[-5,4],[-1,-10],[10,-20],[23,-23],[55,-17],[55,21],[14,23],[0,18]]);
  c.drawImage(bar,1218,503,56,52,-6,-26,62,52);c.restore();
  c.save();joint(1490,519,glass);
  // Labio posterior, detrás de la mano.
  rect(1328,502,5,2,"#826c50");rect(1326,504,3,6,"#726045");
  rect(1324,510,2,34,"#766449");rect(1326,544,2,5,"#655943");
  rect(1328,549,4,3,"#796a55");
  function fold(color,points){
    c.fillStyle=color;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fill();
  }
  c.save();joint(1331,526,turn);c.translate(wrist,handY);
  // El extremo redondeado se ve a través del cristal.
  fold("#473b2d",[[8,-10],[36,-14],[56,-12],[69,-8],[74,-3],[74,6],[69,12],[58,14],[28,11],[8,5]]);
  fold("#756043",[[17,-10],[40,-13],[57,-11],[68,-7],[72,-2],[67,3],[56,0],[44,1],[32,6]]);
  fold("#907656",[[26,-10],[44,-12],[59,-10],[65,-7],[51,-8],[43,-6],[33,-6]]);
  fold("#5f4e38",[[42,3],[54,0],[68,4],[72,9],[60,6],[48,8],[38,7]]);
  c.restore();
  glassMist(phase);
  // La mano de apoyo se superpone al fondo del vaso, sin arrastrar el cristal original.
  c.save();
  mask([[1396,507],[1398,499],[1418,499],[1438,510],[1471,497],[1494,503],
        [1502,518],[1497,537],[1485,544],[1446,545],[1431,565],[1402,570],
        [1373,560],[1373,550],[1382,545],[1401,544],[1416,531],[1416,516],[1404,510]]);
  c.drawImage(bar,1372,496,135,76,1372,496,135,76);c.restore();
  // El peso del paño mantiene el bajo vertical, con un pequeño retraso al invertir el giro.
  c.save();joint(1331,526,turn);c.translate(wrist,handY);
  const tail=50*turn+5*Math.sin(phase-.8);
  fold("#392f24",[[-16,9],[-12,-1],[1,-10],[25,-15],[40,-13],[32,5],[34+tail,40],[43+tail,64],[31+tail,68],[15+tail,79],[8+tail,75],[-13+tail,62],[-9,31]]);
  fold("#69563f",[[-15,8],[-9,-3],[4,-10],[26,-14],[38,-12],[26,-7],[10,10],[-5,42],[-12,35]]);
  fold("#846c50",[[-13,7],[-7,-1],[5,-9],[25,-13],[15,-7],[7,2],[-8,16],[-13,26]]);
  fold("#574731",[[2,14],[17,-6],[28,-11],[18,1],[10,20],[3+tail,66],[-10+tail,60],[-4,34]]);
  fold("#483a2b",[[12,21],[24,-3],[34,-10],[26,1],[18,30],[12+tail,72],[5+tail,68]]);
  fold("#776046",[[27,0],[37,-9],[31,8],[30,31],[34+tail,61],[26+tail,66],[12+tail,76],[15+tail,56],[23,28]]);
  fold("#8a7052",[[25,12],[29,3],[27,27],[21+tail,56],[15+tail,64],[19,31]]);
  fold("#564531",[[31,23],[35,33],[41+tail,63],[35+tail,65],[32+tail,48]]);
  c.restore();
  // Labio delantero: la línea de cristal pasa delante del trapo.
  rect(1332,502,3,3,"#bca884");rect(1334,504,2,7,"#bca884");
  rect(1336,510,2,32,"#ccbda1");rect(1336,514,2,9,"#efe1bb");
  rect(1334,542,2,7,"#a69b83");rect(1332,548,2,4,"#968469");
  c.restore();
}
let aisleArt;
function makeAisle(){
  const [s,g]=makeSurface(1280,144),rand=seedRandom(731);
  for(let i=0;i<24;i++){
    const x=i*56;
    paintRect(g,x,0,56,144,["#41291e","#513427","#392820","#4b3225"][i%4]);
    paintRect(g,x,0,2,144,"#1b1412");paintRect(g,x+2,0,2,144,"#97623e60");
    for(let n=0;n<65;n++)paintRect(g,x+4+Math.floor(rand()*50),Math.floor(rand()*144),1+Math.floor(rand()*2),1+Math.floor(rand()*33),rand()<.5?"#150d1359":"#c483442a");
    const j=Math.floor(rand()*143);paintRect(g,x,j,56,2,"#201310");paintRect(g,x+5,j+4,2,2,"#171216");
  }
  const shade=g.createLinearGradient(0,0,0,144);
  shade.addColorStop(0,"#090809ea");shade.addColorStop(.42,"#120d0c55");shade.addColorStop(1,"#07070ae0");
  paintRect(g,0,0,1280,144,shade);
  return s;
}
function drawBartender(now){
  c.save();c.beginPath();
  for(const [x,y] of [[455,216],[454,178],[467,142],[494,126],[490,101],[502,84],[533,84],[545,99],[541,126],[567,143],[587,184],[586,211],[550,227],[550,240],[485,240],[485,220]])c.lineTo(x,y);
  c.closePath();c.clip();
  c.drawImage(barBase,0,0,640,360);
  c.save();c.scale(640/1672,360/941);
  const t=now/1000;
  const phase=3.45*t+.28*Math.sin(t*1.7),stroke=Math.sin(phase),breath=Math.sin(2*t);
  // Capas articuladas. El torso pivota en la cintura y la cabeza sigue el gesto con retraso.
  function joint(x,y,a){
    c.translate(x,y);c.rotate(a);c.translate(-x,-y);
  }
  // Las máscaras quedan dentro del contorno. Ni la pared ni la lámpara se repintan.
  function mask(points){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.clip();
  }
  c.save();
  mask([[1240,373],[1296,341],[1402,341],[1462,375],[1443,493],[1263,493]]);
  joint(1350,620,.007*stroke);c.translate(0,1.8*breath);
  c.drawImage(barBase,1220,320,265,185,1220,320,265,185);c.restore();
  c.save();
  mask([[1284,278],[1306,234],[1347,219],[1388,234],[1410,277],[1394,341],[1368,367],[1320,367],[1292,331]]);
  joint(1348,351,.018*Math.sin(phase-.55));c.translate(0,1.5*Math.cos(phase-.4));
  c.drawImage(bar,1270,210,157,166,1270,210,157,166);c.restore();
  polishGlass(phase,mask,joint);
  c.restore();c.restore();
}
// Guardar el canto fuera del decorado. La parte de metal cubierta por el
// cigarrillo en la lámina original se toma del lado opuesto de la cubeta.
let ashtrayFront;
function makeAshtrayFront(){
  const [face,g]=makeSurface(100,37);
  g.drawImage(bar,1415,623,100,37,0,0,100,37);
  g.translate(100,0);g.scale(-1,1);
  g.drawImage(bar,1415,623,38,37,0,0,38,37);
  return face;
}
// El centro del pie queda pegado a la madera. Al inclinarse la vista
// se acorta la altura de los objetos y se descubre su cara superior.
function drawBarProps(plane,visit,now){
  drawAshtray(plane.point(ashFoot.x,ashFoot.y),plane.sx,plane.pose,visit,now);
}
function drawAshtray(foot,size,pose,visit,now,skin=edited.ash){
  const t=now/1000,{turn:upright,floorScale:k}=pose;
  const depth=51*k,wall=25*upright,insideDepth=depth-3;
  c.save();c.translate(foot.x,foot.y);c.scale(size,size);
  pixelOval(0,0,20,20*k,"#160f0ba0");

  c.scale(640/1672,360/941);
  c.translate(-1555,-622-wall);
  // El canto anterior oculta la punta al inclinar el cigarrillo.
  pixelOval(1555,622+wall,51,depth,"#48301b");
  for(let n=Math.ceil(wall);n>0;n-=2)pixelOval(1555,622+n,50,depth,"#926033");
  if(skin){
    c.save();c.translate(1555,622);c.scale(1672/640,k*941/360);
    c.drawImage(skin,-21,-19,56,40);c.restore();
  }else{
    pixelOval(1555,622,51,depth,"#d3904b");
    pixelOval(1555,622,47,insideDepth,"#392316");
    pixelOval(1555,624,41,depth-6,"#533420");
    for(let j=0;j<7;j++)rect(1533+j*4,623+Math.floor(Math.sin(j)*depth*.35),3,2,j%2?"#7f7061":"#231918");
  }
  if(upright>0){
    c.save();c.globalAlpha*=upright;
    c.translate(1555,622+depth-14);c.scale(1,wall/26);
    c.beginPath();c.moveTo(-50,0);c.lineTo(-34,10);c.lineTo(0,13);c.lineTo(42,9);
    c.lineTo(49,4);c.lineTo(49,28);c.lineTo(34,35);c.lineTo(-20,36);c.lineTo(-49,28);
    c.closePath();c.clip();c.drawImage(ashtrayFront??=makeAshtrayFront(),-50,0);
    c.restore();
  }
  if(!skin){
    c.translate(1555,622);
    drawCigarette(pose,visit,t,insideDepth);
  }
  c.restore();
}
// Coordenadas locales en píxeles de la ilustración, con el origen en el
// centro de la boca. El papel y la brasa giran sobre la misma ranura.
const cigaretteAxis=Math.atan2(16,41),cigaretteReach=Math.hypot(41,16);
function cigarettePose(pose,tip){
  const k=pose.floorScale,u=pose.turn,tilt=.265*ease(tip);
  const x=44,y=17*k-2*u;
  const dx=Math.cos(tilt)*Math.cos(cigaretteAxis);
  const dy=Math.cos(tilt)*Math.sin(cigaretteAxis)*k-Math.sin(tilt)*u;
  return {x,y,angle:Math.atan2(dy,dx),length:Math.hypot(dx,dy),
    ember:x-cigaretteReach*dx,ey:y-cigaretteReach*dy};
}
function ashParticle(pose,visit,j){
  const release=.025+j*.016;
  const f=clamp01((visit.ashTime-release)/.26);
  if(!f)return null;
  const tip=1-(1-(visit.ashStart??0))*Math.exp(-12*release);
  const origin=cigarettePose(pose,tip);
  const x=-9-3*j,y=6*pose.turn-(5+(j*7)%12)*pose.floorScale;
  return {x:Math.round(mix(origin.ember-3,x,f)),y:Math.round(mix(origin.ey+1,y,f*f))};
}
function drawCigarette(pose,visit,t,insideDepth){
  const {x,y,angle,length,ember,ey}=cigarettePose(pose,visit.tip);
  c.save();
  // La ceniza sólo puede verse dentro de la elipse interior, también al
  // cambiar de cámara después de que los fragmentos se hayan depositado.
  c.beginPath();c.ellipse(0,0,47,insideDepth,0,0,2*Math.PI);c.clip();
  for(let j=0;j<5;j++){
    const p=ashParticle(pose,visit,j);
    if(p)rect(p.x-1,p.y-1,3,2,j%2?"#a59a80":"#69594a");
  }
  c.restore();

  c.save();
  // El labio anterior oculta tanto el papel como el resplandor. El recorte
  // baja sólo en la muesca de apoyo y se abre para el filtro exterior.
  c.beginPath();c.moveTo(-50,-132);c.lineTo(-50,0);
  for(let i=-47;i<=44;i++){
    const rim=insideDepth*Math.sqrt(1-(i/47)**2);
    const slot=12*ease(clamp01((i-30)/14));
    c.lineTo(i,Math.floor(rim+slot)+1);
  }
  c.lineTo(45,50);c.lineTo(100,50);c.lineTo(100,-132);c.closePath();c.clip();
  c.save();
  c.translate(x,y);c.rotate(angle);c.scale(length,1);c.rotate(-cigaretteAxis);c.translate(-1509,-639);
  // El original comparte píxeles con el borde dorado de la cubeta. Rodear
  // sólo la brasa y completar el trozo de papel que tapaba ese borde.
  c.beginPath();c.moveTo(1474,630);c.lineTo(1484,633);c.lineTo(1484,639);
  c.lineTo(1474,634);c.closePath();c.fillStyle="#3b2b1d";c.fill();
  rect(1476,632,5,2,"#80613e");rect(1479,634,3,2,"#6e563c");
  c.beginPath();
  for(const [a,b] of [[1461,623],[1465,618],[1473,617],[1479,621],[1485,622],
    [1513,633],[1543,644],[1548,650],[1544,661],[1536,661],[1510,650],
    [1481,638],[1480,633],[1474,631],[1466,630],[1461,627]])c.lineTo(a,b);
  c.closePath();c.clip();c.drawImage(bar,1458,614,92,50,1458,614,92,50);
  c.restore();
  const pulse=.5+.5*Math.sin(t*3.1+Math.sin(t*2.2));
  c.globalAlpha=.4+pulse*.6;
  rect(ember-4,ey-3,7,6,"#ef4a13");rect(ember-2,ey-2,3,3,"#ffcf68");
  if(pulse>.7)rect(ember+2,ey+1,2,2,"#ffac34");
  for(let n=0;n<36;n++){
    const u=n/36,age=t-u*2.7;
    const dx=u*(9*Math.sin(age*3.4)+14*Math.sin(age*1.7)+15)+Math.sin(n*.29-t*3)*2;
    c.globalAlpha=(1-u)*pose.turn*(.26+.12*Math.sin(age*5.2));
    rect(ember+Math.round(dx/2)*2,ey-6-n*3,4+Math.floor(u*6),4,"#b7cad0");
    if(n>7)rect(ember+Math.round(dx)+Math.floor(Math.sin(age*4)*6),ey-n*3,3,4,"#83989f");
  }
  c.restore();
}
function shopPanel(x,y,w,h,fill,border){
  rect(x+2,y+3,w,h,"#090709bd");rect(x,y,w,h,border);
  rect(x+1,y+1,w-2,h-2,"#191417");rect(x+2,y+2,w-4,h-4,fill);
}
function buttonSkin(str,x,y,w,h,color,over){
  if(edited.button&&!over)c.drawImage(edited.button,x,y,w,h+2);else{
  pixelBox(x,y+2,w,h,"#0e0e10");
  pixelBox(x,y,w,h,over?"#ffda82":"#aa8455");
  pixelBox(x+2,y+2,w-4,h-4,over?"#86502c":color,2);
  }
  label(str,x+w/2,y+h/2+.5,10,over?"#fff3d4":"#ffe6b7","center");
}
function shopButton(id,str,x,y,w,color="#28463f",disabled=false){
  shop.buttons.push({id,x,y,w,h:24,disabled});
  if(disabled){
    pixelBox(x,y+2,w,24,"#101010");
    pixelBox(x,y,w,24,"#767576");
    pixelBox(x+2,y+2,w-4,20,"#414143",2);
    label(str,x+w/2,y+12,10,"#aaa9a7","center");
  }else buttonSkin(str,x,y,w,24,color,shop.hover===id);
}
function drawShopBalance(){
  const y=shopView().top;
  shopPanel(476,y+10,99,21,"#211a18","#997142");
  label(shop.wallet.cash+" MONEDAS",525,y+21,10,"#ffcf6a","center");
}
function priceTag(price,x,y,disabled){
  shopPanel(x-39,y,78,19,disabled?"#28282a":"#231b1c",disabled?"#736f6d":"#bb9157");
  label(price+" MONEDAS",x,y+10,10,disabled?"#bab6b1":"#ffd06a","center");
}
function canBuyDrink(i){
  return !!drinks[i]&&!shop.sold[i]&&drinkCount(shop.wallet)<3&&shop.wallet.cash>=drinks[i].price;
}
function info(i,x,y){
  const d=drinks[i];
  pixelBox(x+2,y+3,142,58,"#130f10");
  pixelBox(x,y,142,58,"#c99757");pixelBox(x+2,y+2,138,54,"#221918");
  rect(x+4,y+4,134,17,d.ink);
  label(d.title,x+71,y+13,11,"#fff0c1","center");
  rect(x+4,y+22,134,18,"#e1cfab");
  label("Efecto por definir",x+71,y+31,9,"#392522","center");
  label(d.rarity,x+71,y+48,9,d.edge,"center");
}
function drinkPanel(){
  return {hover:-1,selected:-1,deploy:0,turn:[0,0,0],lift:[0,0,0],point:null};
}
const tableDrinks=drinkPanel();
function drinkCount(wallet){return wallet.inventory.reduce((a,b)=>a+b,0)}
function panelLayout(inBar){
  if(inBar){
    const y=shopView().bottom-80;
    return {x:12,y,w:170,h:62,cx:47,cy:y+32,dx:50,dy:0,r:15};
  }
  const margin=39+ox/scale,w=Math.min(152,margin-18);
  const x=39-(margin+w)/2,y=Math.max(54,94-oy/scale);
  // Reservar espacio bajo el contador para la guía de controles.
  const h=Math.min(362,hudLayout().bottom-(w<111?56:96))-y;
  const dy=Math.round(h*.31);
  return {x,y,w,h,cx:x+w/2,cy:y+h/2-dy,dx:0,dy,r:Math.floor(Math.min(w*.33,dy*.4))};
}
function slot(l,i){return {x:l.cx+l.dx*i,y:l.cy+l.dy*i}}
function inside(p,x,y,w,h){return p&&p.x>=x&&p.y>=y&&p.x<=x+w&&p.y<=y+h}
function sellBox(panel,inBar){
  const l=panelLayout(inBar);
  const {x,y}=slot(l,panel.selected);
  const w=Math.min(l.w-4,82);
  return {x:Math.max(l.x+2,x-w/2),y:y+l.r+1,w,h:22};
}
function panelHit(panel,wallet,point,inBar){
  const l=panelLayout(inBar),b=sellBox(panel,inBar);
  if(panel.selected>=0&&panel.deploy>.7&&inside(point,b.x,b.y,b.w,b.h))return "sell";
  for(let i=0;i<3;i++){
    const center=slot(l,i);
    if(wallet.inventory[i]&&point&&Math.hypot(point.x-center.x,point.y-center.y)<l.r+4)return i;
  }
  return -1;
}
function panelInput(panel,wallet,point,click,inBar){
  const l=panelLayout(inBar);
  panel.point=point;
  const hit=panel.hover=panelHit(panel,wallet,point,inBar);
  if(click){
    if(hit==="sell"){
      const i=panel.selected;
      if(wallet.inventory[i]>0){
        wallet.inventory[i]--;wallet.cash+=Math.floor(drinks[i].price/2);
        if(inBar)saveCheckpoint();
      }
      panel.hover=-1;panel.selected=-1;panel.deploy=0;
    }else if(panel.selected!==hit){panel.selected=hit;panel.deploy=0}
    else panel.selected=-1;
  }
  return hit!==-1||inside(point,l.x,l.y,l.w,l.h);
}
function animatePanel(panel,seconds,inBar){
  const l=panelLayout(inBar),k=1-Math.exp(-seconds*19);
  panel.deploy=clamp01(panel.deploy+seconds*(panel.selected>=0?6:-9));
  for(let i=0;i<3;i++){
    const over=panel.hover===i;
    const side=over?(panel.point.x-slot(l,i).x)/l.r:0;
    panel.turn[i]+=(side*.12-panel.turn[i])*k;
    panel.lift[i]+=((panel.selected===i?1:over?.65:0)-panel.lift[i])*k;
  }
}
const miniFelt="#117faf";
function miniDiamonds(x,y,w,h,p){
  function diamond(cx,cy){
    const u=Math.round(cx),v=Math.round(cy);
    rect(u-1,v,3,1,"#ffdf9f");
    rect(u,v-1,1,3,"#ffdf9f");
  }
  for(const i of [1,2,3,5,6,7]){
    const cx=x+p+(w-2*p)*i/8;
    diamond(cx,y+2);diamond(cx,y+h-3);
  }
  for(const i of [1,2,3]){
    const cy=y+p+(h-2*p)*i/4;
    diamond(x+2,cy);diamond(x+w-3,cy);
  }
}
function drawPanel(panel,wallet,inBar){
  const l=panelLayout(inBar);
  {
    const {x,y,w,h}=l;
    const rail=Math.round(Math.min(w*.1,h*.14,12)),p=Math.floor(rail*.65);
    if(!inBar&&edited.miniSide)c.drawImage(edited.miniSide,x,y,w,h+4);
    else if(inBar&&edited.mini)c.drawImage(edited.mini,x,y,w,h+3);
    else{
    pixelBox(x,y+3,w,h,"#060a10",6);
    pixelBox(x,y,w,h,"#39211b",6);
    pixelBox(x+2,y+2,w-4,h-4,"#885131",5);
    pixelBox(x+rail*.55,y+rail*.55,w-rail*1.1,h-rail*1.1,"#054668",3);
    rect(x+rail,y+rail,w-2*rail,h-2*rail,miniFelt);
    rect(x+rail,y+rail,w-2*rail,2,"#095e92");
    rect(x+rail,y+h-rail-2,w-2*rail,2,"#2aa3ce");
    for(const dx of [p,w-p]){
      for(const dy of (inBar?[p,h-p]:[p,h/2,h-p])){
        pixelDisc(x+dx,y+dy,p,"#c08b4d");
        pixelDisc(x+dx,y+dy,p-1,"#4b382d");
        pixelDisc(x+dx,y+dy,p-2,"#09131a");
      }
      if(!inBar)for(const n of [1,2,3,5,6,7])rect(x+(dx===p?3:w-5),y+n*h/8,2,2,"#ffdd9e");
    }
    if(inBar)miniDiamonds(x,y,w,h,p);
    if(inBar)for(const dy of [p,h-p]){
      pixelDisc(x+w/2,y+dy,p,"#aa8148");pixelDisc(x+w/2,y+dy,p-1,"#081319");
    }
    }
    label(drinkCount(wallet)+"/3",x+w,y+h+10,11,"#fff","right");
  }
  for(let i=0;i<3;i++){
    const {x,y}=slot(l,i),n=wallet.inventory[i]-Number(inBar&&shop?.purchase?.i===i),r=l.r;
    if(!(inBar?edited.mini:edited.miniSide)){
    pixelDisc(x,y,r,"#42aacf");
    pixelDisc(x,y,r-1,inBar?"#171614":"#063857");
    pixelDisc(x,y+1,r-3,"#105d86");
    }
    if(n<=0)continue;
    const a=drinks[i].art??=edited['drink'+i]||coasterArt(i);
    c.save();c.translate(x,y-3*panel.lift[i]);c.rotate(panel.turn[i]);
    if(panel.lift[i]>.05){c.shadowColor="#e9b560";c.shadowBlur=panel.lift[i]*10}
    if(!drinks[i].mini){
      const [mini,g]=makeSurface(28,28);g.drawImage(a,0,0,28,28);drinks[i].mini=mini;
    }
    c.drawImage(drinks[i].mini,-r,-r,r*2,r*2);c.restore();
    if(n>1)label("×"+n,x+r-4,y+8,8,"#fff","center");
  }
  if(panel.selected>=0){
    const b=sellBox(panel,inBar),t=ease(panel.deploy);
    c.save();c.globalAlpha=t;
    buttonSkin((b.w<70?"Venta ":"Vender · ")+Math.floor(drinks[panel.selected].price/2),b.x,b.y-(1-t)*15,b.w,b.h,"#692c25",panel.hover==="sell");
    c.restore();
  }
  if(Number.isInteger(panel.hover)&&panel.hover>=0){
    const i=panel.hover;
    const pos=slot(l,i);
    info(i,inBar?Math.max(6,pos.x-71):l.x+l.w+5,inBar?l.y-63:pos.y-29);
  }
}
function coasterPose(i,plane=shopPlane(shop.travel)){
  const p=drinkOnWood(plane,i),lift=shop.lift[i];
  const grow=1+lift*mix(.07,.22,plane.overhead);
  return {...p,base:p.y,y:p.y-lift*mix(3,6,plane.overhead),r:p.r*grow,h:p.h*grow};
}
function purchasePose(flight){
  const {i,from,t}=flight,layout=panelLayout(true),dest=slot(layout,i);
  const u=ease(t),arc=Math.sin(Math.PI*u);
  return {
    x:mix(from.x,dest.x,u),y:mix(from.y,dest.y,u)-76*arc,
    r:mix(from.r,layout.r,u),angle:from.angle*(1-u)+2*Math.PI*u,
    lift:arc
  };
}
function drawPurchase(){
  const flight=shop.purchase;
  if(!flight)return;
  const {x,y,r,angle,lift}=purchasePose(flight);
  const art=drinks[flight.i].art??=edited['drink'+flight.i]||coasterArt(flight.i);
  c.save();
  c.fillStyle="#0b080677";c.beginPath();c.ellipse(x,y+3+13*lift,r,r*.79,0,0,7);c.fill();
  c.translate(x,y);c.rotate(angle);
  c.fillStyle="#613717";c.beginPath();c.arc(0,0,r+.5,0,2*Math.PI);c.fill();
  c.drawImage(art,-r,-r,r*2,r*2);c.restore();
}
function drawCoaster(i,plane){
  const d=drinks[i],p=coasterPose(i,plane);
  if(shop.sold[i])return;
  if(shop.selected===i){
    const t=ease(shop.deploy);
    c.save();c.globalAlpha=t;
    const py=p.base-64-26*t;
    const disabled=!canBuyDrink(i);
    priceTag(d.price,p.x,py,disabled);
    shopButton("buy",drinkCount(shop.wallet)>=3?"Lleno":"Comprar",p.x-50,p.base+46+17*t,100,d.ink,disabled);
    c.restore();
  }
  const outline=!shop.zoom&&(shop.hover==="counter"||Number.isInteger(shop.hover)&&shop.hover>=0);
  const above=shop.travel===1;
  drawWoodDisc(i,p,above?shop.tilt[i]:0,shop.tilt[i]*(above?.14:1),outline);
}
// Misma sombra, espesor y dibujo durante el recorrido y la compra.
function drawWoodDisc(i,p,yaw=0,angle=0,outline=false){
  const d=drinks[i],cos=Math.cos(yaw),sin=Math.sin(yaw);
  d.art??=edited['drink'+i]||coasterArt(i);
  c.save();
  c.fillStyle="#08060ac2";c.beginPath();
  c.ellipse(p.x,p.base??p.y,p.r+.55,p.h+.55,0,0,7);c.fill();
  // La base descansa sobre su veta. El canto y la cara se alzan desde ella.
  c.translate(p.x,p.y-p.edge);c.rotate(angle);
  if(outline){
    c.beginPath();
    c.ellipse(0,0,p.r+.4,p.h+.4,0,Math.PI,2*Math.PI);
    c.ellipse(0,p.edge,p.r+.4,p.h+.4,0,0,Math.PI);
    c.closePath();c.strokeStyle="#fff";c.lineWidth=1.15;c.stroke();
  }
  for(let k=4;k>0;k--){
    c.fillStyle=k===4?"#1e1210":k===1?"#c99757":"#815232";
    c.beginPath();c.ellipse(k*sin-p.r*sin*.16,k*p.edge/4,p.r*cos*.99,p.h*.99,0,0,7);c.fill();
  }
  if(Math.abs(yaw)<.012){
    c.drawImage(d.art,-p.r,-p.h,p.r*2,p.h*2);
  }else{
    // Proyección de cada columna del dibujo al inclinar el disco.
    const project=u=>p.r*u*cos/(1+u*sin*.16);
    for(let j=0;j<128;j++){
      const u=j/64-1,h=p.h/(1+u*sin*.16),x=project(u);
      c.drawImage(d.art,j,0,1,128,x,-h,project(u+1/64)-x+.24,2*h);
    }
  }
  c.restore();
}
function shopResources(){
  // Al ganar se ve la dotación de la próxima ronda. La visita de prueba
  // parte de lo que queda en la mesa y sólo cambia su copia.
  const w=shop.whisky;
  const available=shop.preview?hands-run.gripBonus:handLimit;
  const count=available+shop.wallet.gripBonus;
  const t=w.elapsed-whiskyRewardAt;
  const gain=w.sold&&t>=0&&t<.62;
  return {
    shots:shop.preview?shotLimit-shots:shotLimit,
    grips:gain?"+1":count-Number(w.sold&&t<0),
    pop:gain?Math.sin(Math.PI*clamp01(t/.52)):0
  };
}
function drawShopResources(){
  const stats=shopResources(),focus=shop.whisky.zoom;
  c.save();
  c.setTransform(scale*density,0,0,scale*density,ox*density,oy*density);
  resourceCard(-1,stats.shots,0,focus);
  resourceCard(1,stats.grips,0,focus,stats.pop);
  c.restore();
}
function drawShop(now,sceneOnly=false,withCoasters=true){
  const {s,x,y,top,bottom}=shopView();
  c.setTransform(1,0,0,1,0,0);if(sceneOnly==="hud")c.clearRect(0,0,canvas.width,canvas.height);else rect(0,0,canvas.width,canvas.height,"#090809");
  c.setTransform(s*density,0,0,s*density,x*density,y*density);
  c.save();c.imageSmoothingEnabled=false;
  shop.buttons=[];
  const plane=shopPlane(shop.travel);
  if(whiskyActive()&&sceneOnly!=="hud"){
    drawWhiskyView(now,plane);
    c.restore();drawShopResources();return;
  }
  if(sceneOnly!=='hud')barCamera(now,plane);
  if(sceneOnly===true){if(withCoasters)for(let i=0;i<3;i++)drawCoaster(i,plane);c.restore();return}
  if(shop.travel>.5){
    c.save();c.globalAlpha=2*shop.travel-1;
    label("POSAVASOS",320,top+20,16,"#f7d395","center");
    shopButton("back","‹  Barra",416,bottom-47,68);
    c.restore();
  }
  if(sceneOnly!=='hud')for(let i=0;i<3;i++)drawCoaster(i,plane);
  shopPanel(12,top+10,152,21,"#1b1716","#997142");
  label(shop.preview?"TIENDA · PRUEBA":"RONDA "+roundNumber()+" COMPLETADA",88,top+21,10,"#f4cf90","center");
  drawShopBalance();
  if(!shop.preview)shopButton("next","Siguiente ronda",492,bottom-47,136);
  else if(shop.travel<.5){
    c.save();c.globalAlpha=1-2*shop.travel;
    shopButton("next","Volver a la mesa",492,bottom-47,136);
    c.restore();
  }
  if(Number.isInteger(shop.hover)&&shop.hover>=0){
    const i=shop.hover,p=coasterPose(i,plane);
    const x=p.x-p.r-152;
    info(i,x<4?p.x+p.r+10:x,p.y-29);
  }
  drawPanel(shop.owned,shop.wallet,true);
  if(shop.hover==="whisky")whiskyInfo(223,169);
  if(sceneOnly!=='hud')drawPurchase();
  c.restore();
  drawShopResources();
}
function shopHit(point){
  if(!point||shop.purchase||shop.travel!==shop.zoom)return -1;
  if(whiskyActive()&&!whiskyReady())return -1;
  if(!shop.zoom&&!whiskyActive()&&!shop.whisky.sold&&onWhisky(point))return "whisky";
  if(!whiskyActive()&&!shop.zoom&&inside(point,ashFoot.x-3,ashFoot.y-15,37,17))return "cigarette";
  for(const b of shop.buttons)if(inside(point,b.x,b.y,b.w,b.h))return b.disabled?"disabled":b.id;
  if(whiskyActive())return -1;
  for(let i=0;i<3;i++){
    const p=coasterPose(i);
    if(!shop.sold[i]&&((point.x-p.x)/(p.r+2))**2+((point.y-p.y)/Math.max(14,p.h+5))**2<=1)return i;
  }
  const {extra}=shopView();
  if(!shop.zoom&&inside(point,-extra,240,640+2*extra,24))return "counter";
  return -1;
}
function changeView(top){
  if(shop.travel===shop.zoom&&shop.zoom!==top&&
    shop.lift.some((v,i)=>!shop.sold[i]&&(v>.005||Math.abs(shop.tilt[i])>.005))){
    shop.settling={lift:shop.lift.slice(),tilt:shop.tilt.slice(),time:0};
  }else shop.settling=null;
  shop.zoom=top;shop.hover=shop.selected=-1;
  shop.pointer=null;shop.buttons=[];shop.deploy=0;
  if(!shop.settling){shop.tilt.fill(0);shop.lift.fill(0)}
  shop.owned=drinkPanel();
}
function shopPointer(e,click=false){
  const view=shopView();
  const pt=shop.pointer={x:(e.clientX-view.x)/view.s,y:(e.clientY-view.y)/view.s};
  if(shop.purchase||shop.travel!==shop.zoom)return;
  if(!whiskyActive()&&panelInput(shop.owned,shop.wallet,pt,click,true)){
    if(click)shop.selected=-1;
    return;
  }
  const hit=shop.hover=shopHit(pt);
  if(!click)return;
  if(hit==="disabled"||hit==="cigarette")return;
  if(hit==="whisky"){focusWhisky();return}
  if(whiskyActive()){
    if(hit==="buyWhisky")buyWhisky();
    if(hit==="leaveWhisky")leaveWhisky();
    return;
  }
  if(hit==="next"){closeShop(true);return}
  if(hit==="back"){changeView(0);return}
  if(hit==="buy"){
    const i=shop.selected,d=drinks[i];
    if(!canBuyDrink(i))return;
    shop.wallet.cash-=d.price;shop.wallet.inventory[i]++;
    const from={...coasterPose(i),angle:shop.tilt[i]*.14};
    shop.sold[i]=true;saveCheckpoint();shop.purchase={i,t:0,from};shop.selected=-1;
  }else if(hit!==-1){
    if(!shop.zoom)changeView(1);
    else {shop.selected=shop.selected===hit?-1:hit;shop.deploy=0}
  }else shop.selected=-1;
}
function updateShop(seconds,now){
  if(!advanceCamera(seconds))return;
  shop.age+=seconds;
  updateWhisky(seconds);
  if(shop.purchase){
    shop.purchase.t+=seconds/.64;
    if(shop.purchase.t>=1){shop.purchase=null;}
  }
  shop.hover=shopHit(shop.pointer);
  const smoking=shop.hover==="cigarette";
  if(smoking&&!shop.smoking){shop.ashTime=0;shop.ashStart=shop.tip}
  shop.smoking=smoking;
  if(shop.ashTime>=0)shop.ashTime+=seconds;
  shop.tip+=((smoking?1:0)-shop.tip)*(1-Math.exp(-seconds*12));
  shop.deploy=clamp01(shop.deploy+seconds*7);
  animatePanel(shop.owned,seconds,true);
  if(shop.travel===shop.zoom)for(let i=0;i<3;i++){
    const over=shop.hover===i,p=coasterPose(i);
    const target=shop.selected===i?1:over?.52:0;
    const side=over?(shop.pointer.x-p.x)/p.r:0;
    shop.tilt[i]+=(side*(shop.zoom?.44:.045)-shop.tilt[i])*(1-Math.exp(-seconds*15));
    shop.lift[i]+=(target-shop.lift[i])*(1-Math.exp(-seconds*17));
  }
  canvas.style.cursor=shop.hover==="disabled"?"not-allowed":shop.hover===-1&&shop.owned.hover===-1?"default":"pointer";
  drawShop(now);
}

