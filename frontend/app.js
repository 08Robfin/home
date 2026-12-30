import {tr,locale,lang,languages,validLanguage} from './language.js';
import {qrSvg} from './qr.js';
import {pictures} from './pictures.js';
import {icon,illustration,graphic,matchArt,expensePicture,expenseGraphic,fundPicture} from './art.js';
import {createPager,sheetDismiss} from './swipe.js';
import {parseAmount} from './amount.js';
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kr=n=>new Intl.NumberFormat(locale,{style:'currency',currency:'NOK',minimumFractionDigits:n%100?2:0,maximumFractionDigits:2}).format(n/100);
const plain=n=>(n/100).toFixed(2);
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Oslo'}).format(new Date());
const inDays=n=>new Date(Date.parse(day())+n*86400000).toISOString().slice(0,10);
const plainDate=d=>new Intl.DateTimeFormat(locale,{day:'numeric',month:'short'}).format(new Date(d+'T12:00:00Z'));
const fmt=d=>plainDate(d).replaceAll(' ','\u00a0');
// Facts separated by dots. A dot that would start a line is clipped away.
const dots=text=>`<span class="dots">${String(text).split(' · ').map(part=>`<span>${esc(part)}</span>`).join('')}</span>`;
const dateLabel=d=>`${d<day()?`${tr("Overdue")} · `:d===day()?`${tr("Today")} · `:''}${fmt(d)}`;
// Norwegian short months already end in a full stop.
const fullStop=s=>s.endsWith('.')?s:s+'.';
const dateClass=d=>d<day()?'overdue':'';
// Inline, because an <img> is fetched again on every render and blinks between pages. Same drawing as icon.svg.
const logo='<svg viewBox="0 0 120 120" class="logo" aria-hidden="true"><g transform="translate(1 -1) rotate(10 60 60)"><rect x="80" y="12" width="18" height="35" rx="5" fill="#ffcb62"/><path transform="translate(0 7)" fill="#174d40" d="M10 55Q10 47 17 42L50 15Q60 7 70 15L103 42Q110 47 110 55V89Q110 101 97 101H23Q10 101 10 89Z"/><path fill="#46c393" d="M10 55Q10 47 17 42L50 15Q60 7 70 15L103 42Q110 47 110 55V89Q110 101 97 101H23Q10 101 10 89Z"/><g fill="#113e34"><rect x="33" y="48" width="12" height="21" rx="6"/><rect x="75" y="48" width="12" height="21" rx="6"/></g><path d="M47 77Q60 91 73 77" stroke="#113e34" stroke-width="7.5" stroke-linecap="round" fill="none"/></g></svg>';
const brand=`<a class="brand" href="/" aria-label="Home.">${logo}Home.</a>`;
let me=null,data=null,household=localStorage.getItem('home.household'),page='home',authMode='login',feedback='',viewError='';
let noticeTimer,sequence=0,switching=false,version='',settingsTab='Account',weekOffset=0,overviewRequested=false;
let lastVisit=0,visitKey='',extraExpenses=[],nextPage=null;
const draft=()=>!!$('dialog[open] form, dialog[open].pay-sheet, #app form[data-dirty]');
// The last list the server confirmed, readable in a shop without signal. It leaves the phone on sign-out.
const LIST='home.list';
function keepList(){
  if(!data){localStorage.removeItem(LIST);return;}
  try{localStorage.setItem(LIST,JSON.stringify({name:data.household.name,at:Date.now(),items:data.shopping.map(s=>({title:s.title,quantity:s.quantity,checked:!!s.checked}))}));}catch{ /* Storage is full. The older list keeps its own time. */ }
}
function showKeptList(message){
  let list;try{list=JSON.parse(localStorage.getItem(LIST));}catch{}
  if(!Array.isArray(list?.items)||Date.now()-list.at>2592000000)return false;
  const time=new Intl.DateTimeFormat(locale,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(list.at);
  const row=s=>`<div class="row shopping-item ${s.checked?'done':''}"><label class="shopping-row"><input type="checkbox" disabled ${s.checked?'checked':''}><span class="row-main"><span class="row-title">${esc(s.title)}</span>${s.quantity?`<span class="meta">${esc(s.quantity)}</span>`:''}</span></label>${matchArt(s.title)?graphic(matchArt(s.title)):''}</div>`;
  $('#app').innerHTML=`<main class="kept-list" id="main">${brand}<h1>${tr("Shopping")}</h1><p class="feedback" role="status">${esc(message)}</p><p class="fine muted">${esc(list.name)} · ${tr('list.kept',{time})}</p><section class="section">${list.items.map(row).join('')||empty(tr("Nothing on the list yet."),'shopping-list')}</section>${btn(tr("Try again"),'reload','','primary')}</main>`;
  return true;
}
function signOut(){
  localStorage.removeItem(LIST);
  sequence++;switching=false;checks.clear();closeModal();$('#dialog').replaceChildren();$('#notice').replaceChildren();
  me=data=household=null;version=visitKey='';extraExpenses=[];page='home';settingsTab='Account';linkPage(true);document.title='Home.';render();
}
function dirtyGuard(){
  if(!draft())return true;
  if(!confirm(tr("Leave this form and discard unsaved changes?")))return false;
  $$('#app form[data-dirty]').forEach(form=>delete form.dataset.dirty);return true;
}
document.addEventListener('input',e=>{if(e.target.form)e.target.form.dataset.dirty='1';});
let pushState='checking',pushSubscription=null,serviceRegistration=null,updateWaiting=null;
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const appleMobile=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
function pushMessage(){return ({checking:tr("Checking this device…"),unsupported:tr("Push notifications are not supported by this browser."),install:tr("On iPhone or iPad, add Home. to your Home Screen, then open it from its icon to enable push."),denied:tr("Notifications are blocked. Allow them in your device’s notification settings, then reopen Home."),enabled:`${tr("Enabled on this device.")} `,disabled:tr("Works even when Home. is closed."),error:tr("Could not check notifications. Reopen Home. to try again.")})[pushState];}
function showPush(){const target=$('#push-controls');if(target)target.innerHTML=pushControls();const prompt=$('#push-prompt');if(prompt)prompt.outerHTML=pushPrompt();}
// Offered once on the installed app, where push actually works; permission is still asked from the tap.
function pushPrompt(){return pushState==='disabled'&&installed()&&!localStorage.getItem('home.push-later')?`<section class="section prompt" id="push-prompt"><span class="item-symbol">${icon('bell')}</span><div class="row-main"><p class="row-title">${tr("Get notified on this phone")}</p><div class="row-actions">${btn(tr("Turn on"),'push-enable','','primary small')}${btn(tr("Not now"),'push-later','','quiet small')}</div></div></section>`:'<div id="push-prompt" hidden></div>';}
function pushControls(){return '<p class="fine muted">'+pushMessage()+'</p>'+(['enabled','disabled'].includes(pushState)?'<div class="row-actions">'+(pushState==='enabled'?btn(tr("Send test notification"),'push-test')+btn(tr("Disable on this device"),'push-disable','','quiet'):btn(tr("Enable on this device"),'push-enable','','primary')+btn(tr("Send test notification"),'push-test'))+'</div>':'');}
async function checkPush(){
  if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))pushState=appleMobile()&&!installed()?'install':'unsupported';
  else if(appleMobile()&&!installed())pushState='install';
  else if(Notification.permission==='denied')pushState='denied';
  else try{serviceRegistration=await navigator.serviceWorker.ready;pushSubscription=await serviceRegistration.pushManager.getSubscription();
    // iOS can drop a subscription. Restore it when this person already enabled push on this device.
    if(Notification.permission==='granted'&&localStorage.getItem('home.push')===me.user.id&&!pushSubscription)try{await subscribePush();}catch{}
    pushState=pushSubscription&&(await api('/push/status',{endpoint:pushSubscription.endpoint})).subscribed?'enabled':'disabled';}catch{pushState='error';}
  showPush();
}
async function enablePush(){
  // Permission must be requested synchronously from the user's tap on Safari.
  const permission=await Notification.requestPermission();
  if(permission!=='granted'){pushState=permission==='denied'?'denied':'disabled';showPush();return false;}
  serviceRegistration=await navigator.serviceWorker.ready;
  if(pushSubscription)await pushSubscription.unsubscribe();
  await subscribePush();localStorage.setItem('home.push',me.user.id);pushState='enabled';showPush();return true;
}
async function subscribePush(){
  const {publicKey}=await api('/push/key');const bytes=Uint8Array.from(atob(publicKey.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  pushSubscription=await serviceRegistration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});
  try{await api('/push/subscribe',{subscription:pushSubscription.toJSON()});}catch(e){await pushSubscription.unsubscribe();pushSubscription=null;throw e;}
}
async function disablePush(){localStorage.removeItem('home.push');if(pushSubscription){await api('/push/unsubscribe',{endpoint:pushSubscription.endpoint});await pushSubscription.unsubscribe();pushSubscription=null;}pushState='disabled';}

let theme=localStorage.getItem('home.theme')||'system';
function applyTheme(value){
  theme=['light','dark','system'].includes(value)?value:'system';
  document.documentElement.dataset.theme=theme;
  localStorage.setItem('home.theme',theme);
  const dark=theme==='dark'||theme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches;
  document.querySelector('meta[name="theme-color"]').content=dark?'#141b17':'#f4f6f3';
}
applyTheme(theme);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>applyTheme(theme));
function languageControl(plain=false){ // Without the visible label where space is short.
  return '<label class="language">'+(plain?'<span class="sr-only">'+tr('Language')+'</span>':tr('Language'))+'<select data-language>'+Object.entries(languages).map(([key,name])=>'<option value="'+key+'" '+(lang===key?'selected':'')+'>'+name+'</option>').join('')+'</select></label>';
}
document.addEventListener('change',async e=>{
  const control=e.target;
  if(!control.matches('[data-language]'))return;
  if(!dirtyGuard()){control.value=lang;return;}
  control.disabled=true;
  try{
    if(me)await api('/language',{language:control.value});
    localStorage.setItem('home.lang',control.value);
    location.reload();
  }catch(error){control.value=lang;control.disabled=false;notify(error.message);}
});
function themeControl(){return `<div class="theme-picker" role="group" aria-label="${tr("Appearance")}">`+['light','dark','system'].map(value=>'<button type="button" data-action="theme" data-theme="'+value+'" aria-pressed="'+(theme===value)+'">'+tr(value[0].toUpperCase()+value.slice(1))+'</button>').join('')+'</div>';}
const TABS=['home','chores','payments','shopping'];
const PAGES={home:tr("Home"),chores:tr("Chores"),payments:tr("Payments"),fund:tr("Fund"),shopping:tr("Shopping"),rules:tr("House rules"),settings:tr("Settings")};
const tabOf=p=>p==='fund'?'payments':p; // The fund lives under Payments in the phone dock.
let previousPage='home';
function setPill(value,animate) {const tabs=$('.mobile-tabs');if(!tabs)return;tabs.classList.toggle('tracking',!animate);tabs.style.setProperty('--pill',value);}
function highlightTab(p){$$('.mobile-tabs .nav-button').forEach(b=>b.classList.toggle('active',b.dataset.page===tabOf(p)));}
const pager=createPager({
  neighbours(){if(!data)return {};const i=TABS.indexOf(page);return i<0?{previous:page==='fund'?'payments':'home'}:{previous:TABS[i-1],next:TABS[i+1]};},
  paint:p=>data?pageContent(p):'',
  progress(target,amount,animate){const from=TABS.indexOf(tabOf(page)),to=TABS.indexOf(tabOf(target));if(from>=0&&to>=0)setPill(from+(to-from)*amount,animate);highlightTab(amount>.5?target:page);},
  commit(target){show(target,false);}
});
function show(next,animateNav=true){if(page==='home'&&next!=='home')leaveHome();if(next!==page)paymentsTab='open';previousPage=page;page=next;render(animateNav);window.scrollTo({top:0,behavior:'instant'});$('#main').focus({preventScroll:true});}
function navigate(next,{slide=true}={}){
  closeModal();if(next===page){window.scrollTo({top:0,behavior:still()?'instant':'smooth'});return;}
  const order=Object.keys(PAGES);if(slide&&data&&pager.slide(next,order.indexOf(next)>order.indexOf(page)?1:-1))return;show(next);
}
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const menuButton=(label,name,action,extra='',cls='')=>`<button type="button" class="menu-row ${cls}" data-action="${action}" ${extra}>${icon(name)}<span>${esc(label)}</span></button>`;
function showMore(){modal(tr("More"), '<div class="record-menu">'+(data?menuButton(tr("Shared fund"),'fund','navigate','data-page="fund"')+menuButton(tr("House rules"),'rules','navigate','data-page="rules"'):'')+menuButton(tr("Settings"),'settings','navigate','data-page="settings"')+menuButton(tr("Create household"),'plus','create-household')+`</div><h3 class="appearance-label">${tr("Appearance")}</h3>`+themeControl()+'<div class="record-menu separated">'+btn(tr("Sign out"),'logout','','danger')+'</div>','more-menu');$('.mobile-more')?.setAttribute('data-open','true');}

const fragment=new URLSearchParams(location.hash.slice(1));
let pendingToken=fragment.has('verify')?{kind:'verify',value:fragment.get('verify')}:fragment.has('reset')?{kind:'reset',value:fragment.get('reset')}:null;
if(fragment.has('invite'))sessionStorage.setItem('home.invite',fragment.get('invite'));
// Notifications open the page they are about.
function openTarget(params){const p=params.get('open'),h=params.get('h');if(h)household=h;overviewRequested=p==='overview';return Object.hasOwn(PAGES,p)?p:'home';}
// Every page has its own link, such as /#chores, so a refresh stays on it. Home is plain /.
const pageHash=p=>'#'+p;
function linkedPage(){const p=location.hash.slice(1)||'home';return Object.hasOwn(PAGES,p)?p:null;}
// The installed app keeps no back history: swiping from the screen edge already changes page there.
function linkPage(replace=installed()){
  if(returning||location.hash===pageHash(page))return; // While leaving a dialog's entry, the page is linked once that is done.
  if(history.state?.sheet){leaveSheetEntry();return;}
  history[replace?'replaceState':'pushState'](null,'',location.pathname+pageHash(page));
}
// An open dialog has its own history entry, so the phone's Back button closes the dialog instead of changing page.
let returning=false;
if(history.state?.sheet)history.replaceState(null,'');
function addSheetEntry(){if(!returning&&!history.state?.sheet)history.pushState({sheet:true},'');}
function leaveSheetEntry(){if(!returning&&history.state?.sheet){returning=true;history.back();}}
window.addEventListener('popstate',()=>{
  const dialog=$('#dialog');
  if(returning){
    returning=false;
    if(!me)history.replaceState(null,'','#'+authMode);else linkPage();
    if(dialog.open)addSheetEntry();
    return;
  }
  if(history.state?.sheet){if(!dialog.open)leaveSheetEntry();return;} // Forward has nothing to reopen.
  if(dialog.open){leaveDialog();if(dialog.open)addSheetEntry();}
});
page=fragment.has('open')?openTarget(fragment):linkedPage()||'home';
const authRoute=['login','forgot','register','resend'].includes(location.hash.slice(1));
if(authRoute)authMode=location.hash.slice(1);
else linkPage(true); // Also takes email tokens out of the address bar.
window.addEventListener('hashchange',()=>{
  if(!me&&!pendingToken&&['','#start','#login','#forgot','#register','#resend'].includes(location.hash)){location.reload();return;}
  const params=new URLSearchParams(location.hash.slice(1));
  if(['invite','reset','verify','open'].some(k=>params.has(k))){
    if(dirtyGuard())location.reload();else linkPage(true);
    return;
  }
  const next=linkedPage();
  if(!next||next===page){linkPage(true);return;}
  if(!me||pendingToken){page=next;return;}
  if(!dirtyGuard()){linkPage(true);return;}
  closeModal();show(next,false);
});

