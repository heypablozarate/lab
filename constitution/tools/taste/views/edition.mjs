import {read} from './book.mjs'
import {metadata} from './meta.mjs'
import {assets as file,icon,play,point,worksFor} from './frames.mjs'
import {essay} from './essay.mjs'
const posterSet='/taste/film/sizes/opening-768.webp 768w, /taste/film/sizes/opening-1280.webp 1280w, /taste/film/0.webp 1920w'
const posterSizes='(max-aspect-ratio:1/1) and (min-height:461px) 156vw, 111vw'
function locale({langs,ui,lang,urlFor}){
 return `<nav class="locale" aria-label="${ui.language}">${Object.entries(langs).map(([k,name])=>k===lang?`<span lang="${k}" aria-current="true">${k}</span>`:`<a href="${urlFor(k)}" lang="${k}" hreflang="${k}" data-locale="${k}" aria-label="${k.toUpperCase()} · ${name}">${k}</a>`).join('')}</nav>`
}
function index(ctx,isMenu=false){
 const {ui,chapters,signature,text,esc}=ctx
 const links=chapters.map(({n,name,id,k})=>`<a href="#${id}" class="toc-link"><span>${n}.</span> <b ${k===1?'lang="en"':''}>${esc(name)}</b>${icon('out')}</a>`).join('')
 return `<div class="list-frame">
  <div class="front">
    <div class="forme">
      <div class="impression">
        <img class="lockup" data-src="${file}film/forme.webp" width="1920" height="1132" lang="en" alt="Thoughts on Taste" draggable="false">
        <canvas class="contact" aria-hidden="true" width="1440" height="849"></canvas>
      </div>
      <svg class="movable" viewBox="0 0 1440 849" aria-hidden="true" focusable="false">
       <path d="M145 340 433 358 362 678 54 654Z"/>
       <path d="M433 358 649 372 592 695 362 678Z"/>
       <path d="M649 372 825 382 781 709 592 695Z"/>
       <path d="M825 382 998 393 967 723 781 709Z"/>
       <path d="M998 393 1214 406 1200 740 967 723Z"/>
      </svg>
    </div>
    <div class="imprint">
      <p class="by" ${isMenu?'':'data-copy="0"'}>${esc(text(0)).replace('PabloZarate™',signature)}</p>
${isMenu?'':`      <button class="rewatch" data-play>${icon('replay')}${icon('play')} ${ui.play}</button>`}
    </div>
  </div>
  <nav class="list" aria-label="${ui.contents}"><div class="list-bar">${ui.contents}</div>${links}</nav>
 </div>`
}
function title(ctx){
 const {lang,ui,url,esc}=ctx
 const words=ui.title.split(/\s+/)
 const heading=words.length<3 ? esc(ui.title)+point
   : `<span>${esc(words[0])}</span><br> <span><span class="title-line"><em>${esc(words.slice(1,-1).join(' '))}</em> ${esc(words.at(-1))}</span>${point}</span>`
 return `<header id="rail">
  <a class="mast" href="#cover">${esc(ui.title)}${point}</a>
  ${locale(ctx)}
  <button class="open-index" aria-haspopup="dialog">${ui.contents} ${icon('menu')}</button>
 </header>
 <section id="cover" data-step>
  <div class="cover-page">
    <div class="chase" aria-hidden="true">
      <img class="first-frame" fetchpriority="high" srcset="${posterSet}" sizes="${posterSizes}" src="${file}film/0.webp" width="1920" height="1132" alt="">
      <video id="type" width="1920" height="1132" muted playsinline disablepictureinpicture preload="none" data-url="${file}film/type.mp4"></video>
      <canvas class="track" width="1920" height="1132"></canvas>
    </div>
    <div class="legends">
      <div class="house"><a href="${url}" class="back" lang="en">${icon('left')} The Designer’s Constitution</a>${locale(ctx)}</div>
      <div class="title-group">
        <h1>${heading}</h1>
        ${play(ui)}
      </div>
      <a class="start" href="#contents">${icon('down')}<span>${ui.startReading}</span></a>
    </div>
    <div class="gate"><video class="through-stop" muted playsinline disablepictureinpicture disableremoteplayback preload="none" data-url="${file}film/stop.mp4" aria-hidden="true"></video></div>
    <div class="toc">${index(ctx)}</div>
  </div>
  <div id="contents" data-step tabindex="-1"></div>
  <div class="film-layer" role="dialog" aria-modal="true" aria-label="We shape each other">
   <iframe tabindex="-1" aria-hidden="true" allow="autoplay; fullscreen" title="We shape each other" fetchpriority="low" data-url="/taste/opening.html?lang=${lang}"></iframe>
   <button class="skip">${ui.skip} ${icon('down')}</button>
   <div id="notice" role="alert"></div>
  </div>
 </section>`
}
function footer(ctx){
 const {signature,url,ui}=ctx
 return `<footer id="end" data-step>
   <div class="last-frame">
    <div class="colophon" data-phase="ready">
      <div class="strike">
       <video muted playsinline preload="none" disablepictureinpicture disableremoteplayback aria-hidden="true" data-base="${file}film/strike"></video>
       <img lang="en" class="final-print" width="2640" height="1760" loading="lazy" alt="Thoughts on Taste" draggable="false">
      </div>
      <button class="strike-control" aria-label="${ui.playEnding}">${icon('pause')}${icon('play')}${icon('replay')}</button>
    </div>
    <div class="after"><nav><a href="${url}">${ui.official} ${icon('out')}</a>
    <a href="https://pablozarate.com/manifesto">${ui.manifesto} ${icon('out')}</a>
    <button id="share">${ui.share} ${icon('out')}</button>
    <button id="sources" aria-haspopup="dialog">${ui.sources}</button></nav>
    <div class="signed"><div>${ui.love} ${signature}</div><a href="#cover" aria-label="${ui.top}">${icon('up')}</a></div></div>
   </div>
 </footer>`
}
function dialogs(ctx,media){
 const {ui,esc,works,pairs,open}=ctx
 const lines=[
   ['Printing','Holmes (Burton) Films, Inc. · Prelinger Archives · 1947','https://archive.org/details/Printing1947'],
   ...media.map(w=>[w.name+' · '+w.year,w.author,w.url]),
   ...pairs.map(w=>[w.name+' · '+w.year,w.source,w.url]),
   ...works.map(w=>[w.name+' · '+w.year,w.author||w.source,w.url])
 ].map(([name,who,url])=>`<a href="${esc(url)}" ${open}><b>${esc(name)}</b><span>${esc(who)}</span>${icon('out')}</a>`).join('')
 return `<dialog id="menu" aria-label="${ui.contents}"><button class="close-index" aria-label="${ui.close}" autofocus>${icon('close')}</button>${index(ctx,true)}</dialog>
 <dialog id="credits" aria-labelledby="sources-title"><div class="credit-top"><h3 id="sources-title">${ui.sources}</h3><button class="close-credit" aria-label="${ui.close}" autofocus>${icon('close')}</button></div>
 <div class="bibliography">${lines}</div><div class="licenses">© Jörg Bittner Unna · <a href="https://creativecommons.org/licenses/by/3.0/" ${open}>CC BY 3.0</a><br>© Sarah Stierch · <a href="https://creativecommons.org/licenses/by/4.0/" ${open}>CC BY 4.0</a><br>© Stefan Malmesjö · <a href="https://creativecommons.org/licenses/by/2.0/" ${open}>CC BY 2.0</a><br>KatieThebeau · <a href="https://creativecommons.org/licenses/by/2.0/" ${open}>CC BY 2.0</a></div></dialog>`
}
export function render(env){
 const ctx=read(env),{lang,ui,works,places}=ctx,media=worksFor(ctx)
 return `<!doctype html>
<html lang="${ui.tag}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="preload" imagesrcset="${posterSet}" imagesizes="${posterSizes}" as="image" fetchpriority="high">
<link rel="preload" href="${file}${env.bundle.css}" as="style" fetchpriority="low">
<link rel="modulepreload" href="${file}${env.bundle.js}" fetchpriority="low">
<meta name="theme-color" content="#100f0e">
<link rel="alternate" type="text/plain" href="https://constitution.design/llms.txt" title="The Designer’s Constitution">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="icon" href="${file}icon.svg">
<link rel="preload" href="/assets/fonts/timeless-text/TimelessTextVF.woff2" as="font" type="font/woff2" crossorigin fetchpriority="low">
<link rel="preload" href="/assets/fonts/timeless-grotesk/TimelessGroteskVF.woff2" as="font" type="font/woff2" crossorigin fetchpriority="low">
<link rel="preload" href="/assets/fonts/timeless-text/TimelessText-LightItalic.woff2" as="font" type="font/woff2" crossorigin fetchpriority="low">
${metadata(ctx,env.bundle.og)}
<style>${env.bundle.critical}</style>
<script type="module" src="${file}${env.bundle.js}"></script>
</head>
<body>
 ${title(ctx)}
 <script>${env.bundle.gesture}</script>
 <link rel="stylesheet" href="${file}${env.bundle.css}">
 <noscript><link rel="stylesheet" href="/taste/read.css"></noscript>
 <main>${essay(ctx)}</main>
 ${footer(ctx)}
 ${dialogs(ctx,media)}
 <script type="application/json" id="local">${JSON.stringify({ui,works,places}).replaceAll('<','\\u003c')}</script>
</body></html>`
}
