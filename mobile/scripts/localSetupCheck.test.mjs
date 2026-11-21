import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {checkLocalSetup} from './localSetupCheck.mjs';
function fixture(){
 const root=mkdtempSync(join(tmpdir(),'expo-setup-'));
 writeFileSync(join(root,'package.json'),JSON.stringify({name:'test-app',main:'expo/AppEntry'}));
 writeFileSync(join(root,'App.js'),'export default function App(){}');
 return root;
}
function addLock(root,name='test-app'){writeFileSync(join(root,'package-lock.json'),JSON.stringify({name,lockfileVersion:3,packages:{'':{name}}}));}
function installExpo(root){mkdirSync(join(root,'node_modules','expo'),{recursive:true});writeFileSync(join(root,'node_modules','expo','package.json'),'{}');}
test('missing lockfile and modules are blocking',()=>{const root=fixture();try{const r=checkLocalSetup(root);assert.equal(r.ready,false);assert.deepEqual(r.checks.filter(c=>!c.ok).map(c=>c.id),['lockfile','expo-installed']);}finally{rmSync(root,{recursive:true,force:true});}});
test('complete local prerequisites pass',()=>{const root=fixture();try{addLock(root);installExpo(root);assert.equal(checkLocalSetup(root).ready,true);}finally{rmSync(root,{recursive:true,force:true});}});
test('mismatched lockfile is blocked',()=>{const root=fixture();try{addLock(root,'wrong-app');installExpo(root);assert.equal(checkLocalSetup(root).checks.find(c=>c.id==='lockfile').ok,false);}finally{rmSync(root,{recursive:true,force:true});}});
test('missing app entry is blocked',()=>{const root=fixture();try{addLock(root);installExpo(root);rmSync(join(root,'App.js'));assert.equal(checkLocalSetup(root).checks.find(c=>c.id==='app-entry').ok,false);}finally{rmSync(root,{recursive:true,force:true});}});
test('invalid package json is blocked safely',()=>{const root=fixture();try{writeFileSync(join(root,'package.json'),'{');assert.equal(checkLocalSetup(root).checks[0].id,'package');assert.equal(checkLocalSetup(root).ready,false);}finally{rmSync(root,{recursive:true,force:true});}});
