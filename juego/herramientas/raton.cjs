"use strict";
const http=require("node:http");
const path=require("node:path");
const fs=require("node:fs");
const {execFile}=require("node:child_process");

// Consultar solo la clase Mouse. El panel integrado depende de ACPI o I2C.
function detectMouse(list){
  return /(?:^|\s)(?:USB|BTHENUM|BTHLEDEVICE|BTHLE)\\/im.test(list);
}
function readMouse(done){
  const tool=path.join(process.env.SystemRoot,"System32","pnputil.exe");
  execFile(tool,["/enum-devices","/connected","/class","Mouse","/relations"],
    {windowsHide:true,timeout:5000},(err,out)=>done(!err&&detectMouse(out)));
}
function launch(port=47823,open=true){
  const host="127.0.0.1",clients=new Set();
  let active=false,busy=false,idle;
  const send=res=>res.write("data: "+Number(active)+"\n\n");
  function poll(){
    if(busy||!clients.size)return;
    busy=true;
    readMouse(next=>{
      busy=false;
      if(active===next)return;
      active=next;
      for(const res of clients)send(res);
    });
  }
  const timer=setInterval(poll,2000);
  function stopLater(ms){
    clearTimeout(idle);
    idle=setTimeout(()=>{clearInterval(timer);server.close()},ms);
  }
  const server=http.createServer((req,res)=>{
    res.setHeader("Cache-Control","no-store");
    if(req.method!=="GET"||req.headers.host!==host+":"+server.address().port){
      res.writeHead(403).end();return;
    }
    if(req.url==="/raton"){
      clearTimeout(idle);
      res.writeHead(200,{"Content-Type":"text/event-stream"});
      clients.add(res);send(res);poll();
      res.on("close",()=>{clients.delete(res);if(!clients.size)stopLater(8000)});
    }else if(req.url==="/"){
      res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});
      fs.createReadStream(path.join(__dirname,"..","publicado","Jugar.html")).pipe(res);
    }else res.writeHead(404).end();
  });
  server.on("error",err=>{
    clearInterval(timer);
    console.error(err.code==="EADDRINUSE"?"Ya hay un proceso en el puerto "+port+". Cierra la ventana anterior y vuelve a abrir el juego.":err.message);
    process.exitCode=1;
  });
  server.listen(port,host,()=>{
    stopLater(60000);
    const url="http://"+host+":"+server.address().port+"/";
    console.log("Billar local "+url+"  |  Se cierra al salir del juego.");
    if(open)execFile("rundll32.exe",["url.dll,FileProtocolHandler",url],{windowsHide:true});
  });
  return server;
}
module.exports={detectMouse,readMouse,launch};
if(require.main===module)launch();
