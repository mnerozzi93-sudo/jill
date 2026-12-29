/* Meteo di Jill: previsioni di oggi e domani. Niente DOM né localStorage; si carica anche in Node. */
(function (root) {
"use strict";

/* ---------- Meteo reale (Open-Meteo) ----------
   ATTENZIONE: l'API gratuita di Open-Meteo è solo per uso NON commerciale
   (niente abbonamenti né pubblicità). Va bene per prove e beta privata.
   Prima del lancio commerciale: attivare un piano a pagamento su open-meteo.com/en/pricing
   e impostare qui sotto WX_KEY (l'indirizzo passa da solo a customer-api.open-meteo.com). */
var WX_KEY="";
var WX_HOST=WX_KEY?"https://customer-api.open-meteo.com":"https://api.open-meteo.com";
var GEO_HOST=WX_KEY?"https://customer-geocoding-api.open-meteo.com":"https://geocoding-api.open-meteo.com";

var HOUR=3600*1000;
var FRESH=3*HOUR;      // sotto le 3 ore non serve riscaricare
var USABLE=24*HOUR;    // oltre un giorno la previsione non si usa più
var SKEW=10*60*1000;   // tolleranza se l'orologio è stato spostato indietro
var TIMEOUT=10000;     // attesa massima per ogni richiesta
var FROM=7,TO=23;      // ore in cui di solito si è in giro
var WET_PP=50;         // probabilità di pioggia da cui conviene l'ombrello

var WMO={0:["☀️","Sereno"],1:["🌤","Poco nuvoloso"],2:["⛅","Parzialmente nuvoloso"],3:["☁️","Coperto"],45:["🌫","Nebbia"],48:["🌫","Nebbia gelata"],
51:["🌦","Pioviggine leggera"],53:["🌦","Pioviggine"],55:["🌧","Pioviggine intensa"],56:["🌧","Pioviggine gelata"],57:["🌧","Pioviggine gelata"],
61:["🌧","Pioggia debole"],63:["🌧","Pioggia"],65:["🌧","Pioggia forte"],66:["🌧","Pioggia gelata"],67:["🌧","Pioggia gelata"],
71:["🌨","Neve debole"],73:["🌨","Neve"],75:["❄️","Neve forte"],77:["🌨","Nevischio"],80:["🌦","Rovesci"],81:["🌧","Rovesci"],82:["⛈","Rovesci forti"],
85:["🌨","Rovesci di neve"],86:["❄️","Rovesci di neve"],95:["⛈","Temporale"],96:["⛈","Temporale con grandine"],99:["⛈","Temporale con grandine"]};
// Temperature tipiche in Italia, da gennaio a dicembre.
var MONTHS=[8,9,12,15,19,24,27,27,23,18,12,9];

function num(x){return typeof x==="number"&&isFinite(x)?x:null}
function first(){for(var i=0;i<arguments.length;i++)if(num(arguments[i])!=null)return arguments[i];return null}
function nums(a){return a.filter(function(x){return num(x)!=null})}
function hi(a){a=nums(a);return a.length?Math.max.apply(null,a):null}
function lo(a){a=nums(a);return a.length?Math.min.apply(null,a):null}
function at(o,k,i){return o&&Array.isArray(o[k])?num(o[k][i]):null}
function deg(t){return (Math.round(t)||0)+"°"} // "||0" evita "-0°"

function isSnow(c){return (c>=71&&c<=77)||c===85||c===86}
function isStorm(c){return c>=95}
function wetCode(c){return (c>=51&&c<=67)||(c>=71&&c<=86)||c>=95}
function bandOf(t){return t<9?"freddo":t<17?"fresco":t<25?"mite":"caldo"}

function typical(month,lat){
var m=num(month)==null?new Date().getMonth():((Math.floor(month)%12)+12)%12,a=num(lat);
if(a!=null&&a<0)m=(m+6)%12; // emisfero sud: stagioni invertite
return bandOf(MONTHS[m]+(a==null?0:Math.abs(a)>45?-3:Math.abs(a)<41?2:0))}

/* ---------- Rete ---------- */
function fail(code,msg){var e=new Error(msg);e.code=code;return e}

function getJSON(url){
var ctl=typeof AbortController==="function"?new AbortController():null,timer;
var late=new Promise(function(_,no){timer=setTimeout(function(){no(fail("network","Tempo scaduto"));if(ctl)ctl.abort()},TIMEOUT)});
var req=new Promise(function(ok){ok(fetch(url,ctl?{signal:ctl.signal}:undefined))})
.then(function(r){if(!r.ok)throw fail("network","HTTP "+r.status);return r.json()});
return Promise.race([req,late]).then(function(j){clearTimeout(timer);return j},function(e){clearTimeout(timer);
throw e&&e.code==="network"?e:fail("network",e&&e.message||"Rete non disponibile")})}

/* ---------- Data e ora della località (non del telefono) ---------- */
function localNow(f){
var ms=Date.now(),p={};
if(f&&typeof f.tz==="string"&&f.tz)try{
new Intl.DateTimeFormat("en-US",{timeZone:f.tz,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit"})
.formatToParts(new Date(ms)).forEach(function(x){p[x.type]=x.value});
return {date:p.year+"-"+p.month+"-"+p.day,hour:+p.hour%24}}catch(e){}
var off=f?num(f.off):null;
var d=new Date(off!=null?ms+off*1000:ms-new Date(ms).getTimezoneOffset()*60000);
return {date:d.toISOString().slice(0,10),hour:d.getUTCHours()}}

function addDays(date,n){var p=date.split("-");return new Date(Date.UTC(+p[0],+p[1]-1,+p[2]+n)).toISOString().slice(0,10)}

/* ---------- Dalle ore al giorno ----------
   Ora salvata in forma compatta: [ora, temperatura, percepita, codice, probabilità di pioggia]. */
function hWet(h){return h[3]!=null&&wetCode(h[3])||h[4]!=null&&h[4]>=WET_PP}

function hintOf(hs,today){
if(!hs.length)return null;
var i=0,j,wet,snow,storm,sure,what,start,end,last=hs.length-1;
while(i<=last&&!hWet(hs[i]))i++;
if(i<=last){
for(j=i;j<last&&hWet(hs[j+1]);)j++;
wet=hs.slice(i,j+1);start=hs[i][0];end=hs[j][0]+1;
snow=wet.some(function(h){return isSnow(h[3])});storm=wet.some(function(h){return isStorm(h[3])});
sure=wet.some(function(h){return h[3]!=null&&wetCode(h[3])});
what=storm?"Temporale":snow?"Neve":sure?"Pioggia":"Possibile pioggia";
var tip=snow&&!storm?": scarpe impermeabili":": porta l'ombrello";
var toEnd=j===last&&hs[last][0]>=TO;
if(i===0&&toEnd)return what+(today?" fino a sera":" per tutto il giorno")+tip;
if(toEnd||j===last)return (sure&&!storm?(snow?"Nevica":"Piove"):what)+" dalle "+start+tip;
if(i===0&&today)return what+" fino alle "+end+tip;
return what+" tra le "+start+" e le "+end+tip}
var T=function(a,b){return hs.filter(function(h){return h[0]>=a&&h[0]<=b}).map(function(h){return h[1]})};
var max=hi(T(FROM,TO)),eve=lo(T(19,TO)),morn=lo(T(FROM,9)),noon=hi(T(12,17)),feel=hi(hs.map(function(h){return h[2]}));
if(feel!=null&&feel>=33)return "Percepiti fino a "+deg(feel)+": tessuti leggeri e acqua con te";
if(morn!=null&&noon!=null&&noon-morn>=10)return "Al mattino "+deg(morn)+", poi sale a "+deg(noon)+": vestiti a strati";
if(eve!=null&&max-eve>=6&&eve<19)return "La sera scende a "+deg(eve)+": porta uno strato in più";
return null}

// Riassume un giorno; fromHour limita alle ore non ancora passate (solo per oggi).
function dayOf(raw,fromHour,lat){
var today=fromHour!=null,cut=today?Math.max(FROM,fromHour):FROM;
var all=Array.isArray(raw.hours)?raw.hours.filter(function(h){return Array.isArray(h)&&num(h[0])!=null}):[];
var hs=all.filter(function(h){return h[0]>=cut&&h[0]<=TO});
var codes=nums(hs.map(function(h){return h[3]})),wets=codes.filter(wetCode),code=null;
if(wets.length)code=hi(wets);
else if(codes.length){ // il cielo che si vede più a lungo
var n={};codes.forEach(function(c){n[c]=(n[c]||0)+1});
code=codes.reduce(function(a,b){return n[b]>n[a]?b:a})}
if(code==null)code=num(raw.dcode);
var pp=first(hi(hs.map(function(h){return h[4]})),raw.dpp);
var temps=all.map(function(h){return h[1]});
var min=first(raw.min,lo(temps)),max=first(raw.max,hi(temps));
var feels=hs.map(function(h){return first(h[2],h[1])});
// Temperatura "da vestire": percepita, più vicina alla massima che alla minima.
var fx=first(hi(feels),raw.fmax,max,min),fn=first(lo(feels),raw.fmin,min,max);
var dress=fx==null?null:(Math.round(0.6*fx+0.4*fn)||0);
var k=WMO[code]||["🌡","Meteo"];
return {date:raw.date,code:code,icon:k[0],label:k[1],min:min,max:max,dress:dress,
band:dress==null?typical(+raw.date.slice(5,7)-1,lat):bandOf(dress),
rain:code!=null&&wetCode(code)||pp!=null&&pp>=WET_PP,pp:pp,hint:hintOf(hs,today),
hours:all,fmin:num(raw.fmin),fmax:num(raw.fmax),dcode:num(raw.dcode),dpp:num(raw.dpp)}}

function build(j,la,lon,label){
if(!j||typeof j!=="object")throw fail("network","Risposta non valida");
var d=j.daily||{},h=j.hourly||{},c=j.current||{},by={},dates=[];
(Array.isArray(d.time)?d.time:[]).forEach(function(t,i){t=String(t).slice(0,10);
by[t]={date:t,hours:[],dcode:at(d,"weather_code",i),dpp:at(d,"precipitation_probability_max",i),
min:at(d,"temperature_2m_min",i),max:at(d,"temperature_2m_max",i),
fmin:at(d,"apparent_temperature_min",i),fmax:at(d,"apparent_temperature_max",i)};dates.push(t)});
(Array.isArray(h.time)?h.time:[]).forEach(function(t,i){
var day=String(t).slice(0,10),hour=parseInt(String(t).slice(11,13),10);if(isNaN(hour))return;
if(!by[day]){by[day]={date:day,hours:[]};dates.push(day)}
var row=[hour,at(h,"temperature_2m",i),at(h,"apparent_temperature",i),at(h,"weather_code",i),at(h,"precipitation_probability",i)];
if(nums(row).length>1)by[day].hours.push(row)});
var f={v:2,at:Date.now(),la:la,lo:lon,city:label||null,tz:typeof j.timezone==="string"?j.timezone:null,off:num(j.utc_offset_seconds)};
var n=localNow(f);
f.days=dates.filter(function(x){return /^\d{4}-\d\d-\d\d$/.test(x)}).sort().slice(0,2)
.map(function(x){return dayOf(by[x],x===n.date?n.hour:null,la)})
.filter(function(x){return x.dress!=null||x.code!=null});
if(!f.days.length)throw fail("network","Previsioni mancanti");
var cur=by[n.date]&&by[n.date].hours.filter(function(x){return x[0]===n.hour})[0]||[];
f.now=first(c.temperature_2m,cur[1],c.apparent_temperature,cur[2],f.days[0].dress);
f.feel=first(c.apparent_temperature,cur[2],f.now);
return f}

/* ---------- API ---------- */
function byCoords(la,lon,label){
la=la==null||la===""?NaN:+la;lon=lon==null||lon===""?NaN:+lon;
if(!isFinite(la)||!isFinite(lon))return Promise.reject(fail("network","Coordinate non valide"));
la=Math.round(la*1000)/1000;lon=Math.round(lon*1000)/1000;
return getJSON(WX_HOST+"/v1/forecast?latitude="+la.toFixed(3)+"&longitude="+lon.toFixed(3)+
"&current=temperature_2m,apparent_temperature"+
"&hourly=temperature_2m,apparent_temperature,weather_code,precipitation_probability"+
"&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max"+
"&forecast_days=2&timezone=auto"+(WX_KEY?"&apikey="+encodeURIComponent(WX_KEY):""))
.then(function(j){try{return build(j,la,lon,label)}catch(e){throw e.code?e:fail("network","Risposta non valida")}})}

function low(s){return String(s||"").trim().toLowerCase()}

// "Reggio Emilia" oppure "San Marino, Italia": dopo la virgola, regione/provincia/nazione aiutano a scegliere.
function byCity(name){
var parts=String(name==null?"":name).split(","),q=parts[0].trim(),more=parts.slice(1).map(low).filter(Boolean);
if(!q)return Promise.reject(fail("notfound","Città mancante"));
return getJSON(GEO_HOST+"/v1/search?count="+(more.length?10:1)+"&language=it&format=json&name="+encodeURIComponent(q)+
(WX_KEY?"&apikey="+encodeURIComponent(WX_KEY):"")).then(function(j){
var rs=(j&&Array.isArray(j.results)?j.results:[]).filter(function(r){return r&&num(r.latitude)!=null&&num(r.longitude)!=null});
if(!rs.length)throw fail("notfound","Città non trovata");
var g=rs.filter(function(r){var w=[r.admin1,r.admin2,r.admin3,r.country,r.country_code].map(low);
return more.every(function(m){return w.indexOf(m)>-1})})[0]||rs[0],n=String(g.name||q);
return byCoords(g.latitude,g.longitude,n+(g.admin1&&g.admin1!==g.name?" ("+g.admin1+")":""))})}

// Il giorno si sceglie per data; per oggi riassunto e hint tengono conto solo delle ore che restano.
function day(f,i){
try{
if(!f||f.v!==2||!Array.isArray(f.days)||(i!==0&&i!==1))return null;
var n=localNow(f),want=addDays(n.date,i);
var raw=f.days.filter(function(d){return d&&d.date===want})[0];
return raw?dayOf(raw,i===0?n.hour:null,num(f.la)):null}catch(e){return null}}

function age(f){return f&&f.v===2&&num(f.at)!=null?Date.now()-f.at:null}
function isUsable(f){var a=age(f);return a!=null&&a>=-SKEW&&a<USABLE&&!!day(f,0)}
// Dopo mezzanotte manca "domani": si considera da aggiornare anche se è recente.
function isFresh(f){return isUsable(f)&&age(f)<FRESH&&!!day(f,1)}

var Meteo={byCoords:byCoords,byCity:byCity,day:day,isFresh:isFresh,isUsable:isUsable,typical:typical};
root.Meteo=Meteo;
if(typeof module!=="undefined"&&module.exports)module.exports=Meteo;
})(typeof window!=="undefined"?window:globalThis);
