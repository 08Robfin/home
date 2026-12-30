import {createTranslator,languages,validLanguage} from './i18n.js';
export {languages,validLanguage};
const saved=localStorage.getItem('home.lang');
export const lang=validLanguage(saved)?saved:'nb';
export const locale={nb:'nb-NO',nn:'nn-NO',en:'en-GB',se:'se-NO'}[lang];

const resources={};
await Promise.all([...new Set(['en',lang])].map(async code=>{
  try{
    const response=await fetch('/lang-'+code+'.json');
    if(response.ok) resources[code]={translation:await response.json()};
  }catch{ /* During an update the previous app shell may only have English. */ }
}));
const i18n=createTranslator(resources,lang);
export const tr=(key,params={})=>typeof key==='string'?i18n.t(key,params):key;
document.documentElement.lang=lang;
document.querySelector('.skip').textContent=tr('Skip to content');
