import {createInstance} from './i18next.js';

export const languages=Object.freeze({
  nb:'Norsk bokmål',
  nn:'Norsk nynorsk',
  en:'English',
  se:'Davvisámegiella (nordsamisk)'
});
export const validLanguage=code=>typeof code==='string'&&Object.hasOwn(languages,code);

export function createTranslator(resources,lang){
  const instance=createInstance();
  instance.init({
    lng:lang, fallbackLng:'en', supportedLngs:Object.keys(languages), load:'currentOnly',
    resources, initAsync:false, showSupportNotice:false,
    keySeparator:false, nsSeparator:false,
    // Callers escape untrusted text when constructing HTML. Email and push use plain text.
    interpolation:{escapeValue:false,skipOnVariables:true}
  });
  return instance;
}
