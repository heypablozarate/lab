const maskedVideo=/^Apple/.test(navigator.vendor)
const strips=new WeakMap()

// Safari can lose its masked video plane on a second range request.
// Keep its contiguous source, but release a stalled request to the native
// range loader. A large film with steady progress has no fixed deadline.
async function contiguous(url){
 const controller=new AbortController()
 let timer
 function watch(){
   clearTimeout(timer)
   timer=setTimeout(()=>controller.abort(),12000)
 }
 try{
   watch()
   const response=await fetch(url,{signal:controller.signal})
   if(!response.ok)throw Error(response.status)
   if(!response.body?.getReader)return await response.blob()
   const reader=response.body.getReader(),parts=[]
   for(;;){
     const {done,value}=await reader.read()
     if(done)break
     parts.push(value)
     watch()
   }
   return new Blob(parts,{type:'video/mp4'})
 }finally{clearTimeout(timer)}
}
export function loadStock(video){
 if(strips.has(video))return strips.get(video)
 if(video.hasAttribute('src'))return
 video.muted=true;video.preload='auto'
 if(!maskedVideo){video.src=video.dataset.url;return}
 const job=contiguous(video.dataset.url).then(data=>{
   const source=URL.createObjectURL(data)
   video.src=source
   addEventListener('pagehide',e=>{if(!e.persisted)URL.revokeObjectURL(source)})
 }).catch(()=>{video.src=video.dataset.url})
 strips.set(video,job)
 return job
}

// WebKit may hold an old video surface under a mask, especially while its
// parent is moving. Composite decoded frames on the same plane. If the
// hardware decoder stops submitting them, ask for a fresh frame at the
// current playhead, never advancing the film clock to do so.
export function stock(video,{clocked=false}={}){
 if(!maskedVideo)return
 let canvas,ctx,task=0,watch=0,painted=0
 // Behind the opaque last page WebKit can suppress video callbacks even
 // though the clip is playing. A seek here would stall the dissolve.
 const vfc=!clocked&&!!video.requestVideoFrameCallback
 function cancel(){
   clearInterval(watch);watch=0
   if(!task)return
   if(vfc)video.cancelVideoFrameCallback(task)
   else cancelAnimationFrame(task)
   task=0
 }
 function clear(){
   cancel()
   if(!canvas)return
   canvas.remove()
   canvas.width=canvas.height=1
   canvas=ctx=null
 }
 function paint(){
   task=0
   if(video.readyState>=2&&video.videoWidth&&video.videoHeight&&(!clocked||!canvas||painted!==video.currentTime)){
     if(!canvas){
       canvas=document.createElement('canvas')
       canvas.setAttribute('aria-hidden','true')
       canvas.width=video.videoWidth;canvas.height=video.videoHeight
       ctx=canvas.getContext('2d',{alpha:false})
       if(!ctx){clear();return}
       video.after(canvas)
     }
     try{ctx.drawImage(video,0,0)}catch{clear();return}
     painted=video.currentTime
   }
   if(!video.paused&&!video.ended)task=vfc?video.requestVideoFrameCallback(paint):requestAnimationFrame(paint)
 }
 function start(){
   cancel();paint()
   if(!vfc||video.paused||video.ended)return
   watch=setInterval(()=>{
     if(!document.hidden&&!video.paused&&!video.seeking&&!video.ended&&video.currentTime-painted>.16){
       video.currentTime=Math.min(video.duration,video.currentTime+.001)
     }
   },95)
 }
 video.addEventListener('playing',start)
 video.addEventListener('pause',cancel)
 video.addEventListener('seeked',()=>{if(canvas)start()})
 for(const event of ['ended','emptied','error'])video.addEventListener(event,clear)
 return clear
}

// Same negative and cadence as the prelude, composited in display space.
// A held frame holds its grain, even after a reverse seek or a pause.
const quiet=matchMedia('(prefers-reduced-motion: reduce)')
const exposures=new WeakMap()
let density=0,seed=5078
const phase=Float32Array.from({length:1920},()=>{
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 return seed/4294967296
})
function calibrate(){
 const d=devicePixelRatio||1
 if(d===density)return
 density=d
 document.documentElement.style.setProperty('--stock-size',Math.round(512*d/Math.min(d,1.46))/d+'px')
}
calibrate()
addEventListener('resize',calibrate)
export function grain(plane,seconds){
 if(!plane||quiet.matches||document.hidden)return
 const n=Math.floor(seconds*24+.0001)
 if(exposures.get(plane)===n)return
 exposures.set(plane,n)
 // Independent integer-pixel jumps keep the silver from panning with the stone.
 const offset=k=>-Math.floor(phase[k%phase.length]*144*density)/density
 const x=offset(2*n),y=offset(2*n+1)
 plane.style.setProperty('--stock-offset','translate3d('+x+'px,'+y+'px,0)')
}
export function grainTrack(video,plane,presented){
 let frame=0
 const vfc=!!video.requestVideoFrameCallback
 function stop(){
   if(frame){
     if(vfc)video.cancelVideoFrameCallback(frame)
     else cancelAnimationFrame(frame)
     frame=0
   }
 }
 function draw(now,info){
   frame=0
   if(quiet.matches||video.paused||video.ended||document.hidden)return
   const time=info?.mediaTime??video.currentTime
   presented?.(time)
   grain(plane,time)
   frame=vfc?video.requestVideoFrameCallback(draw):requestAnimationFrame(draw)
 }
 function sync(){stop();draw()}
 video.addEventListener('playing',sync)
 for(const name of ['pause','ended','emptied','error'])video.addEventListener(name,stop)
 document.addEventListener('visibilitychange',sync)
 quiet.addEventListener('change',sync)
}
