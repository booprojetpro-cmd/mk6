// App installée : ce fichier ne garde aucune page ni aucun livre en mémoire, la version en ligne est toujours la bonne.
// Il sert seulement à afficher un écran propre quand il n'y a pas de réseau.
const HORS_LIGNE=`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>PROMET</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:18px;padding:24px;text-align:center;background:#fff;color:#0a0a0a;font:17px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}h1{margin:0;font:400 44px/1.05 Impact,"Arial Narrow",sans-serif;text-transform:uppercase}p{margin:0;max-width:30ch;color:#5b5860}button{font:inherit;font-weight:700;margin-top:8px;padding:16px 28px;border:0;border-radius:0;background:#0a0a0a;color:#fff}</style></head><body><h1>Pas de connexion</h1><p>Vérifiez votre réseau, puis réessayez. No connection: check your network and try again.</p><button onclick="location.reload()">Réessayer</button></body></html>`;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.mode!=='navigate')return;
  e.respondWith(fetch(e.request).catch(()=>new Response(HORS_LIGNE,{headers:{'Content-Type':'text/html; charset=utf-8'}})));
});
