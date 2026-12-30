import {sibylFrame} from './ceiling.js'
import {$,all,lerp,clamp,smooth,override} from './motion.js'

// Project an image without stretching. UV is a point in the source, XY the
// place it must hit in the frame. Scale is relative to the width of the frame.
export const at=(el,x,y,scale=1)=>{el.style.transform=`translate3d(${x.toFixed(3)}px,${y.toFixed(3)}px,0) scale(${scale.toFixed(6)})`}
export function lens(el,w,h,ratio,scale,u,v,x=.5,y=.5,bound=true){
 const s=bound?Math.max(1,scale,h/(w*ratio)):scale
 const left=w*(x-u*s),top=h*y-w*s*ratio*v
 if(!bound)at(el,left,top,s)
 else at(el,clamp(left,w-w*s,0),clamp(top,h-w*s*ratio,0),s)
}
export const logMix=(a,b,p)=>Math.exp(lerp(Math.log(a),Math.log(b),p))
export const fade=(el,x)=>el.style.opacity=clamp(x).toFixed(4)
// Slide against a passing sheet. The short ramps keep the mark moving in
// the direction of the page, without the midpoint reversal of a long ease.
function carry(t){
 const ramp=.18,span=1-ramp
 if(t<ramp)return t*t/(2*ramp*span)
 if(t>span)return 1-(1-t)**2/(2*ramp*span)
 return (t-ramp/2)/span
}
export function stage(api,query,direct){
 const section=$(query),frame=$('.pin',section)
 let h=frame.clientHeight,w=frame.clientWidth
 const measure=()=>{h=frame.clientHeight;w=frame.clientWidth;api.draw()}
 const box=new ResizeObserver(measure)
 box.observe(frame)
 api.add(section,f=>{
  if(!w||!h)return
  const t=clamp(-f.top/Math.max(1,f.height-h))
  direct({...f,w,h,t,section,frame,portrait:w<=h&&h>460})
 })
}
export function quality(api){
 const train=$('.train'),paper=$('.paper'),draft=$('.draft'),street=$('.platform'),smoke=$('.smoke'),info=$('.draft-text')
 const trainHead=$('.train-heading'),credit=$('figcaption',paper),source=$('.train-source')
 stage(api,'.station',({w,h,portrait,t,reduced,top,width})=>{
   if(reduced){h=street.clientHeight;portrait=w<=h&&h>460}
   const push=reduced?0:smooth(t,.045,.57)
   const closed=reduced?1:smooth(t,.514,.554)
   const pull=reduced?1:smooth(t,.56,.951)
   const still=reduced?0:clamp(top/h,-1,1)
   const early=reduced?1:1-smooth(t,.04,.235)
   const stampWidth=portrait?.705:.422
   const start=portrait?Math.max(h/w*1.535,2.37):Math.max(h/w*1.6,1.82)
   const mag=logMix(start,stampWidth/.0793,push)
   lens(train,w,h,2/3,mag,.5094,.464,lerp(portrait?.5:.745,.5,push),lerp(portrait?.275:.5,.5,push)+Math.max(0,still)*.063)
   if(!reduced){
     fade(street,1-smooth(t,.52,.555))
     fade(smoke,early)
     fade(source,early)
     fade(trainHead,early)
     trainHead.style.translate=`0 ${-(1-early)*h*.072}px`
     fade(draft,closed)
     draft.inert=pull<.64;street.inert=early<.75
   }else{
     for(const el of [street,draft,source,smoke,trainHead]){fade(el,1);el.inert=false}
     trainHead.style.translate='none'
   }
   const room=portrait?Math.min(.85,h*.398/(w*.786)):Math.min(.446,h*.78/(w*.786))
   const zoom=logMix(stampWidth/.39,room,pull)
   const x=lerp(.5,portrait?.5:.285,pull),y=lerp(.5,portrait?.231:.484,pull)
   const u=lerp(.475,.5,pull),v=lerp(.45,.5,pull)
   lens(paper,w,h,.786,zoom,u,v,x,y,false)
   credit.style.transform='scale('+(1/zoom)+')';credit.style.width=100*zoom+'%'
   const reveal=smooth(pull,.733,.996)
   fade(credit,smooth(pull,.65,1))
   fade(info,reveal)
   // Until the sketch settles, the right edge of the paper (or the
   // caption below it on phones) sets the reading margin.
   const dx=portrait?0:Math.max(0,w*(x+(1-u)*zoom-.534))
   const dy=portrait?Math.max(0,h*(y-.506)+w*zoom*.786*(1-v)+27):0
   info.style.translate=reduced?'none':dx.toFixed(2)+'px '+(dy+(1-reveal)*h*.032).toFixed(2)+'px'
 })
 const gauge=$('.weight-line input'),measure=$('.measure')
 const cn=$('svg.cn',measure),gaugePoint=document.createElement('i')
 gaugePoint.className='gauge-point'
 gaugePoint.setAttribute('aria-hidden','true')
 measure.append(gaugePoint)
 const highContrast=matchMedia('(forced-colors: active)')
 highContrast.addEventListener('change',api.recalc)
 const neutral=Number(gauge.defaultValue)
 let corrected=false,resetFrame=0
 const handle=v=>{
   const value=Number(v).toFixed(2)
   gauge.value=value;measure.style.setProperty('--weight',value)
   gauge.style.setProperty('--pct',((v-2)*12.5)+'%')
 }
 function takeOver(){
   corrected=true
   measure.classList.remove('measuring')
   cancelAnimationFrame(resetFrame)
   resetFrame=0
 }
 gauge.addEventListener('pointerdown',takeOver)
 gauge.addEventListener('focus',takeOver)
 gauge.addEventListener('input',()=>{takeOver();handle(gauge.value)})
 $('.original').onclick=()=>{
   takeOver()
   const from=Number(gauge.value)
   if(api.reduced.matches||from===neutral){handle(neutral);return}
   const start=performance.now(),duration=330+46*Math.abs(from-neutral)
   function settle(now){
      const t=clamp((now-start)/duration)
      if(t===1||api.reduced.matches){resetFrame=0;handle(neutral);return}
      handle(lerp(from,neutral,1-(1-t)**3*(1+2*t)))
      resetFrame=requestAnimationFrame(settle)
   }
   resetFrame=requestAnimationFrame(settle)
 }
 api.add('#proof',({reduced,h})=>{
   if(corrected)return
   // CN's final bend is centred at (72,22), radius 5, in the original
   // 80 x 30 drawing. Sample its thickness at the tangent, then let the
   // same circle settle into the live handle, clear of the credit line.
   const box=measure.getBoundingClientRect(),logo=cn.getBoundingClientRect(),track=gauge.getBoundingClientRect()
   const unit=logo.width/88,x=logo.left+76*unit,y=logo.top+31*unit
   const dy=track.top+track.height/2-y
   const progress=clamp((h*.895-y)/(dy+Math.max(h*.137,dy*.26)))
   const active=!reduced&&!highContrast.matches&&progress<1&&dy>0
   const weight=active?lerp(9.35,neutral,smooth(progress,.025,.975)):neutral
   handle(weight)
   measure.classList.toggle('measuring',active)
   if(!active)return
   const to=track.left+track.width/2
   const diameter=lerp(weight*unit,20,smooth(progress,.04,.865))
   at(gaugePoint,lerp(x,to,smooth(progress,.04,.76))-box.left-diameter/2,y+dy*carry(progress)-box.top-diameter/2,diameter/24)
 })
 const attention=$('.intertitle .ink-stop')
 if(attention)api.add(attention,({top,h,reduced})=>{
    const ink=reduced?1:smooth(top/h,.9,.59)*smooth(top/h,.19,.38)
    attention.style.setProperty('--inked',100*ink+'%')
 })
}


