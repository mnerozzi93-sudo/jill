/* Interfaccia di Jill: usa window.Look (stile) e window.Meteo (previsioni). */
(function(){
"use strict";
var $=function(i){return document.getElementById(i)};
var MONTHS=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
var FAV_MAX=30,FAV_SHORT=4;

/* ---------- Memoria locale ---------- */
var LS={get:function(k){try{return JSON.parse(localStorage.getItem("jill."+k))}catch(e){return null}},
set:function(k,v){try{localStorage.setItem("jill."+k,JSON.stringify(v));return true}catch(e){return false}}};
function known(arr,id){return arr.some(function(x){return x[0]===id})}
function label(arr,id){var r=arr.filter(function(x){return x[0]===id})[0];return r?r[1]:""}
function isObj(x){return !!x&&typeof x==="object"&&!Array.isArray(x)}
function strings(a){return Array.isArray(a)?a.filter(function(x){return typeof x==="string"}):[]}

/* ---------- Stato ---------- */
// man[data] = correzioni fatte a mano per quel giorno: {t, rain}. Vincono sul meteo finché l'utente non chiede il meteo.
var S={g:"m",c:"vis",day:0,seed:1,fc:null,lat:null,man:{},shown:false,view:null,look:null,rq:null};
var pref=LS.get("pref");
if(isObj(pref)){if(known(Look.GENDERS,pref.g))S.g=pref.g;if(known(Look.OCCASIONS,pref.c))S.c=pref.c}
var excluded=strings(LS.get("excluded"));
var exNames=LS.get("excludedNames");if(!isObj(exNames))exNames={};
var favs=(function(a){return Array.isArray(a)?a.filter(function(f){
return isObj(f)&&f.id&&known(Look.GENDERS,f.g)&&known(Look.OCCASIONS,f.c)&&known(Look.TEMPS,f.t)&&typeof f.date==="string"}):[]})(LS.get("fav"));
var favAll=false;

function dateOf(day){var d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate()+day)}
function key(d){return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function human(k){var p=String(k).split("-");return (+p[2])+" "+(MONTHS[p[1]-1]||"")}
function wxDay(){try{return S.fc?Meteo.day(S.fc,S.day):null}catch(e){return null}}
function manual(){return S.man[key(dateOf(S.day))]||{}}
function setManual(k,v){var d=key(dateOf(S.day));(S.man[d]=S.man[d]||{})[k]=v}

// Le condizioni per vestirsi: prima ciò che ha scelto l'utente, poi il meteo, poi il clima tipico del mese.
function conditions(){
var w=wxDay(),m=manual();
return {t:m.t||(w?w.band:Meteo.typical(dateOf(S.day).getMonth(),S.lat==null?undefined:S.lat)),
rain:m.rain!=null?m.rain:!!(w&&w.rain)}}

/* ---------- Piccoli aiuti per il DOM (mai testo esterno in innerHTML) ---------- */
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function button(cls,text,fn){var b=el("button",cls,text);b.type="button";b.onclick=fn;return b}
function chips(id,arr,val,cb){
var box=$(id);
if(box.children.length!==arr.length){box.textContent="";
arr.forEach(function(x){var b=button("chip",x[1],function(){cb(x[0])});b.dataset.id=x[0];box.appendChild(b)})}
[].forEach.call(box.children,function(b){b.setAttribute("aria-pressed",String(b.dataset.id===String(val)))})}
function paint(box,colors){box.textContent="";
["o","p","t","s","a"].forEach(function(k){if(!colors[k])return;var i=el("i");i.style.background=colors[k][1];box.appendChild(i)})}
function calm(){return window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches}
function goTo(e){e.scrollIntoView({behavior:calm()?"auto":"smooth",block:"start"})}
function showChip(){var b=$("c").querySelector("[aria-pressed=true]"),box=$("c");
if(b)box.scrollLeft=b.offsetLeft-(box.clientWidth-b.offsetWidth)/2}

var toastTimer=null;
function toast(text,undo){
clearTimeout(toastTimer);$("toastTxt").textContent=text;$("undo").hidden=!undo;
$("undo").onclick=undo?function(){closeToast();undo()}:null;
$("toast").classList.add("on");toastTimer=setTimeout(expire,undo?8000:4000)}
function closeToast(){clearTimeout(toastTimer);$("toast").classList.remove("on")}
// Non sparisce mentre l'utente è sul pulsante Annulla.
function expire(){if(document.activeElement===$("undo"))toastTimer=setTimeout(expire,3000);else closeToast()}

/* ---------- Disegno della pagina ---------- */
function deg(x){return Math.round(x)+"°"}
function hour(at){return new Date(at).toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"})}
function since(at){return (key(new Date(at))===key(new Date())?"delle ":"di ieri alle ")+hour(at)}

function pick(k,v){S[k]=v;S.view=null;refresh();if(S.shown)savePref()}
function drawControls(){
var k=conditions(),w=wxDay(),m=manual(),today=S.day===0;
chips("day",[[0,"Oggi"],[1,"Domani"]],S.day,function(d){S.day=d;S.view=null;refresh()});
chips("c",Look.OCCASIONS,S.c,function(v){pick("c",v)});
chips("g",Look.GENDERS,S.g,function(v){pick("g",v)});
chips("t",Look.TEMPS,k.t,function(v){setManual("t",v);S.view=null;refresh()});
$("rain").setAttribute("aria-pressed",String(k.rain));
$("wxReset").hidden=!(w&&(m.t||m.rain!=null));
$("sum").textContent=label(Look.GENDERS,S.g)+" · "+label(Look.TEMPS,k.t)+(k.rain?" · Pioggia":"")+
(m.t||m.rain!=null?" · scelta tua":w?"":" · stima");
$("wx").hidden=!w;$("wx").classList.toggle("on",!!w);
if(w){
$("wxi").textContent=w.icon||"";
$("wxt").textContent=[today&&S.fc.now!=null?deg(S.fc.now):"",w.label||""].filter(Boolean).join(" · ");
$("wxd").textContent=[S.fc.city||"",[w.min!=null?"min "+deg(w.min):"",w.max!=null?"max "+deg(w.max):""].filter(Boolean).join(", "),
today&&S.fc.feel!=null&&Math.abs(S.fc.feel-S.fc.now)>=3?"percepita "+deg(S.fc.feel):"",w.pp&&!w.hint?"pioggia "+w.pp+"%":""].filter(Boolean).join(" · ");
$("wxh").textContent=w.hint||"";$("wxh").hidden=!w.hint}
$("excl").hidden=!excluded.length;
$("exclList").textContent="";
excluded.forEach(function(id){var n=exNames[id]||id,b=button("chip",n+" ↺",function(){
unexclude(id);($("exclList").querySelector("button")||$("set").querySelector("summary")).focus({preventScroll:true});
toast("Rimesso tra le proposte: "+n)});b.setAttribute("aria-label","Ripristina "+n);$("exclList").appendChild(b)})}

function request(){
if(S.view)return favRequest(S.view);
var k=conditions();
return {g:S.g,c:S.c,t:k.t,rain:k.rain,seed:S.seed,date:key(dateOf(S.day)),excluded:excluded.slice()}}
function favRequest(f){return {g:f.g,c:f.c,t:f.t,rain:!!f.rain,seed:f.seed,date:f.date,excluded:strings(f.excluded)}}
function sigOf(rq,lk){return [rq.g,rq.c,rq.t,rq.rain?1:0,lk.palette.id].concat(lk.pieces.map(function(p){return p.id})).join("|")}

function drawLook(){
$("out").hidden=!S.shown;if(!S.shown)return;
var rq=request(),lk=Look.compose(rq),old={},first=!S.look;
(S.look?S.look.pieces:[]).forEach(function(p){old[p.id]=1});
S.look=lk;S.rq=rq;
$("favBar").hidden=!S.view;$("again").hidden=!!S.view;
$("eyebrow").textContent=S.view?label(Look.OCCASIONS,rq.c)+", look del "+human(rq.date)
:(S.day?"Il look di domani, ":"Il look di oggi, ")+human(rq.date);
$("lookName").textContent=lk.palette.name;
$("reason").textContent=lk.palette.reason;
$("stage").innerHTML=lk.svg; // disegno generato da Look, senza testo esterno
paint($("pal"),lk.palette.colors);
var ul=$("pieces");ul.textContent="";
lk.pieces.forEach(function(p){
var li=el("li","piece"+(!first&&!old[p.id]?" new":"")),sw=el("span","sw"),pn=el("div","pn",p.name);
li.dataset.id=p.id;li.tabIndex=-1;sw.style.background=p.hex;
pn.appendChild(el("small","",p.color+(p.note?" · "+p.note:"")));
li.appendChild(sw);li.appendChild(pn);
if(!S.view&&p.replaceable){var b=button("nothave","Non ce l'ho",function(){exclude(p)});b.setAttribute("aria-label","Non ce l'ho: "+p.name);li.appendChild(b)}
ul.appendChild(li)});
$("tips").textContent="";(lk.tips||[]).forEach(function(t){$("tips").appendChild(el("p","",t))});
drawHeart()}

function current(){var s=sigOf(S.rq,S.look);return favs.filter(function(f){return f.sig===s})[0]}
function drawHeart(){if(S.look)$("favSave").setAttribute("aria-pressed",String(!!current()))}

function refresh(){$("hello").hidden=S.shown;drawControls();drawLook()}
function savePref(){LS.set("pref",{g:S.g,c:S.c})}
function toLook(){$("out").focus({preventScroll:true});goTo($("out"))}
function show(){S.view=null;S.shown=true;$("set").open=false;refresh();savePref();toLook()}

/* ---------- Non ce l'ho ---------- */
// Cambia un capo tenendo ferma la riga sotto il dito.
function keepRow(at,fn){
var y=$("pieces").children[at].getBoundingClientRect().top;
fn();
var rows=$("pieces").children,row=rows[Math.min(at,rows.length-1)];
(row.querySelector(".nothave")||row).focus({preventScroll:true});
window.scrollBy(0,row.getBoundingClientRect().top-y)}
function indexOfPiece(id){return S.look.pieces.map(function(x){return x.id}).indexOf(id)}
function saveExcluded(){LS.set("excluded",excluded);LS.set("excludedNames",exNames)}
function exclude(p){
var at=indexOfPiece(p.id);
if(excluded.indexOf(p.id)<0)excluded.push(p.id);
exNames[p.id]=p.name;saveExcluded();
keepRow(at,refresh);
var now=S.look.pieces[at];
toast(now&&!now.replaceable?"Non ho altre alternative a: "+p.name:"Al posto di "+p.name+": "+(now?now.name:"niente"),function(){
var i=now&&!S.view?indexOfPiece(now.id):-1;
if(i>-1)keepRow(i,function(){unexclude(p.id)});else unexclude(p.id)})}
function unexclude(id){excluded=excluded.filter(function(x){return x!==id});delete exNames[id];saveExcluded();refresh()}

/* ---------- Preferiti ---------- */
function drawFavs(){
$("favEmpty").hidden=favs.length>0;
var ul=$("favList");ul.textContent="";
(favAll?favs:favs.slice(0,FAV_SHORT)).forEach(function(f){
var lk=Look.compose(favRequest(f)),li=el("li","favrow");
var b=button("favopen",null,function(){S.view=f;S.shown=true;refresh();toLook()});
var pal=el("span","pal"),tx=el("span");paint(pal,lk.palette.colors);
tx.appendChild(el("b","",lk.palette.name));
tx.appendChild(el("small","",label(Look.OCCASIONS,f.c)+" · "+label(Look.GENDERS,f.g)+" · "+human(f.date)));
b.appendChild(pal);b.appendChild(tx);li.appendChild(b);
var d=button("favdel","Elimina",function(){removeFav(f);$("favT").focus({preventScroll:true})});
d.setAttribute("aria-label","Elimina "+lk.palette.name+", "+human(f.date));
li.appendChild(d);ul.appendChild(li)});
$("favMore").hidden=favs.length<=FAV_SHORT;
$("favMore").textContent=favAll?"Mostra meno":"Mostra tutti ("+favs.length+")"}
function storeFavs(){var ok=LS.set("fav",favs);drawFavs();drawHeart();return ok}
function removeFav(f){
var i=favs.indexOf(f);if(i<0)return;favs.splice(i,1);storeFavs();
toast("Look tolto dai preferiti",function(){if(favs.length<FAV_MAX){favs.splice(i,0,f);storeFavs()}})}
function toggleFav(){
var f=current();
if(f){removeFav(f);return}
if(favs.length>=FAV_MAX){toast("Hai già "+FAV_MAX+" look salvati: eliminane uno per fare posto.");return}
f={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),at:Date.now(),sig:sigOf(S.rq,S.look)};
Object.keys(S.rq).forEach(function(k){f[k]=S.rq[k]});
favs.unshift(f);
if(storeFavs())toast("Salvato tra i preferiti");
else{favs.shift();drawFavs();drawHeart();toast("Non riesco a salvare: la memoria è piena o bloccata.")}}

/* ---------- Condividi ---------- */
function oldCopy(text){
var a=el("textarea","vh"),back=document.activeElement,done=false;
a.value=text;document.body.appendChild(a);a.select();
try{done=document.execCommand("copy")}catch(e){}
a.remove();if(back)back.focus({preventScroll:true});
if(!done)throw new Error("copy")}
function copyShare(text){
var p=navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(text):Promise.reject();
p.catch(function(){oldCopy(text)}).then(function(){toast("Look copiato: incollalo dove vuoi")},
function(){toast("Non riesco a condividere da qui.")})}
function share(){
var text=S.look.text;
if(!navigator.share){copyShare(text);return}
navigator.share({title:"Il mio look da Jill",text:text}).catch(function(e){if(!e||e.name!=="AbortError")copyShare(text)})}

/* ---------- Meteo ---------- */
// Ogni ricerca ha un numero: conta solo l'ultima, le risposte in ritardo si ignorano.
var turn=0,asking=false;
function begin(silent){asking=!silent;return ++turn}
function loc(t){$("loc").textContent=t}
function arrived(f,silent,where){
asking=false;S.fc=f;S.lat=f.la;LS.set("wx",f);
if(!silent)S.man={};
loc(wxDay()?"Meteo aggiornato alle "+hour(f.at)+(where||"")+". Puoi sempre correggere qui sotto.":"Il meteo per questo giorno non è disponibile: scegli tu qui sotto.");
refresh()}
function failed(){
asking=false;
if(S.fc&&Meteo.isUsable(S.fc))loc("Il meteo non risponde o sei offline. Uso quello "+since(S.fc.at)+(S.fc.city?" per "+S.fc.city:"")+".");
else loc("Il meteo non risponde o sei offline. Ho stimato il clima tipico del periodo: correggi qui sotto se serve.");
refresh()}

function locate(silent){
if(!navigator.geolocation){if(!silent)loc("Qui la posizione non è disponibile: scrivi la tua città.");return}
var n=begin(silent);if(!silent)loc("Cerco la posizione…");
navigator.geolocation.getCurrentPosition(function(p){
if(n!==turn)return;
if(!silent)loc("Leggo il meteo…");
S.lat=p.coords.latitude;
Meteo.byCoords(p.coords.latitude,p.coords.longitude).then(function(f){
if(n!==turn)return;
LS.set("geoOk",true);LS.set("city",null);$("city").value="";arrived(f,silent)},
function(){if(n===turn)failed()})
},function(err){
if(n!==turn)return;asking=false;if(silent)return;
loc(err&&err.code===1?"Il telefono non mi lascia leggere la posizione. Scrivi la tua città e premi Cerca meteo."
:"Non trovo la posizione: segnale debole o localizzazione spenta. Riprova tra poco o scrivi la tua città.")},
{timeout:20000,maximumAge:30*60*1000,enableHighAccuracy:false})}

function cityWeather(name,silent){
name=(name||"").trim();
if(!name){loc("Scrivi il nome della tua città.");$("city").focus();return}
var n=begin(silent);if(!silent)loc("Cerco "+name+"…");
Meteo.byCity(name).then(function(f){
if(n!==turn)return;
LS.set("city",name);LS.set("geoOk",false);arrived(f,silent)},
function(e){
if(n!==turn)return;
if(e&&e.code==="notfound"){asking=false;loc("Non trovo “"+name+"”: controlla come è scritta o prova una città vicina.")}
else failed()})}

// Aggiorna da solo, senza chiedere permessi e senza toccare le correzioni a mano.
function autoWeather(){
if(asking||(S.fc&&Meteo.isFresh(S.fc)&&Meteo.isUsable(S.fc)))return;
var city=LS.get("city");
if(typeof city==="string"&&city){cityWeather(city,true);return}
if(!LS.get("geoOk"))return;
// Senza il permesso già attivo (tipico su iPhone) aggiorna per l'ultima posizione nota.
var last=S.fc||LS.get("wx");
function lastPlace(){
if(asking||!last||typeof last.la!=="number"||typeof last.lo!=="number")return;
var n=begin(true);
Meteo.byCoords(last.la,last.lo).then(function(f){if(n===turn)arrived(f,true," per la tua ultima posizione")},
function(){if(n===turn)failed()})}
if(navigator.permissions&&navigator.permissions.query)
navigator.permissions.query({name:"geolocation"}).then(function(r){if(asking)return;if(r.state==="granted")locate(true);else lastPlace()},lastPlace);
else lastPlace()}

/* ---------- Parla o scrivi ---------- */
function ask(text){
text=(text||"").trim();
if(!text){$("msg").textContent="Scrivi per esempio: “domani cerimonia, fa caldo”.";$("q").focus();return}
var r=Look.parse(text)||{},got=[];
if(r.day===0||r.day===1){S.day=r.day;got.push(r.day?"domani":"oggi")}
if(known(Look.GENDERS,r.g)){S.g=r.g;got.push(label(Look.GENDERS,r.g).toLowerCase())}
if(known(Look.OCCASIONS,r.c)){S.c=r.c;got.push(label(Look.OCCASIONS,r.c).toLowerCase())}
if(known(Look.TEMPS,r.t)){setManual("t",r.t);got.push(r.t)}
if(typeof r.rain==="boolean"){setManual("rain",r.rain);got.push(r.rain?"pioggia":"niente pioggia")}
$("msg").textContent=got.length?"Ho capito: "+got.join(", ")+".":"Non ho colto occasione o tempo: ti mostro il look con le scelte attuali.";
$("q").blur();show();showChip()}

function setupMic(){
var SR=window.SpeechRecognition||window.webkitSpeechRecognition,rec=null;
if(!SR){$("mic").hidden=true;return}
function off(){rec=null;$("mic").classList.remove("on");$("mic").setAttribute("aria-label","Parla a Jill")}
$("mic").onclick=function(){
if(rec){rec.stop();return}
var done=false;
try{rec=new SR();rec.lang="it-IT";
rec.onresult=function(e){done=true;var s=e.results[0][0].transcript;$("q").value=s;ask(s)};
rec.onerror=function(e){done=true;var c=e&&e.error;
$("msg").textContent=c==="no-speech"?"Non ho sentito nulla: riprova o scrivi."
:c==="network"?"Per il microfono serve la rete: scrivi la richiesta."
:c==="aborted"?"":"Non riesco a usare il microfono: controlla il permesso o scrivi la richiesta."};
rec.onend=function(){if(!done)$("msg").textContent="Non ho sentito nulla: riprova o scrivi.";off()};
rec.start();$("msg").textContent="Ti ascolto…";$("mic").classList.add("on");$("mic").setAttribute("aria-label","Smetti di ascoltare")}
catch(e){off();$("msg").textContent="Microfono non disponibile: scrivi la richiesta."}}}

/* ---------- Installazione come app ---------- */
function setupInstall(){
if("serviceWorker" in navigator&&location.protocol!=="file:")
window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").then(function(reg){
// A pagina caricata non servono altri file: la versione nuova può subentrare e si vedrà alla prossima apertura.
function next(){if(reg.waiting&&navigator.serviceWorker.controller)reg.waiting.postMessage("SKIP_WAITING")}
function watch(){if(reg.installing)reg.installing.addEventListener("statechange",next)}
next();watch();reg.addEventListener("updatefound",watch)
}).catch(function(){})});
var ready=null,standalone=navigator.standalone===true||(window.matchMedia&&matchMedia("(display-mode:standalone)").matches);
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();ready=e;$("install").hidden=false});
$("install").onclick=function(){if(!ready)return;var e=ready;ready=null;$("install").hidden=true;e.prompt()};
window.addEventListener("appinstalled",function(){$("install").hidden=true});
// Su iPhone e iPad non c'è un pulsante di installazione: basta un suggerimento, che si può chiudere per sempre.
var ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(/Mac/.test(navigator.platform||"")&&navigator.maxTouchPoints>1);
$("iosHint").hidden=!ios||standalone||!!LS.get("iosHint");
$("iosClose").onclick=function(){$("iosHint").hidden=true;LS.set("iosHint",true)}}

