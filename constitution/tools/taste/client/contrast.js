import {$,all,smooth,lerp,clamp,ramp,override} from './motion.js'
import {stage,lens,at,logMix,fade} from './sequence.js'
import {ruler} from './exercise.js'
import {economise} from './link.js'

function motors({ui,reduced}){
 const film=$('.footage video'),button=$('.footage .soundless')
 function pause(off){
    film.classList.toggle('silent',off)
    film.classList.toggle('on-request',!off&&reduced.matches)
    button.setAttribute('aria-label',off?ui.resumeMotion:ui.pause)
 }
 const reset=()=>pause(reduced.matches||economise())
 button.onclick=()=>pause(!film.classList.contains('silent'))
 reduced.addEventListener('change',reset);reset()
}
function proofread(api){
 const shot=$('.footage video'),titles=$('.proof-heading'),paper=$('#kerning .pin')
 const controls=$('.footage .roll-label')
 stage(api,'.proofread',({t,reduced})=>{
   const txt=1-smooth(t,.02,.386)
   fade(titles,reduced?1:txt)
   const rise=reduced?0:smooth(t,.12,1)
   shot.style.transform='scale('+logMix(1.02,2.42,rise)+')'
   fade(controls,reduced?1:1-smooth(t,.21,.33))
   controls.inert=!reduced&&t>.30
 })
 const lettering=$('.word'),control=$('.space-control input'),pair=$('.pair'),text=$('.kerning-words')
 const marks=all('.birome path'),status=$('#kerning-result')
 const entrance=$('.proofread')
 const adjust=override(control,api.draw)
 const nib=$('.ink-nib'),loop=marks[0],arc=loop.getTotalLength()
 let right=false
 function spacing(v,t,reduced){
   const value=Math.round(100*v)
   if(Number(control.value)!==value)control.value=value
   // The available travel ends at the optimum optical interval, leaving
   // enough space to distinguish rn but keeping the pair together.
   lettering.style.setProperty('--rn',lerp(-.069,.033,v)+'em')
   const correction=adjust.choice>=.83&&v>=.83
   if(correction)lettering.style.setProperty('--checked',adjust.weight)
   if(right!==correction){
     right=correction
     lettering.classList.toggle('correct',right)
     status.textContent=right?api.ui.correctSpace:''
   }
   // The orange stop takes up the remaining white between the two stems.
   // As it gets squeezed out, its centre becomes the tip of the pen.
   const auto=reduced?0:1-adjust.weight
   const proof=lerp(1-smooth(v,.22,.685),smooth(t,.255,.538),auto)
   const drawn=smooth(proof,0,.56)
   const amount=[drawn,smooth(proof,.49,.78),smooth(proof,.72,1)]
   marks.forEach((path,j)=>{
     path.style.strokeDasharray=amount[j]+' 2'
     path.style.visibility=amount[j]>0?'visible':'hidden'
   })
   if(!auto||drawn>=.6){nib.setAttribute('r',0);return}
   const lift=smooth(1-v,.045,.437),tip=loop.getPointAtLength(arc*drawn)
   // In Timeless Grotesk the aperture is centred at 1.343em with the
   // pair open. Convert the side bearings into the editor's SVG units.
   const x=(1.343-.051*(1-v)-.604)*300/1.22
   nib.setAttribute('cx',lerp(x,tip.x,smooth(1-v,.32,.564)))
   nib.setAttribute('cy',lerp(47,tip.y,lift))
   nib.setAttribute('r',lerp(5.72,1.65,smooth(1-v,.08,.526))*(1-smooth(drawn,0,.6))*auto)
 }
 stage(api,'#kerning',({t,w,h,portrait,reduced,top})=>{
   // Base the cut on the incoming sheet. A direct jump must reveal it even
   // when the preceding film has never been in the observer's viewport.
   const reveal=smooth(1-top/Math.max(1,entrance.offsetHeight-h),.232,1)
   // A zero-area polygon still paints a hairline when a fractional
   // translation brings this sheet all the way back over the title.
   const waiting=!reduced&&reveal===0
   paper.style.clipPath=waiting?'inset(100%)':reduced||reveal===1?'none':`polygon(0 ${100-reveal*141}%,100% ${134-134*reveal}%,100% 100%,0 100%)`
   paper.style.translate=waiting||reduced||reveal===1?'none':`0 ${-Math.max(0,top)}px`
   const split=reduced?1:smooth(t,.52,.94)
   const slide=reduced?1:smooth(t,.069,.409)
   const incoming=1-smooth(Math.max(0,top)/h,0,.41)
   const camera=reduced?1:logMix(logMix(1.18,1.78,incoming),1,smooth(t,0,.37))
   const ready=reduced?1:smooth(t,.325,.55)
   spacing(adjust.read(1-slide,reduced?0:h*.482,14),t,reduced)
   pair.style.transform=reduced?'none':`translate(-50%,-50%) translate3d(${portrait?0:-w*.234*split}px,${portrait?-h*.241*split:0}px,0)`
   lettering.style.scale=camera*lerp(1,reduced?1:portrait?.975:.527,split)
   // Once the word clears the column, let the ink finish coming in even
   // when the reader takes a finger off the screen mid-transition.
   fade(text,reduced||t>=.815?1:0)
   text.style.translate=(portrait?0:(1-split)*.04*w)+'px '+((1-split)*h*.05)+'px'
   $('.space-control').style.translate=portrait?'0 0':'0 '+(reduced?0:-split*.051*w)+'px'
   fade($('.space-control'),ready)
   $('.space-control').inert=ready<.33
 })
}
function compare(api){
 const rows=all('.prototypes'),buttons=all('[data-when]'),input=$('.two-versions input')
 const decide=override(input,api.draw)
 let anim=0,visible=0,origin=0
 function paint(t){
   visible=t
   rows.forEach((el,i)=>{
     const v=ramp(t,.06*i,.765+.057*i)
     el.style.setProperty('--split-mark',100*v+'%')
   })
   input.value=Math.round(t*100)
   buttons.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===Math.round(t))))
 }
 function reveal(t){
   cancelAnimationFrame(anim)
   const start=performance.now(),from=visible
   decide.set(t);origin=scrollY
   const step=now=>{
     const f=api.reduced.matches?1:smooth(now-start,0,688)
     paint(lerp(from,t,f))
     if(f<1)anim=requestAnimationFrame(step)
     else anim=0
   }
   anim=requestAnimationFrame(step)
 }
 buttons.forEach(b=>b.onclick=()=>reveal(+b.dataset.when/100))
 function interrupt(){cancelAnimationFrame(anim);anim=0}
 input.oninput=interrupt
 input.onpointerdown=interrupt
 stage(api,'#marks',({t,h,portrait,reduced})=>{
   const mobile=$('.board-path')
   const progress=portrait?clamp(-mobile.getBoundingClientRect().top/Math.max(1,mobile.offsetHeight-h)):t
   const p=reduced?0:smooth(progress,.104,.875)
   if(anim&&Math.abs(scrollY-origin)>22){interrupt();decide.set(visible)}
   if(!anim)paint(decide.read(p,reduced?0:h*.45,22))
 })
}
function coffee(api){
 const {ui}=api
 const show=$('.unmask'),both=$('.triplet'),items=all('.table'),wrap=$('.camera-room')
 const frameKeys=all('[data-room]'),area=$('.city-track')
 const keys=$('.frames',area)
 // Selection and spread are independent. Opening the other two pictures
 // should not send us past a third city or change which one we come back to.
 const solo=(n,open=0)=>({weights:items.map((_,k)=>Number(k===n)),open,at:n})
 const mix=(a,b,t)=>({weights:a.weights.map((x,k)=>lerp(x,b.weights[k],t)),open:lerp(a.open,b.open,t),at:lerp(a.at,b.at,t)})
 const active=pose=>pose.weights.indexOf(Math.max(...pose.weights))
 let named=false,manual=null,y=0,pose=solo(0),transition=0,pointer=null
 for(const f of items)for(const e of all('button,a',f))e.inert=true
 function identify(){
    area.classList.toggle('named',named)
    show.setAttribute('aria-pressed',String(named))
    show.textContent=named?ui.hide:ui.show
    for(const f of items)for(const e of all('button,a',f))e.inert=!named
 }
 show.onclick=()=>{named=!named;identify()}
 function frame(state,w,h,portrait){
   pose=state
   const {weights,open:joint,at:p}=state,n=active(state)
   // A reversible cut along the common table edge keeps both interiors
   // legible if the reader pauses exactly between two exposures.
   const mask=1-smooth(joint,0,.26)
   let edge=0
   const iw=items[0].offsetWidth,ih=items[0].offsetHeight
   const cw=portrait?.849*w:.309*w
   const ch=portrait?.32*wrap.clientHeight:.309*w/1.124
   const scaled=portrait?.91:cw/iw
   const rise=portrait?(ih*scaled-ch)/2:0
   for(const [k,item] of items.entries()){
     const local=$('.local',item)
     item.inert=k!==n&&joint<.58
     const gap=portrait?0:(k-1)*w*.329
     at(item,gap*joint,portrait?(k-1)*ch*1.031*joint:0,lerp(1,scaled,joint))
     const left=100*edge*mask
     edge+=weights[k]
     const right=100*(1-clamp(edge))*mask
     const crop=joint*rise/scaled
     item.style.zIndex=String(k===n?3:k===1?2:1)
     item.style.opacity='1'
     item.style.clipPath='inset('+crop+'px '+right+'% '+crop+'px '+left+'%)'
     const parallax=clamp(p-k,-1,1)
     const zoom=1+(1-joint)*(.063-.055*parallax)
     const photo=$('img',local)
     photo.style.transformOrigin=`${[48.5,47,50][k]}% 73%`
     photo.style.transform=`scale(${zoom})`
     if(portrait){
       $('.where',item).style.paddingBottom=(joint*rise/scaled+18)+'px'
     }
     frameKeys[k].setAttribute('aria-pressed',String(joint<.62&&k===n))
   }
   const compare=joint>=.62
   both.setAttribute('aria-pressed',String(compare))
   const label=compare?ui.alone:ui.together
   if(both.textContent!==label)both.textContent=label
   keys.style.setProperty('--cursor',(weights[2]-weights[0])*(1-joint))
   keys.style.setProperty('--open',joint)
 }
 let latest=null
 function choose(k){
   if(!latest)return
   cancelAnimationFrame(transition)
   const target=k===3?solo(active(pose),1):solo(k)
   manual=target;y=scrollY
   const start=performance.now(),begin=pose.open===1&&k!==3?solo(k,1):pose
   const duration=Math.abs(begin.open-target.open)>.1?650:265
   const go=now=>{
     const t=api.reduced.matches?1:smooth(now-start,0,duration)
     frame(mix(begin,target,t),...latest)
     transition=t<1?requestAnimationFrame(go):0
   }
   transition=requestAnimationFrame(go)
 }
 both.onclick=()=>choose(pose.open>.5?active(pose):3)
 frameKeys.forEach((b,i)=>b.onclick=()=>choose(i))
 wrap.onpointerdown=e=>{
   if(e.button||!e.isPrimary||e.target.closest('a,button'))return
   pointer={x:e.clientX,y:e.clientY,id:e.pointerId,index:items.indexOf(e.target.closest(".table"))};wrap.setPointerCapture(e.pointerId)
 }
 wrap.onpointerup=e=>{
   if(pointer&&pointer.id===e.pointerId){
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
    if(Math.abs(dx)>25&&Math.abs(dx)>Math.abs(dy))choose((active(pose)-Math.sign(dx)+3)%3)
    else if(Math.hypot(dx,dy)<7)choose(pose.open>.55?Math.max(0,pointer.index):(active(pose)+1)%3)
   }
   pointer=null
 }
 wrap.onpointercancel=()=>pointer=null
 stage(api,'.city-track',({t,w,h,portrait,reduced})=>{
   latest=[w,h,portrait]
   const dy=Math.abs(scrollY-y)
   if(transition){
     if(dy<22)return
     cancelAnimationFrame(transition);transition=0;manual=pose;y=scrollY
   }
   const p=reduced?0:Math.min(2,t*2.73)
   const a=smooth(p,.31,.69),b=smooth(p,1.31,1.69)
   const scroll={weights:[1-a,a-b,b],open:reduced?0:smooth(t,.777,.981),at:p}
   if(!manual)frame(scroll,...latest)
   else{
     const f=reduced?0:smooth(Math.abs(scrollY-y),28,h*.47)
     frame(mix(manual,scroll,f),...latest)
     if(f===1)manual=null
   }
 })
}


