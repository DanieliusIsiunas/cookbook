// Bundle the small, public cookbook as a single offline snapshot per build.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const files = (await readdir("dist", { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name !== "sw.js")
  .map((entry) => entry.parentPath.slice(5) + "/" + entry.name)
  .sort();
const hash = createHash("sha256");
for (const file of files)
  hash.update(file).update(await readFile("dist/" + file));
const paths = files.map(
  (file) => "./" + file.replace(/^\//, "").replace(/index.html$/, ""),
);
await writeFile(
  "dist/sw.js",
  `
const cacheName='chef-os-${hash.digest("hex")}';
self.addEventListener('install',event=>event.waitUntil(
 caches.open(cacheName).then(cache=>cache.addAll(${JSON.stringify(paths)}))
));
self.addEventListener('activate',event=>event.waitUntil(
 caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('chef-os-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())
));
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return;
 event.respondWith(fetch(request).catch(async()=>{
 const hit=await (await caches.open(cacheName)).match(request,{ignoreSearch:true});
 return hit||Response.error();
 }));
});
`,
);
