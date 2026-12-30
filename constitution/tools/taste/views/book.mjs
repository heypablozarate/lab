import {labels} from './ui.mjs'


export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const open='target="_blank" rel="noopener noreferrer"'
const plain=s=>s.replace(/^#+ /,'').replace(/\\\*/g,'\uF001').replaceAll('*','').replaceAll('\uF001','*').replaceAll('&#x51;','Q').replaceAll('&#x20;',' ').trim()
const md=s=>esc(s.replace(/^#+ /,'').replace(/\\\*/g,'\uF001').replaceAll('&#x51;','Q').replaceAll('&#x20;',' '))
 .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g,`<a href="$2" ${open}>$1</a>`)
 .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+?)\*/g,'<em>$1</em>').replaceAll('\uF001','*')
const brand='PabloZarate<span>™</span>'
const signature=`<a class="pz" href="https://pablozarate.com" rel="author">${brand}</a>`
const langs={en:'English',es:'Español',pt:'Português'}
export function read({lang,title,blocks:a,urlFor,catalogue,path}){
 const ui={...labels(lang),title}
 const url='https://constitution.design/'+(lang==='en'?'':lang)
 const works=catalogue('works'),pairs=catalogue('pairs'),places=catalogue('places')
 const text=i=>plain(a[i])
 const copy=i=>md(a[i])
 // Protect short phrases as typesetting units without editing the manuscript.
 const ties={
   3:['gusta nada.','one bit.','pouco dela.'],
   9:['del gusto?','And how','são subjetivos?'],
   12:['los demás.','everyone else’s.','outras pessoas.'],
   23:['el gusto?','your taste?','o gosto?'],
   34:['dejó de importarte?','you stop caring?','deixou de se importar?'],
   46:['detrás del <em>slop</em>.','hides behind <em>slop</em>.','por trás do <em>slop</em>.'],
   48:['este objeto?','this object?','desse objeto?'],
   53:['lo funcional.','what they can do.','ao funcional.'],
   62:['propio criterio.','own judgment.','próprio critério.']
 }
 const p=(i,c='',body=copy(i))=>{
   const together=ties[i]?.[{es:0,en:1,pt:2}[lang]]
   if(together)body=body.replace(together,'<i class="keep">'+together+'</i>')
   // Keep the stop in the manuscript and on the baseline of its last word.
   if([3,10,18].includes(i))body=body.replace(/([^\s<>.]+)\.(?=(?:<\/\w+>)*$)/u,
     '<span class="keep">$1<span class="ink-stop">.</span></span>')
   if(i===53)body=body.replace(/\.(?=<\/i><\/em>$)/,'<span class="reading-period">.</span>')
   if(i===62)body=body.replace(/\.(?=<\/i><\/span>$)/,'<span class="endmark">.</span>')
   return `<p class="${c}" data-copy="${i}">${body}</p>`
 }
 const chapters=[2,15,24,31,51].map((b,k)=>({b,k,id:['i','ii','iii','iv','v'][k],n:a[b].split(' ')[1].slice(0,-1),name:text(b).split('. ').slice(1).join('. ')}))
 const head=i=>{
   const {n,b,name}=chapters[i]
   return `<h2 class="chapter-heading" data-copy="${b}" ${i===1?'lang="en"':''}><span>${n}.</span> ${esc(name)}</h2>`
 }
 return {ui,lang,chapters,works,pairs,places,url,path,esc,copy,p,head,text,open,signature,brand,langs,urlFor}
}
