// A tap may precede the module or even the iframe. Unlock audio synchronously
// inside the original user gesture, then hand the same context to the film.
const frame=document.querySelector('#cover iframe')
function arm(event){
 const button=event.target.closest('[data-play]')
 if(!button)return
 if(!frame.contentWindow?.prelude){
   try{
     frame.tasteAudio??=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})
     frame.tasteAudio.resume().catch(()=>{})
   }catch{/* The film retains its own media-error and retry controls. */}
   if(!frame.hasAttribute('src'))frame.src=frame.dataset.url
 }
 if(!document.documentElement.classList.contains('ready')){
   frame.tasteStart=button
   button.setAttribute('aria-busy','true')
 }
}
document.addEventListener('click',arm,true)
frame.addEventListener('filmready',()=>{
 document.removeEventListener('click',arm,true)
},{once:true})

// A failed module request still leaves the reader a complete essay.
// Deferred modules settle before DOMContentLoaded. Use the same in-flow
// layout and selection of illustrations as the script-free edition.
document.addEventListener('DOMContentLoaded',()=>{
 if(document.documentElement.classList.contains('ready'))return
 document.removeEventListener('click',arm,true)
 const sheet=document.createElement('link')
 sheet.rel='stylesheet'
 sheet.href='/taste/read.css'
 sheet.onload=()=>{
   for(const picture of document.querySelectorAll('main img[data-src]')){
     if(picture.nextElementSibling?.tagName!=='NOSCRIPT')continue
     picture.src=picture.dataset.sized||picture.dataset.src
     picture.removeAttribute('data-src')
   }
   document.getElementById(location.hash.slice(1))?.scrollIntoView()
 }
 document.head.append(sheet)
},{once:true})
