"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const Look=require("../js/look.js");
const DATE="2026-05-10",ids=a=>a.map(x=>x[0]);
const SLOTS=["top","bottom","dress","jacket","outer","shoes","accessory","rain"];
function each(fn){for(const g of ids(Look.GENDERS))for(const c of ids(Look.OCCASIONS))for(const t of ids(Look.TEMPS))for(const rain of [false,true])fn({g,c,t,rain,date:DATE},[g,c,t,rain].join("/"))}
const slot=(l,s)=>l.pieces.find(p=>p.slot===s);

test("id storici ancora presenti",()=>{
  assert.deepEqual(ids(Look.GENDERS),["m","f"]);
  for(const c of ["lav","vis","cer","ser","lib","spo"])assert.ok(ids(Look.OCCASIONS).includes(c));
  assert.deepEqual(ids(Look.TEMPS),["freddo","fresco","mite","caldo"]);
});

test("nessun lookbehind: romperebbe i Safari meno recenti",()=>{
  const code=fs.readFileSync(path.join(__dirname,"../js/look.js"),"utf8");
  assert.ok(!code.includes("(?<"));
});

test("ogni combinazione, 60 seed: look completo, valido, senza doppioni",()=>{
  each((q,k)=>{for(let seed=0;seed<60;seed++){
    const l=Look.compose({...q,seed}),s=l.pieces.map(p=>p.slot),w=`${k}/${seed}`;
    assert.equal(new Set(l.pieces.map(p=>p.id)).size,l.pieces.length,w);
    assert.equal(new Set(s).size,s.length,w);
    assert.ok(s.every(x=>SLOTS.includes(x)),w);
    assert.ok(s.includes("dress")!==(s.includes("top")&&s.includes("bottom")),w);
    assert.ok(s.includes("shoes")&&s.includes("accessory"),w);
    assert.equal(s.includes("rain"),q.rain,w);
    if(q.g==="m")assert.ok(!s.includes("dress"),w);
    for(const p of l.pieces){
      assert.match(p.hex,/^#[0-9a-f]{6}$/,w);assert.ok(p.name&&p.color,w);
      assert.equal(typeof p.note,"string");assert.equal(p.replaceable,true,w);
      assert.ok(l.svg.includes(`data-piece="${p.id}"`),`${w}: ${p.id} non disegnato`);
      assert.ok(l.text.includes(p.name),w);
    }
    assert.equal((l.svg.match(/data-piece/g)||[]).length,l.pieces.length,w);
    assert.match(l.svg,/viewBox="0 0 360 350"/);
    assert.doesNotMatch(JSON.stringify(l),/undefined|NaN|null/,w);
    assert.equal((l.svg.match(/<g[ >]/g)||[]).length,(l.svg.match(/<\/g>/g)||[]).length,w);
    assert.ok(l.palette.id&&l.palette.name&&l.palette.reason,w);
    for(const r of "optsa")assert.match(l.palette.colors[r][1],/^#[0-9a-f]{6}$/,w);
    assert.ok(l.tips.length>=2,w);
  }});
});

test("almeno 3 alternative per ogni slot, poi capo base non sostituibile",()=>{
  each((q,k)=>{for(let seed=0;seed<3;seed++)for(const s of SLOTS){
    const excluded=[];let p;
    for(let i=0;i<30;i++){
      const l=Look.compose({...q,seed,excluded});p=slot(l,s);
      if(!p||!p.replaceable)break;
      assert.ok(!excluded.includes(p.id),`${k} ${s} ripropone ${p.id}`);
      excluded.push(p.id);
    }
    if(!excluded.length)continue;
    assert.ok(excluded.length>=3,`${k} ${s}: solo ${excluded}`);
    // chi non ha abiti riceve uno spezzato; per gli altri slot si ricade sul capo base
    if(s==="dress"){assert.equal(p,undefined);const l=Look.compose({...q,seed,excluded});assert.ok(slot(l,"top")&&slot(l,"bottom"))}
    else{assert.equal(p.replaceable,false,`${k} ${s}`);assert.ok(excluded.includes(p.id))}
  }});
});

test("escludere un capo cambia solo quello slot, non la palette",()=>{
  each((q,k)=>{for(let seed=1;seed<7;seed++){const a=Look.compose({...q,seed});for(const p of a.pieces){
    const b=Look.compose({...q,seed,excluded:[p.id]});
    assert.equal(b.palette.id,a.palette.id);
    assert.deepEqual(b.pieces.filter(x=>x.slot!==p.slot),a.pieces.filter(x=>x.slot!==p.slot),k);
    assert.notEqual(slot(b,p.slot).id,p.id);
  }}});
});

test("deterministico, e seed+1 dà un look visibilmente diverso",()=>{
  each((q,k)=>{for(let seed=0;seed<40;seed++){
    const a=Look.compose({...q,seed}),b=Look.compose({...q,seed:seed+1});
    assert.deepEqual(a,Look.compose({...q,seed}));
    assert.notEqual(a.palette.id,b.palette.id,k);
    const sig=l=>l.pieces.map(p=>p.id+p.hex),A=sig(a),B=sig(b);
    assert.ok(B.filter(x=>!A.includes(x)).length>=2,`${k}/${seed}: ${A} -> ${B}`);
  }});
});

test("caldo e freddo propongono capi diversi",()=>{
  for(const g of ["m","f"])for(const c of ids(Look.OCCASIONS))for(let seed=0;seed<30;seed++){
    const h=Look.compose({g,c,t:"caldo",seed,date:DATE}),f=Look.compose({g,c,t:"freddo",seed,date:DATE});
    assert.ok(!slot(h,"outer"),`${g}/${c}`);assert.ok(slot(f,"outer"),`${g}/${c}`);
    const hot=h.pieces.map(p=>p.name).join(" | "),cold=f.pieces.map(p=>p.name).join(" | ");
    assert.doesNotMatch(hot,/merino|flanella|velluto|Piumino|Stival|trecce|Sciarpa|Berretto|Guanti/i);
    assert.doesNotMatch(cold,/\blino\b|Bermuda|Pantaloncini|Sandali|paglia|T-shirt|da sole/);
  }
});

test("pioggia: niente materiali delicati, sport con impermeabile tecnico, un solo strato esterno",()=>{
  each((q,k)=>{if(!q.rain)return;for(let seed=0;seed<40;seed++){
    const l=Look.compose({...q,seed}),n=l.pieces.map(p=>p.name).join(" | ");
    assert.doesNotMatch(n,/camoscio|\bseta\b|\braso\b|velluto|\blino\b|\btela\b|Sandali|Espadrillas|occhiali|paglia/i,k);
    if(q.c==="spo"){assert.match(slot(l,"rain").name,/impermeabile|antipioggia|Mantella/i);assert.ok(!slot(l,"outer"));assert.doesNotMatch(n,/ombrello/i)}
    else assert.match(slot(l,"rain").name,/Ombrello/);
  }});
});

test("funerale: sobrio, senza consigli da matrimonio",()=>{
  for(const g of ["m","f"])for(const t of ids(Look.TEMPS))for(const rain of [false,true])for(let seed=0;seed<30;seed++){
    const l=Look.compose({g,c:"fun",t,rain,seed,date:DATE});
    assert.doesNotMatch(JSON.stringify([l.tips,l.pieces,l.palette]),/sposi|papillon|pochette|invito|fazzoletto/i);
    for(const p of l.pieces)assert.match(p.color,/Nero|Antracite|Blu n|Bianco|Argento/,p.name+" "+p.color);
  }
});

test("i colori citati nel nome della palette sono davvero su un capo",()=>{
  const alias={vino:"bordeaux",terra:"cammello",blu:"blu",verde:"verde"};let own=0,all=0;
  each((q,k)=>{for(let seed=0;seed<40;seed++){
    const l=Look.compose({...q,seed}),cols=l.pieces.filter(p=>p.slot!=="rain").map(p=>p.color.toLowerCase()).join(" | ");
    for(const part of l.palette.name.toLowerCase().split(" e ")){
      const w=part.split(" ")[0];assert.ok(cols.includes(alias[w]||w),`${k}/${seed}: "${l.palette.name}" ma ${cols}`)}
    all++;if(!l.palette.reason.startsWith("Pochi colori"))own++;
  }});
  assert.ok(own/all>.5,`nomi propri solo nel ${Math.round(100*own/all)}%`);
});

test("scarpe e jeans in colori credibili",()=>{
  each(q=>{for(let seed=0;seed<30;seed++)for(const p of Look.compose({...q,seed}).pieces){
    if(p.name.startsWith("Jeans"))assert.match(p.color,/denim|Denim|Nero/);
    if(p.slot==="shoes"&&q.c!=="spo"&&p.id!=="espadrillas")assert.match(p.color,/Cuoio|moro|Marrone|Nero|Bianco|Nude|Argento/,p.name+" "+p.color);
  }});
});

test("ingressi mancanti o strani non fanno danni",()=>{
  for(const q of [undefined,{},{g:"x",c:"?",t:9,seed:"a",date:"boh",excluded:null},{seed:-7},{seed:2.5},{date:new Date(2026,0,1)},{date:0},{excluded:["inesistente"]}])
    assert.ok(Look.compose(q).pieces.length>=4);
  assert.deepEqual(Look.compose({date:"2026-05-10"}),Look.compose({date:new Date(2026,4,10,23,30)}));
});

test("parse",()=>{
  const T=[
    ["",{}],["buonasera",{}],["Buona sera Jill",{}],["ciao, come stai?",{}],["xyz 123",{}],
    ["dalle sei alle nove, quelle leisure",{}],
    ["Jill, dimmi cosa indossare oggi!",{day:0}],
    ["non piove",{rain:false}],["Oggi non piove, vado in ufficio",{rain:false,c:"lav",day:0}],
    ["piove a dirotto",{rain:true}],["ha smesso di piovere",{rain:false}],["niente pioggia domani",{rain:false,day:1}],
    ["non fa freddo ma piove",{rain:true}],["sono senza ombrello",{}],["non so se piove",{}],["pioverà",{rain:true}],
    ["domani ho un matrimonio e fa caldo",{c:"cer",t:"caldo",day:1}],
    ["il matrimonio di mia sorella",{c:"cer"}],["non so cosa mettere al lavoro",{c:"lav"}],
    ["stasera cena con gli amici",{c:"ser",day:0}],["domani sera",{c:"ser",day:1}],["stasera vado in palestra",{c:"spo",day:0}],
    ["esco con lei stasera",{c:"ser",day:0}],["un look per lei",{g:"f"}],["un look per lui",{g:"m"}],["festa della donna",{c:"ser"}],
    ["sono una donna, colloquio di lavoro domattina",{g:"f",c:"col",day:1}],["abbigliamento da uomo",{g:"m"}],
    ["per mia moglie, domani in viaggio",{g:"f",c:"via",day:1}],
    ["devo andare a un funerale",{c:"fun"}],["visite clienti, c'è vento",{c:"vis",t:"fresco"}],
    ["vado di corsa in ufficio",{c:"lav"}],["vado a correre",{c:"spo"}],["non vado al lavoro, passeggiata",{c:"lib"}],
    ["ci sono 30 gradi",{t:"caldo"}],["-2° e nevica",{t:"freddo",rain:true}],["domani nevica",{day:1,t:"freddo",rain:true}],["non nevica",{}],["12 gradi",{t:"fresco"}],
    ["c'è il sole",{rain:false}],["qualcosa di caldo",{}]
  ];
  for(const [s,e] of T)assert.deepEqual(Look.parse(s),e,s);
  assert.deepEqual(Look.parse(null),{});assert.deepEqual(Look.parse(undefined),{});
});
