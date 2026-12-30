import {writeFileSync} from 'node:fs';
import {checkTranslations} from './check-translations.mjs';
import {languages} from '../frontend/i18n.js';

const {catalogs,errors}=checkTranslations();
if(errors.length)throw Error(errors.join('\n'));
const html=`<!doctype html>
<html lang="nb">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>Home. · Oversettelser</title>
<style>
*{box-sizing:border-box}body{font:16px/1.5 system-ui;margin:0;background:#f5f7f3;color:#19372b}
main{max-width:960px;margin:auto;padding:30px 18px 70px}header,nav,.bar{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
h1{font-size:1.55rem;letter-spacing:-.04em;margin:0 auto 0 0}h1 span{color:#32745a}
button,select,input,textarea{padding:10px 14px;font:inherit;min-width:0;max-width:100%;background:white;border:1px solid #b8cabc;border-radius:10px;color:inherit}
button{cursor:pointer;font-weight:600}button:disabled{opacity:.5;cursor:default}button.primary{background:#255b45;color:white;border-color:transparent}
input{flex:1 1 220px}p{margin:14px 0 22px;color:#415e51}.bar{margin:22px 0 10px;justify-content:space-between;font-size:.9rem}
article{margin:10px 0;background:white;border-radius:16px;border:1px solid #dbe6dc;padding:18px;overflow-wrap:anywhere}small{display:block;color:#466554}
.pair{display:grid;grid-template-columns:1fr 1fr;align-items:start;gap:16px;margin-top:8px}.original{white-space:pre-wrap}
textarea{width:100%;resize:vertical;padding:8px 10px;display:block}textarea[aria-invalid=true]{border-color:#a23019}em{display:block;color:#a23019;font-size:.9rem}
@media(max-width:620px){.pair{grid-template-columns:1fr;gap:8px}header h1{width:100%}article{padding:14px}}
</style>
<main>
<header><h1><span>Home.</span> Oversettelser</h1><select aria-label="Språk" id="lang"></select><button class="primary" id="save">Last ned språkfil</button></header>
<p>Finn teksten du vil endre og skriv inn forslaget ditt. Ta vare på ord i doble klammeparenteser. Endringene finnes bare i denne fanen til du laster ned filen.</p>
<nav><input type="search" id="search" aria-label="Søk" placeholder="Søk i tekst eller nøkkel"><select aria-label="Vis" id="view"><option value="all">Alle tekster</option><option value="edited">Endret</option><option value="error">Må rettes</option></select></nav>
<div class="bar"><span id="status" role="status"></span><nav><button id="prev">Forrige</button><button id="next">Neste</button></nav></div>
<section id="list"></section></main>
<script>
const source=${JSON.stringify(catalogs).replaceAll('<','\\u003c')}, languages=${JSON.stringify(languages)};
const data=structuredClone(source),pending=new Set(), $=id=>document.getElementById(id);
let page=0,keys=[],size=12;
for(const [code,name] of Object.entries(languages))$('lang').add(new Option(name,code));
const en=key=>source.en[key]??source.en[key.replace(/_two$/,'_other')];
const names=text=>(text.match(/{{\\w+}}/g)||[]).sort().join(' ');
function validate(key,text){
  if(!text.trim())return 'Skriv inn en tekst.';
  if(/[<>"]|\\$t\\(/.test(text))return 'Bruk ren tekst og norske anførselstegn « » ved behov.';
  if(names(text)!==names(en(key))||/[{}]/.test(text.replace(/{{\\w+}}/g,'')))return 'Sjekk variablene. '+names(en(key));
  return '';
}
function update(){
  const code=$('lang').value, d=data[code], all=Object.keys(d);
  const changed=all.filter(k=>d[k]!==source[code][k]).length, invalid=all.filter(k=>validate(k,d[k])).length;
  $('status').textContent=(keys.length?page*size+1:0)+'–'+Math.min(keys.length,(page+1)*size)+' av '+keys.length+' · '+changed+' endret · '+invalid+' feil';
  $('prev').disabled=!page;$('next').disabled=(page+1)*size>=keys.length;$('save').disabled=!!invalid;
}
function show(reset=true){
  if(reset)page=0;
  const code=$('lang').value, d=data[code], q=$('search').value.toLowerCase(), mode=$('view').value;
  keys=Object.keys(d).filter(k=>(mode==='all'||(mode==='edited'?source[code][k]!==d[k]:validate(k,d[k])))&&[k,d[k],en(k)].some(s=>s.toLowerCase().includes(q)));
  page=Math.max(0,Math.min(page,Math.ceil(keys.length/size)-1));
  $('list').replaceChildren();
  for(const key of keys.slice(page*size,(page+1)*size)){
    const row=document.createElement('article');
    row.innerHTML='<small></small><div class="pair"><div class="original" lang="en"></div><div><textarea></textarea><em></em></div></div>';
    row.querySelector('small').textContent=key;
    row.querySelector('.original').textContent=en(key);
    const input=row.querySelector('textarea');input.lang=code;input.value=d[key];input.rows=Math.max(2,Math.ceil(d[key].length/39)+d[key].split('\\n').length-1);input.setAttribute('aria-label',key);
    function check(){
      const error=validate(key,d[key]);row.querySelector('em').textContent=error;
      input.setAttribute('aria-invalid',String(!!error));
    }
    input.oninput=()=>{d[key]=input.value;pending.add(code);check();update()};
    check();$('list').append(row);
  }
  update();
}
$('lang').onchange=$('view').onchange=$('search').oninput=()=>show();
$('prev').onclick=()=>{page--;show(false)};$('next').onclick=()=>{page++;show(false)};
$('save').onclick=()=>{
  const code=$('lang').value, a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data[code],null,2)+'\\n'],{type:'application/json'}));
  a.download='lang-'+code+'.json';a.click();pending.delete(code);setTimeout(()=>URL.revokeObjectURL(a.href),4000);
};
window.onbeforeunload=e=>{if(pending.size){e.preventDefault();e.returnValue=true}};
show();
</script></html>`;
writeFileSync(process.argv[2]||'Home-sprak.html',html);
