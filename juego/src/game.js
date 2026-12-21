"use strict";
const canvas=document.querySelector("canvas"), c=canvas.getContext("2d");
const [reset,full]=document.querySelectorAll("button");
const edited={};
for(const [key,src] of Object.entries(editedSources)){
  const img=new Image();img.src=src;edited[key]=img;
}
const {floor,table,cue,logoBall:resetBall}=edited;
let bar=edited.bar;
let density,scale,ox,oy,balls,white,aim,shots,moving,won,scratch;
// Pool de 9 pies: 100 pulgadas entre bandas y bolas de 2,25 pulgadas.
// Borde interior del trazo negro, incluida la zona de sombra del paño.
const bed={left:68.5,right:548.5,top:82,bottom:335};
const diameter=477*2.25/100*1.1;
const R=diameter/2, dt=1/600, friction=68;
const pockets=[[66,78],[308,72],[550,78],[66,338],[308,344],[550,338]];
let falling=[];
// Tramos de banda con extremos redondeados a ambos lados de cada boca.
// Polilíneas trazadas sobre el labio de goma, con las doce entradas.
const cushions=[];
for(const chain of [
 [[76,69],[88,82],[288,82],[296,73]],
 [[322,73],[330,82],[529,82],[539,69]],
 [[56,89],[68.5,100],[68.5,314],[56,326]],
 [[560,89],[548.5,100],[548.5,314],[560,327]],
 [[76,345],[87,335],[287,335],[295,346]],
 [[322,346],[330,335],[530,335],[540,345]]
])for(let i=1;i<chain.length;i++)cushions.push([...chain[i-1],...chain[i]]);
const colors=["#fff8df","#ffbf27","#449afa","#f44942","#b560eb","#ff8227","#30c486","#b23152","#252633","#ffbf27","#449afa","#f44942","#b560eb","#ff8227","#30c486","#b23152"];
const breakX=188, breakLimit=breakX, powerTravel=132, extraTravel=14;
const shotLimit=25,handLimit=5;
let hands,placing=null,lost=false,earlyBlack=false,blackLast=false;
let gripHeld=false;
let openCursor="grab";
const gloveUnit=R/10.7;
function gloveSize(zoom){
  const h=Math.max(1,Math.min(120,Math.round(38*gloveUnit*zoom)));
  return {w:Math.round(h*38/43),h};
}
function resizeGlove(){
  const img=edited.openGlove;
  if(!img?.naturalWidth)return;
  const {w,h}=gloveSize(scale);
  const [sprite,g]=makeSurface(w,h);
  g.drawImage(img,0,0,w,h);
  openCursor='url("'+sprite.toDataURL()+'") '+Math.floor(w/2)+' '+Math.floor(h*21/43)+', grab';
  if(gripHeld)updateGripCursor();
}
function updateGripCursor(){
  if(shop||!canvas.style)return;
  if(placing)canvas.style.cursor="none";
  else if(gripHeld&&!transition&&!moving&&!won&&!lost&&!aim&&effect.id===null)
    canvas.style.cursor=hands>0||freePlacement?openCursor:"not-allowed";
  else canvas.style.cursor="crosshair";
}
let shotFlash=0,handFlash=0;
let pocketCount=0,holdR=null,transition=null;
let hudSlide=0,penalty=false,latestBall=0,reveal=0;
const pocketQueue=[],pocketGains=[];
let shotPots=0,comboTime=0,moneyTime=0,roundCash=0;
function roundNumber(){return 1+(run.round-1)%3}
function levelNumber(){return Math.ceil(run.round/3)}
let freePlacement=false,coinClock=0,coinBase=0,roundCoins=0;
const roundInventory=[0,0,0];
const railCoins=[];
function buildRailCoins(round){
  // Fijar cada apoyo una sola vez. Las monedas de arriba siguen la leve
  // inclinación del montón, sin salir del larguero ni atravesar la tronera.
  const random=seedRandom(Math.imul(round,0x9e3779b1));
  railCoins.length=0;
  let y=107+random()*3;
  for(let pile=0;pile<10;pile++){
    const height=3+Math.floor(random()*4);
    if(pile)y=Math.min(300-(9-pile)*20, y+12.6+1.6*(height-1)+random()**2*9);
    const base=566.5+(random()-.5)*4.6,lean=(random()-.5)*.72;
    for(let level=0;level<height;level++){
      const x=Math.max(563.5,Math.min(569.5,base+lean*level+(random()-.5)*1.8));
      railCoins.push({x,y:y-1.6*level,level,pile,angle:(random()-.5)*.54,
        turns:3+Math.floor(random()*3),drift:(random()-.5)*9});
    }
  }
}
function coinTower(){
  // Al llenarse el larguero se mantienen los montones terminados.
  const count=Math.min(roundCoins,railCoins.length,coinBase+1+Math.floor(coinClock/.105));
  for(let i=0;i<count;i++){
    const {x,y,level,angle,turns,drift}=railCoins[i];
    const age=i<coinBase?1:coinClock-(i-coinBase)*.105;
    const t=clamp01(age/.46),land=age-.46;
    const bounce=land>0&&land<.13?Math.sin(land*Math.PI/.13):0;
    const lift=t<1?(1-t*t)*(y+oy/scale+12):2*bounce;
    c.save();c.translate(x,y);
    if(!level){c.globalAlpha=.6*t;pixelDisc(0,2,6,"#100909");c.globalAlpha=1}
    c.translate(drift*(1-t)+angle*bounce*3,-lift);
    c.scale(1,.15+.85*Math.abs(Math.cos(t*Math.PI*turns)));
    c.rotate(angle*(1+3*bounce));
    drawRailCoin();c.restore();
  }
}
function drawRailCoin(){
  if(edited.coin){c.drawImage(edited.coin,-7,-7,14,14);return}
  pixelDisc(0,1.2,5.6,"#542907");pixelDisc(0,.6,5.3,"#a76713");
  pixelDisc(0,0,5,"#ffd76a");pixelDisc(0,0,4,"#bf7914");pixelDisc(0,0,3,"#f5b52f");
  rect(-.6,-2,1.2,4,"#fff1a3");rect(-3,-4,3,1,"#fffacf");
}
function rewardBall(b){
  pocketQueue.push(b.n);
  // n² - (n-1)²: abonar sólo la diferencia de la combinación actual.
  shotPots++;
  const earned=2*shotPots-1;
  run.cash+=earned;
  roundCoins=Math.min(railCoins.length,roundCoins+earned);
  moneyTime=.76;
  if(shotPots>1)comboTime=2.2;
  const [x,y]=b.pocket;
  pocketGains.push({x,y,life:.95});
}
const effect={x:0,y:0,id:null},selectorRadius=5*R;

