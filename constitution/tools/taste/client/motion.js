export const $=(q,el=document)=>el.querySelector(q)
export const all=(q,el=document)=>Array.from(el.querySelectorAll(q))
export const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t))
export const ramp=(v,a,b)=>clamp((v-a)/(b-a))
export function smooth(t,a=0,b=1){let p=ramp(t,a,b);return p*p*(3-2*p)}
export const lerp=(a,b,t)=>a+(b-a)*t
export const curve=t=>.5-.5*Math.cos(clamp(t)*Math.PI)
export const px=v=>v.toFixed(2)+'px'

// Sliders temporarily own their cue. On release, resume the scroll score
// from the last value the reader saw, never from a stale pointer position.
export function override(input,draw){
 let value=null,origin=0,held=false,weight=0
 function set(next){value=next;weight=1;origin=scrollY;draw()}
 input.addEventListener('input',()=>set(Number(input.value)/100))
 input.addEventListener('pointerdown',()=>{held=true;set(Number(input.value)/100)})
 for(const name of ['pointercancel','pointerup','lostpointercapture']){
    input.addEventListener(name,()=>{if(held){held=false;origin=scrollY;draw()}})
 }
 return {
   set,
   get choice(){return value},
   get weight(){return weight},
   read(auto,range,dead=10,remaining=Infinity){
     if(value===null)return auto
     // A choice made just before a cut has less room to return. Shorten
     // the blend to meet that cut, including when scrolling backwards.
     const delta=Math.abs(scrollY-origin)
     const span=Math.min(range,delta+remaining)
     const f=!range?0:remaining<=0?1:held?0:smooth(delta,Math.min(dead,span*.15),span)
     weight=1-f
     if(f>=1){value=null;return auto}
     return lerp(value,auto,f)
   }
 }
}

/* One scroll clock. Only nearby plates receive a pose. No virtual scroll.
 * Read all coordinates before applying the animation writes. */
export function director(reduced){
 const shots=new Map(),live=new Set()
 let frame=0,dirty=false,force=true,last=0,previous=scrollY
 const observer=new IntersectionObserver(entries=>{
   for(const e of entries){
     if(e.isIntersecting)live.add(e.target)
     else{
       if(live.has(e.target)){
        const {top,height}=e.boundingClientRect
        const t=top<0?1:0
        for(const f of shots.get(e.target))f({top,height,t,through:t,turn:t,reduced:reduced.matches,width:innerWidth,h:innerHeight,dt:0,speed:0,out:true})
       }
       live.delete(e.target)
     }
   }
   draw()
 },{rootMargin:'270px 0px'})
 const clock=now=>{
   frame=0
   const h=innerHeight,width=innerWidth
   const dt=clamp(now-last,1,80)
   const speed=clamp((scrollY-previous)/dt,-4,4)
   const frames=[]
   last=now;previous=scrollY
   for(const target of (force?shots.keys():live)){
     const r=target.getBoundingClientRect()
     const t=clamp(-r.top/Math.max(1,r.height-h))
     const turn=clamp((h-r.top)/h)
     const through=clamp((h-r.top)/(h+r.height))
     frames.push([target,{top:r.top,height:r.height,t,turn,through,width,h,dt,speed,reduced:reduced.matches,out:r.top>h+270||r.bottom< -270}])
   }
   force=false
   for(const [target,f] of frames)for(const cb of shots.get(target))cb(f)
 }
 function draw(){if(!frame)frame=requestAnimationFrame(clock)}
 const recalc=()=>{force=true;draw()}
 function add(el,cb){
  if(typeof el==='string')el=$(el)
  if(!el)return
  if(!shots.has(el)){shots.set(el,[]);observer.observe(el)}
  shots.get(el).push(cb);recalc()
 }
 window.addEventListener('scroll',draw,{passive:true})
 // Safari resizes the viewport on each tick of its collapsing toolbar.
 // The two letterpress scenes use svh. While either is nearby, a height
 // change only needs the live shots. Rotation still remeasures the essay.
 const opening=$('#cover'),method=$('#method')
 let viewWidth=innerWidth
 const resized=()=>{
   const local=viewWidth===innerWidth&&!reduced.matches&&(live.has(opening)||live.has(method))
   viewWidth=innerWidth
   if(local)draw()
   else recalc()
 }
 window.addEventListener('resize',resized)
 window.addEventListener('pageshow',recalc)
 reduced.addEventListener('change',recalc)
 document.fonts.ready.then(recalc)
 const resize=new ResizeObserver(resized)
 resize.observe(document.body)
 return {add,draw,recalc}
}
