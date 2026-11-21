// Offline Phase-2 verification: Node 22+, no GitHub Actions, no network, no production DB.
'use strict';
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'..');
const backend=path.join(root,'backend');
const mobile=path.join(root,'mobile','src');
const backendTests=['test.js','pilot.test.js','pilot-config.test.js','browser-origin.test.js','session-security.test.js','snapshot.test.js','concurrent-changes.test.js','creation-ack.test.js','sync-receipts.test.js','phase2-snapshot-contract.test.js','sqlite-environment.test.js'];
const mobileTests=['readOnlySyncPreview.test.mjs','phase2ConflictPlanner.test.mjs','phase2ManualRebaseGuard.test.mjs','phase2ReplayDependencies.test.mjs','phase2RebasePayloadGuard.test.mjs','phase2ReplayConflictOrder.test.mjs','phase3HouseholdMapping.test.mjs','phase3CentralAccounts.test.mjs','phase3MonthlyBudgets.test.mjs','phase3ReceiptMetadata.test.mjs','phase3MigrationDryRun.test.mjs','phase3MigrationDestination.test.mjs','phase3LocalStorageCatalog.test.mjs','phase3BackupImportPreview.test.mjs','phase3FileByteVerification.test.mjs','phase3CopiedFileVerification.test.mjs','phase3LocalReceiptAudit.test.mjs','phase3LocalFileRetention.test.mjs','phase3RetentionSnapshot.test.mjs','phase3CleanupAuthorization.test.mjs','phase3VerifiedRestoreHash.test.mjs','phase3CleanupRecovery.test.mjs','phase3CleanupJournalPolicy.test.mjs','phase3CleanupJournalAudit.test.mjs','phase3CleanupFileMetadata.test.mjs','phase3CleanupAuditRecheck.test.mjs','phase3CleanupAuditIntegration.test.mjs','phase3CleanupSqliteFixture.test.mjs','phase3CleanupAuditRead.test.mjs','phase3StorageDirectoryStatus.test.mjs','phase3StorageAuditGeneration.test.mjs','phase3RetentionInventoryQuery.test.mjs','phase4ReadinessGate.test.mjs'];
if(Number(process.versions.node.split('.')[0])<22){console.error('Node.js 22 oder neuer erforderlich');process.exit(2)}
for(const file of backendTests)if(!fs.existsSync(path.join(backend,file))){console.error('Backend-Test fehlt: '+file);process.exit(2)}
for(const file of mobileTests)if(!fs.existsSync(path.join(mobile,file))){console.error('Mobiler Vertragstest fehlt: '+file);process.exit(2)}
// Do not inherit DB_PATH or a pilot/strict configuration from an operator's shell.
// Every backend test sets its own temporary DB_PATH before importing server.js.
const env={...process.env};
delete env.DB_PATH;
delete env.PHASE2_REQUIRE_VERSIONED_DELETES;
delete env.PILOT_ALLOWED_EMAILS;
delete env.PILOT_WEB_ORIGIN;
delete env.PILOT_SETUP_CODE;
let failed=false;
for(const [label,cwd,files] of [
 ['Backend HTTP + temporäre SQLite-Integration',backend,backendTests],
 ['Mobile Phase-2- und Phase-3-Vertragstests',mobile,mobileTests]
]){
 console.log('\n=== '+label+' ===');
 const result=spawnSync(process.execPath,['--test',...files],{cwd,env,stdio:'inherit'});
 if(result.error){console.error(result.error);failed=true}
 else if(result.status!==0){console.error(label+': FEHLGESCHLAGEN (Exit '+result.status+')');failed=true}
 else console.log(label+': BESTANDEN');
}
console.log('\nLokaler Projektcheck (Phase 2–4): '+(failed?'NICHT BESTANDEN':'Node-Testgruppen bestanden; Geräte-/Sicherheitstests und produktive Freigabe weiterhin offen'));
process.exitCode=failed?1:0;
