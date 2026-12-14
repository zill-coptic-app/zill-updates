// View-only demo host. Serves the Zill web app from the update channel's files plus a static base bundle.
// Read-only: it only performs GET requests for static files. No keys, no write paths, no notifications.
const SCOPE=new URL('./',self.location).pathname;      // /zill-updates/demo/
const ROOT=new URL('../',self.location).href;           // https://.../zill-updates/
const APP=SCOPE+'app/';
const MIME={html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json; charset=utf-8',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',mp3:'audio/mpeg',m4a:'audio/mp4',ttf:'font/ttf',otf:'font/otf',woff:'font/woff',woff2:'font/woff2',txt:'text/plain; charset=utf-8',gif:'image/gif',ico:'image/x-icon'};
let state=null,stateAt=0;
async function load(force){
  if(state&&!force&&Date.now()-stateAt<300000)return state;
  const base=await (await fetch('base-index.json',{cache:'no-cache'})).json();
  const overlay={};
  try{
    const m=await (await fetch(ROOT+'manifest.json',{cache:'no-store'})).json();
    const sh=m.shell;
    if(sh&&sh.files_url){
      const l=await (await fetch(ROOT+sh.files_url,{cache:'no-store'})).json();
      for(const e of l.files){ if(e.url) overlay[e.file_name]=e.url; }   // 2026-12-14: overlay every listed file, not only renamed ones, so the demo serves the current shell (the base bundle predates the Khulagi menu)
    }
  }catch(e){}
  state={base,overlay};stateAt=Date.now();return state;
}
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim());});
self.addEventListener('message',e=>{if(e.data==='refresh')stateAt=0;});
function reply(buf,type,req,extra){
  const h={'Content-Type':type,'Accept-Ranges':'bytes','Cache-Control':'no-cache'};
  const r=req.headers.get('range');
  if(r){const m=/bytes=(\d*)-(\d*)/.exec(r);if(m){const n=buf.byteLength;let s=m[1]===''?n-parseInt(m[2]):parseInt(m[1]);let en=m[1]===''||m[2]===''?n-1:Math.min(parseInt(m[2]),n-1);
    if(s<=en){h['Content-Range']=`bytes ${s}-${en}/${n}`;return new Response(buf.slice(s,en+1),{status:206,headers:h});}}}
  return new Response(buf,{status:200,headers:h});
}
self.addEventListener('fetch',ev=>{
  const u=new URL(ev.request.url);
  if(u.origin!==self.location.origin||!u.pathname.startsWith(APP))return;
  if(ev.request.method!=='GET'&&ev.request.method!=='HEAD'){ev.respondWith(new Response('read-only',{status:405}));return;}
  ev.respondWith((async()=>{
    let rel=decodeURIComponent(u.pathname.slice(APP.length));
    if(rel===''||rel.endsWith('/'))rel+='index.html';
    const ext=(rel.split('.').pop()||'').toLowerCase();
    const type=MIME[ext]||'application/octet-stream';
    const s=await load(false);
    try{
      if(s.overlay[rel]){
        const r=await fetch(ROOT+s.overlay[rel],{cache:'no-cache'});
        if(r.ok)return reply(await r.arrayBuffer(),type,ev.request);
      }
      const f=s.base.files[rel];
      if(f){
        const chunks=[];let tot=0;
        for(const [pi,off,len] of f){
          const r=await fetch(s.base.parts[pi],{headers:{Range:`bytes=${off}-${off+len-1}`},cache:'force-cache'});
          let b=await r.arrayBuffer();
          if(r.status===200)b=b.slice(off,off+len);   // server ignored Range
          chunks.push(new Uint8Array(b));tot+=b.byteLength;
        }
        const out=new Uint8Array(tot);let o=0;for(const c of chunks){out.set(c,o);o+=c.length;}
        return reply(out.buffer,type,ev.request);
      }
    }catch(e){return new Response('error',{status:502});}
    return new Response('not found',{status:404});
  })());
});
