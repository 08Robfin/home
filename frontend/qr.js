// A small QR encoder for one job: links of up to 53 bytes (version 3, error correction L, mask 0).
// Everything is computed here, so a phone number never leaves the page to become an image.
const SIZE=29,DATA=55,CHECK=15;
const EXP=[],LOG=[];for(let i=0,x=1;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x>255)x^=285;}
const times=(a,b)=>a&&b?EXP[(LOG[a]+LOG[b])%255]:0;
function checksum(data){
  let generator=[1];for(let i=0;i<CHECK;i++){const next=[...generator,0];generator.forEach((g,j)=>next[j+1]^=times(g,EXP[i]));generator=next;}
  const rest=[...data,...Array(CHECK).fill(0)];
  for(let i=0;i<data.length;i++){const factor=rest[i];generator.forEach((g,j)=>rest[i+j]^=times(g,factor));}
  return rest.slice(data.length);
}
function codewords(text){
  const bytes=[...new TextEncoder().encode(text)];if(bytes.length>DATA-2)throw new RangeError('Text is too long for this QR code');
  const bits='0100'+[bytes.length,...bytes].map(b=>b.toString(2).padStart(8,'0')).join('')+'0000';
  const data=bits.match(/.{8}/g).map(b=>parseInt(b,2));for(let pad=236;data.length<DATA;pad^=236^17)data.push(pad);
  return [...data,...checksum(data)];
}
export function qrMatrix(text){
  const cells=Array.from({length:SIZE},()=>Array(SIZE).fill(null)),put=(r,c,on)=>{if(r>=0&&c>=0&&r<SIZE&&c<SIZE)cells[r][c]=!!on;};
  for(const [top,left] of [[0,0],[0,SIZE-7],[SIZE-7,0]])for(let r=-1;r<8;r++)for(let c=-1;c<8;c++){const ring=Math.max(Math.abs(r-3),Math.abs(c-3));put(top+r,left+c,ring<2||ring===3);}
  for(let r=-2;r<3;r++)for(let c=-2;c<3;c++)put(22+r,22+c,Math.max(Math.abs(r),Math.abs(c))!==1);
  for(let i=8;i<SIZE-8;i++){put(6,i,i%2===0);put(i,6,i%2===0);}
  [...'111011111000100'].forEach((bit,i)=>{ // Format: level L, mask 0. Written twice.
    put(...(i<6?[8,i]:i<8?[8,i+1]:i<9?[7,8]:[14-i,8]),bit==='1');put(...(i<7?[SIZE-1-i,8]:[8,SIZE-15+i]),bit==='1');
  });
  put(SIZE-8,8,true);
  const bits=codewords(text).map(b=>b.toString(2).padStart(8,'0')).join('');let next=0,up=true;
  for(let right=SIZE-1;right>0;right-=2){
    if(right===6)right--;
    for(let i=0;i<SIZE;i++)for(const c of [right,right-1]){const r=up?SIZE-1-i:i;if(cells[r][c]===null)cells[r][c]=(bits[next++]==='1')!==((r+c)%2===0);}
    up=!up;
  }
  return cells;
}
// Always black on white, also in dark mode, with the quiet zone scanners need.
export function qrSvg(text,label){
  const path=qrMatrix(text).flatMap((row,r)=>row.map((on,c)=>on?`M${c} ${r}h1v1h-1z`:'')).join(''),box=SIZE+8;
  return `<svg class="qr" viewBox="-4 -4 ${box} ${box}" role="img" aria-label="${label}" shape-rendering="crispEdges"><path d="M-4-4h${box}v${box}h-${box}z" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}
