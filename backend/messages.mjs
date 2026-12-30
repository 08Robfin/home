import {readFileSync} from 'node:fs';
import {createTranslator,languages,validLanguage} from '../frontend/i18n.js';
export {languages,validLanguage};

const resources=Object.fromEntries(Object.keys(languages).map(code=>{
  const path=new URL('../frontend/locales/'+code+'.json',import.meta.url);
  return [code,{translation:JSON.parse(readFileSync(path,'utf8'))}];
}));
const translator=createTranslator(resources,'en');

export function translate(lang,key,params={}){
  if(typeof key==='function')return key(lang);
  return translator.t(key,{...params,lng:validLanguage(lang)?lang:'en'});
}
export const word=key=>lang=>translate(lang,key);
export function message(parts,...args){
  const pattern=parts.map((p,i)=>p+(i<args.length?'{'+i+'}':'')).join('');
  return lang=>translate(lang,pattern,Object.fromEntries(args.map((value,i)=>
    ['arg'+i,typeof value==='function'?value(lang):value]
  )));
}
