/* Jill – modulo Look: capisce la richiesta e compone il look.
   Puro: niente DOM, rete o localStorage. Nel browser è window.Look, in Node module.exports.
   Niente lookbehind nelle espressioni regolari: sugli iPhone meno recenti bloccherebbe tutto il file. */
(function(root){
"use strict";

var GENDERS=[["m","Uomo"],["f","Donna"]];
var OCCASIONS=[["lav","Lavoro formale"],["vis","Visite clienti"],["col","Colloquio"],["cer","Cerimonia"],["ser","Serata"],
["lib","Tempo libero"],["via","Viaggio"],["spo","Sport"],["fun","Funerale"]];
var TEMPS=[["freddo","❄️ Freddo (sotto 9°)"],["fresco","🍂 Fresco (9–16°)"],["mite","🌤 Mite (17–24°)"],["caldo","☀️ Caldo (25°+)"]];
var TL={freddo:"f",fresco:"r",mite:"m",caldo:"c"};

/* ---------- Palette ----------
   o giacca (o abito), p pantaloni/gonna, t camicia, s scarpe e pelle, a accento; k cappotto, x maglieria (se manca: a),
   j jeans, m metallo dei gioielli, w impermeabili/trench.
   key: ruoli citati nel nome (se nel look mancano, il nome si ricava dai colori veri); occ: occasioni; in: temperature adatte (f freddo, r fresco, m mite, c caldo); g: solo per quel genere. */
var NAVY=["Blu navy","#1f2a44"],NERO=["Nero","#1b1b1d"],BIANCO=["Bianco","#f7f6f2"],MORO=["Testa di moro","#4a3322"],CUOIO=["Cuoio","#7a4b2a"],
SABBIA=["Sabbia","#cdb98f"],ANTRACITE=["Antracite","#3b3f44"],ORO=["Oro","#c9a24b"],ARGENTO=["Argento","#b9bcc0"],
DENIM=["Blu denim","#3d5a8a"],DENIMS=["Denim scuro","#27344f"],CAMMELLO=["Cammello","#b08d5b"],BORDEAUX=["Bordeaux","#6d1f2c"],
NUDE=["Nude","#c79f86"],AVORIO=["Avorio","#f2ead8"],NOTTE=["Blu notte","#23305a"];
var PALETTES=[
{id:"navy-cuoio",key:"o s",n:"Blu navy e cuoio",r:"Blu e marrone sono la coppia più affidabile dell'eleganza italiana: funziona sempre.",occ:"lav col vis",in:"frmc",
 o:NAVY,p:["Grigio medio","#8a8d91"],t:BIANCO,s:CUOIO,a:BORDEAUX,k:CAMMELLO},
{id:"terra-crema",key:"o t",n:"Terra e crema",r:"Tono su tono caldo: sfumature vicine creano un look raffinato senza sforzo.",occ:"vis lib via",in:"frm",
 o:CAMMELLO,p:["Beige","#d8c6a5"],t:["Crema","#f1e7d0"],s:MORO,a:["Verde oliva","#6b6b3a"],x:["Crema","#f1e7d0"],k:MORO,m:ORO},
{id:"antracite-bordeaux",key:"o a",n:"Antracite e bordeaux",r:"Un grigio scuro sobrio con un solo colore profondo: autorevole e moderno.",occ:"lav col ser",in:"frm",
 o:ANTRACITE,p:["Grigio fumo","#5a5f66"],t:BIANCO,s:NERO,a:BORDEAUX,k:NERO,j:DENIMS},
{id:"oliva-senape",key:"o a",n:"Oliva e senape",r:"Verde oliva con un tocco di senape: colori naturali che stanno bene insieme.",occ:"lib via",in:"frm",
 o:["Verde oliva","#5b6236"],p:SABBIA,t:["Panna","#f4ecd8"],s:["Marrone","#5a3d27"],a:["Senape","#c9a227"],m:ORO},
{id:"nero-elegante",key:"o",n:"Nero elegante",r:"Nero con un solo dettaglio luminoso: regola d'oro per la sera.",occ:"ser",in:"frmc",
 o:NERO,p:NERO,t:["Bianco ottico","#ffffff"],s:NERO,a:["Grigio argento","#b4b7bc"],j:NERO,w:NERO},
{id:"azzurro-blu",key:"o t",n:"Azzurro e blu",r:"Due toni dello stesso colore freddo: pulito, fresco e sempre in ordine.",occ:"lav col vis lib via",in:"frmc",
 o:NOTTE,p:["Grigio perla","#b9bcbf"],t:["Azzurro","#a9c6e8"],s:MORO,a:["Bluette","#3f5fa8"],x:["Azzurro","#a9c6e8"],k:NAVY},
{id:"grigio-rosa",key:"o t",n:"Grigio e rosa",r:"Il grigio calma il rosa, il rosa scalda il grigio: gentile ma deciso.",occ:"vis ser",in:"rmc",
 o:["Grigio medio","#85888d"],p:NAVY,t:["Rosa chiaro","#efcfcd"],s:MORO,a:["Prugna","#5d3049"],x:["Rosa chiaro","#efcfcd"],k:NAVY,j:DENIMS},
{id:"sabbia-celeste",key:"o t",n:"Sabbia e celeste",r:"I colori della Riviera: la sabbia scalda, il celeste rinfresca.",occ:"vis lib ser via",in:"mc",
 o:SABBIA,p:NAVY,t:["Celeste","#bcd3e8"],s:CUOIO,a:NAVY,m:ORO,w:NAVY},
{id:"blu-corallo",key:"o a",n:"Blu e corallo",r:"Il blu sa di mare; il corallo è l'unico tocco acceso.",occ:"lib ser via",in:"mc",
 o:["Blu oltremare","#2f4a80"],p:["Ecrù","#e6dcc4"],t:BIANCO,s:CUOIO,a:["Corallo","#d9694f"],m:ORO},
{id:"salvia-terracotta",key:"o a",n:"Salvia e terracotta",r:"Verde polveroso e terra cotta: morbidi, mediterranei, mai banali.",occ:"lib vis via",in:"mc",
 o:["Verde salvia","#87977c"],p:["Ecrù","#e6dcc4"],t:BIANCO,s:CUOIO,a:["Terracotta","#b5563a"],m:ORO},
{id:"tabacco-borgogna",key:"o a",n:"Tabacco e borgogna",r:"Colori d'autunno: il tabacco scalda, il borgogna accende.",occ:"vis lib ser via",in:"fr",
 o:["Tabacco","#7d5838"],p:NAVY,t:["Crema","#f1e7d0"],s:MORO,a:["Borgogna","#722233"],k:NAVY,j:DENIMS,m:ORO},
{id:"bosco-grigio",key:"o",n:"Verde bosco",r:"Un verde profondo al posto del solito blu: caldo, sobrio, con carattere.",occ:"lib ser vis",in:"fr",
 o:["Verde bosco","#2f4a3a"],p:["Grigio scuro","#4c5056"],t:["Panna","#f4ecd8"],s:MORO,a:["Mattone","#8f3f2c"],k:CAMMELLO,j:DENIMS,m:ORO},
{id:"grigio-blu",key:"o p",n:"Grigio chiaro e blu",r:"Il grigio chiaro alleggerisce, il blu dà autorevolezza: ideale alla luce del giorno.",occ:"lav col",in:"mc",
 o:["Grigio chiaro","#adb0b4"],p:NAVY,t:BIANCO,s:CUOIO,a:NAVY},
{id:"lana-azzurro",key:"o t",n:"Grigio lana e azzurro",r:"Grigio e azzurro si illuminano a vicenda: serio, ma mai triste.",occ:"lav col",in:"fr",
 o:["Grigio lana","#6d7177"],p:NAVY,t:["Azzurro chiaro","#c3d7ec"],s:MORO,a:NAVY,x:["Azzurro chiaro","#c3d7ec"],k:NAVY},
{id:"notte-perla",key:"o a",n:"Blu notte e perla",r:"Blu notte dalla testa ai piedi e un tocco perla: più morbido del nero, altrettanto elegante.",occ:"cer ser",in:"frmc",g:"m",
 o:NOTTE,p:NOTTE,t:["Bianco ottico","#ffffff"],s:NERO,a:["Grigio perla","#c4c6c9"],k:NAVY,x:NOTTE,j:DENIMS},
{id:"antracite-vino",key:"o a",n:"Antracite e vino",r:"L'abito grigio scuro è perfetto a ogni cerimonia; il vino lo rende personale.",occ:"cer",in:"frm",g:"m",
 o:ANTRACITE,p:ANTRACITE,t:BIANCO,s:NERO,a:BORDEAUX,k:NERO},
{id:"navy-festa",key:"o a",n:"Blu navy e celeste",r:"L'abito blu è il migliore amico dell'invitato: elegante senza rubare la scena.",occ:"cer",in:"frmc",g:"m",
 o:NAVY,p:NAVY,t:BIANCO,s:MORO,a:["Celeste polvere","#9db6cf"],k:CAMMELLO},
{id:"grigio-festa",key:"o a",n:"Grigio perla e verde",r:"Un abito chiaro per le cerimonie di giorno; il verde scuro porta profondità.",occ:"cer",in:"mc",g:"m",
 o:["Grigio perla","#aeb1b4"],p:["Grigio perla","#aeb1b4"],t:BIANCO,s:MORO,a:["Verde bosco","#2f4a3a"]},
{id:"cipria-tortora",key:"o p",n:"Cipria e tortora",r:"Cipria e tortora accarezzano l'incarnato: romantico, mai lezioso.",occ:"cer ser",in:"rmc",g:"f",
 o:["Rosa cipria","#d6a49b"],p:["Tortora","#8f8378"],t:AVORIO,s:NUDE,a:["Oro rosa","#c58b75"],k:["Tortora","#8f8378"],m:["Oro rosa","#c58b75"],j:DENIMS},
{id:"smeraldo-oro",key:"o a",n:"Smeraldo e oro",r:"Un colore gioiello basta da solo: il resto resta in secondo piano.",occ:"cer ser",in:"frmc",g:"f",
 o:["Verde smeraldo","#17604a"],p:NERO,t:AVORIO,s:NERO,a:ORO,k:NERO,m:ORO,x:["Verde smeraldo","#17604a"],j:NERO},
{id:"polvere-argento",key:"o a",n:"Blu polvere e argento",r:"Un blu gentile, luminoso di giorno e raffinato la sera.",occ:"cer",in:"rmc",g:"f",
 o:["Blu polvere","#7d9abb"],p:NAVY,t:AVORIO,s:ARGENTO,a:ARGENTO,k:NAVY},
{id:"borgogna-cipria",key:"o a",n:"Borgogna e cipria",r:"Il borgogna è il rosso più elegante dell'inverno; il cipria lo addolcisce.",occ:"cer",in:"fr",g:"f",
 o:["Borgogna","#722233"],p:NERO,t:["Cipria chiaro","#ecd3cb"],s:NERO,a:["Rosa cipria","#d6a49b"],k:NERO,m:ORO},
{id:"lutto-nero",key:"o",n:"Nero sobrio",r:"Il nero è la scelta tradizionale: semplice, senza dettagli vistosi.",occ:"fun",in:"frmc",
 o:NERO,p:NERO,t:BIANCO,s:NERO,a:NERO,k:NERO,x:NERO,w:NERO},
{id:"lutto-antracite",key:"o",n:"Antracite discreto",r:"Il grigio molto scuro è rispettoso quanto il nero, solo un poco più morbido.",occ:"fun",in:"frmc",
 o:ANTRACITE,p:ANTRACITE,t:BIANCO,s:NERO,a:NERO,k:NERO,x:ANTRACITE,w:NERO},
{id:"lutto-blu",key:"o",n:"Blu notte raccolto",r:"Un blu scurissimo è composto e rispettoso, adatto quando il nero totale non serve.",occ:"fun",in:"frmc",
 o:["Blu notte","#1c2440"],p:["Blu notte","#1c2440"],t:BIANCO,s:NERO,a:["Blu notte","#1c2440"],k:NERO,x:["Blu notte","#1c2440"],w:NAVY},
{id:"sport-corallo",key:"p t",n:"Nero e corallo",r:"Base nera pratica e un colore acceso che dà energia e ti rende visibile.",occ:"spo",in:"frmc",
 o:["Grigio scuro","#4c5056"],p:NERO,t:["Corallo","#e0705a"],s:NERO,a:["Corallo","#e0705a"],w:["Corallo","#e0705a"]},
{id:"sport-blu",key:"p t",n:"Blu e bianco",r:"Blu e bianco: il classico sportivo, pulito e facile da abbinare.",occ:"spo",in:"frmc",
 o:["Blu royal","#2f55a4"],p:NAVY,t:BIANCO,s:BIANCO,a:["Blu royal","#2f55a4"],w:["Blu royal","#2f55a4"]},
{id:"sport-acqua",key:"t a",n:"Grigio e verde acqua",r:"Grigio neutro e verde acqua: fresco, leggero, rilassante.",occ:"spo",in:"frmc",
 o:["Verde acqua","#4fa79b"],p:ANTRACITE,t:["Grigio chiaro","#c9ccce"],s:["Grigio chiaro","#c9ccce"],a:["Verde acqua","#4fa79b"],w:["Verde acqua","#4fa79b"]},
{id:"sport-lime",key:"p t",n:"Antracite e lime",r:"Il lime si vede da lontano: perfetto se ti alleni presto o verso sera.",occ:"spo",in:"frmc",
 o:ANTRACITE,p:ANTRACITE,t:["Lime","#c6d84a"],s:ANTRACITE,a:["Lime","#c6d84a"],w:["Lime","#c6d84a"]}
];

/* ---------- Capi ----------
   id:[slot, disegno, nome, colore, temperature, pioggia, nota]
   colore: ruolo della palette oppure [nome,hex]; pioggia: "-" solo asciutto, "+" solo se piove, "" sempre. */
var DENIMC=["Denim chiaro","#7f9cc0"],PAGLIA=["Paglia","#dcc48d"],TARTARUGA=["Tartaruga","#5b3a22"],OLI=["Verde militare","#5a6044"];
var I={
/* sopra: camicie, polo, maglie */
"camicia-popeline":["top","shirt","Camicia in popeline","t","frmc",""],
"camicia-filafil":["top","shirt","Camicia fil-à-fil","t","frmc",""],
"camicia-twill":["top","shirt","Camicia in twill","t","frm",""],
"camicia-oxford":["top","shirt","Camicia oxford button-down","t","frm",""],
"camicia-leggera":["top","shirt","Camicia in cotone leggerissimo","t","mc",""],
"camicia-lino":["top","shirt","Camicia di lino","t","mc","-","le pieghe del lino sono parte del suo fascino"],
"camicia-coreana":["top","mandarin","Camicia con collo alla coreana","t","mc",""],
"camicia-flanella":["top","shirt","Camicia in flanella","x","fr",""],
"camicia-cerimonia":["top","shirt","Camicia bianca con collo italiano","t","frmc",""],
"camicia-gemelli":["top","shirt","Camicia bianca con polsi da gemelli","t","frmc",""],
"camicia-spigata":["top","shirt","Camicia bianca in cotone spigato","t","frmc",""],
"polo-pique":["top","polo","Polo in piqué","t","mc",""],
"polo-filo":["top","polo","Polo in filo di cotone","t","mc",""],
"polo-lunga":["top","pololong","Polo a manica lunga","t","rm",""],
"dolcevita":["top","turtle","Dolcevita in lana merino","x","fr",""],
"maglia-girocollo":["top","sweater","Maglia girocollo in lana","x","fr",""],
"maglione-trecce":["top","cable","Maglione a trecce","t","f",""],
"tshirt":["top","tee","T-shirt in cotone","t","mc",""],
"tshirt-taschino":["top","teepocket","T-shirt pesante con taschino","t","mc",""],
"tshirt-righe":["top","stripes","T-shirt a righe","t","mc",""],
"felpa-girocollo":["top","sweater","Felpa girocollo","x","rm",""],
"camicetta-seta":["top","bow","Camicetta in seta","t","rmc","-"],
"camicia-donna":["top","shirt","Camicia in cotone","t","frmc",""],
"blusa-crepe":["top","blouse","Blusa in crêpe","t","frmc",""],
"blusa-fiocco":["top","bow","Blusa con fiocco","t","frm",""],
"blusa-ricamata":["top","blouse","Blusa con ricami tono su tono","t","frm",""],
"blusa-viscosa":["top","blouse","Blusa in viscosa","t","rmc",""],
"maglia-fine":["top","vsweater","Maglia fine con scollo a V","x","fr",""],
"top-crepe":["top","tank","Top smanicato in crêpe","t","mc",""],
"top-raso":["top","tank","Top in raso","t","mc","-"],
"top-maglia":["top","tee","Maglia fine a manica corta","t","mc",""],
/* sotto */
"pantaloni-flanella":["bottom","pants","Pantaloni in flanella di lana","p","fr",""],
"pantaloni-gabardine":["bottom","pants","Pantaloni in gabardine","p","frm",""],
"pantaloni-pince":["bottom","pleat","Pantaloni con le pince","p","frmc",""],
"pantaloni-fresco":["bottom","pants","Pantaloni in fresco di lana","p","rmc",""],
"pantaloni-cotone":["bottom","pants","Pantaloni in cotone leggero","p","mc",""],
"pantaloni-lino":["bottom","wide","Pantaloni di lino","p","mc","-"],
"chino":["bottom","pants","Chino","p","frm",""],
"chino-leggeri":["bottom","cuffed","Chino leggeri","p","mc",""],
"cinque-tasche":["bottom","jeans","Cinque tasche in cotone","p","frmc",""],
"pantaloni-velluto":["bottom","cord","Pantaloni in velluto a coste","p","fr","-"],
"jeans":["bottom","jeans","Jeans dritti","j","frm",""],
"jeans-leggeri":["bottom","jeans","Jeans leggeri","j","mc",""],
"bermuda":["bottom","shorts","Bermuda in cotone","p","c",""],
"pantaloni-viaggio":["bottom","jogger","Pantaloni in cotone stretch","p","frmc","","comodi anche dopo ore seduti"],
"sigaretta":["bottom","slim","Pantaloni a sigaretta","p","frmc",""],
"palazzo":["bottom","wide","Pantaloni palazzo","p","rmc",""],
"dritti-lana":["bottom","pants","Pantaloni dritti in lana","p","fr",""],
"gonna-tubino":["bottom","pencil","Gonna a tubino al ginocchio","p","frmc",""],
"gonna-plisse":["bottom","pleated","Gonna midi plissettata","p","rmc",""],
"gonna-lana":["bottom","skirt","Gonna midi in lana","p","fr",""],
"gonna-cotone":["bottom","skirt","Gonna in cotone","p","mc",""],
"jeans-larghi":["bottom","widejeans","Jeans a gamba larga","j","frm",""],
"abito-pantaloni":["bottom","pants","Pantaloni dell'abito","o","frmc",""],
"abito-pantaloni-pince":["bottom","pleat","Pantaloni dell'abito con le pince","o","frmc",""],
"abito-pantaloni-risvolto":["bottom","cuffed","Pantaloni dell'abito con risvolto","o","frmc",""],
/* abiti da donna */
"tubino":["dress","shift","Tubino al ginocchio","o","frmc",""],
"abito-crepe":["dress","midi","Abito midi in crêpe","o","frmc",""],
"abito-lana":["dress","midilong","Abito in lana leggera","o","fr",""],
"abito-maglia":["dress","knit","Abito in maglia","o","fr",""],
"scamiciato":["dress","shift","Scamiciato con maglia sotto","o","fr",""],
"chemisier":["dress","chemise","Abito chemisier","o","rmc",""],
"abito-portafoglio":["dress","wrap","Abito a portafoglio","o","rmc",""],
"abito-lungo":["dress","long","Abito lungo","o","frmc",""],
"abito-velluto":["dress","midilong","Abito in velluto","o","fr","-"],
"abito-lino":["dress","chemise","Abito di lino","o","mc","-"],
"abito-cotone":["dress","midi","Abito in cotone","o","mc",""],
/* giacche */
"blazer-lana":["jacket","blazer","Blazer in lana","o","fr",""],
"blazer-doppiopetto":["jacket","double","Blazer doppiopetto","o","frm",""],
"blazer-destrutturato":["jacket","blazer","Blazer destrutturato","o","frm",""],
"giacca-lana-fredda":["jacket","blazer","Giacca in lana fredda","o","rmc",""],
"blazer-sfoderato":["jacket","blazer","Blazer sfoderato","o","mc",""],
"giacca-cotone":["jacket","blazer","Giacca in cotone","o","mc",""],
"blazer-lino":["jacket","blazer","Blazer in lino","o","mc","-"],
"blazer-crepe":["jacket","blazer","Blazer in crêpe","o","frmc",""],
"giacchina":["jacket","chanel","Giacchina girocollo","o","frmc",""],
"coprispalle":["jacket","bolero","Coprispalle","o","rmc",""],
"stola":["jacket","shawl","Stola morbida","a","mc","-"],
"cardigan-fine":["jacket","cardigan","Cardigan fine","o","rm",""],
"abito-giacca":["jacket","blazer","Giacca dell'abito monopetto","o","frmc",""],
"abito-giacca-doppiopetto":["jacket","double","Giacca dell'abito doppiopetto","o","frmc",""],
"abito-giacca-gilet":["jacket","waistcoat","Giacca dell'abito con gilet","o","frm",""],
"abito-giacca-leggera":["jacket","blazer","Giacca dell'abito sfoderata","o","mc",""],
"bomber":["jacket","bomber","Bomber leggero","o","rm",""],
"giacca-jeans":["jacket","denim","Giacca di jeans",DENIMC,"rm",""],
"overshirt":["jacket","overshirt","Overshirt in cotone","o","rm",""],
"felpa-zip":["jacket","ziphood","Felpa con zip e cappuccio","o","rm",""],
"giubbotto-pelle":["jacket","biker","Giubbotto in pelle","s","r","-"],
"cardigan":["jacket","cardigan","Cardigan in lana","o","r",""],
/* capispalla */
"cappotto":["outer","coat","Cappotto in lana","k","f","-"],
"cappotto-doppiopetto":["outer","coatdb","Cappotto doppiopetto","k","f","-"],
"cappotto-vestaglia":["outer","wrapcoat","Cappotto a vestaglia","k","f","-"],
"loden":["outer","coat","Loden",["Verde loden","#3f4a3c"],"f","","la lana compatta respinge le gocce"],
"cappotto-impermeabile":["outer","coat","Cappotto impermeabile","w","fr","+"],
"trench-imbottito":["outer","trench","Trench con interno imbottito","w","f",""],
"soprabito":["outer","coat","Soprabito leggero","k","r","-"],
"car-coat":["outer","carcoat","Cappotto corto","k","r","-"],
"trench":["outer","trench","Trench","w","rm",""],
"impermeabile":["outer","mac","Impermeabile","w","rm","+"],
"giacca-impermeabile":["outer","raincoat","Giacca impermeabile leggera","w","rm","+"],
"piumino":["outer","puffer","Piumino","k","f","-"],
"parka":["outer","parka","Parka con cappuccio",OLI,"f",""],
"montgomery":["outer","duffle","Montgomery","k","f","-"],
"giaccone":["outer","parka","Giaccone imbottito impermeabile","w","f",""],
/* scarpe */
"stringate":["shoes","lace","Stringate lisce","s","frmc",""],
"derby":["shoes","lace","Derby in pelle","s","frmc",""],
"fibbia":["shoes","monk","Scarpe con fibbia","s","frmc",""],
"mocassini":["shoes","loafer","Mocassini in pelle","s","rmc",""],
"mocassini-camoscio":["shoes","loafer","Mocassini in camoscio","s","mc","-"],
"chelsea":["shoes","boot","Stivaletti Chelsea","s","fr",""],
"polacchine":["shoes","chukka","Polacchine in camoscio","s","fr","-"],
"scarponcini":["shoes","chukka","Scarponcini in pelle","s","fr",""],
"sneakers-pelle":["shoes","sneaker","Sneakers in pelle",BIANCO,"frmc",""],
"sneakers-tela":["shoes","canvas","Sneakers di tela",BIANCO,"mc","-"],
"sneakers-city":["shoes","runner","Sneakers comode da città",BIANCO,"frmc",""],
"espadrillas":["shoes","espadrille","Espadrillas","o","c","-"],
"decollete":["shoes","pump","Décolleté","s","frmc",""],
"slingback":["shoes","sling","Slingback","s","mc",""],
"ballerine":["shoes","ballet","Ballerine","s","rmc",""],
"tacco-largo":["shoes","block","Scarpe con tacco largo","s","frmc",""],
"mary-jane":["shoes","mary","Mary Jane con cinturino","s","frmc",""],
"stivaletti":["shoes","ankle","Stivaletti con tacco basso","s","fr",""],
"stivali":["shoes","tall","Stivali al ginocchio","s","fr",""],
"sandali-tacco":["shoes","heelsandal","Sandali con tacco","s","mc","-"],
"sandali":["shoes","sandal","Sandali bassi in pelle","s","c","-"],
/* accessori */
"cravatta-seta":["accessory","tie","Cravatta in seta","a","frmc","-"],
"cravatta-lana":["accessory","tie","Cravatta in lana","a","fr",""],
"cravatta-maglia":["accessory","knittie","Cravatta in maglia","a","frmc",""],
"cravatta-scura":["accessory","tie","Cravatta scura tinta unita","a","frmc",""],
"papillon":["accessory","bowtie","Papillon","a","frmc",""],
"fazzoletto":["accessory","square","Fazzoletto da taschino","a","frm",""],
"cintura":["accessory","belt","Cintura in pelle","s","frmc",""],
"orologio":["accessory","watch","Orologio con cinturino in pelle","s","frmc",""],
"sciarpa-lana":["accessory","scarf","Sciarpa di lana","a","fr",""],
"sciarpa-leggera":["accessory","scarf","Sciarpa leggera","a","r",""],
"guanti":["accessory","gloves","Guanti in pelle foderati","s","f",""],
"berretto":["accessory","beanie","Berretto di lana","a","f",""],
"occhiali":["accessory","glasses","Occhiali da sole",TARTARUGA,"mc","-"],
"cappello-paglia":["accessory","strawhat","Cappello di paglia",PAGLIA,"c","-"],
"zaino":["accessory","backpack","Zaino cittadino","a","frmc",""],
"tracolla":["accessory","bag","Borsa a tracolla","a","frmc",""],
"borsa-mano":["accessory","handbag","Borsa a mano strutturata","a","frmc",""],
"foulard":["accessory","foulard","Foulard in seta","a","frmc","-"],
"orecchini":["accessory","earrings","Orecchini discreti","m","frmc",""],
"collana":["accessory","necklace","Collana sottile","m","frmc",""],
"pochette":["accessory","clutch","Pochette","a","frmc",""],
"borsone":["accessory","duffel","Borsone da weekend","a","frmc",""],
/* sport */
"maglia-tecnica":["top","raglan","Maglia tecnica a manica corta","t","mc",""],
"maglia-tecnica-lunga":["top","longtee","Maglia tecnica a manica lunga","t","frm",""],
"canotta-tecnica":["top","tank","Canotta traspirante","t","c",""],
"polo-tecnica":["top","polo","Polo tecnica","t","mc",""],
"maglia-termica":["top","longtee","Maglia termica","t","fr",""],
"mezza-zip":["top","halfzip","Maglia tecnica con mezza zip","t","fr",""],
"pantaloni-allenamento":["bottom","jogger","Pantaloni da allenamento","p","frm",""],
"tight-termici":["bottom","leggings","Tight termici","p","fr",""],
"pantaloni-felpati":["bottom","jogger","Pantaloni felpati","p","fr",""],
"pantaloncini-sport":["bottom","sportshorts","Pantaloncini sportivi","p","mc",""],
"pantaloncini-tight":["bottom","twoinone","Pantaloncini con tight","p","mc",""],
"pantaloncini-running":["bottom","sportshorts","Pantaloncini leggeri da running","p","c",""],
"leggings":["bottom","leggings","Leggings tecnici","p","rmc",""],
"leggings-termici":["bottom","leggings","Leggings termici","p","f",""],
"leggings-78":["bottom","capri","Leggings 7/8","p","rmc",""],
"felpa-tecnica":["jacket","hoodie","Felpa tecnica","o","fr",""],
"pile":["jacket","halfzip","Pile leggero","o","fr",""],
"gilet-tecnico":["jacket","gilet","Gilet tecnico imbottito","o","fr",""],
"softshell":["outer","raincoat","Giacca softshell","w","f","-"],
"giacca-running":["outer","puffer","Giacca sportiva imbottita","w","f","-"],
"giacca-vento":["outer","raincoat","Giacca a vento felpata","w","f","-"],
"scarpe-running":["shoes","runner","Scarpe da running","s","frmc",""],
"scarpe-trail":["shoes","trail","Scarpe da trail con buona presa","s","frmc",""],
"scarpe-training":["shoes","runner","Scarpe da allenamento","s","frmc",""],
"running-impermeabili":["shoes","trail","Scarpe da running impermeabili","s","frm","+"],
"cappellino":["accessory","cap","Cappellino","a","rmc",""],
"fascia":["accessory","band","Fascia tergisudore","a","rmc",""],
"borraccia":["accessory","bottle","Borraccia","a","frmc",""],
"guanti-running":["accessory","gloves","Guanti sportivi","a","fr",""],
"berretto-tecnico":["accessory","beanie","Berretto tecnico","a","fr",""],
"scaldacollo":["accessory","tube","Scaldacollo","a","fr",""],
/* pioggia */
"ombrello-pieghevole":["rain","umbrellashort","Ombrello pieghevole",NERO,"frmc","+"],
"ombrello-lungo":["rain","umbrella","Ombrello lungo automatico",NAVY,"frmc","+"],
"ombrello-antivento":["rain","umbrella","Ombrello antivento",ANTRACITE,"frmc","+"],
"guscio-tecnico":["rain","raincoat","Impermeabile tecnico traspirante","w","frmc","+"],
"giacca-antipioggia":["rain","raincoat","Giacca antipioggia da running","w","frmc","+"],
"mantella-sport":["rain","poncho","Mantella sportiva ripiegabile","w","frmc","+"]
};

/* ---------- Guardaroba per genere e occasione ----------
   Il primo capo adatto è quello "base" (ripiego quando l'utente non ha nulla). "id:ruolo" forza un colore.
   candidates() toglie i capi non adatti a temperatura e pioggia. */
var BLZ="blazer-lana blazer-destrutturato blazer-doppiopetto giacca-lana-fredda blazer-sfoderato giacca-cotone blazer-lino",
COATS="cappotto cappotto-doppiopetto loden cappotto-impermeabile trench-imbottito trench soprabito car-coat impermeabile giacca-impermeabile",
CASJ="bomber giacca-jeans overshirt felpa-zip giubbotto-pelle cardigan",
CASO="piumino parka montgomery giaccone cappotto-impermeabile giacca-impermeabile trench impermeabile",
UMB="ombrello-pieghevole ombrello-lungo ombrello-antivento",
CASB="chino jeans cinque-tasche pantaloni-velluto bermuda chino-leggeri pantaloni-lino jeans-leggeri",
SACC="borraccia cappellino fascia guanti-running berretto-tecnico scaldacollo",
SSHOE="scarpe-running scarpe-training scarpe-trail running-impermeabili",
SHELL="guscio-tecnico giacca-antipioggia mantella-sport",
SJ="felpa-tecnica pile gilet-tecnico",SO="softshell giacca-running giacca-vento",
STOP="maglia-tecnica maglia-tecnica-lunga polo-tecnica canotta-tecnica maglia-termica mezza-zip";
var FJ="blazer-lana blazer-destrutturato giacchina blazer-crepe giacca-lana-fredda blazer-sfoderato giacca-cotone",
FCOATS="cappotto cappotto-vestaglia loden cappotto-impermeabile trench-imbottito trench soprabito car-coat impermeabile giacca-impermeabile",
FCASB="jeans sigaretta gonna-lana jeans-larghi gonna-cotone palazzo bermuda pantaloni-lino jeans-leggeri";
var W={
m:{
lav:{top:"camicia-popeline camicia-filafil camicia-twill camicia-leggera",bottom:"pantaloni-pince pantaloni-flanella pantaloni-gabardine pantaloni-fresco pantaloni-cotone",
 jacket:BLZ,outer:COATS,shoes:"stringate derby fibbia",accessory:"cravatta-seta cravatta-lana cravatta-maglia cintura orologio"},
col:{top:"camicia-popeline camicia-filafil camicia-oxford camicia-leggera",bottom:"pantaloni-pince pantaloni-gabardine pantaloni-flanella pantaloni-fresco pantaloni-cotone",
 jacket:BLZ,outer:COATS,shoes:"derby stringate fibbia",accessory:"cravatta-seta cintura orologio cravatta-maglia"},
vis:{top:"camicia-oxford camicia-popeline maglia-girocollo dolcevita polo-pique camicia-lino camicia-leggera polo-filo",bottom:"chino pantaloni-gabardine pantaloni-pince pantaloni-flanella chino-leggeri pantaloni-cotone",
 jacket:BLZ,outer:COATS,shoes:"derby mocassini fibbia chelsea mocassini-camoscio",accessory:"cintura orologio sciarpa-lana sciarpa-leggera tracolla:s occhiali"},
cer:{top:"camicia-cerimonia camicia-gemelli camicia-spigata",bottom:"abito-pantaloni abito-pantaloni-pince abito-pantaloni-risvolto",
 jacket:"abito-giacca abito-giacca-doppiopetto abito-giacca-gilet abito-giacca-leggera",outer:COATS.replace("loden","loden:k"),shoes:"stringate fibbia derby",accessory:"cravatta-seta papillon fazzoletto cravatta-maglia orologio"},
ser:{top:"camicia-popeline dolcevita camicia-twill camicia-coreana camicia-leggera polo-filo camicia-lino",bottom:"pantaloni-pince pantaloni-flanella pantaloni-gabardine pantaloni-fresco pantaloni-cotone",
 jacket:BLZ,outer:COATS.replace("loden","loden:k"),shoes:"derby chelsea mocassini fibbia mocassini-camoscio",accessory:"orologio cintura fazzoletto sciarpa-lana sciarpa-leggera tracolla:s"},
lib:{top:"maglia-girocollo tshirt camicia-flanella dolcevita maglione-trecce polo-lunga camicia-oxford felpa-girocollo polo-pique tshirt-righe camicia-lino",bottom:CASB,
 jacket:CASJ,outer:CASO,shoes:"sneakers-pelle polacchine scarponcini chelsea mocassini sneakers-city sneakers-tela espadrillas",accessory:"orologio sciarpa-lana berretto guanti sciarpa-leggera cintura occhiali cappello-paglia zaino"},
via:{top:"maglia-girocollo tshirt-taschino dolcevita camicia-flanella polo-lunga felpa-girocollo camicia-oxford polo-pique camicia-leggera",bottom:"pantaloni-viaggio jeans cinque-tasche chino chino-leggeri",
 jacket:"felpa-zip overshirt bomber cardigan giacca-jeans",outer:CASO,shoes:"sneakers-city sneakers-pelle scarponcini mocassini",accessory:"zaino borsone tracolla sciarpa-lana sciarpa-leggera occhiali"},
spo:{top:STOP,bottom:"pantaloni-allenamento pantaloncini-sport tight-termici pantaloni-felpati pantaloncini-tight pantaloncini-running",jacket:SJ,outer:SO,shoes:SSHOE,accessory:SACC},
fun:{top:"camicia-cerimonia camicia-popeline camicia-spigata",bottom:"abito-pantaloni abito-pantaloni-pince abito-pantaloni-risvolto",
 jacket:"abito-giacca abito-giacca-doppiopetto abito-giacca-leggera blazer-lana blazer-destrutturato",outer:COATS.replace("loden","loden:k"),shoes:"stringate derby fibbia",accessory:"cravatta-scura cintura orologio"}},
f:{
lav:{top:"blusa-crepe camicia-donna camicetta-seta maglia-fine blusa-fiocco top-crepe",bottom:"sigaretta gonna-tubino dritti-lana palazzo",dress:"tubino abito-crepe abito-lana chemisier",
 jacket:FJ,outer:FCOATS,shoes:"decollete tacco-largo mary-jane stivaletti ballerine slingback",accessory:"borsa-mano orecchini foulard orologio collana"},
col:{top:"camicia-donna blusa-crepe blusa-fiocco maglia-fine blusa-viscosa",bottom:"sigaretta dritti-lana gonna-tubino palazzo",dress:"tubino abito-crepe abito-lana chemisier",
 jacket:FJ,outer:FCOATS,shoes:"tacco-largo decollete mary-jane ballerine",accessory:"borsa-mano orologio orecchini collana"},
vis:{top:"blusa-crepe camicia-donna maglia-fine dolcevita camicetta-seta blusa-viscosa top-maglia",bottom:"sigaretta gonna-plisse dritti-lana gonna-lana palazzo",dress:"abito-crepe chemisier abito-maglia abito-portafoglio abito-lana",
 jacket:FJ,outer:FCOATS,shoes:"tacco-largo mocassini stivaletti mary-jane ballerine slingback stivali",accessory:"borsa-mano foulard collana orecchini orologio sciarpa-lana"},
cer:{top:"blusa-crepe blusa-ricamata top-crepe camicetta-seta blusa-fiocco blusa-viscosa top-raso",bottom:"palazzo sigaretta gonna-plisse gonna-lana gonna-tubino",dress:"abito-crepe abito-lungo tubino abito-velluto abito-portafoglio",
 jacket:"giacchina coprispalle blazer-crepe blazer-lana stola",outer:FCOATS.replace("loden","loden:k"),shoes:"decollete tacco-largo mary-jane sandali-tacco slingback",accessory:"pochette orecchini collana"},
ser:{top:"blusa-crepe top-raso dolcevita top-crepe camicetta-seta maglia-fine blusa-viscosa",bottom:"sigaretta palazzo gonna-plisse gonna-lana gonna-tubino",dress:"tubino abito-crepe abito-velluto abito-portafoglio abito-maglia abito-lungo",
 jacket:"blazer-lana giacchina blazer-crepe blazer-destrutturato blazer-sfoderato",outer:FCOATS.replace("loden","loden:k"),shoes:"decollete stivaletti tacco-largo mary-jane sandali-tacco slingback",accessory:"pochette orecchini collana foulard"},
lib:{top:"maglia-girocollo tshirt dolcevita maglione-trecce camicia-flanella tshirt-righe camicia-oxford felpa-girocollo blusa-viscosa camicia-lino",bottom:FCASB,dress:"abito-maglia chemisier scamiciato abito-lana abito-portafoglio abito-cotone abito-lino",
 jacket:"giacca-jeans cardigan-fine bomber giubbotto-pelle felpa-zip overshirt",outer:CASO,shoes:"sneakers-pelle stivaletti ballerine mocassini stivali sneakers-city sneakers-tela sandali espadrillas",accessory:"tracolla sciarpa-lana berretto guanti sciarpa-leggera foulard occhiali cappello-paglia orologio zaino"},
via:{top:"maglia-girocollo tshirt-taschino dolcevita camicia-oxford felpa-girocollo camicia-flanella blusa-viscosa top-maglia",bottom:"pantaloni-viaggio jeans palazzo sigaretta jeans-larghi chino-leggeri",
 jacket:"felpa-zip cardigan-fine overshirt giacca-jeans bomber",outer:CASO,shoes:"sneakers-city sneakers-pelle ballerine mocassini scarponcini stivaletti",accessory:"zaino tracolla borsone sciarpa-lana sciarpa-leggera occhiali"},
spo:{top:STOP,bottom:"leggings leggings-termici pantaloni-allenamento leggings-78 pantaloncini-sport pantaloncini-tight pantaloni-felpati",jacket:SJ,outer:SO,shoes:SSHOE,accessory:SACC},
fun:{top:"blusa-crepe:o camicia-donna maglia-fine blusa-viscosa:o top-maglia:o",bottom:"sigaretta gonna-tubino dritti-lana palazzo",dress:"tubino abito-crepe abito-lana chemisier",
 jacket:"blazer-crepe giacchina blazer-lana giacca-lana-fredda cardigan-fine blazer-sfoderato",outer:FCOATS.replace("loden","loden:k"),shoes:"tacco-largo decollete mary-jane ballerine",accessory:"borsa-mano:s orologio orecchini"}}
};
var GROUP={lav:"dress",col:"dress",vis:"dress",cer:"dress",ser:"dress",fun:"dress",lib:"casual",via:"casual",spo:"sport"};

/* ---------- Consigli ---------- */
var TIP={
lav:["Scegli tessuti che non si sgualciscono in auto e in ufficio: arrivi in ordine e ci resti.","Cintura e scarpe dello stesso colore: è il dettaglio che si nota di più."],
vis:["Credibile e rassicurante: scarpe pulite e niente di troppo stretto.","Un solo dettaglio di colore basta: i clienti devono ricordare te, non il vestito."],
col:["Prova tutto la sera prima, anche da seduti: al colloquio devi pensare solo a quello che dici.","Punta su capi in cui ti senti a tuo agio: la sicurezza si vede prima dell'abito."],
cer:["Evita il bianco totale: è riservato agli sposi.","Se conosci il tono dell'invito, seguilo: meglio un filo più elegante che troppo informale."],
ser:["Un solo elemento in evidenza: o il colore, o l'accessorio.","Di sera i colori scuri rendono di più: lascia la luce vicino al viso."],
lib:["Comodo ma curato: capi in ordine e scarpe pulite fanno la differenza.","Un accessorio scelto bene trasforma anche il look più semplice."],
via:["Vestiti a strati: tra treno, aereo e strada la temperatura cambia spesso.","Indossa le scarpe più ingombranti e metti in valigia quelle leggere."],
spo:["Tessuti traspiranti, meglio evitare il cotone: trattiene il sudore.","Le calze contano quanto le scarpe: scegline un paio tecnico, senza cuciture spesse."],
fun:["Pochi capi scuri e semplici: conta esserci, con discrezione.","Meglio evitare colori accesi, stampe e gioielli vistosi."]};
var WT={freddo:"Fa freddo: lana, tessuti pesanti e gola coperta.",fresco:"Vestiti a strati: mattina e sera sono più fresche.",mite:"Giornata facile: bastano tessuti leggeri.",caldo:"Scegli fibre leggere e traspiranti e tagli comodi."};
var WTS={freddo:"Parti con uno strato in meno: dopo dieci minuti ti scaldi.",fresco:"Copriti subito alla fine dell'allenamento: il sudore si raffredda in fretta.",mite:"Temperatura ideale per allenarsi: basta un solo strato.",caldo:"Allenati presto o verso sera, e porta l'acqua con te."};

/* ---------- Composizione ---------- */
function known(list,v,def){return list.some(function(x){return x[0]===v})?v:def}
function mod(n,m){return ((n%m)+m)%m}
function dayOfYear(d){
var m;if(typeof d==="string"&&(m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d)))d=new Date(+m[1],m[2]-1,+m[3]);
else if(d==null)d=new Date();else d=new Date(d);
if(isNaN(d))d=new Date();
return Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(d.getFullYear(),0,0))/864e5)}