/* ---------- Avvio ---------- */
$("rain").onclick=function(){setManual("rain",!conditions().rain);S.view=null;refresh()};
$("wxReset").onclick=function(){delete S.man[key(dateOf(S.day))];S.view=null;refresh();$("rain").focus({preventScroll:true})};
$("geo").onclick=function(){locate(false)};
$("cityGo").onclick=function(){cityWeather($("city").value)};
$("city").addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();cityWeather($("city").value)}});
$("resetExcluded").onclick=function(){
var a=excluded,n=exNames;excluded=[];exNames={};saveExcluded();refresh();$("set").querySelector("summary").focus({preventScroll:true});
toast("Tutti i capi sono di nuovo tra le proposte",function(){excluded=a;exNames=n;saveExcluded();refresh()})};
$("go").onclick=show;
$("again").onclick=function(){S.seed++;refresh();toast("Nuovo look: "+S.look.palette.name)};
$("share").onclick=share;
$("favSave").onclick=toggleFav;
$("favBack").onclick=function(){S.view=null;refresh();toLook()};
$("favMore").onclick=function(){favAll=!favAll;drawFavs()};
$("ask").onsubmit=function(e){e.preventDefault();ask($("q").value)};

var saved=LS.get("wx"),lastDate=key(dateOf(0));
try{if(saved&&Meteo.isUsable(saved)){S.fc=saved;S.lat=saved.la;loc("Meteo "+since(saved.at)+". Puoi sempre correggere qui sotto.")}}catch(e){}
var savedCity=LS.get("city");if(typeof savedCity==="string")$("city").value=savedCity;
// Chi ha già usato Jill, o apre da ?oggi / ?domani, vede subito il look; alla prima visita si parte dalle scelte.
var quick=/[?&](oggi|domani)\b/.exec(location.search);
if(quick&&quick[1]==="domani")S.day=1;
S.shown=isObj(pref)||!!quick;
$("set").open=!S.shown;
refresh();drawFavs();showChip();setupMic();setupInstall();autoWeather();

// Tornando sull'app dopo ore o il giorno dopo, data e meteo si rimettono in pari.
document.addEventListener("visibilitychange",function(){
if(document.hidden)return;
if(key(dateOf(0))!==lastDate){lastDate=key(dateOf(0));S.day=0;S.seed=1;if(S.fc&&!Meteo.isUsable(S.fc))S.fc=null}
refresh();autoWeather()});
})();