// The browser's own messages ("Failed to fetch") say nothing useful. A change without an answer may or may not have arrived.
async function request(url,options={}){
  try{return await fetch(url,options);}
  catch{throw new Error(options.method&&options.method!=='GET'?tr("No answer from Home, so the change is not confirmed. Check your connection and try again."):tr("Could not reach Home. Check your connection and try again."));}
}
async function readJson(response){
  try{return await response.json();}
  catch{const error=new Error(tr("Home is having problems right now. Try again in a moment."));error.status=response.status;throw error;}
}
async function api(path,body,method=body===undefined?'GET':'POST') {
  if(!navigator.onLine)throw new Error(tr("You are offline. Reconnect to save changes."));
  const response=await request('/api'+path,{method,credentials:'same-origin',headers:body===undefined?{}:{'Content-Type':'application/json','X-Home-Request':'1'},body:body===undefined?undefined:JSON.stringify(body)});
  if(response.status===401&&me)signOut();
  const result=await readJson(response);if(!response.ok){const error=new Error(tr(result.error)||tr("Could not complete this request."));error.status=response.status;throw error;}return result;
}
function notify(message){clearTimeout(noticeTimer);$('#notice').textContent=message;noticeTimer=setTimeout(()=>$('#notice').textContent='',5000);}
const btn=(label,action,extra='',cls='')=>`<button type="button" class="${cls}" data-action="${action}" ${extra}>${esc(label)}</button>`;
const field=(label,name,type='text',value='',extra='')=>`<div class="field"><label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label></div>`;
const select=(label,name,options,value='',extra='')=>`<div class="field"><label>${label}<select name="${name}" ${extra}>${options.map(o=>`<option value="${esc(o.value)}" ${o.value===value?'selected':''}>${esc(o.label)}</option>`).join('')}</select></label></div>`;
// Opens in a new tab, so a half-filled form is not lost.
const legalLinks=()=>`<a href="/vilkar" target="_blank">${tr("Terms")}</a> · <a href="/personvern" target="_blank">${tr("Privacy")}</a>`;
const vippsField=value=>field(tr("Vipps number (optional)"),'vipps','tel',value?phoneNumber(value):'',`inputmode="tel" autocomplete="tel-national" maxlength="20" placeholder="${tr("e.g. 912 34 567")}"`);
const phoneNumber=n=>n.replace(/^(\d{3})(\d{2})(\d{3})$/,'$1 $2 $3');
const vippsLink=number=>number?`https://qr.vipps.no/28/2/01/031/47${number}?v=1`:'vipps://';
const vippsOf=uid=>data.members.find(m=>m.id===uid)?.vipps;
function vippsPrompt(){return me.user.vipps?'':`<section class="section prompt"><span class="item-symbol">${graphic('card')}</span><div class="row-main"><p class="row-title">${tr("Add your Vipps number so the others can pay you")}</p><div class="row-actions">${btn(tr("Add number"),'add-vipps','','primary small')}</div></div></section>`;}
const memberOptions=()=>data.members.map(m=>({value:m.id,label:m.name}));
const memberName=uid=>data?.members.find(m=>m.id===uid)?.name||tr("Former member");
const name=uid=>esc(memberName(uid));
const empty=(message,art='')=>art?`<div class="empty-state">${illustration(art)}<p>${esc(message)}</p></div>`:`<p class="empty">${esc(message)}</p>`;
function initials(uid){
  const n=memberName(uid).trim(),words=n.split(/\s+/);
  const clash=data.members.some(m=>m.id!==uid&&m.name[0]?.toUpperCase()===n[0]?.toUpperCase());
  return (words.length>1?words[0][0]+words.at(-1)[0]:n.slice(0,clash?2:1)).toUpperCase();
}
const avatar=(uid,cls='')=>{const i=data.members.map(m=>m.id).sort().indexOf(uid);return `<span class="avatar tone-${i<0?'none':i%6} ${cls}" aria-hidden="true">${data.members.find(m=>m.id===uid)?.picture?`<img alt="" src="/api/h/${household}/members/${uid}/picture?v=${data.members.find(m=>m.id===uid).picture}">`:esc(initials(uid))}</span>`;};
// Outside the page, so a refresh while the photo picker is open cannot remove it.
const pictureInput=Object.assign(document.createElement('input'),{type:'file',accept:'image/*',id:'picture-file',hidden:true});document.body.append(pictureInput);
pictureInput.addEventListener('change',async()=>{
  const file=pictureInput.files[0];if(!file)return;
  try{await api('/picture',{data:await squarePicture(file)});notify(tr("Picture saved."));await reload();}catch(e){notify(e.message);}finally{pictureInput.value='';}
});
// Cropped and redrawn here, so the original photo and its location never leave the device.
// Phone photos are often far larger than a receipt needs. About four megapixels keeps small print readable.
async function smallerReceipt(file){
  if(!file.type.startsWith('image/')||file.size<700000)return file;
  const url=URL.createObjectURL(file);
  try{
    const image=new Image();image.src=url;await image.decode();
    const {naturalWidth:w,naturalHeight:h}=image,scale=Math.min(1,Math.sqrt(4e6/(w*h))),canvas=document.createElement('canvas'),context=canvas.getContext('2d');
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.imageSmoothingQuality='high';
    context.drawImage(image,0,0,canvas.width,canvas.height);
    const small=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.85));
    return small&&small.size<file.size?small:file;
  }catch{return file;}finally{URL.revokeObjectURL(url);}
}
async function squarePicture(file){
  const url=URL.createObjectURL(file);
  try{
    const image=new Image();image.src=url;await image.decode();
    const {naturalWidth:w,naturalHeight:h}=image,side=Math.min(w,h),canvas=document.createElement('canvas'),context=canvas.getContext('2d');if(!side)throw new Error();
    canvas.width=canvas.height=256;context.fillStyle='#fff';context.fillRect(0,0,256,256);context.imageSmoothingQuality='high';
    context.drawImage(image,(w-side)/2,(h-side)/2,side,side,0,0,256,256);return canvas.toDataURL('image/jpeg',.85).split(',')[1];
  }catch{throw new Error(tr("This picture could not be read. Try a JPEG or PNG."));}finally{URL.revokeObjectURL(url);}
}
const admin=()=>data&&data.role!=='member';
const formError='<p class="error" role="alert"></p>';
const actions=(label=tr("Save"))=>`${formError}<div class="actions">${btn(tr("Cancel"),'close')}<button class="primary" type="submit">${label}</button></div>`;
function invitationCards(){
  return (me.invitations||[]).map(i=>`<section class="section"><h2>${tr("Household invitation")}</h2><p class="invite-name">${esc(i.name)}</p>${btn(tr("Join household"),'accept-invite',`data-invitation="${esc(i.id)}"`,'primary')}</section>`).join('');
}
function heading(title,subtitle='',button=''){return `<header class="page-head"><div><h1>${esc(title)}</h1>${subtitle?`<p class="muted">${esc(subtitle)}</p>`:''}</div>${button}</header>`;}
function modal(title,content,kind=''){const d=$('#dialog');d.style.removeProperty('--drag');d.className=kind;d.innerHTML=`<div class="dialog-head"><h2 id="dialog-title" tabindex="-1" autofocus>${esc(title)}</h2><button type="button" class="quiet" data-action="close" aria-label="${tr("Close dialog")}">${icon('close')}</button></div>${content}`;if(!d.open){behind=matchMedia('(hover: none)').matches?{page,top:scrollY}:null;d.showModal();addSheetEntry();}d.scrollTop=0;d.scrollLeft=0;if(matchMedia('(pointer: fine)').matches)setTimeout(()=>$('input:not([type=checkbox]):not([type=hidden]),select,button[type=submit]',d)?.focus(),30);}
// Safari moves the page behind a sheet to make room for the keyboard and leaves it there. Put it back once the keyboard is gone.
// Safari ignores a scroll to exactly where the page was, so land on the pixel next to it.
let behind=null;
function restoreBehind(){
  if(!behind||$('#dialog').open||innerHeight-(window.visualViewport?.height??innerHeight)>100)return;
  const {page:from,top}=behind;behind=null;
  if(from===page&&Math.abs(scrollY-top)>2)window.scrollTo({top:top>1?top-1:top+1,behavior:'instant'});
}
$('#dialog').addEventListener('close',restoreBehind);
$('#dialog').addEventListener('close',()=>{if(!$('#dialog').open)leaveSheetEntry();});
window.visualViewport?.addEventListener('resize',restoreBehind);
document.addEventListener('touchstart',()=>{if(!$('#dialog').open)behind=null;},{passive:true});
function closeModal(){const d=$('#dialog');if(d.open)d.close();}
// Every way a person can dismiss a dialog goes through here. Filters have nothing to lose.
function leaveDialog(){
  const form=$('#dialog[open] form[data-dirty]');
  if(!form||['ledger','download'].includes(form.dataset.form)||confirm(tr("Leave this form and discard unsaved changes?")))closeModal();
}
function renderAuth(){
  painted='';document.querySelector('meta[name="theme-color"]').content='#0f4034';
  if(!pendingToken)history.replaceState(null,'','#'+authMode);
  let mode=pendingToken?.kind||authMode;
  const titles={login:tr("Sign in"),register:tr("Create account"),forgot:tr("Reset password"),resend:tr("Resend verification"),verify:tr("Verify email"),reset:tr("Choose a new password")};
  let fields='';
  if(mode==='register')fields+=field(tr("Name"),'name','text','','required maxlength="80" autocomplete="name"');
  if(['login','register','forgot','resend'].includes(mode))fields+=field(tr("Email"),'email','email','','required maxlength="254" autocomplete="email" placeholder="name@example.com"');
  if(['login','register','reset'].includes(mode))fields+=field(mode==='reset'?tr("New password"):tr("Password"),'password','password','',`required ${mode==='login'?'':'minlength="12"'} maxlength="128" autocomplete="${mode==='login'?'current-password':'new-password'}"`);
  if(mode==='register')fields+=vippsField()+`<p class="fine muted">${tr("By creating an account, you confirm that you are at least 18 and accept the terms.")} ${legalLinks()}</p>`;
  if(mode==='verify')fields=`<p>${tr("Confirm your email address to use Home.")}</p>`;
  $('#app').innerHTML=`<main id="main" class="auth sign-in">${brand}<div class="sign-card"><h1>${titles[mode]}</h1>${feedback?`<p class="feedback" role="status">${esc(feedback)}</p>`:''}<form data-form="auth" data-mode="${mode}">${fields}${formError}<button class="primary">${mode==='verify'?tr("Verify email"):mode==='forgot'||mode==='resend'?tr("Send email"):titles[mode]}</button></form><div class="auth-links">${btn(mode==='login'?(location.hostname==='home.robfin.no'?tr('Invitation only'):tr("Create account")):tr("Back to sign in"),'auth',`data-mode="${mode==='login'?'register':'login'}"`,'quiet')}${mode==='login'?btn(tr("Forgot password?"),'auth','data-mode="forgot"','quiet'):''}</div>${mode==='register'?`<p class="fine muted">${tr("Use at least 12 characters. You’ll need to verify your email. Only members of your households can see your Vipps number.")}</p>`:''}${sessionStorage.getItem('home.invite')?`<p class="fine muted">${tr("Sign in or register with the email address that received the invitation.")}</p>`:''}</div><div class="sign-foot">${pendingToken?'':languageControl(true)}<span>${legalLinks()}</span></div></main>`;
}
const pageContent=p=>({home:renderHome,chores:renderChores,payments:renderPayments,fund:renderFund,shopping:renderShopping,rules:renderRules,settings:renderSettings}[p])();
// Redraws everything around a form while the form itself stays in place, so text, focus and the phone keyboard survive.
let painted='';
function paintAround(root,fresh,keep,match){
  const old=[...root.childNodes].find(n=>n.contains(keep)),next=[...fresh.childNodes].find(n=>n.contains(match));
  while(root.firstChild!==old)root.firstChild.remove();
  while(root.lastChild!==old)root.lastChild.remove();
  const nodes=[...fresh.childNodes],at=nodes.indexOf(next);
  old.before(...nodes.slice(0,at));old.after(...nodes.slice(at+1));
  if(old!==keep){old.className=next.className;paintAround(old,next,keep,match);}
}
function paint(html){
  const app=$('#app'),view=household+'/'+page,keep=painted===view&&($('form[data-dirty]',app)||document.activeElement?.closest?.('#app form'));
  const fresh=document.createElement('div');fresh.innerHTML=html;
  const match=keep&&$$('form',fresh).find(f=>f.dataset.form===keep.dataset.form&&f.dataset.id===keep.dataset.id);
  if(match){$('#goods',keep)?.replaceChildren(...$('#goods',match).childNodes);paintAround(app,fresh,keep,match);}
  else app.replaceChildren(...fresh.childNodes);
  painted=view;
}
function render(animateNav=false){
  if(!me||pendingToken){renderAuth();return;}
  if($('.sign-in'))applyTheme(theme);
  if(!linkedPage())linkPage(true);
  linkPage();
  const nav=Object.keys(PAGES).map(n=>`<a class="nav-button ${page===n?'active':''}" href="/${pageHash(n)}" data-action="navigate" data-page="${n}" ${page===n?'aria-current="page"':''}>${icon(n)}<span>${PAGES[n]}</span></a>`).join('');
  const dock=TABS.map(n=>`<button class="nav-button ${tabOf(page)===n?'active':''}" data-action="navigate" data-page="${n}" ${page===n?'aria-current="page"':''}>${icon(n)}<span>${PAGES[n]}</span></button>`).join('');
  let content;
  if(!me.user.verified)content=heading(tr("Verify your email"))+`<p>${tr("Check your inbox before creating or joining a household.")}</p>${btn(tr("Resend verification"),'resend-logged','','primary')} ${btn(tr("Check verification"),'reload')}`;
  else if(!data)content=heading(tr("Move in"))+invitationCards()+
    (!me.invitations?.length?`<p>${tr("Waiting for an invitation? Check that you signed in with the invited address.")}</p>`:'')+
    `<section class="section"><p class="muted">${tr("Signed in as")} ${esc(me.user.email)}</p><div class="row-actions">${btn(tr("Refresh invitations"),'reload')}${btn(tr("Switch account"),'logout','','quiet')}</div></section>`+btn(tr("Create household"),'create-household');
  else content=(page==='home'?invitationCards():'')+pageContent(page);
  paint(`<div class="layout"><aside class="sidebar">${brand}<nav aria-label="${tr("Main navigation")}">${nav}</nav></aside><div class="workspace"><header class="topbar"><a href="/" class="mobile-brand" aria-label="Home.">${logo}<span>Home.</span></a><button class="household-trigger" type="button" data-action="households" aria-label="${tr("Switch household")}" aria-haspopup="dialog"><span>${esc(me.households.find(h=>h.id===household)?.name||tr("Households"))}</span><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 8 4 4 4-4"/></svg></button><div class="account"><span class="account-name meta">${esc(me.user.name)}</span>${data?avatar(me.user.id):''}${btn(tr("Sign out"),'logout','','quiet small')}</div></header>${!navigator.onLine?`<div class="notice-strip" role="status">${tr("You’re offline. Reconnect to load and save changes.")}</div>`:''}<div class="pager"><main id="main" class="content ${['settings','rules'].includes(page)?' settings-page':''}" tabindex="-1">${content}</main></div></div><nav class="mobile-dock" aria-label="${tr("Mobile navigation")}"><div class="mobile-tabs" data-selected="${TABS.includes(tabOf(page))?'tab':'none'}">${dock}</div><button class="mobile-more ${['settings','rules'].includes(page)?'active':''}" type="button" data-action="more" aria-label="${tr("More")}" aria-haspopup="dialog"><span class="more-symbol">${icon('more')}${icon('close')}</span><span>${tr("More")}</span></button></nav></div>`);
  if(!data){
    $('.mobile-dock')?.remove();$('.sidebar nav')?.remove();$('.pager')?.classList.remove('pager');
    $('#main').insertAdjacentHTML('beforeend',languageControl());
    if(!me.user.verified)$('#main').insertAdjacentHTML('beforeend',btn(tr("Switch account"),'logout','','quiet'));
  }
  observeDigest();
  const pill=TABS.indexOf(tabOf(page)),before=TABS.indexOf(tabOf(previousPage));
  if(pill>=0){if(animateNav&&before>=0){setPill(before,false);getComputedStyle($('.mobile-tabs'),'::before').transform;requestAnimationFrame(()=>setPill(pill,true));}else setPill(pill,false);}
  document.title=`${data?data.household.name+' · ':''}Home.`;
}
const everyDays=n=>({1:tr("Every day"),7:tr("Every week"),14:tr("Every two weeks"),28:tr("Every four weeks")}[n]||tr('repeat.days',{count:Number(n)}));
function exchangeFor(c){return c.swap_for?data.chores.find(x=>x.id===c.swap_for):null;}
function terms(c,incoming){
  const other=exchangeFor(c),person=name(incoming?c.assignee:c.swap_to);
  if(!incoming&&c.assignee!==me.user.id)return `<p>${tr('swap.waiting',{name:name(c.swap_to)})}</p>`;
  const task=(t,yours)=>`<div class="trade-task${yours?' yours':''}">
    ${graphic(t.picture||matchArt(t.title)||'chores')}
    <div><span>${yours?tr("You take"):tr('swap.label',{name:person})}</span><strong>${esc(t.title)}</strong><small>${tr("Due")} ${fmt(t.due)}</small></div>
  </div>`;
  const arrows='<svg class="trade-arrows" aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h17l-4-4M21 16H4l4 4"/></svg>';
  const note=!c.swap_id&&c.repeat_days&&c.rotation.includes(c.swap_to)&&c.rotation_mode==='order'?tr("Earlier request. A later turn may be repaid."):tr("Nothing in return. This turn only.");
  return `<div class="swap-terms">${other?`<div class="trade-pair">${task(incoming?c:other,true)}${arrows}${task(incoming?other:c,false)}</div>`:`${task(c,incoming)}<p class="fine muted">${note}</p>`}</div>`;

}
function swapButtons(c){
  const attrs=`data-id="${c.id}" data-request="${c.swap_id||''}"`;
  return `<div class="row-actions">${btn(tr("Decline"),'decline-swap',attrs,'small')}${btn(c.swap_for?tr("Accept trade"):tr("Accept"),'accept-swap',attrs,'primary small')}</div>`;
}
function requests(){
  const pending=data.chores.filter(c=>!c.done&&c.swap_to===me.user.id);
  if(!pending.length)return '';
  return `<section class="section requests"><h2>${tr("Requests for you")}</h2>${pending.map(c=>`<div class="swap-card"><div class="swap-requester">${avatar(c.assignee)}<span><strong>${name(c.assignee)}</strong> ${c.swap_for?tr("wants to trade"):tr("needs cover")}</span></div>${terms(c,true)}${swapButtons(c)}</div>`).join('')}</section>`;
}
function swapForm(c){
  const options=memberOptions().filter(m=>m.value!==me.user.id);
  modal(tr("Swap or ask for help"),`<form data-form="swap" data-id="${c.id}">
    <p>${tr("Your chore")} · <strong>${esc(c.title)}</strong> · ${fmt(c.due)}</p>
    ${select(tr("Who should take it?"),'user_id',options)}
    <div id="exchange-choice"></div>
    <p class="fine muted">${tr("It stays yours until they accept. Only the current turn changes. If someone else is available in the rotation, you won’t get the same chore twice in a row.")}</p>
    ${actions(tr("Send request"))}</form>`);
  const form=$('form[data-form=swap]');
  const refresh=()=>{
    const uid=form.elements.user_id.value;
    const items=data.chores.filter(x=>!x.done&&x.assignee===uid&&!x.swap_to);
    const choices=[{value:'',label:tr("Nothing in return")},...items.map(x=>({value:x.id,label:x.title+' · '+fmt(x.due)}))];
    $('#exchange-choice').innerHTML=select(tr("What will you do in return?"),'exchange',choices)+'<p class="exchange-summary"></p>';
    const explain=()=>{
      const other=items.find(x=>x.id===form.elements.exchange.value);
      $('.exchange-summary').textContent=tr('swap.other',{name:memberName(uid),task:c.title})+' '+(other?tr('swap.mine',{task:other.title}):tr("No chore in return.")+(items.length?'':` ${tr("No chores available to trade.")}`));
    };
    form.elements.exchange.onchange=explain;explain();
  };
  form.elements.user_id.onchange=refresh;refresh();
}
function choreRow(c){
  const who=c.done&&c.completed_by||c.assignee,canComplete=!c.done&&c.assignee===me.user.id;
  const later=c.upcoming||[],turns=later.length?`<div class="turns"><span class="turns-label">${dots([tr("Next"),later[0].user_id===me.user.id?tr("You"):memberName(later[0].user_id),fmt(later[0].due)].join(' · '))}</span></div>`:!c.done&&c.repeat_days&&c.rotation_mode==='fair'&&c.rotation.length>1?`<div class="turns"><span class="turns-label">${tr("Next: whoever has done least")}</span></div>`:'';
  const swap=!c.done&&c.swap_to?`<span class="swap-note">${c.swap_to===me.user.id?tr("Awaiting your reply"):tr('swap.pending',{name:name(c.swap_to)})}</span>`:'';
  return `<div class="row chore-row ${c.done?'done':''}">${canComplete?`<button class="complete-button" type="button" data-action="complete" data-id="${c.id}" aria-label="${tr("Complete")} ${esc(c.title)}">${icon('check')}</button>`:c.done?`<span class="complete-mark is-done" aria-hidden="true">${icon('check')}</span>`:avatar(who)}${graphic(c.picture||matchArt(c.title)||'chores')}<div class="row-main"><div class="row-title">${esc(c.title)}</div><div class="meta dots"><span>${canComplete?tr("You"):name(who)}</span><span class="${!c.done?dateClass(c.due):''}">${c.due===day()?tr("Today"):c.done?fmt(c.due):dateLabel(c.due)}</span>${swap}</div>${turns}</div>${!c.done||c.canManage||c.canUndo?`<button class="icon-button row-more" type="button" data-action="chore-menu" data-id="${c.id}" aria-label="${tr("Actions for")} ${esc(c.title)}">${icon('more')}</button>`:''}</div>`;
}
function remaining(e,uid,pending=false){if(e.voided||e.payer===uid)return 0;const share=e.shares.find(s=>s.user_id===uid)?.amount||0;return share-e.settlements.filter(s=>s.payer===uid&&(s.status==='confirmed'||pending&&s.status==='sent')).reduce((a,s)=>a+s.amount,0);}
function totals(){let owe=0,owed=0;for(const e of data.expenses){if(e.voided)continue;if(e.payer===me.user.id)owed+=e.shares.reduce((n,s)=>n+remaining(e,s.user_id),0);else owe+=remaining(e,me.user.id,true);}for(const {d} of openDues())if(d.user_id===me.user.id&&d.status==="due")owe+=d.amount;return {owe,owed};}
const openDues=()=>data.funds.filter(f=>!f.closed).flatMap(f=>f.dues.filter(d=>['due','sent'].includes(d.status)).map(d=>({f,d})));
const every=f=>tr('repeat.'+f.interval_unit,{count:Number(f.interval_count)});
const nextPayment=()=>[...data.expenses.filter(e=>remaining(e,me.user.id,true)>0),...openDues().filter(({d})=>d.user_id===me.user.id&&d.status==='due').map(({d})=>d)].map(x=>x.due).sort()[0];
// What the others still owe me, one line per person. Money marked as sent is under “Confirm receipt” instead.
function owedBy(uid){return data.expenses.filter(e=>!e.voided&&e.payer===me.user.id).map(e=>({e,left:remaining(e,uid,true)})).filter(x=>x.left>0).sort((a,b)=>a.e.due.localeCompare(b.e.due));}
const debtors=()=>[...new Set(data.expenses.filter(e=>e.payer===me.user.id).flatMap(e=>e.shares.map(s=>s.user_id)))].filter(uid=>uid!==me.user.id).map(uid=>({uid,rows:owedBy(uid)})).filter(p=>p.rows.length);
function owedSection(){
  const rows=debtors().map(({uid,rows})=>payRow('owed-person',uid,avatar(uid),memberName(uid),tr('expenses.count',{count:rows.length}),rows.reduce((n,x)=>n+x.left,0)));
  return rows.length?`<section class="section"><div class="section-head"><h2>${tr("Owed to you")}</h2></div>${rows.join('')}</section>`:'';
}
function owedSheet(uid){
  const rows=owedBy(uid);
  modal(memberName(uid),`<p>${tr("Owed to you")} · <strong>${kr(rows.reduce((n,x)=>n+x.left,0))}</strong></p>${rows.map(({e,left})=>`<div class="row"><div class="row-main">${esc(e.title)}<div class="meta">${tr("Due")} ${fmt(e.due)}</div></div><strong>${kr(left)}</strong></div>`).join('')}`);
}
// Everything I still have to pay, one line per person and one per fund contribution.
function toPay(){
  const people=new Map();
  for(const e of data.expenses){const left=remaining(e,me.user.id,true);if(left<=0)continue;const p=people.get(e.payer)||{uid:e.payer,amount:0,count:0,due:e.due};p.amount+=left;p.count++;if(e.due<p.due)p.due=e.due;people.set(e.payer,p);}
  return [...[...people.values()].map(p=>({due:p.due,html:payRow('pay-person',p.uid,avatar(p.uid),memberName(p.uid),tr('expenses.count',{count:p.count})+' · '+dateLabel(p.due),p.amount,p.due)})),
    ...openDues().filter(({d})=>d.user_id===me.user.id&&d.status==='due').map(({f,d})=>({due:d.due,html:payRow('due-menu',d.id,`<span class="item-symbol">${graphic('coins')}</span>`,f.name,`${tr("Contribution")} · `+dateLabel(d.due),d.amount,d.due)}))].sort((a,b)=>a.due.localeCompare(b.due)).map(x=>x.html);
}
const payRow=(action,record,symbol,title,context,amount,due='')=>`<button type="button" class="payment-row" data-action="${action}" data-id="${record}">${symbol}<span class="row-main"><span class="row-title">${esc(title)}</span><span class="meta ${due&&due<day()?'overdue':''}">${dots(context)}</span></span><strong class="money">${kr(amount)}</strong><span class="chevron">${icon('next')}</span></button>`;
// Repayments awaiting an answer. One transfer that covers several expenses is one entry.
function sentPayments(){
  const batches=new Map();
  for(const e of data.expenses)if(!e.voided)for(const s of e.settlements)if(s.status==='sent'){
    const p=batches.get(s.batch)||{id:s.batch,payer:s.payer,recipient:e.payer,amount:0,items:[]};
    p.amount+=s.amount;p.items.push({title:e.title,amount:s.amount});batches.set(s.batch,p);
  }
  return [...batches.values()];
}
const coveredBy=p=>p.items.length===1?p.items[0].title:tr('expenses.count',{count:p.items.length});
function reviewPayment(id){
  const p=sentPayments().find(p=>p.id===id);if(!p){notify(tr("This repayment has already been processed."));reload({quiet:true});return;}
  const own=p.payer===me.user.id,attrs=`data-id="${p.id}" data-total="${plain(p.amount)}"`;
  const list=p.items.length>1?p.items.map(i=>`<div class="row"><div class="row-main">${esc(i.title)}</div><strong>${kr(i.amount)}</strong></div>`).join(''):`<p class="muted">${esc(p.items[0].title)}</p>`;
  modal(own?tr("Awaiting confirmation"):tr("Confirm repayment"),(own?`<p>${tr("You marked")} ${kr(p.amount)} ${tr("as paid.")} ${name(p.recipient)} ${tr("has not confirmed it yet.")}</p>`:`<p>${name(p.payer)} · <strong>${kr(p.amount)}</strong></p>`)+list+`<div class="record-menu">${own?btn(tr("I haven’t paid after all"),'withdraw',attrs):btn(tr("Confirm receipt"),'confirm',attrs,'primary')+btn(tr("Reject repayment"),'reject',attrs,'danger')}</div>${formError}`);
}
function waitingSection(){
  const rows=[...sentPayments().filter(p=>p.payer===me.user.id).map(p=>payRow('review-repayment',p.id,avatar(p.recipient),memberName(p.recipient),coveredBy(p)+` · ${tr("Marked as sent")}`,p.amount)),
    ...openDues().filter(({d})=>d.status==='sent'&&d.user_id===me.user.id).map(({f,d})=>payRow('due-menu',d.id,avatar(f.holder),memberName(f.holder),f.name+` · ${tr("Marked as sent")}`,d.amount))];
  return rows.length?`<section class="section"><div class="section-head"><h2>${tr("Awaiting confirmation")}</h2></div>${rows.join('')}</section>`:'';
}
function toPaySection(){
  const rows=toPay(),mine=data.expenses.filter(e=>!e.voided).flatMap(e=>e.settlements).filter(s=>s.payer===me.user.id),settled=mine.some(s=>s.status==='confirmed')&&!mine.some(s=>s.status==='sent')&&!openDues().some(({d})=>d.user_id===me.user.id);
  if(!rows.length&&(waitingSection()||confirmSection()))return '';
  return `<section class="section"><div class="section-head"><h2>${tr("To pay")}</h2></div>${rows.join('')||(settled?empty(tr("Everything is settled."),'settled'):empty(tr("Nothing to pay.")))}</section>`;}
