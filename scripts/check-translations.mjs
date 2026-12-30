import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const dir=new URL('../frontend/',import.meta.url);
const plural= /_(zero|one|two|few|many|other)$/;
const variables=text=>[...text.matchAll(/{{\s*(\w+)\s*}}/g)].map(m=>m[1]).sort().join(',');
export function checkTranslations(){
  const errors=[];
  const files=readdirSync(dir).filter(file=>/^lang-.*\.json$/.test(file));
  const catalogs={};
  for(const file of files){
    const code=file.slice(5,-5);
    const raw=readFileSync(new URL(file,dir),'utf8');
    const data=JSON.parse(raw);
    const keys=[...raw.matchAll(/("(?:\\.|[^"\\])*")\s*:/g)].map(m=>JSON.parse(m[1]));
    if(new Set(keys).size!==keys.length)errors.push(file+' – duplicate keys');
    catalogs[code]=data;
  }
  const base=catalogs.en;
  if(!base)throw Error('Missing lang-en.json');
  for(const [code,data] of Object.entries(catalogs)){
    const forms=new Intl.PluralRules(code).resolvedOptions().pluralCategories;
    const required=new Set();
    for(const key of Object.keys(base)){
      if(plural.test(key)){
        for(const form of forms)required.add(key.replace(plural,'_'+form));
      }else required.add(key);
    }
    for(const key of required){
      const value=data[key], ref=base[key]??base[key.replace(plural,'_other')];
      const label=code+' – '+key+' – ';
      if(typeof value!=='string'||!value.trim()){errors.push(label+'missing text');continue}
      if(/[<>"]|\$t\(/.test(value))errors.push(label+'use plain text and typographic quotes');
      if(variables(value)!==variables(ref)||/[{}]/.test(value.replace(/{{\s*\w+\s*}}/g,'')))errors.push(label+'expected variables '+variables(ref));
    }
    for(const key of Object.keys(data))if(!required.has(key))errors.push(code+' – unknown key '+key);
  }
  return {catalogs,errors};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {catalogs,errors}=checkTranslations();
  for(const [code,d] of Object.entries(catalogs))console.log(code,Object.keys(d).length);
  if(errors.length){console.error(errors.join('\n'));process.exitCode=1}
  else console.log('OK');
}
