import {$,all,smooth,lerp,clamp} from './motion.js'

// A contact sheet of the works the reader has already seen. The last crop
// is a detail of the first. It gradually replaces all the others.
const frames=[
 ['we-can-do-it',.258,.355,.496],
 ['chat-noir',.48,.234,.58],
 ['bands',.53,.42,.676],
 ['teeth',.491,.451,.795],
 ['sony-wm28',.523,.508,.6],
 ['la-goulue',.382,.392,.54],
 ['macintosh-128k',.393,.481,.66],
 ['we-can-do-it',.232,.338,.157]
]
const count=frames.length,pi=Math.PI,turn=2*pi,step=turn/count
const mod=n=>(n%count+count)%count
const black='#0f0e0d',paper='#f4f0e6',orange='#ff551a'

// Print once per crop, never read pixels during a drag. A shallow rotated
// screen carries the middle tones while the highlights stay paper white.
function print(img,[,x,y,size],n){
 const side=img.naturalWidth*size
 const plate=document.createElement('canvas')
 plate.width=plate.height=n
 const g=plate.getContext('2d',{willReadFrequently:true})
 if(!g)return null
 g.drawImage(img,x*img.naturalWidth-side/2,y*img.naturalHeight-side/2,side,side,0,0,n,n)
 const pixels=g.getImageData(0,0,n,n),data=pixels.data
 const pitch=n/(n>600?125:88)
 for(let j=0,k=0;j<n;j++){
   for(let i=0;i<n;i++,k+=4){
     const l=clamp((.3*data[k]+.56*data[k+1]+.14*data[k+2]-27)/197)
     const u=(i*.94+j*.342)/pitch,v=(j*.94-i*.342)/pitch
     const a=u-Math.round(u),b=v-Math.round(v)
     const stipple=clamp(4*(l+2.7*(a*a+b*b)-.956)+.5)
     const t=lerp(l,stipple,l*(1-l)*1.35)
     data[k]=23+223*t;data[k+1]=21+217*t;data[k+2]=18+203*t
   }
 }
 g.putImageData(pixels,0,0)
 return plate
}
async function prepare(works,resolution){
 const pictures=new Map(),plates=[]
 for(const frame of frames){
   const id=frame[0]
   if(!pictures.has(id)){
     const img=new Image()
     img.src='/taste/works/'+works.find(w=>w.id===id).file
     await img.decode().catch(()=>{})
     pictures.set(id,img.naturalWidth?img:null)
   }
   const img=pictures.get(id)
   plates.push(img&&print(img,frame,resolution))
 }
 const spare=plates.find(Boolean)
 return spare?plates.map(p=>p||spare):null
}

function circle(g,r,fill,stroke,width=1,x=0,y=0){
 g.beginPath();g.arc(x,y,r,0,turn)
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
}
const symbols=[
 new Path2D('M0 10 C-3 7 -12 2 -12 -5 C-12 -12 -4 -14 0 -8 C4 -14 12 -12 12 -5 C12 2 3 7 0 10Z'),
 new Path2D('M12 -1 A12 10 0 1 0 1 9 L7 12 L7 7 Q12 4 12 -1Z M-7 -2h3v3h-3z M-1.5 -2h3v3h-3z M4 -2h3v3h-3z'),
 new Path2D('M-8 -11 L8 -11 L8 11 L0 5 L-8 11Z'),
 new Path2D('M-12 10 Q-12 -5 1 -6 L1 -12 L13 -2 L1 8 L1 2 Q-7 2 -12 10Z')
]
function counter(g,w,h,progress){
 const shade=g.createLinearGradient(w*.18,0,w*.49,0)
 shade.addColorStop(0,'#0f0e0d00');shade.addColorStop(1,'#0f0e0d56')
 g.fillStyle=shade;g.fillRect(w*.18,-h/2,w*.32,h)
 g.fillStyle='#f4f0e64d';g.fillRect(-w*.46,h*.463,w*.92,1.6)
 g.fillStyle=paper;g.fillRect(-w*.46,h*.463,w*.92*progress,1.6)
}

