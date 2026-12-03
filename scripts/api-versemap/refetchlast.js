const fs=require('fs'),vm=require('vm'),{execFileSync}=require('child_process');
const ctx={window:{},console,localStorage:{getItem:()=>null,setItem(){},removeItem(){}}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../..')+'/rhema-msb.js','utf8'),ctx);vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../..')+'/verse-structure.js','utf8'),ctx);
const IDS={LXXEN:'6bab4d6c61b31b80-01',DRA:'179568874c45066f-01',TOJB:'c89622d31b60c444-02'};
for(const ver of process.argv.slice(2)){const f=`raw/${ver}_text.json`;const d=JSON.parse(fs.readFileSync(f));
  for(const b of Object.keys(d)){const cs=Object.keys(d[b]).filter(c=>c!=='__done').map(Number);const last=Math.max(...cs);
    const url=`https://api.scripture.api.bible/v1/bibles/${IDS[ver]}/passages/${b}.${last}?content-type=json&include-notes=false&include-titles=false&include-chapter-numbers=false&include-verse-numbers=true&include-verse-spans=false`;
    const code=execFileSync('curl',['-s','-o','raw/tmp2.json','-w','%{http_code}','-H','api-key: dQ9NC5IcC5JrRfOY6Nq-q',url]).toString();
    if(code!=='200'){console.log(ver,b,last,'HTTP',code);continue;}
    const p=ctx._vsParsePassageJson(JSON.parse(fs.readFileSync('raw/tmp2.json','utf8')).data.content,b);
    const before=Object.keys(d[b][last]).length;d[b][last]=p[last]||d[b][last];
    if(Object.keys(d[b][last]).length!==before)console.log(ver,b,last,before,'->',Object.keys(d[b][last]).length);
    execFileSync('sleep',['0.3']);}
  fs.writeFileSync(f,JSON.stringify(d));console.log(ver,'done');}
