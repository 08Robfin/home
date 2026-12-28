// Touch paging for phones. The neighbour page follows the finger and `progress` moves the dock pill with it.
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export function createPager({neighbours,paint,progress,commit}) {
  let state=null;
  const main=()=>document.querySelector('main.content');
  const phone=()=>matchMedia('(max-width: 760px)').matches;
  function begin(){state={main:main(),ghost:null,side:0,target:null,width:innerWidth,around:neighbours()};state.main.classList.add('dragging');}
  function show(side,target) {
    if(state.side===side&&state.target===target)return;
    state.ghost?.remove();state.ghost=null;state.side=side;state.target=target;if(!target)return;
    const ghost=document.createElement('div');ghost.className='content ghost dragging';ghost.inert=true;ghost.setAttribute('aria-hidden','true');ghost.innerHTML=paint(target);
    ghost.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));ghost.style.top=scrollY+'px';state.main.after(ghost);state.ghost=ghost;
  }
  function place(dx) {
    state.main.style.transform=`translateX(${dx}px)`;
    if(state.ghost)state.ghost.style.transform=`translateX(${dx+state.side*state.width}px)`;
    if(state.target)progress(state.target,Math.min(1,Math.abs(dx)/state.width),false);
  }
  function finish() {
    if(!state)return;const done=state;state=null;clearTimeout(done.timer);done.ghost?.remove();done.main.classList.remove('dragging','settling');done.main.style.transform='';
    if(done.accepted)commit(done.target);
  }
  function settle(accepted) {
    const {main:page,ghost}=state;state.accepted=accepted;
    for(const el of [page,ghost])if(el){el.classList.remove('dragging');el.classList.add('settling');el.getBoundingClientRect();}
    page.style.transform=`translateX(${accepted?-state.side*state.width:0}px)`;if(ghost)ghost.style.transform=`translateX(${accepted?0:state.side*state.width}px)`;
    if(state.target)progress(state.target,accepted?1:0,true);
    state.timer=setTimeout(finish,still()?0:270);
  }
  let start=null;
  document.addEventListener('touchstart',e=>{
    if(state)finish();start=null;
    if(e.touches.length!==1||!phone()||document.querySelector('dialog[open]')||!e.target.closest?.('main.content')||e.target.closest('input,textarea,select,.no-swipe'))return;
    const t=e.touches[0],standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
    if(!standalone&&(t.clientX<22||t.clientX>innerWidth-22))return; // Leave browser history gestures alone.
    start={x:t.clientX,y:t.clientY,last:t.clientX,time:e.timeStamp,speed:0,locked:false};
  },{passive:true});
  document.addEventListener('touchmove',e=>{
    if(!start||e.touches.length!==1)return;const t=e.touches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;
    if(!start.locked){if(Math.abs(dy)>10&&Math.abs(dy)>=Math.abs(dx)){start=null;return;}if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.2)return;if(!main())return;start.locked=true;start.offset=dx;begin();}
    if(e.cancelable)e.preventDefault();
    const elapsed=e.timeStamp-start.time;if(elapsed>0){start.speed=.6*(t.clientX-start.last)/elapsed+.4*start.speed;start.last=t.clientX;start.time=e.timeStamp;}
    let moved=dx-start.offset;const side=moved<0?1:-1,target=side>0?state.around.next:state.around.previous;show(side,target||null);if(!target)moved*=.2;start.moved=moved;place(moved);
  },{passive:false});
  const end=e=>{
    if(!start?.locked||!state){start=null;return;}
    const {moved=0,speed}=start,stale=e.timeStamp-start.time>90,toward=-Math.sign(speed)===state.side;start=null;
    settle(e.type==='touchend'&&!!state.target&&(Math.abs(moved)>state.width*.38&&(stale||toward||Math.abs(speed)<.1)||!stale&&toward&&Math.abs(speed)>.35&&Math.abs(moved)>24));
  };
  document.addEventListener('touchend',end);document.addEventListener('touchcancel',end);
  return {
    busy:()=>!!state,
    // Tapping a tab uses the same movement as swiping to it.
    slide(target,side){if(state)finish();if(!phone()||still()||!main())return false;begin();show(side,target);place(0);settle(true);return true;}
  };
}
// Pull a bottom sheet down by its header to close it.
export function sheetDismiss(dialog,close) {
  let y=null,moved=0;const reset=()=>{dialog.classList.remove('dragging');dialog.style.removeProperty('--drag');y=null;moved=0;};
  dialog.addEventListener('touchstart',e=>{if(e.touches.length===1&&e.target.closest('.dialog-head')&&!e.target.closest('button')&&matchMedia('(max-width: 760px)').matches)y=e.touches[0].clientY;},{passive:true});
  dialog.addEventListener('touchmove',e=>{if(y===null)return;if(e.cancelable)e.preventDefault();moved=Math.max(0,e.touches[0].clientY-y);dialog.classList.add('dragging');dialog.style.setProperty('--drag',moved+'px');},{passive:false});
  dialog.addEventListener('touchend',()=>{if(y===null)return;const shut=moved>90;reset();if(shut)close();});dialog.addEventListener('touchcancel',reset);
}
