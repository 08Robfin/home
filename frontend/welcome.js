const el=id=>document.getElementById(id);
const still=matchMedia('(prefers-reduced-motion: reduce)'),calm=()=>still.matches||document.body.classList.contains('calm');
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
let swapped=false
let tried={}
function trade(){
swapped=!swapped
const [one,two]=[...el('tasks').querySelectorAll('.who')],a=one.firstElementChild,b=two.firstElementChild
const from=[a,b].map(x=>x.getBoundingClientRect())
one.append(b);two.append(a)
if(!calm())[a,b].forEach((x,i)=>{const to=x.getBoundingClientRect(),dx=from[i].right-to.right,dy=from[i].top-to.top;x.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:`translate(${dx/2+(i?14:-34)}px,${dy/2}px)`},{transform:'none'}],{duration:620,easing:'cubic-bezier(.45,.05,.2,1)'})})
el('swapstatus').textContent=swapped?'Emil har godtatt byttet. Ida tar kjøkkenet fredag.':'Slik er oppgavene fordelt nå'
el('swap').firstElementChild.textContent=swapped?'Start eksempelet på nytt':'Prøv et bytte'
el('swap').classList.toggle('turned',swapped)
}
el('swap').onclick=()=>{tried.swap=true;trade()}
let rolling=0,shown=138,paying=0
function resetPay(){clearTimeout(paying);document.querySelector('.payphone').classList.remove('sending','paid')}
function roll(to,show){cancelAnimationFrame(rolling);const from=shown,start=performance.now();if(calm()){shown=to;show(to);return}const tick=now=>{const t=Math.min(1,Math.max(0,now-start)/650);shown=Math.round(from+(to-from)*(1-(1-t)**3));show(shown);if(t<1)rolling=requestAnimationFrame(tick)};rolling=requestAnimationFrame(tick)}
function selectPayment(v){
el('all').setAttribute('aria-pressed',!v);el('half').setAttribute('aria-pressed',v)
resetPay()
const phone=document.querySelector('.payphone'),you=document.querySelector('.you')
phone.classList.toggle('part',v);phone.setAttribute('aria-label',v?'Delbetaling til Emil på 69 kr. 69 kr gjenstår å betale.':'Betaling til Emil på 138 kr')
you.classList.toggle('halved',v)
roll(v?69:138,n=>{el('sum').textContent=n;you.querySelector('small').textContent=n+' kr'})
el('amount').textContent=v?'Eksempel · 69 kr nå, 69 kr igjen.':'Eksempel · 138 kr nå, ingenting igjen.'
}
el('half').onclick=()=>{tried.pay=true;selectPayment(true)}
el('all').onclick=()=>{tried.pay=true;selectPayment(false)}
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
const hero=document.querySelector('.hero'),screen=document.querySelector('.screen'),panels=[...document.querySelectorAll('.strip>div')]
const copy=src=>{const img=new Image();img.alt='';img.src=src;return img}
panels[1].prepend(copy(el('tasksPhoto').src));panels[2].prepend(copy(el('listPhoto').src));panels[3].prepend(copy(photos[0].src))
// The phone: Hjem, then a finished chore, then two groceries, and back. Each entry is [milliseconds to wait, what happens].
const chore=document.querySelector('.chores i'),goods=[...document.querySelectorAll('.shop i')]
const step=n=>screen.dataset.step=n
const story=[
[3600,()=>step(1)],
[1500,()=>{chore.classList.add('done')}],
[2400,()=>step(2)],
[1400,()=>goods[0].classList.add('done')],
[700,()=>{goods[1].classList.add('done')}],
[2600,()=>step(3)],
[1000,()=>{screen.classList.add('jump');step(0);[chore,...goods].forEach(x=>x.classList.remove('done'))}],
[60,()=>screen.classList.remove('jump')]]
let at=0,timer=0,inView=true
function play(){clearTimeout(timer);if(calm()||!inView||document.hidden)return;timer=setTimeout(()=>{story[at][1]();at=(at+1)%story.length;play()},story[at][0])}
new IntersectionObserver(([e])=>{inView=e.isIntersecting;hero.classList.toggle('away',!inView);play()}).observe(hero)
document.addEventListener('visibilitychange',play);still.addEventListener('change',play)
el('still').onclick=()=>{const on=document.body.classList.toggle('calm');el('still').setAttribute('aria-pressed',on);play()}
// Paying in the example: nothing leaves the page
const phone=document.querySelector('.payphone')
el('pay').onclick=()=>{
tried.pay=true
if(phone.matches('.sending,.paid'))return
const sum=phone.classList.contains('part')?69:138
const finish=()=>{
phone.classList.remove('sending');phone.classList.add('paid')
el('paidsum').textContent=sum;document.querySelector('.you small').textContent='✓ '+sum+' kr'
el('amount').textContent='Eksempel · '+sum+' kr er betalt. Ingen penger er sendt.'
setTimeout(()=>phone.classList.contains('paid')&&el('again').focus({preventScroll:true}),400)
if(!calm())document.querySelectorAll('.bits i').forEach((bit,i,all)=>{const a=i/all.length*6.283+.2,r=.27+(i%3)*.07,w=phone.clientWidth;const x=Math.cos(a)*r*w,y=Math.sin(a)*r*w*.8;bit.animate([{opacity:1,transform:'scale(.4)'},{opacity:1,transform:`translate(${x}px,${y}px) rotate(${i%2?200:-160}deg)`,offset:.55,easing:'ease-in'},{opacity:0,transform:`translate(${x*1.08}px,${y+w*.14}px) rotate(${i%2?320:-260}deg) scale(.7)`}],{duration:1150,delay:170,easing:'cubic-bezier(.1,.8,.3,1)'})})
}
if(calm()){finish();return}
phone.classList.add('sending');paying=setTimeout(finish,1150)
}
el('again').onclick=()=>{selectPayment(phone.classList.contains('part'));el('pay').focus({preventScroll:true})}
// The two examples show themselves once, unless someone has tried them first
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function showOnce(area){
if(area.querySelector('#swap')){await wait(1500);if(!tried.swap&&!calm())trade()}
else if(area.matches('.payment .demo')){await wait(1500);if(tried.pay||calm())return;selectPayment(true);await wait(3400);if(!tried.pay)selectPayment(false)}
}
// Sections glide in the first time they are seen
function count(){const bar=document.querySelector('.fund progress'),start=performance.now();const tick=now=>{const t=Math.min(1,Math.max(0,now-start)/1300),v=Math.round(3600*(1-(1-t)**3)/10)*10;bar.value=v;el('saved').textContent=v.toLocaleString('nb').replace(/\s/g,' ');if(t<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)}
if(!still.matches){
const seen=new IntersectionObserver(list=>list.forEach(({target:t,isIntersecting,boundingClientRect:r})=>{if(!isIntersecting&&r.top>0)return;seen.unobserve(t);t.classList.add('seen');t.classList.remove('wait');if(t.matches('.fund')&&!calm())count();showOnce(t)}),{rootMargin:'0px 0px -9% 0px'})
document.querySelectorAll('.desc,.demo,.twins>section,.fund,.faq>*,.end').forEach(t=>{t.classList.add('wait');seen.observe(t)})
const last=new IntersectionObserver(([e])=>e.target.classList.toggle('away',!e.isIntersecting));last.observe(document.querySelector('.end'))
}
