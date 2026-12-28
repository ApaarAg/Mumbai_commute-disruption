import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHealthUrl,
  checkBackendHealth,
  createHealthCheckController,
  type HealthCheckState,
} from '../src/hooks/useHealthCheck';

const okResponse = () =>
  new Response(JSON.stringify({ status: 'ok' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

const errorResponse = (status = 500) =>
  new Response(JSON.stringify({ status: 'error' }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const flushMicrotasks = () => new Promise<void>(resolve => setImmediate(resolve));

test('buildHealthUrl normalizes trailing slashes', () => {
  assert.equal(buildHealthUrl(''), '/api/health');
  assert.equal(buildHealthUrl('https://example.com///'), 'https://example.com/api/health');
  assert.equal(buildHealthUrl('  http://localhost:3000/ '), 'http://localhost:3000/api/health');
});

test('checkBackendHealth reports ok for HTTP 200 and error for HTTP 500', async () => {
  const okResult = await checkBackendHealth('', {
    fetchImpl: (async () => okResponse()) as typeof fetch,
  });
  assert.deepEqual(okResult, { ok: true, status: 200 });

  const failResult = await checkBackendHealth('', {
    fetchImpl: (async () => errorResponse(503)) as typeof fetch,
  });
  assert.equal(failResult.ok, false);
  assert.equal(failResult.status, 503);
  assert.match(failResult.error ?? '', /503/);
});

test('checkBackendHealth handles network errors and timeouts', async () => {
  const netResult = await checkBackendHealth('', {
    fetchImpl: (async () => {
      throw new TypeError('Failed to fetch');
    }) as typeof fetch,
  });
  assert.equal(netResult.ok, false);
  assert.equal(netResult.error, 'Failed to fetch');

  const timeoutResult = await checkBackendHealth('', {
    timeoutMs: 15,
    fetchImpl: ((_url: string | URL | Request, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          'abort',
          () => reject(Object.assign(new Error('Aborted'), { name: 'AbortError' })),
          { once: true }
        );
      })) as typeof fetch,
  });
  assert.equal(timeoutResult.ok, false);
  assert.equal(timeoutResult.aborted, undefined);
  assert.match(timeoutResult.error ?? '', /timed out/i);
});

test('controller transitions healthy -> offline -> healthy automatically on recovery', async t => {
  const states: HealthCheckState[] = [];
  const responses: Array<() => Promise<Response>> = [
    async () => okResponse(),
    async () => errorResponse(500),
    async () => okResponse(),
  ];
  let callIndex = 0;

  const controller = createHealthCheckController({
    intervalMs: 25,
    fetchImpl: (async () => responses[Math.min(callIndex++, responses.length - 1)]()) as typeof fetch,
    onStateChange: state => states.push(state),
  });
  t.after(() => controller.stop());

  controller.start(true);
  await new Promise(resolve => setTimeout(resolve, 120));

  const transitions = states.map(s => s.status);
  assert.ok(transitions.includes('healthy'), `expected healthy in ${transitions.join(', ')}`);
  assert.ok(transitions.includes('offline'), `expected offline in ${transitions.join(', ')}`);
  assert.equal(controller.getState().status, 'healthy');
  assert.equal(controller.getState().lastError, null);
});

test('manual retry succeeds, clears offline state, and prevents duplicate simultaneous retries', async t => {
  let resolveRetry!: (res: Response) => void;
  let calls = 0;

  const controller = createHealthCheckController({
    intervalMs: 60_000,
    fetchImpl: (async () => {
      calls += 1;
      if (calls === 1) return errorResponse(500);
      return new Promise<Response>(resolve => {
        resolveRetry = resolve;
      });
    }) as typeof fetch,
    onStateChange: () => {},
  });
  t.after(() => controller.stop());

  controller.start(true);
  await flushMicrotasks();
  assert.equal(controller.getState().status, 'offline');

  const firstRetry = controller.retry();
  assert.equal(controller.getState().isRetrying, true);
  assert.equal(controller.getState().status, 'recovering');

  // Overlapping retry should be ignored.
  const secondRetry = await controller.retry();
  assert.equal(secondRetry, false);
  assert.equal(calls, 2);

  resolveRetry(okResponse());
  const retryOk = await firstRetry;
  assert.equal(retryOk, true);
  assert.equal(controller.getState().status, 'healthy');
  assert.equal(controller.getState().isRetrying, false);
  assert.equal(controller.getState().lastError, null);
});

test('manual retry failure preserves offline state and restores isRetrying to false', async t => {
  let calls = 0;
  const controller = createHealthCheckController({
    intervalMs: 60_000,
    fetchImpl: (async () => {
      calls += 1;
      if (calls <= 2) return errorResponse(502);
      return okResponse();
    }) as typeof fetch,
    onStateChange: () => {},
  });
  t.after(() => controller.stop());

  controller.start(true);
  await flushMicrotasks();
  assert.equal(controller.getState().status, 'offline');

  const retryFailed = await controller.retry();
  assert.equal(retryFailed, false);
  assert.equal(controller.getState().status, 'offline');
  assert.equal(controller.getState().isRetrying, false);
  assert.match(controller.getState().lastError ?? '', /502/);

  // Repeated failures followed by recovery still restore healthy state.
  const recovered = await controller.retry();
  assert.equal(recovered, true);
  assert.equal(controller.getState().status, 'healthy');
  assert.equal(controller.getState().lastError, null);
});

test('stop aborts in-flight check and prevents further polling', async () => {
  let aborted = false;
  let calls = 0;

  const controller = createHealthCheckController({
    intervalMs: 20,
    fetchImpl: ((_url: string | URL | Request, init?: RequestInit) => {
      calls += 1;
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          'abort',
          () => {
            aborted = true;
            reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
          },
          { once: true }
        );
      });
    }) as typeof fetch,
    onStateChange: () => {},
  });

  controller.start(true);
  await flushMicrotasks();
  controller.stop();
  await new Promise(resolve => setTimeout(resolve, 60));

  assert.equal(aborted, true);
  assert.equal(calls, 1);
});