// Capi di uno slot adatti a temperatura e pioggia, nell'ordine del guardaroba.
function candidates(g,c,t,rain,slot){
var list=slot==="rain"?(GROUP[c]==="sport"?SHELL:UMB):W[g][c][slot];
if(!list)return [];
return list.split(" ").map(function(e){var p=e.split(":");return {id:p[0],role:p[1],it:I[p[0]]}})
.filter(function(e){return e.it[4].indexOf(TL[t])>-1&&(rain?e.it[5]!=="-":e.it[5]!=="+")})}

// Quali strati servono, senza doppioni.
function layers(c,t,rain){
var gr=GROUP[c],cold=t==="freddo",cool=t==="fresco",hot=t==="caldo",out=[];
if(gr==="dress"){
 if(!hot||c==="lav"||c==="col"||c==="cer"||c==="fun")out.push("jacket");
 if(cold||cool||(t==="mite"&&rain))out.push("outer")}
else if(gr==="casual"){
 if((cool||t==="mite")&&!rain)out.push("jacket"); // con la pioggia la giacca impermeabile prende il suo posto
 if(cold||(rain&&!hot))out.push("outer")}
else{
 if(cold||(cool&&!rain))out.push("jacket");
 if(cold&&!rain)out.push("outer")} // con la pioggia lo strato esterno è l'impermeabile tecnico
return out}

