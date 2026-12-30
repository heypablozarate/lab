import {$,lerp,clamp,smooth} from './motion.js'
import {stage,fade,at,logMix} from './sequence.js'

// Register the last full stop to a real embossing, in source pixels.
// Each crop uses a dot in the lit strip, just clear of the finger's shadow.
const sheet={w:3872,h:2592}
const across={x:2388,y:1356,width:88,height:52}
const upright={x:2099,y:891,width:86,height:48}
const inset={x:2002,y:850,width:80,height:45}

export function braille(api){
 const page=$('.embossed'),shade=$('.penumbra'),words=$('.role'),credit=$('.touch .note')
 const period=$('.reading-period',words),dot=$('.paper-stop')
 const ratio=sheet.h/sheet.w
 const contrast=matchMedia('(forced-colors: active)')
 let start
 function measure(){
   start=null
   api.draw()
 }
 const resize=new ResizeObserver(measure)
 resize.observe(words)
 if(period)resize.observe(period)
 document.fonts.ready.then(measure)
 contrast.addEventListener('change',measure)
 stage(api,'#responsibility',({t,w,h,reduced,portrait,frame})=>{
   const p=reduced?0:t
   const end=portrait?(words.offsetTop+words.offsetHeight)/h:0
   if(portrait)shade.style.setProperty('--shade-end',(end*100).toFixed(2)+'%')
   const cover=Math.max(1,h/(w*ratio))
   const moving=period&&!reduced&&!contrast.matches
   if(!start||start.w!==w||start.h!==h){
      const rect=(period||words).getBoundingClientRect(),box=frame.getBoundingClientRect()
      start={w,h,x:rect.x+.5*rect.width-box.x,y:rect.y+.5*rect.height-box.y,d:rect.width}
   }
   // If the translation ends further left, take the adjacent dot to
   // keep the fingertip in shot. Never switch dots during a move.
   const narrow=start.x/w-(upright.x/sheet.w-.451)*cover*1.48<.23
   const mark=portrait?(narrow?inset:upright):across
   const u=mark.x/sheet.w,v=mark.y/sheet.h
   // Fit the page to the printed period. Both shots must cover the frame,
   // including short landscape viewports and long translated last lines.
   const close=Math.max(cover*(portrait?1.48:1.34),portrait?0:clamp((start.x/w-.37)/(u-.451),2.15,2.87),
     start.x/(u*w),(w-start.x)/((1-u)*w),start.y/(v*w*ratio),(h-start.y)/((1-v)*w*ratio))
   const pull=smooth(p,.31,.98)
   const z=logMix(close,cover,pull)
   const travel=(close-z)/(close-cover)
   const wideX=portrait?clamp(w*(.37-.451*cover),w-w*cover,0):w*(1-cover)*.5
   const wideY=h*.47-w*ratio*cover*.47
   const left=lerp(start.x-u*w*close,wideX,travel)
   const top=lerp(start.y-v*w*ratio*close,wideY,travel)
   at(page,left,top,z)
   const type=1-smooth(p,.13,.323)
   const byline=reduced?1:smooth(p,.765,.97)
   fade(words,type)
   fade(shade,1-smooth(p,.181,.466))
   fade(credit,byline)
   words.style.pointerEvents=type<.05?'none':''
   page.parentElement.style.setProperty('--credit',byline)
   const exposed=!!moving&&p>.119&&p<.668
   frame.classList.toggle('lift',exposed)
   if(!exposed){fade(dot,0);return}
   // The dot never travels on its own. As the line clears, the ink takes
   // the shape of the existing relief and gives way to the actual paper.
   const pixel=w*z/sheet.w,press=smooth(p,.265,.501)
   const x=left+mark.x*pixel,y=top+mark.y*pixel
   const sw=lerp(start.d,mark.width*pixel,press)
   const sh=lerp(start.d,mark.height*pixel,press)
   dot.style.transform='translate3d('+x.toFixed(3)+'px,'+y.toFixed(3)+'px,0) rotate('+(-7*press)+'deg) scale('+sw/48+','+sh/48+') translate(-50%,-50%)'
   dot.style.setProperty('--soft',(press*(portrait?8:6.2)).toFixed(2)+'px')
   fade(dot,(1-.63*smooth(p,.298,.487))*(1-smooth(p,.478,.668)))
 })
}
