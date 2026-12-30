const el=id=>document.getElementById(id);
function route(){
const hash=location.hash.slice(1);
if(!['','start','funksjoner','sporsmal','personvern','vilkar'].includes(hash)){location.reload();return}
const page=['personvern','vilkar'].includes(hash)?hash:'start';
document.querySelectorAll('main>section,main>div').forEach(s=>s.hidden=s.id!==page);
document.body.classList.toggle('other',page!=='start');
document.title='Home. – '+(page==='start'?'En enklere hverdag i kollektivet':el(page).querySelector('h1').textContent);
if(hash==='sporsmal'||hash==='funksjoner')el(hash).scrollIntoView();else scrollTo(0,0);
}
window.onhashchange=route;route();
let swapped=false,half=false
el('swap').onclick=()=>{swapped=!swapped;el('swapstatus').textContent=swapped?'Emil har godtatt byttet. Du tar kjøkkenet fredag.':'Slik er oppgavene fordelt nå';el('swap').textContent=swapped?'Start eksempelet på nytt':'Prøv et bytte';el('tasks').querySelectorAll('span').forEach((s,i)=>s.textContent=!!i===swapped?'Ida':'Emil')}
function selectPayment(v){
el('all').setAttribute('aria-pressed',!v);el('half').setAttribute('aria-pressed',v)
el('payimg').hidden=v;el('halfimg').hidden=!v
el('amount').textContent=v?'Eksempel · 69 kr nå, 69 kr igjen.':'Eksempel · 138 kr nå, ingenting igjen.'
}
el('half').onclick=()=>selectPayment(true)
el('all').onclick=()=>selectPayment(false)
const photos=[document.querySelector('.device img'),el('tasksPhoto'),el('listPhoto'),el('payimg'),el('halfimg')]
const captions=['Hjem','Oppgaver','Handleliste','Betaling','Delbetaling']
let index=0
function showPhoto(n){index=(n+photos.length)%photos.length;el('caption').textContent=captions[index];el('slide').src=photos[index].src;el('slide').alt=photos[index].alt;el('position').textContent='Skjermbilde '+(index+1)+' av '+photos.length}
el('tour').onclick=()=>{showPhoto(0);el('gallery').showModal()}
el('shut').onclick=()=>el('gallery').close()
el('prev').onclick=()=>showPhoto(index-1);el('next').onclick=()=>showPhoto(index+1)
el('gallery').onkeydown=e=>{if(e.key==='ArrowRight')showPhoto(index+1);if(e.key==='ArrowLeft')showPhoto(index-1)}
const items=[...document.querySelectorAll('button.row')]
items.forEach(b=>b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);b.querySelector('span').textContent=on?'✓':'';const n=items.filter(x=>x.getAttribute('aria-pressed')==='false').length;el('count').textContent=n===0?'Alt er i kurven!':n+(n===1?' vare igjen':' varer igjen')})
