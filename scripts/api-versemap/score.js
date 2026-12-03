const fs=require('fs'),vm=require('vm');const {sim,MSB,OT}=require('./align.js');
const ctx={window:{},console,localStorage:{getItem:()=>null,setItem(){},removeItem(){}}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../..')+'/rhema-msb.js','utf8'),ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../..')+'/rhema-api-versemap.js','utf8'),ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../..')+'/verse-structure.js','utf8'),ctx);
for(const ver of ['DRA','LXXEN','TOJB']){const nat=JSON.parse(fs.readFileSync(`raw/${ver}_text.json`));
  let tot=0,oldOk=0,newOk=0,oldWrong=0,newWrong=0;const worst={};
  for(const b of OT){const info=ctx._vsRemapInfo(ver,b);const own={};const src=nat[info.api];
    for(const c of Object.keys(src)){if(c==='__done')continue;const n=+c-info.off;if(n>=1&&n<=info.n.length)own[n]=src[c];}
    const neu=ctx._vsRemapChapters(info,own);
    const oldSrc=(['DAN','EST','NEH'].includes(b)&&ver==='LXXEN')?{}:(nat[b]||{});
    for(const c of Object.keys(MSB[b]))for(const v of Object.keys(MSB[b][c])){tot++;const e=MSB[b][c][v];
      const o=oldSrc[c]?.[v];const nn=neu[c]?.[v];
      // "ok" = best match among English verses c:v-2..v+2 is this one
      const best=t=>{if(!t)return null;let bv=null,bs=-1;for(let d=-2;d<=2;d++){const x=MSB[b][c][+v+d];if(x){const s=sim(t,x);if(s>bs){bs=s;bv=+v+d;}}}return bv==+v&&bs>0.15;};
      const ob=best(o),nb=best(nn);if(ob)oldOk++;else if(o)oldWrong++;if(nb)newOk++;else if(nn){newWrong++;worst[b]=(worst[b]||0)+1;}}}
  console.log(ver,'English verses',tot,'| before: matched',oldOk,'doubtful',oldWrong,'| after: matched',newOk,'doubtful',newWrong);
  console.log('  doubtful by book',JSON.stringify(Object.entries(worst).sort((a,b)=>b[1]-a[1]).slice(0,10)));}