function confirmSection(){
  const rows=[...sentPayments().filter(p=>p.recipient===me.user.id).map(p=>payRow('review-repayment',p.id,avatar(p.payer),memberName(p.payer),coveredBy(p),p.amount)),
    ...openDues().filter(({f,d})=>f.holder===me.user.id&&d.status==='sent').map(({f,d})=>payRow('due-menu',d.id,avatar(d.user_id),memberName(d.user_id),f.name,d.amount))];
  return rows.length?`<section class="section"><div class="section-head"><h2>${tr("Confirm you received")}</h2></div>${rows.join('')}</section>`:'';
}
function fundSection(){const open=data.funds.filter(f=>!f.closed);return open.length?`<section class="section"><div class="section-head"><h2>${tr("Shared fund")}</h2></div>${open.map(f=>`<button type="button" class="payment-row" data-action="navigate" data-page="fund"><span class="item-symbol">${graphic('coins')}</span><span class="row-main"><span class="row-title">${esc(f.name)}</span><span class="meta">${tr("Held by")} ${name(f.holder)}</span></span><strong class="money ${f.balance<0?'overdue':''}">${kr(f.balance)}</strong><span class="chevron">${icon('next')}</span></button>`).join('')}</section>`:'';}
function summary(){
  const t=totals(),owe=kr(t.owe),owed=kr(t.owed),long=Math.max(owe.length,owed.length)>12; // Long amounts get a line each on a phone.
  return `<div class="summary ${page==='payments'?'compact':''} ${long?'long':''}"><div><span>${tr("Left to pay")}</span><strong>${owe}</strong></div><div><span>${tr("Owed to you")}</span><strong>${owed}</strong></div></div>`;
}
function renderHome(){
  const chores=data.chores.filter(c=>!c.done&&c.assignee===me.user.id).slice(0,3);
  const yours=`<section class="section"><div class="section-head"><h2>${tr("Your chores")}</h2>${btn(tr("View all"),'navigate','data-page="chores"','quiet small')}</div>${chores.map(choreRow).join('')||empty(tr("No chores due."))}</section>`;
  const first=nextPayment(),payFirst=first&&(!chores.length||first<chores[0].due); // The earliest deadline goes first.
  return heading(tr("Home"),new Intl.DateTimeFormat(locale,{weekday:'long',day:'numeric',month:'long'}).format(new Date()),graphic('house','page-graphic'))+summary()+`<div class="split-layout"><div>${requests()}${confirmSection()}${payFirst?toPaySection()+yours:yours+toPaySection()}${waitingSection()}</div><div>${recentActivity()}${vippsPrompt()}${pushPrompt()}${fundSection()}<section class="section"><div class="section-head"><h2>${tr("Shopping")}</h2>${btn(tr("Open list"),'navigate','data-page="shopping"','quiet small')}</div>${data.shopping.filter(s=>!s.checked).slice(0,3).map(s=>shoppingRow(s,false)).join('')||empty(tr("Nothing on the list."))}</section></div></div>`;
}
function completedChores(){
  return data.chores.filter(c=>c.done).sort((a,b)=>(b.completed_at||0)-(a.completed_at||0)||b.due.localeCompare(a.due)||b.id.localeCompare(a.id));
}
function renderCompleted(box,index=0){
  const rows=completedChores(),pages=Math.ceil(rows.length/10);
  const current=Math.max(0,Math.min(index,pages-1));
  const step=(label,n)=>btn(label,'completed-page',`data-index="${n}" ${n<0||n>=pages?'disabled':''}`,'small');
  const nav=pages>1?`<div class="completed-nav">${step(tr("Previous"),current-1)}<span class="meta" aria-live="polite">${tr('page.number',{current:current+1,total:pages})}</span>${step(tr("Next"),current+1)}</div>`:'';
  $('.completed-body',box).innerHTML=nav+rows.slice(current*10,current*10+10).map(choreRow).join('');
}
document.addEventListener('toggle',event=>{
  const box=event.target;
  if(box.matches?.('details.completed-history')&&box.isConnected&&box.open&&data)renderCompleted(box);
},true);

