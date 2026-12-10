const assert = require('node:assert/strict');
const test = require('node:test');
const { onPreviewSuccess } = require('./build-event.cjs');

const deployId = 'a12345678901234567890123';
const deployUrl = `https://${deployId}--preview-project.netlify.app`;
const env = {
  CONTEXT: 'deploy-preview',
  STATICBOX_NETLIFY_EXTENSION_ENABLED: '1',
  STATICBOX_API_KEY: 'fixture-for-local-test',
  DEPLOY_ID: deployId,
  DEPLOY_URL: deployUrl,
  SITE_NAME: 'preview-project',
  COMMIT_REF: 'a1234567',
};

test('the extension ignores projects that have not enabled it', async () => {
  await onPreviewSuccess({}, {
    env: { ...env, STATICBOX_NETLIFY_EXTENSION_ENABLED: undefined },
    request: async () => assert.fail('The extension should not check an unconfigured project'),
  });
});

test('the extension checks the installed project’s exact preview on deploy success', async () => {
  const reports = [];
  await onPreviewSuccess({
    utils: { status: { show: report => reports.push(report) }, build: { failPlugin: assert.fail } },
  }, {
    env: { ...env, STATICBOX_NETLIFY_PAGE_PATH: '/release.html' },
    request: async (endpoint, options) => {
      assert.equal(endpoint, 'https://staticbox.co/api/browser/read');
      assert.equal(JSON.parse(options.body).url, deployUrl + '/release.html');
      return Response.json({ url: deployUrl + '/release.html', status: 200, content: 'Release a1234567' });
    },
  });
  assert.equal(reports[0].summary, 'Found the release marker in Chrome (HTTP 200).');
});
