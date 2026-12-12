import {build} from 'esbuild';
import {mkdir,copyFile} from 'node:fs/promises';
const {HW_PROJECT_URL:url,HW_PUBLISHABLE_KEY:key}=process.env;
if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url||'') ||
    !/^sb_publishable_[\w-]+$/.test(key||'')) {
  throw Error('Expected HW_PROJECT_URL and a Supabase public publishable key');
}
await mkdir('dist',{recursive:true});
await build({entryPoints:['report.js'],bundle:true,minify:true,outfile:'dist/report.js',
  define:{PROJECT_URL:JSON.stringify(url),PUBLISHABLE_KEY:JSON.stringify(key)}});
for(const file of ['index.html','../css/site.css','../css/management.css','../assets/emblem.jpg'])
  await copyFile(file,'dist/'+file.split('/').at(-1));