function renderChores(){
  const active=data.chores.filter(c=>!c.done),mine=active.filter(c=>c.assignee===me.user.id),others=active.filter(c=>!mine.includes(c));
  const completed=data.chores.filter(c=>c.done),since=Date.now()-30*86400000;
  const count=uid=>completed.filter(c=>c.completed_at>since&&(c.completed_by||c.assignee)===uid).length;
  const group=(title,rows)=>rows.length||rows===mine?`<section class="section chore-group ${rows===mine?'mine':''}"><div class="section-head"><h2>${title}</h2><span class="meta">${rows.length}</span></div>${rows.map(choreRow).join('')||empty(tr("You have no open chores."))}</section>`:'';
  return heading(tr("Chores"),'',btn(tr("Add chore"),'add-chore','','primary'))+btn(tr("Week plan"),'week','','week-trigger')+requests()+(active.length?group(tr("Your chores"),mine)+group(tr("Others’ chores"),others):`<section class="section">${empty(tr("No chores yet. Add the first one."),completed.length?'all-done':'week-ready')}</section>`)
    +`<section class="section"><div class="section-head"><h2>${tr("Household")}</h2>${btn(data.members.find(m=>m.id===me.user.id)?.away_until?tr("I’m back"):tr("I’m away"),'away',`data-id="${me.user.id}"`,'quiet small')}</div>${data.members.map(m=>`<div class="row">${avatar(m.id)}<div class="row-main"><div class="row-title">${esc(m.name)}</div><div class="meta">${m.away_until?`${tr("Away until")} `+fmt(m.away_until):count(m.id)+` ${tr("done, last 30 days")}`}</div></div>${admin()&&m.id!==me.user.id?btn(m.away_until?tr("Set as back"):tr("Set away"),'away',`data-id="${m.id}"`,'quiet small'):''}</div>`).join('')}</section>`
    +(completed.length?`<details class="section completed-history"><summary><strong>${tr("Completed")}</strong><span class="meta">${completed.length}</span></summary><div class="completed-body"></div></details>`:'');
}
function isSettled(e){
  return !e.voided&&e.shares.every(s=>remaining(e,s.user_id)===0);
}
function expenseGroups(){
  const active=[],settled=[],voided=[];
  for(const e of data.expenses.concat(extraExpenses)){
    (e.voided?voided:isSettled(e)?settled:active).push(e);
  }
  const history=(title,items)=>items.length?`<details class="section expense-history" data-group="${title}" ${items===settled?'open':''}>
    <summary><span>${title}</span><span class="meta">${items.length}${nextPage?` ${tr("loaded")}`:''}</span>${icon('next')}</summary>
    ${items.map(expenseDetail).join('')}</details>`:'';
  const open=active.length?`<section class="section"><div class="section-head"><h2>${tr("Not settled")}</h2></div>${active.map(expenseDetail).join('')}</section>`:
    data.expenses.length?'':'<section class="section">'+empty(tr("Add a purchase or bill to get started."),'receipt')+'</section>';
  const past=history(tr("Settled"),settled)+history(tr("Voided"),voided)+(nextPage?btn(tr("Load older expenses"),'older','','quiet'):'');
  return open&&past?`<div class="split-layout"><div>${open}</div><div>${past}</div></div>`:open+past;
}
function expenseDetail(e){
  const myDue=remaining(e,me.user.id),owed=e.payer===me.user.id?e.shares.reduce((n,share)=>n+remaining(e,share.user_id),0):0;
  const participates=e.shares.some(share=>share.user_id===me.user.id)||e.payer===me.user.id;
  const amount=e.voided?e.amount:myDue||owed||e.amount;
  const status=e.voided?tr("Voided"):isSettled(e)?tr("Settled"):myDue?(remaining(e,me.user.id,true)?tr("You owe"):tr("Sent · pending")):owed?tr("Owed to you"):participates?tr("Your part settled"):tr("Not included");
  const context=e.kind==='bill'?`${tr("Due")} `+(e.due===day()?tr('today'):fmt(e.due)):memberName(e.payer)+` ${tr("paid")} · `+kr(e.amount);
  return `<details data-expense="${e.id}"><summary class="expense-summary">${expenseGraphic(e)}<span class="row-main"><span class="row-title">${esc(e.title)}</span><span class="meta">${dots(context)}</span></span><span class="money"><strong>${kr(amount)}</strong><span class="meta ${myDue&&e.due<day()?'overdue':''}">${status}</span></span></summary><div class="expense-detail"><p class="detail-caption">${tr("Total")} ${kr(e.amount)} · ${tr("Due")} ${fmt(e.due)}</p>${e.note?`<p>${esc(e.note)}</p>`:''}${e.shares.map(share=>{const pending=e.settlements.filter(t=>t.payer===share.user_id&&t.status==='sent').reduce((n,t)=>n+t.amount,0);const status=share.user_id===e.payer?(e.kind==='bill'?tr("Collector"):tr("Paid")):e.voided?tr("Voided"):remaining(e,share.user_id)===0?tr("Confirmed"):kr(remaining(e,share.user_id))+` ${tr("remaining")}`+(pending?' · '+kr(pending)+` ${tr("sent")}`:'');return `<div class="row"><div class="row-main"><div class="row-title">${name(share.user_id)}</div><div class="meta">${status}</div></div><span class="money">${kr(share.amount)}</span></div>`;}).join('')}${e.settlements.length?`<h3>${tr("Repayments")}</h3>`:''}${e.settlements.map(repayment=>`<div class="row row-top"><div class="row-main"><span class="row-title">${name(repayment.payer)} · ${kr(repayment.amount)}</span><span class="meta">${repayment.status==='sent'?tr("Awaiting confirmation"):repayment.status==='confirmed'?tr("Receipt confirmed"):repayment.status==='withdrawn'?tr("Withdrawn"):tr("Rejected")}</span></div>${repayment.status==='sent'&&[e.payer,repayment.payer].includes(me.user.id)?btn(e.payer===me.user.id?tr("Confirm receipt"):tr("Undo"),'review-repayment',`data-id="${repayment.batch}"`,'small'):''}</div>`).join('')}<div class="actions">${!e.voided&&remaining(e,me.user.id,true)>0?btn(tr('pay.title',{name:memberName(e.payer)}),'pay-expense',`data-id="${e.id}"`,'primary'):''}${e.receipt?`<a href="/api/h/${household}/expenses/${e.id}/receipt" target="_blank" rel="noopener">${tr("View receipt")}</a>`:''}${e.created_by===me.user.id||admin()?btn(tr("Change picture"),'expense-picture',`data-id="${e.id}"`,'small')+btn(e.receipt?tr("Replace receipt"):tr("Attach receipt"),'receipt',`data-id="${e.id}"`,'small')+(!e.voided?btn(tr("Void expense"),'void',`data-id="${e.id}"`,'danger small'):''):''}</div></div></details>`;
}
let paymentsTab='open';
function renderPayments(){
  const tabs=`<div class="segmented payment-tabs">${[['open',tr("To settle")],['history',tr("History")]].map(([key,label])=>btn(label,'payments-tab',`data-tab="${key}" aria-pressed="${paymentsTab===key}"`)).join('')}</div>`;
  return heading(tr("Payments"),'',btn(tr("Add expense"),'add-expense','','primary'))+summary()+tabs+(paymentsTab==='history'?expenseGroups():`<div class="split-layout"><div>${confirmSection()}${toPaySection()}${owedSection()}${waitingSection()}</div><div>${billSection()}${fundSection()||`<section class="section">${payRowLink}</section>`}</div></div>`);
}
function billSection(){
  return data.bills.length?`<section class="section" id="recurring-bills"><div class="section-head"><h2>${tr("Recurring bills")}</h2></div>${data.bills.map(b=>payRow('bill-menu',b.id,`<span class="item-symbol">${expenseGraphic(b)}</span>`,b.title,b.active?`${tr("Next:")} `+fmt(b.next_due):tr("Stopped"),b.amount)).join('')}</section>`:'';
}
function billSheet(b){
  modal(b.title,`<p><strong>${kr(b.amount)}</strong> · ${b.active?`${tr("Next:")} `+fmt(b.next_due):tr("Stopped")}</p><p class="muted">${tr("Paid by / pay to")}: ${name(b.payer)}</p>${b.shares.filter(s=>s.amount>0).map(s=>`<div class="row">${avatar(s.user_id)}<div class="row-main">${name(s.user_id)}</div><strong>${kr(s.amount)}</strong></div>`).join('')}${b.note?`<p>${esc(b.note)}</p>`:''}<div class="record-menu">${b.canEdit?btn(tr("Edit bill"),'edit-bill',`data-id="${b.id}"`):''}${b.active&&admin()?btn(tr("Stop"),'stop-bill',`data-id="${b.id}"`,'danger'):''}</div>${formError}`);
}
const payRowLink=`<button type="button" class="payment-row" data-action="navigate" data-page="fund"><span class="item-symbol">${graphic('coins')}</span><span class="row-main"><span class="row-title">${tr("Set up a shared fund")}</span></span><span class="chevron">${icon('next')}</span></button>`;
const dueStatus=d=>({due:d.due<day()?`${tr("Overdue")} · `+fmt(d.due):`${tr("Due")} `+(d.due===day()?tr('today'):fmt(d.due)),sent:tr("Waiting for confirmation"),confirmed:tr("Received"),waived:tr("Skipped")}[d.status]);
function dueRow(f,d){
  const holder=f.holder===me.user.id,own=d.user_id===me.user.id,open=['due','sent'].includes(d.status);
  const action=open&&(holder||own)?btn(holder?tr("Update"):d.status==='due'?tr("Pay"):tr("Undo"),'due-menu',`data-id="${d.id}"`,(own&&d.status==='due'?'primary ':'')+'small'):d.status==='confirmed'?`<span class="done-mark">${icon('check')}</span>`:'';
  return `<div class="row">${avatar(d.user_id)}<div class="row-main"><div class="row-title">${name(d.user_id)}</div><div class="meta ${d.status==='due'&&d.due<day()?'overdue':''}">${kr(d.amount)} · ${dueStatus(d)}</div></div>${action}</div>`;
}
function fundView(f){
  const holder=f.holder===me.user.id&&!f.closed,latest=f.dues[0]?.due,shown=f.dues.filter(d=>d.due===latest||['due','sent'].includes(d.status)),amounts=[...new Set(f.participants.map(p=>p.amount))];
  const received=f.dues.filter(d=>d.due===latest&&d.status==='confirmed').length,round=f.dues.filter(d=>d.due===latest&&d.status!=='waived').length;
  return `<section class="fund-card"><div><h2>${esc(f.name)}</h2><strong class="fund-balance ${f.balance<0?'overdue':''}">${kr(f.balance)}</strong>${f.goal?`<p class="fund-goal">${tr("of")} ${kr(f.goal)}</p>`:''}<p class="meta">${tr("Held by")} ${name(f.holder)}${f.closed?` · ${tr("Closed")}`:''}</p>${holder&&!f.goal?btn(tr("Set a goal"),'fund-edit',`data-id="${f.id}"`,'quiet small goal-button'):''}</div>${fundPicture(f)}${holder?`<div class="fund-actions">${btn(tr("Money in"),'fund-in',`data-id="${f.id}"`,'primary')}${btn(tr("Money out"),'fund-out',`data-id="${f.id}"`)}<button class="icon-button" type="button" data-action="fund-menu" data-id="${f.id}" aria-label="${tr("Actions for")} ${esc(f.name)}">${icon('more')}</button></div>`:''}</section>
  <div class="split-layout"><section class="section"><div class="section-head"><h2>${tr("Contributions")}</h2>${round?`<span class="meta">${received} ${tr("of")} ${round} ${tr("received")}</span>`:''}</div>${f.active?`<p class="section-note">${amounts.length===1?kr(amounts[0])+` ${tr("each")}`:tr("Individual amounts")}, ${every(f)}. ${tr("Next")} ${fullStop(fmt(f.next_due))}</p>`:`<p class="section-note">${tr("No regular contributions.")}</p>`}${shown.map(d=>dueRow(f,d)).join('')}</section>
  <section class="section"><div class="section-head"><h2>${tr("Money in and out")}</h2>${btn(tr("History"),'ledger',`data-id="${f.id}"`,'quiet small')}</div>${f.entries.map(e=>`<${holder?'button type="button" data-action="fund-entry" data-id="'+e.id+'"':'div'} class="payment-row ledger ${e.reversed?'reversed':''}"><span class="item-symbol ${e.amount>0?'in':'out'}">${icon(e.amount>0?'plus':'minus')}</span><span class="row-main"><span class="row-title"><span class="sr-only">${e.amount>0?tr("In from"):tr("Out to")} </span>${esc(e.party)}</span><span class="meta">${fmt(e.date)}${e.note?' · '+esc(e.note):''}${e.reversed?` · ${tr("Reversed")}`:''}</span></span><strong class="money">${e.amount>0?'+':'−'}${kr(Math.abs(e.amount))}</strong></${holder?'button':'div'}>`).join('')||empty(tr("Nothing recorded yet."))}</section></div>`;
}
function renderFund(){
  const open=data.funds.filter(f=>!f.closed),closed=data.funds.filter(f=>f.closed);
  return heading(tr("Shared fund"),'',btn(open.length?tr("New fund"):tr("Create fund"),'fund-new','',open.length?'':'primary'))+(open.map(fundView).join('')||`<section class="section">${empty(tr("One person holds the account. Everyone sees the balance, what they owe and where the money goes."),'empty-jar')}</section>`)+(closed.length?`<details class="section closed-funds"><summary>${tr("Closed funds")}</summary>${closed.map(fundView).join('')}</details>`:'');
}
function fundForm(f){
  const active=f?!!f.active:true,share=uid=>f?.participants.find(p=>p.user_id===uid),common=f?.participants[0]?.amount,shown=n=>n?plain(n):'';
  modal(f?tr("Edit fund"):tr("Create fund"),`<form data-form="fund" data-id="${f?.id||''}">${field(tr("Name"),'name','text',f?.name||'',`required maxlength="80" placeholder="${tr("e.g. House fund")}"`)}${f?'':field(tr("In the account now (NOK)"),'opening','text','','inputmode="decimal" placeholder="0"')}${field(tr("Goal (NOK, optional)"),'goal','text',f?.goal?plain(f.goal):'',`inputmode="decimal" placeholder="${tr("e.g. 10000")}"`)}<label class="check"><input type="checkbox" name="contributions" ${active?'checked':''}>${tr("Everyone pays in regularly")}</label><div class="plan ${active?'':'hidden'}">${field(tr("Amount each (NOK)"),'common','text',shown(common),`inputmode="decimal" placeholder="${tr("e.g. 500")}"`)}<div class="form-grid pair">${field(tr("Every"),'interval_count','number',f?.interval_count||1,'min="1" max="52" inputmode="numeric"')}${select(tr("Period"),'interval_unit',[{value:'week',label:tr("Weeks")},{value:'month',label:tr("Months")}],f?.interval_unit||'month')}</div>${field(tr("Next payment"),'next_due','date',f?.active?f.next_due:day())}<fieldset class="participants"><legend>${tr("Who pays")}</legend>${data.members.map(m=>`<div class="participant payer"><label class="check"><input type="checkbox" name="participant" value="${m.id}" ${!f||!f.participants.length||share(m.id)?'checked':''}><span>${esc(m.name)}</span></label><input class="share-value" name="share-${m.id}" aria-label="${tr("Amount for")} ${esc(m.name)}" value="${shown(share(m.id)?.amount||common)}" inputmode="decimal" placeholder="0.00"></div>`).join('')}</fieldset></div><p class="fine muted">${f?tr("Changes apply from the next payment."):tr("You hold the account and keep the balance up to date. The others can see it.")}</p>${actions(f?tr("Save"):tr("Create fund"))}</form>`);
}
function renderRules(){return heading(tr("House rules"),'',btn(tr("Add rule"),'add-rule','','primary'))+`<section class="section">${data.rules.length?`<ol class="rules">${data.rules.map((r,i)=>`<li class="row"><span class="rule-number" aria-hidden="true">${i+1}</span><div class="row-main"><div class="row-title">${esc(r.title)}</div>${r.body?`<p class="rule-body">${esc(r.body)}</p>`:''}</div>${r.created_by===me.user.id||admin()?`<button class="icon-button" type="button" data-action="rule-menu" data-id="${r.id}" aria-label="${tr("Actions for")} ${esc(r.title)}">${icon('more')}</button>`:''}</li>`).join('')}</ol>`:empty(tr("No house rules yet. Add what you have agreed on."),'board')}</section>`;}
// The payment sheet only opens Vipps. Nothing is recorded until the payer taps “I’ve paid”.
const oreOf=value=>parseAmount(value)||0;
let vippsOpened=false;
const amountToCopy=()=>$('.paid-button').dataset.amount.replace('.00','').replace('.',',');
// Copies during the tap itself, so the link opens Vipps exactly as before. The clipboard API answers later, when the phone may already have left this page.
function copyForVipps(){
  const field=Object.assign(document.createElement('textarea'),{value:amountToCopy(),readOnly:true,className:'sr-only'}),focused=document.activeElement;
  let copied=false;
  try{$('dialog[open]').append(field);field.select();field.setSelectionRange(0,field.value.length);copied=document.execCommand('copy');}catch{}
  field.remove();focused?.focus?.({preventScroll:true});
  $('.vipps-status').textContent=copied?tr("Amount copied. Paste it in Vipps."):''; // Inside the sheet, because the ordinary notice is behind it.
}
function updatePay(){
  const input=$('dialog[open] .pay-amount input');if(!input)return;
  const total=Number(input.dataset.total),amount=oreOf(input.value),valid=amount>0&&amount<=total,paid=$('.paid-button');
  $('.pay-left').textContent=!amount?tr("Enter an amount with at most two decimals."):!valid?tr('pay.max',{amount:kr(total)}):amount<total?tr('pay.left',{amount:kr(total-amount)}):tr("This covers the selected expenses.");
  input.setAttribute('aria-invalid',String(!valid));paid.disabled=!valid;
  $('.vipps-status').textContent='';
  const edit=$('.edit-payment');
  input.style.width=Math.min(11,Math.max(1,input.value.length||1)+.15)+'ch';
  edit.querySelector('strong').textContent=valid?kr(amount):tr("Edit amount");
  edit.setAttribute('aria-label',tr('pay.edit',{amount:valid?kr(amount):tr('pay.invalid')}));
  $('.pay-left').hidden=valid&&amount===total;
  if(valid)paid.dataset.amount=plain(amount);$$('.pay-now').forEach(el=>el.textContent=valid?kr(amount):tr("a valid amount"));
}
function finishEdit(cancel=false){
  const input=$('#pay-value');
  if(cancel)input.value=input.dataset.previous;
  updatePay();
  if(input.getAttribute('aria-invalid')==='true'){input.focus();return;}
  $('#pay-inline').hidden=true;
  const button=$('.edit-payment');button.hidden=false;button.setAttribute('aria-expanded','false');button.focus();
}
document.addEventListener('keydown',e=>{
  if(e.target.id!=='pay-value'||!['Enter','Escape'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();finishEdit(e.key==='Escape');
},true);
function backFromVipps(){
  if(!vippsOpened)return;vippsOpened=false;const label=$('dialog[open] .pay-left');if(!label)return;
  notify(tr("Check the amount, then tap “I’ve paid”."));
}
function paySheet({uid,amount,title,call,id}){
  vippsOpened=false;
  const copyAmount=btn(tr("Copy"),'copy-amount',`aria-label="${tr("Copy amount")}"`,'small');
  const fixed=call==='due';
  const pen='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l4 4M4 16 16.5 3.5a2.83 2.83 0 0 1 4 4L8 20l-5 1z"/></svg>';
  modal(tr('pay.title',{name:title}),`<div class="pay-person">${avatar(uid,'large')}<div><p>${tr('pay.owe',{name:esc(title)})}</p>
    ${fixed?`<strong>${kr(amount)}</strong>`:`<button class="edit-payment" data-action="edit-payment" aria-expanded="false" aria-controls="pay-inline" aria-label="${tr('pay.edit',{amount:kr(amount)})}"><strong>${kr(amount)}</strong>${pen}</button>
    <div id="pay-inline" class="pay-amount" hidden><input id="pay-value" aria-label="${tr("Amount to pay (NOK)")}" type="text" inputmode="decimal" autocomplete="off" value="${plain(amount).replace(/\.00$/,'').replace('.',',')}" data-total="${amount}" aria-describedby="pay-left"><b>kr</b><button type="button" data-action="finish-edit" aria-label="${tr("Done")}">${icon('check')}</button></div>`}</div>${fixed?'<div class="amount-copy">'+copyAmount+'</div>':''}</div>
    ${fixed?'':'<p class="fine muted pay-left" id="pay-left" role="status" hidden></p>'}
    ${fixed?(vippsOf(uid)?`<div class="vipps-number"><div><span class="meta">${tr('pay.number',{name:name(uid)})}</span><strong>${phoneNumber(vippsOf(uid))}</strong></div>${btn(tr("Copy"),'copy-vipps',`data-number="${vippsOf(uid)}"`,'small')}</div>`:`<p class="fine muted">${tr('pay.missing',{name:name(uid)})}</p>`):''}
    <a class="vipps" href="${vippsLink(vippsOf(uid))}" referrerpolicy="no-referrer" data-action="vipps"><img src="${lang==='en'?'/vipps-pay.png':'/vipps-no.png'}" width="300" height="46" alt="${tr("Pay with Vipps")}"></a><p class="fine vipps-status" role="status"></p>${vippsOf(uid)?`<div class="vipps-qr">${qrSvg(vippsLink(vippsOf(uid)),`${tr("Vipps QR code for")} `+name(uid))}<p class="fine muted">${tr("Scan with your phone. Check that the recipient is")} ${name(uid)} ${tr("and enter")} <b class="pay-now">${kr(amount)}</b> ${tr("in Vipps.")}</p></div>`:''}${btn(tr("I’ve paid"),'paid',`data-call="${call}" data-id="${id}" data-amount="${plain(amount)}" data-total="${plain(amount)}"`,'paid-button')}<p class="fine muted pay-note">${tr('pay.confirm',{name:name(uid)})}</p>${formError}`,'pay-sheet');if(!fixed){updatePay();}
}
function pictureField(kind,item={},open=false){
  const selected=item.picture||'auto';
  const auto=kind==='chore'?matchArt(item.title||'')||'chores':expensePicture({...item,title:item.title||'',picture:null});
  const choices=Object.entries({auto:'Auto',...pictures}).map(([key,label])=>
    `<button type="button" data-action="choose-picture" data-key="${key}" aria-label="${tr(label)}" title="${tr(label)}" aria-pressed="${key===selected}">${key==='auto'?tr("Auto"):graphic(key)}</button>`).join('');
  return `<details class="picture-field" data-kind="${kind}" ${open?'open':''}>
    <summary>${graphic(selected==='auto'?auto:selected)}<span>${tr("Picture")}</span><span class="muted">${tr(pictures[selected])||tr("Auto")}</span></summary>
    <input type="hidden" name="picture" value="${selected}">
    <div class="picture-options" role="group" aria-label="${tr("Picture")}">${choices}</div>
    <p class="fine muted">${tr("Auto uses the")} ${kind==='chore'?tr("chore name"):tr("category and description")}.${item.parent_id||item.repeat_days||item.template_id?` ${tr("Changes apply to the whole series.")}`:''}</p>
  </details>`;
}
function refreshPicture(form){
  const field=$('.picture-field',form);
  if(!field)return;
  const value=form.elements.picture.value,title=form.elements.title?.value||form.dataset.title||'';
  const auto=field.dataset.kind==='chore'?matchArt(title)||'chores':expensePicture({title,category:form.elements.category?.value||form.dataset.category});
  $('summary .graphic',field).outerHTML=graphic(value==='auto'?auto:value);
  $('summary .muted',field).textContent=tr(pictures[value])||tr("Auto");
}
function choreForm(c){
  const repeats=[0,1,2,3,7,14,28];if(c&&!repeats.includes(c.repeat_days))repeats.push(c.repeat_days);
  const mode=c?(c.rotation.length?c.rotation_mode:'none'):data.members.length>1?'order':'none',chosen=c?.rotation.length?c.rotation:null;
  const order=[...(chosen||[]).filter(uid=>data.members.some(m=>m.id===uid)),...data.members.map(m=>m.id).filter(uid=>!chosen?.includes(uid))];
  modal(c?tr("Edit chore"):tr("Add chore"),`<form data-form="chore" data-id="${c?.id||''}">${field(tr("Chore"),'title','text',c?.title||'',`required maxlength="160" placeholder="${tr("e.g. Vacuum the hallway")}"`)}${pictureField('chore',c)}<div class="form-grid">${select(c?tr("Whose turn now"):tr("Who starts"),'assignee',memberOptions(),c?.assignee||me.user.id)}${field(tr("Due date"),'due','date',c?.due||day(),'required')}</div>${select(tr("Repeat"),'repeat_days',repeats.map(n=>({value:String(n),label:n?everyDays(n):tr("Does not repeat")})),String(c?.repeat_days??7))}<div class="rotation-fields"><fieldset class="split-method"><legend>${tr("Who does it next")}</legend><input type="hidden" name="rotation_mode" value="${mode}"><div class="segmented" role="group" aria-label="${tr("Rotation")}">${[['none',tr("Same person")],['order',tr("Take turns")],['fair',tr("Least busy")]].map(([value,label])=>`<button type="button" data-action="rotation-mode" data-mode="${value}" aria-pressed="${mode===value}">${label}</button>`).join('')}</div><p class="fine muted mode-help"></p></fieldset><fieldset class="rotation-list"><legend class="sr-only">${tr("People in the rotation")}</legend>${order.map(uid=>`<div class="rotation-person"><label class="check"><input type="checkbox" name="rotation" value="${uid}" ${!chosen||chosen.includes(uid)?'checked':''}>${avatar(uid,'tiny')}<span>${name(uid)}</span></label><span class="order-buttons"><button type="button" class="icon-button" data-action="rotation-move" data-step="-1" aria-label="${tr('move.up',{name:name(uid)})}">${icon('up')}</button><button type="button" class="icon-button" data-action="rotation-move" data-step="1" aria-label="${tr('move.down',{name:name(uid)})}">${icon('down')}</button></span></div>`).join('')}</fieldset></div>${actions(c?tr("Save"):tr("Add chore"))}</form>`);updateRotation();
}
function updateRotation(){
  const form=$('form[data-form=chore]');if(!form)return;const mode=form.elements.rotation_mode.value;
  $('.rotation-fields',form).classList.toggle('hidden',form.elements.repeat_days.value==='0');$('.rotation-list',form).classList.toggle('hidden',mode==='none');$$('.order-buttons',form).forEach(el=>el.classList.toggle('hidden',mode!=='order'));
  $('.mode-help',form).textContent={none:tr("The same person every time."),order:tr("In this order. People who are away are skipped, and accepted swaps are paid back."),fair:tr("Goes to whoever has done the fewest chores in the last 30 days.")}[mode];
}
// Check-offs wait here until the server has confirmed each one, so quick taps on a slow connection are neither ignored nor
// shown as saved too early. `sent` holds the load sequence at confirmation; a later load carries the change itself.
const checks=new Map();let checking=null;
const isChecked=s=>checks.has(s.id)?checks.get(s.id).checked:!!s.checked;
const unsaved=sid=>checks.has(sid)&&checks.get(sid).sent===undefined;
function paintCheck(sid){
  const s=data?.shopping.find(s=>s.id===sid),input=$(`#main [data-shopping="${sid}"]`);if(!s||!input)return;
  input.checked=isChecked(s);const row=input.closest('.shopping-item');row.classList.toggle('done',input.checked);row.classList.toggle('saving',unsaved(sid));
}
function queueCheck(sid,checked){checks.set(sid,{checked,home:household});paintCheck(sid);checking||=saveChecks().finally(()=>checking=null);}
async function saveChecks(){
  let undo=null,failed='';const next=()=>[...checks].find(([,c])=>c.sent===undefined);
  while(next()){
    for(let entry;(entry=next());){
      const [sid,c]=entry;
      try{
        const result=await api(`/h/${c.home}/shopping/${sid}`,{toggle:true,checked:c.checked});
        if(result.undo)undo={undo:result.undo,home:c.home};
        if(checks.get(sid)===c){c.sent=sequence;paintCheck(sid);}
      }catch(e){failed=e.message;if(checks.get(sid)===c){checks.delete(sid);paintCheck(sid);}}
    }
    if(!me)return;
    await reload();
  }
  if(failed)notify(failed);else if(undo?.home===household)offerUndo(undo);
}
function shoppingRow(s,editable=true){return `<div class="row shopping-item ${isChecked(s)?'done':''} ${unsaved(s.id)?'saving':''}"><label class="shopping-row"><input type="checkbox" data-shopping="${s.id}" ${isChecked(s)?'checked':''}><span class="row-main"><span class="row-title">${esc(s.title)}</span>${s.quantity?`<span class="meta">${esc(s.quantity)}</span>`:''}</span></label>${matchArt(s.title)?graphic(matchArt(s.title)):''}${editable?`<button class="icon-button" type="button" data-action="shopping-menu" data-id="${s.id}" aria-label="${tr("Actions for")} ${esc(s.title)}">${icon('more')}</button>`:''}</div>`;}
function renderShopping(){return heading(tr("Shopping"),'',data.shopping.some(s=>s.checked)?btn(tr("Clear checked"),'clear-shopping','','quiet small'):'')+`<form data-form="shopping" class="quick-add"><datalist id="goods">${data.recent.map(r=>`<option value="${esc(r.title)}"></option>`).join('')}</datalist><label><span class="sr-only">${tr("Item")}</span><input name="title" placeholder="${tr("e.g. Milk")}" list="goods" required maxlength="160"></label><input name="quantity" maxlength="40" aria-label="${tr("Quantity")}" placeholder="${tr("Qty")}"><button class="primary" aria-label="${tr("Add item")}">${tr("Add")}</button>${formError}</form><section class="section">${data.shopping.map(s=>shoppingRow(s)).join('')||empty(tr("Nothing on the list yet."),'shopping-list')}</section>`;}
function reminderSchedule(category,label,plural){return '<fieldset class="notification-schedule"><legend><label class="check"><input type="checkbox" name="reminder_'+plural+'" '+(me.user['reminder_'+plural]?'checked':'')+'>'+label+'</label></legend><div class="form-grid">'+select(tr("Remind me"),category+'_reminder_days',Array.from({length:15},(_,i)=>({value:String(i),label:i===0?tr("On the due date"):tr('reminder.days',{count:i})})),String(me.user[category+'_reminder_days']))+field(tr("At"),category+'_reminder_time','time',me.user[category+'_reminder_time'],'required')+'</div></fieldset>';}
const translateTab=value=>tr(value);
function renderSettings(){
  const tabs=['Account','Household','Notifications'];
  const picker=`<div class="segmented settings-tabs">${tabs.map(t=>btn(translateTab(t),'settings-tab',`data-tab="${t}" aria-pressed="${settingsTab===t}"`)).join('')}</div>`;
  return heading(tr("Settings"))+picker+(settingsTab==='Account'?`<section class="section"><h2>${tr("Appearance")}</h2>${languageControl()}${themeControl()}</section><section class="section"><h2>${tr("Your account")}</h2><div class="account-picture">${avatar(me.user.id,'large')}${data.members.find(m=>m.id===me.user.id).picture?btn(tr("Change"),'picture',`aria-label="${tr("Change picture")}"`,'small')+btn(tr("Remove"),'remove-picture',`aria-label="${tr("Remove picture")}"`,'quiet small'):btn(tr("Add picture"),'picture','','small')}</div><form data-form="profile" class="settings-form">${field(tr("Name"),'name','text',me.user.name,'required maxlength="80"')}${vippsField(me.user.vipps)}<p class="fine muted">${tr("People in your households see this number when they pay you.")}</p>${formError}<div class="actions"><button class="primary">${tr("Save preferences")}</button></div></form></section><section class="section"><div class="section-head"><h2>${tr("Sign-in")}</h2></div><div class="row"><div class="row-main"><div class="row-title">${tr("Email")}</div><div class="meta">${esc(me.user.email)}</div></div>${btn(tr("Change"),'change-email',`aria-label="${tr("Change email")}"`,'quiet small')}</div><div class="row"><div class="row-main"><div class="row-title">${tr("Password")}</div></div>${btn(tr("Change"),'change-password',`aria-label="${tr("Change password")}"`,'quiet small')}</div>${me.user.email_unconfirmed?`<div class="row"><div class="row-main"><div class="meta">${tr("Your new address is active. Verify it to enable email reminders and see invitations without opening their links.")}</div>${btn(tr("Verify address"),'verify-address','','small')}</div></div>`:''}</section><section class="section"><h2>${tr("Privacy and terms")}</h2><p class="fine">${legalLinks()}</p></section><section class="section"><h2>${tr("Install Home.")}</h2><p class="fine muted">${tr("On iPhone, open in Safari, choose Share, then Add to Home Screen. Keep “Open as Web App” on if shown. Open the new icon and enable push in Notifications. On other devices, use the browser’s install option. Changes need an internet connection.")}</p></section>`:settingsTab==='Notifications'?`<section class="section"><h2>${tr("Notifications")}</h2><div class="push-settings"><h3>${tr("Push on this device")}</h3><div id="push-controls">${pushControls()}</div></div><form data-form="notifications" class="settings-form">${reminderSchedule('chore',tr("Chores"),'chores')}${reminderSchedule('payment',tr("Payments"),'payments')}<details class="notification-advanced"><summary>${tr("More options")}</summary>${select(tr("Time zone"),'reminder_zone',[...new Set([me.user.reminder_zone,Intl.DateTimeFormat().resolvedOptions().timeZone,...(Intl.supportedValuesOf?.('timeZone')||['Europe/Oslo','UTC'])])].sort().map(value=>({value,label:value.replaceAll('_',' ')})),me.user.reminder_zone)}<label class="check"><input type="checkbox" name="reminder_overdue" ${me.user.reminder_overdue?'checked':''}>${tr("Also remind me daily about overdue items")}</label></details><label class="check"><input type="checkbox" name="reminders" ${me.user.reminders?'checked':''}>${tr("Email reminders")}</label><p class="fine muted">${tr("Up to one daily summary per category. Delivery needs a connection.")}</p><fieldset class="event-options"><legend>${tr("Push right away when")}</legend>${[['chores',tr("A chore becomes yours, or someone wants to swap")],['expenses',tr("An expense or repayment concerns you")],['fund',tr("The shared fund changes")],['shopping',tr("Something is added to the shopping list")],['house',tr("House rules change or someone joins")]].map(([key,label])=>`<label class="check"><input type="checkbox" name="notify_${key}" ${me.user['notify_'+key]?'checked':''}>${label}</label>`).join('')}<label class="check details-option"><input type="checkbox" name="notify_details" ${me.user.notify_details?'checked':''}>${tr("Show names and amounts in notifications")}</label></fieldset>${formError}<div class="actions"><button class="primary">${tr("Save notifications")}</button></div></form></section>`:`<section class="section"><div class="section-head"><h2>${esc(data.household.name)}</h2>${admin()?btn(tr("Rename"),'rename-household','','quiet small'):''}</div>${data.members.map(m=>`<div class="row">${avatar(m.id)}<div class="row-main"><div class="row-title">${esc(m.name)}${m.id===me.user.id?' '+tr("(you)"):''}</div><div class="meta">${dots(m.email+' · '+tr(m.role))}</div></div>${data.role==='owner'&&m.id!==me.user.id?btn(tr("Manage"),'manage-member',`data-id="${m.id}"`,'quiet small'):''}</div>`).join('')}${admin()?`<div class="section-foot">${btn(tr("Manage invitations"),'invites','','quiet')}</div>`:''}</section><section class="section"><h2>${tr("Household data")}</h2><p class="fine muted">${tr("Download the household’s expense ledger, chores, shopping list and activity. Choose a period and optionally include receipt files.")}</p><div class="row-actions">${btn(tr("Export data"),'export')}${btn(tr("Create household"),'create-household')}</div></section><section class="section"><h2>${tr("Recent activity")}</h2><div class="history">${data.audit.map(a=>`<div class="row"><div class="row-main"><span>${esc(a.name)}</span><div class="meta">${esc(tr(a.action.replaceAll("."," ")))} · ${new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(new Date(a.created))}</div></div></div>`).join('')||empty(tr("No activity yet."))}</div></section><section class="section"><h2>${tr("Leave household")}</h2><p class="fine muted">${tr("You lose access to this household’s chores, payments and lists.")}</p><div class="row-actions">${btn(tr("Leave household"),'leave','','danger')}</div></section>`);
}
function activityText(a){
  const uid=me.user.id;
  if(a.actor===uid)return '';
  if(a.action==='expense.created'){
    const e=data.expenses.find(e=>e.id===a.record_id);
    const left=e&&remaining(e,uid,true);
    if(left>0)return tr('activity.debt',{name:a.name,title:e.title,amount:kr(left)});
  }
  if(a.action==='settlement.confirm'||a.action==='settlement.reject'){
    for(const e of data.expenses){
      const payment=e.settlements.find(s=>s.id===a.record_id&&s.payer===uid);
      if(payment)return tr(a.action==='settlement.confirm'?'activity.confirm':'activity.reject',{name:a.name,amount:kr(payment.amount),title:e.title});
    }
  }
  if(['chore.created','chore.reassign'].includes(a.action)){
    const c=data.chores.find(c=>c.id===a.record_id&&!c.done);
    if(c&&c.assignee===uid)return tr('activity.task',{name:a.name,title:c.title});
  }
  if(a.action==='rule.created'){
    const rule=data.rules.find(r=>r.id===a.record_id);
    if(rule)return tr('activity.rule',{name:a.name,title:rule.title});
  }
  if(a.action==='invitation.accepted')return tr('activity.join',{name:a.name});
  return '';
}
function recentActivity(){
  const changes=[...new Set(data.audit.filter(a=>a.id>lastVisit).map(activityText).filter(Boolean))];
  if(!changes.length)return '';
  const rows=items=>items.map(text=>`<p>${esc(text)}</p>`).join('');
  return `<section class="section digest"><div class="section-head"><h2>${tr("Since your last visit")}</h2>${btn(tr("Dismiss"),'seen','','quiet small')}</div>${rows(changes.slice(0,3))}${changes.length>3?`<details><summary>${tr('activity.more',{count:changes.length-3})}</summary>${rows(changes.slice(3))}</details>`:''}</section>`;
}
function markDigestSeen(){
  if(!visitKey||!data)return;
  lastVisit=Math.max(lastVisit,data.audit[0]?.id||0);
  localStorage.setItem(visitKey,String(Math.max(lastVisit,Number(localStorage.getItem(visitKey))||0)));
  $('#main .digest')?.remove();
}
function leaveHome(){
  if($('#main .digest[data-read]'))markDigestSeen();
}
const digestObserver=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(!isIntersecting||!target.isConnected||document.hidden||$('#dialog').open||page!=='home')continue;
    target.closest('.digest').dataset.read='1';
    localStorage.setItem(visitKey,String(Math.max(Number(localStorage.getItem(visitKey))||0,data.audit[0]?.id||0)));
  }
});
function observeDigest(){
  digestObserver.disconnect();
  const row=$('#main .digest > p');
  if(row)digestObserver.observe(row);
}
document.addEventListener('visibilitychange',()=>document.hidden?leaveHome():observeDigest());
window.addEventListener('pagehide',leaveHome);
$('#dialog').addEventListener('close',observeDigest);