function vehicle(api){
 const {ui,reduced}=api
 const panel=$('.truck-words'),card=$('.metal'),image=$('.truck-frame'),caption=$('.car-plate .note')
 const notice=$('#test-status')
 // Silhouette, steel, the neighbouring cars, then the sidewalk.
 const region=[[.457,.513,1.96],[.387,.519,3.31],[.497,.491,1.24],[.637,.514,1.35]]
 const wide=[.5,.5,1]
 let which=-1,zoomAt=-1,elapsed=0,from=wide,pose=wide
 const feedback=document.createElement('div')
 feedback.classList.add('example');feedback.setAttribute('aria-hidden','true')
 card.append(feedback)
 ruler($('#tester'),ui,reduced,{initial:0,label:ui.quality,done(level){
    if(!level)return true
    from=pose
    which=(which+1)%region.length
    feedback.textContent=ui.truckObservations[which]
    notice.textContent=ui.rebound+' '+feedback.textContent
    zoomAt=performance.now();api.draw()
    return true
 }})
 stage(api,'.truck-release',({w,h,t,portrait,section,reduced})=>{
    const away=reduced?1:smooth(t,.017,.73)
    const show=reduced?1:smooth(t,.51,.806)
    const target=portrait?Math.min(w*.896,h*.51):Math.min(.516*w,1.088*h)
    const ratio=.75
    const width=lerp(w,target,smooth(away,.26,1))
    const height=lerp(h,target*ratio,smooth(away,.26,1))
    const x=lerp(0,portrait?(w-width)/2:(.569*w-width)/2,away)
    const y=lerp(0,portrait?h*.245-height/2:h*.468-height/2,away)
    Object.assign(card.style,{width:width+'px',height:height+'px',transform:'translate3d('+x+'px,'+y+'px,0)'})
    if(which>=0)elapsed=performance.now()-zoomAt
    const travel=smooth(elapsed,0,655),release=smooth(elapsed,4340,5280)
    const focus=which<0?0:smooth(elapsed,0,290)*(1-release)
    if(which>=0&&!reduced){
      pose=region[which].map((value,i)=>{
        const mix=i===2?logMix:lerp
        return mix(mix(from[i],value,travel),wide[i],release)
      })
    }else pose=wide
    const scale=logMix(3.03,pose[2],away)
    const cx=lerp(.461,pose[0],away)
    const cy=lerp(.526,pose[1],away)
    lens(image,width,height,ratio,scale,cx,cy,.5,.5)
    if(which>=0){
      fade(feedback,show*(reduced?Number(elapsed<5280):focus))
      feedback.style.translate='0 '+(reduced?0:(1-focus)*9)+'px'
      if(elapsed<5280)api.draw()
    }
    Object.assign(caption.style,{top:'0',bottom:'auto',width:target+'px',left:'0',transform:'translate3d('+x+'px,'+(y+height+6)+'px,0)'})
    fade(panel,show);fade(caption,show)
    panel.style.translate=(portrait?0:(1-show)*w*.102)+'px '+(portrait?(1-show)*32:0)+'px'
    panel.inert=caption.inert=show<.16
 })
}
export function contrasts(api){
 motors(api);proofread(api);compare(api);coffee(api);vehicle(api)
 const burst=$('.vulgar span+span')
 api.add('.vulgar',({through,reduced})=>{
    const p=reduced?1:smooth(through,.099,.35)
    fade(burst,.46+p*.54)
    burst.style.translate='0 '+(1-p)*.342+'em'
 })
}
