// Names the app shell cache after its contents, so a release can never keep serving old files.
// node scripts/shell-version.mjs          prints the name
// node scripts/shell-version.mjs --write  puts it in frontend/sw.js
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const frontend=new URL('../frontend/',import.meta.url);
const location=path=>path==='/'?'index.html':path.startsWith('/lang-')?'locales/'+path.slice(6):/\.(png|svg)$/.test(path)?'images'+path:path.slice(1);
export function shellVersion(){
  const worker=readFileSync(new URL('sw.js',frontend),'utf8'),shell=JSON.parse(worker.match(/^const SHELL=(\[.*\]);/m)[1].replaceAll("'",'"')),hash=createHash('sha256');
  for(const path of shell){
    const contents=readFileSync(new URL(location(path),frontend));
    hash.update(path+'\n').update(path.endsWith('.png')?contents:contents.toString().replaceAll('\r\n','\n'));
  }
  return {worker,current:worker.match(/home-shell-[\w]+/)[0],expected:'home-shell-'+hash.digest('hex').slice(0,12)};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {worker,current,expected}=shellVersion();
  if(process.argv.includes('--write'))writeFileSync(new URL('sw.js',frontend),worker.replace(current,expected));
  console.log(expected);
}