function colorOf(pal,role){
if(typeof role!=="string")return role;
return pal[role]||{k:NAVY,x:pal.a,j:DENIM,m:ARGENTO,w:SABBIA}[role]}

function palettesFor(g,c,t){return PALETTES.filter(function(p){
return p.occ.split(" ").indexOf(c)>-1&&p["in"].indexOf(TL[t])>-1&&(!p.g||p.g===g)})}

var OFF={top:0,bottom:1,dress:0,jacket:2,outer:1,shoes:2,accessory:0,rain:0};
function choose(cands,n,slot,excl){
var L=cands.length;if(!L)return null;
var i=mod(n+Math.floor(n/L)*(OFF[slot]+1)+OFF[slot],L);
for(var k=0;k<L;k++){var e=cands[(i+k)%L];if(!excl[e.id])return {e:e,ok:true}}
return {e:cands[0],ok:false}}

function noteFor(id,slot,o){
var it=I[id],n=[];
if(it[6])n.push(it[6]);
if(slot==="top"&&o.t==="freddo"&&GROUP[o.c]!=="sport"&&/^(shirt|blouse|bow)$/.test(it[1]))n.push("con una maglia leggera di lana sotto");
if(slot==="dress"&&(o.t==="freddo"||o.t==="fresco"))n.push(o.t==="freddo"?"con calze pesanti":"con calze velate");
if(slot==="jacket"&&o.t==="caldo")n.push(id==="stola"||id==="coprispalle"?"utile in chiesa e la sera":o.c==="lav"||o.c==="col"?"sul braccio, per l'aria condizionata":"sul braccio finché non serve");
if(slot==="outer"&&o.rain&&id!=="loden")n.push("ti ripara dalla pioggia");
if(slot==="shoes"&&o.rain&&GROUP[o.c]!=="sport")n.push("meglio con suola in gomma");
if(id==="cintura"&&!o.sneak)n.push("in tinta con le scarpe");
return n.join("; ")}

