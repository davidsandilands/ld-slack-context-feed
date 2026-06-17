const LaunchDarkly = require('@launchdarkly/node-server-sdk');

let client;

async function initLD(sdkKey) {
  client = LaunchDarkly.init(sdkKey);
  await client.waitForInitialization({ timeout: 10 });
  return client;
}

function identifyBoth({ user, org }) {
  client.identify(user);
  client.identify(org);
}

async function flush() {
  await client.flush();
}

async function shutdown() {
  if (!client) return;
  await client.flush();
  client.close();
}

module.exports = { initLD, identifyBoth, flush, shutdown };
