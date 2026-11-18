'use strict';
// Run the same safety checks in Render's build environment without GitHub Actions.
// All tests use repository fixtures; never upload private household data.
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
// Vendor PDF.js locally so private statements never need a third-party CDN.
const fs=require('node:fs');
const vendor=path.join(root,'public-demo','vendor');
fs.mkdirSync(vendor,{recursive:true});
for(const name of ['pdf.mjs','pdf.worker.mjs']){
 const source=path.join(root,'node_modules','pdfjs-dist','build',name);
 if(!fs.existsSync(source)){console.error('PDF.js fehlt: npm install vor dem Render-Build ausführen');process.exit(1);}
 fs.copyFileSync(source,path.join(vendor,name));
}
const checks=[
 ['Render static assets','node',['scripts/check-render-static.cjs']],
 ['PWA JavaScript syntax','node',['--check','public-demo/csv-preview.js']],
 ['PDF browser extractor syntax','node',['--check','public-demo/pdf-browser-extract.mjs']],
 ['PWA shell regression','node',['scripts/check-pwa.cjs']],
 ['CSV and household module tests','node',['--test',
  'scripts/csv-preview.test.cjs','scripts/statement-periods.test.cjs',
  'scripts/three-month-preview.test.cjs','scripts/offline-import-shell.test.cjs',
  'scripts/pdf-statement-text.test.cjs','scripts/pdf-browser-extract.test.cjs','scripts/pdf-render-integration.test.cjs','scripts/pdf-synthetic-statements.test.cjs','scripts/pdf-real-binary.test.cjs','scripts/household-sharing.test.cjs',
  'scripts/recurring-suggestions.test.cjs','scripts/fixed-schedule.test.cjs',
  'scripts/statement-reconciliation.test.cjs','scripts/contract-history.test.cjs',
  'scripts/contract-payments.test.cjs']],
 ['Backend integration tests','npm',['test']]
];
for(const [label,cmd,args] of checks){
 console.log('\n=== '+label+' ===');
 const result=spawnSync(cmd,args,{cwd:label==='Backend integration tests'?path.join(root,'backend'):root,stdio:'inherit',shell:process.platform==='win32'});
 if(result.error){console.error(label+': '+result.error.message);process.exit(1);}
 if(result.status!==0){console.error(label+': FAILED ('+result.status+')');process.exit(result.status||1);}
}
console.log('\nAll Render build checks passed.');
