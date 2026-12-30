import {proofmark} from './proofmark.mjs'
import {feedScene} from './feed.mjs'
import {img,icon,stamp,chapter,slider,reel,play} from './frames.mjs'

function split(ctx,i,at,tag='em'){
 const {esc,text,lang}=ctx
 const s=text(i),n=s.indexOf(at[lang])
 if(n<1)throw Error('Falta la referencia de corte de '+i+' · '+lang)
 return esc(s.slice(0,n))+'<'+tag+'>'+esc(s.slice(n))+'</'+tag+'>'
}
function trial(ctx){
 const {copy,p,ui}=ctx
 return stamp('game','exam',`<div id="desk" data-mode="ready">
  <div class="trial">
   <div class="welcome"><h3 data-copy="11">${copy(11)}</h3>${p(12)}</div>
   <div class="handful"></div>
   <div class="begin"><button class="cta" data-begin>${ui.start} ${icon('right')}</button><a href="#ii" class="simple">${ui.read} ${icon('down')}</a></div>
  </div>
  <div class="assessment" hidden></div><div class="distribution" hidden></div>
  <div class="sr" id="vote-info" role="status"></div>
 </div>`)
}
function quality(ctx){
 const {p,ui,head,lang,works,path}=ctx
 const cn=works.find(x=>x.id==='cn-1960')
 const reference=`<svg class="cn" aria-hidden="true" viewBox="-4 -4 88 38"><path fill="none" stroke="currentColor" stroke-width="6" d="${path}"/></svg>`
 const quote=split(ctx,3,{es:'incluso si',pt:'mesmo que',en:'even if'})
 return chapter(ctx,0,`
 <div class="station">
   <div class="pin">
     <div class="platform">
       <div class="land">${img('film/train.webp',ui.train,'train','width="5280" height="3520"')}</div>
       <div class="smoke"></div>
       <div class="train-heading">${head(0)}${p(3,'opening-line',quote)}</div>
       <div class="train-source note">Homewood, Illinois <span>G Pei · 2025</span></div>
     </div>
     <div class="draft">
       <figure class="paper">
        ${img('film/pencil.webp',ui.pencil)}
        <figcaption class="note">Allan Fleming · James Valkus <span>c. 1959</span></figcaption>
       </figure>
       <div class="draft-text">${p(4,'statement')}${p(5,'body')}</div>
     </div>
   </div>
 </div>
 ${stamp('proof','judgment',`<div class="inspection">
   <div class="measure">
    <div class="negative-space">${reference}<i></i><i></i></div>
    <div class="weight"><div class="note"><a href="${cn.url}" ${ctx.open}>Canadian National · 1960 ${icon('out')}</a><button class="original" data-reset aria-label="${ui.reset}">${icon('replay')}</button></div>
    <label class="weight-line"><span>${ui.weight}</span><input aria-label="${ui.weight}" type="range" min="2" max="10" step=".05" value="6"></label></div>
   </div></div>
   <div class="reading">${p(6,'body')}${p(7,'body')}</div>`)}
 ${stamp('public','conclusion',`<div class="intertitle">${p(8,'body')}${p(9,'rhetorical')}${p(10,'body')}</div>`)}
 ${trial(ctx)}`)
}
export function essay(ctx){return quality(ctx)+practice(ctx)+framework(ctx)+deterioration(ctx)+responsibility(ctx)}

function practice(ctx){
 const {ui,p,head}=ctx
 const figure=split(ctx,16,{es:'mucho antes',pt:'muito antes',en:'long before'})
 const studio=`<section class="academy">
  <figure class="academy-image">
   <div class="acad-crop">${img('film/page.webp',ui.study,'chalk','width="2520" height="3418"')}</div>
   <figcaption class="note"><span>Michelangelo · The Met, 24.197.2</span></figcaption>
  </figure>
  <div class="academy-text">
   <div class="academy-intro">${head(1)}${p(16,'opening-line',figure)}</div>
   <div class="academy-follow">${p(17,'body')}${p(18,'body')}</div>
  </div>
 </section>`
 const distance=stamp('gap','spaces',`<div class="pin dark">
   <div class="void" aria-hidden="true">
    <span>Mind</span> <span><em>the</em> Gap</span>
    <i class="measure-rule"></i><i class="orb"></i><i class="orb"></i>
   </div>
   <div class="gap-types">${p(20,'body')}
    <input class="gap-input" type="range" min="0" max="100" value="52" aria-label="${ui.gapSlider}">
   </div>
 </div>`)
 const match=stamp('practice','footwork',`<div class="pin">
    <div class="split-image">
      <figure class="pigment">${img('film/chapel.webp',ui.wall,'chapel','width="3330" height="4995"')}</figure>
      <figure class="crayon">${img('film/page.webp',ui.study,'thumb','width="2520" height="3418"')}</figure>
    </div>
    <div class="plate-credit note">Michelangelo <span>· The Met, 24.197.2</span></div>
    <div class="seam">
      ${slider(ui.sweep,50,'between')}
      <div class="split-credit"><span>${ui.paper} · The Met</span><span>${ui.mural} · © Jörg Bittner Unna</span></div>
    </div>
    <div class="reveal-work">
     ${p(23,'rhetorical')}
     <div class="note">${ui.wall} <span>· Michelangelo</span></div>
    </div>
 </div>
 <div class="practice-reading">${p(21,'body')}${p(22,'body')}</div>
 ${stamp('prints','sibyl','')}`)
 return chapter(ctx,1,studio+distance+match)
}

