// Service worker du site. La page est cherchée sur le réseau d'abord (nouvelle version dès qu'elle est publiée),
// les images en cache d'abord (leur nom est leur empreinte : une image publiée ne change jamais).
const PAGE='cloche-page-V1.96',IMG='cloche-img'
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(PAGE).then(c=>c.addAll(['./','manifest.webmanifest','icone-180.png','icone-192.png?v=114','icone-512.png?v=114'])))})
self.addEventListener('activate',e=>{
 e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('cloche-page-')&&k!==PAGE)await caches.delete(k)
  await self.clients.claim()
 })())
})
// Toutes les images en arrière-plan, pour jouer hors ligne à n'importe quel chapitre. Lancé par la page après son
// chargement, jamais pendant l'activation : Safari retient les images de la page tant que l'activation n'est pas finie (V1.58).
let filling=null
async function fill(){
 try{const c=await caches.open(IMG),list=await (await fetch('img/liste.json',{cache:'no-store'})).json()
  const next=async()=>{for(let p;(p=list.shift());)if(!await c.match(p))await c.add(p).catch(()=>{})}
  await Promise.all([next(),next(),next()])}catch{}
}
self.addEventListener('message',e=>{if(e.data==='images'){filling=filling||fill().finally(()=>filling=null);e.waitUntil(filling)}})
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||url.origin!==location.origin)return
 if(/\/img\/[0-9a-f]{16}\.(webp|png)$/.test(url.pathname)){
  e.respondWith(caches.open(IMG).then(async c=>await c.match(e.request)||fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r})))
  return
 }
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(PAGE).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))))
})

