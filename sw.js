'use strict';
const REVISION="e64bd73cc019fcb797ac";
const STATIC_INTEGRITY={"/grove-mobile/_expo/static/js/web/index-1237a210da6dcf3658c883f182ec650b.js": "1237a210da6dcf3658c883f182ec650b392d06766d33fc09c09b56d8cfb730e0", "/grove-mobile/favicon.ico.png": "a4e030697a7571b3e95d31860e4da55d2f98e5e861e2b55e414f45a8556828ba", "/grove-mobile/grove-icon-192.png": "17385efe89f5e3d055fd5ea0956d9849f7e5c6070d0f05dc07f1065de5d65a48", "/grove-mobile/grove-icon-512.png": "3df8d6b51c36063e3a7e6a3e1c21af722799bd7d3243c60c604070e168ff4229", "/grove-mobile/grove-icon.png": "606ed13cabf4eebef1e122704ca7afbc1078fcae6e4e9f139708ba597ef70e19", "/grove-mobile/": "5ecbd9c70b3616930d51c3477443078a8f282e14fef4d2976116750366ee9a1d", "/grove-mobile/manifest.webmanifest": "3f5a9a4e29c0b9e0c6d9ca257a06d2b3dfcd6e7e6272763514cdee2033f87950", "/grove-mobile/metadata.json": "aa5f19cc84d41c0f8c70ececb2bc82e863227ea1e121632aca879eb616056991"};
const STATIC_URLS=Object.keys(STATIC_INTEGRITY);
const CACHE='grove-mobile-pages-'+REVISION;
const known=new Set(STATIC_URLS);
async function verified(response,url){
  if(!response.ok || response.redirected || response.type==='opaque' || response.type==='opaqueredirect')throw new Error('Static file unavailable');
  const type=response.headers.get('content-type')||'';
  if(url==='/grove-mobile/' && !/text\/html/i.test(type))throw new Error('Unexpected shell response');
  if(url.endsWith('.js') && !/javascript/i.test(type))throw new Error('Unexpected script response');
  if(url.endsWith('.webmanifest') && !/application\/manifest\+json|application\/json/i.test(type))throw new Error('Unexpected manifest response');
  const bytes=await response.arrayBuffer();
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(digest!==STATIC_INTEGRITY[url])throw new Error('Static file integrity mismatch');
  // Cache the exact bytes that passed verification, retaining the origin security headers.
  const headers = new Headers(response.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  return new Response(bytes, {headers});
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    try{
      // Only immutable app files are included: never account APIs, login pages or focus data.
      for(const url of STATIC_URLS){
        const response=await fetch(new Request(url,{cache:'no-store',credentials:'same-origin'}));
        await cache.put(url,await verified(response,url));
      }
    }catch(error){await caches.delete(CACHE);throw error;}
    // Updates activate only after old Grove pages close; never interrupt a running session.
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())if(name.startsWith('grove-mobile-pages-')&&name!==CACHE)await caches.delete(name);
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin)return;
  const pathname=(url.pathname==='/grove-mobile/index.html'?'/grove-mobile/':url.pathname);
  if(!known.has(pathname))return;
  if(url.search && !(pathname==='/grove-mobile/' && url.search==='?source=homescreen'))return;
  // Auth callbacks and all API routes bypass this worker. Navigating elsewhere never receives the app shell.
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const saved=await cache.match(pathname);
    if(saved)return saved;
    return verified(await fetch(request),pathname);
  })());
});
