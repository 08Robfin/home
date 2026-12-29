import {icon,illustration,graphic,landscape,matchArt,expenseGraphic,fundPicture} from './art.js';
import {createPager,sheetDismiss} from './swipe.js';
import {qrSvg} from './qr.js';
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kr=n=>new Intl.NumberFormat('nb-NO',{style:'currency',currency:'NOK',minimumFractionDigits:n%100?2:0,maximumFractionDigits:2}).format(n/100);
const plain=n=>(n/100).toFixed(2);
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Oslo'}).format(new Date());
const fmt=d=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short'}).format(new Date(d+'T12:00:00Z'));
const dateLabel=d=>`${d<day()?'Overdue · ':d===day()?'Today · ':''}${fmt(d)}`;
const dateClass=d=>d<day()?'overdue':'';
// Inline, because an <img> is fetched again on every render and blinks between pages. Same drawing as icon.svg.
const logo='<svg viewBox="0 0 120 120" class="logo" aria-hidden="true"><g transform="translate(1 -1) rotate(10 60 60)"><rect x="80" y="12" width="18" height="35" rx="5" fill="#ffcb62"/><path transform="translate(0 7)" fill="#174d40" d="M10 55Q10 47 17 42L50 15Q60 7 70 15L103 42Q110 47 110 55V89Q110 101 97 101H23Q10 101 10 89Z"/><path fill="#46c393" d="M10 55Q10 47 17 42L50 15Q60 7 70 15L103 42Q110 47 110 55V89Q110 101 97 101H23Q10 101 10 89Z"/><g fill="#113e34"><rect x="33" y="48" width="12" height="21" rx="6"/><rect x="75" y="48" width="12" height="21" rx="6"/></g><path d="M47 77Q60 91 73 77" stroke="#113e34" stroke-width="7.5" stroke-linecap="round" fill="none"/></g></svg>';
const brand=`<a class="brand" href="/" aria-label="Home.">${logo}Home.</a>`;
let me=null,data=null,household=localStorage.getItem('home.household'),page='home',authMode='login',feedback='',viewError='';
let noticeTimer;
let pushState='checking',pushSubscription=null,serviceRegistration=null,updateWaiting=null;
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const appleMobile=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
function pushMessage(){return ({checking:'Checking this device…',unsupported:'Push notifications are not supported by this browser.',install:'On iPhone or iPad, add Home. to your Home Screen, then open it from its icon to enable push.',denied:'Notifications are blocked. Allow them in your device’s notification settings, then reopen Home.',enabled:'Enabled on this device. ',disabled:'Works even when Home. is closed.',error:'Could not check notifications. Reopen Home. to try again.'})[pushState];}
function showPush(){const target=$('#push-controls');if(target)target.innerHTML=pushControls();const prompt=$('#push-prompt');if(prompt)prompt.outerHTML=pushPrompt();}
// Offered once on the installed app, where push actually works; permission is still asked from the tap.
function pushPrompt(){return pushState==='disabled'&&installed()&&!localStorage.getItem('home.push-later')?`<section class="section prompt" id="push-prompt"><span class="item-symbol">${icon('bell')}</span><div class="row-main"><p class="row-title">Get notified on this phone</p><div class="row-actions">${btn('Turn on','push-enable','','primary small')}${btn('Not now','push-later','','quiet small')}</div></div></section>`:'<div id="push-prompt" hidden></div>';}
function pushControls(){return '<p class="fine muted">'+pushMessage()+'</p>'+(['enabled','disabled'].includes(pushState)?'<div class="row-actions">'+(pushState==='enabled'?btn('Send test notification','push-test')+btn('Disable on this device','push-disable','','quiet'):btn('Enable on this device','push-enable','','primary')+btn('Send test notification','push-test'))+'</div>':'');}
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
function themeControl(){return '<div class="theme-picker" role="group" aria-label="Appearance">'+['light','dark','system'].map(value=>'<button type="button" data-action="theme" data-theme="'+value+'" aria-pressed="'+(theme===value)+'">'+value[0].toUpperCase()+value.slice(1)+'</button>').join('')+'</div>';}
const TABS=['home','chores','payments','shopping'];
const PAGES={home:'Home',chores:'Chores',payments:'Payments',fund:'Fund',shopping:'Shopping',rules:'House rules',settings:'Settings'};
const tabOf=p=>p==='fund'?'payments':p; // The fund lives under Payments in the phone dock.
let previousPage='home';
function setPill(value,animate) {const tabs=$('.mobile-tabs');if(!tabs)return;tabs.classList.toggle('tracking',!animate);tabs.style.setProperty('--pill',value);}
function highlightTab(p){$$('.mobile-tabs .nav-button').forEach(b=>b.classList.toggle('active',b.dataset.page===tabOf(p)));}
const pager=createPager({
  neighbours(){const i=TABS.indexOf(page);return i<0?{previous:page==='fund'?'payments':'home'}:{previous:TABS[i-1],next:TABS[i+1]};},
  paint:p=>pageContent(p),
  progress(target,amount,animate){const from=TABS.indexOf(tabOf(page)),to=TABS.indexOf(tabOf(target));if(from>=0&&to>=0)setPill(from+(to-from)*amount,animate);highlightTab(amount>.5?target:page);},
  commit(target){show(target,false);}
});
function show(next,animateNav=true){previousPage=page;page=next;render(animateNav);window.scrollTo({top:0,behavior:'instant'});$('#main').focus({preventScroll:true});}
function navigate(next,{slide=true}={}){
  closeModal();if(next===page){window.scrollTo({top:0,behavior:still()?'instant':'smooth'});return;}
  const order=Object.keys(PAGES);if(slide&&data&&pager.slide(next,order.indexOf(next)>order.indexOf(page)?1:-1))return;show(next);
}
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const menuButton=(label,name,action,extra='',cls='')=>`<button type="button" class="menu-row ${cls}" data-action="${action}" ${extra}>${icon(name)}<span>${esc(label)}</span></button>`;
function showMore(){modal('More', '<div class="record-menu">'+(data?menuButton('Shared fund','fund','navigate','data-page="fund"')+menuButton('House rules','rules','navigate','data-page="rules"'):'')+menuButton('Settings','settings','navigate','data-page="settings"')+menuButton('Create household','plus','create-household')+'</div><h3 class="appearance-label">Appearance</h3>'+themeControl()+'<div class="record-menu separated">'+btn('Sign out','logout','','danger')+'</div>','more-menu');$('.mobile-more')?.setAttribute('data-open','true');}

const fragment=new URLSearchParams(location.hash.slice(1));
let pendingToken=fragment.has('verify')?{kind:'verify',value:fragment.get('verify')}:fragment.has('email')?{kind:'email',value:fragment.get('email')}:fragment.has('reset')?{kind:'reset',value:fragment.get('reset')}:null;
if(fragment.has('invite'))sessionStorage.setItem('home.invite',fragment.get('invite'));
// Notifications open the page they are about.
function openTarget(params){const p=params.get('open'),h=params.get('h');if(h)household=h;return Object.hasOwn(PAGES,p)?p:'home';}
if(fragment.has('open'))page=openTarget(fragment);
if(location.hash)history.replaceState(null,'',location.pathname);

