const { appendFileSync } = require('node:fs');
const { isIP } = require('node:net');

const READ_URL = 'https://staticbox.co/api/browser/read';

function stagingUrl(value, allowedHost) {
  const host = allowedHost?.trim().toLowerCase();
  if (!host || isIP(host) || !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(host)) {
    throw new Error('Set allowed_host to the staging hostname.');
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('Set page_url to a valid HTTPS address.');
  }
  if (url.protocol !== 'https:' || url.hostname !== host || url.username || url.password || url.port) {
    throw new Error('Use an HTTPS page URL on the allowed host.');
  }
  return url.href;
}

async function checkPage({ apiKey, allowedHost, pageUrl, expectedText }, request = fetch) {
  const key = apiKey?.trim();
  const marker = expectedText?.trim();
  if (!key) throw new Error('Set api_key to a StaticBox key stored as an Actions secret.');
  if (!marker) throw new Error('Set expected_text to a visible release marker.');
  const url = stagingUrl(pageUrl, allowedHost);
  let response;
  try {
    response = await request(READ_URL, {
      method: 'POST',
      redirect: 'error',
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url, format: 'text', max_chars: 50000 }),
      signal: AbortSignal.timeout(90000),
    });
  } catch {
    throw new Error('The StaticBox request failed or timed out.');
  }
  if (response.status === 401) throw new Error('StaticBox rejected the API key.');
  if (response.status === 402) throw new Error('The StaticBox trial or plan needs to be renewed.');
  if (!response.ok) throw new Error('StaticBox returned HTTP ' + response.status + '.');

  const page = await response.json().catch(() => {
    throw new Error('StaticBox returned an invalid check response.');
  });
  if (!Number.isInteger(page?.status)) throw new Error('StaticBox did not receive a page HTTP status.');
  if (page.status < 200 || page.status >= 300) {
    throw new Error('The staging page returned HTTP ' + page.status + '.');
  }
  try {
    stagingUrl(page.url, allowedHost);
  } catch {
    throw new Error('The page redirected outside the allowed host.');
  }
  if (typeof page.content !== 'string' || !page.content.includes(marker)) {
    throw new Error('The release marker was not found in the first 50,000 characters of visible page text.');
  }
  return page.status;
}

async function main() {
  const status = await checkPage({
    apiKey: process.env.INPUT_API_KEY,
    allowedHost: process.env.INPUT_ALLOWED_HOST,
    pageUrl: process.env.INPUT_PAGE_URL,
    expectedText: process.env.INPUT_EXPECTED_TEXT,
  });
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, 'http_status=' + status + '\n', 'utf8');
  }
  console.log('StaticBox found the release marker (HTTP ' + status + ').');
}

if (require.main === module) {
  main().catch((error) => {
    console.error('::error::' + error.message.replace(/[%\r\n]/g, ' '));
    process.exitCode = 1;
  });
}

module.exports = { checkPage };