function personSheet(uid,dueOnly){
  const all=data.expenses.filter(e=>e.payer===uid&&remaining(e,me.user.id,true)>0).sort((a,b)=>a.due.localeCompare(b.due)||a.created-b.created||a.id.localeCompare(b.id));
  const due=all.filter(e=>e.due<=day()),rows=dueOnly?due:all;
  if(!rows.length)return notify(tr("No matching expenses."));
  const amount=rows.reduce((sum,e)=>sum+remaining(e,me.user.id,true),0);
  const list=rows.map(e=>`<div class="row"><div class="row-main">${esc(e.title)}<div class="meta">${dateLabel(e.due)}</div></div><strong>${kr(remaining(e,me.user.id,true))}</strong></div>`).join('');
  const toggle=due.length&&due.length<all.length?btn(dueOnly?tr("Include future expenses"):tr("Only due now"),dueOnly?'pay-person':'pay-due',`data-id="${uid}"`,'small'):'';
  paySheet({uid,amount,title:memberName(uid),call:'person',id:uid});
  $('#dialog .pay-person').insertAdjacentHTML('afterend',`<details class="payment-list"><summary>${dueOnly?tr("Due now"):tr('expenses.count',{count:rows.length})}<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 5.5 5 5 5-5"/></svg></summary><p class="fine muted">${tr("Partial payments cover the earliest due dates first.")}</p>${list}${toggle}</details>`);
  $('#dialog [data-action=paid]')._scope={dueOnly,items:rows.map(e=>e.id+':'+remaining(e,me.user.id,true)).sort()};
}
function invitations(){
  const rows=[...data.invitations.map(i=>({...i,state:'pending'})),...data.inviteHistory];
  const list=rows.map(i=>{
    const status={pending:tr("Pending"),accepted:tr("Accepted"),expired:tr("Expired"),revoked:tr("Revoked")}[i.state];
    const email=`data-email="${esc(i.email)}"`;
    return `<div class="row invite-status"><div class="row-main"><strong>${esc(i.email)}</strong><div class="meta">${status}${i.id?` · ${tr("Expires")} `+fmt(new Date(i.expires).toISOString().slice(0,10)):''}</div></div><div class="row-actions">${i.state==='accepted'?'':btn(tr("Resend"),'resend-invite',email,'small')}${i.id?btn(tr("Revoke"),'revoke',`data-id="${i.id}"`,'quiet small'):''}</div></div>`;
  }).join('');
  modal(tr("Invitations"),`<form data-form="invite">${field(tr("Email address"),'email','email','','required maxlength="254" autocomplete="off" placeholder="name@example.com"')}${actions(tr("Send invitation"))}</form><p class="fine muted">${tr("Pending means invited, not confirmed delivery. Resending replaces the old link.")}</p>${list}`);
}
function offerUndo(result,text=tr("List updated"),action='undo-list'){
  if(!result?.undo)return;
  clearTimeout(noticeTimer);
  $('#notice').innerHTML=`${text} `+btn(tr("Undo"),action,`data-id="${result.undo}"`,'small');
  noticeTimer=setTimeout(()=>$('#notice').replaceChildren(),12000);
}
function exportDialog(){
  modal(tr("Export household data"),`<form data-form="download"><p class="fine muted">${tr("Dates filter expenses, contributions and chores by due date, fund entries by transaction date, and shopping and activity by creation date. All recurring templates, rules, members and current balances are included.")}</p><div class="form-grid">${field(tr("From"),'from','date')}${field(tr("Through"),'to','date')}</div><label class="check"><input name="receipts" type="checkbox">${tr("Include receipt files in the JSON archive")}</label><p class="fine muted">${tr("Save this private file somewhere secure.")}</p>${actions(tr("Download JSON"))}</form>`);
}
async function download(form,values){
  const base='/h/'+household;
  const payload=await api(base+'/export?'+new URLSearchParams(values));
  const parts=[JSON.stringify(payload).slice(0,-1),',"files":['];
  let count=0;
  if(values.receipts)for(const e of payload.expenses.filter(e=>e.receipt)){
    if(!form.isConnected||!$('#dialog').open)return;
    const res=await request('/api'+base+'/expenses/'+e.id+'/receipt');
    if(res.status===401)signOut();
    if(!res.ok)throw Error(tr("Receipt unavailable. Try again."));
    const blob=await res.blob();
    const url=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});
    parts.push((count++?',':'')+JSON.stringify({expense:e.id,file:url}));
  }
  if(!form.isConnected||!$('#dialog').open)return;
  const url=URL.createObjectURL(new Blob([...parts,']}'],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=`home-export-${day()}.json`;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);closeModal();
}
async function showLedger(fid,params={}){
  const home=household;
  const r=await api('/h/'+home+'/funds/'+fid+'/history?'+new URLSearchParams(params));
  if(home!==household||!me)return;
  const months=[...new Set([day().slice(0,7),...r.months])].sort().reverse();
  const total=(label,n)=>`<div class="row"><span class="row-main">${label}</span><strong>${kr(n)}</strong></div>`;
  const lines=r.entries.map(e=>`<div class="row"><div class="row-main"><strong>${esc(e.party)}</strong><div class="meta">${fmt(e.date)} · ${name(e.created_by)} ${esc(e.note)}</div></div><strong>${kr(e.amount)}</strong></div>`).join('');
  modal(tr("Fund history"),`<form data-form="ledger" data-id="${fid}">
    ${select(tr("Month"),'month',months.map(value=>({label:value,value})),r.month)}
    <div class="section">${total(tr("Opening balance"),r.opening)}${total(tr("Money in"),r.incoming)}${total(tr("Money out"),r.outgoing)}${total(tr("Closing balance"),r.opening+r.incoming-r.outgoing)}</div>
    <p class="fine muted">${tr("Totals cover the whole month. Filter the entries below.")}</p>
    <div class="form-grid">${field(tr("From / to"),'person','text',params.person||'')}${select(tr("Direction"),'direction',[{label:tr("Both"),value:''},{label:tr("Money in"),value:'in'},{label:tr("Money out"),value:'out'}],params.direction||'')}</div>
    ${formError}<button type="submit" class="primary">${tr("Apply filters")}</button>${lines||empty(tr("No matching entries."))}
    <div class="actions">${Number(params.offset)>0?btn(tr("Newer"),'ledger-page',`data-offset="${Math.max(0,Number(params.offset)-30)}"`):''}${r.more?btn(tr("Older"),'ledger-page',`data-offset="${r.more}"`):''}</div></form>`);
}
function week(){
  const base=new Date(day()+'T12:00:00Z'),monday=1-(base.getUTCDay()||7)+weekOffset*7;
  const days=Array.from({length:7},(_,i)=>new Date(+base+(monday+i)*86400000).toISOString().slice(0,10));
  const items=data.chores.filter(c=>!c.done).flatMap(c=>{
    const turns=[...c.upcoming];
    if(c.repeat_days&&!c.rotation.length){
      const delta=86400000*c.repeat_days,start=Date.parse(c.due),first=Math.max(1,Math.ceil((Date.parse(days[0])-start)/delta),Math.ceil((Date.parse(day())-start)/delta));
      for(let i=first;start+i*delta<=Date.parse(days[6]);i++)turns.push({due:new Date(start+i*delta).toISOString().slice(0,10),user_id:c.assignee});
    }
    return [c,...turns.map(t=>({...c,due:t.due,assignee:t.user_id,preview:true}))];
  });
  const grid=days.map(d=>{
    const tasks=items.filter(c=>c.due===d);
    const absent=d<day()?[]:data.members.filter(m=>m.away_until>=d);
    return `<div class="week-day"><strong>${new Intl.DateTimeFormat(locale,{weekday:'short',day:'numeric',month:'short'}).format(new Date(d+'T12:00:00Z'))}</strong>
      ${absent.length?`<div class="meta">${tr("Away:")} ${absent.map(m=>esc(m.name)).join(', ')}</div>`:''}
      ${tasks.map(c=>`<div class="row">${avatar(c.assignee)}<div class="row-main">${esc(c.title)} · ${name(c.assignee)}<div class="meta">${c.preview?`${tr("Forecast")} · `:''}${c.repeat_days&&c.rotation.length?(c.rotation_mode==='fair'?tr("Least busy"):tr("Turn order")):tr("Assigned")}${c.swap_to&&!c.preview?` · ${tr("Swap requested")}`:''}</div></div></div>`).join('')||`<div class="meta">${tr("No scheduled chores")}</div>`}</div>`;
  }).join('');
  modal(tr("Week plan"),`<div class="row-actions">${btn(tr("Previous"),'week-prev','','small')}${btn(tr("This week"),'week','','small')}${btn(tr("Next"),'week-next','','small')}</div>${grid}<p class="fine muted">${tr("Turn order accounts for swaps and skips away members when possible. Rotations show up to four upcoming turns. Least busy considers work completed over 30 days and open chores, and usually avoids the last person. The next assignment is decided on completion.")}</p>`);
}
async function overview(){
  const uid=me.user.id;
  const links=await Promise.all(me.households.map(async h=>{
    const d=h.id===household?data:await api('/h/'+h.id+'?compact=1');
    const chores=d.chores.filter(c=>!c.done&&(c.assignee===uid||c.swap_to===uid)).length;
    const payments=d.expenses.filter(e=>remaining(e,uid,true)>0||e.payer===uid&&e.settlements.some(t=>t.status==='sent')).length+d.funds.reduce((n,f)=>n+f.dues.filter(t=>t.user_id===uid&&t.status==='due'||f.holder===uid&&t.status==='sent').length,0);
    return `<div class="week-day"><strong>${esc(h.name)}</strong><div class="row-actions">${btn(`${tr("Chores")} · `+chores,'open-home',`data-id="${h.id}" data-page="chores"`,'small')}${btn(`${tr("Payments")} · `+payments,'open-home',`data-id="${h.id}" data-page="payments"`,'small')}</div></div>`;
  }));
  if(me?.user.id===uid&&!draft())modal(tr("All households"),`<p class="meta">${tr("Open chores and payments, including future entries.")}</p>`+links.join(''));
}

