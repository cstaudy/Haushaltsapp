'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const s=require('./shared-finance-store');
function setup(){const db=new DatabaseSync(':memory:');s.migrateSharedFinanceV1(db);return db}

test('two members create, approve and summarize by actual payer',()=>{
 const db=setup(),m=['u1','u2'];
 const x=s.createSharedBooking({db,actorId:'u1',householdId:'h1',requestId:'req_123456789012',entry:{author_id:'u1',payer_id:'u2',amount_cents:10001,booked_on:'2026-11-23',visibility:'shared'},members:m});
 assert.equal(s.listSharedSummary({db,actorId:'u1',householdId:'h1',members:m}).total_cents,0);
 s.approveSharedBooking({db,actorId:'u1',bookingId:x.id,expectedVersion:x.version,members:m});
 s.approveSharedBooking({db,actorId:'u2',bookingId:x.id,expectedVersion:x.version,members:m});
 assert.deepEqual(s.listSharedSummary({db,actorId:'u2',householdId:'h1',members:m}),{total_cents:10001,count:1,income_cents:0,income_count:0,by_payer:{u1:0,u2:10001},income_by_payer:{u1:0,u2:0},allocations:[{id:x.id,amount_cents:10001,split:{mode:'none'},target_cents:{u1:0,u2:0}}],settlement:{known_cents:0,known_bookings:0,unallocated_cents:10001,unallocated_bookings:1,by_member:{u1:{paid_cents:0,share_cents:0,net_cents:0},u2:{paid_cents:0,share_cents:0,net_cents:0}},transfers:[]},bookings:[{id:x.id,amount_cents:10001,booked_on:'2026-11-23',merchant:null,kind:'expense',payer_id:'u2',version:1,approval_count:2,required_approvals:2,approved_by:['u1','u2']}]});
});

test('idempotency, rights, household isolation and version conflict fail closed',()=>{
 const db=setup(),m=['u1','u2'];
 const input={db,actorId:'u1',householdId:'h1',requestId:'req_223456789012',entry:{author_id:'u1',payer_id:'u1',amount_cents:100,booked_on:'2026-11-23',visibility:'shared'},members:m};
 const a=s.createSharedBooking(input);
 assert.equal(s.createSharedBooking(input).duplicate,true);
 assert.throws(()=>s.createSharedBooking({...input,householdId:'h2',requestId:'req_323456789012',members:[]}),/Buchung|Zugriff|Haushalt/);
 assert.throws(()=>s.updateSharedBooking({db,actorId:'u2',bookingId:a.id,requestId:'req_423456789012',expectedVersion:1,changes:{amount_cents:200},members:m}),/Berechtigung/);
 assert.throws(()=>s.updateSharedBooking({db,actorId:'u1',bookingId:a.id,requestId:'req_523456789012',expectedVersion:2,changes:{amount_cents:200},members:m}),/Versionskonflikt/);
});

test('correction resets approvals and prevents old total from remaining confirmed',()=>{
 const db=setup(),m=['u1','u2'];
 const a=s.createSharedBooking({db,actorId:'u1',householdId:'h1',requestId:'req_623456789012',entry:{author_id:'u1',payer_id:'u1',amount_cents:500,booked_on:'2026-11-23',visibility:'shared'},members:m});
 for(const u of m)s.approveSharedBooking({db,actorId:u,bookingId:a.id,expectedVersion:a.version,members:m});
 assert.equal(s.listSharedSummary({db,actorId:'u1',householdId:'h1',members:m}).total_cents,500);
 s.updateSharedBooking({db,actorId:'u1',bookingId:a.id,requestId:'req_723456789012',expectedVersion:1,changes:{amount_cents:700},members:m});
 assert.equal(s.listSharedSummary({db,actorId:'u1',householdId:'h1',members:m}).total_cents,0);
});

test('approval from an older version is rejected and cannot affect the new summary',()=>{
 const db=setup(),m=['u1','u2'];
 const a=s.createSharedBooking({db,actorId:'u1',householdId:'h1',requestId:'req_823456789012',entry:{author_id:'u1',payer_id:'u1',amount_cents:500,booked_on:'2026-11-23',visibility:'shared'},members:m});
 s.updateSharedBooking({db,actorId:'u1',bookingId:a.id,requestId:'req_923456789012',expectedVersion:1,changes:{amount_cents:700},members:m});
 assert.throws(()=>s.approveSharedBooking({db,actorId:'u2',bookingId:a.id,expectedVersion:1,members:m}),/Versionskonflikt/);
 assert.equal(s.listSharedSummary({db,actorId:'u1',householdId:'h1',members:m}).total_cents,0);
});

