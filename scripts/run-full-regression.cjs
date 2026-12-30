'use strict';

// Reproducible local collector. It invokes Node directly so PowerShell, cmd.exe
// and CI do not change quoting, shell expansion or secret handling.
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');

const root=path.resolve(__dirname,'..');
function files(directory,extension,recursive=false){
  const output=[];
  function visit(current){
    for(const entry of fs.readdirSync(current,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
      const absolute=path.join(current,entry.name);
      if(entry.isDirectory()&&recursive)visit(absolute);
      else if(entry.isFile()&&entry.name.endsWith(extension))output.push(path.relative(root,absolute));
    }
  }
  if(fs.existsSync(directory))visit(directory);
  return output;
}
function redact(value){return String(value).replace(/(postgres(?:ql)?:\/\/[^\s"']+|password\s*[:=]\s*)[^\s,;"']+/gi,'$1[REDACTED]')}
function count(output,label){
  // Node 22 prefixes summary rows with "#"; newer Node versions use the
  // information symbol. Accept both while still requiring every count.
  const get=name=>{const matches=[...output.matchAll(new RegExp(`^(?:ℹ|#)\\s+${name}\\s+(\\d+)$`,'gmi'))];return matches.length?Number(matches[matches.length-1][1]):null};
  const tests=get('tests'),pass=get('pass'),fail=get('fail');
  if(tests===null||pass===null||fail===null)throw new Error(`${label}: Node-Testzusammenfassung fehlt`);
  return {tests,pass,fail};
}
function run(label,cwd,args){
  const result=spawnSync(process.execPath,args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe'],env:{...process.env}});
  const output=(result.stdout||'')+'\n'+(result.stderr||'');
  let summary;
  try{summary=count(output,label)}catch(error){summary={tests:0,pass:0,fail:1,parseError:error.message}}
  const exit=typeof result.status==='number'?result.status:1;
  console.log(`${label}: tests=${summary.tests} pass=${summary.pass} fail=${summary.fail} exit=${exit}`);
  if(exit!==0||summary.fail!==0||summary.parseError){
    const lines=redact(output).trim().split(/\r?\n/).slice(-20);
    console.error(lines.join('\n'));
  }
  return {...summary,exit};
}
const suites=[
  ['root-cjs',root,['--test',...files(path.join(root,'tests'),'.test.cjs'),...files(path.join(root,'scripts'),'.test.cjs')]],
  ['root-esm',root,['--test',...files(path.join(root,'tests'),'.test.mjs',true)]],
  ['mobile-cjs',root,['--test',...files(path.join(root,'mobile','tests'),'.test.cjs')]],
  ['desktop-cjs',root,['--test',...files(path.join(root,'desktop'),'.test.cjs',true)]],
  ['mobile-esm',root,['--test',...files(path.join(root,'mobile','src'),'.test.mjs')]],
  ['lohncheck-integration',root,['--test',...files(path.join(root,'mobile','features','lohncheck'),'.test.mjs',true)]],
  ['backend',path.join(root,'backend'),['--test',...(fs.existsSync(path.join(root,'backend','test.js'))?['test.js']:[]),...files(path.join(root,'backend'),'.test.js').map(file=>path.relative(path.join(root,'backend'),path.join(root,file))),...files(path.join(root,'backend','cloud-storage'),'.test.cjs').map(file=>path.relative(path.join(root,'backend'),path.join(root,file)))]],
];
const results=suites.map(([label,cwd,args])=>run(label,cwd,args));
const total=results.reduce((sum,item)=>sum+item.tests,0);
const passed=results.reduce((sum,item)=>sum+item.pass,0);
const failed=results.reduce((sum,item)=>sum+item.fail,0);
console.log(`TOTAL: tests=${total} pass=${passed} fail=${failed}`);
process.exitCode=results.some(item=>item.exit!==0||item.fail!==0||item.parseError)?1:0;
