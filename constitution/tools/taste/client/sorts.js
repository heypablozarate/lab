import {grain} from './stock.js'
import {$,all,clamp} from './motion.js'

// Ten real exposures for each shank. Only the small part touched by the
// spotlight changes. One set of negatives serves both the page and the menu.
// Source windows in the same 1440 × 849 projection as the five SVG paths.
const left=[0,192,411,600,792],top=204,width=600,height=636
const photographs=[]
function read(k){
 if(!photographs[k]){
   const strip=new Image()
   strip.decoding='async'
   strip.src='/taste/film/sort-'+k+'.webp'
   photographs[k]=strip.decode().then(()=>strip,()=>{photographs[k]=null;return null})
 }
 return photographs[k]
}
export function indexKeys(menu,toc,reduced){
 for(const section of [menu,toc]){
   const links=all('.toc-link',section),areas=all('.movable path',section)
   const surface=$('.contact',section),ctx=surface.getContext('2d')
   let selected=-1,request=-1,exposed=-1,position=0,previous=0,tick=0
   const strips=[],plane=$('.impression',section)
   const animate=now=>{
     const dt=clamp(now-previous,1,40)
     previous=now;tick=0
     if(exposed===-1&&selected>=0&&strips[selected])exposed=selected
     if(exposed===-1||!ctx)return
     const up=selected===exposed
     position=reduced.matches?(up?1:0):clamp(position+dt/(up?205:selected<0?-168:-83))
     grain(plane,position*.205)
     ctx.clearRect(0,0,surface.width,surface.height)
     if(position>0){
       const i=Math.max(0,Math.round(10*position)-1)
       ctx.drawImage(strips[exposed],(i%2)*width,Math.floor(i/2)*height,width,height,left[exposed],top,width,height)
     }else exposed=-1
     if(position!==1&&(position>0||selected>=0&&strips[selected]))tick=requestAnimationFrame(animate)
   }
   function cue(){
     if(tick)return
     previous=performance.now()
     tick=requestAnimationFrame(animate)
   }
   const select=k=>{
     if(k===selected)return
     selected=k
     links.forEach((link,i)=>link.classList.toggle('selected',k===i))
     if(k>=0&&!strips[k]&&request!==k){
       request=k
       read(k).then(pic=>{if(request===k)request=-1;strips[k]=pic;if(selected===k&&pic)cue()})
     }
     cue()
   }
   links.forEach((link,k)=>{
     const area=areas[k]
     for(const el of [link,area]){
       el.addEventListener('pointerenter',()=>select(k))
       el.addEventListener('pointerleave',()=>select(-1))
       el.addEventListener('pointercancel',()=>select(-1))
     }
     link.addEventListener('focus',()=>select(k))
     link.addEventListener('blur',()=>select(-1))
     area.addEventListener('click',()=>link.click())
     link.addEventListener('click',()=>select(-1))
   })
   if(section===menu)menu.addEventListener('close',()=>select(-1))
   else new MutationObserver(()=>{if(toc.inert)select(-1)}).observe(toc,{attributes:true,attributeFilter:['inert']})
 }
}
