const fs=require('node:fs');
const b=fs.readFileSync(process.argv[2]);
if(require('node:crypto').createHash('sha256').update(b).digest('hex')!=='65a49511cbd7c219a194c7e5c1b8435dd97ffffa5e18f7e1d035869542061b14')throw Error('Expected OS0001 V0');
const nets=Object.create(null);
let core=false,path;
for(let i=0;i<b.length;){
 const n=b.readUInt16BE(i),id=b[i+2],s=b.subarray(i+4,i+n);
 const string=()=>s.toString().replace(/\0/g,'');
 if(id===6)core=string()==='morph_top';
 if(core&&id===9)path={};
 if(path){
  if(id===13)path.layer=s.readUInt16BE();
  if(id===15)path.width=s.readInt32BE();
  if(id===33)path.type=s.readUInt16BE();
  if(id===48)path.start=s.readInt32BE();
  if(id===49)path.end=s.readInt32BE();
  if(id===44)path.net=string();
  if(id===16){
   if(s.length!==16)throw Error('Not a segment');
   path.xy=[0,4,8,12].map(j=>s.readInt32BE(j));
  }
  if(id===17){
   let {net,layer,width,type,start,end,xy:[x,y,u,v]}=path;
   if(![0,2,4].includes(type)||!net||!width||!([8,10].includes(layer))||(x!==u&&y!==v))throw Error(JSON.stringify(path));
   const h=width/2,dx=Math.sign(u-x),dy=Math.sign(v-y);
   start??=type===2?h:0;end??=type===2?h:0;
   if(!dx&&!dy)throw Error('Point');
   const left=Math.min(x-dx*start,u+dx*end)-(dx?0:h);
   const bottom=Math.min(y-dy*start,v+dy*end)-(dy?0:h);
   (nets[net]??=[]).push([layer,left,bottom,dx?Math.abs(u-x)+start+end:width,dy?Math.abs(v-y)+start+end:width]);
   path=null;
  }
 }
 i+=n;
}
console.log(Object.keys(nets).length,Object.keys(nets).filter(n=>!n.startsWith('_')).slice(0,20));
const data=require('node:zlib').gzipSync(JSON.stringify(nets)).toString('base64');
fs.writeFileSync('assets/silicon-paths.js','document.currentScript.dataset.paths="'+data+'";');
