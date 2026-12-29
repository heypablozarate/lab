// A slow link changes speculative work only. A tap always gets the original film.
// Safari has no Network Information API. Also check what the poster cost to
// transfer, leaving the camera alone on a warm cache or a fast local network.
export const economise=()=>!!navigator.connection?.saveData
let measured
export function constrained(){
 const c=navigator.connection
 if(economise()||/2g|3g/.test(c?.effectiveType))return true
 if(measured===undefined){
   const poster=performance.getEntriesByName(document.querySelector('.first-frame')?.currentSrc||'')[0]
   if(poster?.responseEnd){
     const ms=poster.responseEnd-poster.responseStart
     const kbps=8*poster.transferSize/Math.max(ms,1)
     // Even a slow phone can finish the 13 KB poster well before a large
     // screen would. Judge throughput after the first byte, excluding cache hits.
     measured=poster.transferSize>0&&ms>170&&(kbps<750||c?.downlink>0&&c.downlink<2.5)
   }
 }
 return measured===true
}
navigator.connection?.addEventListener?.('change',()=>{measured=undefined})
