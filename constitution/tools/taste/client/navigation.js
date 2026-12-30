import {passage} from './passage.js'
import {indexKeys} from './sorts.js'
const $=(q,el=document)=>el.querySelector(q)
const all=(q,el=document)=>Array.from(el.querySelectorAll(q))
const clamp=t=>Math.max(0,Math.min(1,t))
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2
const goTo=(el)=>scrollY+el.getBoundingClientRect().top
// A fractional chapter edge can leave a sliver of the previous scene in WebKit.
const landing=el=>Math.ceil(goTo(el))

export function navigation(api){
 const {ui,reduced}=api
 const rail=$('#rail'),cover=$('#cover'),frame=$('iframe',cover)
 const menu=$('#menu'),credits=$('#credits'),skip=$('.skip'),page=$('.cover-page')
 const openIndex=$('.open-index'),contents=$('#contents'),toc=$('.toc')
 toc.inert=!reduced.matches
 const stops=all('[id][data-step]')
 const targets=()=>stops.filter(s=>s.getClientRects().length)
 const byId=id=>{
   const marker=document.getElementById(id)
   if(marker?.classList.contains('stop')&&!marker.getClientRects().length){
     return $('.command[data-folio="'+(Number(id.slice(4))-1)+'"]')||$('#method')
   }
   return marker
 }
 const film=()=>frame.contentWindow?.prelude
 let prev=scrollY,origin=prev,direction=1,jumpFrame=0,stepping=false,waiting=false,mustPlay=false
 let finishJump=null
 api.jumping=false
 function header(){
  const y=Math.max(0,scrollY),change=y-prev
  if(direction*change<0){direction=-direction;origin=prev}
  const active=y>Math.max(20,innerHeight*.085)
  const dark=cover.classList.contains('show-film')
  // The contents are pinned during the camera move, in flow with reduced motion.
  // Their URL may stay put long after the reader has scrolled into chapter I.
  const index=(reduced.matches?toc:contents).getBoundingClientRect()
  const readingIndex=index.top<innerHeight*(reduced.matches ? .5 : .18)&&index.bottom>innerHeight*.45
  if(openIndex.hidden!==readingIndex)openIndex.hidden=readingIndex
  rail.classList.toggle('active',active)
  // The five method choices move the document as a playhead. Keep the
  // rail in its existing position until the reader scrolls again.
  if(stepping||api.draggingType)origin=y
  else if(!active||jumpFrame||y>=document.documentElement.scrollHeight-innerHeight-5)rail.classList.remove('under')
  else if(Math.abs(y-origin)>25)rail.classList.toggle('under',direction>0)
  if(dark&&y>innerHeight*.45){arrive();return}
  prev=y
  rail.style.setProperty('--read',clamp(y/Math.max(1,document.documentElement.scrollHeight-innerHeight)).toFixed(5))
 }
 const watch=()=>{if(!waiting){waiting=true;requestAnimationFrame(()=>{waiting=false;header()})}}
 addEventListener('scroll',watch,{passive:true})
 addEventListener('resize',watch)
 reduced.addEventListener('change',watch)
 function cancel(e){
   // Safari can deliver wheel after the in-flight frame has already
   // painted over that scroll. Honor an intentional vertical reversal.
   if(stepping&&e?.type==='wheel'&&!e.ctrlKey&&Math.abs(e.deltaY)>Math.max(Math.abs(e.deltaX),25)){
     rail.classList.toggle('under',e.deltaY>0)
   }
   cancelAnimationFrame(jumpFrame);jumpFrame=0;finishJump=null
   stepping=false
   document.documentElement.classList.remove('travelling')
   if(api.jumping){
     api.jumping=false
     api.recalc()
     dispatchEvent(new Event('taste:landed'))
   }
 }
 for(const t of ['wheel','pointerdown','touchstart','keydown'])addEventListener(t,cancel,{passive:true,capture:true})
 reduced.addEventListener('change',()=>{
   if(!reduced.matches||!finishJump)return
   // WebKit releases the pinned chapters in two passes. Resolve the
   // landing after the new flow is measured, before moving keyboard focus.
   cancelAnimationFrame(jumpFrame)
   jumpFrame=requestAnimationFrame(()=>{
     jumpFrame=requestAnimationFrame(()=>finishJump?.())
   })
 })
 function jump(el,keep=true,instant=false,returnFocus=null){
   if(!el)return
   cancel()
   const withinMethod=!!returnFocus?.hasAttribute('data-choice')
   stepping=withinMethod
   if(menu.open)menu.close()
   if(el!==cover&&cover.classList.contains('show-film'))hideFilm()
   const from=scrollY,d=goTo(el)-from
   if(el===cover&&from>=goTo($('#contents'))-1)api.projection.rewind()
   if(keep&&el.id&&location.hash!=='#'+el.id)history.pushState(null,'',location.pathname+location.search+(el===cover?'':'#'+el.id))
   const ms=reduced.matches||instant?0:el.id==='contents'&&from<=8?1640:Math.min(1260,540+Math.sqrt(Math.abs(d))*6)
   api.jumping=!!ms&&!withinMethod&&Math.abs(d)>innerHeight*1.2&&!(el===contents&&from<=8)
   dispatchEvent(new CustomEvent('taste:intent',{detail:el}))
   const t=performance.now()
   document.documentElement.classList.add('travelling')
   const advance=now=>{
     const p=ms?clamp((now-t)/ms):1
     const target=withinMethod&&reduced.matches?byId(el.id):el
     const end=Math.min(document.documentElement.scrollHeight-innerHeight,landing(target))
     const motion=el.id==='contents'&&from<=8?p*p*(3-2*p):ease(p)
     scrollTo(0,from+(end-from)*motion)
     // A passive wheel handler can run after the native scroll. Remember
     // our own last position so the first user delta is never swallowed.
     if(withinMethod)origin=prev=scrollY
     if(p<1){jumpFrame=requestAnimationFrame(advance);return}
     cancel()
     const index=el.id==='contents'
     if(index)api.projection.arrive()
     const focused=returnFocus||(index?$('.toc .list'):el.hasAttribute('tabindex')?el:el.querySelector('h2,h3,[data-focus]')||el)
     if(!focused.hasAttribute('tabindex'))focused.tabIndex=-1
     focused.focus({preventScroll:true})
     if(!withinMethod)rail.classList.toggle('under',el!==cover&&!index)
     origin=prev=scrollY
     watch()
   }
   if(ms){finishJump=()=>advance(t+ms+1);jumpFrame=requestAnimationFrame(advance)}
   else advance(t)
 }
 document.addEventListener('click',e=>{
   if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button)return
   const dest=e.target.closest('a[href^="#"]')
   if(dest){const el=byId(dest.hash.slice(1));if(el){e.preventDefault();jump(el,true,false,dest.hasAttribute("data-choice")?dest:null)}}
   const lang=e.target.closest('[data-locale]')
   if(lang){
    // Remember an explicit switch only. This preference never applies to the main essay.
    const secure=location.protocol==='https:'?'; Secure':''
    try{document.cookie='taste-lang='+encodeURIComponent(lang.dataset.locale)+'; Path=/taste; Max-Age=31536000; SameSite=Lax'+secure}catch{}
    const campaign=new URLSearchParams()
    for(const [key,value] of new URLSearchParams(location.search)){
      if(/^utm_/i.test(key))campaign.append(key,value)
    }
    lang.search=campaign.toString()
    const available=targets()
    // A chapter and its first scene can start at the same pixel. Keep an
    // explicit chapter link until the reader actually moves away from it.
    const anchor=available.find(c=>c.id===location.hash.slice(1)&&Math.abs(c.getBoundingClientRect().top)<1)
    const current=anchor||available.filter(c=>c.getBoundingClientRect().top<innerHeight*.34).at(-1)
    const near=current?.id
    if(!near||near==='cover'){lang.hash='';return}
    lang.hash='#'+near
    const next=available[available.indexOf(current)+1]
    const span=(next?goTo(next):document.documentElement.scrollHeight)-goTo(current)
    // Do not accumulate subpixel rounding errors across language changes.
    const offset=scrollY-goTo(current)
    const ratio=Math.abs(offset)<1?0:offset/Math.max(1,span)
    try{sessionStorage.setItem('taste/continuation',JSON.stringify({lang:lang.dataset.locale,near,ratio,time:Date.now()}))}catch{}
   }
 })
 const jumpFromURL=()=>{
   const here=byId(location.hash.slice(1))
   if(!here)return watch()
   let carry
   try{carry=JSON.parse(sessionStorage.getItem('taste/continuation'));sessionStorage.removeItem('taste/continuation')}catch{}
   if(carry&&carry.lang===ui.lang&&carry.near===here.id&&Date.now()-carry.time<9000){
     const available=targets()
     const next=available[available.indexOf(here)+1],end=next?goTo(next):document.documentElement.scrollHeight
     const start=goTo(here)
     scrollTo(0,carry.ratio===0?landing(here):Math.round(start+carry.ratio*Math.max(end-start,0)))
   }else if(!performance.getEntriesByType('navigation').some(x=>x.type==='back_forward'))scrollTo(0,landing(here))
   prev=origin=scrollY
   if(here.id==='contents'&&Math.abs(here.getBoundingClientRect().top)<2)rail.classList.remove('under')
   watch()
 }
 document.fonts.ready.then(()=>requestAnimationFrame(jumpFromURL))
 addEventListener('popstate',()=>{cancel();watch()})
 function present(dialog,source){
   source.focus({preventScroll:true})
   dialog.showModal()
   dialog.addEventListener('close',()=>{
     requestAnimationFrame(()=>{
       const focus=document.activeElement
       if(!jumpFrame&&!document.querySelector('dialog[open]')&&(!focus||focus===document.body||dialog.contains(focus)))
         source.focus({preventScroll:true})
     })
   },{once:true})
 }
 openIndex.onclick=()=>present(menu,openIndex)
 $('.close-index').onclick=()=>menu.close()
 $('#sources').onclick=()=>present(credits,$('#sources'))
 $('.close-credit').onclick=()=>credits.close()
 for(const d of all('dialog'))d.addEventListener('click',e=>{
   if(e.target!==d)return
   const rect=d.getBoundingClientRect()
   if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)d.close()
 })
 indexKeys(menu,toc,reduced)
 const lens=passage(api,cover,frame,arrive)
 let previousButton=null,returnTo=null
 const behind=[page,rail,$('main'),$('#end')]
 const cueFilm=()=>{
   if(!frame.hasAttribute('src'))frame.src=frame.dataset.url
 }
 for(const b of all('[data-play]'))for(const name of ['focus','pointerenter','pointerdown'])
   b.addEventListener(name,cueFilm,{passive:true,once:true})
 addEventListener('taste:opening',cueFilm,{once:true})
 function hideFilm(){
  mustPlay=false
  previousButton?.removeAttribute('aria-busy')
  cover.classList.remove('show-film')
  lens.stop()
  if(film()?.state==='running')film().pause()
  if(document.activeElement===frame)frame.blur()
  frame.tabIndex=-1;frame.setAttribute('aria-hidden','true')
  rail.classList.remove('screening')
  for(const part of behind)part.inert=false
 }
 frame.addEventListener('filmstate',e=>{
  if(e.detail!=='ended'||!cover.classList.contains('show-film'))return
  const button=$('.rewatch')
  button.lastChild.textContent=' '+ui.replay
  button.classList.add('viewed')
 })
 function arrive(){
  if(!cover.classList.contains('show-film'))return
  hideFilm()
  jump($('#contents'),true,true)
 }
 function dismiss(){
   const replay=previousButton?.classList.contains('rewatch')
   hideFilm()
   if(returnTo){
     // A replay from the final line is a detour. Escape returns to the
     // exact line, even if the viewport changed during the film.
     const top=goTo(previousButton)-returnTo.offset*innerHeight
     scrollTo(0,top)
     origin=prev=scrollY
     rail.classList.toggle('under',returnTo.under)
     returnTo=null
     api.recalc();watch()
   }else if(replay){
     jump($('#contents'),false,true)
   }
   requestAnimationFrame(()=>previousButton?.focus({preventScroll:true}))
 }
 function start(e){
  if(e?.currentTarget){
    previousButton=e.currentTarget
    returnTo=previousButton.closest('#last')?{
      offset:previousButton.getBoundingClientRect().top/innerHeight,
      under:rail.classList.contains('under')
    }:null
  }
  cancel();cueFilm()
  if(!film()){mustPlay=true;previousButton?.setAttribute('aria-busy','true');return}
  mustPlay=false;previousButton?.removeAttribute('aria-busy')
  if(menu.open)menu.close()
  scrollTo(0,0)
  if(!returnTo&&!previousButton?.classList.contains('rewatch'))history.replaceState(null,'',location.pathname+location.search)
  cover.classList.add('show-film')
  rail.classList.add('screening')
  frame.tabIndex=0;frame.removeAttribute('aria-hidden')
  $('#notice').textContent=''
  for(const part of behind)part.inert=true
  skip.focus({preventScroll:true})
  film().play(0)
 }
 frame.addEventListener('filmerror',()=>{$('#notice').textContent=ui.mediaError})
 const ready=()=>{
   if(mustPlay){
     const rect=previousButton?.getBoundingClientRect()
     if(rect?.bottom>0&&rect.top<innerHeight)start()
     else{mustPlay=false;previousButton?.removeAttribute('aria-busy')}
   }
   const body=frame.contentDocument
   if(!body||body._book)return
   body._book=true
   body.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&cover.classList.contains('show-film')){e.stopPropagation();e.preventDefault();dismiss()}
   },true)
 }
 frame.addEventListener('filmready',ready)
 if(frame.tasteStart){
   const el=frame.tasteStart
   delete frame.tasteStart
   el.removeAttribute('aria-busy')
   if(el.getBoundingClientRect().bottom>0)start({currentTarget:el})
 }
 if(film())ready()
 skip.onclick=arrive
 addEventListener('keydown',e=>{
   if(mustPlay&&e.key==='Escape'){mustPlay=false;previousButton?.removeAttribute('aria-busy')}
   if(cover.classList.contains('show-film')&&e.key==='Escape'&&!document.querySelector('dialog[open]'))dismiss()
 })
 addEventListener('pagehide',()=>{if(cover.classList.contains('show-film'))hideFilm()})
 all('[data-play]').forEach(b=>b.addEventListener('click',start))
 const share=$('#share')
 const original=share.innerHTML
 share.addEventListener('click',async()=>{
   const url='https://constitution.design/taste?lang=auto'
   try{
     if(navigator.share)await navigator.share({title:ui.title,url})
     else{await navigator.clipboard.writeText(url);share.textContent=ui.shared;setTimeout(()=>share.innerHTML=original,1900)}
   }catch(e){if(e.name!=='AbortError')window.prompt(ui.share,url)}
 })
 watch()
 return jump
}
