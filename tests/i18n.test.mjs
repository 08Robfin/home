import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkTranslations} from '../scripts/check-translations.mjs';
import {languages,validLanguage,createTranslator} from '../frontend/i18n.js';
import {translate,message} from '../backend/messages.mjs';

const source=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const {catalogs,errors}=checkTranslations();

test('all supported locales have the required messages, variables and plural forms',()=>{
  assert.deepEqual(errors,[]);
  assert.deepEqual(Object.keys(catalogs).sort(),Object.keys(languages).sort());
  for(const code of Object.keys(languages))assert.ok(source('frontend/sw.js').includes('/lang-'+code+'.json'));
  for(const invalid of [undefined,null,['nn'],'__proto__','no'])assert.equal(validLanguage(invalid),false);
});

test('UI literals and notification templates exist in the shared English reference',()=>{
  const en=catalogs.en;
  for(const [, ,key] of source('frontend/app.js').matchAll(/\btr\((['"])(.+?)\1[,)]/g)){
    assert.ok(Object.hasOwn(en,key)||Object.hasOwn(en,key+'_one'),key);
  }
  for(const file of ['backend/server.mjs','backend/funds.mjs']){
    for(const [,text] of source(file).matchAll(/message\x60([^\x60]*)\x60/g)){
      let i=0;
      const key=text.replace(/\$\{[^}]+\}/g,()=>'{'+i+++'}');
      assert.ok(Object.hasOwn(en,key),key);
    }
  }
});

test('i18next selects forms by count and keeps the languages independent',()=>{
  assert.equal(translate('nb','Home'),'Hjem');
  assert.equal(translate('nn','Home'),'Heim');
  assert.equal(translate('nn','expenses.count',{count:1}),'1 utgift');
  assert.equal(translate('en','expenses.count',{count:2}),'2 expenses');
  const se=createTranslator({se:{translation:catalogs.se}},'se');
  assert.equal(se.t('expenses.count',{count:2,returnDetails:true}).exactUsedKey,'expenses.count_two');
  assert.equal(se.t('expenses.count',{count:3,returnDetails:true}).exactUsedKey,'expenses.count_other');
  assert.equal(createTranslator({en:{translation:catalogs.en}},'nn').t('pay.title',{name:'Liv'}),'Pay Liv');
});

test('dynamic text is never interpreted as nested translations',()=>{
  const value='Home. {{name}} $t(Home) & 100%';
  for(const code of Object.keys(languages)){
    assert.ok(translate(code,'pay.title',{name:value}).includes(value));
    assert.ok(message(['',' added a house rule: ',''],'Liv',value)(code).includes(value));
    assert.ok(translate(code,'mail.invite.body',{house:value,name:'Liv',link:'https://example.test/'}).includes(value));
  }
});
