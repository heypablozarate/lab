import {smooth,lerp} from './motion.js'

// Each matrix relates two actual photographs. Coordinates are normalized to
// their frames, so the selected landmark remains fixed at every aspect ratio.
// Matches, in order: the Sibyl's face, the central panels and the altar wall.
const subject=[1.5,1766/4000,1.5,5271/2850]
const flat=[1,0,0,1,0,0]
function registration(i,u,v,H){
 const F=subject[i],T=subject[i+1]
 const [a,b,c,d,e,f,g,h]=H
 const w=g*u+h*v+1,x=(a*u+b*v+c)/w,y=(d*u+e*v+f)/w
 // Express the camera about this common point, in units of image width.
 const A=(a-x*g)/w,B=(b-x*h)/w/F,C=(d-y*g)/w*T,D=(e-y*h)/w*T/F
 const m=Math.hypot(A,C),rotation=Math.atan2(C,A)
 const slant=(A*B+C*D)/(m*m),height=(D*A-B*C)/(m*m)
 function roll(t){
   if(!t)return flat
   const cos=Math.cos(rotation*t),sin=Math.sin(rotation*t)
   const k=lerp(1,height,t)
   return [cos,cos*slant*t-sin*k,sin,sin*slant*t+cos*k,t*g/w,t*h/(F*w)]
 }
 return {u,v,x,y,m,roll}
}
const detail=registration(0,.462,.368,[.0801545,-.0566648,.1648121,-.0299161,.2238129,.6189804,-.0373937,-.1044828])
const ceiling=registration(1,.614,.497,[-.3330419,.5494029,.2124341,-.8051506,.0335743,.7207618,-.7992354,.1520563])
const sanctuary=registration(2,.475,.809,[1.2383264,-.3822641,.4983453,.578551,1.3063891,-.5363186,.7386816,.4960643])

