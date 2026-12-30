import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabaseStartupCoordinator, isDatabaseStartupTimeout } from './databaseStartupCoordinator.mjs';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

test('a timed-out database startup remains single-flight and a retry joins the original operation', async () => {
  const work = deferred();
  let calls = 0;
  const startup = createDatabaseStartupCoordinator(() => { calls++; return work.promise; });

  await assert.rejects(startup.run({ timeoutMs: 5 }), error => isDatabaseStartupTimeout(error));
  const retry = startup.run({ timeoutMs: 100 });
  await new Promise(resolve => setTimeout(resolve, 1));
  assert.equal(calls, 1);
  work.resolve('ready');
  assert.equal(await retry, 'ready');
  assert.equal(await startup.run(), 'ready');
  assert.equal(calls, 1);
});

test('a failed startup resets the single-flight operation and permits a fresh retry', async () => {
  let calls = 0;
  let failures = 0;
  const startup = createDatabaseStartupCoordinator(() => {
    calls++;
    if (calls === 1) throw new Error('synthetic open failure');
    return 'ready';
  }, () => { failures++; });

  await assert.rejects(startup.run(), /synthetic open failure/);
  assert.equal(await startup.run(), 'ready');
  assert.equal(calls, 2);
  assert.equal(failures, 1);
});

test('a later connection reset invalidates the cached successful startup', async () => {
  let calls = 0;
  const startup = createDatabaseStartupCoordinator(() => `ready-${++calls}`);
  assert.equal(await startup.run(), 'ready-1');
  startup.reset();
  assert.equal(await startup.run(), 'ready-2');
  assert.equal(calls, 2);
});
