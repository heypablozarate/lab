// Run from webpz. Authoring files stay in Lab/tools, runtime files are mirrored.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve, relative } from 'node:path'
import { createRequire } from 'node:module'
import { render } from './taste/views/edition.mjs'
import { pagePath } from './taste/views/meta.mjs'

const require=createRequire(import.meta.url)
const {buildSync,transformSync}=require('esbuild')
const sharp=require('sharp')
const tools=dirname(fileURLToPath(import.meta.url))
const source=join(tools,'taste')
const root=dirname(tools)
const publicRoot=join(root,'taste')
const client=join(source,'client')
const check=process.argv.includes('--check')
const read=file=>readFileSync(file,'utf8')
const digest=content=>createHash('sha256').update(content).digest('hex').slice(0,16)
const emit=(file,content)=>{
 if(existsSync(file)&&read(file)===content)return
 if(check)throw Error('Out of date: '+relative(root,file))
 mkdirSync(dirname(file),{recursive:true})
 writeFileSync(file,content)
}
const names={en:'English',es:'Español',pt:'Português'}
const input=process.argv.indexOf('--from')
if(input>=0){
 if(!process.argv[input+1]||check)throw Error('Pass the directory of the three signed-off manuscripts to --from')
 const manuscripts=Object.entries(names).map(([lang,edition])=>[lang,read(join(resolve(process.argv[input+1]),'Thoughts on Taste — '+edition+' · Final.md'))])
 for(const [lang,body] of manuscripts) emit(join(source,lang+'.md'),body)
}
const page=(lang)=>{
 const [heading,...blocks]=read(join(source,lang+'.md')).trim().split(/\r?\n\s*\r?\n/)
 const title=heading.match(/^# (.+)$/)?.[1].trim()
 if(!title||blocks.length!==66||[2,15,24,31,51].some(n=>!blocks[n].startsWith('## ')))throw Error('Check manuscript structure: '+lang)
 return {lang,title,blocks}
}
const target=['safari16.4','chrome112','firefox115']
// A byte index lets a metered reader request a single original exposure.
// The sequence remains one set of assets, with no duplicate light edition.
function ranges(file,offset,end){
 const rows=[]
 for(let i=0;i<=end;i+=24){
   const key=(i-offset)/24
   const pack=readFileSync(join(publicRoot,'film',file+key+'.bin'))
   let start=0
   for(let k=i;k<Math.min(i+24,end+1);k++){
     const index=pack.readUInt32LE(start),size=pack.readUInt32LE(start+4)
     if(k!==index||pack.toString('ascii',start+8,start+12)!=='RIFF')throw Error('Invalid exposure '+file+k)
     if(k%6===0||k===end)rows.push([start+8,start+size+7])
     start+=size+8
   }
   if(start!==pack.length)throw Error('Unexpected length in '+file+key)
 }
 return rows
}
const frames={'track-':ranges('track-',96,286),'relief-':ranges('relief-',0,246)}
const script=buildSync({absWorkingDir:client,tsconfigRaw:{compilerOptions:{}},entryPoints:[join(client,'screen.js')],define:{__TASTE_RANGES__:JSON.stringify(frames)},target,bundle:true,minify:true,format:'esm',write:false,charset:'utf8',legalComments:'inline'}).outputFiles[0].text
const css=names=>transformSync(names.map(k=>read(join(client,k+'.css'))).join('\n'),{target,minify:true,loader:'css',charset:'utf8'}).code
const critical=css(['book','cinema'])
const styles=css(['reading','feed','exercise'])
const gesture=transformSync(read(join(client,'gesture.js')),{target,format:'iife',minify:true}).code.trim()
const card=readFileSync(join(publicRoot,'og.jpg'))
const {format,width,height}=await sharp(card).metadata()
if(format!=='jpeg'||width!==1200||height!==630)throw Error('Taste needs a 1200 × 630 JPEG in taste/og.jpg')
const bundle={css:'screen.css?v='+digest(styles),js:'screen.js?v='+digest(script),og:'og.jpg?v='+digest(card),gesture,critical}
emit(join(publicRoot,'screen.js'),script)
emit(join(publicRoot,'screen.css'),styles)
emit(join(publicRoot,'read.css'),css(['read']))
const catalogue=k=>JSON.parse(read(join(publicRoot,k,'index.json')))
const path=read(join(publicRoot,'works/cn-1960.svg')).match(/ d="([^"]+)"/)[1]
const sizes=new Map()
for(const lang of Object.keys(names)){
 const source=render({...page(lang),urlFor:pagePath,catalogue,path,bundle})
 // Read intrinsic sizes from local artwork so neither fonts nor slow photos move a paragraph.
 for(const [img,url] of source.matchAll(/<img\b[^>]*?\b(?:data-)?src="\/taste\/([^"]+)"[^>]*>/g)){
   if(sizes.has(url)||/\swidth="/.test(img))continue
   const {width,height}=await sharp(join(publicRoot,url)).metadata()
   if(width&&height)sizes.set(url,' width="'+width+'" height="'+height+'"')
 }
 const html=source.replace(/<img\b[^>]*?\b(?:data-)?src="\/taste\/([^"]+)"[^>]*>/g,(img,url)=>
   sizes.has(url)&&!img.includes(' width="')?img.replace('<img','<img'+sizes.get(url)):img)
 emit(join(root,pagePath(lang),'index.html'),html)
}
if(process.argv.includes('--mirror')){
 const dest=resolve(root,'../../../../public/lab/constitution')
 if(!existsSync(join(dest,'assets/fonts')))throw Error('Missing private copy of Constitution')
 for(const dir of ['taste','es/taste','pt/taste']){
   for(const entry of readdirSync(join(root,dir),{recursive:true,withFileTypes:true})){
     if(!entry.isFile()||entry.name.startsWith('.'))continue
     const src=join(entry.parentPath,entry.name)
     const to=join(dest,relative(root,src))
     if(existsSync(to)&&readFileSync(src).equals(readFileSync(to)))continue
     if(check)throw Error('Missing or stale mirror: '+relative(dest,to))
     mkdirSync(dirname(to),{recursive:true})
     copyFileSync(src,to)
   }
 }
}
console.log(check?'Taste editions verified':'Built /taste, /es/taste and /pt/taste')
