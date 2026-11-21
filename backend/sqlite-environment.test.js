'use strict';
// Offline SQLite engine smoke tests. Synthetic data only; no production database.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');

function fixture(fn){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'haushalts-sqlite-smoke-'));
 const file=path.join(dir,'synthetic.sqlite');
 try{return fn(file)}finally{fs.rmSync(dir,{recursive:true,force:true})}
}
function open(file){
 const db=new DatabaseSync(file);
 db.exec('PRAGMA foreign_keys=ON');
 return db;
}
test('SQLite persists synthetic cents exactly after close and reopen',()=>fixture(file=>{
 const db=open(file);
 try{
  db.exec('CREATE TABLE entries(id INTEGER PRIMARY KEY,amount_cents INTEGER NOT NULL,household_id INTEGER NOT NULL)');
  db.prepare('INSERT INTO entries(amount_cents,household_id) VALUES(?,?)').run(1234,1);
 }finally{db.close()}
 const reopened=open(file);
 try{
  const row=reopened.prepare('SELECT amount_cents,household_id FROM entries').get();
  assert.equal(row.amount_cents,1234);
  assert.equal(row.household_id,1);
 }finally{reopened.close()}
}));
test('SQLite rollback leaves no partial financial write',()=>fixture(file=>{
 const db=open(file);
 try{
  db.exec('CREATE TABLE entries(amount_cents INTEGER NOT NULL)');
  db.exec('BEGIN IMMEDIATE');
  db.prepare('INSERT INTO entries VALUES(?)').run(2500);
  db.exec('ROLLBACK');
  assert.equal(db.prepare('SELECT count(*) AS n FROM entries').get().n,0);
 }finally{db.close()}
}));
test('SQLite enforces foreign keys for synthetic household entries',()=>fixture(file=>{
 const db=open(file);
 try{
  db.exec('CREATE TABLE households(id INTEGER PRIMARY KEY);CREATE TABLE entries(household_id INTEGER NOT NULL REFERENCES households(id),amount_cents INTEGER NOT NULL)');
  assert.throws(()=>db.prepare('INSERT INTO entries VALUES(?,?)').run(99,1234),/FOREIGN KEY/);
  db.prepare('INSERT INTO households VALUES(?)').run(1);
  db.prepare('INSERT INTO entries VALUES(?,?)').run(1,1234);
  assert.equal(db.prepare('SELECT count(*) AS n FROM entries').get().n,1);
 }finally{db.close()}
}));
