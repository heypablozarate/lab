import {stock,loadStock} from './stock.js'
import {$,clamp,smooth,lerp} from './motion.js'
import {firstFrame,matchStop} from './projector.js'

const LEAN=34.12, FOCUS=39.07, MATCH=38.92, CONTACT=39.4
const CUE=firstFrame/30,SPEED=27/30
const editions={es:[36.96,635],en:[37.07,521],pt:[37.13,703]}

// Borrow only the window on the vector drawing. Project the last period
// onto the face of its metal counterpart, right down to the viewing angle.
function camera(frame,lang){
 const inside=frame.contentWindow,doc=frame.contentDocument
 const svg=$('#scene',doc),type=$('#type',doc),night=$('#night',doc)
 const stop=$('#line-last > g:last-child path',doc)
 const controls=$('#controls',doc)
 if(!svg||!type||!stop||!night||!controls)return
 const [focus,span]=editions[lang]||editions.es
 const aspect=svg.getAttribute('preserveAspectRatio')
 const old=[svg,type,stop,controls].map(el=>[el,el.getAttribute('style')])
 // Leave the film's own day/night opacity intact when scrubbing backwards.
 const light=night.animate([{opacity:0},{opacity:1}],{duration:1000,fill:'both'})
 light.pause()
 const fringe=parseFloat(type.getAttribute('stroke-width'))||9.5
 svg.setAttribute('preserveAspectRatio','none')
 return {
  restore(){
   for(const [el,value] of old)if(value==null)el.removeAttribute('style');else el.setAttribute('style',value)
   if(aspect==null)svg.removeAttribute('preserveAspectRatio');else svg.setAttribute('preserveAspectRatio',aspect)
   light.cancel()
   inside.dispatchEvent(new inside.Event('resize'))
  },
  expose(t){
   const w=frame.clientWidth,h=frame.clientHeight
   if(!w||!h)return
   const unit=Math.min(w/clamp(900*w/h,1024,1600),h/900)
   const room=Math.min(1.83,.846*w/(unit*span),.817*h/(unit*314))
   const lean=Math.pow(room,smooth(t,LEAN,focus+.29))
   const push=smooth(t,focus,FOCUS)
   let cx=800,cy=450,mag=lean,tilt=1
   if(push>0){
    const ink=inside.prelude.period,m=svg.getScreenCTM()
    if(ink?.width>0&&m?.a&&m?.d){
     const x=(ink.x+.5*ink.width-m.e)/m.a,y=(ink.y+.5*ink.height-m.f)/m.d
     const match=matchStop(w,h),size=ink.width/m.a
     mag=lean*Math.pow(match.d/(unit*size*lean),push)
     tilt=lerp(1,match.tilt,smooth(t,38.46,FOCUS))
     const track=smooth(t,focus,38.78)
     cx=x-lerp((x-800)*unit*lean,match.x-w/2,track)/(unit*mag)
     cy=y-lerp((y-450)*unit*lean,match.y-h/2,track)/(unit*mag*tilt)
    }
   }
   const vw=w/(unit*mag),vh=h/(unit*mag*tilt)
   svg.setAttribute('viewBox',[cx-vw/2,cy-vh/2,vw,vh].join(' '))
   type.style.strokeWidth=String(fringe/mag)
   const dusk=smooth(t,38.08,39.13),warm=smooth(t,38.5,39.32)
   light.currentTime=1000*dusk
   const gray=Math.round(36-15*dusk)
   svg.style.color='rgb('+gray+' '+gray+' '+(gray-1)+')'
   stop.style.fill='rgb('+Math.round(gray+155*warm)+' '+Math.round(gray+41*warm)+' '+Math.round(gray-1+7*warm)+')'
   controls.style.opacity=t>focus-.14?'0':''
   controls.style.pointerEvents=t>focus?'none':''
  }
 }
}