// The centre of curvature starts beyond the edge of the frame. Adjacent
// photographs share a cut. At one complete revolution the two ends meet.
function strip(g,plates,q,bend,r,width,pitch,phase){
 const angle=bend>.003?step*bend:0
 const orbit=angle?pitch/angle:0
 const outer=orbit+width/2,inner=orbit-width/2
 const height=angle?outer*2*Math.sin(angle/2):pitch
 const size=Math.max(height,width+outer*(1-Math.cos(angle/2)))+1
 const gap=lerp(pitch*.009,r*.012,bend)
 const extent=bend===1?count/2:angle?Math.min(pi/angle+.5,count):count
 for(let k=Math.ceil(q-extent);k<q+extent;k++){
   const dy=k-q
   if(Math.abs(dy)>2.2&&bend<.25)continue
   g.save()
   if(angle){
     const theta=-angle*dy
     g.translate(orbit*(1-Math.cos(theta)),-orbit*Math.sin(theta))
     g.rotate(theta)
     const start=bend===1?-angle/2:Math.max(-pi-theta,-angle/2)
     const end=bend===1?angle/2:Math.min(pi-theta,angle/2)
     g.beginPath()
     g.arc(orbit,0,outer,pi+start,pi+end)
     g.arc(orbit,0,inner,pi+end,pi+start,true)
     g.closePath()
   }else{
     g.translate(0,dy*pitch)
     g.beginPath();g.rect(-width/2,-pitch/2,width,pitch)
   }
   g.save()
   g.clip()
   const i=mod(k),pass=count+mod(i-count/2)
   const copy=smooth(phase,pass-.2,pass+.2)
   const cover=img=>g.drawImage(img,-size/2,-size/2,size,size)
   if(copy<1)cover(plates[i])
   if(copy>0){g.globalAlpha=copy;cover(plates[count-1]);g.globalAlpha=1}
   if(bend<.435){
     g.globalAlpha=1-smooth(bend,.02,.435)
     counter(g,width,pitch,clamp(.5-dy))
   }
   g.restore()
   g.strokeStyle=black;g.lineWidth=gap;g.stroke()
   g.restore()
 }
}

function spindle(g,r){
 circle(g,r*1.06,black,paper,r*.009)
 circle(g,r*.92,paper)
 g.save()
 g.scale(r,r)
 g.beginPath();g.moveTo(0,0)
 g.bezierCurveTo(.19,-.25,.263,-.29,.38,-.29)
 g.bezierCurveTo(.76,-.29,.76,.29,.38,.29)
 g.bezierCurveTo(.1,.29,-.1,-.29,-.38,-.29)
 g.bezierCurveTo(-.76,-.29,-.76,.29,-.38,.29)
 g.bezierCurveTo(-.263,.29,-.19,.25,0,0)
 g.lineWidth=.096;g.strokeStyle=black;g.stroke()
 g.restore()
}

function hardware(g,r,hub,q,alpha){
 g.save()
 g.globalAlpha=alpha
 circle(g,r*1.016,null,paper,r*.025)
 circle(g,r*1.062,null,'#f4f0e69c',r*.0025)
 g.save()
 g.rotate(step*(q-.5))
 for(let i=0;i<count;i++){
   circle(g,r*.024,paper,black,r*.007,r*.968,0)
   circle(g,r*.009,black,null,0,r*.968,0)
   g.rotate(step)
 }
 g.restore()
 spindle(g,hub)
 g.restore()
}

// Keep the "like" in the interface as the content runs past it. One fixed
// red heart closes into the pivot of the pointer while the strip bends.
function selector(g,w,h,q,bend,r){
 const take=smooth(bend,.125,.99),press=smooth(bend,.18,.525)
 const width=Math.min(w*.634,h*.488),u=width*.0033
 const anchor=w*.51+lerp(.412*width,r*1.135,take)
 const lift=lerp(.098*Math.min(w*.92,h*.702),0,take)
 g.save()
 g.translate(anchor,h*.502+lift)
 if(press<1){
   g.save()
   g.scale(u,u)
   g.shadowColor='#16120fac';g.shadowBlur=1.8/u
   symbols.forEach((shape,i)=>{
     const t=i?smooth(bend,.08,.38):press
     g.globalAlpha=1-t
     g.fillStyle=i===0?orange:paper
     g.save();g.scale(1-.55*t,1-.55*t);g.fill(shape,'evenodd');g.restore()
     g.translate(0,42)
   })
   g.restore()
 }
 if(press>0){
   const wing=smooth(bend,.68,.975)
   const click=q+.5-Math.floor(q+.5)
   const angle=lerp(pi,1.84,wing)
   const size=lerp(6*u/.063,r,take)
   g.globalAlpha=press
   g.rotate(-.4*wing*(1-smooth(click,0,.205)+smooth(click,.768,1)))
   g.scale(size,size)
   g.fillStyle=orange;g.beginPath()
   g.moveTo(-lerp(.063,.225,wing),0);g.arc(0,0,.063,-angle,angle)
   g.closePath();g.fill()
   circle(g,.019*wing,black)
 }
 g.restore()
}

function paint(g,plates,w,h,t,phase,offset){
 const bend=smooth(t,.225,.765)
 const q=phase+offset
 const r=Math.min(w*.4,h*.383)
 const width=lerp(Math.min(w*.634,h*.488),.77*r,bend)
 const pitch=lerp(Math.min(w*.92,h*.702),step*r*.615,bend)
 const x=w*.51-bend*r*.615
 g.fillStyle=black;g.fillRect(0,0,w,h)
 g.save()
 g.translate(x,h*.502)
 strip(g,plates,q,bend,r,width,pitch,phase)
 if(bend>.81){
   const orbit=pitch/(step*bend)
   g.translate(orbit,0)
   hardware(g,orbit+width/2,orbit-width/2,q,smooth(bend,.81,.98))
 }
 g.restore()
 selector(g,w,h,q,bend,r)
}

