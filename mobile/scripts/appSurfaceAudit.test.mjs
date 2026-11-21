import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {auditAppSurface} from './appSurfaceAudit.mjs';
const tabs=['overview','accounts','analysis','fixed','more'];
const pages=['voice-preview','journal','entry','budgets','settings','shared','loans','setup','documents','storage','categories','modules','jointplan','savings'];
function fixture(){
 const root=mkdtempSync(join(tmpdir(),'app-surface-'));
 mkdirSync(join(root,'src'));
 writeFileSync(join(root,'src','helper.js'),'export default 1;');
 const app=`import React from 'react';
import {View} from 'react-native';
import helper from './src/helper';
const mainTabs=${JSON.stringify(tabs.map(x=>[x,x,'*']))};
const subPages=${JSON.stringify(pages)};
const moreMenu={[${['journal',...pages.filter(p=>p!=='journal')].map(p=>`['${p}','icon','${p}','test']`).join(',')}].filter(([id])=>true)};
function App(){const page='overview'; return ${[...tabs,...pages].map(p=>`page==='${p}'`).join(' || ')};}
`;
 writeFileSync(join(root,'App.js'),app);
 writeFileSync(join(root,'package.json'),JSON.stringify({dependencies:{react:'1.0.0','react-native':'1.0.0'}}));
 return {root,app};
}
function finding(result,id){return result.findings.find(f=>f.id===id)?.status;}
test('canonical navigation and imports pass in complete fixture',()=>{
 const {root}=fixture();try{const result=auditAppSurface(root);assert.equal(result.ready,true);assert.equal(result.findings.length,6);}finally{rmSync(root,{recursive:true,force:true});}
});
test('missing local import is blocked',()=>{
 const {root,app}=fixture();try{writeFileSync(join(root,'App.js'),app.replace('./src/helper','./src/absent'));assert.equal(finding(auditAppSurface(root),'local-imports'),'BLOCKED');}finally{rmSync(root,{recursive:true,force:true});}
});
test('undeclared external dependency is blocked',()=>{
 const {root,app}=fixture();try{writeFileSync(join(root,'App.js'),app+"\nimport thing from 'unlisted-package';\n");assert.equal(finding(auditAppSurface(root),'package-imports'),'BLOCKED');}finally{rmSync(root,{recursive:true,force:true});}
});
test('missing declared tab is blocked',()=>{
 const {root,app}=fixture();try{writeFileSync(join(root,'App.js'),app.replace(JSON.stringify(tabs.map(x=>[x,x,'*'])),JSON.stringify(tabs.slice(1).map(x=>[x,x,'*']))));assert.equal(finding(auditAppSurface(root),'main-tabs'),'BLOCKED');}finally{rmSync(root,{recursive:true,force:true});}
});
test('missing page render is blocked',()=>{
 const {root,app}=fixture();try{writeFileSync(join(root,'App.js'),app.replace("page==='savings'","false"));assert.equal(finding(auditAppSurface(root),'rendered-pages'),'BLOCKED');}finally{rmSync(root,{recursive:true,force:true});}
});
test('missing package metadata blocks safely',()=>{
 const {root}=fixture();try{rmSync(join(root,'package.json'));const result=auditAppSurface(root);assert.equal(result.ready,false);assert.equal(finding(result,'source'),'BLOCKED');}finally{rmSync(root,{recursive:true,force:true});}
});
test('unreachable More menu page is blocked',()=>{
 const {root,app}=fixture();try{
  writeFileSync(join(root,'App.js'),app.replace("['savings','icon','savings','test']","['other','icon','other','test']"));
  assert.equal(finding(auditAppSurface(root),'more-menu-reachability'),'BLOCKED');
 }finally{rmSync(root,{recursive:true,force:true});}
});