function framework(ctx){
 const {ui,head,copy,text,signature,esc,p}=ctx
 const letters=[...'TASTE'].map((c,i)=>{
   const s=text(i+26),stop=s.indexOf('. ')+1
   if(!stop||!s.startsWith(c+' · '))throw Error('TASTE · '+i)
   return {c,i,verb:s.slice(4,stop),body:s.slice(stop).trim()}
 })
 const aisle=letters.map(({i})=>`<span class="stop" id="step${i+1}" data-step style="--step:${i}" tabindex="-1"></span>`).join('')
 const sheets=letters.map(({c,i,verb,body})=>`<li class="command" data-folio="${i}">
  <span class="folio-stock">${img('film/folio-'+i+'.webp','','blind')}</span>
  ${p(26+i,'',`<a data-choice aria-controls="verb-${i}"><span class="sr">${c} · </span>${esc(verb)}</a> <span class="explanation" id="verb-${i}"><span>${esc(body)}</span></span>`)}
 </li>`).join('')
 return chapter(ctx,2,stamp('method','method',`
   <div class="pin">
     <div class="block-type" aria-hidden="true">${img('film/folio-0.webp')}<canvas width="1200" height="1400"></canvas></div>
     <div class="framework">
       <div class="maker">${head(2)}${p(25,'',copy(25).replace('PabloZarate™',signature))}</div>
       <ol class="verbs" aria-label="TASTE">${sheets}</ol>
     </div>
   </div>${aisle}`))
}

function title(ctx,i){
 const raw=ctx.text(i),at=raw.indexOf(': ')+1
 const lines=ctx.esc(raw.slice(at)).trim().replace(/\? /,'?</span> <span>')
 return `<h3 class="consequence" data-copy="${i}"><small>${ctx.esc(raw.slice(0,at))}</small> <span>${lines}</span></h3>`
}
function filming(ctx){
 const {ui}=ctx
 return `<div class="roll-label note"><a href="https://archive.org/details/Printing1947" ${ctx.open}>Printing · 1947 ${icon('out')}</a>
 <button class="soundless" aria-label="${ui.pause}">${icon('pause')}${icon('play')}</button></div>`
}
function kerning(ctx){
 const {p,head,ui}=ctx
 return `<div class="proofread">
   <div class="pin">
    <div class="footage">${reel(6)}<div class="veil"></div>
     <div class="proof-heading">${head(3)}${p(32,'opening-line')}</div>${filming(ctx)}
    </div>
    <div class="press-sheet"></div>
   </div>
 </div>
 ${stamp('kerning','typesetter',`<div class="pin">
  <div class="pair">
   <div class="macrotype" role="img" aria-label="${ui.issue}">
    <div class="word" lang="en" aria-hidden="true"><span>ke<span class="r">r</span></span><span class="ning">ning</span>${proofmark(ctx.lang)}
     <svg class="birome" viewBox="0 0 300 250" fill="none" stroke="currentColor" aria-hidden="true">
       <path pathLength="1" d="M169 25C151 22 128 23 104 26 39 33 1 82 16 141c14 58 82 68 147 59 59-9 97-57 78-111C232 58 196 38 148 36 79 32 31 60 16 111"/>
       <path pathLength="1" d="M286 240q-23-31-44-49C232 181 221 179 215 177l17 23m-15-22q12 1 28 6"/>
       <path pathLength="1" d="M291 224q2 7 0 21 4-17 10-23 5-4 3 16 8-20 11-18c3 0 1 16 7 16l5-5m-4-18c0-11 12-13 16-9 6 9-8 12-7 22m1 8 1-1"/>
       <circle class="ink-nib" r="0" fill="currentColor" stroke="none"/>
     </svg>
    </div>
   </div>
   <label class="space-control"><span>${ui.step}</span><input class="gap-input" type="range" min="0" max="100" value="100" aria-label="${ui.spacing}"></label><span class="sr" id="kerning-result" role="status"></span>
  </div>
  <div class="kerning-words">${p(34,'statement')}${p(35,'body')}</div>
 </div>`)}`
}
function marks(ctx){
 const {p,ui,pairs,esc}=ctx
 return stamp('marks','blanding',`<div class="pin">
  <div class="mark-text">${title(ctx,36)}${p(37,'body')}</div>
  <div class="board-path"><div class="comparison">
    <div class="lab-stamps">${pairs.map((w,k)=>`<figure class="identity">
      <div class="prototypes">${img('pairs/'+w.before,esc(w.name)+' · '+ui.before,'old') }${img('pairs/'+w.after,esc(w.name)+' · '+ui.after,'new')}</div>
      <figcaption><a href="${w.url}" ${ctx.open}>${w.year} ${icon('out')}</a></figcaption>
    </figure>`).join('')}</div>
    <div class="two-versions"><button data-when="0">${ui.before}</button><input type="range" min="0" max="100" value="0" aria-label="${ui.compare}"><button data-when="100">${ui.after}</button></div>
  </div></div>
 </div>`)
}
function cafes(ctx){
 const {p,places,ui,esc}=ctx
 return stamp('cafes','interiors',`<div class="city-text">${title(ctx,39)}${p(40,'body')}</div>
  <div class="city-track">
   <div class="pin">
    <div class="camera-room">
     ${places.map((info,k)=>`<figure class="table" data-cafe="${k}">
       <div class="local">${img('places/'+info.file,ui.albums[k])}<div class="where">
        <b>${ui.city[k]}</b>
        <a href="${info.url}" ${ctx.open}>${esc(info.name)} ${icon('out')}</a>
        <span>© ${info.author}</span>
       </div></div>
     </figure>`).join('')}
    </div>
    <nav class="shutter-controls">
     <button class="unmask" aria-pressed="false">${ui.show}</button>
     <div class="frames">${places.map((place,k)=>`<button data-room="${k}">0${k+1}</button>`).join('')}</div>
     <button class="triplet" aria-pressed="false">${ui.together}</button>
    </nav>
   </div>
  </div>`)
}
function overload(ctx){
 const {p,ui}=ctx
 return stamp('slop','noise',`<div class="vulgar">${title(ctx,42)}${p(43,'body')}</div>
  <div class="rollers">
   <div class="projected">
     ${feedScene(ctx)}
   </div>
   <div class="gutter">
     ${p(44,'body')}${p(45,'body')}${p(46,'body')}
   </div>
  </div>`)
}
function truck(ctx){
 const {p,ui}=ctx
 return stamp('truck','truck',`<div class="truck-release">
  <div class="pin">
    <figure class="car-plate">
     <div class="metal">${img('film/sonoma.webp',ui.truck,'truck-frame','width="2800" height="2100"')}</div>
     <figcaption class="note">Sonoma, California <span>© Sarah Stierch</span></figcaption>
    </figure>
    <div class="truck-words">${p(48,'statement')}<div class="meter" id="tester"></div><div class="sr" id="test-status" aria-live="polite"></div></div>
  </div>
 </div>
 <div class="truck-end">${p(50,'body')}</div>`)
}
function deterioration(ctx){
 return chapter(ctx,3,kerning(ctx)+marks(ctx)+cafes(ctx)+overload(ctx)+truck(ctx))
}

