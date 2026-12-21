"use strict";
const fs=require("node:fs"),path=require("node:path"),z=require("node:zlib");
const game=path.join(__dirname,"..");
const root=path.join(game,"arte");
const source=name=>fs.readFileSync(path.join(game,"src",name),"utf8");

// Krita guarda la composición visible dentro del ZIP de OpenRaster.
// Leerla directamente conserva la transparencia y evita exportaciones manuales.
function merged(buf){
  const end=buf.lastIndexOf(Buffer.from([80,75,5,6]));
  if(end<0)throw Error("El archivo no es OpenRaster");
  let offset=buf.readUInt32LE(end+16);
  for(let n=buf.readUInt16LE(end+10);n>0;n--){
    const len=buf.readUInt16LE(offset+28);
    if(buf.toString("utf8",offset+46,offset+46+len)==="mergedimage.png"){
      const local=buf.readUInt32LE(offset+42);
      const start=local+30+buf.readUInt16LE(local+26)+buf.readUInt16LE(local+28);
      const raw=buf.subarray(start,start+buf.readUInt32LE(offset+20));
      const method=buf.readUInt16LE(offset+10);
      if(method!==0&&method!==8)throw Error("Compresión no admitida");
      const png=method===8?z.inflateRawSync(raw):raw;
      if(png.readUInt32BE(0)!==0x89504e47||z.crc32(png)!==buf.readUInt32LE(offset+16))
        throw Error("La composición está dañada");
      return png;
    }
    offset+=46+len+buf.readUInt16LE(offset+30)+buf.readUInt16LE(offset+32);
  }
  throw Error("Falta la composición. Guarda el documento como OpenRaster desde Krita");
}

function artwork(){
  const textures={};
  for(const entry of JSON.parse(fs.readFileSync(path.join(root,"indice.json"),"utf8"))){
    const file=entry.path+".ora";
    try{
      const data=fs.readFileSync(path.join(root,file));
      // Las variantes sin editar conservan la animación y perspectiva por código.
      if(entry.crc!==undefined&&z.crc32(data)===entry.crc)continue;
      const png=merged(data);
      if(png.readUInt32BE(16)!==entry.w||png.readUInt32BE(20)!==entry.h)
        throw Error("Conserva las dimensiones "+entry.w+" × "+entry.h+" píxeles");
      textures[entry.key]="data:image/png;base64,"+png.toString("base64");
    }catch(error){throw Error(file+" — "+error.message)}
  }
  for(const key of ["floor","table","cue","bar","logoBall"])if(!textures[key])throw Error("Falta "+key);
  const balls=Array.from({length:16},(_,n)=>{
    const key="ball"+n,img=textures[key];
    if(!img)throw Error("Falta la bola "+n);
    delete textures[key];return img;
  });
  return "const ballSources="+JSON.stringify(balls)+";\nconst editedSources="+JSON.stringify(textures)+";\n";
}

const template=source("index.html");
const marker='<script>location.replace("../publicado/Jugar.html")</script>';
if(!template.includes(marker))throw Error("Falta el marcador del juego en index.html");
const code=artwork()+["shop.js","whisky.js","game.js"].map(source).join("\n");
const output=path.join(game,"publicado","Jugar.html");
fs.writeFileSync(output+".tmp",template.replace(marker,()=>"<script>"+code+"</script>"));
fs.renameSync(output+".tmp",output);
console.log("Jugar.html actualizado con el arte de Krita.");