let rendered='';
async function reload({quiet=false,target=household,to=null}={}){
  if(quiet&&(switching||checking))return;
  const seq=++sequence;
  if(!quiet)switching=true;
  try{
    const account=await api('/me');
    if(seq!==sequence)return;
    if(me&&account.user.id!==me.user.id){signOut();return;}
    if(!me&&!pendingToken&&validLanguage(account.user.language)&&account.user.language!==lang){
      localStorage.setItem('home.lang',account.user.language);
      location.reload();return;
    }
    const selected=account.households.some(h=>h.id===target)?target:account.households[0]?.id||null;
    let fresh=null,etag='';
    if(selected&&account.user.verified){
      const same=selected===household&&data?.household.id===selected;
      const response=await request('/api/h/'+selected+'?compact=1',{headers:same&&version?{'If-None-Match':version}:{}});
      if(seq!==sequence)return;
      if(response.status===401){signOut();return;}
      if(response.status!==304&&!response.ok)throw Error(tr("Could not load that household. Try again."));
      fresh=response.status===304&&same?data:await readJson(response);
      etag=response.headers.get('etag')||'';
      if(fresh.household.id!==selected)throw Error(tr("Household changed. Refresh and try again."));
    }
    if(seq!==sequence)return;
    const changedHome=selected!==household;
    if(quiet&&changedHome){closeModal();$('#dialog').replaceChildren();}
    else if(quiet&&(draft()||$('#dialog').open||pager.busy()||$('input:focus,textarea:focus,select:focus,details[open]')))return;
    if(selected!==household){settingsTab='Account';$('#notice').replaceChildren();closeModal();}
    if(fresh!==data){extraExpenses=[];nextPage=fresh?.more||null;}
    for(const [sid,c] of checks)if(c.sent<seq)checks.delete(sid);
    me=account;data=fresh;household=selected;version=etag;if(to)page=to;
    localStorage.setItem('home.household',household||'');keepList();viewError='';
    if(data){
      const key='home.seen.'+me.user.id+'.'+household;
      if(visitKey!==key){visitKey=key;lastVisit=Number(localStorage.getItem(key)??data.audit[0]?.id??0);}
      if(localStorage.getItem(key)===null)localStorage.setItem(key,String(lastVisit));
    }
    if(!quiet&&me.user.verified&&sessionStorage.getItem('home.invite')){const invite=sessionStorage.getItem('home.invite');modal(tr("Join household"),`<p>${tr("Accept the invitation sent to")} ${esc(me.user.email)}?</p>${formError}<div class="actions">${btn(tr("Dismiss"),'dismiss-invite')}${btn(tr("Join household"),'accept-invite',`data-token="${esc(invite)}"`,'primary')}</div>`);}
    const snapshot=JSON.stringify([me,data,day()]);
    if(!quiet||changedHome||snapshot!==rendered){render();rendered=snapshot;}
    if(navigator.setAppBadge)(me.user.attention?navigator.setAppBadge(me.user.attention):navigator.clearAppBadge()).catch(()=>{});
    if(me.user.verified)checkPush();
    if(overviewRequested&&data&&!pendingToken&&!$('#dialog').open){overviewRequested=false;await overview();}
  }catch(e){
    if(seq!==sequence)return;
    if(e.status===401){localStorage.removeItem(LIST);if(me)signOut();else render();}
    else if(!quiet){
      if(data)notify(e.message+` ${tr("Still showing")} `+data.household.name+'.');
      else if(!showKeptList(e.message))$('#app').innerHTML=`<main class="auth" id="main">${brand}<h1>${tr("Couldn’t load Home.")}</h1><p class="error">${esc(e.message)}</p>${btn(tr("Try again"),'reload','','primary')}</main>`;
    }
  }finally{if(seq===sequence)switching=false;}
}
// A new expense gets two weeks to be paid; the date is in plain sight and easy to change.
function expenseForm(bill){
  const method=bill?.method||'equal',share=uid=>bill?.shares.find(s=>s.user_id===uid)?.amount;
  const percent={};
  if(method==='percentage'){ // Only amounts are stored. Rounding by largest remainder keeps the sum at exactly 100 %.
    const parts=bill.shares.map(s=>({id:s.user_id,whole:Math.floor(s.amount*10000/bill.amount),rem:s.amount*10000%bill.amount}));
    let left=10000-parts.reduce((n,p)=>n+p.whole,0);
    for(const p of parts.sort((a,b)=>b.rem-a.rem))percent[p.id]=plain(p.whole+(left-->0?1:0));
  }
  const shareValue=uid=>share(uid)===undefined||method==='equal'?'0':method==='percentage'?percent[uid]:plain(share(uid));
  modal(bill?tr("Edit bill"):tr("Add expense"),`<form data-form="${bill?'bill':'expense'}" data-id="${bill?.id||''}" data-method="${method}">${bill?`<p class="fine muted">${tr("Changes apply to future bills. Bills already added stay the same.")}</p>`:''}${field(tr("Description"),'title','text',bill?.title||'',`required maxlength="160" placeholder="${tr("e.g. Sofa")}"`)}${pictureField('expense',bill)}<div class="form-grid">${field(tr("Amount (NOK)"),'amount','text',bill?plain(bill.amount).replace('.',','):'','required inputmode="decimal" placeholder="0.00"')}${field(bill?tr("Next due date"):tr("Due date"),'due','date',bill?.next_due||inDays(14),'required')}</div><div class="form-grid">${select(tr("Paid by / pay to"),'payer',memberOptions(),bill?.payer||me.user.id)}${bill?'<input type="hidden" name="kind" value="bill">':select(tr("Type"),'kind',[{value:'purchase',label:tr("Purchase")},{value:'bill',label:tr("Bill")}],'purchase')}</div>${bill?'':`<label class="check monthly-option hidden"><input type="checkbox" name="monthly">${tr("Repeat monthly")}</label>`}<fieldset class="split-method"><legend>${tr("Split")}</legend><input type="hidden" name="method" value="${method}"><div class="segmented" role="group" aria-label="${tr("Split method")}">${['equal','percentage','fixed'].map((way,i)=>`<button type="button" data-action="split-mode" data-method="${way}" aria-pressed="${way===method}">${[tr("Equal"),tr("Percent"),tr("Fixed")][i]}</button>`).join('')}</div></fieldset><fieldset class="participants"><legend class="sr-only">${tr("Participants")}</legend>${data.members.map(m=>`<div class="participant"><label class="check"><input type="checkbox" name="participant" value="${m.id}" ${!bill||share(m.id)!==undefined?'checked':''}><span>${esc(m.name)}</span></label><input class="share-value hidden" name="share-${m.id}" aria-label="${tr("Share for")} ${esc(m.name)}" value="${shareValue(m.id)}" inputmode="decimal"><output class="share-amount money" data-user="${m.id}"></output></div>`).join('')}</fieldset><div class="preview" aria-live="polite"></div><details class="advanced-fields"><summary>${tr("Details")}</summary>${select(tr("Category"),'category',['Furniture','Groceries','Electricity','Rent','Other'].map(label=>({value:label,label:tr(label)})),bill?.category||'Other')}<div class="field"><label>${tr("Note")}<textarea name="note" maxlength="2000">${esc(bill?.note||'')}</textarea></label></div></details>${actions(bill?undefined:tr("Save expense"))}</form>`);
  if(bill)$('#dialog form')._previous={...Object.fromEntries(['title','category','amount','payer','method','note','next_due'].map(k=>[k,bill[k]])),shares:JSON.stringify(bill.shares)};
  updatePreview();
}
function expenseParticipants(form){return $$('input[name=participant]:checked',form).map(i=>({user_id:i.value,value:form.elements['share-'+i.value].value}));}
function updatePreview(){
  const form=$('form[data-form=expense],form[data-form=bill]');if(!form)return;
  const method=form.elements.method.value;form.dataset.method=method;
  $$('.share-value',form).forEach(i=>i.classList.toggle('hidden',method==='equal'));
  if(form.elements.monthly){
    $('.monthly-option',form).classList.toggle('hidden',form.elements.kind.value!=='bill');
    if(form.elements.kind.value!=='bill')form.elements.monthly.checked=false;
  }
  const typed=form.elements.amount.value.trim(),amount=oreOf(typed);
  const selected=expenseParticipants(form).sort((a,b)=>a.user_id.localeCompare(b.user_id));
  let message=typed&&parseAmount(typed)===null?tr("Enter an amount with at most two decimals."):'',shares=[];
  if(amount>0&&selected.length){
    if(method==='equal'){const base=Math.floor(amount/selected.length),left=amount-base*selected.length;shares=selected.map((p,i)=>({...p,amount:base+(i<left?1:0)}));}
    else if(method==='fixed'){shares=selected.map(p=>({...p,amount:oreOf(p.value)}));if(shares.reduce((a,b)=>a+b.amount,0)!==amount)message=tr("Shares must equal the total.");}
    else{const weights=selected.map(p=>Math.round(Number(p.value.replace(',','.'))*100));if(weights.reduce((a,b)=>a+b,0)!==10000)message=tr("Percentages must total 100%.");else{shares=selected.map((p,i)=>({...p,amount:Math.floor(amount*weights[i]/10000),rem:amount*weights[i]%10000}));let left=amount-shares.reduce((a,b)=>a+b.amount,0);[...shares].sort((a,b)=>b.rem-a.rem||a.user_id.localeCompare(b.user_id)).forEach(share=>{if(left-->0)share.amount++;});}}
  }
  $$('.share-amount',form).forEach(output=>{const share=shares.find(p=>p.user_id===output.dataset.user);output.textContent=share&&!message?kr(share.amount):'—';});
  $('.preview',form).innerHTML=message?`<p class="error">${message}</p>`:`<div class="preview-total"><span>${tr("Total")}</span><strong>${kr(amount)}</strong></div>`;
}

