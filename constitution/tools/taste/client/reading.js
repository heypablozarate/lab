import {$,all} from './motion.js'
import {constrained,economise} from './link.js'

// A download should be useful for the current route, not merely present on the page.
export function prepareReading(api){
 const root=document.documentElement, cover=$('#cover'), front=$('#contents')
 const idle=fn=>window.requestIdleCallback?requestIdleCallback(fn,{timeout:1200}):setTimeout(fn,90)
 const texture=(name,file)=>root.style.setProperty(name,'url("/taste/'+file+'")')
 const preloadIndex=()=>{
   for(const img of all('.lockup')){
     if(img.hasAttribute('src'))continue
     img.fetchPriority=constrained()?'auto':'low'
     img.src=img.dataset.src
   }
   if(!economise())texture('--room-image','film/room.webp')
 }
 const prelude=()=>dispatchEvent(new Event('taste:opening'))
 const nearby=new IntersectionObserver(entries=>{
   for(const e of entries){
     if(!e.isIntersecting||api.jumping)continue
     const el=e.target
     if(el===front)preloadIndex()
     else if(el.dataset.poster)el.poster=el.dataset.poster
     nearby.unobserve(el)
   }
 },{rootMargin:'55% 0px'})
 const observe=()=>{
   for(const v of all('video[data-poster]'))if(!v.poster)nearby.observe(v)
   if(!$('.lockup').hasAttribute('src'))nearby.observe(front)
 }
 const grain=()=>texture('--emulsion','art/emulsion.webp')
 const paper=()=>texture('--paper-stock','art/stock.png')
 const atStart=()=>!location.hash||location.hash==='#cover'
 const afterPaint=()=>{
   const restricted=constrained()
   if(atStart()&&!restricted)idle(prelude)
   if(!restricted)idle(grain)
   else if(!economise())addEventListener('scroll',()=>idle(grain),{passive:true,once:true})
   if(!economise()){
     if(!atStart()||scrollY>0)idle(paper)
     else addEventListener('scroll',()=>idle(paper),{passive:true,once:true})
   }
   // The index is the next shot. Queue it when the reader approaches it
   // or while the film plays, never ahead of the poster and fonts.
   if(!restricted&&atStart()&&!document.hidden){
     const type=$('#type')
     if(api.reduced.matches||type.ended||!type.paused||type.error)idle(preloadIndex)
     else for(const event of ['playing','error'])type.addEventListener(event,()=>idle(preloadIndex),{once:true})
   }
 }
 if(document.readyState==='complete')afterPaint()
 else addEventListener('load',afterPaint,{once:true})
 // A gesture can preempt the video's first playing event on a cold load.
 // Start the landing plate then, without waiting for media or page load.
 if(atStart()&&!api.reduced.matches)addEventListener('scroll',()=>{
   if(scrollY>0&&scrollY<=cover.offsetHeight&&!api.jumping)preloadIndex()
 },{once:true,passive:true})
 observe()
 addEventListener('taste:intent',({detail})=>{
   if(detail===front||detail===cover)preloadIndex()
   if(detail===cover)prelude()
 })
 addEventListener('taste:landed',()=>{nearby.disconnect();observe()})
 for(const link of all('.open-index,.start')){
   for(const event of ['focus','pointerenter','pointerdown'])link.addEventListener(event,preloadIndex,{once:true,passive:true})
 }
 $('iframe[data-url]').addEventListener('filmstate',e=>{
   if(e.detail==='running')preloadIndex()
 })
 $('#menu').addEventListener('toggle',preloadIndex,{once:true})
}