async function api(path,body,method=body===undefined?'GET':'POST') {
  if(!navigator.onLine)throw new Error('You are offline. Reconnect to save changes.');
  const response=await fetch('/api'+path,{method,credentials:'same-origin',headers:body===undefined?{}:{'Content-Type':'application/json','X-Home-Request':'1'},body:body===undefined?undefined:JSON.stringify(body)});
  const result=await response.json();if(!response.ok){const error=new Error(result.error||'Could not complete this request.');error.status=response.status;throw error;}return result;
}
function notify(message){clearTimeout(noticeTimer);$('#notice').textContent=message;noticeTimer=setTimeout(()=>$('#notice').textContent='',5000);}
const btn=(label,action,extra='',cls='')=>`<button type="button" class="${cls}" data-action="${action}" ${extra}>${esc(label)}</button>`;
const field=(label,name,type='text',value='',extra='')=>`<div class="field"><label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label></div>`;
const select=(label,name,options,value='',extra='')=>`<div class="field"><label>${label}<select name="${name}" ${extra}>${options.map(o=>`<option value="${esc(o.value)}" ${o.value===value?'selected':''}>${esc(o.label)}</option>`).join('')}</select></label></div>`;
const memberOptions=()=>data.members.map(m=>({value:m.id,label:m.name}));
const phoneNumber=n=>n.replace(/^(\d{3})(\d{2})(\d{3})$/,'$1 $2 $3');
const vippsField=value=>field('Vipps number','vipps','tel',value?phoneNumber(value):'','required inputmode="tel" autocomplete="tel-national" maxlength="20" placeholder="e.g. 912 34 567"');
// Vipps documents qr.vipps.no/28/2/01/031/<number>?v=1 as a person's own code. Scanned on a real phone, the web link opened Vipps
// on the right person. Older links could carry an amount; Vipps stopped that, so the amount is copied and the sheet says to enter it.
// Phones get the link as a button, computers get the same link as a QR code. The stylesheet picks one.
const vippsLink=number=>number?`https://qr.vipps.no/28/2/01/031/47${number}?v=1`:'vipps://';
// Vipps’ official wordmark, copied unchanged from cdn.vippsmobilepay.com/js/button/button.js. Do not redraw or recolour it.
const vippsLogo='<svg class="vipps-logo" viewBox="0 0 64 17" fill="none" role="img" aria-label="Vipps"><path fill-rule="evenodd" clip-rule="evenodd" d="M64 5.38c-.72-2.75-2.47-3.84-4.86-3.84-1.93 0-4.36 1.1-4.36 3.72 0 1.7 1.18 3.03 3.09 3.37l1.81.32c1.23.23 1.58.7 1.58 1.32 0 .7-.76 1.1-1.89 1.1-1.48 0-2.4-.52-2.55-2l-2.61.41c.4 2.85 2.96 4.02 5.26 4.02 2.18 0 4.5-1.25 4.5-3.78 0-1.71-1.04-2.96-3-3.33l-1.99-.36c-1.11-.2-1.48-.75-1.48-1.27 0-.67.72-1.1 1.7-1.1 1.26 0 2.15.43 2.19 1.82l2.61-.4ZM5.92 9.7l2.72-7.86h3.19L7.1 13.5H4.73L0 1.84h3.19L5.92 9.7Zm16.69-4.52c0 .93-.74 1.57-1.6 1.57-.87 0-1.61-.64-1.61-1.57S20.14 3.6 21 3.6c.87 0 1.6.65 1.6 1.58Zm.5 4.12c-1.08 1.37-2.2 2.32-4.2 2.32-2.04 0-3.63-1.21-4.86-2.99-.5-.73-1.25-.89-1.81-.5-.51.36-.64 1.13-.16 1.8 1.7 2.56 4.07 4.05 6.83 4.05 2.53 0 4.5-1.2 6.04-3.23.58-.75.56-1.51 0-1.94-.51-.4-1.27-.26-1.85.49Zm7.09-1.66c0 2.38 1.4 3.64 2.96 3.64 1.48 0 3-1.17 3-3.64 0-2.42-1.52-3.6-2.98-3.6-1.58 0-2.98 1.12-2.98 3.6Zm0-4.18v-1.6h-2.9v15.68h2.9v-5.58a4.33 4.33 0 0 0 3.64 1.84c2.65 0 5.25-2.06 5.25-6.3 0-4.06-2.7-5.96-5-5.96-1.83 0-3.09.83-3.89 1.92Zm13.93 4.18c0 2.38 1.4 3.64 2.96 3.64 1.48 0 3-1.17 3-3.64 0-2.42-1.52-3.6-2.98-3.6-1.58 0-2.98 1.12-2.98 3.6Zm0-4.18v-1.6h-2.9v15.68h2.9v-5.58a4.33 4.33 0 0 0 3.64 1.84c2.65 0 5.24-2.06 5.24-6.3 0-4.06-2.7-5.96-5-5.96-1.83 0-3.08.83-3.88 1.92Z" fill="currentColor"/></svg>';
const vippsOf=uid=>data.members.find(m=>m.id===uid)?.vipps;
const memberName=uid=>data?.members.find(m=>m.id===uid)?.name||'Former member';
const name=uid=>esc(memberName(uid));
const empty=(message,art='')=>art?`<div class="empty-state">${illustration(art)}<p>${esc(message)}</p></div>`:`<p class="empty">${esc(message)}</p>`;
const avatar=(uid,cls='')=>{const i=data.members.map(m=>m.id).sort().indexOf(uid);return `<span class="avatar tone-${i<0?'none':i%6} ${cls}" data-face="${uid}" aria-hidden="true">${face(uid)}</span>`;};
// Pictures are kept in memory, because an <img> from the server is fetched again on every render and blinks.
const pictures=new Map();
const face=uid=>pictures.has(uid)?`<img src="${pictures.get(uid).url}" alt="" decoding="sync">`:esc(memberName(uid)[0].toUpperCase());
async function loadPictures(){
  const h=household;
  await Promise.all((data?.members||[]).map(async m=>{
    if(pictures.get(m.id)?.version===(m.picture??undefined))return;
    const response=m.picture?await fetch(`/api/h/${h}/members/${m.id}/picture`).catch(()=>null):null;if(m.picture&&!response?.ok)return;
    const url=response&&URL.createObjectURL(await response.blob()),old=pictures.get(m.id);
    if(url)pictures.set(m.id,{version:m.picture,url});else pictures.delete(m.id);
    if(data)$$(`[data-face="${m.id}"]`).forEach(span=>span.innerHTML=face(m.id));if(old)URL.revokeObjectURL(old.url);
  }));
}
// Outside the page, so a refresh while the photo picker is open cannot remove it.
const pictureInput=Object.assign(document.createElement('input'),{type:'file',accept:'image/*',id:'picture-file',hidden:true});document.body.append(pictureInput);
pictureInput.addEventListener('change',async()=>{
  const file=pictureInput.files[0];if(!file)return;
  try{await api('/picture',{data:await squarePicture(file)});notify('Picture saved.');await reload();}catch(e){notify(e.message);}finally{pictureInput.value='';}
});
// Cropped and redrawn here, so the original photo and its location never leave the device.
async function squarePicture(file){
  const url=URL.createObjectURL(file);
  try{
    const image=new Image();image.src=url;await image.decode();
    const {naturalWidth:w,naturalHeight:h}=image,side=Math.min(w,h),canvas=document.createElement('canvas'),context=canvas.getContext('2d');if(!side)throw new Error();
    canvas.width=canvas.height=256;context.fillStyle='#fff';context.fillRect(0,0,256,256);context.imageSmoothingQuality='high';
    context.drawImage(image,(w-side)/2,(h-side)/2,side,side,0,0,256,256);return canvas.toDataURL('image/jpeg',.85).split(',')[1];
  }catch{throw new Error('This picture could not be read. Try a JPEG or PNG.');}finally{URL.revokeObjectURL(url);}
}
const admin=()=>data&&data.role!=='member';
const formError='<p class="error" role="alert"></p>';
const actions=(label='Save')=>`${formError}<div class="actions">${btn('Cancel','close')}<button class="primary" type="submit">${label}</button></div>`;
function heading(title,subtitle='',button=''){return `<header class="page-head"><div><h1>${esc(title)}</h1>${subtitle?`<p class="muted">${esc(subtitle)}</p>`:''}</div>${button}</header>`;}
function modal(title,content,kind=''){const d=$('#dialog');d.style.removeProperty('--drag');d.className=kind;d.innerHTML=`<div class="dialog-head"><h2 id="dialog-title" tabindex="-1" autofocus>${esc(title)}</h2><button type="button" class="quiet" data-action="close" aria-label="Close dialog">${icon('close')}</button></div>${content}`;if(!d.open){behind=matchMedia('(hover: none)').matches?{page,top:scrollY}:null;d.showModal();}d.scrollTop=0;d.scrollLeft=0;if(matchMedia('(pointer: fine)').matches)setTimeout(()=>$('input:not([type=checkbox]):not([type=hidden]),select,button[type=submit]',d)?.focus(),30);}
// Safari moves the page behind a sheet to make room for the keyboard and leaves it there. Put it back once the keyboard is gone.
// Safari ignores a scroll to exactly where the page was, so land on the pixel next to it.
let behind=null;
function restoreBehind(){
  if(!behind||$('#dialog').open||innerHeight-(window.visualViewport?.height??innerHeight)>100)return;
  const {page:from,top}=behind;behind=null;
  if(from===page&&Math.abs(scrollY-top)>2)window.scrollTo({top:top>1?top-1:top+1,behavior:'instant'});
}
$('#dialog').addEventListener('close',restoreBehind);
window.visualViewport?.addEventListener('resize',restoreBehind);
document.addEventListener('touchstart',()=>{if(!$('#dialog').open)behind=null;},{passive:true});
function closeModal(){const d=$('#dialog');if(d.open)d.close();}
function renderAuth(){
  let mode=pendingToken?.kind||authMode;
  const titles={login:'Sign in',register:'Create account',forgot:'Reset password',resend:'Resend verification',verify:'Verify email',email:'Confirm new email',reset:'Choose a new password'};
  let fields='';
  if(mode==='register')fields+=field('Name','name','text','','required maxlength="80" autocomplete="name"');
  if(['login','register','forgot','resend'].includes(mode))fields+=field('Email','email','email','','required maxlength="254" autocomplete="email" placeholder="name@example.com"');
  if(['login','register','reset'].includes(mode))fields+=field(mode==='reset'?'New password':'Password','password','password','',`required ${mode==='login'?'':'minlength="12"'} maxlength="128" autocomplete="${mode==='login'?'current-password':'new-password'}"`);
  if(mode==='register')fields+=vippsField();
  if(mode==='verify')fields='<p>Confirm your email address to use Home.</p>';
  if(mode==='email')fields='<p>You’ll sign in with the address this link was sent to.</p>';
  $('#app').innerHTML=`<main id="main" class="auth">${brand}<h1>${titles[mode]}</h1>${feedback?`<p class="feedback" role="status">${esc(feedback)}</p>`:''}<form data-form="auth" data-mode="${mode}">${fields}${formError}<button class="primary">${mode==='verify'?'Verify email':mode==='forgot'||mode==='resend'?'Send email':titles[mode]}</button></form><div class="auth-links">${mode==='email'&&me?btn('Not now','auth','','quiet'):btn(mode==='login'?'Create account':'Back to sign in','auth',`data-mode="${mode==='login'?'register':'login'}"`,'quiet')}${mode==='login'?btn('Forgot password?','auth','data-mode="forgot"','quiet'):''}</div>${mode==='register'?'<p class="fine muted">Use at least 12 characters. You’ll need to verify your email. Only people in your household can see your Vipps number.</p>':''}${mode==='login'?btn('Resend verification email','auth','data-mode="resend"','quiet'):''}${sessionStorage.getItem('home.invite')?'<p class="fine muted">Sign in or register with the email address that received the invitation.</p>':''}</main>`;
}
const pageContent=p=>({home:renderHome,chores:renderChores,payments:renderPayments,fund:renderFund,shopping:renderShopping,rules:renderRules,settings:renderSettings}[p])();
function render(animateNav=false){
  if(!me||pendingToken){renderAuth();return;}
  const nav=Object.keys(PAGES).map(n=>`<button class="nav-button ${page===n?'active':''}" data-action="navigate" data-page="${n}" ${page===n?'aria-current="page"':''}>${icon(n)}<span>${PAGES[n]}</span></button>`).join('');
  const dock=TABS.map(n=>`<button class="nav-button ${tabOf(page)===n?'active':''}" data-action="navigate" data-page="${n}" ${page===n?'aria-current="page"':''}>${icon(n)}<span>${PAGES[n]}</span></button>`).join('');
  let content;
  if(!me.user.verified)content=heading('Verify your email')+`<p>Check your inbox before creating or joining a household.</p>${btn('Resend verification','resend-logged','','primary')} ${btn('Check verification','reload')}`;
  else if(!data)content=heading('Your households','Create a household or open an invitation from your email.',btn('Create household','create-household','','primary'))+(viewError?`<p class="error">${esc(viewError)}</p>`:empty('You haven’t joined a household yet.','move-in'));
  else content=pageContent(page);
  $('#app').innerHTML=`<div class="layout"><aside class="sidebar">${brand}<nav aria-label="Main navigation">${nav}</nav></aside><div class="workspace"><header class="topbar"><a href="/" class="mobile-brand" aria-label="Home.">${logo}<span>Home.</span></a><button class="household-trigger" type="button" data-action="households" aria-label="Switch household" aria-haspopup="dialog"><span>${esc(me.households.find(h=>h.id===household)?.name||'Households')}</span><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 8 4 4 4-4"/></svg></button><div class="account"><span class="account-name meta">${esc(me.user.name)}</span>${data?avatar(me.user.id):''}${btn('Sign out','logout','','quiet small')}</div></header>${!navigator.onLine?'<div class="notice-strip" role="status">You’re offline. Reconnect to load and save changes.</div>':''}<div class="pager"><main id="main" class="content ${['settings','rules'].includes(page)?' settings-page':''}" tabindex="-1">${content}</main></div></div><nav class="mobile-dock" aria-label="Mobile navigation"><div class="mobile-tabs" data-selected="${TABS.includes(tabOf(page))?'tab':'none'}">${dock}</div><button class="mobile-more ${['settings','rules'].includes(page)?'active':''}" type="button" data-action="more" aria-label="More" aria-haspopup="dialog"><span class="more-symbol">${icon('more')}${icon('close')}</span><span>More</span></button></nav></div>`;
  const pill=TABS.indexOf(tabOf(page)),before=TABS.indexOf(tabOf(previousPage));
  if(pill>=0){if(animateNav&&before>=0){setPill(before,false);getComputedStyle($('.mobile-tabs'),'::before').transform;requestAnimationFrame(()=>setPill(pill,true));}else setPill(pill,false);}
  document.title=`${data?data.household.name+' · ':''}Home.`;
}
const everyDays=n=>({1:'Every day',7:'Every week',14:'Every two weeks',28:'Every four weeks'}[n]||'Every '+n+' days');
function choreRow(c){
  const who=c.done&&c.completed_by||c.assignee,canComplete=!c.done&&(c.assignee===me.user.id||admin());
  const later=c.upcoming||[],turns=later.length?`<div class="turns"><span class="sr-only">Next: ${later.map(t=>name(t.user_id)+' '+fmt(t.due)).join(', ')}</span><span class="turns-label" aria-hidden="true">Next</span>${later.slice(0,3).map(t=>avatar(t.user_id,'tiny')).join(icon('next'))}</div>`:!c.done&&c.repeat_days&&c.rotation_mode==='fair'&&c.rotation.length>1?'<div class="turns"><span class="turns-label">Next: whoever has done least</span></div>':'';
  const swap=!c.done&&c.swap_to?`<span class="swap-note">${c.swap_to===me.user.id?'Swap requested from you':'Swap requested'}</span>`:'';
  return `<div class="row chore-row ${c.done?'done':''}">${canComplete?`<button class="complete-button" type="button" data-action="complete" data-id="${c.id}" aria-label="Complete ${esc(c.title)}">${icon('check')}</button>`:`<span class="complete-mark ${c.done?'is-done':''}" aria-hidden="true">${c.done?icon('check'):''}</span>`}${graphic(matchArt(c.title)||'chores')}<div class="row-main"><div class="row-title">${esc(c.title)}</div><div class="meta row-meta"><span>${name(who)}</span><span class="${!c.done?dateClass(c.due):''}">${c.due===day()?'Today':c.done?fmt(c.due):dateLabel(c.due)}</span>${swap}</div>${turns}</div>${!c.done?`<button class="icon-button row-more" type="button" data-action="chore-menu" data-id="${c.id}" aria-label="Actions for ${esc(c.title)}">${icon('more')}</button>`:''}</div>`;
}
function remaining(e,uid,pending=false){if(e.voided||e.payer===uid)return 0;const share=e.shares.find(s=>s.user_id===uid)?.amount||0;return share-e.settlements.filter(s=>s.payer===uid&&(s.status==='confirmed'||pending&&s.status==='sent')).reduce((a,s)=>a+s.amount,0);}
function totals(){let owe=0,owed=0;for(const e of data.expenses){if(e.voided)continue;if(e.payer===me.user.id)owed+=e.shares.reduce((n,s)=>n+remaining(e,s.user_id),0);else owe+=remaining(e,me.user.id);}for(const {d} of openDues())if(d.user_id===me.user.id)owe+=d.amount;return {owe,owed};}
const openDues=()=>data.funds.filter(f=>!f.closed).flatMap(f=>f.dues.filter(d=>['due','sent'].includes(d.status)).map(d=>({f,d})));
const every=f=>f.interval_count===1?'every '+f.interval_unit:`every ${f.interval_count} ${f.interval_unit}s`;
// Everything I still have to pay, one line per person and one per fund contribution.
function toPay(){
  const people=new Map();
  for(const e of data.expenses){const left=remaining(e,me.user.id,true);if(left<=0)continue;const p=people.get(e.payer)||{uid:e.payer,amount:0,count:0,due:e.due};p.amount+=left;p.count++;if(e.due<p.due)p.due=e.due;people.set(e.payer,p);}
  return [...[...people.values()].map(p=>({due:p.due,html:payRow('pay-person',p.uid,avatar(p.uid),memberName(p.uid),(p.count===1?'1 expense':p.count+' expenses')+' · '+dateLabel(p.due),p.amount,p.due)})),
    ...openDues().filter(({d})=>d.user_id===me.user.id&&d.status==='due').map(({f,d})=>({due:d.due,html:payRow('due-menu',d.id,`<span class="item-symbol">${graphic('coins')}</span>`,f.name,'Contribution · '+dateLabel(d.due),d.amount,d.due)}))].sort((a,b)=>a.due.localeCompare(b.due)).map(x=>x.html);
}
const payRow=(action,record,symbol,title,context,amount,due='')=>`<button type="button" class="payment-row" data-action="${action}" data-id="${record}">${symbol}<span class="row-main"><span class="row-title">${esc(title)}</span><span class="meta ${due&&due<day()?'overdue':''}">${esc(context)}</span></span><strong class="money">${kr(amount)}</strong><span class="chevron">${icon('next')}</span></button>`;
function toPaySection(){
  const rows=toPay(),mine=data.expenses.filter(e=>!e.voided).flatMap(e=>e.settlements).filter(s=>s.payer===me.user.id),settled=mine.some(s=>s.status==='confirmed')&&!mine.some(s=>s.status==='sent')&&!openDues().some(({d})=>d.user_id===me.user.id);
  return `<section class="section"><div class="section-head"><h2>To pay</h2></div>${rows.join('')||(settled?empty('Everything is settled.','settled'):empty('Nothing to pay.'))}</section>`;}
