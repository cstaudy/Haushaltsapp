import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../src/SharedHouseholds.js',import.meta.url),'utf8');
const start=source.indexOf('async function applyReviewedConflict()');
const end=source.indexOf('async function discardConflict(',start);
const apply=source.slice(start,end);

test('rebase UI inspects owner-scoped SQLite metadata after ambiguous failure',()=>{
 assert.ok(start>=0&&end>start);
 assert.match(apply,/try\s*\{\s*await replacePending\(/);
 assert.match(apply,/catch\(error\)\s*\{[\s\S]*await inspectRebaseCommit\(userId,original\.id,next\.request_id\)/);
 assert.match(apply,/if\(!state\.committed\)throw error/);
 assert.match(apply,/catch\{throw error\}/);
});
test('post-commit warning prevents misleading failed-rebase prompt',()=>{
 assert.match(apply,/await refreshPending\(\)/);
 assert.match(apply,/if\(cleanupWarning\)/);
 assert.match(apply,/Bereinigung offen/);
 assert.match(apply,/Bitte nicht nochmals neu vormerken/);
});
