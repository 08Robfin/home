// Connects the supplied artwork (icons.js, jar.js) to the app. Those two files are used unchanged.
import {icon as line,art,scene} from './icons.js';
import {fundJar} from './jar.js';

export const icon=name=>line({fund:'jar',rules:'list'}[name]||name);
export const graphic=(name,cls='')=>`<span class="graphic ${cls}" aria-hidden="true">${art(name)}</span>`;
export const illustration=name=>`<div class="illustration" aria-hidden="true">${name==='empty-jar'?fundJar(0,1):scene(name)||art(name)}</div>`;
// The jar shows progress towards a goal. Without one there is nothing honest to measure, so a piggy bank stands in.
export const fundPicture=f=>`<div class="fund-picture" aria-hidden="true">${f.goal?fundJar(f.balance,f.goal):art('pig')}</div>`;
// Matches what people write, in Norwegian or English.
const subjects=[
  ['roll',/dopapir|toalettpapir|tørkerull|tørkepapir|kjøkkenrull|kjøkkenpapir|papirhåndkl|toilet paper|paper towel|kitchen roll/],['soap',/såpe|soap|shampoo|sjampo/],['trash',/søppel|søpla|boss|trash|garbage|rubbish|\bbins?\b/],['recycling',/resirk|\bpant|papp|plast|recycl|flaske|bottle/],
  ['washer',/klesvask|vaskemaskin|klær|laundry|washing machine|håndkl/],['bed',/seng|madrass|\bbed\b|mattress|linen/],['dishes',/oppvask|tallerk|dish/],['vacuum',/støvsug|vacuum|hoover/],['window',/vindu|window/],
  ['bath',/\bbad|dusj|toalett|bath|shower|toilet/],['plant',/plante|blomst|hage|plenen|plant|flower|garden|lawn/],['mop',/gulvvask|vask.*gulv|\bmop|floor|scrub/],['broom',/\bfei|kost|trapp|snø|måk|sweep|broom|stairs|snow/],['spray',/tørk|støv|benk|vask|wipe|dust|counter|clean/],
  ['milk',/melk|milk/],['bread',/brød|rundstykke|bread|bagel/],['eggs',/\begg/],['coffee',/kaffe|coffee|\btea?\b/],['apple',/eple|frukt|banan|apple|fruit/],
  ['pot',/middag|\bmat\b|kjøkken|\bkok|\blage?\b|dinner|cook|kitchen|pizza|takeaway/],['wifi',/internett|\bnett\b|wi-?fi|bredbånd|router|broadband|internet/],['bulb',/strøm|\blys|electric|light/],
  ['sofa',/sofa|\bstol|\bbord|møbel|hylle|ikea|couch|chair|table|furniture|shelf/],['tools',/reparer|fiks|\bskru|monter|verktøy|repair|\bfix|assemble|tool/],['house',/husleie|\bleie|\brent\b/],['key',/nøkkel|\bkeys?\b/],['groceries',/\bhandle|butikk|dagligvare|\brema\b|\bkiwi\b|\bcoop\b|\bmeny\b|grocer|shopping/]
];
export const matchArt=text=>subjects.find(([,words])=>words.test(text.toLowerCase()))?.[0]||null;
const categories={Groceries:'groceries',Furniture:'sofa',Electricity:'bulb',Rent:'house'};
export const expensePicture=e=>e.picture||(Object.hasOwn(categories,e.category)?categories[e.category]:null)||matchArt(e.title)||'card';
export const expenseGraphic=e=>`<span class="item-symbol">${graphic(expensePicture(e))}</span>`;