export function feed(api){
 const figure=$('#slop .feed')
 if(!figure)return
 const canvas=$('canvas',figure),button=$('button',figure),paragraphs=all('#slop .gutter .body')
 const g=canvas.getContext('2d',{alpha:false})
 if(!g)return
 let plates=null,loading=false,offset=0,motion=null,grip=null,dragged=false,t=0
 const preload=new IntersectionObserver(entries=>{
   if(api.jumping||loading||!entries.some(e=>e.isIntersecting))return
   loading=true
   preload.disconnect()
   prepare(api.works,figure.clientWidth>560?768:544).then(stock=>{
     plates=stock;api.draw()
   }).catch(()=>{})
 },{rootMargin:'1150px 0px'})
 if(!api.jumping)preload.observe(figure)
 addEventListener('taste:landed',()=>{
   if(!loading){preload.disconnect();preload.observe(figure)}
 })

 function spin(distance){
   if(api.reduced.matches){offset=Math.round(offset)+Math.sign(distance);motion=null}
   else motion={from:offset,to:Math.round(offset+distance),start:performance.now(),duration:440+Math.abs(distance)*105}
   api.draw()
 }
 button.addEventListener('click',e=>{
   if(!e.detail||!dragged)spin(t<.48?1:5)
 })
 button.addEventListener('keydown',e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return
   e.preventDefault()
   spin(e.key==='ArrowLeft'?-1:1)
 })
 button.addEventListener('pointerdown',e=>{
   if(e.button||!e.isPrimary)return
   dragged=false
   const b=button.getBoundingClientRect(),cx=b.left+b.width*.51,cy=b.top+b.height*.502
   const polar=t>.69&&Math.hypot(e.clientX-cx,e.clientY-cy)>.11*Math.min(b.width,b.height)
   grip={id:e.pointerId,x:e.clientX,y:e.clientY,at:offset,width:b.width,cx,cy,polar,dist:0}
   button.setPointerCapture(e.pointerId)
   motion=null
 })
 button.addEventListener('pointermove',e=>{
   if(!grip||grip.id!==e.pointerId)return
   const dx=e.clientX-grip.x,dy=e.clientY-grip.y
   if(!dragged&&Math.hypot(dx,dy)<6)return
   if(!dragged&&e.pointerType==='touch'&&Math.abs(dy)>Math.abs(dx))return
   dragged=true
   if(grip.polar){
     const a=Math.atan2(e.clientY-grip.cy,e.clientX-grip.cx)-Math.atan2(grip.y-grip.cy,grip.x-grip.cx)
     grip.dist+=Math.atan2(Math.sin(a),Math.cos(a))/step
     grip.x=e.clientX;grip.y=e.clientY
   }else{
     if(!grip.axis)grip.axis=Math.abs(dx)>Math.abs(dy)?'x':'y'
     grip.dist=(grip.axis==='x'?dx:-dy)/grip.width*(t<.48?1.6:5)
   }
   offset=grip.at+grip.dist
   if(api.reduced.matches)offset=Math.round(offset)
   api.draw()
 })
 function release(e){
   if(!grip||grip.id!==e.pointerId)return
   if(e.type==='pointercancel'){offset=grip.at;api.draw()}
   else if(dragged&&!api.reduced.matches)spin(clamp(grip.dist*.55,-2,2))
   grip=null
 }
 button.addEventListener('pointerup',release)
 button.addEventListener('pointercancel',release)
 api.add('.rollers',({top,h,reduced,out})=>{
   if(out){if(motion)offset=motion.to;motion=null;return}
   if(!plates)return
   const w=figure.clientWidth,height=figure.clientHeight
   if(!w||!height)return
   const [a,b,c]=paragraphs.map(el=>el.offsetTop+el.offsetHeight/2)
   const y=(height<h*.8?(h+height)/2:h*.46)-top
   t=reduced?1:clamp((y-a)/(b-a),-.79,1)+clamp((y-b)/(c-b),0,1.3)
   // A native scroll reversal must turn the wheel on that very frame.
   // Inertia belongs only to an explicit spin.
   const phase=2.52*(t-.116)+5.55*smooth(t,.32,1.206)+6.5*smooth(t,1.09,1.87)
   if(motion){
     const p=reduced?1:clamp((performance.now()-motion.start)/motion.duration)
     offset=lerp(motion.from,motion.to,1-(1-p)**3)
     if(p===1)motion=null
     else api.draw()
   }
   const dpr=Math.min(devicePixelRatio,2,1740/Math.max(w,height))
   const cw=Math.round(w*dpr),ch=Math.round(height*dpr)
   if(canvas.width!==cw||canvas.height!==ch){
     canvas.width=cw;canvas.height=ch
     g.setTransform(cw/w,0,0,ch/height,0,0)
     g.imageSmoothingQuality='medium'
   }
   paint(g,plates,w,height,t,phase,offset)
   if(button.hidden){figure.classList.add('live');button.hidden=false}
 })
}
