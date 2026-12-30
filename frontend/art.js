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

// The landscape behind the balance: paper layers from far to near, with a small house by the fjord.
// Drawn here without ids, because the page that slides in while swiping has its ids removed.
const n=v=>v.toFixed(1),wobble=x=>Math.sin(x*.31)*1.6+Math.sin(x*.83+2)*1.1+Math.sin(x*1.9)*.5;
const ridge=(points,rough)=>{let d='';for(let i=0;i<points.length-1;i++){const [x,y]=points[i],[u,v]=points[i+1];for(let at=x;at<u;at+=8)d+=`L${n(at)} ${n(y+(v-y)*(at-x)/(u-x)+wobble(at)*rough)}`;}return `M0 260${d}L800 ${points.at(-1)[1]}V260Z`;};
const pine=([x,y,h])=>[0,.24,.48].map((top,i)=>{const w=h*(.12+.07*i),low=y-h*(1-top)+h*(.4+.04*i);return `M${n(x)} ${n(y-h*(1-top))}L${n(x+w)} ${n(low)}H${n(x-w)}Z`;}).join('')+`M${n(x-h*.02)} ${n(y-h*.15)}h${n(h*.04)}V${n(y+4)}h${n(-h*.04)}Z`;
const forest=(from,to,step,line,size)=>{let d='';for(let x=from,i=0;x<to;x+=step*(.7+.3*Math.abs(Math.sin(i*2.3))),i++)d+=pine([x,line(x)+3,size*(.72+.4*Math.abs(Math.sin(i*1.7+1)))]);return d;};
const west=x=>176+(x-120)*.17,east=x=>232-(x-600)*.34;
export const landscape=`<svg class="landscape" viewBox="0 0 800 260" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
<circle cx="612" cy="82" r="30" fill="#fff1c4"/><path d="M455 58q7-3 10 4q3-7 10-7M486 40q5-2 8 3q3-5 8-5M512 60q4-2 6 3q3-5 7-4" fill="none" stroke="#1d4a3a" stroke-width="1.8" stroke-linecap="round"/>
<g class="far"><path fill="#8fc0a2" d="${ridge([[0,120],[110,84],[190,112],[300,58],[380,104],[470,70],[560,118],[660,96],[730,52],[800,78]],1.4)}"/><path fill="#66a584" d="${ridge([[0,132],[90,118],[210,84],[330,136],[430,102],[540,146],[640,128],[720,92],[800,112]],1.3)}"/></g>
<g class="mid"><path fill="#3f8062" d="${ridge([[0,110],[120,130],[250,118],[380,158],[500,168],[620,164],[710,130],[800,138]],1.2)}"/><path fill="#2f6b51" d="${forest(420,560,11,()=>174,20)}${forest(640,800,10,()=>172,24)}"/>
<path fill="#a9d6ba" d="M0 174H800V260H0Z"/><path fill="#7fb99a" d="M0 200H800V260H0Z"/><path fill="#5a9c7d" d="M0 226H800V260H0Z"/><path d="M430 186h70M540 192h46M470 212h90M600 214h40M520 238h60" stroke="#d9f0df" stroke-width="2" stroke-linecap="round" opacity=".7"/><path fill="#fff1c4" opacity=".55" d="M596 178h34l-5 5h-24ZM602 190h24l-4 4h-16Z"/>
<path fill="#24563f" d="M462 178q40-13 92-4q18 3 22 6q-54 7-114-2Z"/><path fill="#e99435" d="M497 168h32v7h-32Z"/><path fill="#fff2cb" d="M497 153l16-13 16 13v16h-32Z"/><path d="M493 155l20-16 20 16" fill="none" stroke="#1d4a3a" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path fill="#315f49" d="M502 158h8v13h-8Z"/><path fill="#ffca56" d="M516 157h8v7h-8Z"/><path fill="#fff2cb" opacity=".45" d="M498 184h30v4h-30ZM502 192h22v3h-22Z"/><path fill="#1d4a3a" d="${pine([480,177,34])}${pine([546,176,28])}${pine([558,178,20])}"/></g>
<g class="near"><path fill="#123c2d" d="${ridge([[0,150],[120,176],[300,206],[430,238],[520,256],[600,258],[700,214],[800,176]],.8)}${forest(0,430,13,west,46)}${forest(640,810,14,east,52)}"/></g></svg>`;
