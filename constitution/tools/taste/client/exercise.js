import {$,all,clamp,smooth} from './motion.js'
import {createBallot} from './ballot.js'
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const sheet=(w,lazy=false)=>`<img class="${w.kind}" ${lazy?'loading="lazy" ':''}decoding="async" src="/taste/works/${w.file}" alt="${safe(w.name)}" draggable="false">`
const desc=w=>`<a class="imprint" href="${w.url}" target="_blank" rel="noopener noreferrer">${safe(w.name)} · ${w.year}</a>`

// A discrete ruler. A value is committed only on pointer-up, never on scroll.
// The elastic wire is a quadratic segment in local CSS pixels, also used by
// the deliberately biased Cybertruck counterexample.
export function ruler(root,ui,reduced,{change,done,initial=null,locked=false,label=ui.quality}={}){
 let value=initial,selected=initial,drag=null,raf=0,over=0,bend=0,position=(initial??2)/4
 root.innerHTML=`<output class="rating-label" aria-hidden="true"></output>
   <div class="wire" role="slider" aria-label="${safe(label)}" tabindex="0" aria-valuemin="1" aria-valuemax="5">
    <svg aria-hidden="true" preserveAspectRatio="none"><path class="r-base"/><path class="r-full"/></svg>
    <div class="ticks" aria-hidden="true">${ui.levels.map((l,i)=>`<i style="left:${i*25}%" title="${l}"></i>`).join('')}</div>
    <span class="handle"></span>
   </div><div class="ends"><span>${ui.levels[0]}</span><span>${ui.levels.at(-1)}</span></div>`
 const wire=$('.wire',root),labelEl=$('output',root),knob=$('.handle',root),svg=$('svg',root)
 const base=$('.r-base',svg),fill=$('.r-full',svg)
 function annotate(s){
    labelEl.textContent=s===null?'':ui.levels[s]
    wire.setAttribute('aria-valuenow',(s??2)+1)
    wire.setAttribute('aria-valuetext',s===null?ui.empty:ui.levels[s])
    root.classList.toggle('none',s===null)
 }
 function paint(p,y=0){
   position=p;bend=y
   const w=wire.clientWidth
   if(!w)return
   const x=w*p
   svg.setAttribute('viewBox',`0 0 ${w} 70`)
   const part=`M0,35 C${x*.4},35 ${x*.68},${35+y} ${x},${35+y}`
   fill.setAttribute('d',part)
   base.setAttribute('d',part+` C${x+(w-x)*.32},${35+y} ${x+(w-x)*.6},35 ${w},35`)
   knob.style.left=p*100+'%';knob.style.top=`calc(50% + ${y}px)`
   all('i',wire).forEach((t,i)=>{
     const k=y?Math.max(0,1-(Math.abs(i/4-p)/Math.max(.001,i/4<p?p:1-p))):0
     t.style.transform=`translate(-50%,calc(-50% + ${y*smooth(k)}px))`
     t.classList.toggle('behind',i/4<p)
   })
 }
 function settle(to,elastic=false){
    cancelAnimationFrame(raf)
    const start=performance.now(),x0=position,y0=bend
    const run=now=>{
      const s=reduced.matches?1:clamp((now-start)/(elastic?780:320))
      const weight=s===1?0:Math.exp(-s*(elastic?6.9:6))*(Math.cos(s*(elastic?14:7))+.4*Math.sin(s*(elastic?14:7)))
      paint(to+(x0-to)*weight,y0*weight)
      if(s<1)raf=requestAnimationFrame(run)
    }
    raf=requestAnimationFrame(run)
 }
 const resize=new ResizeObserver(()=>paint(position,bend));resize.observe(wire)
 function set(s,elastic=false){
    value=selected=s
    annotate(s);settle((s??2)*.25,elastic);change?.(s)
 }
 function confirm(s){
    set(s)
    if(done?.(s))set(0,true)
 }
 function move(e){
   const box=wire.getBoundingClientRect()
   const raw=(e.clientX-box.x)/box.width
   const p=clamp(raw)+Math.tanh((raw-clamp(raw))*4)*.032
   const y=reduced.matches?0:Math.tanh((e.clientY-box.y-35)*.042)*15
   cancelAnimationFrame(raf);paint(p,y)
   const which=clamp(Math.round(p*4),0,4)
   if(which!==value){value=which;annotate(which)}
 }
 wire.onpointerdown=e=>{
   if(locked||!e.isPrimary||e.button)return
   drag=e.pointerId;wire.setPointerCapture(drag);wire.focus({preventScroll:true})
   root.classList.add('pulling');move(e)
 }
 wire.onpointermove=e=>{if(e.pointerId===drag)move(e)}
 function finish(e){
    if(drag!==e.pointerId)return
    drag=null;root.classList.remove('pulling')
    if(e.type==='pointerup'){move(e);confirm(value)}
    else set(selected)
 }
 wire.onpointerup=wire.onpointercancel=wire.onlostpointercapture=finish
 wire.onkeydown=e=>{
   if(locked||e.altKey||e.metaKey||e.ctrlKey)return
   const step=e.shiftKey?2:1
   const inc={ArrowUp:step,ArrowRight:step,ArrowDown:-step,ArrowLeft:-step,PageUp:2,PageDown:-2}[e.key]
   const k=e.key==='Home'?0:e.key==='End'?4:inc?clamp((selected??2)+inc,0,4):['Enter',' '].includes(e.key)?selected??2:null
   if(k!==null){e.preventDefault();confirm(k)}
 }
 function lock(isLocked=true){
    locked=isLocked;wire.setAttribute('aria-disabled',String(locked))
    wire.tabIndex=locked?-1:0;root.classList.toggle('locked',locked)
 }
 annotate(initial);paint(position);lock(locked)
 return {set,lock,destroy(){resize.disconnect();cancelAnimationFrame(raf)},get value(){return selected}}
}
export function exercise({ui,works,reduced,add,jump}){
 const host=$('#game'),box=$('#desk'),intro=$('.trial'),fan=$('.handful')
 const main=$('.assessment'),end=$('.distribution'),begin=$('[data-begin]')
 const announcer=$('#vote-info'),ballot=createBallot(works)
 const lookup=id=>works.find(w=>w.id===id)
 let state=ballot.snapshot(),control,busy=false,round=[],featured=null
 reduced.addEventListener('change',()=>{
   if(reduced.matches)for(const effect of box.getAnimations({subtree:true})){
     if(effect.effect?.target?.matches('.assessment,.distribution,.current-sheet'))effect.finish()
   }
 })
 function preview(){
   round=state.round.map(lookup)
   const cards=state.offer.map((id,i)=>{
     const w=lookup(id),voted=Object.hasOwn(state.votes,id)
     const action=voted?(state.complete?ui.results:ui.resume):ui.start
     return `<button type="button" class="plate" data-work="${safe(id)}" style="--n:${i-2}"
       aria-label="${safe(action+' · '+w.name)}">${sheet(w,true)}</button>`
   }).join('')
   fan.innerHTML=cards
   begin.textContent=state.complete?ui.results:state.started?ui.resume:ui.start
 }
 fan.addEventListener('click',e=>{
   const card=e.target.closest('[data-work]')
   if(!card||busy||intro.hidden)return
   const id=card.dataset.work
   state=ballot.pick(id)
   round=state.round.map(lookup)
   featured=state.complete?id:null
   start()
 })
 function start(){
   show()
   // Recover a first vote whose confirmation was lost, only on entering the game.
   if(ballot.returning||Object.keys(state.votes).length)refresh()
 }
 function stillHere(el){
   if(el!==document.activeElement||document.documentElement.classList.contains('travelling'))return false
   const r=el.getBoundingClientRect()
   return r.top<innerHeight&&r.bottom>0
 }
 function align(){
   const r=host.getBoundingClientRect()
   // On a direct visit the heading bar can still cover the artwork.
   const rail=$('#rail.active:not(.under)')
   const covered=rail&&!main.hidden&&$('.current-sheet',main).getBoundingClientRect().top<rail.getBoundingClientRect().bottom
   if(covered||r.top< -15||r.bottom>innerHeight+30||r.top>30)jump(host,false,true)
 }
 function unveil(mode,focus){
   const entering=box.dataset.mode!==mode
   box.dataset.mode=mode
   intro.hidden=true;main.hidden=mode!=='play';end.hidden=mode!=='results'
   const panel=mode==='play'?main:end
   if(!reduced.matches){
    const media=$('.current-sheet',panel)
    if(media)media.animate([{transform:'translateY(4.6%) scale(1.08)',opacity:0},{transform:'none',opacity:1}],{duration:510,easing:'cubic-bezier(.17,.82,.25,1)'})
    if(entering)panel.animate([{opacity:.47},{opacity:1}],{duration:320,easing:'ease-out'})
   }
   if(focus){
     align()
     focus.focus({preventScroll:true})
   }
 }
 const read=`<a href="#ii" class="simple">${ui.read}</a>`
 function ratings(w){
   return `<span class="own-vote">${ui.personal} · <strong>${ui.levels[state.votes[w.id]]}</strong></span>`
 }
 const formatPercent=value=>value.toLocaleString(document.documentElement.lang)+'%'
 function agreement(w){
   const row=state.percentages[w.id]
   const match=row.some(Boolean)?row[state.votes[w.id]]:null
   return match===null?'':ui.match.replace('{percent}',formatPercent(match))
 }
 function previous(w){
   if(!w)return ''
   const match=agreement(w)
   return `<div class="last-vote">
     <div class="result-thumbnail" aria-hidden="true">${sheet(w)}</div>
     <div><span class="last-title">${safe(w.name)}</span> ${ratings(w)}${match?` <span class="agreement">${match}</span>`:''}</div>
   </div>`
 }
 function stats(w){
   const mine=state.votes[w.id],tally=state.percentages[w.id],match=agreement(w)
   const graph=tally.some(Boolean)?`<div class="histogram">${ui.levels.map((name,j)=>{
     const value=tally[j]
     return `<div class="stat ${j===mine?'self':''}"><i style="--v:${value}%"></i>
       <span><span class="sr">${name} · </span>${formatPercent(value)}</span></div>`
   }).join('')}</div>`:''
   return `<div class="result-work">
    <div class="result-thumbnail" aria-hidden="true">${sheet(w)}</div>
    <div class="result-title">${desc(w)}${ratings(w)}${match?`<span class="agreement">${match}</span>`:''}</div>
    ${graph}
   </div>`
 }
 function summary(focus){
   main.replaceChildren()
   const rows=[...round].reverse()
   const first=rows.findIndex(w=>w.id===featured)
   if(first>0)rows.unshift(...rows.splice(first,1))
   const publicVotes=round.some(w=>state.percentages[w.id].some(Boolean))
   end.classList.toggle('personal-only',!publicVotes)
   end.innerHTML=`<div class="section-total" tabindex="-1"><h4>${ui.own}</h4>${publicVotes?`<p>${ui.public}</p>`:''}</div>
   ${publicVotes?`<div class="scales" aria-hidden="true">${ui.levels.map(l=>`<span>${l}</span>`).join('')}</div>`:''}
   ${rows.map(stats).join('')}
   <div class="begin">${state.more?`<button class="cta" data-more>${ui.more}</button>`:''}${read}</div>`
   if(state.more)$('[data-more]',end).onclick=()=>{
     state=ballot.more()
     preview();show()
   }
   unveil('results',focus&&$('.section-total',end))
   // Continue straight from the last piece. Its match is the first visible
   // result, including on phones where the remaining rows are below the fold.
   announcer.textContent=focus?$('.result-title',end).innerText:''
 }
 function show(focus=true){
   control?.destroy()
   if(state.complete){summary(focus);return}
   end.replaceChildren()
   const i=state.index,w=round[i],id=w.id
   const title=`${ui.piece} ${i+1} / ${round.length}`
   main.innerHTML=`<div class="easel">
   <div class="current-sheet">${sheet(w)}</div>
   ${desc(w)}
   </div>
   <div class="ballot">
   <div class="piece-position">${title}<div class="piece-tabs" aria-hidden="true">${round.map((x,j)=>`<b class="${j===i?'now':j<i?'voted':''}"></b>`).join('')}</div></div>
   <h4 tabindex="-1">${ui.question} ${ui.quality}</h4>
   <div class="meter"></div>
   <div class="feedback">${previous(round[i-1])}</div>
   <div class="buttons"><button class="cta" data-confirm disabled>${ui.rate}</button>${read}</div>
   <p class="vote-error" role="alert"></p>
   </div>`
   const vote=$('[data-confirm]',main),error=$('.vote-error',main)
   control=ruler($('.meter',main),ui,reduced,{change(v){vote.disabled=v===null||busy},label:ui.question+' '+ui.quality})
   vote.onclick=async()=>{
     if(control.value===null||busy)return
     // Keep keyboard focus during the request. A disabled button would blur to body.
     busy=true;vote.focus({preventScroll:true});control.lock()
     vote.setAttribute('aria-disabled','true')
     vote.setAttribute('aria-busy','true')
     error.textContent=''
     announcer.textContent=ui.pending
     try{
       state=await ballot.vote(id,control.value)
     }catch{
       announcer.textContent=''
       vote.textContent=ui.retry
       error.textContent=ui.offline
       control.lock(false)
       return
     }finally{
       busy=false
       vote.removeAttribute('aria-disabled')
       vote.removeAttribute('aria-busy')
     }
     show(stillHere(vote))
   }
   unveil('play',focus&&$('h4',main))
   announcer.textContent=focus?[title,w.name,$('.feedback',main).innerText].filter(Boolean).join(' · '):''
 }
 preview()
 begin.onclick=()=>{state=ballot.snapshot();start()}
 async function refresh(){
   const retry=$('[data-refresh]',end)
   if(retry){
     if(retry.hasAttribute('aria-busy'))return
     retry.setAttribute('aria-busy','true')
   }
   let s
   try{s=await ballot.sync()}catch{
     // During play the next rating also syncs the ballot. A finished hand
     // can refresh its cached estimates without casting another vote.
     if(!state.complete)return
     if(!retry){
       $('.begin',end).insertAdjacentHTML('beforebegin',`<p class="vote-error"><span role="alert"></span> <button type="button" class="simple" data-refresh>${ui.retry}</button></p>`)
       $('[data-refresh]',end).onclick=refresh
     }
     $('.vote-error span',end).textContent=ui.offline
     return
   }finally{retry?.removeAttribute('aria-busy')}
   if(!s||busy)return
   const changed=s.complete!==state.complete||s.round[s.index]!==state.round[state.index]
   state=s
   round=state.round.map(lookup)
   // A delayed initial sync can restore a confirmed vote after play began.
   const active=document.activeElement
   if(changed)show(host.contains(active)&&stillHere(active))
   else if(state.complete){
     // Refresh the estimates without returning a reader to the first row.
     const targets='.section-total,a,[data-more]'
     const position=all(targets,end).indexOf(active)
     const restore=retry&&stillHere(retry)
     summary(false)
     const target=restore?$('.begin button,.begin a',end):all(targets,end)[position]
     target?.focus({preventScroll:true})
   }else $('.feedback',main).innerHTML=previous(round[state.index-1])
 }
 add('#game',({turn,reduced})=>{
   const t=reduced?1:smooth(turn,.19,.77)
   fan.style.setProperty('--deal',String(.22+.78*t))
   fan.style.setProperty('--hand',String(1-t))
 })
 return ballot
}
