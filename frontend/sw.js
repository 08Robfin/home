// The name follows the contents of SHELL. After changing any of them, run: node scripts/shell-version.mjs --write
const CACHE='home-shell-b6806d3039f7';
const SHELL=['/','/styles.css','/app.js','/entry.js','/language.js','/i18n.js','/i18next.js','/lang-nb.json','/lang-nn.json','/lang-en.json','/lang-se.json','/pictures.js','/art.js','/icons.js','/jar.js','/swipe.js','/amount.js','/qr.js','/vipps-pay.png','/vipps-no.png','/icon.svg','/manifest.webmanifest','/icon-192.png','/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(path=>new Request(path,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||!SHELL.includes(u.pathname)||u.search)return;
  // One complete version from the phone: fast, and never half old and half new. A new version arrives as a new worker.
  e.respondWith(caches.open(CACHE).then(c=>c.match(u.pathname,{ignoreVary:true})).then(hit=>hit||fetch(e.request)));
});
self.addEventListener('message',e=>{if(e.data==='ACTIVATE_UPDATE')self.skipWaiting();});
self.addEventListener('push',e=>{
  let value={};try{value=e.data?.json()||{};}catch{}
  const text=(v,fallback)=>typeof v==='string'&&v?v:fallback;
  e.waitUntil(Promise.all([
    self.registration.showNotification(text(value.title,'Home.'),{body:text(value.body,'Something changed in your household.'),icon:'/icon-192.png',badge:'/icon-192.png',tag:/^home-[\w-]{1,80}$/.test(value.tag)?value.tag:'home-reminders',data:{url:/^\/#open=[\w-]+(&h=[\w-]+)?$/.test(value.url)?value.url:'/'}}),
    Number.isInteger(value.badge)&&self.navigator.setAppBadge?self.navigator.setAppBadge(value.badge).catch(()=>{}):null,
    self.clients.matchAll({type:'window'}).then(clients=>clients.forEach(c=>c.postMessage('REFRESH')))
  ]));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const url=e.notification.data?.url||'/';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async clients=>{const client=clients.find(c=>new URL(c.url).origin===self.location.origin);if(client){await client.focus();client.postMessage({type:'OPEN',url});return;}return self.clients.openWindow(url);}));
});