function confirmSection(){
  const rows=[...data.expenses.flatMap(e=>e.payer===me.user.id&&!e.voided?e.settlements.filter(s=>s.status==='sent').map(s=>payRow('review-repayment',s.id,avatar(s.payer),memberName(s.payer),e.title,s.amount)):[]),
    ...openDues().filter(({f,d})=>f.holder===me.user.id&&d.status==='sent').map(({f,d})=>payRow('due-menu',d.id,avatar(d.user_id),memberName(d.user_id),f.name,d.amount))];
  return rows.length?`<section class="section"><div class="section-head"><h2>Confirm you received</h2></div>${rows.join('')}</section>`:'';
}
function fundSection(){const open=data.funds.filter(f=>!f.closed);return open.length?`<section class="section"><div class="section-head"><h2>Shared fund</h2></div>${open.map(f=>`<button type="button" class="payment-row" data-action="navigate" data-page="fund"><span class="item-symbol">${graphic('coins')}</span><span class="row-main"><span class="row-title">${esc(f.name)}</span><span class="meta">Held by ${name(f.holder)}</span></span><strong class="money ${f.balance<0?'overdue':''}">${kr(f.balance)}</strong><span class="chevron">${icon('next')}</span></button>`).join('')}</section>`:'';}
function summary(){const t=totals();return `<div class="summary">${landscape}<div><span>You owe</span><strong>${kr(t.owe)}</strong></div><div><span>Owed to you</span><strong>${kr(t.owed)}</strong></div></div>`;}
function vippsPrompt(){return me.user.vipps?'':`<section class="section prompt"><span class="item-symbol">${graphic('card')}</span><div class="row-main"><p class="row-title">Add your Vipps number so the others can pay you</p><div class="row-actions">${btn('Add number','navigate','data-page="settings"','primary small')}</div></div></section>`;}
function renderHome(){
  const chores=data.chores.filter(c=>!c.done&&(c.assignee===me.user.id||c.swap_to===me.user.id)).slice(0,3);
  return heading('Home',new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long'}).format(new Date()),graphic('house','page-graphic'))+vippsPrompt()+pushPrompt()+summary()+`<div class="split-layout"><div>${toPaySection()}<section class="section"><div class="section-head"><h2>Your chores</h2>${btn('View all','navigate','data-page="chores"','quiet small')}</div>${chores.map(choreRow).join('')||empty('No chores due.')}</section></div><div>${confirmSection()}${fundSection()}<section class="section"><div class="section-head"><h2>Shopping</h2>${btn('Open list','navigate','data-page="shopping"','quiet small')}</div>${data.shopping.filter(s=>!s.checked).slice(0,3).map(s=>shoppingRow(s,false)).join('')||empty('Nothing on the list.')}</section></div></div>`;
}
function renderChores(){
  const active=data.chores.filter(c=>!c.done),mine=active.filter(c=>c.assignee===me.user.id||c.swap_to===me.user.id),others=active.filter(c=>!mine.includes(c));
  const completed=data.chores.filter(c=>c.done).sort((a,b)=>(b.completed_at||0)-(a.completed_at||0)||b.due.localeCompare(a.due)),since=Date.now()-30*86400000;
  const count=uid=>completed.filter(c=>c.completed_at>since&&(c.completed_by||c.assignee)===uid).length;
  const group=(title,rows)=>rows.length?`<section class="section"><div class="section-head"><h2>${title}</h2></div>${rows.map(choreRow).join('')}</section>`:'';
  return heading('Chores','',btn('Add chore','add-chore','','primary'))+(active.length?group('Yours',mine)+group('Everyone else',others):`<section class="section">${empty('No chores yet. Add the first one.',completed.length?'all-done':'week-ready')}</section>`)
    +`<section class="section"><div class="section-head"><h2>Household</h2>${btn(data.members.find(m=>m.id===me.user.id)?.away_until?'I’m back':'I’m away','away',`data-id="${me.user.id}"`,'quiet small')}</div>${data.members.map(m=>`<div class="row">${avatar(m.id)}<div class="row-main"><div class="row-title">${esc(m.name)}</div><div class="meta">${m.away_until?'Away until '+fmt(m.away_until):count(m.id)+' done, last 30 days'}</div></div>${admin()&&m.id!==me.user.id?btn(m.away_until?'Set as back':'Set away','away',`data-id="${m.id}"`,'quiet small'):''}</div>`).join('')}</section>`
    +group('Completed',completed.slice(0,30));
}
function expenseDetail(e){
  const myDue=remaining(e,me.user.id),owed=e.payer===me.user.id?e.shares.reduce((n,share)=>n+remaining(e,share.user_id),0):0;
  const participates=e.shares.some(share=>share.user_id===me.user.id)||e.payer===me.user.id;
  const amount=e.voided?e.amount:myDue||owed||e.amount;
  const status=e.voided?'Voided':myDue?'You owe':owed?'Owed to you':participates?'Settled':'Not included';
  const context=e.kind==='bill'?'Due '+(e.due===day()?'today':fmt(e.due)):memberName(e.payer)+' paid · '+kr(e.amount);
  return `<details data-expense="${e.id}"><summary class="expense-summary">${expenseGraphic(e)}<span class="row-main"><span class="row-title">${esc(e.title)}</span><span class="meta">${esc(context)}</span></span><span class="money"><strong>${kr(amount)}</strong><span class="meta ${myDue&&e.due<day()?'overdue':''}">${status}</span></span></summary><div class="expense-detail"><p class="detail-caption">Total ${kr(e.amount)} · Due ${fmt(e.due)}</p>${e.note?`<p>${esc(e.note)}</p>`:''}${e.shares.map(share=>{const pending=e.settlements.filter(t=>t.payer===share.user_id&&t.status==='sent').reduce((n,t)=>n+t.amount,0);const status=share.user_id===e.payer?(e.kind==='bill'?'Collector':'Paid'):e.voided?'Voided':remaining(e,share.user_id)===0?'Confirmed':kr(remaining(e,share.user_id))+' remaining'+(pending?' · '+kr(pending)+' sent':'');return `<div class="row"><div class="row-main"><div class="row-title">${name(share.user_id)}</div><div class="meta">${status}</div></div><span class="money">${kr(share.amount)}</span></div>`;}).join('')}${e.settlements.length?'<h3>Repayments</h3>':''}${e.settlements.map(repayment=>`<div class="row row-top"><div class="row-main"><span class="row-title">${name(repayment.payer)} · ${kr(repayment.amount)}</span><span class="meta">${repayment.status==='sent'?'Awaiting confirmation':repayment.status==='confirmed'?'Receipt confirmed':'Rejected'}</span></div>${repayment.status==='sent'&&e.payer===me.user.id?`<div class="row-actions">${btn('Confirm receipt','confirm',`data-id="${repayment.id}"`,'small')}${btn('Reject','reject',`data-id="${repayment.id}"`,'quiet small')}</div>`:''}</div>`).join('')}<div class="actions">${!e.voided&&remaining(e,me.user.id,true)>0?btn('Pay '+memberName(e.payer),'pay-expense',`data-id="${e.id}"`,'primary'):''}${e.receipt?`<a href="/api/h/${household}/expenses/${e.id}/receipt" target="_blank" rel="noopener">View receipt</a>`:''}${e.created_by===me.user.id||admin()?btn(e.receipt?'Replace receipt':'Attach receipt','receipt',`data-id="${e.id}"`,'small')+(!e.voided?btn('Void expense','void',`data-id="${e.id}"`,'danger small'):''):''}</div></div></details>`;
}
function renderPayments(){
  return heading('Payments','',btn('Add expense','add-expense','','primary'))+summary()+toPaySection()+confirmSection()+(fundSection()||`<section class="section">${payRowLink}</section>`)+`<section class="section"><div class="section-head"><h2>Expenses</h2></div>${data.expenses.map(expenseDetail).join('')||empty('Add a purchase or bill to get started.','receipt')}</section>${data.bills.length?`<section class="section"><div class="section-head"><h2>Recurring bills</h2></div>${data.bills.map(b=>`<div class="row"><div class="row-main"><div class="row-title">${esc(b.title)}</div><div class="meta">${b.active?'Next: '+fmt(b.next_due):'Stopped'}</div></div>${b.active&&admin()?btn('Stop','stop-bill',`data-id="${b.id}"`,'quiet small'):''}</div>`).join('')}</section>`:''}`;
}
const payRowLink=`<button type="button" class="payment-row" data-action="navigate" data-page="fund"><span class="item-symbol">${graphic('coins')}</span><span class="row-main"><span class="row-title">Set up a shared fund</span></span><span class="chevron">${icon('next')}</span></button>`;
const dueStatus=d=>({due:d.due<day()?'Overdue · '+fmt(d.due):'Due '+(d.due===day()?'today':fmt(d.due)),sent:'Waiting for confirmation',confirmed:'Received',waived:'Skipped'}[d.status]);
function dueRow(f,d){
  const holder=f.holder===me.user.id,own=d.user_id===me.user.id,open=['due','sent'].includes(d.status);
  const action=open&&(holder||own)?btn(holder?'Update':d.status==='due'?'Pay':'Undo','due-menu',`data-id="${d.id}"`,(own&&d.status==='due'?'primary ':'')+'small'):d.status==='confirmed'?`<span class="done-mark">${icon('check')}</span>`:'';
  return `<div class="row">${avatar(d.user_id)}<div class="row-main"><div class="row-title">${name(d.user_id)}</div><div class="meta ${d.status==='due'&&d.due<day()?'overdue':''}">${kr(d.amount)} · ${dueStatus(d)}</div></div>${action}</div>`;
}
function fundView(f){
  const holder=f.holder===me.user.id&&!f.closed,latest=f.dues[0]?.due,shown=f.dues.filter(d=>d.due===latest||['due','sent'].includes(d.status)),amounts=[...new Set(f.participants.map(p=>p.amount))];
  const received=f.dues.filter(d=>d.due===latest&&d.status==='confirmed').length,round=f.dues.filter(d=>d.due===latest&&d.status!=='waived').length;
  return `<section class="fund-card"><div><h2>${esc(f.name)}</h2><strong class="fund-balance ${f.balance<0?'overdue':''}">${kr(f.balance)}</strong>${f.goal?`<p class="fund-goal">of ${kr(f.goal)}</p>`:''}<p class="meta">Held by ${name(f.holder)}${f.closed?' · Closed':''}</p>${holder&&!f.goal?btn('Set a goal','fund-edit',`data-id="${f.id}"`,'quiet small goal-button'):''}</div>${fundPicture(f)}${holder?`<div class="fund-actions">${btn('Money in','fund-in',`data-id="${f.id}"`,'primary')}${btn('Money out','fund-out',`data-id="${f.id}"`)}<button class="icon-button" type="button" data-action="fund-menu" data-id="${f.id}" aria-label="Actions for ${esc(f.name)}">${icon('more')}</button></div>`:''}</section>
  <div class="split-layout"><section class="section"><div class="section-head"><h2>Contributions</h2>${round?`<span class="meta">${received} of ${round} received</span>`:''}</div>${f.active?`<p class="section-note">${amounts.length===1?kr(amounts[0])+' each':'Individual amounts'}, ${every(f)}. Next ${fmt(f.next_due)}.</p>`:'<p class="section-note">No regular contributions.</p>'}${shown.map(d=>dueRow(f,d)).join('')}</section>
  <section class="section"><div class="section-head"><h2>Money in and out</h2></div>${f.entries.map(e=>`<${holder?'button type="button" data-action="fund-entry" data-id="'+e.id+'"':'div'} class="payment-row ledger ${e.reversed?'reversed':''}"><span class="item-symbol ${e.amount>0?'in':'out'}">${icon(e.amount>0?'plus':'minus')}</span><span class="row-main"><span class="row-title"><span class="sr-only">${e.amount>0?'In from':'Out to'} </span>${esc(e.party)}</span><span class="meta">${fmt(e.date)}${e.note?' · '+esc(e.note):''}${e.reversed?' · Reversed':''}</span></span><strong class="money">${e.amount>0?'+':'−'}${kr(Math.abs(e.amount))}</strong></${holder?'button':'div'}>`).join('')||empty('Nothing recorded yet.')}</section></div>`;
}
function renderFund(){
  const open=data.funds.filter(f=>!f.closed),closed=data.funds.filter(f=>f.closed);
  return heading('Shared fund','',btn(open.length?'New fund':'Create fund','fund-new','',open.length?'':'primary'))+(open.map(fundView).join('')||`<section class="section">${empty('One person holds the account. Everyone sees the balance, what they owe and where the money goes.','empty-jar')}</section>`)+(closed.length?`<details class="section closed-funds"><summary>Closed funds</summary>${closed.map(fundView).join('')}</details>`:'');
}
function fundForm(f){
  const active=f?!!f.active:true,share=uid=>f?.participants.find(p=>p.user_id===uid),common=f?.participants[0]?.amount,shown=n=>n?plain(n):'';
  modal(f?'Edit fund':'Create fund',`<form data-form="fund" data-id="${f?.id||''}">${field('Name','name','text',f?.name||'','required maxlength="80" placeholder="e.g. House fund"')}${f?'':field('In the account now (NOK)','opening','text','','inputmode="decimal" placeholder="0"')}${field('Goal (NOK, optional)','goal','text',f?.goal?plain(f.goal):'','inputmode="decimal" placeholder="e.g. 10000"')}<label class="check"><input type="checkbox" name="contributions" ${active?'checked':''}>Everyone pays in regularly</label><div class="plan ${active?'':'hidden'}">${field('Amount each (NOK)','common','text',shown(common),'inputmode="decimal" placeholder="e.g. 500"')}<div class="form-grid pair">${field('Every','interval_count','number',f?.interval_count||1,'min="1" max="52" inputmode="numeric"')}${select('Period','interval_unit',[{value:'week',label:'Weeks'},{value:'month',label:'Months'}],f?.interval_unit||'month')}</div>${field('Next payment','next_due','date',f?.active?f.next_due:day())}<fieldset class="participants"><legend>Who pays</legend>${data.members.map(m=>`<div class="participant payer"><label class="check"><input type="checkbox" name="participant" value="${m.id}" ${!f||!f.participants.length||share(m.id)?'checked':''}><span>${esc(m.name)}</span></label><input class="share-value" name="share-${m.id}" aria-label="Amount for ${esc(m.name)}" value="${shown(share(m.id)?.amount||common)}" inputmode="decimal" placeholder="0.00"></div>`).join('')}</fieldset></div><p class="fine muted">${f?'Changes apply from the next payment.':'You hold the account and keep the balance up to date. The others can see it.'}</p>${actions(f?'Save':'Create fund')}</form>`);
}
function renderRules(){return heading('House rules','',btn('Add rule','add-rule','','primary'))+`<section class="section">${data.rules.length?`<ol class="rules">${data.rules.map((r,i)=>`<li class="row"><span class="rule-number" aria-hidden="true">${i+1}</span><div class="row-main"><div class="row-title">${esc(r.title)}</div>${r.body?`<p class="rule-body">${esc(r.body)}</p>`:''}</div>${r.created_by===me.user.id||admin()?`<button class="icon-button" type="button" data-action="rule-menu" data-id="${r.id}" aria-label="Actions for ${esc(r.title)}">${icon('more')}</button>`:''}</li>`).join('')}</ol>`:empty('No house rules yet. Add what you have agreed on.','board')}</section>`;}
// The payment sheet opens Vipps on the person being paid, with the amount copied. Nothing is recorded until the payer taps “I’ve paid”.
// Vipps does not report private payments back, so the payer sets the amount here and can correct it afterwards.
const oreOf=value=>{const m=/^(\d{1,8})(?:[.,](\d{1,2}))?$/.exec(value.trim());return m?Number(m[1])*100+Number((m[2]||'').padEnd(2,'0')):0;};
let vippsOpened=false;
function updatePay(){
  const input=$('.pay-amount input');if(!input)return;
  const total=Number(input.dataset.total),amount=oreOf(input.value),valid=amount>0&&amount<=total,paid=$('.paid-button');
  $('.pay-left').textContent=!amount?'Enter an amount with at most two decimals.':!valid?'That is more than you owe. The most you can register is '+kr(total)+'.':amount<total?kr(total-amount)+' will still be left to pay.':'This pays everything you owe.';
  input.setAttribute('aria-invalid',String(!valid));paid.disabled=!valid;if(valid){paid.dataset.amount=plain(amount);$$('.pay-now').forEach(now=>now.textContent=kr(amount));}
}
function backFromVipps(){
  if(!vippsOpened)return;vippsOpened=false;const label=$('.pay-amount .pay-label');if(!label)return;
  label.textContent='How much did you pay?';notify('Check the amount, then tap “I’ve paid”.');
}
function paySheet({uid,amount,title,call,id}){
  vippsOpened=false;
  modal('Pay '+title,`<div class="pay-person">${avatar(uid,'large')}<div><p>You owe ${esc(title)}</p><strong>${kr(amount)}</strong></div></div>${call==='due'?'':`<div class="field pay-amount"><label><span class="pay-label">Amount to pay (NOK)</span><input name="amount" type="text" inputmode="decimal" autocomplete="off" value="${plain(amount)}" data-total="${amount}" aria-describedby="pay-left"></label><p id="pay-left" class="fine muted pay-left" aria-live="polite"></p></div>`}${vippsOf(uid)?`<div class="vipps-number"><div><span class="meta">${name(uid)}’s Vipps number</span><strong>${phoneNumber(vippsOf(uid))}</strong></div>${btn('Copy','copy-vipps',`data-number="${vippsOf(uid)}"`,'small')}</div>`:`<p class="fine muted">${name(uid)} has not added a Vipps number yet.</p>`}<a class="vipps" href="${vippsLink(vippsOf(uid))}" data-action="vipps" data-number="${vippsOf(uid)||''}"><span>Pay with</span> ${vippsLogo}</a>${vippsOf(uid)?`<p class="fine muted pay-note vipps-help">Vipps opens on ${name(uid)}. Enter <b class="pay-now">${kr(amount)}</b> there. The amount is copied so you can paste it.</p><div class="vipps-qr">${qrSvg(vippsLink(vippsOf(uid)),'QR code that opens Vipps on '+name(uid))}<p class="fine muted">Scan with your phone’s camera. Vipps opens on ${name(uid)}. Enter <b class="pay-now">${kr(amount)}</b> there.</p></div>`:''}${btn('I’ve paid','paid',`data-call="${call}" data-id="${id}" data-amount="${plain(amount)}" data-total="${plain(amount)}"`,'paid-button')}<p class="fine muted pay-note">${name(uid)} confirms in Home. when the money arrives. Then the amount is cleared.</p>${formError}`,'pay-sheet');updatePay();
}
function choreForm(c){
  const repeats=[0,1,2,3,7,14,28];if(c&&!repeats.includes(c.repeat_days))repeats.push(c.repeat_days);
  const mode=c?(c.rotation.length?c.rotation_mode:'none'):data.members.length>1?'order':'none',chosen=c?.rotation.length?c.rotation:null;
  const order=[...(chosen||[]).filter(uid=>data.members.some(m=>m.id===uid)),...data.members.map(m=>m.id).filter(uid=>!chosen?.includes(uid))];
  modal(c?'Edit chore':'Add chore',`<form data-form="chore" data-id="${c?.id||''}">${field('Chore','title','text',c?.title||'','required maxlength="160" placeholder="e.g. Vacuum the hallway"')}<div class="form-grid">${select(c?'Whose turn now':'Who starts','assignee',memberOptions(),c?.assignee||me.user.id)}${field('Due date','due','date',c?.due||day(),'required')}</div>${select('Repeat','repeat_days',repeats.map(n=>({value:String(n),label:n?everyDays(n):'Does not repeat'})),String(c?.repeat_days??7))}<div class="rotation-fields"><fieldset class="split-method"><legend>Who does it next</legend><input type="hidden" name="rotation_mode" value="${mode}"><div class="segmented" role="group" aria-label="Rotation">${[['none','Same person'],['order','Take turns'],['fair','Least busy']].map(([value,label])=>`<button type="button" data-action="rotation-mode" data-mode="${value}" aria-pressed="${mode===value}">${label}</button>`).join('')}</div><p class="fine muted mode-help"></p></fieldset><fieldset class="rotation-list"><legend class="sr-only">People in the rotation</legend>${order.map(uid=>`<div class="rotation-person"><label class="check"><input type="checkbox" name="rotation" value="${uid}" ${!chosen||chosen.includes(uid)?'checked':''}>${avatar(uid,'tiny')}<span>${name(uid)}</span></label><span class="order-buttons"><button type="button" class="icon-button" data-action="rotation-move" data-step="-1" aria-label="Move ${name(uid)} earlier">${icon('up')}</button><button type="button" class="icon-button" data-action="rotation-move" data-step="1" aria-label="Move ${name(uid)} later">${icon('down')}</button></span></div>`).join('')}</fieldset></div>${actions(c?'Save':'Add chore')}</form>`);updateRotation();
}
function updateRotation(){
  const form=$('form[data-form=chore]');if(!form)return;const mode=form.elements.rotation_mode.value;
  $('.rotation-fields',form).classList.toggle('hidden',form.elements.repeat_days.value==='0');$('.rotation-list',form).classList.toggle('hidden',mode==='none');$$('.order-buttons',form).forEach(el=>el.classList.toggle('hidden',mode!=='order'));
  $('.mode-help',form).textContent={none:'The same person every time.',order:'In this order. People who are away are skipped, and accepted swaps are paid back.',fair:'Goes to whoever has done the fewest chores in the last 30 days.'}[mode];
}
function shoppingRow(s,editable=true){return `<div class="row shopping-item ${s.checked?'done':''}"><label class="shopping-row"><input type="checkbox" data-shopping="${s.id}" ${s.checked?'checked':''}><span class="row-main"><span class="row-title">${esc(s.title)}</span>${s.quantity?`<span class="meta">${esc(s.quantity)}</span>`:''}</span></label>${matchArt(s.title)?graphic(matchArt(s.title)):''}${editable?`<button class="icon-button" type="button" data-action="shopping-menu" data-id="${s.id}" aria-label="Actions for ${esc(s.title)}">${icon('more')}</button>`:''}</div>`;}
function renderShopping(){return heading('Shopping','',data.shopping.some(s=>s.checked)?btn('Clear checked','clear-shopping','','quiet small'):'')+`<form data-form="shopping" class="quick-add"><label><span class="sr-only">Item</span><input name="title" placeholder="Add an item" required maxlength="160"></label><button class="primary" aria-label="Add item">Add</button>${formError}</form><section class="section">${data.shopping.map(s=>shoppingRow(s)).join('')||empty('Nothing on the list yet.','shopping-list')}</section>`;}
function reminderSchedule(category,label,plural){return '<fieldset class="notification-schedule"><legend><label class="check"><input type="checkbox" name="reminder_'+plural+'" '+(me.user['reminder_'+plural]?'checked':'')+'>'+label+'</label></legend><div class="form-grid">'+select('Remind me',category+'_reminder_days',Array.from({length:15},(_,i)=>({value:String(i),label:i===0?'On the due date':i===1?'1 day before':i+' days before'})),String(me.user[category+'_reminder_days']))+field('At',category+'_reminder_time','time',me.user[category+'_reminder_time'],'required')+'</div></fieldset>';}
function renderSettings(){return heading('Settings')+`<section class="section appearance-section"><h2>Appearance</h2>${themeControl()}</section>`+`<section class="section"><h2>Your account</h2><div class="account-picture">${avatar(me.user.id,'large')}${data.members.find(m=>m.id===me.user.id).picture?btn('Change','picture','aria-label="Change picture"','small')+btn('Remove','remove-picture','aria-label="Remove picture"','quiet small'):btn('Add picture','picture','','small')}</div><form data-form="profile" class="settings-form">${field('Name','name','text',me.user.name,'required maxlength="80"')}${vippsField(me.user.vipps)}<p class="fine muted">People in your households see this number when they pay you.</p>${formError}<div class="actions"><button class="primary">Save preferences</button></div></form></section><section class="section"><div class="section-head"><h2>Sign-in</h2></div><div class="row"><div class="row-main"><div class="row-title">Email</div><div class="meta">${esc(me.user.email)}</div></div>${btn('Change','change-email','aria-label="Change email"','quiet small')}</div><div class="row"><div class="row-main"><div class="row-title">Password</div></div>${btn('Change','change-password','aria-label="Change password"','quiet small')}</div></section><section class="section"><h2>Notifications</h2><div class="push-settings"><h3>Push on this device</h3><div id="push-controls">${pushControls()}</div></div><form data-form="notifications" class="settings-form">${reminderSchedule('chore','Chores','chores')}${reminderSchedule('payment','Payments','payments')}<details class="notification-advanced"><summary>More options</summary>${select('Time zone','reminder_zone',[...new Set([me.user.reminder_zone,Intl.DateTimeFormat().resolvedOptions().timeZone,...(Intl.supportedValuesOf?.('timeZone')||['Europe/Oslo','UTC'])])].sort().map(value=>({value,label:value.replaceAll('_',' ')})),me.user.reminder_zone)}<label class="check"><input type="checkbox" name="reminder_overdue" ${me.user.reminder_overdue?'checked':''}>Also remind me daily about overdue items</label></details><label class="check"><input type="checkbox" name="reminders" ${me.user.reminders?'checked':''}>Email reminders</label><p class="fine muted">Up to one daily summary per category. Delivery needs a connection.</p><fieldset class="event-options"><legend>Push right away when</legend>${[['chores','A chore becomes yours, or someone wants to swap'],['expenses','An expense or repayment concerns you'],['fund','The shared fund changes'],['shopping','Something is added to the shopping list'],['house','House rules change or someone joins']].map(([key,label])=>`<label class="check"><input type="checkbox" name="notify_${key}" ${me.user['notify_'+key]?'checked':''}>${label}</label>`).join('')}<label class="check details-option"><input type="checkbox" name="notify_details" ${me.user.notify_details?'checked':''}>Show names and amounts in notifications</label></fieldset>${formError}<div class="actions"><button class="primary">Save notifications</button></div></form></section><section class="section"><div class="section-head"><h2>${esc(data.household.name)}</h2>${admin()?btn('Rename','rename-household','','quiet small'):''}</div>${data.members.map(m=>`<div class="row">${avatar(m.id)}<div class="row-main"><div class="row-title">${esc(m.name)}${m.id===me.user.id?' (you)':''}</div><div class="meta">${esc(m.email)} · ${m.role}</div></div>${data.role==='owner'&&m.id!==me.user.id?btn('Manage','manage-member',`data-id="${m.id}"`,'quiet small'):''}</div>`).join('')}${admin()?`<form data-form="invite" class="invite-form"><label class="grow">Invite by email<input name="email" type="email" required maxlength="254" autocomplete="off" placeholder="name@example.com"></label><button class="primary">Send invitation</button>${formError}</form>${data.invitations.map(i=>`<div class="row"><div class="row-main">${esc(i.email)}<div class="meta">Invitation expires ${fmt(new Date(i.expires).toISOString().slice(0,10))}</div></div>${btn('Revoke','revoke',`data-id="${i.id}"`,'quiet small')}</div>`).join('')}`:''}</section><section class="section"><h2>Household data</h2><p class="fine muted">Download the household’s expense ledger, chores, shopping list and activity. Receipts are available on each expense.</p><div class="row-actions">${btn('Export data','export')}${btn('Create household','create-household')}${btn('Leave household','leave','','danger')}</div></section><section class="section"><h2>Install Home.</h2><p class="fine muted">On iPhone, open in Safari, choose Share, then Add to Home Screen. Keep “Open as Web App” on if shown. Open the new icon and enable push above. On other devices, use the browser’s install option. Changes need an internet connection.</p></section><section class="section"><h2>Recent activity</h2><div class="history">${data.audit.map(a=>`<div class="row"><div class="row-main"><span>${esc(a.name)}</span><div class="meta">${esc(a.action.replaceAll('.',' '))} · ${new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short'}).format(new Date(a.created))}</div></div></div>`).join('')||empty('No activity yet.')}</div></section>`;}

let rendered='';
async function reload({quiet=false}={}){
  try{me=await api('/me');if(!me.households.some(h=>h.id===household))household=me.households[0]?.id||null;localStorage.setItem('home.household',household||'');data=household&&me.user.verified?await api('/h/'+household):null;viewError='';
    if(me.user.verified&&sessionStorage.getItem('home.invite')){const invite=sessionStorage.getItem('home.invite');modal('Join household',`<p>Accept the invitation sent to ${esc(me.user.email)}?</p>${formError}<div class="actions">${btn('Dismiss','dismiss-invite')}${btn('Join household','accept-invite',`data-token="${esc(invite)}"`,'primary')}</div>`);}
    const snapshot=JSON.stringify([me,data,day()]);
    if(!quiet||snapshot!==rendered&&!pager.busy()&&!$('#dialog').open&&!$('input:focus,textarea:focus,select:focus,details[open]')){render();rendered=snapshot;}
    if(navigator.setAppBadge)(me.user.attention?navigator.setAppBadge(me.user.attention):navigator.clearAppBadge()).catch(()=>{});
    if(me.user.verified)checkPush();
    loadPictures();
  }catch(e){if(e.status===401){me=null;data=null;render();}else if(!quiet){viewError=e.message;if(me)render();else{$('#app').innerHTML=`<main class="auth" id="main">${brand}<h1>Couldn’t load Home.</h1><p class="error">${esc(e.message)}</p>${btn('Try again','reload','','primary')}</main>`;}}}
}
function expenseForm(){
  modal('Add expense',`<form data-form="expense" data-method="equal">${field('Description','title','text','','required maxlength="160" placeholder="e.g. Sofa"')}${field('Amount (NOK)','amount','text','','required inputmode="decimal" placeholder="0.00"')}<div class="form-grid">${select('Paid by / pay to','payer',memberOptions(),me.user.id)}${select('Type','kind',[{value:'purchase',label:'Purchase'},{value:'bill',label:'Bill'}],'purchase')}</div><fieldset class="split-method"><legend>Split</legend><input type="hidden" name="method" value="equal"><div class="segmented" role="group" aria-label="Split method">${['equal','percentage','fixed'].map((method,i)=>`<button type="button" data-action="split-mode" data-method="${method}" aria-pressed="${i===0}">${['Equal','Percent','Fixed'][i]}</button>`).join('')}</div></fieldset><fieldset class="participants"><legend class="sr-only">Participants</legend>${data.members.map(m=>`<div class="participant"><label class="check"><input type="checkbox" name="participant" value="${m.id}" checked><span>${esc(m.name)}</span></label><input class="share-value hidden" name="share-${m.id}" aria-label="Share for ${esc(m.name)}" value="0" inputmode="decimal"><output class="share-amount money" data-user="${m.id}"></output></div>`).join('')}</fieldset><div class="preview" aria-live="polite"></div><details class="advanced-fields"><summary>Details</summary>${field('Due date','due','date',day(),'required')}${select('Category','category',['Furniture','Groceries','Electricity','Rent','Other'].map(label=>({value:label,label})),'Other')}<label class="check monthly-option hidden"><input type="checkbox" name="monthly">Repeat monthly</label><div class="field"><label>Note<textarea name="note" maxlength="2000"></textarea></label></div></details>${actions('Save expense')}</form>`);updatePreview();
}
function expenseParticipants(form){return $$('input[name=participant]:checked',form).map(i=>({user_id:i.value,value:form.elements['share-'+i.value].value}));}
function updatePreview(){
  const form=$('form[data-form=expense]');if(!form)return;
  const method=form.elements.method.value;form.dataset.method=method;
  $$('.share-value',form).forEach(i=>i.classList.toggle('hidden',method==='equal'));
  $('.monthly-option',form).classList.toggle('hidden',form.elements.kind.value!=='bill');
  if(form.elements.kind.value!=='bill')form.elements.monthly.checked=false;
  const value=Number(form.elements.amount.value.replace(',','.'));
  const selected=expenseParticipants(form).sort((a,b)=>a.user_id.localeCompare(b.user_id));
  let message='',shares=[];
  if(value>0&&selected.length){
    const amount=Math.round(value*100);
    if(method==='equal'){const base=Math.floor(amount/selected.length),left=amount-base*selected.length;shares=selected.map((p,i)=>({...p,amount:base+(i<left?1:0)}));}
    else if(method==='fixed'){shares=selected.map(p=>({...p,amount:Math.round(Number(p.value.replace(',','.'))*100)}));if(shares.reduce((a,b)=>a+b.amount,0)!==amount)message='Shares must equal the total.';}
    else{const weights=selected.map(p=>Math.round(Number(p.value.replace(',','.'))*100));if(weights.reduce((a,b)=>a+b,0)!==10000)message='Percentages must total 100%.';else{shares=selected.map((p,i)=>({...p,amount:Math.floor(amount*weights[i]/10000),rem:amount*weights[i]%10000}));let left=amount-shares.reduce((a,b)=>a+b.amount,0);[...shares].sort((a,b)=>b.rem-a.rem||a.user_id.localeCompare(b.user_id)).forEach(share=>{if(left-->0)share.amount++;});}}
  }
  $$('.share-amount',form).forEach(output=>{const share=shares.find(p=>p.user_id===output.dataset.user);output.textContent=share&&!message?kr(share.amount):'—';});
  $('.preview',form).innerHTML=message?`<p class="error">${message}</p>`:`<div class="preview-total"><span>Total</span><strong>${value>0?kr(Math.round(value*100)):kr(0)}</strong></div>`;
}

document.addEventListener('submit',async event=>{
  const form=event.target;if(!form.dataset.form)return;event.preventDefault();const error=$('.error',form);error.textContent='';const submit=$('button[type=submit],button:not([type])',form);if(submit)submit.disabled=true;const values=Object.fromEntries(new FormData(form));
  try{
    const type=form.dataset.form;
    if(type==='auth'){
      const mode=form.dataset.mode;if(mode==='login'){await api('/auth/login',values);feedback='';await reload();}
      else{const result=await api('/auth/'+({register:'register',forgot:'forgot',resend:'resend',verify:'verify',email:'email',reset:'reset'}[mode]),{...values,...(pendingToken?{token:pendingToken.value}:{})});pendingToken=null;if(mode==='email'&&me){notify('Email changed.');await reload();return;}feedback=result.message;authMode='login';renderAuth();}return;
    }
    if(type==='household'){const result=await api('/households',values);household=result.id;page='home';}
    if(type==='rename')await api(`/h/${household}/rename`,values);
    if(type==='profile')await api('/profile',{...me.user,...values});
    if(type==='email'){const {message}=await api('/email',values);modal('Check your inbox',`<p>${esc(message)}</p><div class="actions">${btn('Done','close','','primary')}</div>`);return;}
    if(type==='password')await api('/password',{password:values.password,new_password:values.new_password,endpoint:pushSubscription?.endpoint});
    if(type==='notifications')await api('/profile',{...values,name:me.user.name,...Object.fromEntries(['reminders','reminder_chores','reminder_payments','reminder_overdue','notify_expenses','notify_chores','notify_fund','notify_shopping','notify_house','notify_details'].map(k=>[k,form.elements[k].checked]))});
    if(type==='invite')await api(`/h/${household}/invite`,values);
    if(type==='chore')await api(`/h/${household}/chores${form.dataset.id?'/'+form.dataset.id+'/edit':''}`,{...values,rotation_mode:values.rotation_mode==='fair'?'fair':'order',rotation:values.rotation_mode==='none'?[]:$$('input[name=rotation]:checked',form).map(i=>i.value)});
    if(type==='fund')await api(`/h/${household}/funds${form.dataset.id?'/'+form.dataset.id+'/edit':''}`,{...values,contributions:form.elements.contributions.checked,participants:$$('input[name=participant]:checked',form).map(i=>({user_id:i.value,amount:form.elements['share-'+i.value].value}))});
    if(['entry','balance','transfer'].includes(type))await api(`/h/${household}/funds/${form.dataset.id}/${type}`,values);
    if(type==='rule')await api(`/h/${household}/rules${form.dataset.id?'/'+form.dataset.id+'/edit':''}`,values);
    if(type==='away')await api(`/h/${household}/away`,{...values,user_id:form.dataset.id});
    if(type==='expense')await api(`/h/${household}/expenses`,{...values,participants:expenseParticipants(form),monthly:form.elements.monthly.checked});
    if(type==='swap')await api(`/h/${household}/chores/${form.dataset.id}/swap`,values);
    if(type==='reassign')await api(`/h/${household}/chores/${form.dataset.id}/reassign`,values);
    if(type==='shopping'||type==='edit-shopping')await api(`/h/${household}/shopping${type==='edit-shopping'?'/'+form.dataset.id:''}`,{...values,checked:form.elements.checked?.checked||false});
    if(type==='receipt'){const file=form.elements.receipt.files[0];if(!file||file.size>5*1024*1024)throw new Error('Select a receipt up to 5 MB.');const content=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(file);});await api(`/h/${household}/expenses/${form.dataset.id}/receipt`,{mime:file.type,data:content});}
    closeModal();notify(type==='invite'?'Invitation queued for email delivery.':type==='password'?'Password changed. Other devices are signed out.':'Saved.');await reload();
  }catch(e){error.textContent=e.message;}finally{if(submit)submit.disabled=false;}
});
document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-action]');if(!button)return;const action=button.dataset.action,record=button.dataset.id;const path=`/h/${household}`;
  try{
    if(action==='close'){closeModal();return;}
    if(action==='auth'){if(pendingToken?.kind==='email'&&me){pendingToken=null;render();return;}pendingToken=null;feedback='';authMode=button.dataset.mode;renderAuth();return;}
    if(action==='navigate'){navigate(button.dataset.page);return;}
    if(action==='more'){showMore();return;}
    if(action==='picture'){pictureInput.click();return;}
    if(action==='change-email'){modal('Change email',`<form data-form="email">${field('New email','email','email','','required maxlength="254" autocomplete="email" placeholder="name@example.com"')}${field('Password','password','password','','required maxlength="128" autocomplete="current-password"')}<p class="fine muted">We send a link to the new address. Your email changes when you open it.</p>${actions('Send link')}</form>`);return;}
    if(action==='change-password'){modal('Change password',`<form data-form="password">${field('Current password','password','password','','required maxlength="128" autocomplete="current-password"')}${field('New password','new_password','password','','required minlength="12" maxlength="128" autocomplete="new-password"')}<p class="fine muted">Use at least 12 characters. Your other devices are signed out.</p><input type="text" name="username" value="${esc(me.user.email)}" autocomplete="username" hidden>${actions('Change password')}</form>`);return;}
    if(action==='households'){
      modal('Households','<div class="household-list">'+me.households.map(h=>'<button type="button" class="household-option '+(h.id===household?'selected':'')+'" data-action="switch-household" data-id="'+esc(h.id)+'" '+(h.id===household?'aria-current="true"':'')+'><span class="household-initial" aria-hidden="true">'+esc(h.name[0].toUpperCase())+'</span><span>'+esc(h.name)+'</span><span class="household-check">'+(h.id===household?icon('check'):'')+'</span></button>').join('')+'</div><div class="record-menu separated">'+btn('Create household','create-household')+'</div>','household-menu');return;
    }
    if(action==='switch-household'){household=record;page='home';closeModal();await reload();window.scrollTo({top:0,behavior:'instant'});return;}
    if(action==='split-mode'){
      const form=button.closest('form'),method=button.dataset.method;form.elements.method.value=method;
      $$('[data-action="split-mode"]',form).forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      if(method==='percentage'&&expenseParticipants(form).every(p=>Number(p.value)===0)){const fields=$$('input[name="participant"]:checked',form);fields.forEach((field,i)=>{form.elements['share-'+field.value].value=((Math.floor(10000/fields.length)+(i<10000%fields.length?1:0))/100).toFixed(2);});}
      updatePreview();return;
    }
    if(action==='push-enable'){button.disabled=true;if(await enablePush())notify('Notifications enabled on this device.');return;}
    if(action==='push-disable'){button.disabled=true;await disablePush();showPush();notify('Notifications disabled on this device.');return;}
    if(action==='push-test'){button.disabled=true;if(pushState!=='enabled'&&!await enablePush())return;await api('/push/test',{endpoint:pushSubscription.endpoint});notify('Test sent to the notification worker. Check this device’s notifications shortly.');return;}
    if(action==='update-app'){if(updateWaiting){updateWaiting.postMessage('ACTIVATE_UPDATE');}return;}
    if(action==='push-later'){localStorage.setItem('home.push-later','1');showPush();return;}
    if(action==='copy-vipps'){await navigator.clipboard.writeText(button.dataset.number);button.textContent='Copied';return;}
    if(action==='vipps'){vippsOpened=true;if(button.dataset.number)navigator.clipboard?.writeText($('.paid-button').dataset.amount.replace('.00','').replace('.',',')).catch(()=>{});setTimeout(()=>{if(document.visibilityState==='visible'&&document.hasFocus())notify('Vipps did not open. Open it yourself, then come back and tap “I’ve paid”.');},2500);return;}
    if(action==='pay-person'){const amount=data.expenses.reduce((n,e)=>n+(e.payer===record?remaining(e,me.user.id,true):0),0);paySheet({uid:record,amount,title:memberName(record),call:'person',id:record});return;}
    if(action==='pay-expense'){const e=data.expenses.find(e=>e.id===record);paySheet({uid:e.payer,amount:remaining(e,me.user.id,true),title:memberName(e.payer),call:'expense',id:record});return;}
    if(action==='paid'){button.disabled=true;const amount=button.dataset.amount;await ({person:()=>api(path+'/pay',{user_id:record,amount,total:button.dataset.total}),expense:()=>api(`${path}/expenses/${record}/settle`,{amount}),due:()=>api(`${path}/dues/${record}/sent`,{})}[button.dataset.call])();closeModal();notify('Marked as paid. Waiting for confirmation.');await reload();return;}
    if(action==='due-menu'){
      const {f,d}=openDues().find(x=>x.d.id===record),own=d.user_id===me.user.id;
      if(f.holder!==me.user.id){if(d.status==='due')paySheet({uid:f.holder,amount:d.amount,title:f.name,call:'due',id:d.id});else modal(f.name,`<p>You marked ${kr(d.amount)} as paid. ${name(f.holder)} has not confirmed it yet.</p><div class="record-menu">${btn('I haven’t paid after all','due-reject',`data-id="${d.id}"`)}</div>`);return;}
      modal(memberName(d.user_id),`<p class="muted">${kr(d.amount)} to ${esc(f.name)} · ${dueStatus(d)}</p><div class="record-menu">${btn(own?'I’ve moved it to the fund':'Received','due-confirm',`data-id="${d.id}"`)}${d.status==='sent'?btn('Not received','due-reject',`data-id="${d.id}"`,'danger'):btn('Skip this payment','due-waive',`data-id="${d.id}"`,'danger')}</div>`);return;
    }
    if(action==='fund-new'){fundForm();return;}
    const fund=data?.funds.find(f=>f.id===record);
    if(action==='fund-edit'){fundForm(fund);return;}
    if(action==='fund-in'||action==='fund-out'){const out=action==='fund-out';modal(out?'Money out':'Money in',`<form data-form="entry" data-id="${record}"><input type="hidden" name="direction" value="${out?'out':'in'}">${field('Amount (NOK)','amount','text','','required inputmode="decimal" placeholder="0.00"')}${field(out?'Where did it go?':'Where did it come from?','party','text','',`required maxlength="120" placeholder="${out?'e.g. IKEA':'e.g. Deposit refund'}"`)}${field('What for? (optional)','note','text','','maxlength="500"')}${field('Date','date','date',day(),`required max="${day()}"`)}${actions(out?'Record money out':'Record money in')}</form>`);return;}
    if(action==='fund-menu'){modal(fund.name,`<div class="record-menu">${btn('Correct the balance','fund-balance',`data-id="${record}"`)}${btn('Edit name and contributions','fund-edit',`data-id="${record}"`)}${data.members.length>1?btn('Let someone else hold the fund','fund-transfer',`data-id="${record}"`):''}${btn('Close fund','fund-close',`data-id="${record}"`,'danger')}</div>${formError}`);return;}
    if(action==='fund-balance'){modal('Correct the balance',`<form data-form="balance" data-id="${record}">${field('Actually in the account (NOK)','balance','text',plain(Math.max(0,fund.balance)),'required inputmode="decimal"')}${field('Why is it different?','note','text','','required maxlength="500" placeholder="e.g. Interest"')}${actions()}</form>`);return;}
    if(action==='fund-transfer'){modal('Who holds the fund?',`<form data-form="transfer" data-id="${record}">${select('New holder','user_id',memberOptions().filter(m=>m.value!==me.user.id))}<p class="fine muted">Only they can change the balance after this. Move the actual money yourself.</p>${actions('Change holder')}</form>`);return;}
    if(action==='fund-entry'){const f=data.funds.find(f=>f.entries.some(e=>e.id===record)),e=f.entries.find(e=>e.id===record);modal(e.party,`<p><strong>${e.amount>0?'+':'−'}${kr(Math.abs(e.amount))}</strong> · ${fmt(e.date)}</p>${e.note?`<p>${esc(e.note)}</p>`:''}${!e.reverses&&!e.reversed&&!f.closed?`<div class="record-menu">${btn('Reverse this entry','fund-reverse',`data-id="${e.id}" data-fund="${f.id}"`,'danger')}</div>`:''}${formError}`);return;}
    if(action==='add-rule'||action==='edit-rule'){const rule=data.rules.find(x=>x.id===record);modal(rule?'Edit rule':'Add rule',`<form data-form="rule" data-id="${rule?.id||''}">${field('Rule','title','text',rule?.title||'','required maxlength="160" placeholder="e.g. Quiet after 23:00"')}<div class="field"><label>Details (optional)<textarea name="body" maxlength="2000">${esc(rule?.body||'')}</textarea></label></div>${actions(rule?'Save':'Add rule')}</form>`);return;}
    if(action==='rule-menu'){const i=data.rules.findIndex(x=>x.id===record);modal(data.rules[i].title,`<div class="record-menu">${btn('Edit rule','edit-rule',`data-id="${record}"`)}${admin()&&i>0?btn('Move up','rule-up',`data-id="${record}"`):''}${admin()&&i<data.rules.length-1?btn('Move down','rule-down',`data-id="${record}"`):''}${btn('Remove rule','rule-remove',`data-id="${record}"`,'danger')}</div>`);return;}
    if(action==='away'){const m=data.members.find(m=>m.id===record);if(m.away_until){button.disabled=true;await api(path+'/away',{user_id:record,until:''});await reload();return;}modal(record===me.user.id?'I’m away':m.name+' is away',`<form data-form="away" data-id="${record}">${field('Until and including','until','date',day(),`required min="${day()}"`)}<p class="fine muted">Rotating chores due before then go to the next person.</p>${actions()}</form>`);return;}
    if(action==='edit-chore'){choreForm(data.chores.find(c=>c.id===record));return;}
    if(action==='rotation-mode'){const form=button.closest('form');form.elements.rotation_mode.value=button.dataset.mode;$$('[data-action="rotation-mode"]',form).forEach(b=>b.setAttribute('aria-pressed',String(b===button)));updateRotation();return;}
    if(action==='rotation-move'){const row=button.closest('.rotation-person'),other=button.dataset.step==='1'?row.nextElementSibling:row.previousElementSibling;if(other?.classList.contains('rotation-person')){if(button.dataset.step==='1')other.after(row);else other.before(row);button.focus();}return;}
    if(action==='theme'){applyTheme(button.dataset.theme);if($('#dialog').open&&$('#dialog').classList.contains('more-menu'))showMore();else render();return;}
    if(action==='chore-menu'){
      const c=data.chores.find(c=>c.id===record);
      const recurrence=c.repeat_days?everyDays(c.repeat_days)+(c.rotation.length>1?c.rotation_mode==='fair'?' · Goes to whoever has done least':' · Takes turns':''):'';
      const plan=c.upcoming?.length?`<ol class="turn-list"><li>${avatar(c.assignee,'tiny')}<span>${name(c.assignee)}</span><span class="meta">Now</span></li>${c.upcoming.map(t=>`<li>${avatar(t.user_id,'tiny')}<span>${name(t.user_id)}</span><span class="meta">${fmt(t.due)}</span></li>`).join('')}</ol>`:'';
      const menu=[c.assignee===me.user.id&&data.members.length>1?btn('Request swap','swap',`data-id="${record}"`):'',c.swap_to===me.user.id?btn('Accept swap','accept-swap',`data-id="${record}"`)+btn('Decline swap','decline-swap',`data-id="${record}"`):'',admin()?btn('Edit chore','edit-chore',`data-id="${record}"`)+btn('Give to someone else','reassign',`data-id="${record}"`):''].join('');
      modal(c.title,(recurrence?'<p class="muted recurrence">'+esc(recurrence)+'</p>':'')+(c.swap_to?'<p>Swap requested: '+name(c.swap_to)+'</p>':'')+plan+'<div class="record-menu">'+(menu||'<p class="muted">Assigned to '+name(c.assignee)+'</p>')+'</div>');return;
    }
    if(action==='shopping-menu'){const s=data.shopping.find(s=>s.id===record);modal(s.title,'<div class="record-menu">'+btn('Edit item','edit-shopping',`data-id="${record}"`)+btn('Remove item','remove-shopping',`data-id="${record}"`,'danger')+'</div>');return;}
    if(action==='review-repayment'){const expense=data.expenses.find(e=>e.settlements.some(s=>s.id===record));const settlement=expense.settlements.find(s=>s.id===record);modal('Confirm repayment','<p>'+name(settlement.payer)+' · '+kr(settlement.amount)+'</p><p class="muted">'+esc(expense.title)+'</p><div class="record-menu">'+btn('Confirm receipt','confirm',`data-id="${record}"`)+btn('Reject repayment','reject',`data-id="${record}"`,'danger')+'</div>');return;}
    if(action==='reload'){await reload();return;}
    if(action==='logout'){await disablePush();await api('/auth/logout',{});closeModal();me=null;data=null;render();return;}
    if(action==='resend-logged'){await api('/auth/resend',{email:me.user.email});notify('Verification email requested.');return;}
    if(action==='create-household'){modal('Create household',`<form data-form="household">${field('Household name','name','text','','required maxlength="100" placeholder="e.g. Our flat"')}${actions('Create household')}</form>`);return;}
    if(action==='rename-household'){modal('Rename household',`<form data-form="rename">${field('Household name','name','text',data.household.name,'required maxlength="100"')}${actions()}</form>`);return;}
    if(action==='dismiss-invite'){sessionStorage.removeItem('home.invite');closeModal();return;}
    if(action==='accept-invite'){const r=await api('/invitations/accept',{token:button.dataset.token});sessionStorage.removeItem('home.invite');household=r.id;page='home';closeModal();await reload();return;}
    if(action==='add-chore'){choreForm();return;}
    if(action==='add-expense'){expenseForm();return;}
    if(action==='receipt'){modal('Attach receipt',`<form data-form="receipt" data-id="${record}"><div class="field"><label>PNG, JPEG or PDF · up to 5 MB<input name="receipt" type="file" accept="image/png,image/jpeg,application/pdf" required></label></div>${actions('Upload receipt')}</form>`);return;}
    if(action==='swap'||action==='reassign'){modal(action==='swap'?'Request chore swap':'Give to someone else',`<form data-form="${action}" data-id="${record}">${select('Assign to','user_id',memberOptions().filter(m=>action==='reassign'||m.value!==me.user.id))}${actions(action==='swap'?'Request swap':'Save')}</form>${action==='reassign'?btn('Stop repeating and rotating','stop-chore',`data-id="${record}"`,'quiet danger'):''}`);return;}
    if(action==='edit-shopping'){const s=data.shopping.find(s=>s.id===record);modal('Edit item',`<form data-form="edit-shopping" data-id="${record}">${field('Item','title','text',s.title,'required maxlength="160" placeholder="e.g. Milk"')}${field('Quantity','quantity','text',s.quantity,'maxlength="40" placeholder="e.g. 2 l"')}<label class="check"><input type="checkbox" name="checked" ${s.checked?'checked':''}>Checked</label>${actions()}</form>`);return;}
    if(action==='manage-member'){const m=data.members.find(m=>m.id===record);modal(m.name,`<div class="stack">${btn(m.role==='admin'?'Make member':'Make administrator','role',`data-id="${record}" data-role="${m.role==='admin'?'member':'admin'}"`)}${btn('Transfer ownership','role',`data-id="${record}" data-role="owner"`)}${btn('Remove from household','remove-member',`data-id="${record}"`,'danger')}</div>${formError}`);return;}
    if(action==='export'){const output=await api(path+'/export'),blob=new Blob([JSON.stringify(output,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=`home-export-${day()}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
    const destructive={'remove-picture':'Remove your picture?',void:'Void this expense? It stays in the history.',reject:'Reject this repayment? The amount will become unpaid again.',confirm:'Confirm you received this repayment?',leave:'Leave this household? Outstanding obligations must be settled first.',revoke:'Revoke this invitation?', 'remove-member':'Remove this member from the household?','stop-bill':'Stop future bills? Existing expenses stay in the ledger.','clear-shopping':'Remove all checked items?', 'remove-shopping':'Remove this shopping item?','rule-remove':'Remove this house rule?','fund-close':'Close this fund? Its history stays visible.','fund-reverse':'Reverse this entry? Both entries stay in the history.','due-waive':'Skip this payment? The person will no longer owe it.'};
    if(destructive[action]&&!confirm(destructive[action]))return;
    if(action==='role'&&button.dataset.role==='owner'&&!confirm('Transfer ownership to this member? You will become an administrator.'))return;
    button.disabled=true;
    const calls={'remove-picture':()=>api('/picture',{},'DELETE'),...Object.fromEntries(['confirm','reject','waive'].map(x=>['due-'+x,()=>api(`${path}/dues/${record}/${x}`,{})])),...Object.fromEntries(['up','down','remove'].map(x=>['rule-'+x,()=>api(`${path}/rules/${record}/${x}`,{})])),'fund-close':()=>api(`${path}/funds/${record}/close`,{}),'fund-reverse':()=>api(`${path}/funds/${button.dataset.fund}/reverse`,{id:record}),complete:()=>api(`${path}/chores/${record}/complete`,{}),'accept-swap':()=>api(`${path}/chores/${record}/accept`,{}),'decline-swap':()=>api(`${path}/chores/${record}/decline`,{}),'stop-chore':()=>api(`${path}/chores/${record}/stop`,{}),confirm:()=>api(`${path}/settlements/${record}/confirm`,{}),reject:()=>api(`${path}/settlements/${record}/reject`,{}),void:()=>api(`${path}/expenses/${record}/void`,{}),'stop-bill':()=>api(path+'/bills/stop',{id:record}),revoke:()=>api(path+'/revoke',{id:record}),role:()=>api(path+'/member',{user_id:record,role:button.dataset.role}),leave:()=>api(path+'/leave',{}),'remove-member':()=>api(path+'/leave',{user_id:record}),'clear-shopping':()=>api(path+'/shopping/clear',{}),'remove-shopping':()=>api(path+'/shopping/'+record,{},'DELETE')};
    if(calls[action]){await calls[action]();closeModal();notify('Saved.');await reload();}
  }catch(e){if($('#dialog').open&&$('.error',$('#dialog')))$('.error',$('#dialog')).textContent=e.message;else notify(e.message);}finally{button.disabled=false;}
});
document.addEventListener('change',async event=>{const el=event.target;if(el.dataset.shopping){const item=data.shopping.find(s=>s.id===el.dataset.shopping);el.closest('.shopping-item').classList.toggle('done',el.checked);try{await api(`/h/${household}/shopping/${item.id}`,{title:item.title,quantity:item.quantity,checked:el.checked});await reload();}catch(e){el.checked=!el.checked;el.closest('.shopping-item').classList.toggle('done',el.checked);notify(e.message);}}if(el.closest('form[data-form=expense]'))updatePreview();if(el.closest('form[data-form=chore]'))updateRotation();if(el.name==='contributions')$('.plan',el.form).classList.toggle('hidden',!el.checked);});
document.addEventListener('input',event=>{if(event.target.closest('.pay-amount'))updatePay();if(event.target.name==='common')$$('.share-value',event.target.form).forEach(i=>i.value=event.target.value);if(event.target.closest('form[data-form=expense]'))updatePreview();});
window.addEventListener('online',()=>reload());window.addEventListener('offline',()=>notify('You are offline. Changes need an internet connection.'));
$('#dialog').addEventListener('close',()=>$('.mobile-more')?.removeAttribute('data-open'));
$('#dialog').addEventListener('click',event=>{if(event.target!==$('#dialog'))return;const bounds=event.target.getBoundingClientRect();if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)closeModal();});
sheetDismiss($('#dialog'),closeModal);
setInterval(()=>{if(me&&document.visibilityState==='visible'&&!$('#dialog').open&&!$('input:focus,textarea:focus,select:focus,details[open]'))reload({quiet:true});},20000);
if('serviceWorker'in navigator){
  let activating=false,controlled=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!controlled){controlled=true;return;}if(activating)return;activating=true;location.reload();});
  navigator.serviceWorker.addEventListener('message',async e=>{if(!me)return;if(e.data==='REFRESH')reload({quiet:true});if(e.data?.type==='OPEN'){const next=openTarget(new URLSearchParams(e.data.url.split('#')[1]||''));closeModal();page=next;await reload();window.scrollTo({top:0,behavior:'instant'});}});
  navigator.serviceWorker.register('/sw.js').then(reg=>{serviceRegistration=reg;const offer=()=>{updateWaiting=reg.waiting;if(updateWaiting){let bar=$('#app-update');if(!bar){bar=document.createElement('div');bar.id='app-update';bar.className='update-banner';bar.setAttribute('role','status');bar.innerHTML='<span>A Home. update is ready.</span>'+btn('Reload','update-app');document.body.append(bar);}}};if(reg.waiting)offer();reg.addEventListener('updatefound',()=>{reg.installing?.addEventListener('statechange',()=>{if(reg.waiting&&navigator.serviceWorker.controller)offer();});});}).catch(()=>{pushState='unsupported';});
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){backFromVipps();serviceRegistration?.update().catch(()=>{});if(me){reload({quiet:true});checkPush();}}});
await reload();

// Keep the app within the visible area when Safari's keyboard changes its viewport.
function syncViewport(){const viewport=window.visualViewport;document.documentElement.style.setProperty('--app-height',(viewport?.height||innerHeight)+'px');document.documentElement.style.setProperty('--viewport-top',(viewport?.offsetTop||0)+'px');}
syncViewport();window.addEventListener('resize',syncViewport);window.visualViewport?.addEventListener('resize',syncViewport);window.visualViewport?.addEventListener('scroll',syncViewport);
// The owner requested fixed-scale touch navigation. OS accessibility zoom remains outside page control.
for(const name of ['gesturestart','gesturechange'])document.addEventListener(name,event=>event.preventDefault(),{passive:false});
document.addEventListener('touchmove',event=>{if(event.touches.length>1)event.preventDefault();},{passive:false});
