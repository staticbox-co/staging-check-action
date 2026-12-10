const { checkPage } = require('./index.js');

async function onSuccess({ inputs, utils }, { env = process.env, request = fetch } = {}) {
  if (env.CONTEXT !== 'deploy-preview') return;

  const { DEPLOY_ID: deployId, SITE_NAME: siteName, DEPLOY_URL: deployUrl, COMMIT_REF: commit } = env;
  const allowedHost = `${deployId}--${siteName}.netlify.app`;
  const origin = `https://${allowedHost}`;
  try {
    if (!/^[a-f0-9]{24}$/.test(deployId || '') || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(siteName || '') ||
        (deployUrl !== origin && deployUrl !== origin + '/')) {
      throw new Error('The deploy URL must match the Netlify deploy ID and site name.');
    }
    const pagePath = inputs?.page_path ?? '/';
    if (typeof pagePath !== 'string' || !pagePath.startsWith('/')) {
      throw new Error('Set page_path to a page path on this deploy, such as /release.html.');
    }
    const page = new URL(pagePath, origin);
    if (page.origin !== origin || page.username || page.password) {
      throw new Error('The page path must stay on this Netlify deploy.');
    }
    const apiKey = env.STATICBOX_API_KEY?.trim();
    if (!apiKey) throw new Error('Set STATICBOX_API_KEY in the environment for trusted Deploy Previews.');
    if (!/^[a-f0-9]{7,64}$/.test(commit || '')) throw new Error('Netlify did not supply a valid COMMIT_REF.');

    const status = await checkPage({ apiKey, allowedHost, pageUrl: page.href, expectedText: 'Release ' + commit }, request);
    utils.status.show({ title: 'StaticBox Staging Check', summary: `Found the release marker in Chrome (HTTP ${status}).` });
  } catch (error) {
    utils.build.failPlugin(error.message);
  }
}

module.exports = { onSuccess };
