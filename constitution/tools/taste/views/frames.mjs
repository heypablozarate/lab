export const assets='/taste/'
const vectors={
 left:'M21 12H3m8-8-8 8 8 8',right:'M3 12h18m-8 8 8-8-8-8',
 out:'M4 20 20 4M5 4h15v15',
 down:'M12 2v20M4 14l8 8 8-8',up:'M12 22V2m8 8-8-8-8 8',close:'M4 4l16 16M4 20 20 4',
 menu:'M1 7H23M1 12H23M1 17H23',play:'M6 3 20 12 6 21Z',pause:'M6 4h4v16H6zm8 0h4v16h-4z',
 replay:'M4.5 9a8.1 8.1 0 1 1 0 6M4 3v6h6',drag:'M15 7l5 5-5 5M9 7l-5 5 5 5'
}
export const icon=(n)=>`<svg class="ico ic-${n}" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${vectors[n]}"/></svg>`
export function img(file,alt='',cls='',extra='',loading='lazy'){
 const scaled=/^film\/(train|page|chapel|sonoma|public|ceiling|vault|braille)\.webp$/.test(file)
 const small=scaled?file.replace('film/','film/sizes/'):file
 const alternate=scaled?' data-sized="'+assets+small+'"':''
 // Readers without a script engine ignore loading=lazy. Send a single
 // print-quality illustration for each passage, not every matching cut.
 const duplicate=['thumb','return-to-sibyl','ceiling','vault'].includes(cls)
 const print=!alt||duplicate?'':`<noscript><img class="${cls}" src="${assets}${small}" alt="${alt}" loading="lazy" ${extra}></noscript>`
 return `<img class="${cls}" data-src="${assets}${file}"${alternate} alt="${alt}" decoding="async" loading="${loading}" draggable="false" ${extra}>${print}`
}
export const reel=(index,cls='')=>`<video class="roll ${cls}" data-poster="${assets}film/reel-${index}.webp" preload="none" loop muted playsinline disablepictureinpicture aria-hidden="true"><source src="${assets}film/reel-${index}.mp4" type="video/mp4"></video>`
export const stamp=(id,cls,html,tag='section')=>`<${tag} id="${id}" class="${cls}" data-step>${html}</${tag}>`
export const foil=(s)=>`<span class="foil">${s}</span>`
export const chapter=(ctx,k,html)=>`<article id="${ctx.chapters[k].id}" data-chapter="${ctx.chapters[k].n}" data-step>${html}</article>`
export const point='<i class="point" aria-hidden="true"></i>'
export const slider=(label,start=50,cls='')=>`<label class="drag ${cls}"><input type="range" min="0" max="100" value="${start}" aria-label="${label}"><span aria-hidden="true">${icon('drag')}</span></label>`
export const play=(ui,again=false)=>`<button class="play-film" data-play><span class="round">${icon(again?'replay':'play')}</span><span class="cue">${again?ui.replay:ui.play}</span><span class="runtime">00:40</span></button>`
export const worksFor=({ui,lang,places})=>{
 const sibyl='Michelangelo Buonarroti',photo='Jörg Bittner Unna · CC BY 3.0',met='The Metropolitan Museum of Art · CC0'
 const entries=[
  ['film/train.webp','Canadian National · Homewood',2025,'G Pei · Public Domain','https://commons.wikimedia.org/wiki/File:CN_freight_train_at_Homewood_station_August_2025.jpg',ui.train],
  ['film/pencil.webp','Canadian National · 2887712','c. 1959','Allan Fleming, James Valkus · Library and Archives Canada','https://recherche-research.bac-lac.gc.ca/eng/public/list/34151',ui.pencil],
  ['film/page.webp',ui.study,'c. 1510–11',sibyl+' · '+met,'https://www.metmuseum.org/art/collection/search/337497',ui.study],
  ['film/chapel.webp',ui.wall,'1508–12',sibyl+' · © '+photo,'https://commons.wikimedia.org/wiki/File:%27LibyanSibyl_Sistine_Chapel_ceiling%27_by_Michelangelo_JBU34.jpg',ui.wall],
  ...places.map((p,i)=>['places/'+p.file,p.name,ui.city[i],p.author+' · '+p.publisher,p.url,ui.albums[i]]),
  ['film/sonoma.webp','Tesla Cybertruck · Sonoma, California',2024,'© Sarah Stierch · CC BY 4.0','https://commons.wikimedia.org/wiki/File:Tesla_Cybertruck_-_April_2024_-_Sarah_Stierch_02.jpg',ui.truck],
  ['film/braille.webp',ui.braille,2010,'© Stefan Malmesjö · CC BY 2.0','https://commons.wikimedia.org/wiki/File:Reading_Braille.jpg',ui.raised],
  ['film/ceiling.webp',ui.ceiling,'1508–12',sibyl+' · Web Gallery of Art · Public Domain','https://commons.wikimedia.org/wiki/File:Sistine_ceiling.jpg',ui.ceiling],
  ['film/vault.webp',ui.ceiling,2011,'© '+photo,'https://commons.wikimedia.org/wiki/File:%27Sistine_Chapel_ceiling%27_by_Michelangelo_JBU21.JPG',ui.ceiling],
  ['film/public.webp',ui.chapel,2016,'KatieThebeau · CC BY 2.0','https://commons.wikimedia.org/wiki/File:Ceiling_of_the_Sistine_Chapel.jpg',ui.watchers]
 ]
 return entries.map(([file,name,year,author,url,alt])=>({src:assets+file,name,year,author,url,alt}))
}
