const fs=require("fs"),assert=require("node:assert/strict");
const source=name=>fs.readFileSync(require("node:path").join(__dirname,"..","src",name),"utf8");
const ballSources=[],editedSources={table:""},window={addEventListener(type,listener){this[type]=listener}},innerWidth=1100,innerHeight=700,document={querySelector:()=>({getContext:()=>({}),setPointerCapture(){}}),querySelectorAll:()=>[1,2].map(()=>({style:{}}))},Image=class{decode(){return new Promise(()=>{})}};
eval(source("shop.js")+"\n"+source("whisky.js")+"\n"+source("game.js")+`
function fire(x,y){
 const event=d=>({button:0,pointerId:1,clientX:ox+(white.x-x*d)*scale,clientY:oy+(white.y-y*d)*scale});
 canvas.onpointerdown(event(20)); canvas.onpointermove({...event(20),button:2,buttons:3});canvas.onpointermove({...event(22+powerTravel),buttons:3}); canvas.onpointerup(event(22+powerTravel));
 assert(moving);let n=0;while(moving&&n++<12000)tick();assert(!moving);assert(balls.includes(white))
}
assert(Math.abs(diameter-11.80575)<1e-8);
for(const a of balls)for(const b of balls)if(a!==b)assert(Math.hypot(a.x-b.x,a.y-b.y)>=diameter);
for(const [x,y,nx,ny] of [[68.5,200,1,0],[548.5,200,-1,0],[200,82,0,1],[200,335,0,-1]]){
  const b=sphere(x+nx*(R+1),y+ny*(R+1),3);
  b.vx=-100*nx;b.vy=-100*ny;
  assert.equal(rails(b),false);
  b.x-=nx*1.1;b.y-=ny*1.1;
  assert.equal(rails(b),true);
  assert(Math.abs(Math.hypot(b.x-x,b.y-y)-R)<1e-8);
  assert(b.vx*nx+b.vy*ny>0);
}
console.log("Contacto con las cuatro líneas negras OK");

const initial=balls.map(b=>({...b}));
fire(1,0);console.log("break",balls.length,balls.map(b=>Math.round(b.x)));assert(initial.slice(1).filter(start=>{
 const end=balls.find(b=>b.n===start.n);
 return !end||Math.hypot(start.x-end.x,start.y-end.y)>26
}).length>=5)
for(const [x,y] of pockets){
 rack();balls=[white];white.x=308;white.y=208;const dx=x===308?0:x<308?-230:231,dy=y<208?-117:115;const d=Math.hypot(dx,dy);fire(dx/d,dy/d);console.log(x,y,white.x);assert.equal(white.x,breakLimit)
}
rack();canvas.onpointerdown({button:0,clientX:10,clientY:10,pointerId:1});window.onkeydown({key:"Escape"});assert(!aim&&!moving);
for(let i=0;i<80;i++){
 if(won||lost)rack();
 fire(Math.cos(i),Math.sin(i));
 for(const b of balls){
   // La boca de una tronera admite centros fuera del rectángulo interior.
   assert(b.x>bed.left-3&&b.x<bed.right+3&&b.y>bed.top-3&&b.y<bed.bottom+3);
   for(const [x1,y1,x2,y2] of cushions){
     const dx=x2-x1,dy=y2-y1;
     const t=clamp01(((b.x-x1)*dx+(b.y-y1)*dy)/(dx*dx+dy*dy));
     const x=x1+t*dx,y=y1+t*dy;
     assert(Math.hypot(b.x-x,b.y-y)>=R-.01);
   }
 }
}

rack();balls=[white];aim={angle:Math.PI/2,power:1};
const path=predict();assert(path.bounce&&path.bounce.y===bed.top+R&&path.p.y===bed.bottom-R);
const sample=sphere(200,150,9);sample.rollX=R*Math.PI/2;
for(let i=0;i<600;i++)rotate(sample);
assert(Math.abs(sample.axes[2][2])<1e-6);
const a=sphere(0,0,1),b=sphere(diameter,0,2);a.vx=100;a.vy=30;
contact(a,b,1,0);assert(a.spin&&b.spin&&b.vx>90);
rack();
function dropTest(vx,vy){
  const b=sphere(308,bed.top-2,4);
  b.vx=vx;b.vy=vy;b.rollX=vx;b.rollY=vy;
  assert.equal(rails(b),"hole");
  enterPocket(b);
  const duration=b.duration;
  for(let i=0;i<50;i++)assert(descend(b));
  assert(b.y<85&&b.depth>0&&b.depth<1);
  assert(Math.abs(b.axes[2][2])<.99999);
  const side=b.x-308;
  for(let i=0;i<300&&descend(b);i++){}
  assert.equal(b.depth,1);
  return {duration,side,hit:b.rimHit};
}
assert(dropTest(0,-65).duration>dropTest(0,-810).duration);
assert(dropTest(0,-810).hit);
assert(dropTest(95,-210).side>0&&dropTest(-95,-210).side<0);
rack();assert(!falling.length);
const graze=sphere(294,97,5);
graze.vy=-280;
let deflected=false;
for(let i=0;i<60;i++){
 const hit=advance(graze);
 if(hit){assert.equal(hit,true);deflected=true;break}
}
assert(deflected&&graze.vx>0);
const hanging=sphere(308,bed.top,8);hanging.vy=-.3;
balls=[white,hanging];tick();assert(falling.length===1&&moving&&!won);
for(let i=0;i<300;i++)tick();
assert(!moving&&won&&!falling.length);
const tex=new Uint8ClampedArray(41*41*4);
for(let y=0;y<41;y++)for(let x=0;x<41;x++){
 if(Math.hypot(x-20,y-20)<20.5)tex.set([y<8?255:125,90,90,255],4*(y*41+x));
}
extendSkin(tex,12);
assert.equal(tex[0],255);
const skin={s:{},ctx:{createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}},tex};
const probe=sphere(200,150,12);
probe.rollX=R*Math.PI*.8;probe.rollY=R*Math.PI*.6;
paintSphere(probe,skin,11,12,12);
const front=skin.pixels.data.slice();
for(let frame=1;frame<=60;frame++){
  for(let i=0;i<20;i++)rotate(probe);
  paintSphere(probe,skin,11,12,12);
  for(let i=3;i<front.length;i+=4)assert.equal(skin.pixels.data[i],front[i]);
}
assert.deepEqual(skin.pixels.data,front);
rack();
const mouse=(x,y)=>({button:0,pointerId:3,clientX:ox+(white.x+x)*scale,clientY:oy+(white.y+y)*scale});
let spriteArgs;
Object.assign(c,{save(){},restore(){},translate(){},rotate(){},fillRect(){},drawImage(...args){spriteArgs=args}});
canvas.onpointerdown(mouse(20,0));stick();
const width=spriteArgs[7];
canvas.onpointermove({...mouse(120,4),buttons:1});assert.equal(aim.power,0);
canvas.onpointermove({...mouse(20,0),buttons:1});
canvas.onpointermove({...mouse(20,0),buttons:3,button:2});
const pull=(x,y)=>canvas.onpointermove({...mouse(x,y),buttons:3});
pull(88,0);assert(Math.abs(aim.power-.5)<1e-8);
pull(110,0);assert(Math.abs(aim.power-2/3)<1e-8);
pull(155,0);stick();
const maxArgs=spriteArgs;
assert.equal(aim.power,1);assert(!aim.over);
pull(410,90);stick();
assert(Math.abs(aim.angle)<1e-8);assert(aim.over);assert.equal(aim.power,1);assert.equal(spriteArgs[7],width);assert.deepEqual(spriteArgs,maxArgs);
pull(60,12);assert(aim.power<1&&Math.abs(aim.angle)<1e-8);
pull(156,0);canvas.onpointermove({...mouse(450,90),button:0,buttons:2});
assert(Math.abs(Math.hypot(white.vx,white.vy)-1180)<1e-8);assert(Math.abs(white.vy/white.vx)<1e-8);
let blocked=false;
window.wheel({ctrlKey:true,preventDefault(){blocked=true}});
assert(blocked);
const fullView=layout(1920,1080,true);
assert(Math.abs(fullView.zoom-1.15*895/438)<1e-8);
assert(Math.abs(fullView.top-(1080-895*1.15)*.5)<1e-8);
rack();
assert.equal(selectorRadius/R,5);
function choose(x,y){
 const p=selector();
 const e=mouse(p.x-white.x+x*selectorRadius,p.y-white.y+y*selectorRadius);
 canvas.onpointerdown(e);canvas.onpointerup(e);
 assert(!aim&&!moving&&shots===0);
}
choose(.88,0);assert(Math.abs(effect.x-1)<1e-8);
choose(0,0);assert(!effect.x&&!effect.y);
function rebound(x){
 rack();balls=[white];choose(x,0);
 aim={angle:Math.PI/2,power:.65};
 const path=predict();
 assert(path.bounce);
 return path.p.x;
}
const right=rebound(.88),left=rebound(-.88);
assert(right>breakLimit&&left<breakLimit);
function follow(y){
 rack();choose(0,y);
 aim={angle:Math.PI,power:.75};
 Object.assign(white,launch(false));
 const target=sphere(white.x+diameter,208,1);
 contact(white,target,1,0);
 for(let i=0;i<80;i++)advance(white);
 return white.x;
}
assert(follow(-.85)>breakLimit&&follow(.85)<breakLimit);
rack();choose(.8,0);canvas.onpointerdown(mouse(-20,0));canvas.onpointermove({...mouse(-20,0),button:2,buttons:3});canvas.onpointerup(mouse(-95,0));
assert(white.spin<0&&effect.x===0&&effect.y===0&&shots===1);
const gauge={fracture:0,power:1};animateMeter(gauge,.25);assert.equal(gauge.fracture,0);gauge.over=true;
animateMeter(gauge,.08);assert(gauge.fracture>0&&gauge.fracture<1);
gauge.power=.8;animateMeter(gauge,.04);assert(gauge.fracture<.4);
gauge.power=1;animateMeter(gauge,.25);assert.equal(gauge.fracture,1);
gauge.power=.98;animateMeter(gauge,.3);assert.equal(gauge.fracture,0);
for(const x of [-.6,.6])for(const y of [-.55,.55]){
 rack();balls=[white];choose(x,y);
 aim={angle:Math.PI/2,power:.78};
 const path=predict();assert(path.bounce);
 Object.assign(white,launch(false));
 let banks=0;
 for(let i=0;i<5900&&banks<2;i++){
   const hit=advance(white);
   if(hit){
     assert.equal(hit,true);
     const expected=banks++?path.p:path.bounce;
     assert(Math.hypot(white.x-expected.x,white.y-expected.y)<.001);
   }
 }
 assert.equal(banks,2);
}
for(const [angle,axis,border] of [[0,"x",68.5],[Math.PI,"x",548.5],[Math.PI/2,"y",82],[-Math.PI/2,"y",335]]){
 rack();balls=[white];aim={power:1,angle};
 const {bounce}=predict();
 assert(Math.abs(bounce.edge[axis]-border)<1e-8);
 assert(Math.abs(Math.abs(bounce[axis]-border)-R)<1e-8);
}
rack();white.x=210;white.y=192;balls=[white,sphere(354,158,12)];
aim={angle:Math.PI-.18,power:1};
const split=predict(),tail=cueExit(split.p);
for(const spin of [-700,0,700]){
 const p={...split.p,spin,rollX:350,rollY:-420},end=cueExit(p);
 assert(Math.abs((end.x-p.x)*p.vy-(end.y-p.y)*p.vx)<1e-7);
}
assert.equal(cueExit({...split.p,vx:0,vy:0}),null);
assert(split.out.vx>0&&split.out.vy<0&&tail.x>split.p.x&&tail.y>split.p.y);
assert.equal(balls[1].vx,0);
rack();
canvas.style={};
assert.equal(white.x,breakX);
const place=(x,y)=>({button:2,buttons:2,pointerId:6,clientX:ox+x*scale,clientY:oy+y*scale});
canvas.onpointerdown(place(white.x,white.y));assert(placing);
canvas.onpointermove(place(300,170));assert.equal(white.x,breakX);
canvas.onpointerup(place(131,159));assert(Math.abs(white.x-131)<1e-6&&!placing);
assert.equal(hands,5);assert(!handFlash);
canvas.onpointerdown(place(white.x,white.y));canvas.onpointerup(place(380,200));
assert.equal(white.x,breakLimit);assert.equal(hands,5);
freePlacement=false;hands=0;canvas.onpointerdown(place(white.x,white.y));assert(!placing);
balls=[white,sphere(breakX,208,2)];white.x=308;white.y=bed.top;white.vy=-4;moving=true;
for(let i=0;i<350&&moving;i++)tick();
assert(shots===1&&shotFlash>0);assert(hands===0&&!moving&&white.x<breakX);
assert(freePlacement&&!penalty);
for(const x of [115,156]){
 canvas.onpointerdown(place(white.x,white.y));assert(placing);
 canvas.onpointerup(place(x,155));assert.equal(hands,0);assert.equal(white.x,x);
}
hands=1;canvas.onpointerdown(place(white.x,white.y));assert(placing);
canvas.onpointermove(place(breakX,208));assert(white.x<breakX);canvas.onpointermove(place(410,180));assert.equal(white.x,breakLimit);
canvas.onpointerup(place(129,140));assert(Math.abs(white.y-140)<1e-6);assert(hands===1&&freePlacement&&!handFlash);
canvas.onpointerdown(mouse(-20,0));pull(-20,0);pull(-160,0);assert(aim.locked&&aim.power===1);
canvas.onpointermove({...mouse(-160,0),buttons:1,button:2});
assert(!aim&&moving&&shots===2&&white.vx>0&&!freePlacement);
canvas.onpointerup(mouse(-160,0));assert.equal(shots,2);
rack();canvas.onpointerdown(mouse(-20,0));pull(-20,0);
canvas.onpointermove({...mouse(-20,0),buttons:1,button:2});assert(!aim.locked&&!aim.power);
canvas.onpointerup(mouse(-160,0));assert(!moving&&!shots);
const padMove=(x,y)=>canvas.onpointermove({...mouse(x,y),buttons:1});
canvas.onpointerdown(mouse(-20,0));
window.onkeydown({key:"f"});window.onkeydown({key:"f",repeat:true});window.onkeyup({key:"f"});
const fixedAngle=aim.angle;
padMove(-80,10);assert(aim.locked&&aim.power>0&&aim.power<1);
padMove(-180,30);assert(aim.angle===fixedAngle&&aim.power===1&&aim.over&&!shots);
window.onkeydown({key:"F"});
assert(!aim.locked&&!aim.power&&!aim.over&&!shots);
padMove(-180,30);assert.equal(aim.target,fixedAngle);
padMove(-180,60);assert.notEqual(aim.target,fixedAngle);
canvas.onpointerup(mouse(-180,60));assert(!moving&&!shots);
canvas.onpointerdown(mouse(-20,0));window.onkeydown({key:"f"});
padMove(-90,0);window.onkeydown({key:"f"});window.onkeydown({key:"f"});
padMove(-91,0);assert.equal(aim.power,0);
padMove(-160,0);canvas.onpointerup(mouse(-160,0));
assert(!aim&&moving&&shots===1&&white.vx>0);
rack();
window.onkeydown({key:"Shift"});assert.equal(canvas.style.cursor,"grab");
canvas.onpointerdown(mouse(-20,0));assert(!aim&&!placing);
canvas.onpointerdown(mouse(0,0));assert(placing&&canvas.style.cursor==="none");
padMove(60,0);assert(placing&&white.x<=breakLimit);
canvas.onpointerup(mouse(0,0));assert.equal(hands,handLimit);
freePlacement=false;hands=1;
canvas.onpointerdown(mouse(0,0));padMove(35,0);
canvas.onpointerup(mouse(0,0));assert(!hands&&!placing&&canvas.style.cursor==="not-allowed");
canvas.onpointerdown(mouse(0,0));assert(!placing&&!aim);
window.onkeyup({key:"Shift"});assert.equal(canvas.style.cursor,"crosshair");
rack();
function dropBlack(early){
  rack();shots=early?7:25;
  const black=sphere(308,bed.top,8);black.vy=-4;
  balls=[white,black];if(early)balls.push(sphere(368.5,200,7));
  moving=true;for(let i=0;i<350&&moving;i++)tick();
}
dropBlack(true);assert(!won&&lost&&earlyBlack&&!balls.some(b=>b.n===8));
dropBlack(false);assert(won&&!lost);
rack();shots=25;tick();assert(lost&&!won);
rack();freePlacement=false;
for(let i=0;i<5;i++){
 canvas.onpointerdown(place(white.x,white.y));canvas.onpointerup(place(320+i*5,170));assert.equal(hands,4-i);
}
canvas.onpointerdown(place(white.x,white.y));assert(!placing);
rack();canvas.onpointerdown(mouse(-20,0));canvas.onpointermove({...mouse(-20,0.5),buttons:1,shiftKey:true});
assert(Math.abs(Math.sin(aim.angle))<.003);
rack();
run.cash=0;rack();
for(const [n,total] of [[1,1],[2,4],[3,9]]){
 rewardBall({n,pocket:[66,78]});assert.equal(run.cash,total);
}
assert.equal(shotPots,3);assert.equal(pocketGains.length,3);
assert.equal(comboTime,2.2);assert.equal(pocketQueue.length,3);
run.round=3;assert.equal(levelNumber(),1);assert.equal(roundNumber(),3);
openShop();assert.equal(shop.wallet.cash,9);closeShop();
assert.equal(run.round,4);assert.equal(levelNumber(),2);assert.equal(roundNumber(),1);
assert.equal(shotPots,0);assert.equal(run.cash,9);assert.equal(roundCoins,0);
for(const coin of railCoins){
  assert(coin.level>=0&&coin.level<6&&coin.x>=563.5&&coin.x<=569.5);
  assert(coin.y>95&&coin.y<=300);
}
let saved=null;
window.localStorage={setItem(k,data){saved=data},getItem(){return saved},removeItem(){saved=null}};
openShop();run.cash-=drinks[1].price;run.inventory[1]++;shop.sold[1]=true;saveCheckpoint();
shop=null;run.inventory.fill(0);run.cash=0;
restoreCheckpoint();
assert(shop.sold[1]&&shop.wallet.cash===3&&shop.wallet.inventory[1]===1);
closeShop();assert.equal(run.round,5);assert.equal(roundCoins,0);
rewardBall({n:1,pocket:pockets[0]});assert.equal(roundCoins,1);assert.equal(run.cash,4);
restoreCheckpoint();
assert.equal(run.round,5);assert.equal(run.cash,3);assert.deepEqual(run.inventory,[0,1,0]);
assert(!shop&&roundCoins===0&&balls.length===16&&hands===5&&shots===0);
clearCheckpoint();assert.equal(saved,null);run.inventory.fill(0);
console.log("Compra, saldo y montones de la nueva ronda OK");
run.round=1;run.cash=0;rack();const slowMove=(y,stamp,shiftKey=false)=>canvas.onpointermove({...mouse(120,y),timeStamp:stamp,buttons:1,shiftKey});
canvas.onpointerdown({...mouse(120,0),timeStamp:0});
slowMove(.25,16);const targetAngle=aim.target;
assert(targetAngle>0&&targetAngle<Math.atan2(.25,120)/3);
smoothAim(1/120);const firstAngle=aim.angle;assert(firstAngle>0&&firstAngle<targetAngle);
smoothAim(1/120);assert(aim.angle>firstAngle&&aim.angle<targetAngle);
const visibleAngle=aim.angle;
canvas.onpointermove({...mouse(120,.25),buttons:3,button:2});
smoothAim(.04);assert.equal(aim.angle,visibleAngle);
window.onkeydown({key:"Escape"});
canvas.onpointerdown({...mouse(120,0),timeStamp:0});slowMove(.25,16,true);
assert(aim.target>0&&aim.target<targetAngle);
window.onkeydown({key:"Escape"});
for(let n=0;n<=100;n++){
 const lift=cameraLift(n/100);
 assert(Math.abs(lift+cameraLift(1-n/100)-1)<1e-8);
 if(n)assert(lift>cameraLift((n-1)/100));
}
// La pared no se desplaza en altura al atravesar la sala. Cada listón
// sigue una recta que converge en el centro, incluso durante el avance.
for(const distance of [0,5,21,54,100]){
 assert(Math.abs(wallScale(distance)/(wallDepth+distance)-1/wallDepth)<1e-10);
}
let lastPan=0,lastRise=0;
for(let i=0;i<=480;i++){
 const {pan,rise,pose}=travelPose(i/480);
 assert(pan>=lastPan&&rise>=lastRise);
 if(pan<1){assert.equal(rise,0);assert.deepEqual(pose,barPose(0))}
 if(rise>0)assert.equal(pan,1);
 assert(Math.abs(pose.counter-pose.top-240*pose.turn)<1e-8);
 assert(pose.counter<pose.lip&&pose.lip<pose.seat);
 assert(pose.seat<pose.cushion&&pose.cushion<=pose.hem);
 assert(Math.abs(pose.frontFoot/pose.floorScale-106)<1e-8);
 assert(Math.abs(pose.backFoot/pose.floorScale-48)<1e-8);
 lastPan=pan;lastRise=rise;
}
const arrival=travelPose(.405);
assert.equal(arrival.pan,1);assert.equal(arrival.rise,0);
assert(arrival.pose.seat>0&&arrival.pose.cushion>arrival.pose.frontFoot);
assert(arrival.pose.counter<arrival.pose.lip&&arrival.pose.lip<0);
for(const eye of [90,106,131]){
 const view=barPose(0,eye);
 assert(Math.abs((eye-view.lip)/eye-1.16)<1e-10);
 assert(Math.abs((eye-(view.seat+view.cushion)/2)/(eye-77)-1.095)<1e-10);
}
const finalPose=travelPose(1).pose;
for(const [w,h] of [[800,600],[1100,680],[1920,1080],[2560,1080],[1024,1024],[1080,1920],[5120,1440],[1,1]]){
  const v=shopView(w,h);
  assert(Math.abs(v.s*(640+v.extra*2)-w)<1e-6);
  assert(v.top<=0&&v.bottom>=359.999&&v.x>=0);
  assert(Math.abs(v.y+v.top*v.s)<1e-6&&Math.abs(v.y+v.bottom*v.s-h)<1e-6);
  assert(v.top<240&&v.bottom>263);
  const base=v.y+(263-finalPose.lip)*v.s;
  assert(Math.abs(base+finalPose.counter*v.s-(v.y+shopPlane(0).top*v.s))<1e-6);
}
assert.deepEqual(["top","counter","lip","seat","cushion","hem"].map(k=>430+finalPose[k]),[0,240,263,329,346,360]);
console.log("Perspectiva de pared, suelo, taburetes y encuadre final OK");
for(const flash of [.34,0]){
 rack();shotFlash=flash;shots=1;white.pocket=pockets[0];enterPocket(white);
 assert.equal(penalty,flash>0);assert.equal(shots,2);assert.equal(shotFlash,.63);
}
rack();
assert.equal(cushions.length,18);
for(const [ax,ay,bx,by] of cushions){
 if(ax===bx||ay===by)continue;
 const len=Math.hypot(by-ay,bx-ax),mx=(ax+bx)/2,my=(ay+by)/2;
 const sign=Math.sign(mx<69||mx>548?(308-mx)*(ay-by):(208-my)*(bx-ax));
 const nx=sign*(ay-by)/len,ny=sign*(bx-ax)/len;
 const probe=sphere(mx+nx*(R-.05),my+ny*(R-.05),2);
 probe.vx=-100*nx;probe.vy=-100*ny;
 assert.equal(rails(probe),true);
 assert(Math.hypot(probe.contactX-mx,probe.contactY-my)<.001);
}
console.log("Doce biseles, falta temprana y falta tardía OK");
// Las dos aristas se tocan en cenital, y su distancia crece
// continuamente durante la primera mitad del giro.
let lastThickness=-1;
for(let j=0;j<=200;j++){
 const p=j/400;
 function thickness(t){
  const {depth,half,project}=flipProjection(t);
  return project(-depth,half).y-project(-depth,-half).y;
 }
 const edge=thickness(p);
 assert(edge>lastThickness);
 assert(Math.abs(edge-thickness(1-p))<1e-8);
 if(j===0)assert.equal(edge,0);
 lastThickness=edge;
}
for(let n=0;n<=120;n++){
 const f=n/120,plane=shopPlane(f);
 for(const i of [0,1,2]){
  const p=drinkOnWood(plane,i);
  assert.equal(p.x,lampX[i]);
  // Se conservan las dos orillas de cada disco sobre los mismos píxeles de madera.
  for(const sign of [-1,1]){
    const rim=plane.point(lampX[i],253+sign*coasterRadius*frontDepth);
    assert(Math.abs(p.y+sign*p.h-rim.y)<1e-8);
  }
  assert(Math.abs(p.h/p.r-plane.pose.floorScale)<1e-8);
  assert(Math.abs(plane.point(p.x,253,coasterThickness).y-p.y+p.edge)<1e-8);
  assert(Math.abs((p.y-plane.top)/plane.depth-13/23)<1e-8);
 }
 assert(Math.abs(plane.pose.floorScale**2+(plane.pose.turn*Math.sin(maxBarAngle))**2-1)<1e-8);
 const ash=plane.point(ashFoot.x,ashFoot.y);
 assert.equal(ash.x,ashFoot.x);
 assert(Math.abs((ash.y-plane.top)/plane.depth-(ashFoot.y-240)/23)<1e-8);
 const pose=barPose(f);
 const surface=counterPlane(0,pose.counter,640,pose);
 const floor=aisleProjection(surface,0);
 assert(Math.abs(floor.back/pose.floorScale+barDepth+aisleDepth)<1e-8);
 if(!n)assert(floor.visible>0);
 if(n===120)assert.equal(floor.visible,0);
}
console.log("Anclaje de objetos, suelo y espesor de los cantos OK");
// El apoyo del cigarrillo es fijo en cada perspectiva y la ceniza
// depositada se proyecta siempre en el interior del cenicero.
for(let i=0;i<=100;i++){
 const pose=barPose(i/100),rest=cigarettePose(pose,0),tip=cigarettePose(pose,1);
 assert.equal(rest.x,tip.x);assert.equal(rest.y,tip.y);
 assert(Math.abs(Math.hypot(rest.ember-rest.x,rest.ey-rest.y)-cigaretteReach*rest.length)<1e-8);
 for(let j=0;j<5;j++){
   assert.equal(ashParticle(pose,{ashTime:-1},j),null);
   const p=ashParticle(pose,{ashTime:1},j);
   const h=51*pose.floorScale-3;
   assert(((Math.abs(p.x)+2)/47)**2+((Math.abs(p.y)+1)/h)**2<1);
 }
}
const frontPose=barPose(1),lip=51*frontPose.floorScale-3;
assert(cigarettePose(frontPose,0).ey<lip&&cigarettePose(frontPose,1).ey>lip);
console.log("Apoyo, brasa y ceniza en 101 ángulos OK");

assert.equal(shopPlane(0).top,240);assert.equal(shopPlane(0).bottom,263);
assert.equal(drinkOnWood(shopPlane(1),0).h,coasterRadius);
// La cámara espera a que el posavasos vuelva a apoyarse en la barra.
openShop(true);
shop.travel=shop.zoom=1;shop.lift[2]=1;shop.tilt[2]=.3;
changeView(0);advanceCamera(.05);
assert.equal(shop.travel,1);
assert(shop.lift[2]>0&&shop.lift[2]<1);
advanceCamera(.09);
assert(shop.travel<1&&shop.travel>0);
assert.equal(shop.lift[2],0);assert.equal(shop.tilt[2],0);
advanceCamera(1);closeShop();
const previewWhite=white;
openShop(true);
shop.wallet.cash=0;shop.wallet.inventory[1]++;
closeShop();
assert.equal(run.cash,0);assert.equal(run.inventory[1],0);assert.equal(white,previewWhite);
run.cash=18;openShop();
const shopClick=(x,y)=>{
 const v=shopView();
 canvas.onpointerdown({button:0,clientX:v.x+x*v.s,clientY:v.y+y*v.s});
};
shopClick(610,243);assert.equal(shop.zoom,0);assert.equal(shop.hover,"cigarette");shopClick(203,250);assert.equal(shop.zoom,1);advanceCamera(.425);assert.equal(shop.travel,.5);advanceCamera(.5);assert.equal(coasterPose(1).x,lampX[1]);

for(let i=0;i<3;i++){
 const x=coasterPose(i).x;
 shop.buttons=[];
 shopClick(x,180);assert.equal(shop.selected,i);
 shop.buttons=[{id:"buy",x:x-50,y:243,w:100,h:24}];
 shopClick(x,254);shopClick(x,254);
 assert(shop.sold[i]);assert.equal(run.inventory[i],1);
 const start=purchasePose(shop.purchase),end=purchasePose({...shop.purchase,t:1}),target=slot(panelLayout(true),i);
 assert(Math.abs(end.angle-2*Math.PI)<1e-8&&end.r<start.r);
 assert(Math.abs(end.x-target.x)<1e-6&&Math.abs(end.y-target.y)<1e-6);
 shop.purchase=null;
}
assert.equal(run.cash,0);
shopClick(97,panelLayout(true).cy);animatePanel(shop.owned,.2,true);
assert.equal(shop.owned.selected,1);
const barSale=sellBox(shop.owned,true);
shopClick(97,barSale.y+10);shopClick(97,barSale.y+10);
assert.equal(run.cash,3);assert.deepEqual(run.inventory,[1,0,1]);
closeShop();advanceCamera(1);assert.equal(run.round,2);assert.equal(balls.length,16);
const onTable=({x,y})=>({clientX:ox+x*scale,clientY:oy+y*scale,pointerId:22,button:0});
const vertical=panelLayout(false);
assert(vertical.x+vertical.w<39&&vertical.x>-ox/scale);
const third=onTable(slot(vertical,2));
canvas.onpointermove(third);assert.equal(tableDrinks.hover,2);
canvas.onpointerdown(third);assert.equal(tableDrinks.selected,2);
animatePanel(tableDrinks,.2,false);
const sale=sellBox(tableDrinks,false);
canvas.onpointerdown(onTable({x:sale.x+sale.w/2,y:sale.y+10}));
assert.equal(run.cash,6);assert.deepEqual(run.inventory,[1,0,0]);assert(!aim);
openShop(true);shopClick(553,253);assert.equal(shop.zoom,1);advanceCamera(.425);assert.equal(shop.travel,.5);advanceCamera(.5);assert.equal(coasterPose(1).x,lampX[1]);
shopClick(coasterPose(0).x,180);assert.equal(shop.selected,0);shopBack();shopBack();assert.equal(shop.zoom,0);
advanceCamera(1);closeShop();assert.equal(run.cash,6);
console.log("Venta desde la mesa, corte y prueba sin alterar saldo OK");
assert.deepEqual(drinks.map(d=>d.price),[5,6,7]);
openShop(true);
assert.equal(shop.wallet.cash,15);
assert.equal(shopHit(whiskyCenter),"whisky");
shop.wallet.cash=5;
assert(canBuyDrink(0)&&!canBuyDrink(1)&&!canBuyDrink(2));
shop.wallet.inventory=[1,1,1];assert(!canBuyDrink(0));
shop.wallet.cash=9;
focusWhisky();updateWhisky(.7);buyWhisky();
assert(!shop.whisky.sold&&shop.wallet.cash===9);
shop.buttons=[{id:"buyWhisky",x:265,y:305,w:110,h:24,disabled:true}];
assert.equal(shopHit({x:320,y:315}),"disabled");
shopBack();updateWhisky(.7);assert(!whiskyActive());
shop.wallet.cash=10;focusWhisky();updateWhisky(.7);buyWhisky();buyWhisky();
assert(shop.whisky.sold&&shop.wallet.cash===0&&shop.wallet.gripBonus===1);
updateWhisky(5.3);assert(!whiskyActive());assert.equal(shopHit(whiskyCenter),-1);
closeShop();assert.equal(run.gripBonus,0);assert.equal(run.cash,6);
run.cash=12;openShop();focusWhisky();updateWhisky(.7);buyWhisky();
assert(run.gripBonus===1&&run.cash===2);shop=null;
run.gripBonus=0;restoreCheckpoint();
assert(shop.whisky.sold&&run.gripBonus===1&&run.cash===2);
assert.equal(shopHit(whiskyCenter),-1);
closeShop();assert.equal(hands,6);assert.deepEqual(run.inventory,[1,0,0]);
restoreCheckpoint();assert(!shop&&hands===6);
openShop();assert(!shop.whisky.sold);closeShop();assert.equal(hands,6);

console.log("Whisky, saldo insuficiente, prueba, recarga y agarres OK");
// El bar comparte la posición del HUD de la mesa antes del acercamiento.
const low=resourcePose(-1),lowGrip=resourcePose(1);
assert.equal(low.y,lowGrip.y);assert.equal(low.x+lowGrip.x,616);
assert.equal(low.y,hudLayout().bottom-8-46*low.factor);
assert(resourcePose(1,.43).y>=hudLayout().bottom);
const topCard=resourcePose(-1,1),bottomCard=resourcePose(1,1);
assert.equal(topCard.x,bottomCard.x);
assert(topCard.y+48*topCard.factor<bottomCard.y);
assert(resourcePose(-1,.44).x>topCard.x);
assert(ox+scale*(topCard.x+33*topCard.factor)<innerWidth);
shots=4;hands=2;openShop(true);
assert.equal(shopResources().shots,21);assert.equal(shopResources().grips,2);
focusWhisky();updateWhisky(.7);buyWhisky();
assert.equal(shopResources().grips,2);
updateWhisky(whiskyRewardAt+.2);assert.equal(shopResources().grips,"+1");
updateWhisky(.65);assert.equal(shopResources().grips,3);
updateWhisky(1.3);assert(!whiskyActive());closeShop();
assert.equal(shots,4);assert.equal(hands,2);
run.cash=10;openShop();assert.equal(shopResources().shots,shotLimit);
assert.equal(shopResources().grips,handLimit+run.gripBonus);
focusWhisky();updateWhisky(.7);buyWhisky();updateWhisky(5.4);
const readyGrips=shopResources().grips;closeShop();
assert.equal(hands,readyGrips);assert.equal(shotLimit-shots,25);
// Tras soltar el arco, el candado pasa por delante de la repisa y sale de plano.
assert.equal(lockPose(.32).drop,0);assert.equal(lockPose(.54).insert,1);
assert.equal(lockPose(.75).drop,1);assert.equal(lockPose(.75).swivel,0);
assert.equal(lockPose(1.1).swivel,1);
assert(lockPose(1.3).y<170&&lockPose(1.5).y>170);
assert(lockPose(1.74).y>330);
console.log("Tarjetas del bar, recompensa, cierre y caída del candado OK");
// El iris usa bloques cuadrados, sin huecos en la línea central de ventanas impares.
{
 const rows=[];
 Object.assign(c,{beginPath(){rows.length=0},rect(x,y,w,h){rows.push({x,y,w,h})},clip(){}});
 for(const [w,h] of [[1280,720],[1281,721],[721,1281],[1920,1080]]){
   irisWindow(w,h,0);assert.equal(rows.length,0);
   irisWindow(w,h,.45);
   rows.sort((a,b)=>a.y-b.y);
   assert(rows.length>2);
   for(const [i,row] of rows.entries()){
     assert.equal(2*row.x+row.w,w);
     assert.equal(row.h,Math.round(Math.min(w,h)/72));
     if(i)assert.equal(rows[i-1].y+row.h,row.y);
   }
 }
 delete c.beginPath;delete c.rect;delete c.clip;
 const dust=galaxyDust();
 assert(dust.length>700&&dust.every(p=>p.birth>700&&p.birth<1150));
 assert.deepEqual(dust,galaxyDust());
 console.log("Iris continuo en cuatro tamaños y espiral reproducible OK");
}










`)





