function layout(width,height,fullscreen){
  const maxHeight=fullscreen?height*895/1080:height;
  // Reservar sitio para la interfaz incluso en ventanas estrechas.
  const zoom=Math.min(width/696,height/438,1.15*Math.min(width/696,maxHeight/438));
  const extra=height-438*zoom;
  const top=extra*.5;
  return {zoom,top};
}
function resize(){
  if(innerWidth<1||innerHeight<1)return;
  room=null;boardLayer=null;
  dirty=true;
  density=window.devicePixelRatio||1;
  canvas.width=Math.round(innerWidth*density);canvas.height=Math.round(innerHeight*density);
  const fullscreen=!!document.fullscreenElement||
    (window.screen&&innerHeight>=window.screen.height-1&&innerWidth>=window.screen.width-1);
  const {zoom,top}=layout(innerWidth,innerHeight,fullscreen);
  scale=zoom;
  resizeGlove();
  ox=innerWidth/2-308*scale;oy=top+21*scale;
  const controlY=-13-top/scale*.62;
  c.imageSmoothingEnabled=false;
  [reset,full].forEach((el,i)=>Object.assign(el.style,{
    width:24*scale+"px",height:24*scale+"px",left:ox+(Math.min(525,(innerWidth-ox)/scale-161)+30*i)*scale+"px",top:oy+controlY*scale+"px"
  }));
  if(shop){
    shop.pointer=null;shop.hover=-1;shop.owned.hover=-1;
    shopControls();
  }
  if(transition?.kind==="pan"){
    const active=shop;
    shop=transition.visit;
    drawShop(performance.now(),"hud");
    transition.barHud=captureScene();
    shop=active;
    draw(false,true);transition.before=captureScene();
    transition.gameHud=captureHud();transition.wall=makePanWall();
  }
}
// Evitar que el zoom del navegador cambie la escala durante el tiro.
window.addEventListener?.("wheel",e=>{
  if(e.ctrlKey||e.metaKey)e.preventDefault();
},{passive:false,capture:true});
document.addEventListener?.("fullscreenchange",resize);
function sphere(x,y,n){
  return {x,y,n,vx:0,vy:0,spin:0,rollX:0,rollY:0,
    axes:[[1,0,0],[0,1,0],[0,0,1]]};
}
function rack(){
  dirty=true;
  Object.assign(effect,{x:0,y:0,id:null});
  falling=[];aim=null;placing=null;hands=handLimit+run.gripBonus;lost=earlyBlack=blackLast=false;shotFlash=handFlash=0; moving=won=scratch=false; shots=0;
  if(canvas.style)canvas.style.cursor="crosshair";
  freePlacement=true;coinBase=roundCoins=coinClock=0;buildRailCoins(run.round);
  roundInventory.splice(0,3,...run.inventory);
  roundCash=run.cash;shotPots=comboTime=moneyTime=0;pocketGains.length=0;
  pocketCount=hudSlide=latestBall=reveal=0;penalty=false;pocketQueue.length=0;
  Object.assign(tableDrinks,drinkPanel());
  white=sphere(breakLimit,208,0); balls=[white];
  const order=[1,10,3,6,8,14,12,7,9,4,5,13,2,11,15];
  for(let i=0;i<5;i++)for(let j=0;j<=i;j++)
    balls.push(sphere(402+i*(diameter+.08)*Math.sqrt(3)/2,208+(j-i/2)*(diameter+.08),order.shift()));
}
// La orientación se conserva en tres ejes locales de la esfera.
function rotate(b){
  const wx=-b.rollY/R,wy=b.rollX/R,wz=b.spin/R;
  const w=Math.hypot(wx,wy,wz);
  if(!w)return;
  b.pose=(b.pose||0)+1;
  const x=wx/w,y=wy/w,z=wz/w,co=Math.cos(w*dt),si=Math.sin(w*dt);
  for(const a of b.axes){
    const [u,v,t]=a,k=(x*u+y*v+z*t)*(1-co);
    a[0]=u*co+(y*t-z*v)*si+x*k;
    a[1]=v*co+(z*u-x*t)*si+y*k;
    a[2]=t*co+(x*v-y*u)*si+z*k;
  }
}
function bank(b,nx,ny){
  const normal=b.vx*nx+b.vy*ny;
  if(normal>=0)return false;
  const tangent=-ny*b.vx+nx*b.vy-b.spin;
  // Fricción del caucho limitada por el impulso normal y el deslizamiento.
  const grip=.17+.06/(1+Math.abs(normal)/400);
  const drag=Math.sign(tangent)*Math.min(Math.abs(tangent)*grip,-normal*.125);
  const impulse=-normal*(1.91-Math.min(.09,-normal*.00012));
  b.vx+=nx*impulse+ny*drag;b.vy+=ny*impulse-nx*drag;
  b.spin+=2.5*drag;
  // La banda absorbe parte del giro perpendicular.
  const roll=b.rollX*nx+b.rollY*ny;
  b.rollX-=nx*roll*.82;b.rollY-=ny*roll*.82;
  return true;
}
function rails(b){
  if(b.x>bed.left+R&&b.x<bed.right-R&&b.y>bed.top+R&&b.y<bed.bottom-R)return false;
  let hit=false;
  for(const [x1,y1,x2,y2] of cushions){
    const ux=x2-x1,uy=y2-y1;
    const t=clamp01(((b.x-x1)*ux+(b.y-y1)*uy)/(ux*ux+uy*uy));
    const dx=b.x-(x1+t*ux),dy=b.y-(y1+t*uy);
    const d2=dx*dx+dy*dy;
    if(d2>=R*R||!d2)continue;
    const d=Math.sqrt(d2),nx=dx/d,ny=dy/d;
    b.x+=(R-d)*nx;b.y+=(R-d)*ny;
    if(bank(b,nx,ny)){
      b.contactX=b.x-R*nx;b.contactY=b.y-R*ny;
      hit=true;
      if(dx&&dy){b.vx*=.83;b.vy*=.83}
    }
  }
  if(hit)return true;
  const top=b.y<207,left=b.x<308;
  const u=left?b.x-bed.left:bed.right-b.x,v=top?b.y-bed.top:bed.bottom-b.y;
  const side=Math.abs(b.x-309)<21;
  const lip=side?v+2+Math.max(0,Math.abs(b.x-309)-10)*.65:(u+v-5.5)*Math.SQRT1_2;
  if(lip<4){
    const pocket=pockets[(top?0:3)+(side?1:left?0:2)];
    if(lip<=0||lip<=2.8&&Math.hypot(b.vx,b.vy)<2){b.pocket=pocket;return "hole"}
    // Pendiente del borde. Una bola lenta puede caer y una rápida cruzar la boca.
    const dx=pocket[0]-b.x,dy=pocket[1]-b.y;
    const pull=lip>2.8&&Math.hypot(b.vx,b.vy)<2?0:dt*520*(1-lip/4)/Math.hypot(dx,dy);
    b.vx+=dx*pull;b.vy+=dy*pull;
  }
  return hit;
}
function enterPocket(b){
  const [x,y]=b.pocket,dx=x-b.x,dy=y-b.y;
  const speed=Math.hypot(b.vx,b.vy),d=Math.hypot(dx,dy)||1;
  const incidence=Math.max(0,(b.vx*dx+b.vy*dy)/(d*(speed||1)));
  const factor=1/(1+speed/320);
  b.vx*=factor;b.vy*=factor;
  b.rollX*=factor;b.rollY*=factor;
  b.age=0;b.depth=0;b.rimHit=false;
  b.duration=.39-.15*speed/(speed+200)+.065*(1-incidence);
  b.dead=true;falling.push(b);
  if(!b.n){
    scratch=true;
    shots=Math.min(shotLimit,shots+1);
    penalty=shotFlash>0;shotFlash=.63;
  }else if(!earlyBlack||b.n!==8)rewardBall(b);
}
function descend(b){
  const [x,y]=b.pocket;
  b.age+=dt;
  const progress=Math.min(1,b.age/b.duration);
  b.depth=progress*progress;
  // La inercia lleva la bola hasta la pared interior, donde pierde energía.
  b.vx+=((x-b.x)*110-b.vx*6)*dt;
  b.vy+=((y-b.y)*110-b.vy*6)*dt;
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  const dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy);
  const outward=(dx*b.vx+dy*b.vy)/(d||1);
  if(d>9&&outward>0&&b.age>.025){
    b.vx-=1.42*outward*dx/d;b.vy-=1.42*outward*dy/d;
    b.spin+=(dx*b.vy-dy*b.vx)/d*.28;

    b.rimHit=true;
  }
  b.rollX+=(b.vx-b.rollX)*dt*14;b.rollY+=(b.vy-b.rollY)*dt*14;
  b.spin*=1-4*dt;rotate(b);
  if(progress<1)return true;

  return false;
}
function advance(b,preview=false){
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  // Fricción de deslizamiento hasta que el contacto con el paño deja de patinar.
  const dx=b.vx-b.rollX,dy=b.vy-b.rollY,slip=Math.hypot(dx,dy);
  if(slip>.001){
    const f=Math.min(1/3.5,560*dt/slip);
    b.vx-=dx*f;b.vy-=dy*f;b.rollX+=dx*f*2.5;b.rollY+=dy*f*2.5;
  }
  const v=Math.hypot(b.vx,b.vy);
  const loss=Math.min(v,friction*dt);
  if(v>0){
    const fx=b.vx*loss/v,fy=b.vy*loss/v;
    b.vx-=fx;b.vy-=fy;b.rollX-=fx;b.rollY-=fy;
  }
  if(v<1.6&&slip<2)b.vx=b.vy=b.rollX=b.rollY=0;
  b.spin=Math.sign(b.spin)*Math.max(0,Math.abs(b.spin)-(42+Math.abs(b.spin)*.85)*dt);
  if(!preview)rotate(b);
  return rails(b);
}
function contact(a,b,nx,ny){
  const dx=a.vx-b.vx,dy=a.vy-b.vy;
  const impulse=.976*(dx*nx+dy*ny);
  if(impulse<=0)return 0;
  const slip=-ny*dx+nx*dy+a.spin+b.spin;
  // Fricción compartida por el giro lateral y el vertical en el contacto.
  const vertical=(a.rollX+b.rollX)*nx+(a.rollY+b.rollY)*ny;
  const budget=impulse*(.027+.031/(1+Math.abs(slip)/110));
  const ratio=Math.min(1,budget/(Math.hypot(slip/7,vertical/5)||1));
  const drag=slip/7*ratio,transfer=vertical*.5*ratio;
  a.rollX-=nx*transfer;a.rollY-=ny*transfer;
  b.rollX-=nx*transfer;b.rollY-=ny*transfer;
  const ix=nx*impulse-ny*drag,iy=ny*impulse+nx*drag;
  a.vx-=ix;a.vy-=iy;b.vx+=ix;b.vy+=iy;
  a.spin-=drag*2.5;b.spin-=drag*2.5;
  return impulse;
}
function tick(){
  if(falling.length)falling=falling.filter(descend);
  if(earlyBlack&&!falling.some(b=>b.n===8)){
    lost=true;moving=won=false;dirty=true;return;
  }
  for(const b of balls){
    if(!(b.vx||b.vy||b.spin||b.rollX||b.rollY))continue;
    const hit=advance(b);
    if(hit==="hole"){
      if(b.n===8){
        earlyBlack=balls.some(other=>other.n&&other!==b&&!other.dead);
        blackLast=!earlyBlack;
      }
      enterPocket(b);
    }
  }
  balls=balls.filter(b=>!b.dead);
  for(let pass=0;pass<3;pass++)for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
    const a=balls[i],b=balls[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
    if(d>=2*R||!d)continue;
    const shift=R-d/2;
    // Recuperar la normal en el instante exacto del primer contacto.
    const ux=a.vx-b.vx,uy=a.vy-b.vy,approach=dx*ux+dy*uy;
    const rewind=approach>0?Math.min(dt,(4*R*R-d*d)/(approach+Math.sqrt(approach*approach+(ux*ux+uy*uy)*(4*R*R-d*d)))):0;
    const cx=dx+ux*rewind,cy=dy+uy*rewind,dist=Math.hypot(cx,cy),nx=cx/dist,ny=cy/dist;
    a.x-=nx*shift;a.y-=ny*shift;b.x+=nx*shift;b.y+=ny*shift;
    contact(a,b,nx,ny);
  }
  moving=falling.length>0||balls.some(b=>b.vx||b.vy||b.spin||b.rollX||b.rollY);
  if(!moving){
    if(scratch){
      // Con quince bolas como máximo, una de estas posiciones separadas
      // por más de dos diámetros siempre estará libre.
      let x=breakLimit,y=208;
      for(let i=0;i<16;i++){
        x=breakLimit-(i%4)*diameter*2.1;
        y=208+[0,-1,1,-2][Math.floor(i/4)]*diameter*2.1;
        if(!balls.some(b=>Math.hypot(b.x-x,b.y-y)<diameter+.05))break;
      }
      white=sphere(x,y,0);balls.unshift(white);scratch=false;freePlacement=true;
    }
    won=blackLast&&balls.length===1;
    lost=!won&&shots>=shotLimit;
    dirty=true;
  }
}
function selector(){
  return {x:(innerWidth-ox)/scale-42,y:(innerHeight-oy)/scale-49};
}
function selectEffect(e){
  const center=selector();
  const x=((e.clientX-ox)/scale-center.x)/selectorRadius;
  const y=((e.clientY-oy)/scale-center.y)/selectorRadius;
  const d=Math.hypot(x,y);
  if(d>1&&effect.id!==e.pointerId)return false;
  const k=d<.105?0:1/Math.max(.82,d);
  effect.x=x*k;effect.y=y*k;dirty=true;
  return true;
}
function pointer(e){return {x:(e.clientX-ox)/scale-white.x,y:(e.clientY-oy)/scale-white.y}}
function moveWhite(e){
  const x=Math.max(bed.left+R,Math.min(freePlacement?breakLimit:bed.right-R,(e.clientX-ox)/scale-placing.x));
  const y=Math.max(bed.top+R,Math.min(bed.bottom-R,(e.clientY-oy)/scale-placing.y));
  const edge=Math.min(y-bed.top,bed.bottom-y);
  if(Math.min(x-bed.left,bed.right-x)+edge<19||Math.abs(x-308)<16&&edge<12)return;
  if(balls.some(b=>b!==white&&Math.hypot(b.x-x,b.y-y)<diameter+.05))return;
  white.x=x;white.y=y;dirty=true;
}
function finishPlacement(e){
  if(e)moveWhite(e);
  if(e&&Math.hypot(white.x-placing.fromX,white.y-placing.fromY)>.25){
    if(!freePlacement){hands--;handFlash=.63}
  }else{
    white.x=placing.fromX;white.y=placing.fromY;
  }
  placing=null;updateGripCursor();dirty=true;
}
canvas.onpointerdown=e=>{
  if(transition)return;
  if(lost){
    if(e.button===0&&inside({x:(e.clientX-ox)/scale,y:(e.clientY-oy)/scale},222,277,172,26)){run.cash=roundCash;run.inventory=roundInventory.slice();rack()}
    return;
  }
  if(shop){if(e.button===0)shopPointer(e,true);return}
  if(aim||placing||moving||effect.id!==null||won)return;
  if(e.button===2||(e.button===0&&(gripHeld||e.shiftKey))){
    if(!hands&&!freePlacement)return;
    const p=pointer(e);
    if(Math.hypot(p.x,p.y)<=R+2){
      canvas.style.cursor="none";placing={id:e.pointerId,mask:e.button===2?2:1,fromX:white.x,fromY:white.y,...p};canvas.setPointerCapture(e.pointerId);dirty=true;
    }
    return;
  }
  if(e.button!==0)return;
  if(overBarTest(e)){startPan(performance.now(),true);return}
  {
    dirty=true;
    if(panelInput(tableDrinks,run,drinksPoint(e),true,false))return;
  }
  if(selectEffect(e)){
    effect.id=e.pointerId;canvas.setPointerCapture(e.pointerId);return;
  }
  canvas.setPointerCapture(e.pointerId);
  const {x,y}=pointer(e);
  aim={id:e.pointerId,lastX:x,lastY:y,angle:Math.atan2(y,x),target:Math.atan2(y,x),sample:e.timeStamp,power:0,fracture:0,locked:false,over:false};
  dirty=true;
};
function charge(e){
  const {x,y}=pointer(e);
  const pull=(x-aim.x)*Math.cos(aim.angle)+(y-aim.y)*Math.sin(aim.angle)-2;
  aim.power=pull>=powerTravel-1e-8?1:clamp01(pull/powerTravel);
  aim.over=pull>=powerTravel+extraTravel;
}
function releaseShot(e){
  if(aim.locked){
    charge(e);
    if(aim.power>.015){
      freePlacement=false;Object.assign(white,launch(false));
      effect.x=effect.y=0;penalty=false;shotFlash=.63;
      shotPots=0;comboTime=0;moving=true;shots++;
    }
  }
  aim=null;dirty=true;
}
function smoothAim(seconds){
  if(aim.locked||aim.target===undefined)return;
  const diff=Math.atan2(Math.sin(aim.target-aim.angle),Math.cos(aim.target-aim.angle));
  // Menor retardo en giros amplios. Al bloquear se conserva el último ángulo visible.
  const rate=34+60*clamp01(Math.abs(diff)/.14);
  aim.angle+=Math.abs(diff)<1e-6?diff:diff*(1-Math.exp(-seconds*rate));
}
function lockCue(x,y,keyLock){
  Object.assign(aim,{locked:true,keyLock,x,y,target:aim.angle});
}
function drag(e){
  if(effect.id===e.pointerId){selectEffect(e);return}
  if(aim?.id!==e.pointerId)return;
  // Con dos botones, Pointer Events comunica el segundo pulsado y el primero
  // liberado como pointermove. El bit 1 es el izquierdo y el 2 el derecho.
  if(!(e.buttons&1)){releaseShot(e);return}
  const {x,y}=pointer(e);
  if(aim.keyLock||(e.buttons&2)){
    if(!aim.locked)lockCue(x,y,false);
    // Al desfijar con F se vuelve a apuntar desde la posición actual.
    aim.lastX=x;aim.lastY=y;
    charge(e);
  }else{
    // Al soltar el derecho con el izquierdo pulsado aún no llega pointerup.
    if(aim.locked){
      charge(e);
      if(aim.power>.015){releaseShot(e);return}
    }
    // El desplazamiento tangencial controla el giro. La sensibilidad es
    // independiente del número de eventos enviados por el ratón.
    const r=Math.hypot(x,y),previous=Math.hypot(aim.lastX,aim.lastY);
    if(!aim.locked&&r>2){
      const theta=Math.atan2(y,x);
      const arc=Math.atan2(aim.lastX*y-aim.lastY*x,aim.lastX*x+aim.lastY*y);
      const ms=Math.min(60,Math.max(1,(e.timeStamp-aim.sample)||16));
      const speed=Math.abs(arc)*Math.min(previous,r)*scale*1000/ms;
      const fast=ease(clamp01((speed-75)/370));
      const fine=Math.min(1,r/110);
      const gain=e.shiftKey ? .065*fine : mix(.22*fine,1,fast);
      if(previous<=2)aim.target=theta;
      else aim.target+=arc*gain;
    }
    aim.sample=e.timeStamp;
    Object.assign(aim,{locked:false,lastX:x,lastY:y,power:0,over:false});
  }
}
canvas.onpointermove=e=>{
  if(transition)return;
  if(shop){shopPointer(e);return}
  if(lost)return;
  if(placing?.id===e.pointerId){if(e.buttons&placing.mask)moveWhite(e);else finishPlacement(e);return}
  if(gripHeld&&!aim&&effect.id===null){updateGripCursor();return}
  if(!moving&&!aim){
    panelInput(tableDrinks,run,drinksPoint(e),false,false);
    canvas.style.cursor=overBarTest(e)||tableDrinks.hover!==-1?"pointer":"crosshair";
    dirty=true;
  }
  drag(e);
};
canvas.onpointerleave=()=>{
  if(shop){shop.pointer=null;shop.owned.hover=-1}
  tableDrinks.hover=-1;dirty=true;
};
canvas.onpointerup=e=>{
  if(placing?.id===e.pointerId){finishPlacement(e);return}
  if(effect.id===e.pointerId){selectEffect(e);effect.id=null;return}
  if(aim?.id===e.pointerId)releaseShot(e);
};
function velocity(preview=false){
  const speed=preview?1180:45+1135*aim.power;
  return {x:-Math.cos(aim.angle)*speed,y:-Math.sin(aim.angle)*speed};
}
// El eje horizontal aplica efecto lateral. El vertical cambia la rodadura inicial.
function launch(preview){
  const {x:vx,y:vy}=velocity(preview);
  const roll=.36-effect.y*(effect.y>0?1.82:1.04);
  const spin=-effect.x*Math.hypot(vx,vy)*1.13;
  // Parte de la energía del golpe excéntrico pasa a la rotación.
  const gain=1/Math.sqrt(1+.4*(effect.x**2*1.13**2+Math.max(0,roll**2-.36**2)));
  return {vx:vx*gain,vy:vy*gain,rollX:vx*roll*gain,rollY:vy*roll*gain,spin:spin*gain};
}
window.onblur=canvas.onpointercancel=()=>{gripHeld=false;holdR=null;aim=null;if(placing)finishPlacement();effect.id=null;updateGripCursor();dirty=true};
window.oncontextmenu=e=>e.preventDefault();
reset.onclick=()=>{if(!transition)startFlip(performance.now())};
function useIcon(el,key){
  if(!el.querySelector)return;
  const svg=el.querySelector("svg"),img=edited[key];
  svg.style.visibility=img?"hidden":"";
  el.style.backgroundImage=img?"url("+img.src+")":"";
  el.style.backgroundPosition="center";el.style.backgroundSize="63%";el.style.backgroundRepeat="no-repeat";
  el.style.imageRendering="pixelated";
}
full.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
window.onkeyup=e=>{
  if(e.key.toLowerCase()==="r")holdR=null;
  if(e.key==="Shift"){gripHeld=false;updateGripCursor()}
};
window.onkeydown=e=>{
  if(e.key==="Shift"){gripHeld=true;updateGripCursor();return}
  if(transition)return;
  if(e.key.toLowerCase()==="r"&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    if(!e.repeat)holdR=performance.now();
    return;
  }
  if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.toLowerCase()==="t"){
    if(shop?.preview)closeShop();
    else if(!shop&&!moving&&!won&&!lost&&!aim&&!placing)openShop(true);
    return;
  }
  if(shop&&e.key==="Escape"){shopBack();return}

  if(e.key==="Escape"){aim=null;if(placing)finishPlacement();tableDrinks.selected=-1;dirty=true}
  if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat&&e.key.toLowerCase()==="f"){
    if(!aim){full.click();return}
    if(aim.keyLock){
      Object.assign(aim,{locked:false,keyLock:false,sample:e.timeStamp,target:aim.angle,power:0,over:false,fracture:0});
    }else if(!aim.locked)lockCue(aim.lastX,aim.lastY,true);
    dirty=true;
  }
};

