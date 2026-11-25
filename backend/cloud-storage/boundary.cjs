'use strict';
// Isolated metadata-only boundary. No HTTP routes, uploads, signing or restore.
// authenticate must resolve a validated server-side session, never request-body identity.
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const HASH = /^[0-9a-f]{64}$/;
const BUCKETS = Object.freeze({backup:'haushaltsapp-backups',receipt:'haushaltsapp-receipts',document:'haushaltsapp-documents'});
const MAX_BYTES = 4294967296;
function fail(message, status) { throw Object.assign(new Error(message), {status}); }
function validId(id) { return typeof id === 'string' && ID.test(id); }
function validUuid(id) { return typeof id === 'string' && UUID.test(id); }
function validHash(hash) { return typeof hash === 'string' && HASH.test(hash); }
function validSize(size) { return Number.isSafeInteger(size) && size >= 1 && size <= MAX_BYTES; }
function createCloudBoundary({pool, authenticate, enabled=false}={}) {
  if (enabled !== true) fail('Cloud storage disabled', 503);
  if (!pool || typeof pool.connect !== 'function' || typeof authenticate !== 'function') fail('Invalid backend dependencies', 503);
  async function withActor(request, work) {
    const actor = await authenticate(request);
    if (!validId(actor)) fail('Authentication required',401);
    const client = await pool.connect();
    let discard = false;
    try {
      await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
      await client.query('SET LOCAL ROLE haushaltsapp_cloud_runtime');
      await client.query("SELECT set_config('haushaltsapp.actor_id', $1, true)",[actor]);
      const result = await work(client, actor);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try { await client.query('ROLLBACK'); } catch (_) { discard = true; }
      throw error;
    } finally { client.release(discard); }
  }
  async function registerPrivateFile(request,{kind,sizeBytes,ciphertextSha256}={}) {
    // Backup objects need the separate backup-set/parts protocol, not this method.
    if (!['receipt','document'].includes(kind) || !validSize(sizeBytes) || !validHash(ciphertextSha256)) fail('Invalid file metadata',400);
    return withActor(request,async (db,actor)=>{
      const {rows}=await db.query(`INSERT INTO cloud_storage.file_objects(owner_id,kind,size_bytes,ciphertext_sha256)
        VALUES ($1,$2,$3,$4) RETURNING id,kind,state`,[actor,kind,sizeBytes,ciphertextSha256]);
      const row=rows[0];
      if (!row || !validUuid(row.id) || row.kind!==kind || row.state!=='pending') fail('Unexpected metadata result',500);
      return {id:row.id,kind:row.kind,state:row.state}; // never return a storage credential
    });
  }
  async function prepareBackup(request,{requestId,manifestSha256,expectedParts,expectedBytes}={}) {
    if (!validId(requestId)||!validHash(manifestSha256)||!Number.isSafeInteger(expectedParts)||expectedParts<1||expectedParts>512||!validSize(expectedBytes)) fail('Invalid backup metadata',400);
    return withActor(request,async(db,actor)=>{
      const args=[actor,requestId,manifestSha256,expectedParts,expectedBytes];
      // DO NOTHING + a separate statement handles concurrent committed requests in READ COMMITTED.
      const created=await db.query(`INSERT INTO cloud_storage.backup_sets(owner_id,request_id,format_version,manifest_sha256,expected_parts,expected_bytes)
        VALUES ($1,$2,4,$3,$4,$5) ON CONFLICT(owner_id,request_id) DO NOTHING RETURNING id,state`,args);
      if (created.rows.length) {
        const r=created.rows[0];
        if (!validUuid(r.id)||r.state!=='pending') fail('Unexpected backup result',500);
        return {id:r.id,state:r.state,duplicate:false};
      }
      const existing=await db.query(`SELECT id,state,manifest_sha256,expected_parts,expected_bytes FROM cloud_storage.backup_sets WHERE owner_id=$1 AND request_id=$2`,args.slice(0,2));
      const r=existing.rows[0];
      if (!r||!validUuid(r.id)||!['pending','complete','aborted'].includes(r.state)) fail('Backup request conflict',409);
      if (r.manifest_sha256!==manifestSha256||Number(r.expected_parts)!==expectedParts||Number(r.expected_bytes)!==expectedBytes) fail('Backup request reused with different metadata',409);
      return {id:r.id,state:r.state,duplicate:true};
    });
  }
  // Internal-only locator. Not a URL, not an authorization grant or cryptographic verification.
  // Actual byte retrieval must re-check ownership/state, SHA-256 and size before delivery.
  async function findVerifiedLocator(request,objectId) {
    if (!validUuid(objectId)) fail('Invalid object ID',400);
    return withActor(request,async(db,actor)=>{
      const {rows}=await db.query(`SELECT f.id,f.owner_id,f.kind,f.bucket,f.object_key,f.size_bytes,f.ciphertext_sha256
        FROM cloud_storage.file_objects f WHERE f.owner_id=$1 AND f.id=$2 AND f.state='verified'
        AND (f.kind<>'backup' OR EXISTS (SELECT 1 FROM cloud_storage.backup_parts p
          JOIN cloud_storage.backup_sets b ON b.id=p.backup_id AND b.owner_id=p.owner_id
          WHERE p.object_id=f.id AND p.owner_id=f.owner_id AND b.state='complete'))`,[actor,objectId]);
      const r=rows[0];
      if (!r) fail('Object not available',404);
      if (r.id!==objectId||r.owner_id!==actor||!Object.hasOwn(BUCKETS,r.kind)||r.bucket!==BUCKETS[r.kind]||r.object_key!==`v1/${objectId}`||!validSize(Number(r.size_bytes))||!validHash(r.ciphertext_sha256)) fail('Unexpected storage locator',500);
      return Object.freeze({bucket:r.bucket,key:r.object_key,sizeBytes:Number(r.size_bytes),ciphertextSha256:r.ciphertext_sha256});
    });
  }
  return Object.freeze({registerPrivateFile,prepareBackup,findVerifiedLocator});
}
module.exports = Object.freeze({createCloudBoundary});