// Full surface comparisons support dragging anywhere, keyboard and native touch scrolling.
export function shutter(el,api,apply){
 const bar=$('input',el)
 const drag=override(bar,api.draw)
 function show(value){
   const x=clamp(value)
   el.style.setProperty('--p',100*clamp(x,.047,.953)+'cqw')
   bar.value=Math.round(x*100)
   apply(x)
 }
 return (value,remaining)=>show(drag.read(value,api.reduced.matches?0:innerHeight*.35,10,remaining))
}
export function study(api){
 const academy=$('.academy'),page=$('.acad-crop'),drawing=$('.chalk')
 api.add(academy,({top,height,reduced})=>{
   const w=page.clientWidth,h=page.clientHeight
   const t=clamp(-top/Math.max(1,height-h))
   const f=reduced?1:smooth(t,-.15,.93)
   const full=Math.max(1,h/(w*1.3563))
   const s=logMix(Math.max(1.57,full*1.32),full,f)
   lens(drawing,w,h,3609/2661,s,.48,.224+.188*f,.46,.414)
 })
 // Two lands on one baseline. Measure their actual lettering after the
 // typeface loads. The optical centre is half an x-height above the baseline.
 const [l,r]=all('.void span'),[first,second]=all('.orb'),rule=$('.measure-rule'),input=$('.gap-input')
 const base=document.createElement('i')
 base.style.cssText='display:inline-block;width:0;height:0;vertical-align:baseline'
 l.append(base)
 const gap=$('#gap'),words=$('.void'),stop=$('.academy-follow .ink-stop')
 const turn=override(input,api.draw)
 const seed=document.createElement('i')
 seed.className='measure-seed';seed.setAttribute('aria-hidden','true');gap.append(seed)
 const colors=matchMedia('(forced-colors: active)')
 let rect
 const measure=()=>{
   const c=words
   const original=[l.style.transform,r.style.transform]
   l.style.transform=r.style.transform='none'
   const a=l.getBoundingClientRect(),b=r.getBoundingClientRect(),box=c.getBoundingClientRect()
   const pin=c.parentElement.getBoundingClientRect(),mark=stop?.getBoundingClientRect()
   const size=Number.parseFloat(getComputedStyle(c).fontSize)
   rect={base:base.getBoundingClientRect().top-box.top,right:a.right-box.left,left:b.left-box.left,
     upper:a.bottom-box.top,lower:b.top-box.top,width:box.width,em:size,r:first.getBoundingClientRect().width/2,
     x:box.left-pin.left,y:box.top-pin.top,
     start:mark&&{x:mark.left-pin.left+mark.width/2,y:mark.top-gap.getBoundingClientRect().top+mark.height/2,d:mark.width}}
   l.style.transform=original[0];r.style.transform=original[1]
   api.draw()
 }
 const gapResize=new ResizeObserver(measure)
 for(const el of [words,words.parentElement,l,r,academy,$('.academy-follow'),stop])if(el)gapResize.observe(el)
 colors.addEventListener('change',measure)
 document.fonts.ready.then(measure);measure()
 stage(api,'#gap',({top,t,w,h,portrait,reduced})=>{
    const a=rect
    const change=reduced?.6:smooth(t,.07,.888)
    // The arms have to meet before the period can return to the line,
    // even after a manual adjustment at the start of the scene.
    const join=h*.123
    const p=turn.read(change,reduced?0:h*.41,8,join-top)
    const value=Math.round(100*p)
    if(+input.value!==value)input.value=value
    const initial=a.em*(portrait?.22:.29)
    const room=portrait?h*.195:Math.max(initial,w*.902-a.width)
    const spread=lerp(initial,room,p),dx=portrait?0:spread/2,dy=portrait?spread/2:0
    const cx=portrait?a.width*.5:(a.right+a.left)*.5
    const cy=portrait?(a.upper+a.lower)*.5-.019*a.em:a.base-.272*a.em
    const length=Math.max(0,spread-initial)
    const x=portrait?0:length/2,y=portrait?length/2:0
    // Let the last stop of "something's off" hang while the black sheet
    // slips underneath it. The two words are exposed after it clears them.
    const from=a.start,canLift=from&&!reduced&&!colors.matches
    const toY=a.y+cy,dist=canLift?toY-from.y:0
    const travel=canLift?clamp(1-(top-join)/(dist+.21*h)):1
    const away=travel>0&&travel<1
    seed.style.visibility=away?'visible':'hidden'
    if(stop)stop.style.setProperty('--inked',travel===0?'100%':'0%')
    let follow=0
    if(away){
      const width=lerp(from.d,a.r*2,smooth(travel,.04,.92))
      const y=from.y+dist*carry(travel)
      at(seed,lerp(from.x,a.x+cx,smooth(travel,.045,.81))-width/2,y-width/2,width/24)
      // On phones Mind sits above the opening. It must not cross the stop.
      if(portrait)follow=y-toY
    }else seed.style.transform='none'
    at(l,-dx,follow-dy);at(r,dx,follow+dy)
    const arrive=smooth(travel,portrait?.635:.50,.98)
    fade(l,arrive);fade(r,arrive)
    first.style.visibility=travel===1?'visible':'hidden'
    at(first,cx-x-a.r,cy-y-a.r)
    at(second,cx+x-a.r,cy+y-a.r)
    fade(second,smooth(length,0,a.r*.82)*arrive)
    rule.style.width=Math.max(0,length-2*a.r)+'px'
    rule.style.transform=`translate3d(${cx-x+(portrait?0:a.r)}px,${cy-y+(portrait?a.r:0)-.5}px,0) rotate(${portrait?90:0}deg)`
    fade(rule,smooth(length,a.r*2,a.r*6)*.85*arrive)
 })
 // Let the entire sheet sit still through both paragraphs. The shared pin
 // carries that very sheet into the comparison, with no cut on the approach.
 const split=$('.split-image'),seam=$('.seam'),thumb=$('.thumb'),wall=$('.chapel'),note=$('.reveal-work')
 const caption=$('.plate-credit'),reading=$('.practice-reading'),prints=$('#prints')
 // The distance returns, this time closing in the space between the two
 // paragraphs on sustained practice. Never draw over the study itself.
 const interval=document.createElement('i')
 interval.setAttribute('aria-hidden','true');interval.className='interval'
 $('.body:last-child',reading).append(interval)
 const curtain=shutter($('.between'),api,x=>split.style.setProperty('--seam',100*x+'%'))
 stage(api,'#practice',({w,h,top,reduced,portrait})=>{
    if(reduced){h=split.clientHeight;portrait=w<=h&&h>460}
    const rect=prints.getBoundingClientRect()
    // The page clips this small rule behind the drawing on phones. Read
    // it on the page's clock so reversing the clip never leaves a stale pose.
    const y=interval.getBoundingClientRect().top/h
    const close=smooth(y,.92,.52)
    interval.style.width='min(70%,'+lerp(11,.42,close)+'em)'
    fade(interval,reduced||colors.matches?0:smooth(y,1,.85)*smooth(y,.38,.51))
    const t=reduced?.47:clamp(-rect.top/Math.max(1,rect.height-h))
    const take=reduced?1:smooth(t,0,.315)
    const pull=reduced?0:smooth(t,.652,.954)
    const reveal=reduced?1:smooth(t,.849,.983)
    const position=reduced?.5:1-.525*smooth(t,.333,.476)-.475*smooth(t,.551,.668)
    const active=reduced?1:smooth(t,.33,.406)*(1-smooth(t,.594,.669))
    const paperRatio=3609/2661
    const whole=portrait?Math.min(.82,.356*h/(w*paperRatio)):Math.min(.381,.802*h/(w*paperRatio))
    const view=clamp(h/w*(portrait?.62:.95),.381,1.01)
    // Left thumb, Met DP826907 (1154, 2234) and fresco JBU34 (1098, 1538).
    // Its registered position survives the reveal at every viewport width.
    const sx=.50,sy=portrait?.303:.223
    const startX=portrait?.5:.7475,startY=portrait?.2095:.513
    const ink=logMix(whole,view*2661/780,take)
    const handX=lerp(startX,sx,take),handY=lerp(startY,sy,take)
    lens(thumb,w,h,paperRatio,ink,lerp(.5,.433672,take),lerp(.5,.619008,take),handX,handY,false)
    const end=sibylFrame(w,h)
    const size=logMix(view*3400/490,end.scale,pull)
    lens(wall,w,h,1.5,size,lerp(.322941,end.u,pull),lerp(.301569,end.v,pull),lerp(sx,end.x,pull),lerp(sy,end.y,pull),false)
    // Keep the same left-hand field as the following type and the return in V.
    $('.pigment').style.clipPath=`inset(0 ${(1-end.right)*100*pull}% ${(1-end.bottom)*100*pull}% 0)`
    fade($('.pigment'),reduced?1:smooth(t,.313,.334))
    fade(caption,1-smooth(t,0,.074))
    reading.style.clipPath=portrait&&!reduced?`inset(${Math.max(0,h*.464-top)}px 0 0)`:'none'
    fade(reading,reduced?1:1-smooth(t,0,.064))
    curtain(position,Math.min(t-.32,.669-t)*(rect.height-h))
    fade(seam,active);seam.inert=active<.09
    fade(note,reveal);note.inert=reveal<.5
    note.style.translate=reduced?'none':'0 '+((1-reveal)*h*.034).toFixed(2)+'px'
 })
}