document.addEventListener('submit',async event=>{
  const form=event.target;if(!form.dataset.form)return;event.preventDefault();if(form._busy)return;form._busy=true;const error=$('.error',form);error.textContent='';const submit=$('button[type=submit],button:not([type])',form);if(submit)submit.disabled=true;const values=Object.fromEntries(new FormData(form));
  if(['expense','bill','fund','entry','balance','shopping'].includes(form.dataset.form)||form.dataset.form==='chore'&&!form.dataset.id){
    const signature=JSON.stringify([...new FormData(form)]);
    if(signature!==form._signature){form._signature=signature;form._key=crypto.randomUUID();}
    values.requestId=form._key;
  }
  try{
    while(switching)await new Promise(done=>setTimeout(done,40)); // A refresh is finishing; wait instead of ignoring the tap.
    if(!form.isConnected)return;
    const type=form.dataset.form;
    if(type==='auth'){
      const mode=form.dataset.mode;if(mode==='login'){await api('/auth/login',{...values,language:lang});feedback='';await reload();}
      else{const result=await api('/auth/'+({register:'register',forgot:'forgot',resend:'resend',verify:'verify',reset:'reset'}[mode]),{...values,language:lang,...(pendingToken?{token:pendingToken.value}:{})});feedback=tr(result.message);pendingToken=null;authMode='login';renderAuth();}return;
    }
    if(type==='household'){const result=await api('/households',values);closeModal();await reload({target:result.id,to:'home'});return;}
    if(type==='download'){await download(form,values);return;}
    if(type==='ledger'){await showLedger(form.dataset.id,values);return;}
    if(type==='rename')await api(`/h/${household}/rename`,values);
    if(type==='password'||type==='email')await api('/'+type,{...values,endpoint:pushSubscription?.endpoint});
    if(type==='profile')await api('/profile',{...me.user,...values});
    if(type==='notifications')await api('/profile',{...values,name:me.user.name,...Object.fromEntries(['reminders','reminder_chores','reminder_payments','reminder_overdue','notify_expenses','notify_chores','notify_fund','notify_shopping','notify_house','notify_details'].map(k=>[k,form.elements[k].checked]))});
    if(type==='invite')await api(`/h/${household}/invite`,values);
    if(type==='picture')await api(`/h/${household}/${form.dataset.kind}/${form.dataset.id}/picture`,values);
    if(type==='chore')await api(`/h/${household}/chores${form.dataset.id?'/'+form.dataset.id+'/edit':''}`,{...values,rotation_mode:values.rotation_mode==='fair'?'fair':'order',rotation:values.rotation_mode==='none'?[]:$$('input[name=rotation]:checked',form).map(i=>i.value)});
    if(type==='fund')await api(`/h/${household}/funds${form.dataset.id?'/'+form.dataset.id+'/edit':''}`,{...values,contributions:form.elements.contributions.checked,participants:$$('input[name=participant]:checked',form).map(i=>({user_id:i.value,amount:form.elements['share-'+i.value].value}))});
    if(['entry','balance','transfer'].includes(type))await api(`/h/${household}/funds/${form.dataset.id}/${type}`,values);
    if(type==='rule')await api(`/h/${household}/rules${form.dataset.id?'/'+form.dataset.id+'/edit':''}`,values);
    if(type==='away')await api(`/h/${household}/away`,{...values,user_id:form.dataset.id});
    if(type==='expense')await api(`/h/${household}/expenses`,{...values,participants:expenseParticipants(form),monthly:form.elements.monthly.checked});
    if(type==='bill')await api(`/h/${household}/bills/${form.dataset.id}/edit`,{...values,participants:expenseParticipants(form),previous:form._previous});
    if(type==='swap')await api(`/h/${household}/chores/${form.dataset.id}/swap`,{...values,exchange:form.elements.exchange.value});
    if(type==='reassign')await api(`/h/${household}/chores/${form.dataset.id}/reassign`,values);
    if(type==='shopping'||type==='edit-shopping')await api(`/h/${household}/shopping${type==='edit-shopping'?'/'+form.dataset.id:''}`,{...values,previous:type==='edit-shopping'?{title:values.oldTitle,quantity:values.oldQuantity}:undefined});
    if(type==='receipt'){const chosen=form.elements.receipt.files[0],file=chosen&&await smallerReceipt(chosen);if(!file||file.size>5*1024*1024)throw new Error(tr("Select a receipt up to 5 MB."));const content=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(file);});await api(`/h/${household}/expenses/${form.dataset.id}/receipt`,{mime:file.type,data:content});}
    form._signature=null;
    if(type==='shopping'){
      // Anything typed while the item was being saved is the next item.
      if(form.elements.title.value===values.title&&form.elements.quantity.value===values.quantity){form.reset();delete form.dataset.dirty;}
      form.elements.title.focus({preventScroll:true});
    }else delete form.dataset.dirty;
    closeModal();notify(type==='password'?tr("Password changed. Other devices signed out."):type==='email'?tr("Email changed. Sign in with your new address."):type==='invite'?tr("Invitation queued for email delivery."):type==='swap'?tr("Request sent. The chore is still yours until accepted."):tr("Saved."));await reload();
  }catch(e){
    if(!$('#notice button'))$('#notice').replaceChildren(); // An earlier “Saved.” must not sit next to this error.
    error.textContent=e.message;
  }finally{form._busy=false;if(submit)submit.disabled=false;}
});
document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-action]');if(!button||switching)return;const action=button.dataset.action,record=button.dataset.id;const path=`/h/${household}`;
  try{
    if(action==='settings-tab'){if(dirtyGuard()){settingsTab=button.dataset.tab;render();}return;}
    if(action==='invites'){invitations();return;}
    if(action==='resend-invite'){
      if(!confirm(tr("Replace any earlier invitation and send a new link?")))return;
      button.disabled=true;await api(path+'/invite',{email:button.dataset.email});closeModal();await reload();notify(tr("New invitation queued."));return;
    }
    if(action==='overview'){await overview();return;}
    if(action==='open-home'){if(!dirtyGuard())return;closeModal();await reload({target:record,to:button.dataset.page});return;}
    if(action==='ledger'){await showLedger(record);return;}
    if(action==='ledger-page'){const f=button.form;await showLedger(f.dataset.id,{...Object.fromEntries(new FormData(f)),offset:button.dataset.offset});return;}
    if(action==='undo-list'){await api(path+'/shopping/undo',{undo:record});await reload();notify(tr("Change undone."));return;}
    if(action==='undo-chore'){button.disabled=true;await api(`${path}/chores/${record}/undo`,{});closeModal();await reload();notify(tr("Change undone."));return;}
    if(action==='payments-tab'){paymentsTab=button.dataset.tab;render();$(`[data-action=payments-tab][data-tab=${paymentsTab}]`)?.focus({preventScroll:true});return;}
    if(action==='owed-person'){owedSheet(record);return;}
    if(action==='bill-menu'){billSheet(data.bills.find(b=>b.id===record));return;}
    if(action==='edit-bill'){expenseForm(data.bills.find(b=>b.id===record));return;}
    if(action==='seen'){markDigestSeen();return;}
    if(action==='older'){
      const h=household;button.disabled=true;
      const result=await api(path+'/history?offset='+nextPage);
      if(h!==household)return;
      const ids=new Set(data.expenses.concat(extraExpenses).map(e=>e.id));
      extraExpenses.push(...result.expenses.filter(e=>!ids.has(e.id)));nextPage=result.more;
      const opened=$$('details.expense-history[open]').map(el=>el.dataset.group);
      render();for(const el of $$('details.expense-history'))el.open=opened.includes(el.dataset.group);return;
    }
    if(action==='completed-page'){
      const box=button.closest('.completed-history');
      renderCompleted(box,Number(button.dataset.index));
      const next=$$('[data-action=completed-page]',box).find(b=>!b.disabled&&b.textContent===button.textContent);
      (next||$('summary',box)).focus({preventScroll:true});
      box.scrollIntoView({block:'start'});return;
    }
    if(['week','week-prev','week-next'].includes(action)){weekOffset=action==='week'?0:weekOffset+(action==='week-prev'?-1:1);week();return;}
    if(action==='close'){leaveDialog();return;}
    if(action==='change-password'){modal(tr("Change password"),`<form data-form="password">${field(tr("Current password"),'password','password','','required maxlength="128" autocomplete="current-password"')}${field(tr("New password"),'new_password','password','','required minlength="12" maxlength="128" autocomplete="new-password"')}<p class="fine muted">${tr("Use at least 12 characters. Your other devices are signed out.")}</p><input type="text" name="username" value="${esc(me.user.email)}" autocomplete="username" hidden>${actions(tr("Change password"))}</form>`);return;}
    if(action==='change-email'){modal(tr("Change email"),`<form data-form="email">${field(tr("New email"),'email','email','','required maxlength="254" autocomplete="email" placeholder="name@example.com"')}${field(tr("Password"),'password','password','','required maxlength="128" autocomplete="current-password"')}<p class="fine muted">${tr("Check the address carefully. It becomes your sign-in and password recovery address immediately.")}</p>${actions(tr("Change email"))}</form>`);return;}
    if(action==='verify-address'){await api('/auth/resend',{email:me.user.email});notify(tr("Check your inbox for a verification link."));return;}
    if(action==='picture'){if(dirtyGuard())pictureInput.click();return;}
    if(action==='auth'){pendingToken=null;feedback='';authMode=button.dataset.mode;renderAuth();return;}
    if(action==='add-vipps'){settingsTab='Account';navigate('settings');return;}
    if(action==='navigate'){
      if(button.href){
        if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
        event.preventDefault();
      }
      if(button.dataset.page===page||dirtyGuard())navigate(button.dataset.page);
      return;
    }
    if(action==='more'){showMore();return;}
    if(action==='households'){
      modal(tr("Households"),invitationCards()+(me.households.length>1?btn(tr("Overview"),'overview','','small'):'')+(admin()?btn(tr("Invite & manage invitations"),'invites','','primary small'):'')+'<div class="household-list">'+me.households.map(h=>'<button type="button" class="household-option '+(h.id===household?'selected':'')+'" data-action="switch-household" data-id="'+esc(h.id)+'" '+(h.id===household?'aria-current="true"':'')+'><span class="household-initial" aria-hidden="true">'+esc(h.name[0].toUpperCase())+'</span><span>'+esc(h.name)+'</span><span class="household-check">'+(h.id===household?icon('check'):'')+'</span></button>').join('')+'</div><div class="record-menu separated">'+btn(tr("Create household"),'create-household')+'</div>','household-menu');return;
    }
    if(action==='switch-household'){if(!dirtyGuard())return;closeModal();await reload({target:record,to:'home'});window.scrollTo({top:0,behavior:'instant'});return;}
    if(action==='split-mode'){
      const form=button.closest('form'),method=button.dataset.method;form.dataset.dirty='1';form.elements.method.value=method;
      $$('[data-action="split-mode"]',form).forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      if(method==='percentage'&&expenseParticipants(form).every(p=>Number(p.value)===0)){const fields=$$('input[name="participant"]:checked',form);fields.forEach((field,i)=>{form.elements['share-'+field.value].value=((Math.floor(10000/fields.length)+(i<10000%fields.length?1:0))/100).toFixed(2);});}
      updatePreview();return;
    }
    if(action==='push-enable'){button.disabled=true;if(await enablePush())notify(tr("Notifications enabled on this device."));return;}
    if(action==='push-disable'){button.disabled=true;await disablePush();showPush();notify(tr("Notifications disabled on this device."));return;}
    if(action==='push-test'){button.disabled=true;if(pushState!=='enabled'&&!await enablePush())return;await api('/push/test',{endpoint:pushSubscription.endpoint});notify(tr("Test sent to the notification worker. Check this device’s notifications shortly."));return;}
    if(action==='update-app'){if(!dirtyGuard())return;if(updateWaiting?.state==='activated'){location.reload();return;}if(updateWaiting){updateWaiting.postMessage('ACTIVATE_UPDATE');}return;}
    if(action==='push-later'){localStorage.setItem('home.push-later','1');showPush();return;}
    if(action==='copy-vipps'){await navigator.clipboard.writeText(button.dataset.number);button.textContent=tr("Copied");return;}
    if(action==='edit-payment'){
      const input=$('#pay-value');input.dataset.previous=input.value;
      button.hidden=true;button.setAttribute('aria-expanded','true');
      $('#pay-inline').hidden=false;
      input.focus();input.select();return;
    }
    if(action==='finish-edit'){finishEdit();return;}
    if(action==='copy-amount'){await navigator.clipboard.writeText(amountToCopy());button.textContent=tr("Copied");return;}
    if(action==='vipps'){if($('.paid-button').disabled){event.preventDefault();return;}vippsOpened=true;copyForVipps();setTimeout(()=>{if(vippsOpened&&button.closest('dialog[open]')&&document.visibilityState==='visible'&&document.hasFocus())$('.vipps-status').textContent=tr("Vipps did not open. Open it yourself, then come back and tap “I’ve paid”.");},2500);return;}
    if(action==='pay-person'||action==='pay-due'){personSheet(record,action==='pay-due');return;}
    if(action==='pay-expense'){const e=data.expenses.find(e=>e.id===record);paySheet({uid:e.payer,amount:remaining(e,me.user.id,true),title:memberName(e.payer),call:'expense',id:record});return;}
    if(action==='paid'){updatePay();if(button.disabled)return;button.disabled=true;const amount=button.dataset.amount,requestId=button._key||=crypto.randomUUID();await ({person:()=>api(path+'/pay',{user_id:record,amount,total:button.dataset.total,...button._scope,requestId}),expense:()=>api(`${path}/expenses/${record}/settle`,{amount,total:button.dataset.total,requestId}),due:()=>api(`${path}/dues/${record}/sent`,{})}[button.dataset.call])();closeModal();notify(tr("Marked as paid. Waiting for confirmation."));await reload();return;}
    if(action==='due-menu'){
      const {f,d}=openDues().find(x=>x.d.id===record),own=d.user_id===me.user.id;
      if(f.holder!==me.user.id){if(d.status==='due')paySheet({uid:f.holder,amount:d.amount,title:f.name,call:'due',id:d.id});else modal(f.name,`<p>${tr("You marked")} ${kr(d.amount)} ${tr("as paid.")} ${name(f.holder)} ${tr("has not confirmed it yet.")}</p><div class="record-menu">${btn(tr("I haven’t paid after all"),'due-reject',`data-id="${d.id}"`)}</div>`);return;}
      modal(memberName(d.user_id),`<p class="muted">${kr(d.amount)} ${tr("to")} ${esc(f.name)} · ${dueStatus(d)}</p><div class="record-menu">${btn(own?tr("I’ve moved it to the fund"):tr("Received"),'due-confirm',`data-id="${d.id}"`)}${d.status==='sent'?btn(tr("Not received"),'due-reject',`data-id="${d.id}"`,'danger'):btn(tr("Skip this payment"),'due-waive',`data-id="${d.id}"`,'danger')}</div>`);return;
    }
    if(action==='fund-new'){fundForm();return;}
    const fund=data?.funds.find(f=>f.id===record);
    if(action==='fund-edit'){fundForm(fund);return;}
    if(action==='fund-in'||action==='fund-out'){const out=action==='fund-out';modal(out?tr("Money out"):tr("Money in"),`<form data-form="entry" data-id="${record}"><input type="hidden" name="direction" value="${out?'out':'in'}">${field(tr("Amount (NOK)"),'amount','text','','required inputmode="decimal" placeholder="0.00"')}${field(out?tr("Where did it go?"):tr("Where did it come from?"),'party','text','',`required maxlength="120" placeholder="${out?tr("e.g. IKEA"):tr("e.g. Deposit refund")}"`)}${field(tr("What for? (optional)"),'note','text','','maxlength="500"')}${field(tr("Date"),'date','date',day(),`required max="${day()}"`)}${actions(out?tr("Record money out"):tr("Record money in"))}</form>`);return;}
    if(action==='fund-menu'){modal(fund.name,`<div class="record-menu">${btn(tr("Correct the balance"),'fund-balance',`data-id="${record}"`)}${btn(tr("Edit name and contributions"),'fund-edit',`data-id="${record}"`)}${data.members.length>1?btn(tr("Let someone else hold the fund"),'fund-transfer',`data-id="${record}"`):''}${btn(tr("Close fund"),'fund-close',`data-id="${record}"`,'danger')}</div>${formError}`);return;}
    if(action==='fund-balance'){modal(tr("Correct the balance"),`<form data-form="balance" data-id="${record}">${field(tr("Actually in the account (NOK)"),'balance','text',plain(Math.max(0,fund.balance)),'required inputmode="decimal"')}${field(tr("Why is it different?"),'note','text','',`required maxlength="500" placeholder="${tr("e.g. Interest")}"`)}${actions()}</form>`);return;}
    if(action==='fund-transfer'){modal(tr("Who holds the fund?"),`<form data-form="transfer" data-id="${record}">${select(tr("New holder"),'user_id',memberOptions().filter(m=>m.value!==me.user.id))}<p class="fine muted">${tr("Only they can change the balance after this. Move the actual money yourself.")}</p>${actions(tr("Change holder"))}</form>`);return;}
    if(action==='fund-entry'){const f=data.funds.find(f=>f.entries.some(e=>e.id===record)),e=f.entries.find(e=>e.id===record);modal(e.party,`<p><strong>${e.amount>0?'+':'−'}${kr(Math.abs(e.amount))}</strong> · ${fmt(e.date)}</p>${e.note?`<p>${esc(e.note)}</p>`:''}${!e.reverses&&!e.reversed&&!f.closed?`<div class="record-menu">${btn(tr("Reverse this entry"),'fund-reverse',`data-id="${e.id}" data-fund="${f.id}"`,'danger')}</div>`:''}${formError}`);return;}
    if(action==='add-rule'||action==='edit-rule'){const rule=data.rules.find(x=>x.id===record);modal(rule?tr("Edit rule"):tr("Add rule"),`<form data-form="rule" data-id="${rule?.id||''}">${field(tr("Rule"),'title','text',rule?.title||'',`required maxlength="160" placeholder="${tr("e.g. Quiet after 23:00")}"`)}<div class="field"><label>${tr("Details (optional)")}<textarea name="body" maxlength="2000">${esc(rule?.body||'')}</textarea></label></div>${actions(rule?tr("Save"):tr("Add rule"))}</form>`);return;}
    if(action==='rule-menu'){const i=data.rules.findIndex(x=>x.id===record);modal(data.rules[i].title,`<div class="record-menu">${btn(tr("Edit rule"),'edit-rule',`data-id="${record}"`)}${admin()&&i>0?btn(tr("Move up"),'rule-up',`data-id="${record}"`):''}${admin()&&i<data.rules.length-1?btn(tr("Move down"),'rule-down',`data-id="${record}"`):''}${btn(tr("Remove rule"),'rule-remove',`data-id="${record}"`,'danger')}</div>`);return;}
    if(action==='away'){const m=data.members.find(m=>m.id===record);if(m.away_until){button.disabled=true;await api(path+'/away',{user_id:record,until:''});await reload();return;}modal(record===me.user.id?tr("I’m away"):m.name+` ${tr("is away")}`,`<form data-form="away" data-id="${record}">${field(tr("Until and including"),'until','date',day(),`required min="${day()}"`)}<p class="fine muted">${tr("Rotating chores due before then go to the next person.")}</p>${actions()}</form>`);return;}
    if(action==='choose-picture'){
      const field=button.closest('details'),form=button.form;
      form.dataset.dirty='1';form.elements.picture.value=button.dataset.key;
      $$('[data-key]',field).forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      refreshPicture(form);
      if(form.dataset.form!=='picture'){field.open=false;$('summary',field).focus();}
      return;
    }
    if(action==='expense-picture'||action==='chore-picture'){
      const kind=action==='expense-picture'?'expenses':'chores',item=data[kind].concat(kind==='expenses'?extraExpenses:[]).find(x=>x.id===record);
      modal(tr("Change picture"),`<form data-form="picture" data-kind="${kind}" data-id="${record}" data-title="${esc(item.title)}" data-category="${esc(item.category||'')}">${pictureField(kind==='expenses'?'expense':'chore',item,true)}${actions()}</form>`);return;
    }
    if(action==='delete-chore'){
      const c=data.chores.find(x=>x.id===record);
      const scope=c.done?'completed':c.repeat_days?'series':'single';
      const warning=c.done?tr("Only this completed record will be removed."):c.repeat_days?tr("This removes the current chore and stops future repeats. Earlier completions stay in history."):tr("This will remove the chore from the household.");
      modal(tr("Delete chore?"),`<p><strong>${esc(c.title)}</strong></p><p>${warning}</p>${formError}<div class="actions">${btn(tr("Cancel"),'close')}${btn(tr("Delete chore"),'confirm-delete-chore',`data-id="${record}" data-scope="${scope}"`,'danger')}</div>`);return;
    }
    if(action==='confirm-delete-chore'){
      button.disabled=true;
      await api(`${path}/chores/${record}/delete`,{scope:button.dataset.scope});
      closeModal();notify(tr("Chore deleted."));await reload();return;
    }
    if(action==='edit-chore'){choreForm(data.chores.find(c=>c.id===record));return;}
    if(action==='rotation-mode'){const form=button.closest('form');form.dataset.dirty='1';form.elements.rotation_mode.value=button.dataset.mode;$$('[data-action="rotation-mode"]',form).forEach(b=>b.setAttribute('aria-pressed',String(b===button)));updateRotation();return;}
    if(action==='rotation-move'){const row=button.closest('.rotation-person'),other=button.dataset.step==='1'?row.nextElementSibling:row.previousElementSibling;if(other?.classList.contains('rotation-person')){button.form.dataset.dirty='1';if(button.dataset.step==='1')other.after(row);else other.before(row);button.focus();}return;}
    if(action==='theme'){applyTheme(button.dataset.theme);if($('#dialog').open&&$('#dialog').classList.contains('more-menu'))showMore();else $$('[data-action=theme]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.theme===theme)));return;}
    if(action==='chore-menu'){
      const c=data.chores.find(c=>c.id===record);
      const recurrence=c.repeat_days?everyDays(c.repeat_days)+(c.rotation.length>1?c.rotation_mode==='fair'?` · ${tr("Goes to whoever has done least")}`:` · ${tr("Takes turns")}`:''):'';
      const plan=c.upcoming?.length?`<ol class="turn-list"><li>${avatar(c.assignee,'tiny')}<span>${name(c.assignee)}</span><span class="meta">${tr("Now")}</span></li>${c.upcoming.map(t=>`<li>${avatar(t.user_id,'tiny')}<span>${name(t.user_id)}</span><span class="meta">${fmt(t.due)}</span></li>`).join('')}</ol>`:'';
      const manage=c.canManage?btn(tr("Change picture"),'chore-picture',`data-id="${record}"`)+btn(tr("Delete chore"),'delete-chore',`data-id="${record}"`,'danger'):'';
      const menu=c.done?(c.canUndo?btn(tr("Mark as not done"),'undo-chore',`data-id="${record}"`):'')+manage:[c.assignee===me.user.id&&data.members.length>1?c.swap_to?btn(tr("Cancel request"),'cancel-swap',`data-id="${record}" data-request="${c.swap_id||''}"`):btn(tr("Swap or ask for help"),'swap',`data-id="${record}"`):'',c.swap_to===me.user.id?swapButtons(c):'',admin()?btn(tr("Edit chore"),'edit-chore',`data-id="${record}"`)+btn(tr("Give to someone else"),'reassign',`data-id="${record}"`):'',manage].join('');
      modal(c.title,(recurrence?'<p class="muted recurrence">'+esc(recurrence)+'</p>':'')+(c.swap_to?terms(c,c.swap_to===me.user.id):'')+plan+'<div class="record-menu">'+(menu||`<p class="muted">${tr("Assigned to")} `+name(c.assignee)+'</p>')+'</div>');return;
    }
    if(action==='shopping-menu'){const s=data.shopping.find(s=>s.id===record);modal(s.title,'<div class="record-menu">'+btn(tr("Edit item"),'edit-shopping',`data-id="${record}"`)+btn(tr("Remove item"),'remove-shopping',`data-id="${record}"`,'danger')+'</div>');return;}
    if(action==='review-repayment'){reviewPayment(record);return;}
    if(action==='reload'){await reload();return;}
    if(action==='logout'){await disablePush().catch(()=>{});await api('/auth/logout',{});signOut();return;}
    if(action==='resend-logged'){await api('/auth/resend',{email:me.user.email});notify(tr("Verification email requested."));return;}
    if(action==='create-household'){modal(tr("Create household"),`<form data-form="household">${field(tr("Household name"),'name','text','',`required maxlength="100" placeholder="${tr("e.g. Our flat")}"`)}${actions(tr("Create household"))}</form>`);return;}
    if(action==='rename-household'){modal(tr("Rename household"),`<form data-form="rename">${field(tr("Household name"),'name','text',data.household.name,'required maxlength="100"')}${actions()}</form>`);return;}
    if(action==='dismiss-invite'){sessionStorage.removeItem('home.invite');closeModal();return;}
    if(action==='accept-invite'){const r=await api('/invitations/accept',button.dataset.invitation?{invitationId:button.dataset.invitation}:{token:button.dataset.token});sessionStorage.removeItem('home.invite');closeModal();await reload({target:r.id,to:'home'});return;}
    if(action==='add-chore'){choreForm();return;}
    if(action==='add-expense'){expenseForm();return;}
    if(action==='receipt'){modal(tr("Attach receipt"),`<form data-form="receipt" data-id="${record}"><div class="field"><label>${tr("PNG, JPEG or PDF · large photos are made smaller")}<input name="receipt" type="file" accept="image/png,image/jpeg,application/pdf" required></label></div>${actions(tr("Upload receipt"))}</form>`);return;}
    if(action==='swap'){swapForm(data.chores.find(c=>c.id===record));return;}
    if(action==='reassign'){modal(tr("Give to someone else"),`<form data-form="reassign" data-id="${record}">${select(tr("Assign to"),'user_id',memberOptions())}${actions(tr("Save"))}</form>${btn(tr("Stop repeating and rotating"),'stop-chore',`data-id="${record}"`,'quiet danger')}`);return;}
    if(action==='edit-shopping'){const s=data.shopping.find(s=>s.id===record);modal(tr("Edit item"),`<form data-form="edit-shopping" data-id="${record}">${field(tr("Item"),'title','text',s.title,`required maxlength="160" placeholder="${tr("e.g. Milk")}"`)}${field(tr("Quantity"),'quantity','text',s.quantity,`maxlength="40" placeholder="${tr("e.g. 2 l")}"`)}<input type="hidden" name="oldTitle" value="${esc(s.title)}"><input type="hidden" name="oldQuantity" value="${esc(s.quantity)}">${actions()}</form>`);return;}
    if(action==='manage-member'){const m=data.members.find(m=>m.id===record);modal(m.name,`<div class="stack">${btn(m.role==='admin'?tr("Make member"):tr("Make administrator"),'role',`data-id="${record}" data-role="${m.role==='admin'?'member':'admin'}"`)}${btn(tr("Transfer ownership"),'role',`data-id="${record}" data-role="owner"`)}${btn(tr("Remove from household"),'remove-member',`data-id="${record}"`,'danger')}</div>${formError}`);return;}
    if(action==='export'){exportDialog();return;}
    const bill=data?.bills.find(b=>b.id===data.expenses.concat(extraExpenses).find(e=>e.id===record)?.template_id);
    const destructive={'remove-picture':tr("Remove your picture?"),void:tr("Void this expense? It stays in the history.")+(bill?.active?` ${tr("Future bills continue. Next:")} `+fmt(bill.next_due).replace(/\.$/,'')+tr('. Use Recurring bills to stop the series.'):''),reject:tr("Reject this repayment? The amount will become unpaid again."),leave:tr("Leave this household? Outstanding obligations must be settled first."),revoke:tr("Revoke this invitation?"), 'remove-member':tr("Remove this member from the household?"),'stop-bill':tr("Stop future bills? Existing expenses stay in the ledger."),'clear-shopping':tr("Remove all checked items?"), 'remove-shopping':tr("Remove this shopping item?"),'rule-remove':tr("Remove this house rule?"),'fund-close':tr("Close this fund? Its history stays visible."),'fund-reverse':tr("Reverse this entry? Both entries stay in the history."),'due-waive':tr("Skip this payment? The person will no longer owe it.")};
    if(action==='clear-shopping'&&checking)await checking;
    if(destructive[action]&&!confirm(destructive[action]))return;
    if(action==='role'&&button.dataset.role==='owner'&&!confirm(tr("Transfer ownership to this member? You will become an administrator.")))return;
    button.disabled=true;
    const calls={'remove-picture':()=>api('/picture',{},'DELETE'),...Object.fromEntries(['confirm','reject','waive'].map(x=>['due-'+x,()=>api(`${path}/dues/${record}/${x}`,{})])),...Object.fromEntries(['up','down','remove'].map(x=>['rule-'+x,()=>api(`${path}/rules/${record}/${x}`,{})])),'fund-close':()=>api(`${path}/funds/${record}/close`,{}),'fund-reverse':()=>api(`${path}/funds/${button.dataset.fund}/reverse`,{id:record}),complete:()=>api(`${path}/chores/${record}/complete`,{}),...Object.fromEntries(['accept','decline','cancel'].map(x=>[x+'-swap',()=>api(`${path}/chores/${record}/${x}`,{request_id:button.dataset.request||null})])),'stop-chore':()=>api(`${path}/chores/${record}/stop`,{}),...Object.fromEntries(['confirm','reject','withdraw'].map(x=>[x,()=>api(`${path}/payments/${record}/${x}`,{total:button.dataset.total})])),void:()=>api(`${path}/expenses/${record}/void`,{}),'stop-bill':()=>api(path+'/bills/stop',{id:record}),revoke:()=>api(path+'/revoke',{id:record}),role:()=>api(path+'/member',{user_id:record,role:button.dataset.role}),leave:()=>api(path+'/leave',{}),'remove-member':()=>api(path+'/leave',{user_id:record}),'clear-shopping':()=>api(path+'/shopping/clear',{}),'remove-shopping':()=>api(path+'/shopping/'+record,{},'DELETE')};
    if(calls[action]){const result=await calls[action]();closeModal();notify(tr("Saved."));await reload();if(action==='complete')offerUndo({undo:record},tr("Chore completed."),'undo-chore');else offerUndo(result);}
  }catch(e){
    // Someone else got there first: what is on screen is out of date, so show the current state together with the reason.
    if(e.status===409&&data&&!$('#dialog[open] form')){closeModal();await reload();notify(e.message);}
    else if($('#dialog').open&&$('.error',$('#dialog')))$('.error',$('#dialog')).textContent=e.message;
    else notify(e.message);
  }finally{button.disabled=false;}
});
document.addEventListener('change',event=>{const el=event.target;if(el.dataset.shopping)queueCheck(el.dataset.shopping,el.checked);if(el.closest('form[data-form=expense],form[data-form=bill]'))updatePreview();if(el.closest('form[data-form=chore]'))updateRotation();if(el.name==='contributions')$('.plan',el.form).classList.toggle('hidden',!el.checked);});
document.addEventListener('input',event=>{
  if(event.target.closest('.pay-amount'))updatePay();

  if(event.target.form?.dataset.form==='shopping'&&event.target.name==='title'){
    const item=data.recent.find(r=>r.title===event.target.value);if(item)event.target.form.elements.quantity.value=item.quantity;
  }
  if(event.target.form&&['title','category'].includes(event.target.name))refreshPicture(event.target.form);
  if(event.target.name==='common')$$('.share-value',event.target.form).forEach(i=>i.value=event.target.value);if(event.target.closest('form[data-form=expense],form[data-form=bill]'))updatePreview();});