// Invert the four rays through the viewport corners. Bound the camera before
// applying its roll so that the edges of the source can never enter the frame.
function limit(aspect,q,u,v,x,y,M){
 const a=M[0],b=M[1],c=M[2],d=M[3],g=M[4],h=M[5]
 const det=a*d-b*c
 let min=0
 for(let i=0;i<4;i++){
   const xx=(i>>1)-x,yy=((i&1)-y)*aspect
   const dx=(xx*d-yy*b)/det,dy=(a*yy-c*xx)/det
   min=Math.max(min,g*dx+h*dy+Math.max(dx/(dx<0?-u:1-u),dy/(dy<0?-v:1-v)/q))
 }
 return min*1.004
}
function expose(el,w,h,q,u,v,x,y,s,M){
 const a=M[0],b=M[1],c=M[2],d=M[3],g=M[4],j=M[5]
 el.style.transformOrigin=(100*u)+'% '+(100*v)+'%'
 // Own a sufficiently large backing surface even when a phone is at a 1× scale.
 const real=el.classList.contains('ceiling')?Math.max(w,2660):Math.max(w,1350)
 el.style.width=real+'px'
 const dx=w*x-real*u,dy=h*y-real*q*v
 s*=w/real
 el.style.transform=`translate3d(${dx}px,${dy}px,0) matrix3d(${a*s},${c*s},0,${g/real},${b*s},${d*s},0,${j/real},0,0,1,0,0,0,0,1)`
}
const log=(a,b,t)=>Math.exp(lerp(Math.log(a),Math.log(b),t))
// The three seams have a fixed field of view for each aspect ratio.
let aspect=-1,firstSize,secondSize,thirdSize
const detailEnd=detail.roll(1)
function resize(ratio){
 aspect=ratio
 firstSize=Math.max(1.32,ratio*1.08,limit(ratio,subject[0],detail.u,detail.v,.5,.476,detailEnd))
 secondSize=Math.max(1.85,ratio*1.44,limit(ratio,subject[1],ceiling.u,ceiling.v,.5,.5,ceiling.roll(1)))
 thirdSize=Math.max(1.15,ratio*.925,limit(ratio,subject[2],sanctuary.u,sanctuary.v,.5,.62,sanctuary.roll(1)))
}
function layer(el,visible,opacity){
 const value=visible?'visible':'hidden'
 if(el.style.visibility!==value)el.style.visibility=value
 if(visible)el.style.opacity=opacity.toFixed(5)
}
// One composition, at the end of II and the beginning of V. Use the same
// hand and shoulder line, including the crop, when we return to the Sibyl.
export function sibylFrame(w,h){
 const portrait=w<=h&&h>460
 const right=portrait?1:.495,bottom=portrait?.615:1
 const scale=Math.max(right,h*bottom/(w*1.5))*1.018
 const v=Math.max(h*bottom*.5/(w*scale*1.5),portrait?.435:.452)
 return {right,bottom,scale,u:.5,v,x:right*.5,y:bottom*.5}
}
export function chapelCamera(images,w,h,p,start=1){
 const ratio=h/w
 if(start<1){
   const e=sibylFrame(w,h)
   const final=Math.max(1.71,ratio*1.55,limit(ratio,subject[0],detail.u,detail.v,.535,.452,flat))
   expose(images[0],w,h,subject[0],lerp(e.u,detail.u,start),lerp(e.v,detail.v,start),lerp(e.x,.535,start),lerp(e.y,.452,start),log(e.scale,final,start),flat)
   layer(images[0],true,1)
   for(let n=1;n<images.length;n++)layer(images[n],false,0)
   return 0
 }
 const move=lerp
 const stationary=(i,x,y,focusX,focusY,scale)=>expose(images[i],w,h,subject[i],x,y,focusX,focusY,scale,flat)
 function track(i,x,y,cx,cy,s,basis){
  const scale=Math.max(s,limit(ratio,subject[i],x,y,cx,cy,basis))
  expose(images[i],w,h,subject[i],x,y,cx,cy,scale,basis)
  return scale
 }
 // The detail tilts into the curvature of the vault.
 const A=smooth(p,.155,.228),B=smooth(p,.507,.528),C=smooth(p,.724,.754)
 if(ratio!==aspect)resize(ratio)
 if(p<.124){
   const turn=smooth(p,0,.089),e=smooth(p,0,.124)
   const cx=move(.535,.50,e),cy=move(.452,.476,e)
   const first=track(0,detail.u,detail.v,cx,cy,log(Math.max(1.71,ratio*1.55),firstSize,e),detail.roll(turn))
   if(p>=.065)stationary(1,detail.x,detail.y,cx,cy,first/detail.m)
 }
 if(p>=.124&&B<1){
   const far=smooth(p,.124,.391),shift=far**2.31
   const u=move(detail.x,ceiling.u,shift),v=move(detail.y,ceiling.v,shift)
   const y=move(.476,.50,far),bank=smooth(p,.313,.507)
   const lift=firstSize/detail.m
   const mid=Math.max(2.56,ratio*2.42,secondSize*1.085)
   const scale=log(log(lift,mid,far),secondSize,smooth(p,.387,.507))
   const size=track(1,u,v,.5,y,scale,ceiling.roll(bank))
   if(A<1)expose(images[0],w,h,subject[0],detail.u,detail.v,
      .5+(detail.x-u)*size,y+(detail.y-v)*subject[1]/ratio*size,size*detail.m,detailEnd)
   if(B>0)stationary(2,ceiling.x,ceiling.y,.5,.5,size/ceiling.m)
 }
 if(B===1&&C<1){
   const shift=smooth(p,.528,.724),bank=smooth(p,.605,.724)
   const u=move(ceiling.x,sanctuary.u,shift),v=move(ceiling.y,sanctuary.v,shift)
   const cy=move(.5,.62,shift)
   const begin=secondSize/ceiling.m
   const size=track(2,u,v,.5,cy,log(begin,thirdSize,shift),sanctuary.roll(bank))
   if(C>0)stationary(3,sanctuary.x,sanctuary.y,.5,cy,size/sanctuary.m)
 }
 if(C===1){
   const t=smooth(p,.754,.955)
   const size=thirdSize/sanctuary.m
   track(3,move(sanctuary.x,.474,t),move(sanctuary.y,ratio>1?.512:.56,t),.5,move(.62,.5,t),log(size,Math.max(1.035,ratio/1.848),t),flat)
 }
 layer(images[0],A<1,1-A)
 layer(images[1],p>=.065&&B<1,1)
 layer(images[2],B>0&&C<1,B)
 layer(images[3],C>0,C)
 return C>.5?3:B>.5?2:A>.5?1:0
}