function responsibility(ctx){
 const {head,ui,p,text,lang,esc}=ctx
 const lead=split(ctx,53,{es:'Desde lo',en:'In how',pt:'Do emocional'})
 const statement=stamp('responsibility','touch',`<div class="pin">
   <div class="role">
    ${head(4)}
    ${p(53,'opening-line',lead)}
   </div>
   <figure class="leaf">
    ${img('film/braille.webp',ui.raised,'embossed','width="3872" height="2592"')}
    <div class="penumbra" aria-hidden="true"></div>
    <figcaption class="note">${ui.braille} <span>· © Stefan Malmesjö</span></figcaption>
   </figure>
   <span class="paper-stop" aria-hidden="true"></span>
 </div>`)
 const consequence=ctx.copy(57).split(/\s*\n\s*/)
 if(consequence.length!==2)throw Error('Care · '+lang)
 const workshop=`<section class="impact">
   ${p(54,'body')}${p(55,'rhetorical')}
  </section>
  <section class="reconsider">
   <div class="cutting">
     <div class="takes">${reel(2)}${reel(5,'silent')}</div>${filming(ctx)}
   </div>
   <div class="care">${p(56,'body')}<div class="body alternatives" data-copy="57"><p>${consequence[0]}</p> <p>${consequence[1]}</p></div></div>
  </section>
  <div class="value">${p(58,'rhetorical')}</div>`
 const echo=split(ctx,59,{es:'Y resulta',en:'Turns out',pt:'Acontece que'},'span')
 const scene=stamp('others','spectators',`<div class="pin">
    <div class="vantage">
     ${img('film/chapel.webp',ui.wall,'return-to-sibyl','width="3330" height="4995"')}
     ${img('film/ceiling.webp',ui.ceiling,'ceiling','width="4000" height="1766"')}
     ${img('film/vault.webp',ui.ceiling,'vault','width="2610" height="3915"')}
     ${img('film/public.webp',ui.watchers,'public','width="2850" height="5271"')}
     <div class="falloff"></div>
    </div>
    ${p(59,'statement','<span>'+echo.replace('<span>', '</span><span>'))}
    <div class="look-at note">${ui.chapel}<span>© KatieThebeau</span></div>
 </div>`)
 const finale=stamp('last','closing',`<div class="last-line">${p(62,'opening-line',split(ctx,62,{es:'Y a medida',pt:'E, à medida',en:'And as'},'span'))}
   ${play(ui,true)}</div>`)
 return chapter(ctx,4,statement+workshop+scene+finale)
}
