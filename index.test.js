const assert = require('node:assert/strict');
const test = require('node:test');
const { checkPage } = require('./index');

const inputs = {
  apiKey: 'fixture-key',
  allowedHost: 'staging.example.test',
  pageUrl: 'https://staging.example.test/releases',
  expectedText: 'Release abc123',
};
const result = {
  url: inputs.pageUrl,
  status: 200,
  content: 'Current deployment\nRelease abc123',
};

test('checks a release marker through the fixed StaticBox API', async () => {
  const status = await checkPage(inputs, async (url, request) => {
    assert.equal(url, 'https://staticbox.co/api/browser/read');
    assert.equal(request.redirect, 'error');
    assert.equal(request.headers.Authorization, 'Bearer fixture-key');
    assert.deepEqual(JSON.parse(request.body), {
      url: inputs.pageUrl,
      format: 'text',
      max_chars: 50000,
    });
    return Response.json(result);
  });
  assert.equal(status, 200);
});

test('rejects an out-of-scope URL before contacting StaticBox', async () => {
  const unrelated = { ...inputs, pageUrl: 'https://staging.example.test.unrelated.test/releases' };
  const mustNotFetch = () => assert.fail('unexpected request');
  await assert.rejects(checkPage(unrelated, mustNotFetch), /allowed host/);
});

test('fails on a redirect to a different host even if the marker is present', async () => {
  const response = { ...result, url: 'https://elsewhere.example.test/' };
  await assert.rejects(checkPage(inputs, async () => Response.json(response)), /redirected/);
});

test('fails when the page returns an error status or the marker is absent', async () => {
  await assert.rejects(
    checkPage(inputs, async () => Response.json({ ...result, status: 503 })),
    /HTTP 503/,
  );
  await assert.rejects(
    checkPage(inputs, async () => Response.json({ ...result, content: 'Another deployment' })),
    /marker was not found/,
  );
});

test('fails safely when credentials are rejected', async () => {
  const response = Response.json({ message: 'an upstream detail' }, { status: 401 });
  await assert.rejects(checkPage(inputs, async () => response), /rejected the API key/);
});

test('rejects a blank marker before any network request', async () => {
  const mustNotFetch = () => assert.fail('unexpected request');
  await assert.rejects(checkPage({ ...inputs, expectedText: ' ' }, mustNotFetch), /expected_text/);
});
