import {$,all,lerp,clamp,smooth,ramp} from './motion.js'
import {grain,grainTrack} from './stock.js'
import {constrained,economise} from './link.js'
import {entryFrame} from './distance.js'
const base='/taste/film/'

// One camera. Its negative is indexed by shot instead of seeking an
// inter-frame video in reverse. Decode a bounded neighbourhood of the playhead.
export function negative(surface,holder,{api,offset=96,first=-4,last=7,end=286,file='track-'}={}){
 const ctx=surface.getContext('2d',{alpha:false,desynchronized:false})
 const plane=holder.closest('.cover-page')||holder
 const cuts=new Map(),encoded=new Map(),cache=new Map(),pending=new Set()
 // WebKit decodes these large WebP plates more promptly through its image
 // loader. In Chromium the ImageBitmap path wins on a fast reverse seek.
 let useElement=!window.createImageBitmap||/^Apple/.test(navigator.vendor)
 async function readPlate(blob,element){
   if(!element)return createImageBitmap(blob)
   const url=URL.createObjectURL(blob)
   try{
     const frame=new Image()
     frame.src=url
     await frame.decode()
     return frame
   }finally{URL.revokeObjectURL(url)}
 }
 function discard(image){
   if(image.close)image.close()
   else image.removeAttribute('src')
 }
 let wanted=offset,shown=-1,boundary=-1,sign=1,active=false,jobs=0,epoch=0
 let offsets=[0]
 const limit=navigator.deviceMemory<=4||matchMedia('(max-width: 740px)').matches?6:11
 const sectionOf=k=>Math.floor((k-offset)/24)
 const ranges=__TASTE_RANGES__[file]
 let pendingFrame
 function cancelFar(distance){
   if(pendingFrame&&(distance<0||Math.abs(pendingFrame.k-wanted)>36)){
     pendingFrame.controller.abort()
     pendingFrame=null
   }
   for(const [n,request] of cuts){
     if(!request||Math.abs(n-sectionOf(wanted))<=distance)continue
     request.abort()
     cuts.delete(n)
   }
 }
 addEventListener('taste:intent',()=>{
   if(api?.jumping){active=false;cancelFar(-1)}
 })
 // Limit sparse transfers to a single request. On a fast swipe the next
 // request is for the new playhead, never a queue of frames already passed.
 async function single(k){
   if(pendingFrame||encoded.has(k)||pending.has(k)||cache.has(k)||!active)return
   const mark=epoch,controller=new AbortController()
   pendingFrame={k,controller}
   const [from,to]=ranges[Math.ceil(k/6)]
   try{
     const res=await fetch(base+file+sectionOf(k)+'.bin',{
       headers:{Range:'bytes='+from+'-'+to},signal:controller.signal
     })
     if(!res.ok)return
     const blob=await res.blob()
     if(controller.signal.aborted||mark!==epoch)return
     // Static hosts may return the entire pack even for a range request.
     const frame=res.status===206?blob.slice(0,blob.size,'image/webp'):blob.slice(from,to+1,'image/webp')
     if(frame.size!==to-from+1)return
     encoded.set(k,frame)
     if(active)pump()
   }catch{/* The current frame stays visible until a later seek. */}
   finally{
     if(pendingFrame?.controller===controller){
       pendingFrame=null
       if(active&&wanted!==k&&constrained()&&!api?.jumping)single(wanted)
     }
   }
 }
 // The packs are sequential length-prefixed WebPs. Expose complete frames
 // as bytes arrive, without waiting for 24 frames to cross a slow link.
 async function pack(which,retry=true){
   if(which<first||which>last||cuts.has(which)||!active||api?.jumping)return
   const mark=epoch,request=new AbortController()
   cuts.set(which,request)
   try{
     const response=await fetch(base+file+which+'.bin',{
       signal:request.signal,priority:which===sectionOf(wanted)?'high':'low'
     })
     if(!response.ok)throw Error(response.status)
     const length=Number(response.headers.get('Content-Length'))
     const stream=response.body&&length>0&&length<8388608&&!response.headers.has('Content-Encoding')
     const reader=stream?response.body.getReader():null
     const data=stream?new Uint8Array(length):new Uint8Array(await response.arrayBuffer())
     const header=new DataView(data.buffer)
     let p=0,received=0
     for(;;){
       if(reader){
         const {done,value}=await reader.read()
         if(done)break
         data.set(value,received)
         received+=value.length
       }else received=data.length
       if(mark!==epoch||request.signal.aborted)return
       const before=p
       while(p+8<=received){
         const i=header.getUint32(p,true),size=header.getUint32(p+4,true)
         if(size>received-p-8)break
         encoded.set(i,new Blob([data.subarray(p+8,p+8+size)],{type:'image/webp'}))
         p+=size+8
       }
       if(p!==before&&active)pump()
       if(!reader)break
     }
     if(!p||p!==data.length)throw Error('Incomplete frame pack')
     if(cuts.get(which)===request)cuts.set(which,null)
   }catch{
     if(cuts.get(which)!==request)return
     cuts.delete(which)
     if(retry)setTimeout(()=>{
       if(mark===epoch&&active&&which===sectionOf(wanted))pack(which,false)
     },600)
   }
 }
 function closeFar(){
   while(cache.size>limit){
     let worst=-1,dist=-1
     for(const n of cache.keys()){
       // Keep every exposure pump() can request. In a reversal the current
       // frame and the next prediction may be several frames apart.
       if(offsets.includes(n-wanted))continue
       const d=Math.abs(n-wanted-sign)
       if(d>dist){worst=n;dist=d}
     }
     discard(cache.get(worst));cache.delete(worst)
   }
 }
 function expose(){
   if(!active||shown===wanted)return
   const from=shown<0?boundary:shown
   let nearest=-1,delta=1e5
   for(const k of cache.keys()){
     // A neighbouring exposure can arrive first. Never overshoot and
     // then have to step backwards to show the requested frame.
     if(from>=0&&(k<Math.min(from,wanted)||k>Math.max(from,wanted)))continue
     if(k===shown)continue
     if(Math.abs(k-wanted)<delta){nearest=k;delta=Math.abs(k-wanted)}
   }
   if(nearest===-1)return
   ctx.drawImage(cache.get(nearest),0,0,surface.width,surface.height)
   grain(plane,nearest/30)
   shown=nearest
   surface.dataset.frame=nearest
   holder.classList.add('show')
 }
 async function decode(k){
    pending.add(k);jobs++
    const stamp=epoch
    const blob=encoded.get(k)
    try{
      const mode=useElement
      let decoded
      try{
        decoded=await readPlate(blob,mode)
      }catch(error){
        // A restricted browser can refuse blob image URLs, or disable
        // bitmap decoding. Retry the same exposure through the other path.
        if(stamp!==epoch||!window.createImageBitmap)throw error
        decoded=await readPlate(blob,!mode)
        useElement=!mode
      }
      if(stamp!==epoch){discard(decoded);return}
      cache.set(k,decoded)
      closeFar()
      // Share the scroll clock. A late decode and the next scroll event
      // must not paint two full-resolution canvases in one refresh.
      if(active&&shown!==wanted)api.draw()
    }catch{encoded.delete(k)}
    finally{pending.delete(k);jobs--;if(active)pump()}
 }
 function pump(){
   if(!active||jobs>=3)return
   for(const offset of offsets){
     const k=wanted+offset
     if(jobs>=3)break
     if(cache.has(k)||pending.has(k)||!encoded.has(k))continue
     decode(k)
   }
   if(!cache.has(wanted)&&!pending.has(wanted)&&!encoded.has(wanted)&&jobs<2){
     let best=-1,dist=26
     for(const k of encoded.keys())if(Math.abs(k-wanted)<dist){best=k;dist=Math.abs(k-wanted)}
     if(best>=0&&!pending.has(best)&&!cache.has(best))decode(best)
   }
 }
 return {

  seek(n,start=-1,still,next){
   if(api?.jumping)return
   const slow=constrained(),pitch=economise()?24:6
   const k=slow?clamp(n>=end-2?end:Math.round(n/pitch)*pitch,0,end):clamp(Math.round(n),0,end)
   if(wanted===k&&active){expose();return}
   if(!active){
     boundary=start
     if(start>=0)wanted=start
     // On the way back from the index, keep its actual plate on screen
     // while the first reverse exposure is fetched, even after eviction.
     if(still?.naturalWidth){
       ctx.drawImage(still,0,0,surface.width,surface.height)
       shown=end
       holder.classList.add('show')
       surface.dataset.frame=end
     }
   }
   surface.dataset.target=k
   sign=Math.sign(k-wanted)||sign
   // The letter sequence has no camera forecast. Keep its own stride.
   const stride=next===undefined?(active?Math.abs(k-wanted):0):(Math.round(next)-k)*sign
   const predict=!slow&&stride>1&&stride<=24
   wanted=k;active=true
   // Predict at most one pack ahead, including discrete wheel steps.
   // Decode only existing bytes. A prediction never starts a download.
   offsets=predict
     ?[0,stride*sign,(stride-1)*sign,(stride+1)*sign]
     :[0,sign,-sign,2*sign,3*sign,-sign*2,4*sign,5*sign,-3*sign].slice(0,limit-1)
   const section=sectionOf(k)
   cancelFar(slow?0:2)
   if(slow)single(k)
   else{
     pack(section)
     pack(section+sign)
     if((k%24<4&&sign>0)||(k%24>19&&sign<0))pack(section-sign)
   }
   pump()
   // Draw the closest prepared exposure now, even on a partial step.
   expose()
  },
  idle(){active=false;shown=-1;cancelFar(-1);holder.classList.remove('show')},
  release(){
    this.idle();epoch++
    for(const bitmap of cache.values())discard(bitmap)
    cuts.clear();cache.clear();encoded.clear()
  }
 }
}
// Centre and size of the orange face on the negative, measured in frame
// coordinates. The camera changes both its tilt and its distance.
const proof=[
 [34,.7265,.6630],[38,.7355,.6349],[42,.7401,.6083],[46,.7437,.5919],
 [50,.7562,.5943],[54,.7737,.6062],[58,.7897,.6220],[62,.8043,.6410],
 [66,.8178,.6621],[70,.8298,.6840],[74,.8401,.7054],[78,.8488,.7256],
 [82,.8558,.7432],[86,.8612,.7582],[90,.8652,.7700],[98,.8698,.7837],[107,.8706,.7875]
]
export const firstFrame=proof[0][0]
export function matchStop(w,h){
 const width=Math.min(w*1.23,h*1.43)
 return {x:w*.56,y:h*.535,width,d:width*.3906,tilt:.712}
}
function registerAt(frame){
 const i=proof.findIndex(k=>k[0]>frame)
 if(i<1)return proof[i===0?0:proof.length-1]
 const a=proof[i-1],b=proof[i],s=ramp(frame,a[0],b[0])
 return [frame,lerp(a[1],b[1],s),lerp(a[2],b[2],s)]
}
export function projector(api){
 const cover=$('#cover'),holder=$('.chase'),film=$('#type'),letters=$('.legends')
 const page=$('.cover-page'),toc=$('.toc'),destination=$('.forme',toc),pass=$('.gate')
 const plate=negative($('.track'),holder,{api}),opening=$('.title-group')
 const indexPlate=$('.lockup',toc)
 let presented=0,origin=null,atIndex=false,previous=0
 grainTrack(film,page,time=>{presented=clamp(Math.round(time*30),0,96)})
 const ratio=1132/1920
 let deep=!!location.hash&&location.hash!=='#cover'&&!!document.getElementById(location.hash.slice(1))
 let target,exposed=false,complete=false,timeout=0,passTime=null
 const poster=$('.first-frame',holder)
 let primed=false,preparing=false,src=film.dataset.url
 // Only choose the second encode when hardware can decode it smoothly.
 // There is no second transfer on unsupported devices.
 const av1='video/mp4; codecs="av01.0.08M.08"'
 if(!deep&&!constrained()&&film.canPlayType(av1)&&navigator.mediaCapabilities?.decodingInfo){
   navigator.mediaCapabilities.decodingInfo({type:'file',video:{
     contentType:av1,width:1920,height:1132,bitrate:8510000,framerate:30
   }}).then(info=>{
     if(info.supported&&info.smooth&&info.powerEfficient&&!film.hasAttribute('src'))
       src=base+'type-av1.mp4'
   }).catch(()=>{})
 }
 function hold(){
   complete=true
   holder.classList.remove('running')
   poster.removeAttribute('srcset')
   poster.src=base+'96.webp'
   api.draw()
 }
 film.addEventListener('playing',()=>{
   if(origin!==null)film.pause()
   else holder.classList.add('running')
 })
 function prime(){
   if(preparing)return
   preparing=true
   // Give the poster its own first paint. A damaged poster must never
   // prevent the video from playing, even on a slow connection.
   const timeout=setTimeout(start,1600)
   function start(){
     if(primed)return
     clearTimeout(timeout)
     primed=true
     requestAnimationFrame(ready)
   }
   poster.decode().then(start,start)
 }
 function place(el,x,y,width){
   el.style.transform='translate3d('+x.toFixed(3)+'px,'+y.toFixed(3)+'px,0) scale('+(width/1920).toFixed(7)+')'
 }
 for(const el of [holder,pass]){
   el.style.width='1920px';el.style.height='1132px';el.style.top='0';el.style.left='0'
 }
 function mark(){
   const dst=destination.getBoundingClientRect(),box=page.getBoundingClientRect()
   target={x:dst.x-box.x,y:dst.y-toc.getBoundingClientRect().y,w:dst.width,
     width:box.width,height:api.reduced.matches?letters.offsetHeight:box.height}
   if(passTime!==null)project(passTime)
   api.recalc()
 }
 function ready(){
  if(origin!==null||deep||api.jumping||!exposed||complete||constrained()||api.reduced.matches||document.hidden||cover.classList.contains('show-film')){
    if(!film.paused)film.pause()
    return
  }
  if(!primed)return prime()
  if(!film.hasAttribute('src'))film.src=src
  if(film.paused)film.play().catch(error=>{
    if(origin===null&&error.name==='NotAllowedError'&&film.paused&&!film.currentTime&&exposed)hold()
  })
 }
 function layout(){
   if(api.reduced.matches||constrained()){
     film.pause();plate.idle()
   }else{
     ready()
   }
   mark()
 }
 function show(light,list,arrived,room){
   cover.classList.toggle('at-index',arrived)
   cover.style.setProperty('--light',light)
   cover.style.setProperty('--room',room)
   cover.style.setProperty('--lobby',list)
   if(letters.inert!==(light<.06))letters.inert=light<.06
   if(toc.inert!==(list<.24))toc.inert=list<.24
 }
 // Open from the registered period, then let the real lens turn towards
 // the stone. Both paths (film and scroll) land on exactly the same plate.
 function project(time){
   if(time===null){passTime=null;api.recalc();return}
   passTime=time
   grain(page,time)
   const {width:w,height:h}=target,frame=time*30
   const open=matchStop(w,h),[,u,v]=registerAt(frame)
   // The filmed move is already at speed when the ink meets the metal.
   // Ease out its first 12 frames of magnification change at the cut.
   const release=1-(1-ramp(frame,firstFrame,firstFrame+12))**3
   const drift=smooth(frame,46,106)
   const width=Math.exp(lerp(Math.log(open.width)+.225*release,Math.log(target.w),drift))
   const x=lerp(open.x,target.x+u*target.w,drift)-u*width
   const y=lerp(open.y,target.y+v*target.w*ratio,drift)-v*width*ratio
   place(pass,x,y,width)
   pass.style.setProperty('--falloff',1-smooth(frame,34,62))
   toc.style.setProperty('--replay-light',smooth(frame,95,107))
   show(0,smooth(frame,81,107),false,smooth(frame,78,93))
 }
 film.onended=()=>{if(film.ended){complete=true;api.draw()}}
 film.onerror=()=>{
   if(origin!==null)return
   if(src!==film.dataset.url){
     src=film.dataset.url
     film.removeAttribute('src')
     ready()
   }else hold()
 }
 addEventListener('taste:intent',e=>{
   if(e.detail===cover)deep=false
   if(api.jumping)ready()
 })
 addEventListener('taste:landed',()=>{ready();api.recalc()})
 document.addEventListener('visibilitychange',ready)
 new MutationObserver(ready).observe(cover,{attributes:true,attributeFilter:['class']})
 const watch=new ResizeObserver(mark)
 for(const el of [destination,page,toc,$('.list',toc)])watch.observe(el)
 document.fonts.ready.then(mark)
 api.reduced.addEventListener('change',layout)
 navigator.connection?.addEventListener?.('change',layout)
 // Take the clock away from autoplay on the first real displacement.
 // A late playing event, metadata or a direction change cannot move the
 // origin under the reader. The separate, opt-in prelude owns its cut.
 function takeOver(){
   if(origin!==null||api.reduced.matches||passTime!==null||cover.classList.contains('show-film'))return
   origin=complete?96:presented
   if(!film.paused)film.pause()
 }
 addEventListener('scroll',()=>{if(exposed&&scrollY>0)takeOver()},{passive:true})
 layout()
 api.add(cover,({top,height,reduced,out})=>{
   if(passTime!==null)return
   const {width,height:boxH}=target
   const t=reduced?0:clamp(-top/Math.max(1,height-boxH))
   const portrait=width<=boxH&&boxH>460
   // A single spatial path through the wide shot to the index. Crossfade
   // the two directions, not the clock. Their weights sum to t, including
   // the very first and last pixels of travel.
   const pivot=portrait?.4:.6,blend=portrait?.15:.28
   const cross=ramp(t,pivot-blend,pivot+blend)
   const settle=(blend*cross*cross+Math.max(0,t-pivot-blend))/(1-pivot)
   const fold=(t-(1-pivot)*settle)/pivot
   const isOpen=top>=0
   if(!isOpen){deep=false;takeOver()}
   else if(!api.jumping)origin=null
   if(exposed!==isOpen){exposed=isOpen;ready()}
   if(out){
     if(!timeout)timeout=setTimeout(()=>{plate.release();timeout=0},1800)
   }else if(timeout){clearTimeout(timeout);timeout=0}
   const still=Math.min(width*(width<550?1.095:1.054),boxH*1.72)
   const start=portrait?Math.min(width*1.56,Math.max(width*1.22,boxH*1.075)):Math.max(width,Math.min(width*1.11,boxH/ratio))
   const w=lerp(start,still,fold)+(target.w-still)*settle
   const pan=portrait?settle:lerp(t,settle,.15+.6*(origin??0)/96)
   const x=(width-w)/2-(portrait?.18:.286*(1-width/start))*start*(1-fold)+(target.x+(target.w-width)/2)*pan
   const y=boxH*lerp(portrait?.309:.558,.5,fold)-w*ratio*.5+(target.y+target.w*ratio*.5-boxH*.5)*settle
   place(holder,x,y,w)
   if(!reduced&&!out&&!api.jumping&&!deep){
     if(t>0&&t<1&&origin!==null){
       // Predict in scroll space. Equal wheel steps can span different
       // frame counts as the lens moves. Only the current position is drawn.
       const next=entryFrame(origin,t+(t-previous),portrait)
       plate.seek(entryFrame(origin,t,portrait),atIndex?286:origin,atIndex?indexPlate:null,next)
     }else plate.idle()
   }
   previous=t
   atIndex=t===1
   const fade=smooth(t,.003,.109)
   show(1-fade,reduced?1:smooth(t,.894,.995),atIndex,smooth(t,.824,.927))
   opening.style.translate=fade?'0 '+(-fade*4.2)+'svh':'none'
 })
 // Change the source in the same paint as the scroll jump. A frame of
 // the first T would otherwise flash between the moving and resting plate.
 function arrive(){
   passTime=null
   show(api.reduced.matches?1:0,1,!api.reduced.matches,api.reduced.matches?0:1)
   api.recalc()
 }
 // Only an explicit return to the cover restarts the opening shot. An
 // ordinary reverse scroll meets the shot precisely where the reader left it.
 function rewind(){
   deep=false
   presented=0
   if(api.reduced.matches||constrained()||exposed||film.error||film.readyState<1)return
   film.pause()
   film.currentTime=0
   complete=false
 }
 return {project,arrive,rewind}
}
// WebKit can defer a lazy image indefinitely if its plane starts clipped,
// transformed or at zero height. Observe the section in document coordinates
// instead. The subsequent push-in can now happen on an already decoded frame.
export function preparePlates(api){
 const byScene=new Map()
 for(const image of all('main img[loading="lazy"]')){
   const scene=image.closest('section,.station,.practice-reading,article')||image
   if(!byScene.has(scene))byScene.set(scene,[])
   byScene.get(scene).push(image)
 }
 function load(scene,priority=false){
   const images=byScene.get(scene)
   if(!images)return
   observer.unobserve(scene)
   for(const image of images){
     if(image.closest('.folio-stock,.block-type')&&!image.getClientRects().length)continue
     if(priority){image.fetchPriority='high';priority=false}
     image.loading='eager'
     const {src,sized}=image.dataset
     const small=constrained()||api.reduced.matches&&innerWidth*devicePixelRatio<=1400
     if(src){
       if(sized&&small)image.addEventListener('error',()=>{image.src=src},{once:true})
       image.src=sized&&small?sized:src
     }
     if(!image.naturalWidth)image.decode().then(api.draw,()=>{})
   }
   byScene.delete(scene)
   if(!byScene.size)observer.disconnect()
 }
 const observer=new IntersectionObserver(entries=>{
   if(api.jumping)return
   for(const {target,isIntersecting} of entries)if(isIntersecting)load(target)
 },{rootMargin:Math.min(1250,Math.round(innerHeight*1.3))+'px 0px'})
 function observe(){
   // Reobserve after a skip, even if an intermediate intersection was ignored.
   observer.disconnect()
   for(const scene of byScene.keys())observer.observe(scene)
 }
 function intend(target){
   if(!target)return
   for(const scene of byScene.keys()){
     if(scene===target||scene.contains(target)||target.contains(scene)&&
       Math.abs(scene.getBoundingClientRect().top-target.getBoundingClientRect().top)<innerHeight){
       load(scene,true)
       break
     }
   }
 }
 addEventListener('taste:intent',e=>intend(e.detail))
 addEventListener('taste:landed',observe)
 api.reduced.addEventListener('change',()=>{
   const method=$('#method')
   const pending=method&&all('img[data-src]:not([src])',method)
   if(pending?.length){byScene.set(method,pending);observer.observe(method)}
 })
 intend(document.getElementById(location.hash.slice(1)))
 observe()
}
export function reels(api){
 const touched=new Set()
 const canPlay=v=>!api.jumping&&!document.hidden&&(!api.reduced.matches||v.matches('.on-request'))&&!v.closest('[inert]')&&!v.matches('.silent')&&!(document.querySelector('dialog[open]')&&!v.closest('dialog[open]'))&&!$('#cover').classList.contains('show-film')
 const update=()=>{
   for(const v of touched)if(canPlay(v)){if(v.paused)v.play().catch(()=>{})}else if(!v.paused)v.pause()
 }
 const observer=new IntersectionObserver(events=>{
   for(const {target,isIntersecting} of events){
     if(isIntersecting)touched.add(target)
     else{touched.delete(target);target.pause()}
   }
   update()
 },{threshold:0})
 const mutation=new MutationObserver(update)
 for(const v of all('.roll')){
    v.muted=true;observer.observe(v)
    mutation.observe(v,{attributes:true,attributeFilter:['class']})
 }
 for(const item of all('dialog,#cover,.toc'))mutation.observe(item,{attributes:true,attributeFilter:['class','open','inert']})
 addEventListener('taste:intent',update)
 addEventListener('taste:landed',()=>{
   for(const v of touched){
     const rect=v.getBoundingClientRect()
     if(rect.bottom<0||rect.top>innerHeight)touched.delete(v)
   }
   update()
 })
 addEventListener('visibilitychange',update);api.reduced.addEventListener('change',update)
}
