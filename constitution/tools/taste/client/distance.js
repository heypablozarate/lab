import {clamp,lerp} from './motion.js'

// Sampled from feature motion in the WebPs. The opening push takes four
// 24-frame steps. Through the pan, shorten the steps where the filmed
// camera moves fastest and cap them at the ends to bound decode demand.
const track=[0,24,48,72,96,116,130,140,149,157,165,173,181,189,197,207,218,231,247,266,286]
// Equal intervals of pullback travel, with 20% frame distance to retain
// the nearly still exposures at each end.
const wide=[192,197.4,200.3,202.9,205.3,207.6,209.8,212.2,214.6,216.9,219.5,222.2,225.1,228.4,232.5,237.6,246]
function exposure(frames,distance){
  const i=Math.min(Math.floor(distance),frames.length-2)
  return lerp(frames[i],frames[i+1],distance-i)
}

// The short autoplay can hand off anywhere between 0 and 96. Invert
// the same map once so the first gesture starts on the visible frame.
export function entryFrame(held,t,portrait){
  const start=held/24
  const plate=exposure(track,lerp(start,track.length-1,clamp(t)))
  // When the push has finished, the vertical camera move already offsets
  // the pan in portrait. The frame clock then follows scroll one-to-one.
  return portrait?lerp(plate,lerp(held,286,clamp(t)),held/96):plate
}
export function typeFrame(position,pull){
  if(position>=4)return exposure(wide,clamp(pull)*(wide.length-1))
  // The lens crosses each serif faster than the middle of the letter.
  // A periodic fit preserves the exact stops and the slope across them.
  const phase=position*2*Math.PI
  return 48*(position-.0487*Math.sin(phase)+.005*Math.sin(2*phase))
}