// Nome e motivo devono dire la verità: se un colore promesso non è su nessun capo, si nominano quelli che ci sono.
function titleOf(pal,pieces){
var has={},seen=[];
pieces.forEach(function(p){if(p.slot!=="rain")has[p.hex]=true});
if(pal.key.split(" ").every(function(k){return has[pal[k][1]]}))return [pal.n,pal.r];
["dress","jacket","top","bottom","outer","shoes"].forEach(function(s){pieces.forEach(function(p){
if(p.slot===s&&seen.indexOf(p.color)<0)seen.push(p.color)})});
var a=seen[0],b=(seen[1]||seen[0]).toLowerCase();
return [a+" e "+b,"Pochi colori che stanno bene insieme: "+a.toLowerCase()+" e "+b+" bastano, senza bisogno di altro."]}

function compose(q){
q=q||{};
var g=known(GENDERS,q.g,"m"),c=known(OCCASIONS,q.c,"vis"),t=known(TEMPS,q.t,"mite"),rain=!!q.rain;
var o={c:c,t:t,rain:rain,sneak:GROUP[c]==="casual"},seed=Math.floor(Number(q.seed))||0,n=seed+dayOfYear(q.date),excl={};
(Array.isArray(q.excluded)?q.excluded:[]).forEach(function(id){excl[id]=true});
var pool=palettesFor(g,c,t),pal=pool[mod(n,pool.length)]; // non dipende da excluded
function cand(slot){return candidates(g,c,t,rain,slot)}
// Donna: a volte un abito intero, più spesso nelle cerimonie. Se non ne ha nessuno, spezzato.
var dresses=cand("dress"),useDress=dresses.length>0&&(c==="cer"?mod(n,3)!==2:mod(n,3)===1)&&dresses.some(function(e){return !excl[e.id]});
var slots=(useDress?["dress"]:["top","bottom"]).concat(layers(c,t,rain),["shoes","accessory"],rain?["rain"]:[]);
var pieces=[];
slots.forEach(function(slot){
var r=choose(cand(slot),n,slot,excl);if(!r)return;
var id=r.e.id,it=r.e.it,role=r.e.role||it[3];
if(useDress&&slot==="jacket"&&role==="o")role="p"; // sull'abito la giacca stacca di colore
if(slot==="bottom"&&role==="p"&&GROUP[c]!=="sport"&&slots.indexOf("jacket")<0)role="o"; // senza giacca il colore guida va sotto
var col=colorOf(pal,role),note=noteFor(id,slot,o);
if(!r.ok)note=(note?note+"; ":"")+"un capo base che vale la pena avere";
pieces.push({id:id,slot:slot,name:it[2],color:col[0],hex:col[1],note:note,replaceable:r.ok})});
function hue(slot,def){var p=pieces.filter(function(x){return x.slot===slot})[0];return p?[p.color,p.hex]:def}
var title=titleOf(pal,pieces);
var palette={id:pal.id,name:title[0],reason:title[1],colors:{o:hue("dress",hue("jacket",hue("outer",pal.o))),p:hue("bottom",useDress?hue("jacket",pal.p):pal.p),t:hue("top",pal.t),s:hue("shoes",pal.s),a:hue("accessory",pal.a)}};
var tips=[TIP[c][mod(n,TIP[c].length)],(c==="spo"?WTS:WT)[t]];
if(rain)tips.push(c==="spo"?"Sul bagnato scegli scarpe con buona presa e cambiati appena finisci.":"Fuori è bagnato: scarpe chiuse, niente camoscio né tessuti delicati.");
var occ=OCCASIONS.filter(function(x){return x[0]===c})[0][1];
return {palette:palette,pieces:pieces,tips:tips,svg:draw(pieces),
text:"Il look di Jill – "+occ+" ("+t+(rain?", pioggia":"")+")\n"+title[0]+"\n"+
pieces.map(function(p){return "• "+p.name+" – "+p.color.toLowerCase()}).join("\n")+"\n"+tips[0]}}

