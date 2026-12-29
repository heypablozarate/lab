// Explicit authoring step for changed masters only. The regular HTML build
// reuses these files so CI never re-encodes approved artwork.
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {createRequire} from 'node:module'
const sharp=createRequire(import.meta.url)('sharp')
const folder=fileURLToPath(new URL('../../taste/film/',import.meta.url))
const output=folder+'sizes/'
await mkdir(output,{recursive:true})
async function deliver(name,width,height,quality,label=name){
 const {size}=await sharp(folder+name+'.webp').resize({width,height,fit:'inside',withoutEnlargement:true})
 .webp({quality,effort:5,smartSubsample:true}).toFile(output+label+'.webp')
 console.log(label,Math.round(size/1024)+' KiB')
}
// The moving camera can expose up to 156vw of the cover at portrait sizes.
await deliver('0',1280,1132,89,'opening-1280')
await deliver('0',768,1132,89,'opening-768')
for(const name of ['train','page','chapel','sonoma','public','ceiling','vault','braille']){
 await deliver(name,1536,2048,88)
}
