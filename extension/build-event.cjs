const { onSuccess } = require('../netlify.cjs');

async function onPreviewSuccess({ utils }, { env = process.env, request = fetch } = {}) {
  if (env.STATICBOX_NETLIFY_EXTENSION_ENABLED !== '1') return;
  const pagePath = env.STATICBOX_NETLIFY_PAGE_PATH?.trim() || '/';
  return onSuccess({ utils, inputs: { page_path: pagePath } }, { env, request });
}

module.exports = { onPreviewSuccess };