/* ---------- Illustrazione ----------
   Ogni disegno è centrato su x=0. Il fondo color carta è dentro l'SVG: così capi bianchi e neri si leggono
   sia sul tema chiaro sia su quello scuro. */
var PANEL="#f3eadd",VW=360,VH=350;
function mix(a,b,k){var x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),r="#";
[16,8,0].forEach(function(s){var v=Math.round(((x>>s)&255)*(1-k)+((y>>s)&255)*k);r+=(v<16?"0":"")+v.toString(16)});return r}
function lum(h){var x=parseInt(h.slice(1),16);return (.3*(x>>16)+.59*((x>>8)&255)+.11*(x&255))/255}
// Contorno simmetrico: punti del lato destro dall'alto al basso; [x,y] linea, [cx,cy,x,y] curva.
function sym(a){
var d="M"+a[0].join(" "),i,s,e;
for(i=1;i<a.length;i++)d+=(a[i].length===4?"Q":"L")+a[i].join(" ");
for(i=a.length-1;i>0;i--){s=a[i];e=a[i-1].slice(-2);d+=(s.length===4?"Q"+(-s[0])+" "+s[1]+" ":"L")+(-e[0])+" "+e[1]}
return d+"Z"}
function pen(hex){
var dark=lum(hex)<.3,ln=dark?mix(hex,"#ffffff",.34):mix(hex,"#2a1a10",.5),shade=dark?mix(hex,"#000000",.4):mix(hex,"#2a1a10",.2);
var api={hex:hex,ln:ln,shade:shade,lite:mix(hex,"#ffffff",dark?.12:.4),
p:function(d,f,x){return '<path d="'+d+'" fill="'+(f||hex)+'" stroke="'+ln+'" stroke-width="1.3" stroke-linejoin="round"'+(x||"")+'/>'},
l:function(d,w,x){return '<path d="'+d+'" fill="none" stroke="'+ln+'" stroke-width="'+(w||.9)+'" stroke-linecap="round" stroke-linejoin="round"'+(x||"")+'/>'},
s:function(d,w){return api.l(d,w||.8,' stroke-dasharray="2 2"')},
c:function(x,y,r,f){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(f||ln)+'"/>'},
// contorno con ombra morbida sul fondo
b:function(d,f){return '<path d="'+d+'" transform="translate(2 3)" fill="#5b4430" opacity=".2"/>'+api.p(d,f)}};
return api}
function two(k,d1,d2,f){return k.p(d1,f)+k.p(d2,f)}
var LONG=[[14,0],[39,8],[58,92],[46,96],[31,40]],SHORT=[[14,0],[38,8],[56,38],[42,46],[31,34]];
function torso(sl,neck,hem,w){w=w||33;return sym([[0,neck]].concat(sl,[[w,hem-3],[0,hem+2,0,hem]]))}
function buttons(k,y0,y1,step,x){var s="";for(var y=y0;y<=y1;y+=step)s+=k.c(x||0,y,1.5);return s}
function cuffs(k){return k.l("M44.5 87L56 83M-44.5 87L-56 83")}
function collar(k){return k.p("M-12 -3Q0 3 12 -3L12 4L0 14L-12 4Z",k.shade)+two(k,"M0 14L12 -4L20 7L9 21Z","M0 14L-12 -4L-20 7L-9 21Z",k.lite)}
function crew(k){return k.p("M-14 0Q0 18 14 0L18 1.5Q0 26 -18 1.5Z",k.lite)}
function rib(k,y,w){var s="M-"+w+" "+y+"L"+w+" "+y;for(var x=-w+5;x<w;x+=6)s+="M"+x+" "+(y+2)+"L"+x+" "+(y+8);return k.l(s,.8)}
function hood(k){return k.b("M-20 6Q-24 -20 0 -21Q24 -20 20 6L0 20Z")+k.p("M-12 4Q-14 -13 0 -13Q14 -13 12 4L0 14Z",k.shade)}
function zip(k,a,b){return k.l("M0 "+a+"L0 "+b,1.6)}
function lapels(k,y,w){return k.p("M-12 -2Q0 3 12 -2L0 "+y+"Z",k.shade)+two(k,"M12 -4L"+w+" 9L"+(w+3)+" 22L"+(w-3)+" 25L0 "+(y+4)+"Z","M-12 -4L-"+w+" 9L-"+(w+3)+" 22L-"+(w-3)+" 25L0 "+(y+4)+"Z",k.lite)}
var JK=[[13,0],[42,9],[60,100],[45,104],[34,42]];
function blazerBase(k){return k.b(torso(JK,8,118,38))}
function flaps(k,y,x){x=x||12;return k.l("M"+x+" "+y+"L"+(x+18)+" "+(y-2)+"L"+(x+18)+" "+(y+4)+"L"+x+" "+(y+6)+"ZM-"+x+" "+y+"L-"+(x+18)+" "+(y-2)+"L-"+(x+18)+" "+(y+4)+"L-"+x+" "+(y+6)+"Z")}
function coatBase(k,h){return k.b(sym([[0,8],[13,0],[43,9],[59,106],[45,110],[35,46],[33,74],[42,h-3],[0,h+3,0,h]]))}
function pants(k,o){o=o||{};var a=o.a||27,i=o.i||9,h=o.h||132,w=26;
return k.b(sym([[0,0],[w,0],[31,28],[a,h],[i,h],[1,36],[0,36]]))+k.l("M-26 8L26 8M0 8L0 34")+k.l("M23 9L29 22M-23 9L-29 22")}
function legs(d,h){d=d||18;h=h||128;return "M"+d+" 26L"+d+" "+h+"M-"+d+" 26L-"+d+" "+h}
function jeansOf(k,o){return pants(k,o)+k.p("M-26 0L26 0L26.5 8L-26.5 8Z")+k.s("M4 9Q5 26 0 30")+k.l("M10 9Q12 19 28 19M-10 9Q-12 19 -28 19M-14 0L-14 8M14 0L14 8")+k.c(0,4,1.8)}
function dress(k,o){o=o||{};var h=o.h||168,sw=o.w||44,sl=o.sl||[[14,0],[27,4],[24,34]];
return k.b(sym([[0,o.neck||14]].concat(sl,[[21,62],[sw-8,h*.7,sw,h],[0,h+6,0,h+3]])))}
var DR={
shirt:function(k){return k.b(torso(LONG,8,110))+k.l("M0 14L0 110")+buttons(k,28,104,15,3)+collar(k)+cuffs(k)},
mandarin:function(k){return k.b(torso(LONG,8,110))+k.l("M0 10L0 110")+buttons(k,24,104,16,3)+k.p("M-14 0Q0 8 14 0L13 -6Q8 -2 0 8Q-8 -2 -13 -6Z",k.lite)+cuffs(k)},
polo:function(k){return k.b(torso(SHORT,8,104))+k.l("M-4 12L-4 40L4 40L4 12")+buttons(k,22,36,7)+collar(k)+k.l("M40 41L53 34M-40 41L-53 34")},
pololong:function(k){return k.b(torso(LONG,8,106))+k.l("M-4 12L-4 40L4 40L4 12")+buttons(k,22,36,7)+collar(k)+cuffs(k)},
tee:function(k){return k.b(torso(SHORT,9,104))+crew(k)+k.s("M41 42L54 35M-41 42L-54 35M-32 99L32 99")},
teepocket:function(k){return DR.tee(k)+k.l("M9 34L23 34L23 48L16 52L9 48Z")},
stripes:function(k){var s="";for(var y=34;y<98;y+=11)s+="M-31 "+y+"L31 "+y;return k.b(torso(SHORT,9,104))+'<path d="'+s+'" stroke="#2c3d66" stroke-width="3.4" fill="none"/>'+crew(k)},
raglan:function(k){return k.b(torso(SHORT,9,104))+two(k,"M18 2L38 8L56 38L42 46L31 34Z","M-18 2L-38 8L-56 38L-42 46L-31 34Z",k.shade)+crew(k)},
longtee:function(k){return k.b(torso(LONG,9,106))+crew(k)+cuffs(k)+k.l("M18 2L31 40M-18 2L-31 40")},
tank:function(k){return k.b(sym([[0,22],[10,18,12,0],[21,0],[21,24,31,34],[33,98],[0,102,0,101]]))+k.s("M-31 95L31 95")},
sweater:function(k){return k.b(torso(LONG,9,106))+crew(k)+rib(k,96,32)+cuffs(k)},
cable:function(k){var s="";[-16,0,16].forEach(function(x){for(var y=26;y<90;y+=12)s+="M"+(x-3)+" "+y+"Q"+(x+7)+" "+(y+6)+" "+(x-3)+" "+(y+12)+"M"+(x+3)+" "+y+"Q"+(x-7)+" "+(y+6)+" "+(x+3)+" "+(y+12)});return DR.sweater(k)+k.l(s)},
vsweater:function(k){return k.b(torso(LONG,30,106))+two(k,"M14 0L18 1.5L0 36L0 30Z","M-14 0L-18 1.5L0 36L0 30Z",k.lite)+rib(k,96,32)+cuffs(k)},
turtle:function(k){return k.b(torso(LONG,5,106))+k.p("M-13 4L-12 -15Q0 -11 12 -15L13 4Q0 12 -13 4Z",k.lite)+k.l("M-12.5 -5Q0 1 12.5 -5")+rib(k,96,32)+cuffs(k)},
halfzip:function(k){return k.b(torso(LONG,5,106))+k.p("M-13 4L-12 -11Q0 -7 12 -11L13 4Q0 10 -13 4Z",k.lite)+zip(k,-8,42)+k.l("M18 3L31 40M-18 3L-31 40")+cuffs(k)+k.l("M-32 99L32 99")},
hoodie:function(k){return k.b(torso(LONG,9,106))+hood(k)+k.l("M-6 14L-7 34M6 14L7 34",1.5)+k.l("M-14 66L14 66L22 88L-22 88Z")+rib(k,96,32)+cuffs(k)},
ziphood:function(k){return k.b(torso(LONG,9,108,34))+hood(k)+zip(k,16,107)+k.l("M8 66L16 66L24 88L4 88M-8 66L-16 66L-24 88L-4 88")+rib(k,98,33)+cuffs(k)},
blouse:function(k){return k.b(torso([[15,0],[38,8],[50,40,60,86],[44,94],[31,40]],32,106,35))+k.p("M-15 0L0 32L15 0L19 2L0 40L-19 2Z",k.lite)+k.p("M44 94L60 86L61 92L46 100Z")+k.p("M-44 94L-60 86L-61 92L-46 100Z")+k.l("M-14 50Q-18 80 -16 102M14 50Q18 80 16 102M0 40L0 106",.7)},
bow:function(k){return k.b(torso([[13,0],[38,8],[50,40,60,86],[44,94],[31,40]],8,106,35))+k.l("M0 20L0 106")+cuffs(k)+k.p("M-13 -4Q0 4 13 -4L13 3Q0 13 -13 3Z",k.lite)+k.p("M2 14L12 48L4 50L0 18L-4 50L-12 46L-2 14Z",k.lite)+two(k,"M0 13Q14 0 20 9Q20 22 0 13Z","M0 13Q-14 0 -20 9Q-20 22 0 13Z",k.lite)+k.p("M-4 9L4 9L4 17L-4 17Z",k.lite)},
pants:function(k){return pants(k)+k.l(legs(),.7)},
pleat:function(k){return pants(k,{a:29,i:8})+k.l(legs(18)+"M12 8L16 26M-12 8L-16 26M8 8L11 22M-8 8L-11 22",.8)},
cuffed:function(k){return pants(k,{a:27,h:128})+k.p("M8 121L28 121L28 129L8 129Z",k.lite)+k.p("M-8 121L-28 121L-28 129L-8 129Z",k.lite)+k.l(legs(18,118),.6)},
slim:function(k){return pants(k,{a:23,i:10,h:122})+k.l(legs(17,118),.6)},
wide:function(k){return pants(k,{a:40,i:4,h:134})+k.l("M15 9L23 130M-15 9L-23 130M10 40L13 130M-10 40L-13 130",.7)},
cord:function(k){return pants(k)+k.l("M14 30L15 128M19 26L20 128M24 30L24 128M9 45L11 128M-14 30L-15 128M-19 26L-20 128M-24 30L-24 128M-9 45L-11 128",.7)},
jeans:function(k){return jeansOf(k)+k.s("M9 127L26 127M-9 127L-26 127")},
widejeans:function(k){return jeansOf(k,{a:39,i:4,h:134})+k.s("M5 129L38 129M-5 129L-38 129")},
jogger:function(k){return pants(k,{a:22,i:11,h:120})+k.p("M10 118L23 118L22 129L12 129Z",k.lite)+k.p("M-10 118L-23 118L-22 129L-12 129Z",k.lite)+k.l("M-3 6L-5 24M3 6L5 24",1.3)},
leggings:function(k){return k.b(sym([[0,0],[22,0],[27,28],[17,128],[8,128],[1,38],[0,38]]))+k.l("M-23 10L23 10M22 20Q14 60 15 126M-22 20Q-14 60 -15 126")},
capri:function(k){return k.b(sym([[0,0],[22,0],[27,28],[18,104],[8,104],[1,38],[0,38]]))+k.l("M-23 10L23 10M22 20Q14 60 15 102M-22 20Q-14 60 -15 102")},
shorts:function(k){return pants(k,{a:34,i:4,h:72})+k.p("M4 65L34 65L34 73L4 73Z",k.lite)+k.p("M-4 65L-34 65L-34 73L-4 73Z",k.lite)},
sportshorts:function(k){return pants(k,{a:38,i:3,h:58})+k.l("M-3 6L-5 20M3 6L5 20",1.3)+k.l("M27 10L33 57M-27 10L-33 57",2)},
twoinone:function(k){return two(k,"M7 40L28 40L25 86L8 86Z","M-7 40L-28 40L-25 86L-8 86Z",k.shade)+DR.sportshorts(k)},
skirt:function(k){return k.b(sym([[0,0],[23,0],[30,30,42,92],[0,102,0,98]]))+k.l("M-23.5 8L23.5 8M12 12Q16 50 20 93M-12 12Q-16 50 -20 93M0 12L0 96",.8)},
pencil:function(k){return k.b(sym([[0,0],[23,0],[33,30,27,86],[0,88]]))+k.l("M-23.5 8L23.5 8M10 9L12 24M-10 9L-12 24M0 66L0 87")},
pleated:function(k){var s="M-23.5 8L23.5 8";for(var i=-4;i<=4;i++)s+="M"+i*5+" 8L"+i*10+" 100";return k.b(sym([[0,0],[23,0],[47,98],[0,108,0,104]]))+k.l(s,.8)},
shift:function(k){return dress(k,{w:29,h:146,neck:12})+k.l("M-11 34L-13 60M11 34L13 60M0 128L0 148")},
midilong:function(k){return DR.midi(k,[[15,0],[37,8],[56,88],[45,92],[26,40]])+cuffs(k)},
midi:function(k,sl){return dress(k,{neck:20,sl:sl||[[15,0],[36,8],[45,34],[33,39],[25,32]]})+k.l("M-21 62Q0 68 21 62M-10 70Q-16 120 -20 170M10 70Q16 120 20 170M0 72L0 172",.8)},
knit:function(k){return dress(k,{w:32,h:158,neck:5,sl:[[14,0],[36,8],[54,88],[43,92],[27,40]]})+k.p("M-13 4L-12 -13Q0 -9 12 -13L13 4Q0 12 -13 4Z",k.lite)+k.l("M-12 30L-14 152M0 30L0 154M12 30L14 152",.7)+k.l("M42 86L53 82M-42 86L-53 82M-30 152L30 152")},
chemise:function(k){return dress(k,{neck:10,h:158,sl:[[14,0],[37,8],[50,46],[38,51],[26,38]]})+k.l("M0 14L0 160")+buttons(k,26,150,14,3)+collar(k)+k.p("M-22 60L22 60L22 67L-22 67Z",k.shade)},
wrap:function(k){return dress(k,{neck:40,sl:[[14,0],[37,8],[52,66],[40,71],[26,40]]})+k.l("M14 0L-12 60M-14 0L0 34M-12 66Q14 110 16 171")+k.p("M-22 60L21 58L21 66L-22 67Z",k.lite)+k.p("M-14 64L-24 94L-17 96L-10 66L-6 92L0 90Z",k.lite)},
long:function(k){return dress(k,{neck:26,h:206,w:50,sl:[[14,0],[20,1],[25,34]]})+k.l("M-21 62Q0 68 21 62M-8 70Q-20 140 -26 206M8 70Q20 140 26 206M0 72L-3 208",.8)},
blazer:function(k){return blazerBase(k)+lapels(k,56,21)+k.l("M0 60Q1 100 -3 118")+buttons(k,68,82,14,4)+flaps(k,82,13)+k.l("M18 39L29 37",1.6)},
double:function(k){return blazerBase(k)+lapels(k,60,24)+k.l("M4 62L6 117")+buttons(k,70,98,14,10)+buttons(k,70,98,14,-8)+flaps(k,90,17)},
waistcoat:function(k){return blazerBase(k)+k.p("M-12 -2L12 -2L16 60L6 104L0 98L-6 104L-16 60Z",k.shade)+k.p("M-10 0L0 34L10 0Z","#f7f6f2")+buttons(k,44,92,12)+two(k,"M12 -4L22 9L25 22L19 25L12 66L9 20Z","M-12 -4L-22 9L-25 22L-19 25L-12 66L-9 20Z",k.lite)+flaps(k,86,17)},
chanel:function(k){return k.b(torso([[13,0],[40,8],[56,88],[44,92],[32,40]],10,92,35))+k.p("M-13 0Q0 20 13 0L18 2Q0 28 -18 2Z",k.lite)+k.l("M0 18L0 92M-3 18L-3 92")+buttons(k,28,84,14,4)+k.l("M12 40L26 40L26 52L12 52ZM-12 40L-26 40L-26 52L-12 52ZM13 66L28 66L28 80L13 80ZM-13 66L-28 66L-28 80L-13 80Z")},
bolero:function(k){return k.b("M-10 0L-38 8L-52 60L-40 65L-31 36L-30 58Q-12 62 -6 40Q-3 18 -10 0Z")+k.b("M10 0L38 8L52 60L40 65L31 36L30 58Q12 62 6 40Q3 18 10 0Z")+k.l("M-10 0Q0 6 10 0")},
shawl:function(k){return k.b("M-14 0Q0 12 14 0Q46 8 52 60L46 112L30 108L24 56Q8 40 0 34Q-8 40 -24 56L-30 108L-46 112L-52 60Q-46 8 -14 0Z")+k.l("M-18 8Q-38 26 -38 108M18 8Q38 26 38 108M-8 10Q0 20 8 10",.8)+k.l("M-44 112L-45 119M-39 111L-39 118M-33 110L-33 117M44 112L45 119M39 111L39 118M33 110L33 117")},
cardigan:function(k){return k.b(torso(LONG,40,110,35))+k.p("M-14 0L-3 44L-3 109L3 109L3 44L14 0L18 1L7 46L7 110L-7 110L-7 46L-18 1Z",k.lite)+buttons(k,54,100,15)+k.l("M14 74L29 74L29 92L14 92ZM-14 74L-29 74L-29 92L-14 92Z")+cuffs(k)},
bomber:function(k){return k.b(torso([[14,0],[41,8],[60,86],[45,92],[33,42]],8,98,36))+k.p("M-14 1Q0 12 14 1L13 -7Q0 1 -13 -7Z",k.lite)+zip(k,4,98)+rib(k,89,34)+cuffs(k)+k.l("M14 56L24 72M-14 56L-24 72",1.5)},
denim:function(k){return k.b(torso(LONG,8,98,33))+collar(k)+k.l("M0 14L0 98M-32 34L32 34M10 34L7 90M22 34L16 90M-10 34L-7 90M-22 34L-16 90")+k.l("M10 34L24 34L24 44L17 48L10 44ZM-10 34L-24 34L-24 44L-17 48L-10 44Z")+buttons(k,24,94,14,3)+k.l("M-33 90L33 90")+cuffs(k)},
overshirt:function(k){return k.b(torso(JK,8,112,36))+k.l("M0 14L0 112")+buttons(k,28,106,15,3)+collar(k)+k.p("M9 36L26 36L26 56L9 56Z",k.lite)+k.p("M-9 36L-26 36L-26 56L-9 56Z",k.lite)+k.l("M9 42L26 42M-9 42L-26 42")},
biker:function(k){return k.b(torso([[14,0],[41,8],[58,88],[45,93],[33,42]],8,96,34))+lapels(k,34,20)+k.l("M-2 38L-10 96M16 56L28 48M14 76L28 68M-16 62L-27 54",1.6)+k.l("M-34 88L34 88")+cuffs(k)},
gilet:function(k){return k.b(sym([[0,2],[13,-8],[30,5],[29,24,35,38],[36,102],[0,104]]))+zip(k,0,104)+k.l("M-29 24Q0 30 29 24M-35 44Q0 50 35 44M-35 64Q0 70 35 64M-36 84Q0 90 36 84M-14 0Q0 8 14 0")},
coat:function(k){return coatBase(k,186)+lapels(k,62,22)+k.l("M0 66L0 187")+buttons(k,76,124,24,5)+flaps(k,108,15)},
carcoat:function(k){return coatBase(k,142)+collar(k)+k.l("M0 14L0 143")+buttons(k,34,124,22,5)+flaps(k,96,15)},
coatdb:function(k){return coatBase(k,186)+lapels(k,62,26)+k.l("M5 66L8 187")+buttons(k,74,118,22,12)+buttons(k,74,118,22,-8)+flaps(k,112,18)},
wrapcoat:function(k){return coatBase(k,190)+lapels(k,78,24)+k.l("M4 92L10 190")+k.p("M-34 80L34 80L34 90L-34 90Z",k.shade)+k.p("M-2 84L-12 128L-4 130L2 92L8 124L15 122L5 82Z",k.shade)},
trench:function(k){return coatBase(k,176)+lapels(k,52,25)+k.l("M4 56L6 177")+k.l("M22 25Q30 34 31 46M-22 25Q-30 34 -31 46M37 10L47 13M-37 10L-47 13",1.2)+buttons(k,60,72,12,12)+buttons(k,60,72,12,-10)+buttons(k,104,130,24,13)+buttons(k,104,130,24,-9)+k.p("M-34 78L34 78L35 88L-35 88Z",k.shade)+k.p("M-7 75L7 75L7 91L-7 91Z","none")+k.l("M46 94L58 90M-46 94L-58 90",1.6)},
mac:function(k){return coatBase(k,166)+collar(k)+k.l("M6 16L6 167")+k.s("M-38 160L38 160")+k.l("M15 96L25 116M-15 96L-25 116",1.8)+k.l("M46 94L58 90M-46 94L-58 90",1.6)},
raincoat:function(k){return k.b(torso(JK,9,124,38))+hood(k)+zip(k,16,124)+k.l("M14 74L26 94M-14 74L-26 94",1.8)+k.l("M-36 30Q0 40 36 30")+k.s("M-37 118L37 118")+k.l("M46 94L58 90M-46 94L-58 90",1.6)},
parka:function(k){return coatBase(k,150)+k.b("M-22 8Q-27 -20 0 -22Q27 -20 22 8L0 22Z",k.lite)+k.p("M-13 5Q-15 -13 0 -13Q15 -13 13 5L0 15Z",k.shade)+zip(k,16,151)+k.l("M-6 20L-6 151M-34 78L34 78")+buttons(k,34,140,21,-3)+k.p("M12 92L30 92L32 118L12 118Z",k.lite)+k.p("M-12 92L-30 92L-32 118L-12 118Z",k.lite)+k.l("M12 99L31 99M-12 99L-31 99")},
duffle:function(k){var s="";[42,66,90].forEach(function(y){s+=k.l("M-15 "+y+"L15 "+y,1.4)+'<rect x="-7" y="'+(y-2.5)+'" width="14" height="5" rx="2.5" fill="#d9b98a" stroke="#5a3d27" stroke-width=".8"/>'});return coatBase(k,152)+hood(k)+k.l("M0 18L0 153")+s+flaps(k,112,14)},
puffer:function(k){var s="";for(var y=26;y<118;y+=17)s+="M-36 "+y+"Q0 "+(y+8)+" 36 "+y;return k.b(torso([[14,-2],[44,8],[64,92],[46,98],[35,44]],6,120,40))+k.l(s+"M42 26L52 24M44 44L56 42M46 62L58 60M47 80L61 77M-42 26L-52 24M-44 44L-56 42M-46 62L-58 60M-47 80L-61 77")+k.p("M-16 4L-15 -12Q0 -6 15 -12L16 4Q0 13 -16 4Z",k.lite)+zip(k,-6,120)},
poncho:function(k){return k.b("M0 8L14 0Q44 14 58 108Q0 124 -58 108Q-44 14 -14 0Z")+hood(k)+k.l("M0 18L0 116M-30 40Q-36 76 -38 112M30 40Q36 76 38 112")},
umbrella:function(k){return k.b("M0 -34Q38 -30 44 6Q36 0 29 6Q22 0 15 6Q7 0 0 6Q-7 0 -15 6Q-22 0 -29 6Q-36 0 -44 6Q-38 -30 0 -34Z")+k.l("M0 -34Q14 -18 15 6M0 -34Q-14 -18 -15 6M0 -34L0 -40")+'<path d="M0 6L0 34Q0 42 7 42Q13 42 13 35" fill="none" stroke="#6b4a2e" stroke-width="3" stroke-linecap="round"/>'},
umbrellashort:function(k){return '<g transform="rotate(28)">'+k.b("M-9 -26L9 -26L11 24L0 30L-11 24Z")+k.l("M-3 -26L-4 27M4 -26L5 27")+k.p("M-10 -6L10 -6L10.4 1L-10.4 1Z",k.lite)+'<rect x="-5" y="-42" width="10" height="16" rx="4" fill="#6b4a2e" stroke="#3b2717"/></g>'},
/* accessori: riquadro circa 80x80 centrato su 0,0 */
tie:function(k){return k.b("M-8 -40L8 -40L5 -27L11 24L0 40L-11 24L-5 -27Z")+k.p("M-8 -40L8 -40L5 -27L-5 -27Z",k.lite)},
knittie:function(k){return k.b("M-7 -40L7 -40L5 -28L8 38L-8 38L-5 -28Z")+k.p("M-7 -40L7 -40L5 -28L-5 -28Z",k.lite)+k.l("M-6 -16L6 -16M-6 -4L6 -4M-7 8L7 8M-7 20L7 20M-7 32L7 32",1.4)},
bowtie:function(k){return k.b("M0 0Q-20 -20 -36 -16L-36 16Q-20 20 0 0Z")+k.b("M0 0Q20 -20 36 -16L36 16Q20 20 0 0Z")+k.p("M-6 -8L6 -8L6 8L-6 8Z",k.lite)+k.l("M-8 0L-24 -4M8 0L24 -4M-8 3L-22 6M8 3L22 6")},
square:function(k){return k.b("M-24 30L-26 -6L-12 -30L-4 -10L6 -34L12 -10L26 -22L24 30Z")+k.l("M-12 -28L-8 28M6 -32L2 28M24 -20L12 28")+k.p("M-28 8L28 8L28 32L-28 32Z",k.shade)},
belt:function(k){return '<ellipse cx="2" cy="4" rx="32" ry="24" fill="none" stroke="#5b4430" opacity=".2" stroke-width="11"/><ellipse rx="32" ry="24" fill="none" stroke="'+k.ln+'" stroke-width="11.5"/><ellipse rx="32" ry="24" fill="none" stroke="'+k.hex+'" stroke-width="9"/><rect x="-10" y="15" width="20" height="18" rx="3" fill="none" stroke="#6b5a35" stroke-width="5"/><rect x="-10" y="15" width="20" height="18" rx="3" fill="none" stroke="#d6bd80" stroke-width="3"/><path d="M0 24L11 24" stroke="#d6bd80" stroke-width="2.5"/>'},
watch:function(k){return k.b("M-8 -42L8 -42L11 -14L-11 -14Z")+k.b("M-11 14L11 14L8 42L-8 42Z")+buttons(k,24,38,6)+'<circle r="18" fill="#c9ccd0" stroke="#5b5e63" stroke-width="1.3"/><circle r="13.5" fill="#fbfaf6" stroke="#8a8d91"/><path d="M0 -9L0 0L7 4" fill="none" stroke="#33302d" stroke-width="1.8" stroke-linecap="round"/>'},
scarf:function(k){return k.b("M4 -10L20 -14L24 38L6 40Z")+k.b("M-22 -14L-4 -10L-6 34L-22 32Z")+k.b("M-30 -22Q-26 -40 0 -38Q26 -40 30 -22Q26 -4 0 -4Q-26 -4 -30 -22Z")+k.p("M-16 -24Q0 -34 16 -24Q0 -14 -16 -24Z",k.shade)+k.l("M7 26L23 24M7 20L23 18M-22 22L-6 24M9 40L9 45M15 39L15 45M21 38L22 44M-20 32L-20 38M-14 33L-14 39M-8 34L-8 40",1.2)},
gloves:function(k){var d="M-12 34L-13 4L-24 -8Q-25 -16 -18 -15L-11 -7L-11 -28Q-7 -34 -4 -28L-3 -34Q1 -39 4 -33L5 -29Q9 -33 12 -27L13 34Z",g=k.b(d)+k.l("M-4 -28L-3 -10M4 -32L4 -10M-12 22L13 22");
 return '<g transform="translate(-17 0) rotate(-8) scale(.92)">'+g+'</g><g transform="translate(18 3) rotate(8) scale(-.92 .92)">'+g+'</g>'},
beanie:function(k){return k.b("M-30 14Q-32 -30 0 -32Q32 -30 30 14Z")+k.l("M-18 12Q-18 -20 0 -31M18 12Q18 -20 0 -31M0 12L0 -31")+k.p("M-33 8L33 8L32 26L-32 26Z",k.lite)+k.l("M-22 9L-22 25M-11 9L-11 25M0 9L0 25M11 9L11 25M22 9L22 25")},
glasses:function(k){return k.l("M-36 -6L-40 -14M36 -6L40 -14",3)+k.b("M-38 -10L-6 -10Q0 -14 6 -10L38 -10Q38 16 22 16Q6 16 4 -3Q0 -6 -4 -3Q-6 16 -22 16Q-38 16 -38 -10Z")+k.p("M-34 -6L-9 -6Q-10 12 -22 12Q-33 12 -34 -6Z","#3a3f40")+k.p("M34 -6L9 -6Q10 12 22 12Q33 12 34 -6Z","#3a3f40")+'<path d="M-29 -2L-22 -2M14 -2L21 -2" stroke="#a8b0b0" stroke-width="2" stroke-linecap="round"/>'},
strawhat:function(k){return k.b("M-42 14Q0 -2 42 14Q30 26 0 26Q-30 26 -42 14Z")+k.p("M-23 12Q-24 -24 -8 -22Q0 -16 8 -22Q24 -24 23 12Q0 20 -23 12Z")+k.p("M-23.5 2Q0 10 23.5 2L23 12Q0 20 -23 12Z","#2f3547")+k.l("M-20 -8Q0 -1 20 -8M-34 16Q0 32 34 16",.7)},
bag:function(k){return k.l("M-31 0L-20 -34Q0 -46 20 -34L31 0",3)+k.b("M-34 -4L34 -4L34 28Q34 32 30 32L-30 32Q-34 32 -34 28Z")+k.p("M-34 -4L34 -4L34 15Q34 19 30 19L-30 19Q-34 19 -34 15Z",k.lite)+k.p("M-19 13L-13 13L-13 25L-19 25Z",k.shade)+k.p("M13 13L19 13L19 25L13 25Z",k.shade)},
handbag:function(k){return k.l("M-14 -14Q-14 -38 0 -38Q14 -38 14 -14",3.6)+k.b("M-26 -14L26 -14L35 32L-35 32Z")+k.l("M-27 -6L27 -6M-20 -14L-24 32M20 -14L24 32")+'<rect x="-5" y="-10" width="10" height="8" rx="2" fill="#d6bd80" stroke="#6b5a35" stroke-width=".8"/>'},
backpack:function(k){return k.l("M-9 -30Q0 -44 9 -30",3.4)+k.b("M-28 34Q-31 -30 0 -32Q31 -30 28 34Q0 38 -28 34Z")+k.p("M-20 8Q0 4 20 8L20 30Q0 34 -20 30Z",k.lite)+k.l("M-22 -8Q0 -22 22 -8",1.6)+k.l("M-20 14L20 14")},
duffel:function(k){return k.l("M-16 -12Q-16 -34 0 -34Q16 -34 16 -12",3.4)+k.b("M-40 -6Q-38 -14 -28 -14L28 -14Q38 -14 40 -6L38 28L-38 28Z")+k.l("M-34 -8L34 -8",1.6)+k.p("M-19 -14L-13 -14L-13 28L-19 28Z",k.lite)+k.p("M13 -14L19 -14L19 28L13 28Z",k.lite)},
foulard:function(k){return k.b("M-30 -30L30 -30L30 30L-30 30Z")+k.p("M-22 -22L22 -22L22 22L-22 22Z",k.lite)+k.p("M0 -15L15 0L0 15L-15 0Z")+k.p("M0 -7L7 0L0 7L-7 0Z",k.lite)},
earrings:function(k){var e=k.b("M0 -20Q12 -6 12 8Q12 22 0 22Q-12 22 -12 8Q-12 -6 0 -20Z")+k.p("M0 -6Q6 2 6 9Q6 16 0 16Q-6 16 -6 9Q-6 2 0 -6Z",PANEL)+k.c(0,-24,3.5);
 return '<g transform="translate(-18 0)">'+e+'</g><g transform="translate(18 0)">'+e+'</g>'},
necklace:function(k){return k.l("M-26 -32Q-24 14 0 20Q24 14 26 -32",3.2)+'<path d="M-26 -32Q-24 14 0 20Q24 14 26 -32" fill="none" stroke="'+k.hex+'" stroke-width="1.6"/>'+k.b("M0 18Q10 28 0 38Q-10 28 0 18Z")},
clutch:function(k){return k.b("M-38 -20L38 -20L38 24L-38 24Z")+k.p("M-38 -20L38 -20L0 8Z",k.lite)+k.c(0,6,4,"#d6bd80")},
cap:function(k){return k.b("M14 8Q40 8 44 20Q24 24 6 14Z",k.shade)+k.b("M-30 14Q-32 -24 -2 -24Q24 -24 24 14Q-4 20 -30 14Z")+k.l("M-2 -24Q-14 -8 -14 16M-2 -24Q10 -8 10 16")+k.c(-2,-25,2.6)},
band:function(k){return k.b("M-34 -6Q0 -22 34 -6L34 10Q0 -4 -34 10Z",k.shade)+k.b("M-34 -6Q-34 12 0 16Q34 12 34 -6L34 10Q32 32 0 34Q-32 32 -34 10Z")+k.l("M-30 14Q0 32 30 14")},
bottle:function(k){return k.b("M-13 -18Q-13 -26 -7 -28L7 -28Q13 -26 13 -18L13 34Q0 40 -13 34Z")+k.p("M-8 -40L8 -40L8 -28L-8 -28Z",k.shade)+k.p("M-13 -4L13 -4L13 16L-13 16Z",k.lite)},
tube:function(k){return k.b("M-28 -26Q0 -38 28 -26L32 26Q0 40 -32 26Z")+k.p("M-28 -26Q0 -38 28 -26Q0 -12 -28 -26Z",k.shade)+k.l("M-26 -4Q0 12 28 -6M-29 10Q0 28 30 8")}
};
/* scarpe: profilo, punta a destra, suola a y=30 */
var LOW="M3 28L2 10Q8 5 22 6Q30 15 44 17Q62 19 63 28Z",SOLE="M2 28L63 28Q64 32 60 32L2 32Z";
var SH={
lace:function(k){return k.b(LOW)+k.p(SOLE,k.shade)+k.l("M22 7L33 15M26 14L31 9M31 17L36 12M46 17Q44 23 47 28M12 7L16 28")},
monk:function(k){return k.b(LOW)+k.p(SOLE,k.shade)+k.p("M18 18L36 10L40 15L20 25Z",k.lite)+'<rect x="29" y="11" width="7" height="7" rx="1.5" fill="none" stroke="#d6bd80" stroke-width="1.8" transform="rotate(-25 32 14)"/>'},
loafer:function(k){return k.b("M3 28L3 12Q10 9 22 13Q28 9 36 13Q60 17 63 28Z")+k.p(SOLE,k.shade)+k.p("M24 13Q32 14 38 13L40 20Q32 22 24 21Z",k.lite)+k.l("M38 14Q52 16 57 23")},
boot:function(k){return k.b("M5 28L6 -22L30 -22L30 4Q36 14 48 17Q62 20 63 28Z")+k.p(SOLE,k.shade)+k.p("M12 -20L22 -20L21 6L15 6Z",k.shade)},
chukka:function(k){return k.b("M4 28L5 -8L27 -8Q30 8 44 16Q62 19 63 28Z")+k.p("M2 28L63 28L63 33L2 33Z",k.shade)+k.l("M22 -7L32 10M24 0L31 -4M27 6L34 2M46 17Q44 23 47 28M14 -7L14 28")},
sneaker:function(k){return k.b("M3 26L3 8Q9 4 22 5Q30 14 42 15Q60 17 63 26Z")+k.p("M2 25L63 25Q65 33 60 33L4 33Q1 32 2 25Z","#fbfaf6")+k.p("M3 9Q8 5 14 5L14 15L3 16Z",k.lite)+k.l("M22 6L34 14M26 13L31 8M31 16L36 11M48 16Q46 21 49 25M14 15L30 24")},
canvas:function(k){return k.b("M3 26L3 8Q9 4 22 5Q30 14 42 15Q60 17 63 26Z")+k.p("M2 25L63 25L63 33L2 33Z","#fbfaf6")+k.l("M3 30L63 30",1.2)+k.p("M50 17Q61 19 63 26L48 26Z",k.lite)+k.l("M22 6L36 14M25 13L30 8M30 16L35 11")},
runner:function(k){return k.b("M3 24L1 6Q8 8 14 3L22 4Q30 13 42 14Q60 16 64 24Z")+k.p("M1 22Q30 28 64 22Q68 32 61 33L6 33Q-2 32 1 22Z","#fbfaf6")+k.l("M14 22L26 11M21 23L31 14",2.4)+k.l("M22 5L36 13M25 11L30 6M31 14L35 9")},
trail:function(k){return k.b("M3 24L1 4Q8 6 14 1L22 3Q30 13 42 14Q60 16 64 24Z")+k.p("M1 22Q30 27 64 21Q69 28 63 32L60 32L58 35L53 35L51 32L44 32L42 35L36 35L34 32L27 32L25 35L19 35L17 32L10 32L8 35L3 35Q-2 30 1 22Z","#4a4a4a")+k.l("M12 23L20 9M28 23L32 14",2.2)+k.l("M22 5L36 13M25 11L30 6M31 14L35 9")},
espadrille:function(k){return k.b("M3 24L3 12Q10 8 24 14Q32 10 40 14Q60 15 63 24Z")+'<path d="M2 23L63 23Q65 32 60 32L3 32Z" fill="#d9bd86" stroke="#7a5f33" stroke-width="1.2"/><path d="M4 27L62 27" stroke="#7a5f33" stroke-dasharray="3 2"/>'},
pump:function(k){return k.b("M4 2Q2 10 6 14L8 33L11 33L13 18Q26 24 36 32L62 32Q66 30 60 26Q48 22 42 15Q24 22 4 2Z")},
sling:function(k){return k.l("M22 16Q8 -4 5 8L8 14",2.6)+k.b("M6 13L8 33L11 33L13 18Q26 24 36 32L62 32Q66 30 60 26Q48 22 42 15Q32 21 6 13Z")},
block:function(k){return k.b("M3 6Q1 12 4 16L5 33L15 33L16 20Q28 25 38 32L62 32Q66 30 60 26Q50 23 43 15Q24 22 3 6Z")},
mary:function(k){return SH.block(k)+k.l("M17 15Q30 4 40 17",3.2)+k.c(29,9,2.2,"#d6bd80")},
ballet:function(k){return k.b("M3 28Q0 14 6 13Q22 24 44 19Q62 21 64 28Z")+k.p("M2 28L64 28L62 31L4 31Z",k.shade)+k.l("M44 19Q40 14 37 18Q41 21 44 19Q48 14 51 18Q48 21 44 19",1.4)},
ankle:function(k){return k.b("M5 14L7 -18L29 -18L29 2Q36 12 48 17Q62 21 63 29L36 29Q24 27 18 22L17 33L6 33Z")+k.p("M36 29L63 29L63 32L38 32Z",k.shade)+k.l("M24 -17L23 8",1.4)},
tall:function(k){return k.b("M5 16L4 -42L32 -42L29 2Q36 12 48 17Q62 21 63 29L36 29Q24 27 18 22L17 33L6 33Z")+k.p("M36 29L63 29L63 32L38 32Z",k.shade)+k.l("M4 -36L31 -36M12 -36L13 4")},
heelsandal:function(k){return k.b("M4 10L8 33L11 33L13 18Q26 24 36 32L63 32Q66 29 60 28L42 26Q26 18 4 10Z")+k.b("M40 27Q42 15 50 16Q58 18 59 29L53 29Q53 22 47 28Z")+k.b("M5 11L6 -4L22 -4L22 0L10 0L10 13Z")},
sandal:function(k){return k.b("M3 27L62 27Q66 31 60 33L4 33Z",k.shade)+k.b("M36 27Q36 13 46 14Q57 17 58 27L50 27Q49 21 43 27Z")+k.b("M7 27Q3 8 12 7Q26 8 28 27L22 27Q20 13 13 14Q11 18 13 27Z")}
};
function shoePair(fn,k){var one=fn(k);return '<g transform="translate(-52 -20)">'+one+'</g><g transform="translate(-14 -2)">'+one+'</g>'}
var TUCK=/^(shirt|mandarin|blouse|bow|tank|polo|pololong)$/;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function at(x,y,s,p){var kind=I[p.id][1],k=pen(p.hex);
return '<g data-piece="'+p.id+'" transform="translate('+x+" "+y+") scale("+s+')">'+(SH[kind]?shoePair(SH[kind],k):DR[kind](k))+"</g>"}
function draw(pieces){
var by={},small=[],big=[];
pieces.forEach(function(p){by[p.slot]=p;
if(/^(jacket|outer)$/.test(p.slot)||(p.slot==="rain"&&/^(raincoat|poncho)$/.test(I[p.id][1])))big.push(p);
else if(/^(shoes|accessory|rain)$/.test(p.slot))small.push(p)});
// Una colonna: accessori a fianco. Due: giacca a destra e accessori sotto. Tre: accessori in basso.
var cols=1+big.length,cx=[[120],[98,268],[64,181,297]][cols-1],sc=[1.3,1.26,.93][cols-1],y0=cols===3?32:34,s="";
if(by.dress)s+=at(cx[0],y0,sc*1.04,by.dress);
else{
 var kind=I[by.top.id][1],tuck=TUCK.test(kind),topG=at(cx[0],y0,sc,by.top),botG=at(cx[0],y0+(tuck?88:92)*sc,sc,by.bottom);
 s+=tuck?topG+botG:botG+topG}
big.forEach(function(p,i){s+=at(cx[i+1],y0,cols===2?1.12:sc,p)});
small.forEach(function(p,i){var n=small.length,dy=p.slot==="shoes"?6:0;
s+=cols===1?at(282,VH*(i+.5)/n+dy,1.12,p):cols===2?at((n===2?[220,312]:[201,263,320])[i],298+dy,n===2?.86:.68,p):
at((n===2?[110,254]:[68,184,294])[i],296+dy,.9,p)});
return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+VW+" "+VH+'" width="100%" role="img" aria-label="'+esc("Illustrazione del look: "+pieces.map(function(p){return p.name+" "+p.color.toLowerCase()}).join(", "))+'">'+
'<rect width="'+VW+'" height="'+VH+'" rx="14" fill="'+PANEL+'"/>'+s+"</svg>"}