function paintRect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function rect(x,y,w,h,color){paintRect(c,x,y,w,h,color)}
function ring(x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=.85;c.stroke();
}
function label(str,x,y,size,color,align="left"){
  pixelLabel(c,str,x,y,size,color,align);
}
// Cada muestra corresponde a un píxel de la textura de la mesa.
const skins=[];
const resolution=41,mid=20;
// Prolongar el color de cada fila al borde. Al rotar, el muestreo del
// ecuador puede alcanzar esquinas transparentes del PNG circular.
function extendSkin(tex,n){
  const fallback=colors[n].slice(1).match(/../g).map(h=>parseInt(h,16));
  for(let y=0;y<resolution;y++){
    const row=y*resolution*4;
    for(let x=0;x<resolution;x++){
      const i=row+x*4;
      if(tex[i+3]===255)continue;
      let j=row+mid*4;
      for(let d=1;d<resolution;d++){
        if(x>=d&&tex[i-4*d+3]===255){j=i-4*d;break}
        if(x+d<resolution&&tex[i+4*d+3]===255){j=i+4*d;break}
      }
      const alpha=tex[i+3]/255;
      for(let k=0;k<3;k++)tex[i+k]=tex[i+k]*alpha+(1-alpha)*(tex[j+3]===255?tex[j+k]:fallback[k]);
    }
  }
  return tex;
}
function loadSkin(src,n){
  return new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>{
      const s=document.createElement("canvas");s.width=s.height=resolution;
      const ctx=s.getContext("2d");
      ctx.drawImage(image,0,0,resolution,resolution);
      const tex=extendSkin(ctx.getImageData(0,0,resolution,resolution).data,n);
      skins[n]={s,ctx,tex};
      resolve();
    };
    image.onerror=reject;image.src=src;
  });
}
// La silueta y la luz permanecen fijas en el espacio de pantalla.
// Sólo rotan las coordenadas del dibujo, solidarias con la esfera.
function paintSphere(b,skin,r,cx,cy){
  const {s,ctx,tex}=skin;
  const size=2*Math.ceil(r+1),depth=b.depth||0;
  if(s.width!==size||!skin.pixels){
    s.width=s.height=size;
    skin.pixels=ctx.createImageData(size,size);
  }
  const pixels=skin.pixels,data=pixels.data;
  const [u,v,w]=b.axes;
  const grid=r<15?4:r<26?3:2,step=1/grid;
  for(let py=0,i=0;py<size;py++)for(let px=0;px<size;px++,i+=4){
    let red=0,green=0,blue=0,count=0;
    for(let sy=0;sy<grid;sy++){
      const y=(py+(sy+.5)*step-cy)/r;
      for(let sx=0;sx<grid;sx++){
        const x=(px+(sx+.5)*step-cx)/r;
        const z2=1-x*x-y*y;
        if(z2<=0)continue;
        const z=Math.sqrt(z2);
        const a=x*u[0]+y*u[1]+z*u[2],d=x*v[0]+y*v[1]+z*v[2],h=x*w[0]+y*w[1]+z*w[2];
        // Resolver empates de medio píxel igual tras una vuelta completa.
        const tx=Math.round(mid+mid*(h<0?-a:a)+1e-8),ty=Math.round(mid+mid*d+1e-8);
        const j=(ty*resolution+tx)*4;
        const light=.86*z-.32*x-.46*y;
        const shade=light<.06?.46:light<.34?.65:light<.65?.84:1;
        const glow=(x+.49)**2+(y+.63)**2<.018?.72:0;
        const factor=shade*(1-glow);
        red+=tex[j]*factor+255*glow;
        green+=tex[j+1]*factor+255*glow;
        blue+=tex[j+2]*factor+255*glow;
        count++;
      }
    }
    const gain=count?(1-.93*depth)/count:0;
    data[i]=red*gain;data[i+1]=green*gain;data[i+2]=blue*gain;
    data[i+3]=255*count/(grid*grid);
  }
  ctx.putImageData(pixels,0,0);
}
function ball(b){
  const projection=b.projection??1;
  const depth=b.depth||0,skin=skins[b.n];
  const r=R*projection*(1-.46*depth)*scale*density;
  const x=(ox+b.x*scale)*density,y=(oy+(b.y+depth*5)*scale)*density;
  const left=Math.round(x)-Math.ceil(r+1),top=Math.round(y)-Math.ceil(r+1);
  if(!skin.static||skin.b!==b||skin.r!==r||skin.x!==x||skin.y!==y||skin.pose!==b.pose){
    paintSphere(b,skin,r,x-left,y-top);
    Object.assign(skin,{b,r,x,y,pose:b.pose,static:!(b.pocket||b.vx||b.vy||b.spin||b.rollX||b.rollY)});
  }
  c.save();
  if(b.pocket){
    const [x,y]=b.pocket;
    c.beginPath();c.arc(x,y,13+Math.max(0,1-b.age/.13)*11,0,Math.PI*2);c.clip();
    c.globalAlpha=1-depth*depth;
  }else{
    if(edited.shadowBall){
      const size=2*R*projection;
      c.drawImage(edited.shadowBall,b.x+.65-size/2,b.y+1.25-size/2,size,size);
    }else{
    c.fillStyle="#04070a88";c.beginPath();c.arc(b.x+.65,b.y+1.25,R*projection,0,Math.PI*2);c.fill();}
  }
  c.setTransform(1,0,0,1,0,0);
  c.drawImage(skin.s,left,top);
  c.restore();
}
function predict(){
  const p={...white,...launch(aim.power<=.015)};
  let bounce=null;
  for(let i=0;i<5900;i++){
    const x=p.x,y=p.y,hit=advance(p,true);
    if(hit==="hole")break;
    const dx=p.x-x,dy=p.y-y,len=dx*dx+dy*dy;
    if(!len&&!hit)break;
    let first=Infinity,target;
    for(const b of balls){
      if(b===white)continue;
      const rx=b.x-x,ry=b.y-y,proj=rx*dx+ry*dy;
      if(proj<=0)continue;
      const disc=proj*proj-len*(rx*rx+ry*ry-4*R*R);
      if(disc<0)continue;
      const t=Math.max(0,(proj-Math.sqrt(disc))/len);
      if(t<=1&&t<first){first=t;target=b}
    }
    if(target){
      p.x=x+first*dx;p.y=y+first*dy;
      const out={...target},nx=out.x-p.x,ny=out.y-p.y,d=Math.hypot(nx,ny);
      contact(p,out,nx/d,ny/d);
      return {p,bounce,out};
    }
    if(hit){
      if(bounce)return {p,bounce,end:{x:p.contactX,y:p.contactY}};
      bounce={x:p.x,y:p.y,edge:{x:p.contactX,y:p.contactY}};
    }
  }
  return {p,bounce};
}
// Prolongar la velocidad de salida sin incorporar la curva posterior del efecto.
function cueExit(p){
  const speed=Math.hypot(p.vx,p.vy);
  if(speed<2)return null;
  const dx=p.vx/speed,dy=p.vy/speed;
  const limitX=dx===0?Infinity:((dx>0?bed.right:bed.left)-p.x)/dx;
  const limitY=dy===0?Infinity:((dy>0?bed.bottom:bed.top)-p.y)/dy;
  const length=Math.min(28,limitX,limitY,speed*speed/(2*friction));
  if(length<=R)return null;
  return {x:p.x+dx*length,y:p.y+dy*length};
}
function guide(){
  if(aim.guideAngle!==aim.angle||aim.guidePower!==aim.power){
    aim.guideAngle=aim.angle;aim.guidePower=aim.power;aim.path=predict();
  }
  const {p,bounce,out,end=p}=aim.path;
  c.save();
  c.lineJoin="round";c.lineCap="round";
  c.beginPath();c.moveTo(white.x,white.y);
  if(bounce)c.lineTo(bounce.edge.x,bounce.edge.y);
  c.lineTo(end.x,end.y);
  c.lineWidth=1.1;c.strokeStyle="#fffdf0ed";c.stroke();
  if(bounce)rect(bounce.edge.x-1.3,bounce.edge.y-1.3,2.6,2.6,"#ffdc8a");
  if(out){
    ring(p.x,p.y,R,"#fffdf5");
    const length=40/(Math.hypot(out.vx,out.vy)||1);
    c.beginPath();c.moveTo(out.x,out.y);
    c.lineTo(out.x+length*out.vx,out.y+length*out.vy);
    c.lineWidth=2.6;c.strokeStyle="#fff";c.stroke();
    const exit=cueExit(p);
    if(exit){
      c.beginPath();c.moveTo(p.x,p.y);
      c.lineTo(exit.x,exit.y);
      c.lineWidth=1.55;c.strokeStyle="#fff";c.stroke();
    }
  }
  c.restore();
}
// La tapa recorre el mismo camino al romperse y al recomponerse.
function animateMeter(state,seconds){
  const max=state.over&&state.power===1;
  state.fracture=Math.min(1,Math.max(0,state.fracture+seconds*(max?5:-3.6)));
}
const glass=[
  [0,-4,3,1,-7,-5],[0,-3,2,2,-13,-4],[2,-3,1,1,-17,-6],
  [0,-1,2,2,-20,1],[0,1,2,2,-13,4],[2,2,1,1,-8,6],[0,3,3,1,-5,4]
];
function meter(x,y,state,time){
  const t=state.fracture,open=t*(2-t);
  const fuel=state.power;
  // La punta está en +X y el mango en -X en el espacio del taco.
  if(edited.meter)c.drawImage(edited.meter,x,y-4,60,8);else{
  rect(x+2,y-4,58,8,"#100e15");
  rect(x+2,y-3,57,6,"#463a38");
  rect(x+2,y-2,56,4,"#151820");
  rect(x+2,y-3,56,1,"#899699");
  rect(x+2,y+2,56,1,"#544c48");
  rect(x+58,y-3,1,6,"#bd9872");
  }
  const amount=fuel>0?Math.max(1,Math.round(fuel*55)):0;
  for(let i=0;i<amount;i++){
    const col=i<27?"#65dd74":i<39?"#e9d54a":i<48?"#ff8b29":"#fa4331";
    rect(x+57-i,y-2,1,4,col);
    rect(x+57-i,y-2,1,1,"#fffffc70");
    rect(x+57-i,y+1,1,1,"#3d1c1c55");
  }
  for(let i=1;i<14;i++)rect(x+58-4*i,y-2,1,4,"#100d1790");
  if(state.over&&fuel===1){
    const phase=Math.floor(time/75)%6;
    if(edited.fire)c.drawImage(edited.fire,0,phase*12,32,12,x-22,y-6,32,12);else{
    const tips=[13,16,12,15,17,14],tail=tips[phase];
    // El rojo de las dos últimas celdas forma también el contorno del fuego.
    for(let i=-6;i<tail;i++){
      const bend=Math.round(Math.sin(.57*i+phase)*Math.max(i,0)*.12);
      const h=i<0?2:Math.round((1-i/tail)*3.5);
      const u=x+2-i,v=y+bend;
      rect(u,v-h,1,Math.max(1,2*h),"#fa4331");
      if(i>=-4&&h>=1)rect(u,v-h+1,1,Math.max(1,h*2-2),i<-2?"#ff6430":"#ff9220");
      if(i>=-2&&h>=2)rect(u,v-1,1,2,i<0?"#ffb438":"#ffe755");
      if(i>=0&&i<5)rect(u,v,1,1,"#fff4bf");
    }
    rect(x-15-phase,y-3+phase%3,1,1,"#ffb02c");
    rect(x-8-phase,y+4,2,1,"#ff6821");
    }
  }
  // Fragmentos del propio marco, con los mismos bordes y reflejos que el cuerpo.
  for(const [a,b,w,h,dx,dy] of glass){
    const u=x+a+Math.round(dx*open),v=y+b+Math.round(dy*open);
    for(let row=0;row<h;row++)for(let col=0;col<w;col++){
      const px=a+col,py=b+row;
      const color=px===0||py===-4||py===3?"#100e15":
        py===-3?"#899699":py===2?"#544c48":px===1?"#463a38":"#151820";
      rect(u+col,v+row,1,1,color);
    }
    if(open>.12)rect(u,v,1,1,b<0?"#899699":"#685b54");
  }
}
function stick(){
  c.save();c.translate(white.x,white.y);c.rotate(aim.angle+Math.PI);
  const gap=R+3.5+32*aim.power,length=254;
  c.drawImage(cue,18,206,533,21,-gap-length,-5,length,10);
  const offset=Math.cos(aim.angle)>0?11:-11;
  meter(-gap-68,offset,aim,last);
  c.restore();
}
// La marca de saque ocupa dos columnas de la textura original.
let room;
function seedRandom(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function boards(g,width,height){

  const rand=seedRandom(34);
  g.save();

  for(let x=-12;x<width;){
    const w=22+Math.floor(rand()*10);
    g.fillStyle="#130f0d";g.fillRect(x,0,w,height);
    const sx=[680,745,815,620,560][Math.floor(rand()*5)];
    g.drawImage(floor,sx,0,37,65,x+1,0,w-2,height);
    g.fillStyle="rgba(100,58,26,"+(.06+rand()*.11)+")";g.fillRect(x,0,w,height);
    for(let i=0;i<w*height*.08;i++){
      const u=x+1+Math.floor(rand()*(w-2)),v=Math.floor(rand()*height);
      g.fillStyle=rand()<.52?"#aa805018":"#02000036";
      g.fillRect(u,v,1,1+Math.floor(rand()**4*14));
    }
    g.fillStyle="#080605";g.fillRect(x,0,1.5,height);
    g.fillStyle="#77503455";g.fillRect(x+2,0,.75,height);
    if(rand()<.43){
      const y=Math.floor(height*(.22+.56*rand()));
      g.fillStyle="#080605";g.fillRect(x,y,w,1);
      g.fillRect(x+4,y-3,1,1);g.fillRect(x+w-4,y+3,1,1);
    }
    x+=w;
  }
  g.restore();
}
// El centro del encuadre está en y=198 y la unión con el suelo en y=23.
// Una misma proyección para el salón y el recorrido hasta la barra.
const wallDepth=198-23;
function wallScale(distance){
  return 1+distance/wallDepth;
}
function wallTexture(width,height){
  const [planks,wood]=makeSurface(Math.ceil(width*2),Math.ceil(height*2));
  // La última fila puede ser fraccionaria al cambiar de resolución.
  // Darle un fondo opaco evita que se cuele la textura de la moqueta.
  wood.fillStyle="#0a0706";wood.fillRect(0,planks.height-1,planks.width,1);
  wood.scale(2,2);
  if(edited.wall){
    for(let x=0;x<width;x+=820)wood.drawImage(edited.wall,x,0,820,height);
  }else boards(wood,width,height);
  return planks;
}
function wall(g,width,height,planks=wallTexture(width,height),travel=0){
  // Sólo se desplaza el origen sobre la pared, nunca el punto de fuga.
  // El mismo tablón inclina sus dos bordes, las vetas y los clavos al pasar.
  for(let row=0;row<planks.height;row++){
    const factor=wallScale(Math.max(0,height-(row+.5)/2));
    const start=width*(1-1/factor)/2+travel;
    g.drawImage(planks,2*start,row,width*2/factor,1,0,row/2,width,.5);
  }
}
function tear(g,x,y,w,h,angle,rand){
  const edge=new Path2D(),fibres=[];
  const bend=rand()*6.28,curve=rand()*.45-.225;
  // Dos bordes irregulares con puntas deshilachadas.
  for(const side of [-1,1]){
    for(let i=0;i<=w;i++){
      const u=side===-1?i:w-i,t=u/w;
      const taper=Math.sin(t*Math.PI)**.64;
      const a=u-w/2,b=Math.round(h*taper*(side*(.38+rand()*.16+.12*Math.sin(13*t+bend))+curve*Math.sin(9*t+bend)+.07*Math.sin(24*t)));
      const px=Math.round(x+a*Math.cos(angle)-b*Math.sin(angle));
      const py=Math.round(y+a*Math.sin(angle)+b*Math.cos(angle));
      edge.lineTo(px,py);
      if(rand()<.38)fibres.push([px,py,side]);
    }
  }
  edge.closePath();
  g.save();
  g.lineJoin="round";g.strokeStyle="#020608";g.lineWidth=2;g.stroke(edge);
  g.clip(edge);
  // Mismo suelo bajo todos los cortes, con listones horizontales más oscuros.
  const extent=Math.max(w,h);
  for(let row=Math.floor((y-extent)/14);row*14<y+extent;row++){
    const r=seedRandom(1813+row*79),v=row*14;
    g.fillStyle=["#19110c","#160f0c","#1b120e"][Math.floor(r()*3)];
    g.fillRect(x-extent,v,extent*2,14);
    g.fillStyle="#070505";g.fillRect(x-extent,v,extent*2,1.3);
    g.fillStyle="#332017";g.fillRect(x-extent,v+1.3,extent*2,.6);
    for(let j=0;j<extent*1.6;j++){
      g.fillStyle=rand()<.5?"#06030580":"#92553535";
      g.fillRect(Math.floor(x-extent+rand()*extent*2),v+2+Math.floor(rand()*12),2+rand()*15,.65);
    }
  }
  g.lineWidth=3;g.strokeStyle="#0009";g.stroke(edge);
  g.restore();
  g.fillStyle="#233036";
  for(const [px,py,side] of fibres){
    g.fillRect(px,py,1,1);
    if(rand()<.5)g.fillRect(px+1,py-side,1,1);
  }
}
function wear(g,width,edge){
  const rand=seedRandom(3157),margin=width/2-270;
  const cuts=[
    [.49,53,68,22,-.45],[.78,141,34,8,.74],[.21,232,90,25,.32],
    [.7,324,50,16,-.81],[.14,376,29,6,-.24],
    [.28,91,49,11,-.74],[.73,173,104,30,-.45],[.38,269,29,7,.6],
    [.56,351,78,22,.27]
  ];
  cuts.forEach(([fraction,y,w,h,angle],i)=>{
    const inset=margin*fraction;
    tear(g,i<5?inset:width-inset,edge+y,Math.min(w,Math.floor(margin*.68)),h,angle,rand);
  });
  tear(g,width/2-181,edge+13,39,7,-.14,rand);
  tear(g,width/2+186,edge+12,58,9,.08,rand);
}
function roomLayer(W,H,top){
  if(room)return room;
  room=document.createElement("canvas");
  room.width=Math.ceil(W*2);room.height=Math.ceil(H*2);
  const g=room.getContext("2d");
  g.scale(2,2);g.imageSmoothingEnabled=false;
  const edge=23-top;
  for(let x=0;x<W;x+=616)for(let y=edge;y<H;y+=300)
    g.drawImage(floor,0,155,1586,772,x,y,616,300);
  wear(g,W,edge);wall(g,W,edge);
  return room;
}
// Capa de píxeles independiente de la pared. El canto sobresale hacia la mesa.
let boardLayer;
function createBoard(r,skew,flat){
  const sprite=document.createElement("canvas");
  const center=Math.ceil(r*2.35+9);
  sprite.width=sprite.height=center*2;
  const g=sprite.getContext("2d"),rand=seedRandom(129);
  const thickness=Math.round(r*.34),axis=Math.hypot(1,skew);
  const step=Math.PI/10;
  g.translate(center,center);
  // Sombra de contacto y penumbra, proyectadas sobre los tablones.
  g.save();
  g.transform(1,0,skew*flat,flat,0,0);
  for(let i=0;i<6;i++){
    g.fillStyle="rgba(5,2,1,"+(.09+i*.058)+")";
    g.beginPath();
    g.arc(0,(thickness*.63+7-i)/axis/flat,r+7-i*1.35,0,Math.PI*2);
    g.fill();
  }
  g.restore();
  // Cable tensado que se pierde detrás de la cara superior.
  const pinY=-r*flat*1.48-thickness*.5/axis,pinX=skew*pinY;
  for(const [color,w] of [["#090605",3.2],["#90714e",1.3]]){
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();
    g.moveTo(-r*.76-skew*r*flat*.51,-r*flat*.51);
    g.lineTo(pinX,pinY);
    g.lineTo(r*.76-skew*r*flat*.51,-r*flat*.51);
    g.stroke();
  }
  g.fillStyle="#0a0706";g.fillRect(pinX-3,pinY-2,7,6);
  g.fillStyle="#7e6443";g.fillRect(pinX-2,pinY-2,5,4);
  g.fillStyle="#d3ad75";g.fillRect(pinX-2,pinY-2,3,1);
  // Veta del canto, bisel, dos aros de latón y corcho teñido.
  for(let py=-center;py<center;py++)for(let px=-center;px<center;px++){
    const x=(px-skew*py)/r;
    if(Math.abs(x)>1)continue;
    const frontY=(py+thickness*.5/axis)/(flat*r);
    const rim=Math.sqrt(1-x*x);
    if(frontY< -rim)continue;
    const depth=Math.max(0,(frontY-rim)*flat*r*axis);
    if(depth>thickness)continue;
    const y=Math.min(frontY,rim),d=Math.hypot(x,y);
    const angle=Math.atan2(y,x)+Math.PI/2+step/2+2*Math.PI;
    const sector=Math.floor(angle/step);
    const light=-x*.36-y*.55;
    let color,gain=.86+light*.23+rand()*.10;
    if(depth>0){
      const t=depth/thickness;
      const grain=Math.sin(angle*73+Math.sin(depth*.4))*.10;
      gain=.99-.57*t+light*.34+grain;
      color=t<.11?0xa47645:t<.19?0x2d1a11:t<.73?0x674029:t<.84?0x916138:0x24160f;
      if(Math.abs(angle%step-step*.5)<.013&&t>.18&&t<.74)color=0x392215;
    }else{
      const stripe=d>.715||d>.414&&d<.505;
      const wire=Math.min(angle%step,step-angle%step)*d<.008;
      if(d>.974)color=light>0?0xb18b58:0x664127;
      else if(d>.93)color=0x4c301f;
      else if(d>.82)color=Math.abs(angle%step-step/2)<.028&&d>.85&&d<.91?0xad946b:0x201916;
      else if(d<.067)color=0xb43e26;
      else if(d<.128)color=0x244535;
      else if(d>.80||wire)color=0x796044;
      else if(stripe)color=sector%2?0x345546:0x90352a;
      else color=sector%2?0xb59a71:0x30231c;
    }
    const rgb=[color>>16,(color>>8)&255,color&255].map(v=>Math.round(v*gain));
    g.fillStyle="rgb("+rgb.join(",")+")";g.fillRect(px,py,1,1);
  }
  // Atenuar también el cable y los herrajes sin oscurecer los píxeles transparentes.
  g.globalCompositeOperation="source-atop";
  g.fillStyle="rgba(13,8,5,.46)";
  g.fillRect(-center,-center,center*2,center*2);
  return sprite;
}
function dartboard(left,top,width,travel){
  const height=23-top,space=left+width-579;
  const r=Math.min(28,height*.55,Math.max(0,(space-101)*.39));
  if(r<6)return;
  const x=579+(space-101)*.49,y=top+height*.54;
  const skew=(308-x)/(198-y);
  const flat=Math.min(.76,1.14/Math.hypot(1,skew),height*.27/r);
  const pixelDensity=1.4;
  boardLayer??=edited.dart||createBoard(r*pixelDensity,skew,flat);
  const size=boardLayer.width/pixelDensity;
  const px=x-travel*wallScale(23-y);
  if(px+size<left)return;
  c.save();c.translate(px,y);
  c.transform(1,0,travel/wallDepth,1,0,0);
  c.drawImage(boardLayer,-size/2,-size/2,size,size);
  c.restore();
}
// Guante cenital. La palma se dibuja bajo la esfera y las cinco puntas por encima.
let gloveLayers;
function gloveArt(){
  const [palm,g]=makeSurface(32,38),[tips,f]=makeSurface(32,38);
  const colors=["#102043","#133b76","#1d5eaa","#278cde","#69c5fa","#b1e6ff"];
  function patch(ctx,color,rows){
    ctx.fillStyle=colors[color];
    for(const [x,y,w,h] of rows)ctx.fillRect(x,y,w,h);
  }
  patch(g,0,[[15,1,7,4],[19,3,7,4]]);
  patch(g,1,[[16,2,6,3],[20,4,4,3]]);
  patch(g,0,[[2,12,26,10],[4,21,22,4],[6,25,17,3],[7,28,12,4],[4,31,14,5],[2,35,14,3]]);
  patch(g,1,[[3,13,24,8],[5,19,20,5],[7,23,14,4],[8,26,10,5],[5,31,12,4],[3,35,12,2]]);
  patch(g,2,[[5,18,17,4],[6,22,15,2],[8,24,10,3],[9,27,6,3],[5,33,8,2]]);
  patch(g,3,[[4,18,3,4],[6,21,3,3],[8,24,4,3],[10,27,2,2],[6,31,11,2],[4,34,3,2]]);
  patch(g,4,[[7,30,4,1],[6,32,2,1]]);
  g.clearRect(0,29,32,9);
  patch(g,0,[[5,27,17,3],[3,29,20,5],[5,34,16,2],[8,36,10,1]]);
  patch(g,1,[[5,29,16,5],[7,34,12,1]]);
  patch(g,3,[[5,30,16,3],[7,33,12,1],[7,28,12,1]]);
  patch(g,4,[[6,30,4,2],[9,32,8,1],[18,30,2,1]]);
  patch(g,5,[[6,30,2,1]]);
  // Pulgar opuesto al resto de los dedos.
  patch(f,0,[[6,5,4,2],[4,7,7,4],[2,9,7,5],[1,12,6,6],[3,17,5,4]]);
  patch(f,2,[[6,6,3,4],[4,8,5,4],[3,11,4,4],[2,13,4,4],[4,16,3,4]]);
  patch(f,3,[[6,6,3,3],[5,8,3,3],[3,11,3,3],[3,15,2,2]]);
  patch(f,4,[[7,6,2,1],[5,8,2,2],[3,11,1,2]]);
  // Índice en la parte superior y tres dedos flexionados por el lado derecho.
  patch(f,0,[[12,0,6,1],[11,1,8,4],[12,5,6,1]]);
  patch(f,2,[[12,1,6,3],[13,4,4,1]]);
  patch(f,4,[[13,1,4,1],[12,2,2,1]]);
  for(const [x,y] of [[21,3],[21,10],[19,17]]){
    patch(f,0,[[x,y,5,1],[x-1,y+1,8,4],[x,y+5,9,2],[x+5,y+3,4,6],[x+4,y+8,4,2]]);
    patch(f,1,[[x+1,y+4,7,2],[x+6,y+5,2,4]]);
    patch(f,3,[[x,y+1,5,3],[x+1,y+4,4,1],[x+5,y+2,2,3],[x+7,y+4,1,3]]);
    patch(f,4,[[x+1,y+1,3,1],[x,y+2,2,1],[x+5,y+3,1,1]]);
  }
  return [edited.palm||palm,edited.tips||tips];
}
function drawGlove(layer){
  gloveLayers??=gloveArt();
  const u=gloveUnit;
  c.drawImage(gloveLayers[layer],white.x-15*u,white.y-13*u,32*u,38*u);
}
let cueIcon;
function drawEffect(){
  const {x,y}=selector(),r=selectorRadius;
  if(!cueIcon){
    const [s,ctx]=makeSurface(42,42);
    paintSphere(sphere(0,0,0),{s,ctx,tex:skins[0].tex},20,21,21);
    cueIcon=s;
  }
  c.save();c.translate(x,y);c.imageSmoothingEnabled=false;
  c.drawImage(cueIcon,-r,-r,2*r,2*r);
  rect(-r*.8,0,r*1.6,1,"#54433354");rect(0,-r*.8,1,r*1.6,"#54433354");
  const px=Math.round(effect.x*r*.82),py=Math.round(effect.y*r*.82);
  pixelBox(px-4,py-4,8,8,"#782722",2);
  pixelBox(px-3,py-3,6,6,"#e84132",2);
  rect(px-1,py-2,2,2,"#ffbe87");
  c.restore();
  label("Efecto",x,y+r+10,9,"#f2dfbe","center");
}
function pixelDisc(x,y,r,color){
  for(let j=-r;j<=r;j++){
    const dx=Math.round(Math.sqrt(r*r-j*j));
    rect(x-dx,y+j,2*dx+1,1,color);
  }
}
function drawRoom(left,top,W,H){
  c.drawImage(roomLayer(W,H,top),left,top,W,H);
  wallDetails(left,top,W,0);
}
function wallDetails(left,top,W,travel){
  dartboard(left,top,W,travel);
  // Un solo gradiente para los tablones y la diana a la misma altura.
  const shade=c.createLinearGradient(0,top,0,23);
  shade.addColorStop(0,"#0003");shade.addColorStop(.7,"#0000");shade.addColorStop(1,"#0008");
  rect(left,top,W,23-top,shade);
  rect(left,23,W,2,"#040608");rect(left,25,W,2,"#0006");
}
function pixelBox(x,y,w,h,color,r=3){
  rect(x+r,y,w-2*r,h,color);
  rect(x+1,y+1,r-1,h-2,color);rect(x+w-r,y+1,r-1,h-2,color);
  rect(x,y+r,1,h-2*r,color);rect(x+w-1,y+r,1,h-2*r,color);
}
const blockFont={
  T:"11111 00100 00100 00100 00100 00100 00100",I:"111 010 010 010 010 010 111",
  R:"11110 10001 10001 11110 10100 10010 10001",O:"01110 10001 10001 10001 10001 10001 01110",
  S:"01111 10000 10000 01110 00001 00001 11110",M:"10001 11011 10101 10101 10001 10001 10001",
  A:"01110 10001 10001 11111 10001 10001 10001",N:"10001 11001 11001 10101 10011 10011 10001",
  "+":"00000 00100 00100 11111 00100 00100 00000",0:"01110 11011 11011 11011 11011 11011 01110",1:"00110 01110 00110 00110 00110 00110 01111",
  2:"11110 00011 00011 01110 11000 11000 11111",3:"11110 00011 00011 01110 00011 00011 11110",
  4:"11011 11011 11011 11111 00011 00011 00011",5:"11111 11000 11000 11110 00011 00011 11110",
  6:"01110 11000 11000 11110 11011 11011 01110",7:"11111 00011 00110 00110 01100 01100 01100",
  8:"01110 11011 11011 01110 11011 11011 01110",9:"01110 11011 11011 01111 00011 00011 01110",
  "-":"0000 0000 0000 1111 0000 0000 0000"
};
// Fuente de siete filas. Cada entero es una fila de la cuadrícula.
const fontRows={
  B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],D:[30,17,17,17,17,17,30],
  E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[15,16,16,23,17,17,15],
  H:[17,17,17,31,17,17,17],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],
  L:[16,16,16,16,16,16,31],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],
  U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],
  X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
  a:[0,0,14,1,15,9,15],b:[8,8,14,9,9,9,14],c:[0,0,7,8,8,8,7],
  d:[1,1,7,9,9,9,7],e:[0,0,6,9,15,8,7],f:[3,4,7,4,4,4,4],
  g:[0,0,7,9,7,1,14],h:[8,8,14,9,9,9,9],i:[1,0,1,1,1,1,1],
  j:[1,0,1,1,1,5,2],k:[8,8,9,10,12,10,9],l:[2,2,2,2,2,2,1],
  m:[0,0,26,21,21,21,21],n:[0,0,14,9,9,9,9],o:[0,0,6,9,9,9,6],
  p:[0,0,14,9,14,8,8],q:[0,0,7,9,7,1,1],r:[0,0,11,12,8,8,8],
  s:[0,0,7,8,6,1,14],t:[4,4,7,4,4,4,3],u:[0,0,9,9,9,9,7],
  v:[0,0,17,17,17,10,4],w:[0,0,17,17,21,21,10],x:[0,0,17,10,4,10,17],
  y:[0,0,9,9,7,1,14],z:[0,0,15,2,4,8,15],ó:[2,4,6,9,9,9,6],
  ú:[2,4,9,9,9,9,7],í:[1,2,0,2,2,2,2],Ó:[2,4,14,17,17,17,14],"·":[0,0,0,1,0,0,0],
  "‹":[0,1,2,4,2,1,0],"›":[0,4,2,1,2,4,0],"×":[0,17,10,4,10,17,0],
  "/":[1,1,2,4,8,16,16]," ":[0,0,0,0,0,0,0]
};
for(const [ch,rows] of Object.entries(fontRows)){
  const width=ch===" "?3:Math.max(...rows).toString(2).length;
  blockFont[ch]=rows.map(n=>n.toString(2).padStart(width,"0")).join(" ");
}
const textSprites=new Map();
function pixelLabel(g,str,x,y,size,color,align="center"){
  const key=color+"|"+str;
  let sprite=textSprites.get(key);
  if(!sprite){
    const glyphs=[...str].map(ch=>(blockFont[ch]||blockFont[" "]).split(" "));
    const width=glyphs.reduce((sum,rows)=>sum+rows[0].length+1,0)-1;
    const [s,ctx]=makeSurface(width,7);
    ctx.fillStyle=color;
    let pos=0;
    for(const rows of glyphs){
      rows.forEach((row,i)=>{
        for(const run of row.matchAll(/1+/g))ctx.fillRect(pos+run.index,i,run[0].length,1);
      });
      pos+=rows[0].length+1;
    }
    sprite=s;textSprites.set(key,s);
  }
  const w=sprite.width*size*.106,h=size*.86;
  g.imageSmoothingEnabled=false;
  g.drawImage(sprite,x-(align==="center"?w/2:align==="right"?w:0),y-h/2,w,h);
}
function hudLayout(){
  const bottom=(innerHeight-oy)/scale;
  const factor=Math.min(1.34,(bottom-379)/46);
  return {bottom,factor};
}
function drinksPoint(e){
  return {x:(e.clientX-ox)/scale,y:(e.clientY-oy)/scale};
}
// Las dos vistas del bar y la mesa comparten el mismo anclaje en pantalla.
// En el primer plano las tarjetas salen por abajo antes de entrar por la derecha.
function resourcePose(side,focus=0){
  const {bottom,factor}=hudLayout();
  if(focus<=.43){
    const y=mix(bottom-8-46*factor,bottom+3,ease(focus/.43));
    return {x:308+side*43*factor,y,factor};
  }
  const right=(innerWidth-ox)/scale;
  const edge=right-shopView().x/scale;
  const x=mix(right+36*factor,edge-48*factor,ease((focus-.43)/.57));
  const y=(innerHeight*.5-oy)/scale+(side<0?-53:5)*factor;
  return {x,y,factor};
}
function resourceCard(side,value,flash=0,focus=0,pop=0){
  const {x,y,factor}=resourcePose(side,focus);
  const t=flash/.63,shake=t*Math.sin(t*35);
  const size=factor*(1+.14*pop);
  c.save();
  c.translate(x+shake*3.6,y-24*(size-factor)+2.6*t*Math.cos(t*44));
  c.scale(size,size);c.rotate(shake*.075);
  if(side<0)resourceFace(side,"Tiros",flash?(penalty?"-2":"-1"):value,"#c43139","#771b27",flash);
  else resourceFace(side,"Agarres",flash?"-1":value,pop?"#289edc":"#1878ce","#0c427d",flash);
  c.restore();
}
function resourceFace(side,name,value,color,shadow,flash){
  if(!flash&&edited[side<0?"tiros":"manos"]){
    c.drawImage(edited[side<0?"tiros":"manos"],-33,0,66,48);
  }else{
  pixelBox(-33,2,66,46,"#070b10",5);
  pixelBox(-33,0,66,46,flash?"#932a28":shadow,5);
  pixelBox(-32,0,64,43,flash?"#fc443e":color,4);
  }
  label(name,0,10,13,"#fff","center");
  label(String(value),0,29,24,"#fff","center");
}
let displaySkin;
function pocketDisplay(){
  const x=42-ox/scale,y=43-oy/scale,r=selectorRadius;
  c.save();c.translate(x,y);
  if(edited.pocket)c.drawImage(edited.pocket,-29,-29,58,58);else{
  pixelDisc(0,0,28,"#775939");
  pixelDisc(0,0,27,"#23272a");
  pixelDisc(0,0,25,"#05090c");
  }
  if(latestBall){
    if(!displaySkin){
      const [s,ctx]=makeSurface(42,42);displaySkin={s,ctx};
    }
    const p=ease(reveal),angle=(1-p)*Math.PI*1.6;
    if(displaySkin.index!==latestBall||displaySkin.angle!==angle){
      const co=Math.cos(angle),si=Math.sin(angle);
      displaySkin.tex=skins[latestBall].tex;
      paintSphere({axes:[[1,0,0],[0,co,si],[0,-si,co]]},displaySkin,20,21,21);
      displaySkin.index=latestBall;displaySkin.angle=angle;
    }
    const radius=(r-1)*(.18+.82*p);
    c.globalAlpha=.12+.88*p;c.imageSmoothingEnabled=false;
    c.drawImage(displaySkin.s,-radius,-radius-10*(1-p),2*radius,2*radius);
  }
  c.restore();
  const bonus=latestBall&&reveal<.82;
  const shake=bonus?Math.sin(reveal*26)*(1-reveal)*3:0;

  label(bonus?"+1/15":pocketCount+"/15",x+shake,y+r+13,bonus?16:15,"#fff1c8","center");
}
function overBarTest(e){
  const pt={x:(e.clientX-ox)/scale,y:(e.clientY-oy)/scale};
  return hudSlide===0&&inside(pt,420,hudLayout().bottom-40,94,23);
}
function drawBarTest(){
  const y=hudLayout().bottom-40;
  if(edited.probar)c.drawImage(edited.probar,420,y,94,25);else{
  pixelBox(420,y+2,94,23,"#100e10");
  pixelBox(420,y,94,23,"#976e43");
  pixelBox(422,y+2,90,19,"#292224");
  }
  label("Probar bar",467,y+11,11,"#ffe2a8","center");
}
function progressPanel(){
  const right=(innerWidth-ox)/scale,k=Math.min(1,(right-580)/99);
  c.save();c.translate(right-8-92*k,7-oy/scale);c.scale(k,k);
  if(edited.level)c.drawImage(edited.level,0,0);else{
  pixelBox(0,2,92,59,"#080f13",5);
  pixelBox(0,0,92,59,"#414e51",5);
  }
  for(const [i,title,num] of [[0,"Nivel",levelNumber()+"/8"],[1,"Ronda",roundNumber()+"/3"]]){
    const y=5+26*i;
    if(!edited.level)pixelBox(5,y,82,23,"#182225");
    label(title,11,y+11,10,"#fff");
    label(num,81,y+11,14,"#ffa63d","right");
  }
  c.restore();
  const walletWidth=Math.min(155,right-592),walletX=right-8-walletWidth;
  const walletScale=walletWidth/120;
  c.save();c.translate(walletX,208-33*walletScale);c.scale(walletScale,walletScale);
  if(edited.wallet)c.drawImage(edited.wallet,0,0,120,69);else{
  pixelBox(0,3,120,66,"#070b0e",6);
  pixelBox(0,0,120,66,"#455558",6);
  pixelBox(4,4,112,58,"#182225",4);
  rect(9,5,102,2,"#2b363b");
  pixelDisc(92,35,17,"#784214");pixelDisc(92,32,17,"#ed951d");
  pixelDisc(92,31,15,"#ffdf67");pixelDisc(92,31,12,"#c37410");
  pixelDisc(92,32,11,"#f8b82d");
  rect(90,24,4,16,"#b86a12");rect(89,23,4,15,"#ffea80");
  rect(82,20,5,2,"#fff9b6");rect(84,18,4,2,"#fff9b6");
  }
  const size=Math.min(39,94/String(run.cash).length);
  label(String(run.cash),41,36,size,"#834517","center");
  label(String(run.cash),40,33,size,"#ffcf60","center");
  if(moneyTime){
    c.globalAlpha=clamp01(moneyTime*4);
    label("+1",60,76+moneyTime*18,20,"#ffdf69","center");
  }
  c.restore();
  for(const gain of pocketGains){
    const upper=gain.y<208;
    const pos=upper?38:376,dy=(1-gain.life)*15*(upper?-1:1);
    c.save();c.globalAlpha=clamp01(gain.life*2);
    label("+1",gain.x+1,pos+dy+1,13,"#23170e","center");
    label("+1",gain.x,pos+dy,13,"#ffda67","center");c.restore();
  }
  if(comboTime){
    const t=2.2-comboTime,size=84*(1-Math.exp(-16*t)*Math.cos(22*t));
    const col=["#ff577d","#ffd648","#5be792","#54dfff","#c98cff"][Math.floor(t*9)%5];
    c.save();c.globalAlpha=clamp01(comboTime*3);
    c.translate(walletX-(shotPots>9?101:75),202);c.rotate(-.23);
    label("×"+shotPots,4,6,Math.max(1,size),"#161322","center");
    label("×"+shotPots,0,0,Math.max(1,size),col,"center");c.restore();
  }
}
function gameOver(count){
  rect(-ox/scale,-oy/scale,innerWidth/scale,innerHeight/scale,"#a12c27af");
  pixelBox(192,102,232,224,"#1d171d",7);
  pixelBox(192,98,232,224,"#b8c2c2",7);
  pixelBox(194,100,228,220,"#35484d",6);
  label("GAME OVER",309,128,31,"#182328","center");
  label("GAME OVER",308,125,31,"#ff5546","center");
  label(earlyBlack?"Negra antes de tiempo":"Te has quedado sin tiros",308,150,11,"#ffe4bf","center");
  pixelBox(207,163,202,101,"#172428");
  [["Ronda",run.round,"#ffd177"],["Embocadas",count+"/15","#ffcc70"],
   ["Tiros usados",shots,"#cfabff"],["Agarres usados",handLimit+run.gripBonus-hands,"#70da99"]].forEach(([name,n,color],i)=>{
    const y=168+i*23;
    pixelBox(212,y,192,20,"#849297");
    label(name,220,y+10,11,"#fff");
    pixelBox(335,y+1,68,18,"#182528");
    label(String(n),369,y+10,12,color,"center");
  });
  pixelBox(222,280,172,26,"#76272a");
  pixelBox(222,277,172,26,"#ed493d");
  label("Reintentar ronda",308,290,13,"#fff","center");
}
function draw(tableOnly=false,sceneOnly=false){
  c.setTransform(scale*density,0,0,scale*density,ox*density,oy*density);
  if(tableOnly)c.clearRect(-ox/scale,-oy/scale,innerWidth/scale,innerHeight/scale);
  else drawRoom(-ox/scale,-oy/scale,innerWidth/scale,innerHeight/scale);
  c.save();
  if(edited.shadowTable)c.drawImage(edited.shadowTable,0,0);
  else{c.shadowColor="#000";c.shadowBlur=10*scale*density;c.shadowOffsetY=6*scale*density;}
  c.drawImage(table,0,0);c.restore();

  if(!tableOnly)coinTower();
  if(aim&&!tableOnly)guide();
  if(placing&&!tableOnly)drawGlove(0);
  falling.forEach(ball);
  balls.forEach(ball);
  if(tableOnly||sceneOnly)return;

  if(placing)drawGlove(1);
  const remaining=balls.filter(b=>b.n).length+Number(earlyBlack);
  if(lost){gameOver(15-remaining);return}
  drawHud();
  if(aim)stick();
}
function drawCards(){
  if(hudSlide>=1)return;
  c.save();
  c.translate(0,ease(hudSlide)*(hudLayout().bottom-350));
  resourceCard(-1,shotLimit-shots,shotFlash);
  resourceCard(1,hands,handFlash);
  c.restore();
}
let mouseConnected=false;
function controlHints(mouse){
  return [
    [mouse?"Clic izquierdo":"Clic izq","Apuntar"],["Shift + apuntar","Afinar el tiro"],
    [mouse?"Clic derecho + apuntar":"F","Fijar y cargar"],
    [mouse?"Clic derecho sobre bola":"Shift + clic","Agarrar"],
    ["Esc","Cancelar"],["Mantener R","Reiniciar"]
  ];
}
function watchMouse(){
  if(window.location?.hostname==="pocketchaos.localhost"&&window.chrome?.webview){
    window.chrome.webview.addEventListener("message",e=>update(e.data==="mouse"));
    return;
  }
  if(window.location?.hostname!=="127.0.0.1"||!window.EventSource)return;
  const stream=new EventSource("/raton");
  function update(active){
    if(mouseConnected!==active){mouseConnected=active;dirty=true}
  }
  stream.onmessage=e=>update(e.data==="1");
  stream.onerror=()=>update(false);
}
function drawControls(){
  const l=panelLayout(false),compact=l.w<111;
  const width=compact?99:Math.min(mouseConnected?152:136,l.w);
  const x=compact?l.x:l.cx-width/2;
  const y=compact?l.y+l.h+24:l.y+l.h+25;
  const size=Math.min(10,width/14.3);
  controlHints(mouseConnected).forEach(([key,action],i)=>{
    const left=x+(compact&&i>=3?width+10:0);
    const row=y+(compact?i%3*11:i*12);
    const stretch=mouseConnected?Math.min(1,width/(size*18.6)):1;
    c.save();c.translate(left,row);c.scale(stretch,1);
    label(key,0,0,size,"#c0c0c0");
    label(action,width/stretch,0,size,"#999999","right");
    c.restore();
  });
}
function drawHud(withCards=true){
  pocketDisplay();
  drawEffect();
  drawPanel(tableDrinks,run,false);
  drawControls();
  if(hudSlide<1){
    c.save();c.translate(0,ease(hudSlide)*(hudLayout().bottom-350));
    drawBarTest();
    c.restore();
    if(withCards)drawCards();
  }
  progressPanel();
}
let dirty=true,last=0,elapsed=0;
let wonAt=null;
function captureScene(){
  const [s,g]=makeSurface(canvas.width,canvas.height);
  g.drawImage(canvas,0,0);return s;
}
function makeApron(){
  const [s,g]=makeSurface(538,54),rnd=seedRandom(386);
  function box(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
  box(0,0,538,54,"#432723");
  for(let y=0;y<54;y++){
    box(0,y,538,1,y<4||y>=50?"#22171a":y<7||y>=47?"#675045":y<18?"#41332d":"#342926");
  }
  for(let i=0;i<2300;i++){
    const x=Math.floor(rnd()*538),y=6+Math.floor(rnd()*42);
    box(x,y,1+Math.floor(rnd()**3*77),1,rnd()<.48?"#1a0c1336":"#d9935a1b");
  }
  for(const x of [0,520]){
    for(let i=0;i<18;i++){
      const n=x?17-i:i;
      box(x+i,0,1,54,n<3?"#47362a":n<6?"#856345":n<9?"#b29360":n<15?"#715034":"#38271e");
    }
  }
  for(const x of [11,56,143,226,312,395,482,527]){
    for(const y of [10,41]){
      box(x-2,y-1,5,4,"#251918");box(x-1,y-2,3,4,"#93704e");box(x-1,y-2,2,1,"#e9cc84");
    }
  }
  box(18,23,502,1,"#31191755");box(18,24,502,1,"#c3794944");
  return s;
}
let apron;
function captureHud(){
  const w=canvas.width,h=canvas.height,k=scale*density;
  c.save();
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
  c.setTransform(k,0,0,k,ox*density,oy*density);
  drawHud(false);
  const panels=captureScene();
  // Guardar las dos tarjetas juntas, con margen para el temblor del -1.
  const f=hudLayout().factor;
  const cw=Math.min(w,2*Math.ceil((82*f+6)*k)),ch=Math.min(h,Math.ceil((52*f+13)*k));
  const [cards,g]=makeSurface(cw,ch);
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
  c.setTransform(k,0,0,k,ox*density,oy*density);
  drawCards();c.restore();
  g.drawImage(canvas,Math.floor((w-cw)/2),h-ch,cw,ch,0,0,cw,ch);
  return {panels,cards};
}
function slideHud(t,travelHud=null){
  const leaving=t<.5;
  const amount=ease(clamp01((leaving?t:1-t)/.24));
  const hud=travelHud||(leaving?transition.oldHud:transition.newHud);
  if(amount<1&&hud){
    const {panels,cards}=hud;
    const w=canvas.width,h=canvas.height,dx=Math.round(amount*w*.53);
    for(const dir of [-1,1]){
      const x=dir<0?0:w/2;
      c.drawImage(panels,dir<0?0:panels.width/2,0,panels.width/2,panels.height,x+dir*dx,0,w/2,h);
    }
    const cw=cards.width*w/panels.width,ch=cards.height*h/panels.height;
    c.drawImage(cards,Math.floor((w-cw)/2),h-Math.round(ch*(1-amount)),cw,ch);
  }
  for(const el of [reset,full]){
    el.style.transform="translateX("+Math.round(innerWidth*.52*amount)+"px)";
    el.style.visibility=travelHud||amount===1||!hud?"hidden":"";
  }
}
function resetRun(){
  shop=null;wonAt=null;run.round=1;run.cash=0;run.gripBonus=0;run.inventory.fill(0);clearCheckpoint();
  reset.style.display="grid";resize();rack();
}
// Mesa del cierre circular. Se dibuja una vez a la escala de la interfaz.
// Las bandas se alargan según la ventana, pero las troneras siguen siendo redondas.
function resetCloth(width,height){
  const unit=Math.min(width,height)/360;
  const w=Math.round(width/unit),h=Math.round(height/unit);
  const [surface,g]=makeSurface(w,h),rand=seedRandom(105);
  const box=(x,y,a,b,color)=>paintRect(g,x,y,a,b,color);
  function disc(x,y,r,color){
    for(let i=-r;i<=r;i++){
      const n=Math.floor(Math.sqrt((r+.5)**2-i*i));
      box(x-n,y+i,n*2+1,1,color);
    }
  }
  box(0,0,w,h,miniFelt);
  // Fibra corta del paño y sombra bajo las bandas.
  for(let i=0;i<w*h/9;i++){
    box(Math.floor(rand()*w),Math.floor(rand()*h),rand()<.8?1:2,1,rand()<.5?"#06294313":"#8fdaf111");
  }
  function rail(len,long){
    const mid=Math.floor(len/2);
    box(0,0,len,18,"#291713");
    box(0,2,len,13,"#653822");
    box(0,3,len,1,"#a76a38");
    box(0,5,len,2,"#82492a");
    box(0,12,len,3,"#4c281d");
    box(0,16,len,1,"#b87842");
    for(let i=0;i<len*.65;i++){
      const x=Math.floor(rand()*(len-24)),y=4+Math.floor(rand()*10);
      box(x,y,2+Math.floor(rand()**2*21),1,rand()<.5?"#2d151552":"#e6a95935");
    }
    const marks=long?8:4;
    for(let i=1;i<marks;i++){
      if(long&&i===4)continue;
      const x=Math.round(23+(len-46)*i/marks);
      for(let j=-4;j<=4;j++){
        const d=4-Math.abs(j);
        box(x-d,9+j,2*d+1,1,"#301c18");
        if(d>0)box(x-d+1,9+j,2*d-1,1,j<1?"#ffdfa1":"#ce9e63");
      }
    }
    // El bisel se abre hacia cada boca.
    function cushion(a,b){
      const colors=["#031e32","#064264","#08567c","#096894","#096894","#0b729d",
        "#138bb4","#27a4c7","#1483aa","#095479","#063753","#031e32"];
      colors.forEach((color,j)=>box(a+j,18+j,b-a-2*j,1,color));
      for(let j=0;j<10;j++)box(a+11,30+j,b-a-22,1,"rgba(4,31,53,"+(.42/(1+j*.68))+")");
      for(let j=1;j<10;j++){
        box(a+j,18+j,2,1,"#09577c");
        box(b-j-2,18+j,2,1,"#0b4868");
      }
    }
    if(long){
      cushion(34,mid-11);cushion(mid+11,len-34);
      box(mid-18,0,36,16,"#372414");
      box(mid-16,1,32,14,"#876031");
      box(mid-15,2,30,2,"#d29e55");
      box(mid-12,4,24,2,"#543521");
    }else cushion(34,len-34);
  }
  // Cuatro cantoneras de latón con la misma orientación que sus bandas.
  function corner(){
    for(const [d,color] of [[0,"#261b15"],[1,"#a47842"],[3,"#624126"],[4,"#946437"]]){
      box(d,d,39-2*d,18-2*d,color);
      box(d,d,18-2*d,39-2*d,color);
    }
    box(4,2,26,2,"#dfb76a");box(2,5,2,17,"#c6984c");
    for(let i=0;i<7;i++){
      box(0,i,7-i,1,"#201712");box(7-i,i,2,1,"#b88249");
    }
    for(const [x,y] of [[8,33],[33,8],[9,9]]){
      disc(x,y,2,"#3d2718");box(x-1,y-1,2,2,"#be9152");
    }
  }
  function pocket(x,y){
    disc(x,y,17,"#051b3733");disc(x,y,15,"#05192d77");
    disc(x,y,14,"#062a3c");disc(x,y-1,13,"#503624");
    disc(x,y,13,"#111823");disc(x,y+1,11,"#040911");
    box(x-4,y+12,9,1,"#14374a");
  }
  for(let side=0;side<4;side++){
    const len=side%2?h:w,long=(side%2===0)===(w>=h);
    g.save();
    g.translate(side===1||side===2?w:0,side>=2?h:0);
    g.rotate(side*Math.PI/2);
    rail(len,long);
    if(long)pocket(Math.floor(len/2),19);
    g.restore();
  }
  for(const x of [0,w])for(const y of [0,h]){
    g.save();g.translate(x,y);g.scale(x?-1:1,y?-1:1);
    corner();pocket(23,23);g.restore();
  }
  return surface;
}
// Las partículas nacen en las coordenadas de sus propios píxeles de la bola.
// La semilla fija permite dibujar cualquier fotograma sin depender de los FPS.
function galaxyDust(){
  const rand=seedRandom(1010),dust=[];
  for(let y=-32;y<32;y+=2)for(let x=-32;x<32;x+=2){
    const r=Math.hypot(x+1,y+1)/32;
    if(r>1.025)continue;
    const arm=Math.atan2(y+1,x+1);
    const scatter=rand();
    dust.push({x,y,birth:810+195*(1-r)+rand()*65,
      distance:6+Math.pow(r,1.5)*(63+rand()*35),
      angle:(arm<0?Math.PI:0)+(rand()-.5)*(.35+scatter**3*2.7),
      color:Math.floor(rand()*6),spark:rand()<.035,drift:rand()});
  }
  return dust;
}
function drawResetGalaxy(ms,w,h){
  const scene=transition;
  const [layer,g]=scene.galaxy;
  const px=Math.min(w,h)/360;
  const shake=Math.sin(Math.PI*clamp01((ms-700)/300));
  const cx=Math.round(shake*3*Math.sin(ms*.098)),cy=Math.round(shake*2*Math.cos(ms*.075));
  g.clearRect(0,0,layer.width,layer.height);
  g.save();g.translate(layer.width/2,layer.height/2);
  const box=(x,y,n,m,color)=>paintRect(g,x,y,n,m,color);
  function star(x,y,r,color){
    if(r<=0)return;
    g.save();g.translate(x,y);
    const d=Math.ceil(r*.59);
    box(-d,-d,2*d+1,2*d+1,"#9651ff3d");
    box(-r,0,r*2+1,1,color);box(0,-r,1,r*2+1,color);
    if(r>3){
      box(-1,-d,3,2*d+1,color);box(-d,-1,2*d+1,3,color);
      box(-1,-1,3,3,"#fffde4");
    }
    box(0,0,1,1,"#ffffff");g.restore();
  }
  const gather=ease(clamp01((ms-630)/410));
  const fade=1-ease(clamp01((ms-1310)/290));
  const pulse=gather*fade;
  // Halo violeta detrás de la espiral.
  if(pulse>0){
    const radius=54+32*pulse;
    const glow=g.createRadialGradient(0,0,0,0,0,radius);
    glow.addColorStop(0,"#ddaaff");glow.addColorStop(.24,"#a255e8");
    glow.addColorStop(.56,"#5423b6ba");glow.addColorStop(1,"#37197e00");
    g.globalAlpha=pulse;box(-90,-90,180,180,glow);g.globalAlpha=1;
  }
  if(ms<800){
    const d=2*Math.round(36*ease(clamp01(ms/175)));
    if(d)g.drawImage(resetBall,cx-d/2,cy-d/2,d,d);
  }else{
    const ink=["#8037d9","#b559ff","#e694ff","#fff0ff","#99caff","#ffcf86"];
    for(const p of scene.dust){
      const x=Math.round(p.x*1.125),y=Math.round(p.y*1.125);
      if(ms<=p.birth){
        const dx=Math.round((p.x+2)*1.125)-x,dy=Math.round((p.y+2)*1.125)-y;
        g.drawImage(resetBall,p.x+32,p.y+32,2,2,x+cx,y+cy,dx,dy);
        continue;
      }
      const lift=ease(clamp01((ms-p.birth)/(1150-p.birth)));
      const collapse=ease(clamp01((ms-1180-p.drift*100)/225));
      if(collapse===1)continue;
      const r=p.distance*(1-collapse);
      const a=p.angle+(ms-1090)*.005-r*.064+1.5*collapse;
      const u=r*Math.cos(a),v=.61*r*Math.sin(a);
      const sx=Math.round(mix(x+cx,.94*u+.34*v,lift));
      const sy=Math.round(mix(y+cy,.94*v-.34*u,lift));
      const size=lift>.75&&p.drift<.48?1:2;
      if(p.spark&&lift>.35)star(sx,sy,Math.round((1-collapse)*lift*(3+p.drift*3)),"#ffdb98");
      else{
        if(size===2)box(sx-1,sy-1,4,4,"#9f43eb55");
        box(sx,sy,size,size,ink[collapse>.55?3:p.color]);
      }
    }
  }
  // Motas que quedan suspendidas y destello final de cuatro puntas.
  if(pulse>0){
    for(let i=0;i<36;i++){
      const a=i*2.4+ms*.0006,r=(44+i*13%76)*(.68+.32*gather);
      const x=Math.round(Math.cos(a)*r),y=Math.round(Math.sin(a)*r*.76);
      const brightness=.55+.45*Math.sin(i+ms*.016);
      star(x,y,Math.round((i%5?1:4)*pulse*brightness),i%3?"#dcb5ff":"#ffdc83");
    }
    const flare=ease(clamp01((ms-1040)/290))*(1-ease(clamp01((ms-1360)/225)));
    const ray=Math.round(flare*25);
    star(0,0,ray,"#d692ff");
    star(0,0,Math.round(ray*.64),"#fff0c3");
    star(0,0,Math.round(ray*.32),"#ffffff");
  }
  g.restore();
  c.drawImage(layer,Math.round((w-layer.width*px)/2),Math.round((h-layer.height*px)/2),
    Math.round(layer.width*px),Math.round(layer.height*px));
}
function startBarReset(now){
  const before=captureScene();
  resetRun();draw();
  transition={kind:"iris",start:now,before,after:captureScene(),
    cloth:edited.resetFelt||resetCloth(canvas.width,canvas.height),dust:galaxyDust(),galaxy:makeSurface(256,210)};
  reset.style.visibility=full.style.visibility="hidden";
}
// El recorte usa celdas cuadradas más gruesas que los píxeles de la madera.
function irisWindow(w,h,progress){
  const step=Math.max(1,Math.round(Math.min(w,h)/72));
  const radius=progress*Math.hypot(w,h)/2;
  c.beginPath();
  for(let i=0;i*step<h/2;i++){
    const dy=(i+.5)*step;
    if(dy>=radius)break;
    const dx=Math.round(Math.sqrt(radius*radius-dy*dy)/step)*step;
    const x=Math.floor(w/2-dx),y=Math.floor(h/2-i*step);
    if(dx){
      c.rect(x,y-step,w-2*x,step);
      c.rect(x,Math.floor(h/2)+i*step,w-2*x,step);
    }
  }
  c.clip();
}
function renderBarReset(now){
  const ms=now-transition.start;
  const w=canvas.width,h=canvas.height;
  const closing=ms<700;
  const progress=closing?1-ease(clamp01(ms/700)):ease(clamp01((ms-1030)/700));
  c.save();c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
  c.drawImage(transition.cloth,0,0,w,h);
  if(progress>0){
    c.save();
    if(progress<1)irisWindow(w,h,progress);
    c.drawImage(closing?transition.before:transition.after,0,0,w,h);
    c.restore();
  }
  if(ms<1600)drawResetGalaxy(ms,w,h);
  c.restore();
  if(ms>=1730){
    transition=null;reset.style.visibility=full.style.visibility="";draw();
  }
}
function startFlip(now){
  if(transition)return;
  holdR=null;
  if(shop){startBarReset(now);return}
  const before=balls.map(b=>({...b}));
  const [previous,ctx]=makeSurface(616,385);
  ctx.drawImage(table,0,0);
  if(roundCoins>0){
    c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);
    c.scale(canvas.width/616,canvas.height/385);coinTower();c.restore();
    ctx.drawImage(canvas,0,0,616,385);
  }
  const oldHud=captureHud();
  resetRun();
  transition={kind:"flip",start:now,before,previous,after:balls.map(b=>({...b})),oldHud,newHud:captureHud()};
}
function flipProjection(p){
  const co=Math.cos(Math.PI*p),si=p===1?0:Math.sin(Math.PI*p);
  const half=27,depth=162,eye=1100;
  // La vista cenital es ortográfica. La perspectiva aumenta con la inclinación,
  // de modo que las dos aristas coinciden sólo en los extremos del giro.
  function project(y,z){
    const q=(eye-half*si)/(eye-si*(z*co-y*si));
    return {y:(y*co+z*si)*q,q};
  }
  return {co,si,half,depth,eye,project};
}
function drawApron(view){
  const {co,si,depth,half,project}=view;
  if(!si)return;
  apron??=edited.apron||makeApron();
  // El canto sigue el perfil de las dos cantoneras y el escalón de la madera.
  // Se proyecta cada tramo entre sus dos bordes. Al mirarlo desde arriba el
  // grosor se reduce a una fracción de píxel sin cambiar de sprite.
  const rim=[[0,21,18],[6,9,8],[17,2,0],[44,2,0],[44,3,3],
    [248,3,3],[248,0,1],[290,0,1],[290,3,3],[494,3,3],
    [494,1,0],[521,1,0],[532,7,7],[538,19,20]];
  const edge=(x,d,z)=>{
    const point=project(-depth+d,z);
    return {x:(x-269)*point.q,y:point.y};
  };
  const reverse=(1-co)/2;
  for(let j=1;j<rim.length;j++){
    const [x0,a,b]=rim[j-1],[x1,d,e]=rim[j];
    if(x1===x0)continue;
    const inset0=mix(a,b,reverse),inset1=mix(d,e,reverse);
    const count=Math.ceil((x1-x0)/5);
    function ends(t){
      const x=mix(x0,x1,t),y=mix(inset0,inset1,t);
      return {x,back:edge(x,y,-half),front:edge(x,y,half)};
    }
    let from=ends(0);
    for(let i=1;i<=count;i++){
      const to=ends(i/count),a=from.back,b=to.back;
      const dy=from.front.y-a.y,dx=(from.front.x-a.x+to.front.x-b.x)*.5;
      const span=to.x-from.x;
      c.save();
      c.globalAlpha=clamp01(dy*scale*density);
      c.transform((b.x-a.x)/span,(b.y-a.y)/span,dx/54,dy/54,a.x,a.y);
      c.drawImage(apron,from.x,0,span,54,0,0,span+.4,54);
      c.restore();from=to;
    }
  }
}
function flipTable(p){
  const view=flipProjection(p);
  const {co,si,half,depth,eye,project}=view;
  c.save();c.setTransform(scale*density,0,0,scale*density,ox*density,oy*density);
  drawRoom(-ox/scale,-oy/scale,innerWidth/scale,innerHeight/scale);
  c.translate(308,208);c.imageSmoothingEnabled=false;
  const k=Math.abs(co),sign=co>=0?1:-1;
  c.save();c.translate(0,6);c.scale(1,k+half*si/depth);
  c.filter="blur("+10*scale*density+"px)";c.fillStyle="#000c";
  c.beginPath();c.roundRect(-269,-162,538,324,18);c.fill();c.restore();
  drawApron(view);
  if(k>si*half/eye){
    const texture=sign>0?transition.previous:table;
    let a=project(-sign*depth,sign*half);
    for(let n=0;n<324;n++){
      const b=project(sign*(n+1-depth),sign*half);
      const span=540*(a.q+b.q)/2;
      if(b.y>a.y)c.drawImage(texture,38,46+n,540,1,-span/2,a.y,span,b.y-a.y+.5);
      a=b;
    }
    // Proyección de los centros a la altura de una bola, con escala unitaria al final.
    const list=sign>0?transition.before:transition.after;
    const projected=list.map(b=>{
      const y=sign*(b.y-208),z=sign*(half+R);
      const q=(eye-si*(half+R*k))/(eye-si*(z*co-y*si));
      const axes=b.axes.map(([x,v,w])=>[x,v*k+w*si*sign,w*k-v*si*sign]);
      return {q,b:{...b,projection:q,x:308+(b.x-308)*q,y:208+(y*co+z*si)*q,axes}};
    }).sort((a,b)=>a.q-b.q);
    const lip=project(-depth,sign*(half+6));
    c.save();c.beginPath();c.rect(-350,lip.y,700,sign*420);c.clip();
    c.translate(-308,-208);
    for(const item of projected)ball(item.b);
    c.restore();
  }
  c.restore();
}
function makePanWall(){
  const width=innerWidth/scale,height=23+oy/scale;
  const [strip,g]=makeSurface(Math.ceil(width*2),Math.ceil(height*2));
  g.scale(2,2);
  return {strip,g,width,height,planks:wallTexture(width*(1+panDistance)+2,height)};
}
function movingWall(layer,travel,w,h){
  const {width,height,strip,g,planks}=layer,top=23-height,left=308-width/2;
  g.clearRect(0,0,strip.width/2,strip.height/2);
  wall(g,width,height,planks,travel);
  c.save();
  c.scale(w/width,h/(2*(height+wallDepth)));
  c.translate(-left,-top);
  c.drawImage(strip,left,top,width,height);
  wallDetails(left,top,width,travel);
  c.restore();
}
function makeWalkway(){
  const [s,g]=makeSurface(1280,720),rng=seedRandom(471);
  for(let col=0;col<20;col++){
    const x=col*64;
    g.fillStyle=["#422b23","#382522","#493128","#352421"][col%4];
    g.fillRect(x,0,64,720);
    g.fillStyle="#181215";g.fillRect(x,0,3,720);
    g.fillStyle="#825337";g.fillRect(x+3,0,1,720);
    for(let i=0;i<620;i++){
      g.fillStyle=rng()>.48?"#1e0f144d":"#d38b4921";
      g.fillRect(x+4+Math.floor(rng()*59),Math.floor(rng()*720),1+Math.floor(rng()*3),1+Math.floor(rng()**4*115));
    }
    for(let y=Math.floor(rng()*250);y<720;y+=280){
      g.fillStyle="#1c1414";g.fillRect(x,y,64,3);
      for(const u of [10,54])g.fillRect(x+u,y+7,3,3);
    }
  }
  const shade=g.createLinearGradient(0,0,0,720);
  shade.addColorStop(0,"#110d11cc");shade.addColorStop(.6,"#21171412");shade.addColorStop(1,"#130e1277");
  g.fillStyle=shade;g.fillRect(0,0,1280,720);
  return s;
}
// El borde desgastado se genera una sola vez. Las fibras comparten la posición
// de la moqueta, también cuando se desplaza la cámara.
function carpetEnd(){
  const [s,g]=makeSurface(364,360),rng=seedRandom(319);
  const base=roomLayer(innerWidth/scale,innerHeight/scale,-oy/scale);
  let tear=0;
  for(let j=0;j<360;j++){
    tear=tear*.87+(rng()-.48)*3;
    const notch=19*Math.max(0,1-Math.abs(j-162)/23)+12*Math.max(0,1-Math.abs(j-283)/13);
    const end=Math.round(328+Math.sin(j*.031)*7+Math.sin(j*.12)*3+tear-notch);
    g.fillStyle="#130c0acc";g.fillRect(end,j,4,1);
    g.fillStyle="#100c0a55";g.fillRect(end+4,j,4,1);
    g.drawImage(base,0,j*base.height/360,base.width*end/640,base.height/360,0,j,end,1);
    g.fillStyle=rng()<.5?"#233136":"#19252c";g.fillRect(end-3,j,3,1);
    if(rng()<.65){
      g.fillStyle=rng()<.5?"#111d22":"#354044";
      g.fillRect(end-2,j,Math.floor(rng()*7)+2,1);
    }
    if(j%5===0){g.fillStyle="#514539";g.fillRect(end-5,j,2,1)}
  }
  return s;
}
// El frente de la barra y el plano de los asientos se proyectan por
// separado. En cenital las alturas se alejan del centro del encuadre.
const stoolBounds=[[49,358],[647,964],[1284,1618]];
// Un giro rígido alrededor del eje horizontal. Las distancias sobre planos
// horizontales se acortan con el coseno y las alturas con el seno.
const maxBarAngle=Math.acos(frontDepth);
function barPose(rise,eye=106){
  const angle=rise*maxBarAngle;
  const turn=Math.sin(angle)/Math.sin(maxBarAngle),overhead=1-turn;
  const floorScale=rise===1?frontDepth:Math.cos(angle);
  // La panorámica también ve el canto desde un lado. En la tienda el
  // objetivo queda centrado en la barra y el desplazamiento lateral es cero.
  const parallax=eye?overhead:0;
  const front=167*turn+.16*eye*parallax;
  const lip=-front,counter=lip-23*floorScale/frontDepth;
  const seatCenter=77*floorScale-(92.5+77*frontDepth)*turn-.095*(eye-77)*parallax;
  const depth=17*floorScale/frontDepth;
  const seat=seatCenter-depth/2,cushion=seatCenter+depth/2;
  return {rise,turn,overhead,parallax,front,lip,counter,top:counter-240*turn,
    seat,cushion,hem:cushion+14*turn+3*parallax,floorScale,floorSlope:ease(rise)/640,
    backFoot:48*floorScale,frontFoot:106*floorScale};
}
// Textura continua de los paneles sin taburetes. Se conserva la moldura
// original y se prolongan hacia el zócalo los dos pilares de madera.
function counterFront(){
  const [s,g]=makeSurface(1672,436);
  g.drawImage(bar,0,688,1672,169,0,0,1672,169);
  g.drawImage(bar,0,836,1672,21,0,169,1672,144);
  g.save();g.translate(0,414);g.scale(1,-1);
  g.drawImage(bar,0,752,1672,105,0,0,1672,105);g.restore();
  paintRect(g,0,414,1672,22,"#191516");paintRect(g,0,417,1672,5,"#724527");
  paintRect(g,0,422,1672,2,"#3d271f");
  for(const x of [0,1658]){
    paintRect(g,x,0,14,414,"#1b1411");
    paintRect(g,x+3,0,7,414,"#684128");
    paintRect(g,x+3,5,3,400,"#976742");
  }
  return s;
}
// Las partes desgastadas del cuero se mantienen en el mismo sitio. El
// dibujo de arriba tiene más fondo, un borde redondeado y costura propia.
function leatherSeat(index){
  const [a,b]=stoolBounds[index],rand=seedRandom(652+index);
  const [s,g]=makeSurface(192,160);
  const ends=[[[51,46],[9,7]],[[34,38],[1,1]],[[53,47],[2,4]]][index];
  for(let j=0;j<160;j++){
    const u=j/159,v=ease(u);
    const y=864+Math.floor(37*v);
    const left=a+mix(ends[0][0],ends[1][0],v),right=b-mix(ends[0][1],ends[1][1],v);
    const r=17,d=Math.max(0,r-Math.min(j,159-j)),pad=Math.round(r-Math.sqrt(r*r-d*d));
    g.drawImage(bar,left,y,right-left,1,pad,j,192-pad*2,1);
    const dark=Math.max(0,1-Math.min(j,159-j)/19);
    paintRect(g,pad,j,192-pad*2,1,"rgba(9,12,10,"+(.48*dark)+")");
    for(const x of [pad+4,185-pad]){
      paintRect(g,x,j,2,1,"#1719108c");
      if(j%7<4)paintRect(g,x+2,j,1,1,"#be915543");
    }
    for(let i=0;i<12;i++){
      const x=pad+8+Math.floor(rand()*(174-2*pad));
      paintRect(g,x,j,1+Math.floor(rand()*5),1,rand()<.48?"#b4975121":"#050b082e");
    }
  }
  for(const y of [5,153]){
    paintRect(g,14,y,164,2,"#161a1380");
    for(let x=14;x<179;x+=8)paintRect(g,x,y+2,4,1,"#ad915564");
  }
  return s;
}
let furniture;
function barFurniture(){
  return furniture??={
    wood:edited.walk||makeWalkway(),front:edited.front||counterFront(),
    seats:stoolBounds.map((_,i)=>edited["seat"+i]||leatherSeat(i))
  };
}
function drawStool(i,pose,mid,barX,span){
  const [a,b]=stoolBounds[i];
  const {turn,parallax,seat,cushion,hem,backFoot:back,frontFoot:front}=pose;
  const anchor=barX+(a+b)*span/(2*1672);
  const x=mid+(anchor-mid)*(1+.095*parallax*ease(clamp01(barX/(2*mid))));
  const w=(b-a)*640/1672;
  const left=x-w/2;
  const plank=(x,y,w,h,color)=>rect(Math.round(x),Math.round(y),w,h,color);
  if(left>mid*2+80||left+w< -80)return;
  // La sombra pertenece al suelo y las patas se ocultan bajo el cojín.
  const shadowY=(front+back)/2;
  for(let n=0;n<5;n++){
    const r=w*(.54-.03*n),ry=(front-back)*.5+18-2*n;
    pixelOval(anchor,shadowY,r,ry,"#08060930");
  }
  function leg(side,y,far){
    const foot=mid+(anchor+side*(far?36:43)-mid)*(1+pose.floorSlope*y);
    const head=x+side*(far?30:37),from=hem+2;
    if(y<=from)return;
    const steps=Math.max(2,Math.ceil(Math.abs(foot-head)));
    for(let k=0;k<steps;k++){
      const u=k/steps,xx=mix(head,foot,u)-5,yy=mix(from,y,u);
      const h=Math.ceil((y-from)/steps)+1;
      plank(xx,yy,10,h,"#171315");
      plank(xx+1,yy,7,h,far?"#38251f":"#583527");
      plank(xx+2,yy,2,h,far?"#583a28":"#95623c");
      plank(xx+7,yy,1,h,"#291914");
    }
    plank(foot-5,y-6,10,6,"#211717");plank(foot-4,y-6,8,2,"#a07142");
    plank(foot-7,y,14,2,"#110d0f88");
  }
  for(const s of [-1,1])leg(s,back,true);
  const cross=front-32*turn;
  if(cross>hem){
    const cx=mix(x,anchor,.68);
    plank(cx-41,cross,82,7,"#211514");plank(cx-41,cross+1,82,4,"#5d3823");
    plank(cx-41,cross,82,1,"#b6864e");plank(cx-20,cross,24,1,"#e2af6c");
  }
  for(const s of [-1,1])leg(s,front,false);
  // El canto interior se ve por el lado que mira al centro del encuadre.
  // Los montantes descienden del cojín hacia el mismo punto de fuga.
  const inward=anchor-x,sign=Math.sign(inward);
  const sideX=x+sign*(w/2-3),sideDepth=Math.abs(inward);
  if(sideDepth>1){
    for(let j=0;j<Math.ceil(sideDepth);j++){
      const t=j/sideDepth,xx=Math.round(sideX+sign*j);
      const y1=seat+7+(back-seat-12)*t,y2=cushion-4+(front-cushion-2)*t;
      if(j<sideDepth*.38){
        const color=j<sideDepth*.13?"#2b3325":j<sideDepth*.29?"#1b2419":"#493023";
        plank(xx,y1,1,Math.max(1,y2-y1),color);
      }else{
        const color=j<sideDepth*.52?"#71442a":j<sideDepth*.85?"#39271c":"#211817";
        for(const y of [y1,y2-8])plank(xx,y,1,9,color);
        if(t>.72&&t<.84)plank(xx,y1,1,Math.max(1,y2-y1),color);
      }
    }
  }
  const trim=8*turn+parallax;
  rect(left+7,hem+trim-1,w-14,2+3*turn,"#241916");rect(left+8,hem+trim,w-16,1+turn,"#5a3725");
  const pad=7*parallax;
  c.drawImage(bar,a,904,b-a,37,left+pad,cushion-1,w-2*pad,hem-cushion+trim+1);
  // El mismo cuero, con las mismas manchas y costuras, en todos los ángulos.
  c.drawImage(barFurniture().seats[i],left,seat,w,cushion-seat+.4);
}
function pixelOval(x,y,w,h,color){
  c.beginPath();
  for(let j=-Math.floor(h);j<=h;j++){
    const r=Math.round(w*Math.sqrt(Math.max(0,1-j*j/(h*h))));
    c.rect(Math.round(x-r),Math.round(y+j),2*r,1);
  }
  c.fillStyle=color;c.fill();
}
function drawBarRise(pose,w,h,baseY,shift,now){
  const {s:u,extra}=shopView(w,h),mid=320+extra;
  const {overhead,lip,counter}=pose;
  const span=2*mid,start=shift/u;
  const zoom=1+.16*overhead*ease(clamp01(shift/w));
  const side=mid+(start-mid)*zoom,topWidth=span*zoom;
  if(Math.min(start,side)>2*mid+6)return;
  c.save();c.translate(0,baseY);c.scale(u,u);
  // Sombra contra la madera y testero visible al acercarse por la izquierda.
  const length=125*pose.floorScale;
  const shade=c.createLinearGradient(0,0,0,length);
  shade.addColorStop(0,"#09070beb");shade.addColorStop(.52,"#100c10b0");shade.addColorStop(1,"#100c0e00");
  rect(start-3,0,span+6,length,shade);
  if(start>0){
    rect(start-6,-baseY/u,7,baseY/u+4,"#0b070778");
    if(side>start){
      // La testa de la misma madera enlaza la pared con el frente. El
      // bisel sigue la arista que une el tablero elevado con el suelo.
      const columns=Math.ceil(side-start);
      for(let j=0;j<columns;j++){
        const f=j/columns,edge=lip*f;
        const x=start+j;
        c.drawImage(bar,1180,688+(1-f)*57,208,2,x,-baseY/u,1.1,baseY/u+edge+.5);
        rect(x,-baseY/u,1.1,baseY/u+edge+.5,j<3?"#130c09ba":"#180f0c63");
        rect(x,edge-3,1.1,3,"#171111");
        rect(x,edge-4,1.1,1,"#905e36");
        if(f>.82)rect(x,edge-7,1.1,3,"#785131");
      }
      rect(start,-baseY/u,2,baseY/u,"#251915");
    }
  }
  // Frente de la barra. Sus aristas continúan las líneas que convergen
  // en el centro de la pantalla en lugar de girar con la traslación.
  const panel=barFurniture().front;
  const rows=shift===0?0:Math.ceil(pose.front*2);
  if(!rows){
    c.drawImage(panel,extra,lip,640,pose.front+.5);
    wings(panel,extra,640,extra,lip,pose.front+.5);
  }
  for(let j=0;j<rows;j++){
    const t=j/rows,q=mix(zoom,1,t);
    const y0=Math.round((lip+pose.front*t)*u),y1=Math.round((lip+pose.front*(j+1)/rows)*u);
    if(y1<=y0||baseY+y0>=h)continue;
    c.drawImage(panel,0,t*panel.height,panel.width,panel.height/rows,
      mid+(start-mid)*q,y0/u,span*q,(y1-y0)/u);
  }
  rect(start,0,span,4,"#100b0b99");
  const plane=counterPlane(mid+shift/u*zoom-320,counter,640,pose);
  const aisle=aisleProjection(plane,0);
  if(baseY+counter*u>0){
    // Usar el suelo como referencia para las tablas y la misma arista
    // trasera para ocultarlas. La estantería no se lleva el suelo consigo.
    drawBackBar(plane,aisle,side,topWidth,now,transition.visit,-baseY/u);
  }
  drawWood(plane,side);
  drawBarProps(plane,transition.visit,now);
  if(side>0){
    rect(side,counter,3,lip-counter,"#291913");
    rect(side+3,counter,1.5,lip-counter,"#af7840");
    rect(side+1,lip-5,6,5,"#926437");
  }
  // Dibujar el posavasos como un disco independiente. Así el espesor de
  // corcho se oculta en cenital, aunque se vea más madera en profundidad.
  for(let i=0;i<3;i++){
    if(transition.visit.sold[i])continue;
    const p=drinkOnWood(plane,i);
    if(p.x+p.r>=0&&p.x-p.r<=2*mid)drawWoodDisc(i,p);
  }
  for(let i=0;i<3;i++)drawStool(i,pose,mid,start+extra,640);
  c.restore();
}
const panDistance=1.72,panDuration=4920;
function startPan(now,preview=false,reverse=false){
  let before,visit,barHud;
  if(reverse){
    // Guardar primero el bar, con las compras reales de esta visita.
    visit=shop;drawShop(now,'hud');barHud=captureScene();
    closeShop();
    draw(false,true);before=captureScene();
  }else{
    draw(false,true);before=captureScene();
    openShop(preview);visit=shop;drawShop(now,'hud');barHud=captureScene();
  }
  transition={kind:"pan",start:now,before,visit,reverse,barHud,gameHud:captureHud(),wood:barFurniture().wood,rug:carpetEnd(),wall:makePanWall()};
  for(const el of [reset,full])el.style.visibility="hidden";
}
// Velocidad uniforme entre dos rampas suaves, sin acelerón a mitad del recorrido.
function cameraLift(t){
  const ramp=.18;
  if(t>1-ramp)return 1-cameraLift(1-t);
  if(t<ramp)return t*t/(2*ramp*(1-ramp));
  return (t-ramp/2)/(1-ramp);
}
function travelPose(t,eye){
  const turn=.405;
  const pan=ease(clamp01(t/turn)),tilt=clamp01((t-turn)/(1-turn));
  const rise=cameraLift(tilt);
  return {pan,rise,pose:barPose(rise,eye)};
}
// El suelo arranca plano. Al incorporarse la cámara, la madera se abre
// hacia el espectador con la misma proyección que los apoyos de cada pata.
function drawWalkway(wood,x,baseY,pose,w,h,unit,initial){
  if(baseY>=h)return;
  const offset=(initial+56)*unit*pose.floorScale;
  const left=x+w*.39,width=w*1.66;
  const height=Math.max((h+56*unit+1)*pose.floorScale,h-baseY+offset+1);
  if(!pose.floorSlope){
    c.drawImage(wood,left,baseY-offset,width,height);
    return;
  }
  for(let j=0;j<wood.height;j++){
    const y=height*j/wood.height-offset;
    const a=Math.round(baseY+y),b=Math.round(baseY+height*(j+1)/wood.height-offset);
    if(a>=h)break;
    if(b<=a||b<=0)continue;
    const q=1+pose.floorSlope*Math.max(y,0)/unit;
    c.drawImage(wood,0,j,wood.width,1,w/2+(left-w/2)*q,a,width*q,b-a);
  }
}
function walkToBar(t,now){
  const {before,wood,rug,wall}=transition,w=canvas.width,h=canvas.height;
  const {s:unit,y}=shopView(w,h),wallY=h*wall.height/(2*(wall.height+wallDepth));
  // En la parada cenital entra una franja del suelo detrás del tablero.
  // El canto sigue el mismo rayo que la pared, con origen en el centro.
  const exposed=Math.max(Math.min(29,.68*wallY/unit),wallY/unit-barDepth);
  const eye=(h/(2*unit)-barDepth-exposed)/1.16,initial=h/(2*unit)-eye;
  const {pan,rise,pose}=travelPose(t,eye);
  const travel=pan*w*panDistance,x=w-travel;
  const shift=w*panDistance-travel;
  // La encimera avanza en el mismo espacio que la pared y la moqueta.
  // El giro sólo empieza una vez alineada la cámara con los tres asientos.
  const lipY=mix((initial-.16*eye)*unit,y+263*unit,rise);
  const baseY=lipY-pose.lip*unit;
  rect(0,0,w,h,"#090809");
  drawWalkway(wood,x,baseY,pose,w,h,unit,mix(initial,150,rise));
  if(x+w*.58>0)c.drawImage(rug,x-1,0,w*364/640+2,h);
  if(x>0)c.drawImage(before,x-w,0,w,h);
  if(shift>0){
    // En vertical la pared puede ser más alta que la barra. Termina en
    // el costado del mueble para que no cruce el suelo de los taburetes.
    c.save();c.beginPath();c.rect(0,0,Math.ceil(shift)+1,h);c.clip();
    movingWall(wall,travel*wall.width/w,w,h);c.restore();
  }
  if(shift<w+unit*90)drawBarRise(pose,w,h,baseY,shift,now);
}
function drawBarFloor(wood,pose,depth){
  if(depth<=0)return;
  const {s,height,extra}=shopView(),u=s*density,width=640+2*extra;
  c.save();
  c.translate(-extra,0);
  c.scale(1/u,1/u);
  c.translate(0,-(height-depth)*u);
  drawWalkway(wood,(1-panDistance)*width*u,(height-depth)*u,pose,width*u,height*u,u,150);
  c.restore();
  const shade=c.createLinearGradient(0,0,0,125*pose.floorScale);
  shade.addColorStop(0,"#09070beb");shade.addColorStop(.52,"#100c10b0");shade.addColorStop(1,"#100c0e00");
  rect(-extra,0,width,125*pose.floorScale,shade);
}
function renderTransition(now){
  if(transition.kind==="iris"){renderBarReset(now);return}
  const flip=transition.kind==="flip",reverse=transition.reverse;
  const t=clamp01((now-transition.start)/(flip?1540:panDuration));
  c.save();c.setTransform(1,0,0,1,0,0);
  if(flip){
    flipTable(ease(clamp01((t-.12)/.76)));
    slideHud(t);
  }else{
    const p=reverse?1-t:t,margin=.055;
    walkToBar(clamp01((p-margin)/(1-2*margin)),now);
    if(p<margin)slideHud(.24*p/margin,transition.gameHud);
    else{
      for(const el of [reset,full])el.style.visibility="hidden";
      if(p>1-margin){
        const {barHud}=transition,w=canvas.width,h=canvas.height;
        const dy=Math.round(h*.5*ease((1-p)/margin));
        for(const y of [0,.5])c.drawImage(barHud,0,y*barHud.height,barHud.width,barHud.height/2,0,y*h+(y?dy:-dy),w,h/2);
      }
    }
  }
  c.restore();
  if(t===1){
    transition=null;dirty=true;
    for(const el of [reset,full]){el.style.visibility="";el.style.transform=""}
    if(flip||reverse)draw();else drawShop(now);
  }
}
function frame(now){
  if(holdR!==null&&now-holdR>=650&&!transition)startFlip(now);
  if(gripHeld)updateGripCursor();
  if(transition){
    renderTransition(now);last=now;requestAnimationFrame(frame);return;
  }
  if(shop){
    updateShop(Math.min(.05,(now-last)/1000),now);last=now;
    requestAnimationFrame(frame);return;
  }
  if(won){
    wonAt??=now;
    if(now-wonAt>=900&&coinBase===roundCoins&&!comboTime&&!pocketQueue.length&&(!latestBall||reveal===1)){wonAt=null;startPan(now);requestAnimationFrame(frame);return}
  }else wonAt=null;
  if((tableDrinks.hover!==-1||tableDrinks.selected>=0||tableDrinks.lift.some(v=>v>.001))){
    animatePanel(tableDrinks,Math.min(.05,(now-last)/1000),false);dirty=true;
  }
  const delta=Math.min(.05,Math.max(0,(now-last)/1000));
  if(hudSlide!==(aim?1:0)){
    hudSlide=clamp01(hudSlide+(aim?1:-1)*delta/.23);dirty=true;
  }
  if(reveal<1&&latestBall){reveal=clamp01(reveal+delta/.55);dirty=true}
  if(pocketQueue.length&&(!latestBall||reveal===1)){
    moneyTime=.53;pocketCount++;latestBall=pocketQueue.shift();reveal=0;dirty=true;
  }
  if(comboTime||moneyTime||pocketGains.length){
    comboTime=Math.max(0,comboTime-delta);moneyTime=Math.max(0,moneyTime-delta);
    for(let i=pocketGains.length-1;i>=0;i--)if((pocketGains[i].life-=delta)<=0)pocketGains.splice(i,1);
    dirty=true;
  }
  if(roundCoins>coinBase){
    coinClock+=delta;dirty=true;
    if(coinClock>(roundCoins-coinBase)*.105+.6){coinBase=roundCoins;coinClock=0}
  }
  if(shotFlash||handFlash){
    const step=Math.max(0,(now-last)/1000);
    shotFlash=Math.max(0,shotFlash-step);handFlash=Math.max(0,handFlash-step);
    if(!shotFlash)penalty=false;
    dirty=true;
  }
  if(aim){smoothAim(delta);animateMeter(aim,delta)}
  const wasMoving=moving;
  dirty ||= !!aim;
  elapsed+=Math.min(.05,(now-last)/1000);last=now;
  while(elapsed>=dt){if(moving)tick();elapsed-=dt}
  if(dirty||aim||wasMoving||moving){draw();dirty=!!aim}
  requestAnimationFrame(frame);
}
window.onresize=resize;resize();rack();restoreCheckpoint();
watchMouse();
const ready=Promise.all(Object.values(edited).map(img=>new Promise((resolve,reject)=>{
  if(img.complete&&img.naturalWidth)resolve();
  else {img.onload=resolve;img.onerror=reject}
 }))).then(()=>{
  useIcon(reset,'reset');useIcon(full,'full');
  resizeGlove();
  // Las piezas editadas en Krita tienen prioridad sobre la imagen de conjunto.
  const parts=[["keeper",1180,210,346,401],["shelves",0,0,1177,627],["counter",0,627,1414,61],
    ["smoke",1414,602,151,61],["lamp0",137,0,202,223],
    ["lamp1",719,0,202,223],["lamp2",1349,0,202,223]];
  if(parts.some(([key])=>edited[key])){
    const [page,ctx]=makeSurface(1672,941);ctx.drawImage(bar,0,0);
    for(const [key,x,y,w,h] of parts)if(edited[key])ctx.drawImage(edited[key],x,y,w,h);
    bar=page;
  }
});
Promise.all([ready,...ballSources.map(loadSkin)]).then(()=>{if(shop)drawShop(performance.now());else draw();requestAnimationFrame(frame)});












