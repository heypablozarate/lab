import {assets} from './frames.mjs'

const origin='https://constitution.design'
const languages={en:'en',es:'es',pt:'pt-BR'}
const locales={en:'en_US',es:'es_AR',pt:'pt_BR'}
const site='The Designer’s Constitution'
export const pagePath=lang=>(lang==='en'?'':'/'+lang)+'/taste'
const permalink=lang=>origin+pagePath(lang)

export function metadata({lang,ui,chapters,text,esc},card){
 const title=ui.title,canonical=permalink(lang)
 const description=text(3)+' '+text(0)+'.'
 const image=origin+assets+card
 const caption={
   en:'“Thoughts on Taste” in metal type with an orange period, signed PabloZarate™.',
   es:'«Thoughts on Taste» en tipos móviles de metal, con un punto naranja y la firma de PabloZarate™.',
   pt:'“Thoughts on Taste” em tipos móveis de metal, com um ponto laranja e a assinatura de PabloZarate™.'
 }
 const author={'@type':'Person','@id':'https://pablozarate.com/#person',name:'Pablo Zárate',alternateName:'PabloZarate™',url:'https://pablozarate.com/'}
 const cover={'@type':'ImageObject',url:image,width:1200,height:630,caption:site+' · '+caption[lang]}
 const variants=Object.keys(languages)
 const subject={'@type':'Article','@id':canonical+'#article',headline:title,url:canonical,mainEntityOfPage:canonical,
   inLanguage:ui.tag,author,description,image:cover,articleSection:chapters.map(c=>c.name),
   isPartOf:{'@type':'WebSite',name:site,url:origin+'/'},
   hasPart:chapters.map(c=>({'@type':'WebPageElement',name:c.name,url:canonical+'#'+c.id}))}
 const other=k=>({'@type':'Article','@id':permalink(k)+'#article',inLanguage:languages[k],url:permalink(k)})
 if(lang==='es')subject.workTranslation=['en','pt'].map(other)
 else subject.translationOfWork=other('es')
 const graph={'@context':'https://schema.org',...subject}
 const property=(key,value)=>'<meta property="'+key+'" content="'+esc(value)+'">'
 const attr=(key,value)=>'<meta name="'+key+'" content="'+esc(value)+'">'
 const alternate=k=>'<link rel="alternate" hreflang="'+(languages[k]||'x-default')+'" href="'+permalink(k||'en')+'">'
 return [
  '<title>'+esc(title)+' · PabloZarate™</title>',
  attr('description',description),attr('author','Pablo Zárate (PabloZarate™)'),
  attr('robots','index,follow,max-image-preview:large'),
  '<link rel="canonical" href="'+canonical+'">',
  ...variants.map(alternate),alternate(''),
  property('og:type','article'),property('og:site_name',site),property('og:title',title),
  property('og:url',canonical),property('og:description',description),property('og:locale',locales[lang]),
  ...variants.filter(k=>k!==lang).map(k=>property('og:locale:alternate',locales[k])),
  property('og:image',image),property('og:image:type','image/jpeg'),property('og:image:width','1200'),property('og:image:height','630'),
  property('og:image:alt',cover.caption),attr('twitter:card','summary_large_image'),attr('twitter:title',title),
  attr('twitter:description',description),attr('twitter:image',image),attr('twitter:image:alt',cover.caption),
  '<script type="application/ld+json">'+JSON.stringify(graph).replaceAll('<','\\u003c')+'</script>'
 ].join('\n')
}
