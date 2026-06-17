const { lookup } = require('./lookup');
const { identifyBoth, flush } = require('./ld');

function dashboardUrl(projectKey, envKey, context) {
  const q = encodeURIComponent(`kind:${context.kind} key:${context.key}`);
  return `https://app.launchdarkly.com/${projectKey}/${envKey}/contexts?q=${q}`;
}

function buildBlocks(name, contexts, projectKey, envKey) {
  const { user, org } = contexts;
  return [
    { type: 'section', text: { type: 'mrkdwn', text: `*Lookup for* \`${name}\`` } },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*Customer (user)*\n\`${user.key}\`` },
        { type: 'mrkdwn', text: `*Organization*\n\`${org.key}\`` },
      ],
    },
    {
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: `Verify: <${dashboardUrl(projectKey, envKey, user)}|user> · <${dashboardUrl(projectKey, envKey, org)}|organization>`,
        },
      ],
    },
  ];
}

function register(app, { projectKey, envKey }) {
  app.command('/lookup', async ({ command, ack, respond, logger }) => {
    await ack();

    const name = (command.text || '').trim();
    if (!name) {
      await respond({ response_type: 'ephemeral', text: 'Usage: `/lookup <customer name>`' });
      return;
    }

    try {
      const contexts = lookup(name);
      identifyBoth(contexts);
      await flush();
      await respond({
        response_type: 'ephemeral',
        blocks: buildBlocks(name, contexts, projectKey, envKey),
        text: `Customer: ${contexts.user.key}  Org: ${contexts.org.key}`,
      });
    } catch (err) {
      logger.error(err);
      await respond({ response_type: 'ephemeral', text: `Lookup failed: ${err.message}` });
    }
  });
}

module.exports = { register };
