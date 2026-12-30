import {stock as exposeStock,loadStock,grainTrack} from './stock.js'
import {$,all,clamp,smooth,lerp} from './motion.js'
import {at,stage,fade} from './sequence.js'
import {chapelCamera,sibylFrame} from './ceiling.js'
import {braille} from './optics.js'
import {economise,constrained} from './link.js'

function hands(api){
 const container=$('.reconsider')
 const cuts=all('.takes video')
 const btn=$('.cutting .soundless')
 let previous=0,stopped=api.reduced.matches||economise()
 function set(k){
   for(let i=0;i<cuts.length;i++){
     const active=k===i
     cuts[i].classList.toggle('silent',stopped||!active)
     cuts[i].classList.toggle('on-request',api.reduced.matches&&!stopped&&active)
     fade(cuts[i],active?1:0)
   }
   btn.setAttribute('aria-label',stopped?api.ui.resumeMotion:api.ui.pause)
   btn.classList.toggle('halted',stopped)
   previous=k
 }
 btn.onclick=()=>{stopped=!stopped;set(previous)}
 api.reduced.addEventListener('change',()=>{stopped=api.reduced.matches||economise();set(0)})
 set(0)
 api.add(container,({top,height,h,reduced,out})=>{
    if(out)return
    const f=clamp(-top/Math.max(1,height-h))
    const k=!reduced&&f>.465?1:0
    if(k!==previous)set(k)
 })
}
function church(api){
 const images=all('.vantage img')
 const field=$('.vantage'),shadow=$('.falloff'),[opening,words]=all('.spectators .statement>span')
 const caption=$('.look-at'),place=caption.firstChild.textContent
 const credits=['© Jörg Bittner Unna','Michelangelo · Web Gallery of Art','© Jörg Bittner Unna','© KatieThebeau']
 stage(api,'#others',({t,w,h,reduced})=>{
   const p=reduced?1:clamp((t-.251)/.749)
   const start=reduced?1:smooth(t,.092,.251)
   const box=sibylFrame(w,h)
   const reveal=smooth(start,.38,.99)
   field.style.clipPath='inset(0 '+((1-box.right)*(1-reveal)*100)+'% '+((1-box.bottom)*(1-reveal)*100)+'% 0)'
   const i=chapelCamera(images,w,h,p,start)
   fade(opening,reduced?1:1-smooth(t,.047,.137))
   const ready=reduced?1:smooth(p,.789,.952)
   fade(shadow,reduced?1:smooth(p,.762,.914));fade(words,ready)
   words.style.translate='0 '+(1-ready)*h*.04+'px'
   if(caption.dataset.view!==String(i)){
     caption.dataset.view=i
     caption.textContent=place+'\u2002'+credits[i]
   }
 })
}
// The intersection starts a real-time shot. The camera, exposure and type
// share a clock even when the reader stops scrolling.
function closing(api){
 const {ui,reduced}=api
 const scene=$('.colophon'),stock=$('.strike',scene),print=$('.final-print',scene)
 const credits=$('#end .after'),control=$('.strike-control',scene),rail=$('#rail')
 const wide=$('video',scene),tall=wide.cloneNode(false)
 const base=wide.dataset.base
 const cuts=[
   {film:wide,base,r:1760/2640,cx:.50118,cy:.428135,inkW:.5724,inkH:.42201},
   {film:tall,base:base+'-tall',r:2592/1200,cx:.50238,cy:.40645,inkW:.8213,inkH:.18418}
 ]
 let current,film,active=false,atEnd=false,started=false,done=false,stopped=false,broken=false
 let frame=0,watch=0,generation=0,w=0,h=0,landing=0,landX=0,landY=0
 let nearby=false
 const visible=()=>active&&!api.jumping&&!document.hidden&&!$('dialog[open]')&&!$('#cover').classList.contains('show-film')
 function phase(name,label){
   scene.dataset.phase=name
   control.setAttribute('aria-label',label)
   control.title=label
 }
 // Both negatives end on the same squared bed. The projected outline of
 // the type in the last exposure sets the crop, independently of the metal
 // and stone that are allowed to continue behind the footer.
 function compose(seconds){
   const rest=smooth(seconds,2.98,6.47)
   const {r}=current
   const flight=Math.max(w,h/r)*lerp(1.054,1,smooth(seconds,0,1.61))
   const width=lerp(flight,landing,rest)
   const x=lerp((w-flight)/2,landX,rest),y=lerp((h-flight*r)/2,landY,rest)
   at(stock,x,y,width/w)
 }
 function size(){
    // A change of aspect ratio can reflow the preceding chapters by several
    // screenfuls. Keep the end in view only if we were already at the bottom.
    const hold=atEnd&&w&&w!==scene.clientWidth&&!$('dialog[open]')
    w=scene.clientWidth;h=scene.clientHeight
    if(!w||!h)return
    if(hold)scene.scrollIntoView({block:'end',behavior:'instant'})
    const portrait=w<=h
    const cut=cuts[+portrait]
    const swap=cut!==current
    let position=0
    if(swap){
      position=film?.currentTime||0
      if(film){interrupt();current.clear?.()}
      current=cut
      film=cut.film
      if(stock.firstElementChild!==film)stock.firstElementChild.replaceWith(film)
      stock.dataset.orientation=portrait?'portrait':'landscape'
      film.dataset.url=cut.base+'.mp4'
      if(nearby||started)stills()
      broken=!!film.error;control.hidden=broken
    }
    const top=rail.offsetHeight,foot=credits.offsetTop
    scene.style.setProperty('--credits',Math.max(0,h-foot)+'px')
    const {r,cx,cy,inkW,inkH}=cut
    const lowerMargin=clamp(foot-top-w*r*inkH-26,0,Math.min(32,h*.035))
    const safeY=portrait&&!control.hidden?control.offsetTop-12:foot-lowerMargin
    const safeW=portrait?w*.89:control.hidden?w*.878:Math.min(w*.878,2*(control.offsetLeft-18)-w)
    const safeH=Math.max(1,safeY-top)
    const target=Math.min(safeW/inkW,safeH*.916/(inkH*r))
    landing=Math.max(w,target,Math.min(w*.923/inkW,h/r))
    landX=clamp(w/2-landing*cx,w-landing,0)
    const center=(top+safeY)/2
    landY=clamp(center-landing*r*cy,Math.min(0,foot-landing*r),0)
    compose(done?8:swap?position:film.currentTime)
    if(swap&&started&&!done){
      if(broken)return finish()
      if(visible()&&!stopped)play(false,position)
      else{
        load()
        film.currentTime=position
      }
    }
 }
 function follow(){
    frame=0
    if(done||film.paused)return
    compose(film.currentTime)
    if(film.currentTime<6.47)frame=requestAnimationFrame(follow)
    else compose(8)
 }
 function interrupt(){
   generation++
   clearTimeout(watch);cancelAnimationFrame(frame);frame=0
   if(!film.paused)film.pause()
 }
 function stills(){
   const poster=current.base+'-start.webp',end=current.base+'-end.webp'
   if(!reduced.matches&&!done&&film.getAttribute('poster')!==poster)film.poster=poster
   if(print.getAttribute('src')!==end)print.src=end
   print.loading='eager'
 }
 function finish(){
   interrupt();current.clear?.();done=true;stopped=false
   if(nearby||active||started)stills()
   compose(8);phase('printed',ui.playEnding)
 }
 function load(){
   stills()
   if(!broken)return loadStock(film)
 }
 async function play(reset=false,position=0){
   if(broken)return
   const prepare=load()
   if(reset||!started)film.currentTime=0
   done=stopped=false;started=true
   const attempt=++generation
   clearTimeout(watch)
   compose(position||film.currentTime);phase('rolling',ui.pause)

   try{
      if(prepare)await prepare
      if(generation!==attempt||broken)return
      if(position)film.currentTime=position
      watchProgress()
      await film.play()
      if(generation!==attempt)return
      clearTimeout(watch)
      if(!frame)follow()
   }catch(error){
      if(attempt!==generation)return
      if(error?.name==='NotAllowedError'){
         interrupt();started=false;stopped=true
         compose(0);phase('ready',ui.playEnding)
      }else finish()
   }
 }
 // A stalled range and a slow but advancing transfer are different.
 // The fallback still exposes the replay control.
 function watchProgress(){
   clearTimeout(watch)
   const attempt=generation
   watch=setTimeout(()=>{if(attempt===generation&&visible())finish()},15000)
 }
 function check(){
   if(done||stopped||broken)return
   if(!visible()){if(started)interrupt();return}
   if(!started||film.paused)play()
 }
 for(const cut of cuts){
   const v=cut.film
   cut.clear=exposeStock(v)
   grainTrack(v,scene)
   for(const name of ['waiting','progress'])v.addEventListener(name,()=>{
     if(v===film&&visible()&&started&&!done&&!stopped&&v.readyState<3)watchProgress()
   })
   v.addEventListener('playing',()=>{if(v===film)clearTimeout(watch)})
   v.addEventListener('ended',()=>{if(v===film)finish()})
   v.addEventListener('error',()=>{
     if(v!==film)return
     broken=true;control.hidden=true;finish()
   })
 }
 const resize=new ResizeObserver(size)
 for(const el of [scene,control,credits,rail])resize.observe(el)
 size()
 function warm(){
   nearby=true
   // On a limited link the final print is immediately readable. The
   // existing replay button can always request the full-resolution take.
   if(!started&&!done&&constrained())return finish()
   stills()
   if(!reduced.matches&&!done&&!constrained())load()
 }
 const near=new IntersectionObserver(entries=>{
   if(entries.at(-1).isIntersecting&&!api.jumping)warm()
 },{rootMargin:Math.round(innerHeight*2)+'px 0px'})
 near.observe(scene)
 addEventListener('taste:intent',e=>{
   if(e.detail?.id==='end'||e.detail?.id==='last')warm()
   if(api.jumping)check()
 })
 addEventListener('taste:landed',()=>{
   const rect=scene.getBoundingClientRect()
   if(rect.top<innerHeight*3&&rect.bottom>=0)warm()
   if(rect.top>=innerHeight||rect.bottom<=0)active=false
   check()
 })
 const observer=new IntersectionObserver(entries=>{
   const e=entries.at(-1)
   atEnd=e.isIntersecting&&Math.abs(e.boundingClientRect.bottom-innerHeight)<4
   active=e.intersectionRect.height>=(started?.16:.89)*Math.min(innerHeight,e.boundingClientRect.height)
   if(active&&!nearby&&!api.jumping)warm()
   check()
 },{threshold:[0,.16,.45,.6,.72,.8,.89,.95,.998,1]})
 observer.observe(scene)
 control.onclick=()=>{
   if(done)play(true)
   else if(!started||stopped)play()
   else{stopped=true;interrupt();phase('paused',ui.resumeMotion)}
 }
 const overlays=new MutationObserver(check)
 for(const modal of all('dialog'))overlays.observe(modal,{attributes:true,attributeFilter:['open']})
 overlays.observe($('#cover'),{attributes:true,attributeFilter:['class']})
 document.addEventListener('visibilitychange',check)
 addEventListener('pagehide',interrupt);addEventListener('pageshow',check)
 reduced.addEventListener('change',()=>{if(reduced.matches)finish()})
 if(reduced.matches||economise())finish()
}
export function lastChapter(api){
 braille(api);hands(api);church(api);closing(api)
}
