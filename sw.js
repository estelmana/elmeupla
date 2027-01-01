// Canvia VERSIO a cada actualització: el telèfon baixa la versió nova i descarta l'anterior.
const VERSIO='2027-01-01-4',PREFIX='elmeupla-',CAU=PREFIX+VERSIO;
const FITXERS=['./','estil.css','app.js','regles.js','config.js','nuvol.js','instrument-sans.woff2','manifest.webmanifest','icones/apple-touch-icon.png','icones/icona-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CAU).then(c=>c.addAll(FITXERS.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith(PREFIX)&&n!==CAU).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return; // les dades van directes al núvol
  e.respondWith(caches.open(CAU).then(async c=>(await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true}))||fetch(r)));
});
