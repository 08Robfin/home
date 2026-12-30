async function welcome(){
  if(!['','#start','#funksjoner','#sporsmal','#personvern','#vilkar'].includes(location.hash))return false;
  const session=await fetch('/api/me',{cache:'no-store'});
  if(session.status!==401)return false;
  const page=await fetch('/welcome.html');
  if(!page.ok)return false;
  const markup=await page.text();
  const style=document.createElement('link');
  style.rel='stylesheet';style.href='/welcome.css';
  await new Promise((resolve,reject)=>{style.onload=resolve;style.onerror=reject;document.head.append(style)});
  document.querySelector('link[href="/styles.css"]').disabled=true;
  document.querySelector('meta[name=viewport]').content='width=device-width,initial-scale=1';
  document.body.innerHTML=markup;
  await import('./welcome.js');
  return true;
}
// Someone who was signed in last time goes straight to the app, which also works without a connection.
const returning=localStorage.getItem('home.list')!==null;
if(returning||!await welcome().catch(()=>false))await import('./app.js');