test('fixed percentage split is persisted and returned only after all approvals',()=>{
 const db=setup(),m=['u1','u2'];
 const a=s.createSharedBooking({db,actorId:'u1',householdId:'h1',requestId:'req_split_123456',entry:{author_id:'u1',payer_id:'u1',amount_cents:101,booked_on:'2026-11-23',visibility:'shared',split:{mode:'fixed_percent',shares:{u1:50,u2:50}}},members:m});
 s.approveSharedBooking({db,actorId:'u1',bookingId:a.id,expectedVersion:1,members:m});
 assert.equal(s.listSharedSummary({db,actorId:'u1',householdId:'h1',members:m}).count,0);
 s.approveSharedBooking({db,actorId:'u2',bookingId:a.id,expectedVersion:1,members:m});
 const a0=s.listSharedSummary({db,actorId:'u1',householdId:'h1',members:m}).allocations[0];
 assert.deepEqual(a0.split,{mode:'fixed_percent',shares:{u1:50,u2:50}});
 assert.deepEqual(a0.target_cents,{u1:50,u2:51});
});

test('settlement is deterministic, cent-exact and excludes bookings without an explicit split',()=>{
 const rows=[{payer_id:'u1',amount_cents:101,split:{mode:'fixed_percent',shares:{u1:50,u2:50}}},{payer_id:'u2',amount_cents:200,split:{mode:'none'}}];
 const result=s.calculateSettlement({members:['u1','u2'],rows});
 const reversed=s.calculateSettlement({members:['u2','u1'],rows});
 assert.deepEqual(result,reversed);
 assert.deepEqual(result.by_member,{u1:{paid_cents:101,share_cents:50,net_cents:51},u2:{paid_cents:0,share_cents:51,net_cents:-51}});
 assert.deepEqual(result.transfers,[{from_member_id:'u2',to_member_id:'u1',amount_cents:51}]);
 assert.equal(result.known_cents,101);assert.equal(result.unallocated_cents,200);assert.equal(result.unallocated_bookings,1);
});

test('summary exposes pending approvals without counting them as confirmed totals',()=>{
 const db=setup(),m=['u1','u2'];
 const x=s.createSharedBooking({db,actorId:'u1',householdId:'h1',requestId:'req_pending_123456',entry:{author_id:'u1',payer_id:'u1',amount_cents:250,booked_on:'2026-11-23',visibility:'shared',merchant:'Pending'},members:m});
 const summary=s.listSharedSummary({db,actorId:'u2',householdId:'h1',members:m});
 assert.equal(summary.total_cents,0);assert.equal(summary.count,0);assert.equal(summary.income_cents,0);assert.equal(summary.income_count,0);
 assert.deepEqual(summary.bookings,[{id:x.id,amount_cents:250,booked_on:'2026-11-23',merchant:'Pending',kind:'expense',payer_id:'u1',version:1,approval_count:0,required_approvals:2,approved_by:[]}] );
});

test('approved shared income is summarized separately and excluded from settlement',()=>{
 const db=setup(),m=['u1','u2'];
 const x=s.createSharedBooking({db,actorId:'u1',householdId:'h1',requestId:'req_income_123456',entry:{author_id:'u1',payer_id:'u2',kind:'income',amount_cents:1234,booked_on:'2026-11-23',visibility:'shared',merchant:'Gehalt'},members:m});
 for(const u of m)s.approveSharedBooking({db,actorId:u,bookingId:x.id,expectedVersion:1,members:m});
 const summary=s.listSharedSummary({db,actorId:'u1',householdId:'h1',members:m});
 assert.equal(summary.total_cents,0);assert.equal(summary.count,0);assert.equal(summary.income_cents,1234);assert.equal(summary.income_count,1);assert.deepEqual(summary.income_by_payer,{u1:0,u2:1234});assert.equal(summary.settlement.known_cents,0);assert.equal(summary.bookings[0].kind,'income');
});

test('unknown shared booking kind is rejected',()=>{
 const db=setup();
 assert.throws(()=>s.createSharedBooking({db,actorId:'u1',householdId:'h1',requestId:'req_invalid_kind',entry:{author_id:'u1',payer_id:'u1',kind:'transfer',amount_cents:100,booked_on:'2026-11-23',visibility:'shared'},members:['u1','u2']}),/Buchung/);
});
