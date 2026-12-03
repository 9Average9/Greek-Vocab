// Book-level monotonic DP alignment of native verses (engine order) to English verses.
const fs=require('fs'),vm=require('vm');
const ctx={window:{},console};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../..')+'/rhema-msb.js','utf8'),ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../..')+'/js/reader/ot-numbering.js','utf8'),ctx);
const MSB=ctx.window.RhemaMSB;
const OT=['GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA','1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO','ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO','OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL'];
const STOP=new Set('the and of to a in that he i it his is was for unto be they with them him not all their shall thou thy thee have will you your my me from on as by but which are this when so who were there we our ye upon an at or then had has also into out up what said let no do did one these those she her its may were been if than s'.split(' '));
const tcache=new Map();
const tok=s=>{s=String(s||'');if(tcache.has(s))return tcache.get(s);const r=new Set(s.toLowerCase().replace(/[’']/g,'').normalize('NFKD').replace(/[^a-z ]+/g,' ').split(/\s+/).filter(w=>w.length>2&&!STOP.has(w)).map(w=>w.replace(/(eth|est|ed|es|s|ing)$/,'').slice(0,6)));tcache.set(s,r);return r;};
const simT=(A,B)=>{if(!A.size||!B.size)return 0;let n=0;for(const w of A)if(B.has(w))n++;return n/Math.min(A.size,B.size);};
const sim=(a,b)=>simT(tok(a),tok(b));
// Dice-like for merges (penalize unequal size so merges must earn it)
const dice=(a,b)=>{const A=tok(a),B=tok(b);if(!A.size||!B.size)return 0;let n=0;for(const w of A)if(B.has(w))n++;return 2*n/(A.size+B.size);};
const API={LXXEN:{DAN:['DAG',0],EST:['ESG',0],NEH:['EZR',10]}};
function nativeBook(ver,nat,b){const [api,off]=(API[ver]||{})[b]||[b,0];const src=nat[api];const o={};
  for(const c of Object.keys(src)){if(c==='__done')continue;const n=+c-off;if(n<1)continue;if(b==='EZR'&&ver==='LXXEN'&&+c>10)continue;o[n]=src[c];}
  return {o,api,off};}
const layerFor=(ver,b)=>ver==='LXXEN'?(b==='PRO'?'hebrew':'lxx'):(ver==='DRA'&&b==='PSA'?'lxx':'hebrew');
function alignBook(ver,b,nb,BAND=130){
  const eng=MSB[b];const m=ctx.rhemaBuildVersification(b,layerFor(ver,b),eng,nb);
  // native sequence in engine 'show' order by English chapter
  const Echs=Object.keys(eng).map(Number).sort((a,b)=>a-b);
  const N=[];const seen=new Set();
  for(const e of Echs){for(const [c,v] of (m.show[e]||[])){const k=`${c}:${v}`;if(seen.has(k)||!nb[c]||nb[c][v]==null)continue;seen.add(k);N.push(k);}}
  // natives not shown anywhere: append in native order where they fall (by chapter)
  const E=[];for(const e of Echs)for(const v of Object.keys(eng[e]).map(Number).sort((a,b)=>a-b))E.push(`${e}:${v}`);
  const Eidx=new Map(E.map((k,i)=>[k,i]));
  const prior=N.map(k=>{const t=m.o2e.get(k);return t&&!t.endsWith('title')?t:null;});
  const nt=k=>{const [c,v]=k.split(':');return nb[c][v];};const et=k=>{const [c,v]=k.split(':');return eng[c][v];};
  // expected English index for band
  let last=0;const exp=N.map((k,i)=>{const p=prior[i]??(Eidx.has(k)?k:null);if(p&&Eidx.has(p)){last=Eidx.get(p);}else last=Math.min(E.length-1,last+1);return last;});
  const n=N.length,M=E.length,NEG=-1e9;
  const S=new Map(),B=new Map();const key=(i,j)=>i*(M+1)+j;
  const get=(i,j)=>S.has(key(i,j))?S.get(key(i,j)):NEG;
  S.set(key(0,0),0);
  const inBand=(i,j)=>i===0||j===0?Math.abs((i===0?0:exp[i-1])-j)<=BAND+5:Math.abs(exp[i-1]-(j-1))<=BAND;
  const bonus=(i,j)=>prior[i]&&prior[i]===E[j]?0.12:0;
  for(let i=0;i<=n;i++)for(let j=0;j<=M;j++){
    if(i===0&&j===0)continue;if(i>0&&j>0&&!inBand(i,j))continue;
    let best=NEG,bm=null;const tryM=(s,mv)=>{if(s>best){best=s;bm=mv;}};
    if(i>0&&j>0&&get(i-1,j-1)>NEG)tryM(get(i-1,j-1)+sim(nt(N[i-1]),et(E[j-1]))+bonus(i-1,j-1),'11');
    if(i>1&&j>0&&get(i-2,j-1)>NEG)tryM(get(i-2,j-1)+dice(nt(N[i-2])+' '+nt(N[i-1]),et(E[j-1]))-0.12+Math.max(bonus(i-2,j-1),bonus(i-1,j-1)),'21');
    if(i>0&&j>1&&get(i-1,j-2)>NEG)tryM(get(i-1,j-2)+dice(nt(N[i-1]),et(E[j-2])+' '+et(E[j-1]))-0.12+Math.max(bonus(i-1,j-2),bonus(i-1,j-1)),'12');
    if(i>0&&get(i-1,j)>NEG)tryM(get(i-1,j)-0.2,'10');
    if(j>0&&get(i,j-1)>NEG)tryM(get(i,j-1)-0.2,'01');
    if(bm){S.set(key(i,j),best);B.set(key(i,j),bm);}
  }
  // backtrack
  const pairs=[];let i=n,j=M;
  if(get(n,M)<=NEG/2){if(BAND<1e6)return alignBook(ver,b,nb,1e7);throw new Error('no path '+b);}
  while(i>0||j>0){const mv=B.get(key(i,j));
    if(mv==='11'){pairs.push([[N[i-1]],[E[j-1]]]);i--;j--;}
    else if(mv==='21'){pairs.push([[N[i-2],N[i-1]],[E[j-1]]]);i-=2;j--;}
    else if(mv==='12'){pairs.push([[N[i-1]],[E[j-2],E[j-1]]]);i--;j-=2;}
    else if(mv==='10'){pairs.push([[N[i-1]],[]]);i--;}
    else {pairs.push([[],[E[j-1]]]);j--;}}
  pairs.reverse();
  return {pairs,engine:m,N,E,prior};
}
module.exports={alignBook,nativeBook,OT,MSB,sim,API};
if(require.main===module){
  const ver=process.argv[2];const nat=JSON.parse(fs.readFileSync(`raw/${ver}_text.json`));
  const out={};let diff=0,tot=0,drops=0,missE=0;const report=[];
  for(const b of (process.argv[3]?process.argv[3].split(','):OT)){
    const {o:nb,api,off}=nativeBook(ver,nat,b);
    const {pairs,prior,N}=alignBook(ver,b,nb);
    const pm=new Map(N.map((k,i)=>[k,prior[i]]));
    const map={};
    for(const [ns,es] of pairs){
      if(!ns.length){missE++;report.push(`${b} English ${es[0]} has no ${ver} verse`);continue;}
      if(!es.length){drops++;report.push(`${b} ${ver} ${ns[0]} dropped`);map[ns[0]]=null;continue;}
      let tgt=es[0],plus=es.length===2;
      if(plus){ // one verse of theirs over two English verses: keep both only when both really match
        const t=nb[ns[0].split(':')[0]][ns[0].split(':')[1]];const [a1,b1]=es[0].split(':'),[a2,b2]=es[1].split(':');
        const s1=sim(t,MSB[b][a1][b1]),s2=sim(t,MSB[b][a2][b2]);
        if(!(s1>=0.2&&s2>=0.2)){plus=false;tgt=s2>s1?es[1]:es[0];}}
      for(const k of ns){map[k]=plus?tgt+'+':tgt;tot++;
        const p=pm.get(k)||k; if(p!==es[0]){diff++;report.push(`${b} ${k}: engine ${p} -> dp ${es.join('+')}`);}}
    }
    if(b==='PSA'){ // the MSB prints a psalm's title in its verse 1, so a numbered title joins verse 1
      const keys=Object.keys(nb).map(Number).sort((a,b)=>a-b);
      for(const c of keys){const vs=Object.keys(nb[c]).map(Number).sort((a,b)=>a-b);
        for(let i=vs.length-1;i>=0;i--){const k=`${c}:${vs[i]}`;if(map[k]!==null&&map[k]!==undefined)continue;
          const nx=map[`${c}:${vs[i+1]}`];if(nx&&/:1\+?$/.test(nx)&&i<3){map[k]=nx.replace('+','');report.push(`${b} ${k} title -> ${map[k]}`);}}}}
    out[b]={api,off,map};
  }
  fs.writeFileSync(`dp_${ver}.json`,JSON.stringify(out));fs.writeFileSync(`dp_${ver}_report.txt`,report.join('\n'));
  console.log(ver,'mapped',tot,'changed vs engine',diff,'dropped',drops,'englishWithout',missE);
}
