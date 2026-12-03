const fs=require('fs'),path=require('path'),vm=require('vm'),{execFileSync}=require('child_process');
const store={};const ctx={window:{},console,localStorage:{getItem:k=>store[k]??null,setItem(){},removeItem(){}}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../..')+'/rhema-msb.js','utf8'),ctx);vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../..')+'/verse-structure.js','utf8'),ctx);
const IDS={LXXEN:'6bab4d6c61b31b80-01',DRA:'179568874c45066f-01',TOJB:'c89622d31b60c444-02'};
const NT=new Set(['MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH','PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS','1PE','2PE','1JN','2JN','3JN','JUD','REV']);
const DEUT=new Set(['1ES','TOB','JDT','WIS','SIR','BAR','LJE','1MA','2MA']);
let calls=0;
for(const [ver,id] of Object.entries(IDS)){
  const outF=`raw/${ver}_text.json`;const out=fs.existsSync(outF)?JSON.parse(fs.readFileSync(outF)):{};
  const books=JSON.parse(fs.readFileSync(`raw/${ver}_books.json`)).data;
  for(const b of books){ if(NT.has(b.id)||DEUT.has(b.id))continue; if(out[b.id]&&out[b.id].__done)continue;
    const chs=b.chapters.map(c=>c.number).filter(n=>n!=='intro').map(Number);const last=chs[chs.length-1];
    out[b.id]=out[b.id]||{};let s=chs[0];
    while(s<=last){
      const pid=s===last?`${b.id}.${s}`:`${b.id}.${s}-${b.id}.${last}`;
      const url=`https://api.scripture.api.bible/v1/bibles/${id}/passages/${pid}?content-type=json&include-notes=false&include-titles=false&include-chapter-numbers=false&include-verse-numbers=true&include-verse-spans=false`;
      let body,code;
      for(let t=0;t<4;t++){ try{ code=execFileSync('curl',['-s','-o','raw/tmp.json','-w','%{http_code}','-H','api-key: dQ9NC5IcC5JrRfOY6Nq-q',url]).toString(); body=fs.readFileSync('raw/tmp.json','utf8'); if(code==='200')break;}catch(e){} execFileSync('sleep',['2']); }
      calls++;
      if(code!=='200'){console.log(ver,pid,'HTTP',code,body.slice(0,200)); if(code==='429'){fs.writeFileSync(outF,JSON.stringify(out));process.exit(1);} break;}
      const parsed=ctx._vsParsePassageJson(JSON.parse(body).data.content,b.id);
      const got=Object.keys(parsed).map(Number).sort((a,b)=>a-b);
      if(!got.length){console.log(ver,pid,'EMPTY');break;}
      let maxGot=got[got.length-1];
      // truncated tail: drop last chapter unless request reached its end
      const endReq = last; 
      let keepTo = maxGot;
      if(maxGot<endReq && got.length>1){ keepTo=maxGot-1; }
      for(const c of got) if(c<=keepTo) out[b.id][c]=parsed[c];
      if(maxGot<endReq && got.length===1){ out[b.id][maxGot]=parsed[maxGot]; console.log(ver,pid,'single chapter truncated?',maxGot); keepTo=maxGot; }
      s=keepTo+1;
      execFileSync('sleep',['0.3']);
    }
    out[b.id].__done=1; fs.writeFileSync(outF,JSON.stringify(out));
    console.log(ver,b.id,'chapters',Object.keys(out[b.id]).length-1,'calls',calls);
  }
}
console.log('total calls',calls);