/* ---------- Capire la richiesta ---------- */
function norm(s){return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’'`]/g," ").replace(/\s+/g," ")}
var RX={
rain:/^(piov\w*|piogg\w*|temporal[ei]|acquazzon[ei]|diluvi\w*|rovesci[oa]?|ombrell[oi]|bagnato|nevic\w*|nevischio)$/,
freddo:/^(gelo|gela|gelid[oaie]|gelat[ao]|fredd[oaie]|freddissim[oa]|freddino|neve|nevic\w*|nevischio|ghiaccio|sottozero)$/,
fresco:/^(fresc[oa]|freschino|frescolino|freschett[oa]|vento|ventos[oa]|ventilat[oa])$/,
mite:/^(mite|tiepid[oa]|primaveril[ei])$/,
caldo:/^(cald[oa]|caldissim[oa]|afa|afos[oa]|torrid[oa]|canicola|bollente)$/};
var OCC=[ // in ordine di precedenza
["fun",/\b(funeral[ei]|esequie|camera ardente|veglia funebre|lutto)\b/],
["col",/\b(colloqui|colloquio)\b/],
["cer",/\b(cerimoni[ae]|matrimoni|matrimonio|nozze|sposalizio|battesim[oi]|comunion[ei]|cresim[ae]|laurea|anniversario)\b/],
["ser",/\b((cena|aperitivo) (di|con) (lavoro|client[ei]|collegh[ie])|appuntamento (romantico|galante))\b/],
["vis",/\b(client[ei]|visite|appuntament[oi](?! (dal|dalla|con il|col) (medico|dottore|dottoressa|dentista)))\b/],
["via",/\b(viaggi|viaggio|viaggiare|aereo|aeroporto|vacanz[ae]|gita|valigia|partenza|parto per)\b/],
["lav",/\b(lavor[oi]|lavorare|uffici|ufficio|riunion[ei]|meeting|convegno|conferenza)\b/],
["spo",/\b(sport|sportiv[oa]|palestra|corsa|correre|jogging|running|allenament[oi]|allenarmi|allenare|tennis|padel|calcetto|yoga|pilates|trekking|bici|bicicletta)\b/],
["ser",/\b(cena|cenetta|cenone|aperitiv[oi]|apericena|festa|compleanno|discoteca|teatro|serata)\b/],
["lib",/\b(tempo libero|liber[oa]|passeggiat[ae]|passeggiare|relax|casual|shopping|spesa|weekend|amici|amiche|cinema|museo|casa)\b/],
["ser",/\b(stasera|sera)\b/]];
var NEG=/^(non|no|niente|nessun[oa]?|senza|ne)$/;
function parse(testo){
var r={};if(typeof testo!=="string")return r;
var s=norm(testo).replace(/\bnon (so|sono sicur[oa]|capisco)( se \w+)?/g," , ").replace(/\bbuona sera\b|\bdi corsa\b/g," ");
s.split(/[,.;:!?]+|\bma\b|\bpero\b|\banzi\b/).forEach(function(cl){
var w=cl.split(/[^a-z0-9]+/).filter(Boolean);
function neg(i,n,rx){for(var k=Math.max(0,i-n);k<i;k++)if(rx.test(w[k]))return true;return false}
w.forEach(function(x,i){
if(RX.rain.test(x)){var no=neg(i,4,NEG)||neg(i,3,/^(smesso|smette|finito|finita)$/);
 if(!no)r.rain=true;else if(!/^(ombrell|nev)/.test(x))r.rain=false}
["freddo","fresco","mite","caldo"].forEach(function(t){
 if(RX[t].test(x)&&!neg(i,3,NEG)&&!(w[i-1]==="di"&&/^(qualcosa|roba|capi)$/.test(w[i-2]))&&!r.t)r.t=t});
if(/^(domani|domattina)$/.test(x))r.day=1;
if(/^(oggi|stasera|stamattina|stamani|stamane|stanotte)$/.test(x)||(x==="questa"&&/^(sera|mattina|notte)$/.test(w[i+1])))r.day=0})});
if(r.rain===undefined&&/\b(c e (il |un bel )?sole|soleggiat[oa]|sereno|bel tempo)\b/.test(s)&&!/\bnon (c e|e)\b/.test(s))r.rain=false;
var deg=/(-|\bmeno )?\b(\d{1,2}) ?(°|grad[oi]\b)/.exec(s);
if(deg){var v=(deg[1]?-1:1)*deg[2];r.t=v<9?"freddo":v<17?"fresco":v<25?"mite":"caldo"}
// occasione: la prima non negata in ordine di precedenza
OCC.some(function(o){var rx=new RegExp(o[1].source,"g"),m;
while((m=rx.exec(s))){var before=s.slice(0,m.index).split(/[,.;:!?]+|\bma\b|\bpero\b/).pop();
 if(!/\bnon( \w+){0,2} *$/.test(before)){r.c=o[0];return true}}
return false});
// genere: "con lei" o "festa della donna" non dicono chi si veste
var who=s.replace(/\b(con|da|di|non) (lei|lui)\b/g," ").replace(/\b(con una|con un|con la mia|con il mio|della|dell|di|la mia|il mio|una bella|un bell|non|con) (donna|uomo)\b/g," ");
var REL="per ((la |il )?mi[ao] )?";
var f=new RegExp("\\b(donna|lei|femminile|sono una (ragazza|signora)|(da|per una) (ragazza|signora)|"+REL+"(moglie|fidanzata|mamma|madre|figlia|sorella|nonna|compagna))\\b").test(who);
var m=new RegExp("\\b(uomo|lui|maschile|sono un (ragazzo|signore)|(da|per un) (ragazzo|signore)|"+REL+"(marito|fidanzato|papa|padre|figlio|fratello|nonno|compagno))\\b").test(who);
if(f!==m)r.g=f?"f":"m";
return r}

var Look={GENDERS:GENDERS,OCCASIONS:OCCASIONS,TEMPS:TEMPS,parse:parse,compose:compose};
if(typeof module!=="undefined"&&module.exports)module.exports=Look;
root.Look=Look;
})(typeof window!=="undefined"?window:globalThis);
