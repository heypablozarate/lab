const storageKey='taste03:ballot:v1'
const endpoint='/taste/vote'
const size=5
const score=x=>Number.isInteger(x)&&x>=0&&x<size

function voterKey(){
 // HTTP previews on the LAN may not expose randomUUID.
 if(crypto.randomUUID)return crypto.randomUUID()
 const bytes=crypto.getRandomValues(new Uint8Array(16))
 return Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
}

function shuffled(items){
 const list=[...items]
 for(let i=list.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[list[i],list[j]]=[list[j],list[i]]
 }
 return list
}

// Each kind gets a turn as the singleton in a 2 + 2 + 1 hand.
function deal(works){
 const piles=shuffled(['mark','object','poster']).map(kind=>
  shuffled(works.filter(w=>w.kind===kind).map(w=>w.id)))
 return piles.flatMap(single=>shuffled(piles.flatMap(pile=>
  pile.splice(0,pile===single?1:2))))
}

export function createBallot(works){
 const ids=works.map(w=>w.id)
 let saved
 try{saved=JSON.parse(localStorage.getItem(storageKey))}catch{}
 const returning=typeof saved?.key==='string'&&/^(?:[a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(saved.key)
 const key=returning?saved.key:voterKey()
 const valid=saved?.key===key&&Array.isArray(saved.order)&&saved.order.length===ids.length&&
  ids.every(id=>saved.order.includes(id))
 const order=valid?saved.order:deal(works)
 let start=valid&&Number.isInteger(saved.start)&&saved.start>=0&&saved.start<order.length&&
  saved.start%size===0?saved.start:0
 let step=0,votes={},percentages={},pending=null,revision=0

 function save(){
  try{localStorage.setItem(storageKey,JSON.stringify({key,order,start,step,votes,percentages}))}catch{}
 }
 function restore(data){
  if(!data.votes||typeof data.votes!=='object'||Array.isArray(data.votes))throw Error('Invalid ballot')
  const next={},totals={}
  for(const id of order){
   if(!Object.hasOwn(data.votes,id))continue
   const value=data.votes[id],row=data.percentages?.[id]??(data===saved?Array(size).fill(0):null)
   if(!score(value)||!Array.isArray(row)||row.length!==size||
    !row.every(n=>Number.isFinite(n)&&n>=0&&n<=100))throw Error('Invalid ballot')
   next[id]=value
   totals[id]=row
  }
  // A failed or incomplete sync can never erase confirmed progress.
  if(Object.keys(votes).some(id=>next[id]!==votes[id]))throw Error('Incomplete ballot')
  votes=next
  percentages=totals
  locate()
 }
 function locate(){
  // Older saves paused on the confirmed piece. Derive progress from votes,
  // keeping the results open until the reader chooses another round.
  const missing=order.findIndex(id=>!Object.hasOwn(votes,id))
  if(missing>=0&&missing<start)start=missing-missing%size
  step=missing<0?size:Math.min(size,missing-start)
 }
 if(valid){
  try{restore(saved)}catch{start=step=0}
 }
 save()

 function snapshot(){
  const round=order.slice(start,start+size)
  const more=start+size<order.length,complete=step===size
  // A return visit can offer a fresh hand without losing the last results.
  const offer=complete&&more?order.slice(start+size,start+size*2):round
  return {round,offer,index:Math.min(step,size-1),votes:{...votes},percentages:structuredClone(percentages),
   more,complete,started:round.some(id=>Object.hasOwn(votes,id))}
 }
 function pick(id){
  const from=step===size?start+size:start
  const at=order.indexOf(id,from)
  if(pending||at<0||at>=from+size||Object.hasOwn(votes,id))return snapshot()
  // Keep the confirmed prefix and the rest of this deal in their original order.
  start=from
  locate()
  const slot=start+step
  if(at>slot){
    order.splice(at,1)
    order.splice(slot,0,id)
  }
  save()
  return snapshot()
 }
 async function request(url,options){
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),10000)
  try{
   const response=await fetch(url,{signal:controller.signal,cache:'no-store',...options})
   if(!response.ok)throw Error('Vote HTTP '+response.status)
   return await response.json()
  }finally{clearTimeout(timeout)}
 }
 async function sync(){
  if(pending)return snapshot()
  const current=++revision
  try{
   const data=await request(endpoint,{headers:{'X-Taste-Key':key}})
   if(current!==revision)return null
   restore(data)
   save()
  }catch{
   // A more recent POST owns the UI. Ignore a stale GET, including its error.
   if(current!==revision)return null
   throw Error('Unable to refresh votes')
  }
  return snapshot()
 }
 async function vote(id,value){
  if(step===size||id!==order[start+step]||!score(value))throw Error('Invalid vote')
  if(Object.hasOwn(votes,id))return snapshot()
  if(pending)return pending
  ++revision // A GET started before this vote can no longer replace its result.
  pending=request(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({key,id,value})}).then(data=>{
    if(!Object.hasOwn(data.votes,id))throw Error('Vote not confirmed')
    restore(data)
    save()
    return snapshot()
   })
  try{return await pending}finally{pending=null}
 }
 function more(){
  if(step===size&&start+size<order.length){
   start+=size
   locate()
   save()
  }
  return snapshot()
 }
 return {snapshot,sync,vote,more,pick,returning}
}
