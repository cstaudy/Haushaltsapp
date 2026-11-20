'use strict';
// Run the same safety checks in Render's build environment without GitHub Actions.
// All tests use repository fixtures; never upload private household data.
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'..');
const backupTests=fs.readdirSync(path.join(root,'tests')).filter(name=>/^backup-v4-.*\.test\.cjs$/.test(name)).sort().map(name=>'tests/'+name);
if(!backupTests.length){console.error('Phase 1 backup tests missing');process.exit(1);}
const checks=[
 ['Render static assets','node',['scripts/check-render-static.cjs']],
 ['PWA JavaScript syntax','node',['--check','public-demo/csv-preview.js']],
 ['PWA shell regression','node',['scripts/check-pwa.cjs']],
 ['CSV and household module tests','node',['--test',
  'scripts/csv-preview.test.cjs','scripts/statement-periods.test.cjs',
  'scripts/three-month-preview.test.cjs','scripts/offline-import-shell.test.cjs',
  'scripts/pdf-statement-text.test.cjs','scripts/compact-finance-month.test.cjs','scripts/separate-entry-points.test.cjs','scripts/receipt-detail-view.test.cjs','scripts/receipt-gallery-filters.test.cjs','scripts/receipt-booking-matches.test.cjs','scripts/receipt-timestamps.test.cjs','scripts/clean-start.test.cjs','scripts/finance-navigation.test.cjs','scripts/dashboard-remainder.test.cjs','scripts/household-sharing.test.cjs','scripts/mobile-account-security.test.cjs','scripts/pending-sync-conflicts.test.cjs',
  'scripts/recurring-suggestions.test.cjs','scripts/fixed-schedule.test.cjs','scripts/fixed-plan-removal.test.cjs',
  'scripts/statement-reconciliation.test.cjs','scripts/contract-history.test.cjs',
  'scripts/contract-payments.test.cjs','scripts/savings-transfer-idempotency.test.cjs','scripts/atomic-preview-save.test.cjs','scripts/backup-import-commit.test.cjs','scripts/savings-schema-migration.test.cjs']],
 ['Phase 1 browser fixture preflight','node',['scripts/check-phase1-browser-fixtures.cjs']],
 ['Phase 1 isolated backup and recovery tests','node',['--test',...backupTests]],
 ['Backend integration tests','npm',['test']]
];
for(const [label,cmd,args] of checks){
 console.log('\n=== '+label+' ===');
 const result=spawnSync(cmd,args,{cwd:label==='Backend integration tests'?path.join(root,'backend'):root,stdio:'inherit',shell:process.platform==='win32',timeout:120000,killSignal:'SIGKILL'});
 if(result.error){console.error(label+': '+result.error.message+' (time limit: 120s)');process.exit(1);}
 if(result.status!==0){console.error(label+': FAILED ('+result.status+')');process.exit(result.status||1);}
}
console.log('\nAll Render build checks passed.');
