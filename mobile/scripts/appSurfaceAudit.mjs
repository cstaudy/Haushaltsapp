// Dependency-free structural audit of the canonical Expo app.
// This is NOT a runtime, device, browser or E2E test.
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
export function auditAppSurface(root){
 const findings=[];
 const add=(id,ok,detail)=>findings.push({id,status:ok?'PASS':'BLOCKED',detail});
 let app,pkg;
 try{app=readFileSync(resolve(root,'App.js'),'utf8');pkg=JSON.parse(readFileSync(resolve(root,'package.json'),'utf8'));}
 catch(e){return {ready:false,findings:[{id:'source',status:'BLOCKED',detail:e.message}]};}
 const tabs=['overview','accounts','analysis','fixed','more'];
 const subpages=['voice-preview','journal','entry','budgets','settings','shared','loans','setup','documents','storage','categories','modules','jointplan','savings'];
 const declared=app.match(/const mainTabs=\[([\s\S]*?)\];/);
 const subdeclared=app.match(/const subPages=\[([\s\S]*?)\];/);
 const tabNames=declared?[...declared[1].matchAll(/\[\s*['"]([^'"]+)['"]/g)].map(m=>m[1]):[];
 const subNames=subdeclared?[...subdeclared[1].matchAll(/['"]([^'"]+)['"]/g)].map(m=>m[1]):[];
 add('main-tabs',tabs.every(t=>tabNames.includes(t))&&new Set(tabNames).size===tabNames.length,'Five canonical main tabs declared exactly once');
 add('subpages',subpages.every(t=>subNames.includes(t))&&new Set(subNames).size===subNames.length,'Fourteen known secondary pages declared exactly once');
 const rendered=new Set([...app.matchAll(/page\s*===\s*['"]([^'"]+)['"]/g)].map(m=>m[1]));
 add('rendered-pages',[...tabs,...subpages].every(p=>rendered.has(p)),'Every declared canonical page has a conditional render branch');
 const moreMenu=app.match(/\{\[\['journal',[\s\S]*?\.filter\(\(\[id\]\)=>/);
 const menuIds=moreMenu?[...moreMenu[0].matchAll(/\[\s*['"]([^'"]+)['"]\s*,/g)].map(m=>m[1]):[];
 add('more-menu-reachability',subpages.every(p=>menuIds.includes(p))&&new Set(menuIds).size===menuIds.length,'All fourteen secondary pages are linked from the More menu without duplicate IDs');
 const imports=[...app.matchAll(/from\s*['"]([^'"]+)['"]/g)].map(m=>m[1]);
 const missing=[];
 for(const spec of imports.filter(s=>s.startsWith('./'))){
  const full=resolve(root,spec);
  const options=extname(full)?[full]:[full+'.js',full+'.jsx',full+'.mjs',resolve(full,'index.js')];
  if(!options.some(existsSync))missing.push(spec);
 }
 add('local-imports',missing.length===0,'Missing local imports: '+(missing.join(', ')||'none'));
 const deps={...pkg.dependencies,...pkg.devDependencies};
 const missingPackages=[...new Set(imports.filter(s=>!s.startsWith('.')).map(s=>s.startsWith('@')?s.split('/').slice(0,2).join('/'):s.split('/')[0]).filter(s=>s!=='react-native'&&!Object.hasOwn(deps,s)))];
 // react-native is checked separately, as the renderer and platform contract.
 add('package-imports',missingPackages.length===0&&typeof deps['react-native']==='string','Undeclared imports: '+(missingPackages.join(', ')||'none'));
 return {ready:findings.every(f=>f.status==='PASS'),findings};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
 const result=auditAppSurface(root);
 for(const f of result.findings)console.log('['+f.status+'] '+f.id+': '+f.detail);
 console.log(result.ready?'Source surface structurally complete; runtime NOT verified.':'Source surface BLOCKED; runtime NOT verified.');
 process.exitCode=result.ready?0:1;
}
