const assert = require('node:assert/strict');
const test = require('node:test');
const { onSuccess } = require('./netlify.cjs');

const env = {
  CONTEXT: 'deploy-preview',
  DEPLOY_ID: '5b243e66dd6a547b4fee73ae',
  SITE_NAME: 'example-site',
  DEPLOY_URL: 'https://5b243e66dd6a547b4fee73ae--example-site.netlify.app',
  DEPLOY_PRIME_URL: 'https://deploy-preview-12--example-site.netlify.app',
  COMMIT_REF: 'e5f236ae7398bc236fbf6c483d3f09f10b29255b',
  STATICBOX_API_KEY: 'fixture-key',
};

async function run({ vars = {}, path, request = () => assert.fail('Unexpected request') } = {}) {
  const output = [];
  const utils = {
    build: { failPlugin: message => output.push({ failed: message }) },
    status: { show: status => output.push(status) },
  };
  await onSuccess({ inputs: { page_path: path }, utils }, {
    env: { ...env, ...vars }, request,
  });
  return output;
}

test('checks the immutable Netlify deploy and reports the release marker', async () => {
  const output = await run({ path: '/release.html', request: async (url, options) => {
    assert.equal(url, 'https://staticbox.co/api/browser/read');
    assert.equal(options.headers.Authorization, 'Bearer fixture-key');
    const target = new URL('/release.html', env.DEPLOY_URL).href;
    assert.equal(JSON.parse(options.body).url, target);
    return Response.json({ url: target, status: 200, content: 'Release ' + env.COMMIT_REF });
  } });
  assert.match(output[0].summary, /HTTP 200/);
});

test('ignores production and branch deploys', async () => {
  assert.deepEqual(await run({ vars: { CONTEXT: 'production' } }), []);
  assert.deepEqual(await run({ vars: { CONTEXT: 'branch-deploy' } }), []);
});

test('rejects other sites, deploys and origin-changing page paths before a request', async () => {
  for (const [vars, path] of [
    [{ DEPLOY_URL: env.DEPLOY_PRIME_URL }, '/'],
    [{ DEPLOY_URL: env.DEPLOY_URL.replace('example-site', 'other-site') }, '/'],
    [{ DEPLOY_URL: env.DEPLOY_URL.replace('https:', 'http:') }, '/'],
    [{}, '//other-site.example/'],
    [{}, '/\\other-site.example/'],
  ]) {
    const [output] = await run({ vars, path });
    assert.match(output.failed, /deploy URL|page path/i);
  }
});

test('reports a missing API key without calling StaticBox', async () => {
  const [output] = await run({ vars: { STATICBOX_API_KEY: '' } });
  assert.match(output.failed, /STATICBOX_API_KEY/);
});

test('a page with a stale commit reports the mismatch after deployment', async () => {
  const [output] = await run({ request: async () =>
    Response.json({ url: env.DEPLOY_URL, status: 200, content: 'Previous deploy' }),
  });
  assert.match(output.failed, /release marker was not found/);
});