export function passage({reduced,projection,ui},cover,frame,land){
 const plate=$('.through-stop',cover),clearStock=stock(plate,{clocked:true})
 let loop=0,generation=0,revealing=false,complete=false,hold=false
 let timeout=0,stamp=0,serial=0,lens=null
 const live=()=>cover.classList.contains('show-film')
 const source=()=>frame.contentWindow?.prelude
 function cue(){
   if(!revealing&&plate.paused&&plate.readyState>0&&Math.abs(plate.currentTime-CUE)>.015)plate.currentTime=CUE
 }
 function prepare(){
   // The mix is the clock. Reserve the connection for it until that clock
   // actually advances, then fetch the silent splice well before the cut.
   if(reduced.matches||!live()||!(source()?.time>0))return
   plate.defaultPlaybackRate=plate.playbackRate=SPEED
   loadStock(plate)
   cue()
 }
 function stop(){
   generation++;clearTimeout(timeout);cancelAnimationFrame(loop);loop=0
   if(!plate.paused)plate.pause()
   clearStock?.()
   cover.classList.remove('leaning')
   lens?.restore();lens=null
   if(cover.classList.contains('transitioning')){
     cover.classList.remove('transitioning')
     cover.style.removeProperty('--paper-light')
     projection.project(null)
   }
   revealing=complete=hold=false
 }
 function end(){
   if(live())land()
 }
 function follow(){
   if(!live()||!revealing||document.hidden||hold)return
   const film=source()
   if(film?.state==='running'&&film.time<CONTACT-.03){
     stop();prepare();watch()
     return
   }
   const at=plate.currentTime
   // Align the live camera with the actual video clock, even after seeking.
   if(stamp!==at&&!plate.seeking)projection.project(at)
   if(plate.ended){if(complete)end();return}
   if(stamp!==at){serial=performance.now();stamp=at}
   if(performance.now()-serial>2100&&complete){end();return}
   loop=requestAnimationFrame(follow)
 }
 function roll(){
   if(!revealing||document.hidden||hold)return
   cancelAnimationFrame(loop)
   const turn=++generation
   serial=performance.now()
   plate.play().catch(()=>{
     if(turn===generation&&revealing){
       // Keep the audio alive if a browser refuses automatic video.
       plateFailed()
     }
   })
   loop=requestAnimationFrame(follow)
 }
 function plateFailed(){
   if(!revealing&&!lens)return
   const finished=complete
   stop()
   if(finished)end()
 }
 function reveal(t){
   if(revealing||plate.error||plate.readyState<2||!plate.hasAttribute('src'))return
   const offset=CUE+clamp(t-CONTACT,0,2)*SPEED
   revealing=true
   // A compositor delayed by a few frames should still use the decoded
   // cue. Reserve an expensive second seek for an actual skip to the end.
   if(Math.abs(plate.currentTime-offset)>.24)plate.currentTime=offset
   projection.project(plate.seeking?offset:plate.currentTime)
   cover.style.setProperty('--paper-light','0')
   cover.classList.add('transitioning')
   roll()
 }
 function see(){
   loop=0
   const film=source()
   if(!live()||reduced.matches||!film||film.state!=='running'||revealing)return
   const t=film.time
   if(t>0&&!plate.hasAttribute('src'))prepare()
   if((t<MATCH&&cover.classList.contains('transitioning'))||(t<LEAN&&lens)){
     stop();prepare();watch()
     return
   }
   cover.classList.toggle('leaning',t>36.4)
   if(t<LEAN){
     // Respond to seeks without polling the film on every paint.
     timeout=setTimeout(watch,Math.min(180,(LEAN-t)*650))
     return
   }
   if(plate.readyState>=2&&!plate.error){
     lens??=camera(frame,ui.lang)
     lens?.expose(t)
     if(t>=MATCH&&!plate.seeking){
       if(!cover.classList.contains('transitioning')){
         projection.project(CUE)
         cover.classList.add('transitioning')
       }
       cover.style.setProperty('--paper-light',1-smooth(t,MATCH,CONTACT))
     }
   }
   if(t>=CONTACT)reveal(t)
   if(!revealing&&!plate.error)watch()
 }
 function watch(){
   if(!loop)loop=requestAnimationFrame(see)
 }
 function state(name){
   if(!live())return
   if(name==='ended'){
     complete=true
     if(!revealing||plate.ended||reduced.matches)queueMicrotask(()=>{if(complete&&live())end()})
     return
   }
   if(name==='paused'){
     if(revealing&&document.hidden){
       hold=true;generation++;plate.pause();cancelAnimationFrame(loop);loop=0
       return
     }
     stop()
     return
   }
   if(name==='running'){
     if(hold){hold=false;roll();return}
     stop()
     prepare()
     if(!reduced.matches)queueMicrotask(watch)
   }
 }
 function change(){
   if(reduced.matches){
     const was=complete;stop();if(was&&live())end()
   }else if(source()?.state==='running'&&live())state('running')
 }
 plate.addEventListener('loadedmetadata',cue)
 plate.addEventListener('error',plateFailed)
 plate.addEventListener('ended',()=>{if(revealing&&complete)end()})
 document.addEventListener('visibilitychange',()=>{
   if(!revealing||!live())return
   if(document.hidden){generation++;plate.pause();cancelAnimationFrame(loop);loop=0;return}
   if(hold&&source()?.state==='paused')source().play()
   else roll()
 })
 frame.addEventListener('filmstate',e=>state(e.detail))
 reduced.addEventListener('change',change)
 return {stop,prepare}
}
