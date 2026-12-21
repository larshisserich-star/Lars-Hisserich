#!/usr/bin/env node
/* Fügt Land-Modus, Tarnungen, Schadensmodell, Hangar und Flak in eine Kopie von Himmelsfront ein.
   node einbau.js <original.html> <ziel.html> [--ohne-tarnung] [--ohne-schaden] [--ohne-hangar] [--ohne-flak]
   Reihenfolge: TARN, SCHADEN, HANGAR, LAND, FLAK. Schaden, Hangar und Flak werden übersprungen, wenn die Datei fehlt.
   Das Original wird nie verändert. Jeder Einhängepunkt muss genau einmal passen. */
'use strict';
const fs=require('fs'),path=require('path');
const args=process.argv.slice(2),ohne=args.includes('--ohne-tarnung'),ohneSchaden=args.includes('--ohne-schaden'),ohneHangar=args.includes('--ohne-hangar'),ohneFlak=args.includes('--ohne-flak'),[quelle,ziel]=args.filter(a=>!a.startsWith('--'));
function abbruch(t){console.error('Abbruch: '+t);process.exit(1);}
if(!quelle||!ziel)abbruch('Aufruf: node einbau.js <original.html> <ziel.html> [--ohne-tarnung] [--ohne-schaden] [--ohne-hangar] [--ohne-flak]');
if(!fs.existsSync(quelle))abbruch('Original nicht gefunden: '+quelle);
const gleich=path.resolve(quelle)===path.resolve(ziel)||(fs.existsSync(ziel)&&(()=>{const a=fs.statSync(quelle),b=fs.statSync(ziel);return a.ino===b.ino&&a.dev===b.dev;})());
if(gleich)abbruch('Ziel und Original sind dieselbe Datei. Bitte ein anderes Ziel angeben.');
let html=fs.readFileSync(quelle,'utf8');
if(html.includes('LAND-ANFANG'))abbruch('Die Datei enthält den Land-Modus schon (Marke LAND-ANFANG). Bitte vom Original ausgehen.');

function lies(rel){
  const p=path.join(__dirname,rel);
  if(!fs.existsSync(p))abbruch('Datei fehlt: '+p+(rel.includes('tarnung')?' (ohne Tarnungen: Option --ohne-tarnung)':''));
  const t=fs.readFileSync(p,'utf8');
  if(/<\/script/i.test(t))abbruch(rel+' enthält "</script" und würde die Seite zerbrechen.');
  return t;
}
const menue=lies('land-menue.html');
const teil=n=>{const m=menue.match(new RegExp('<!--'+n+'-->(.*)'));if(!m)abbruch('land-menue.html: Abschnitt '+n+' fehlt.');return m[1].trim();};
const tarnCss=ohne?'':lies('../tarnung/tarnung.css'),tarnJs=ohne?'':lies('../tarnung/tarnung.js');
/* Zusatzmodule: nur wenn vorhanden */
const da=rel=>fs.existsSync(path.join(__dirname,rel));
const zusatz=(name,aus)=>{const js='../'+name+'/'+name+'.js',c='../'+name+'/'+name+'.css';
  if(aus||!da(js))return{js:'',css:'',init:''};
  return{js:lies(js)+'\n',css:da(c)?lies(c)+'\n':'',init:'try{'+name.toUpperCase()+'.init();}catch(e){console.error(e);}'};};   // ein Fehler im Zusatz darf den Start nicht verhindern
const schaden=zusatz('schaden',ohneSchaden),hangar=zusatz('hangar',ohneHangar),flak=zusatz('flak',ohneFlak);
const css=lies('land.css'),hud=lies('land-hud.html');
const js=['panzerdaten.js','modelle.js','panzerung.js','spiel.js'].map(lies).join('\n');

/* Genau ein Treffer, sonst Abbruch mit dem Namen des Einhängepunkts */
function anker(name,re){
  const all=[...html.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))];
  if(all.length!==1)abbruch('Einhängepunkt "'+name+'" passt '+all.length+'-mal (erwartet: genau einmal). Das Original hat sich wohl geändert.');
  return{a:all[0].index,b:all[0].index+all[0][0].length,text:all[0][0]};
}
const setze=(pos,text)=>{html=html.slice(0,pos)+text+html.slice(pos);};

/* Diese Funktionen werden von innen ergänzt; sie müssen als Funktionsdeklaration da sein */
for(const f of ['frame','hangarSetPlane','hangarUpdate','startGame','toHangar','showUI','buildHangar'])anker('function '+f,new RegExp('\\bfunction\\s+'+f+'\\s*\\('));

/* 1) Gestaltung vor </head> */
let k=anker('</head>',/<\/head>/);
setze(k.a,'<style>/* LAND-ANFANG */\n'+tarnCss+'\n'+schaden.css+hangar.css+css+flak.css+'/* LAND-ENDE */</style>\n');
/* 2) Reiter-Knopf und Panzerreihe hinter dem Reiter "Jet-Test" */
k=anker('Knopf jetMode mit Ende der Reiterleiste',/<button\b[^>]*\bid="jetMode"[^>]*>[^<]*<\/button>\s*<\/div>/);
const ende=k.text.lastIndexOf('</div>');
html=html.slice(0,k.a)+k.text.slice(0,ende)+teil('KNOPF')+'</div>\n    '+teil('REIHE')+html.slice(k.b);
/* 3) Anzeige vor dem Pausenfenster */
k=anker('<div id="pause">',/<div\s+id="pause"/);
setze(k.a,'<!-- LAND-ANFANG -->\n'+hud+'<!-- LAND-ENDE -->\n');
/* 4) Programm vor boot() und Start am Anfang von boot() */
k=anker('function boot(data){',/function\s+boot\s*\(\s*data\s*\)\s*\{/);
setze(k.b,'\n  '+(ohne?'':'TARN.init();')+schaden.init+hangar.init+'LAND.init();'+flak.init+'   /* LAND-ANFANG LAND-ENDE */');
setze(k.a,'/* LAND-ANFANG */\n'+(ohne?'':tarnJs+'\n')+schaden.js+hangar.js+"const LAND=(()=>{\n'use strict';\n"+js+'\nreturn LANDAPI;\n})();\n'+flak.js+'/* LAND-ENDE */\n');

fs.writeFileSync(ziel,html);
console.log('Fertig: '+ziel+' ('+Math.round(html.length/1024)+' KB'+(ohne?', ohne Tarnungen':'')+', Schaden: '+(schaden.js?'ja':'nein')+', Hangar: '+(hangar.js?'ja':'nein')+', Flak: '+(flak.js?'ja':'nein')+')');