window.addEventListener('online',()=>reload({quiet:true}));window.addEventListener('offline',()=>notify(tr("You are offline. Changes need an internet connection.")));
$('#dialog').addEventListener('close',()=>$('.mobile-more')?.removeAttribute('data-open'));
$('#dialog').addEventListener('click',event=>{if(event.target!==$('#dialog'))return;const bounds=event.target.getBoundingClientRect();if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)leaveDialog();});
$('#dialog').addEventListener('cancel',event=>{if(event.target!==$('#dialog'))return;event.preventDefault();leaveDialog();});
sheetDismiss($('#dialog'),leaveDialog);
setInterval(()=>{if((me||$('.kept-list'))&&document.visibilityState==='visible'&&!$('#dialog').open&&!$('input:focus,textarea:focus,select:focus,details[open]'))reload({quiet:true});},20000);
if('serviceWorker'in navigator){
  let activating=false,controlled=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!controlled){controlled=true;return;}if(activating)return;activating=true;if(draft()){notify(tr("Update ready. Finish your form, then reload."));return;}location.reload();});
  navigator.serviceWorker.addEventListener('message',async e=>{
    if(!me)return;
    if(e.data==='REFRESH')reload({quiet:true});
    if(e.data?.type==='OPEN'&&dirtyGuard()){
      const params=new URLSearchParams(e.data.url.split('#')[1]||''),next=params.get('open');
      closeModal();overviewRequested=next==='overview';
      await reload({target:params.get('h')||household,to:Object.hasOwn(PAGES,next)?next:'home'});
      window.scrollTo({top:0,behavior:'instant'});
    }
  });
  navigator.serviceWorker.register('/sw.js').then(reg=>{serviceRegistration=reg;const offer=()=>{updateWaiting=reg.waiting;if(updateWaiting){let bar=$('#app-update');if(!bar){bar=document.createElement('div');bar.id='app-update';bar.className='update-banner';bar.setAttribute('role','status');bar.innerHTML=`<span>${tr("A Home. update is ready.")}</span>`+btn(tr("Reload"),'update-app');document.body.append(bar);}}};if(reg.waiting)offer();reg.addEventListener('updatefound',()=>{reg.installing?.addEventListener('statechange',()=>{if(reg.waiting&&navigator.serviceWorker.controller)offer();});});}).catch(()=>{pushState='unsupported';});
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){backFromVipps();serviceRegistration?.update().catch(()=>{});if(me){reload({quiet:true});checkPush();}}});
const slowStart=setTimeout(()=>{if(!me&&!pendingToken)showKeptList(tr("Still waiting for Home …"));},3000);
await reload();clearTimeout(slowStart);

// Keep the app within the visible area when Safari's keyboard changes its viewport.
function syncViewport(){const viewport=window.visualViewport;document.documentElement.style.setProperty('--app-height',(viewport?.height||innerHeight)+'px');document.documentElement.style.setProperty('--viewport-top',(viewport?.offsetTop||0)+'px');}
syncViewport();window.addEventListener('resize',syncViewport);window.visualViewport?.addEventListener('resize',syncViewport);window.visualViewport?.addEventListener('scroll',syncViewport);
// The owner requested fixed-scale touch navigation. OS accessibility zoom remains outside page control.
for(const name of ['gesturestart','gesturechange'])document.addEventListener(name,event=>event.preventDefault(),{passive:false});
document.addEventListener('touchmove',event=>{if(event.touches.length>1)event.preventDefault();},{passive:false});
