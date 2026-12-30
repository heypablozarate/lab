import {img} from './frames.mjs'

const captions={
 es:['Avanzar una imagen o girar la ruleta','Una tira interminable de imágenes se curva hasta formar una ruleta. A medida que gira, todos sus gajos terminan mostrando el mismo ojo.'],
 en:['Advance one image or spin the wheel','An endless strip of pictures curls into a wheel. As it spins, the same eye takes over every slice.'],
 pt:['Avançar uma imagem ou girar a roleta','Uma sequência infinita de imagens se curva e forma uma roleta. À medida que ela gira, o mesmo olho toma conta de todas as fatias.']
}

export function feedScene({lang,works}){
 const [action,description]=captions[lang]
 const still=works.find(w=>w.id==='we-can-do-it')
 return `<figure class="feed">
  ${img('works/'+still.file,'','feed-still')}
  <canvas aria-hidden="true"></canvas>
  <button hidden type="button" aria-label="${action}" aria-describedby="feed-caption"></button>
  <figcaption class="sr" id="feed-caption">${description}</figcaption>
 </figure>`
}