export function method(api,negative){
 const stageEl=$('.block-type'),rail=$('#rail'),film=negative($('canvas',stageEl),stageEl,{api,offset:0,first:0,last:10,end:246,file:'relief-'})
 const letters=all('[data-choice]'),verbs=all('.command'),stops=all('.method .stop')
 const home=k=>api.jump(stops[clamp(k,0,4)],true,false,letters[clamp(k,0,4)])
 const list=$('.verbs')
 let move=null,timeout=0,old=-1,stationary=null,dragFrame=0
 let width=0,height=0,pitch=0,origin=0,tail=0,bar=0,stacked=false
 const sheet=$('#method')
 const rows=[0],captions=all('.explanation',list),heights=[]
 const metrics=()=>{
   width=stageEl.clientWidth;height=stageEl.clientHeight
   stacked=width===stageEl.parentElement.clientWidth
   bar=stacked?rail.offsetHeight:0
   origin=stops[0].offsetTop
   pitch=stops[1].offsetTop-origin
   tail=stops[4].offsetTop
   for(const [i,link] of letters.entries()){
     rows[i+1]=rows[i]+link.getBoundingClientRect().height
     heights[i]=captions[i].getBoundingClientRect().height
   }
   list.style.setProperty('--room-for-copy',Math.max(...heights)+'px')
   old=-1;api.draw()
 }
 const sizes=new ResizeObserver(metrics)
 for(const a of [sheet,stageEl,rail,...letters,...captions])sizes.observe(a)
 metrics()
 list.addEventListener('keydown',e=>{
  if(stationary)return
  const k=letters.indexOf(e.target)
  const next={ArrowLeft:k-1,ArrowUp:k-1,ArrowRight:k+1,ArrowDown:k+1,Home:0,End:4}[e.key]
  if(k>=0&&next!=null){e.preventDefault();home(next)}
 })
 stageEl.onpointerdown=e=>{
  if(e.button||!e.isPrimary||stationary||!pitch||!width)return
  const top=stops[0].getBoundingClientRect().top
  move={x:e.clientX,y:e.clientY,id:e.pointerId,p:clamp(-top/pitch,0,4),start:scrollY+top}
  stageEl.setPointerCapture(e.pointerId)
 }
 stageEl.onpointermove=e=>{
  if(!move||move.id!==e.pointerId)return
  const dx=e.clientX-move.x
  if(!api.draggingType){
    const dy=Math.abs(e.clientY-move.y)
    if(Math.max(dy,Math.abs(dx))<7)return
    // Leave vertical or ambiguous touch gestures to native pan-y, even
    // when the browser sends more moves before cancelling the pointer.
    if(Math.abs(dx)<7||Math.abs(dx)<=dy*(e.pointerType==='touch'?1.4:1)){release();return}
  }
  api.draggingType=true
  move.delta=dx
  if(!dragFrame)dragFrame=requestAnimationFrame(()=>{
    dragFrame=0
    if(move)scrollTo(0,move.start+pitch*clamp(move.p-move.delta/(width*.61),0,4))
  })
 }
 stageEl.onpointerup=e=>{
   if(move?.id===e.pointerId&&Math.abs(move.delta)>=7){
     const dir=Math.sign(move.delta)
     const to=Math.round(move.p-move.delta/(width*.61))
     home(Math.abs(move.delta)>30&&to===Math.round(move.p)?to-dir:to)
   }
   release()
 }
 function release(){cancelAnimationFrame(dragFrame);dragFrame=0;move=null;api.draggingType=false}
 stageEl.onpointercancel=stageEl.onlostpointercapture=release
 stage(api,'#method',({top,height:span,out,reduced,h})=>{
   const w=width
   const still=!w||!height||!pitch||reduced
   if(still!==stationary){
     stationary=still;old=-1
     letters.forEach((link,i)=>{
       if(still){$('.explanation',verbs[i]).removeAttribute('aria-hidden');link.removeAttribute('href');link.removeAttribute('aria-current');link.removeAttribute('aria-expanded')}
       else link.setAttribute('href','#step'+(i+1))
     })
   }
   if(out||still){
     if(!timeout)timeout=setTimeout(()=>{film.release();timeout=0},1800)
     return
   }
   if(timeout){clearTimeout(timeout);timeout=0}
   const s=clamp((-top-origin)/pitch,0,4)
   const k=Math.min(3,Math.floor(s)),f=s-k
   // Keep the lens and the labels on the same curve. Cross the exact
   // five anchors with a little velocity instead of pausing either side.
   const p=k+lerp(f,smooth(f),.6)
   const pull=smooth(-top,tail+h*.065,span-h*1.08)
   const current=Math.round(p)
   const frame=p*48+54*pull
   // The A is widest. Keep its left serif and both ends of TASTE in frame.
   const natural=height*6/7
   const safe=(height-bar)*6/7*lerp(stacked?2.11:1.86,2.8,pull)
   const gate=Math.min(safe,Math.max(w,Math.min(natural,w*lerp(1.336,1.045,pull))))
   stageEl.style.setProperty('--gate',gate+'px')
   stageEl.classList.toggle('letterbox',gate*7/6<height-.25)
   stageEl.classList.toggle('pillarbox',gate<w-.25)
   film.seek(frame)
   if(old===p)return
   old=p
   // Use resting positions. Counting the open paragraph would overshoot
   // the next line as the text folds back.
   list.style.setProperty('--row',lerp(rows[k],rows[k+1],p-k)+'px')
   let lift=0
   letters.forEach((link,j)=>{
     const open=smooth(1-Math.abs(j-p),.266,.734)
     if(link.getAttribute('aria-current')!==String(j===current)){
       link.setAttribute('aria-current',String(j===current))
       link.setAttribute('aria-expanded',String(j===current))
       captions[j].setAttribute('aria-hidden',String(j!==current))
     }
     verbs[j].style.setProperty('--open',open)
     verbs[j].style.setProperty('--lift',lift+'px')
     lift+=heights[j]*open
   })
 })
}
