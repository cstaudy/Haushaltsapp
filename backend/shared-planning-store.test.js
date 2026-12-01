'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const store=require('./shared-planning-store');
function setup(){const db=new DatabaseSync(':memory:');store.migrateSharedPlanningV1(db);return db}
test('shared plan stores per-member contributions and shared budgets',()=>{
 const db=setup(),members=['u1','u2'];
 const initial=store.getSharedPlan({db,householdId:'h1',members});
 assert.equal(initial.version,1);assert.deepEqual(initial.contributions,[{user_id:'u1',amount_cents:0},{user_id:'u2',amount_cents:0}]);
 const saved=store.saveSharedPlan({db,actorId:'u1',householdId:'h1',members,requestId:'plan_request_123456',expectedVersion:initial.version,contributionCents:125000,budgets:[{category:'Miete',amount_cents:80000},{category:'Essen',amount_cents:45000}]});
 assert.equal(saved.version,2);assert.equal(saved.plan.contributions[0].amount_cents,125000);assert.deepEqual(saved.plan.budgets,[{category:'Essen',amount_cents:45000},{category:'Miete',amount_cents:80000}]);
});
test('shared plan is idempotent and stale writers fail closed',()=>{
 const db=setup(),members=['u1','u2'];
 const input={db,actorId:'u1',householdId:'h1',members,requestId:'plan_request_223456',expectedVersion:1,contributionCents:100,budgets:[]};
 assert.equal(store.saveSharedPlan(input).version,2);assert.equal(store.saveSharedPlan(input).duplicate,true);
 assert.throws(()=>store.saveSharedPlan({...input,requestId:'plan_request_323456',contributionCents:200}),/zwischenzeitlich/);
 assert.throws(()=>store.saveSharedPlan({...input,actorId:'u9',requestId:'plan_request_423456'}),/zugriff/i);
});
test('shared plan rejects duplicate categories, negative amounts and invalid request keys',()=>{
 const db=setup();
 assert.throws(()=>store.saveSharedPlan({db,actorId:'u1',householdId:'h1',members:['u1'],requestId:'plan_request_523456',expectedVersion:1,contributionCents:0,budgets:[{category:'Miete',amount_cents:1},{category:'Miete',amount_cents:2}]}),/Budget/);
 assert.throws(()=>store.saveSharedPlan({db,actorId:'u1',householdId:'h1',members:['u1'],requestId:'short',expectedVersion:1,contributionCents:-1,budgets:[]}),/Plan/);
});
