require('dotenv').config();
const { App, LogLevel } = require('@slack/bolt');
const { initLD, shutdown } = require('./ld');
const { register } = require('./slack');

const required = ['LD_SDK_KEY', 'SLACK_BOT_TOKEN', 'SLACK_APP_TOKEN'];
for (const k of required) {
  if (!process.env[k]) {
    console.error(`Missing ${k}`);
    process.exit(1);
  }
}

(async () => {
  await initLD(process.env.LD_SDK_KEY);

  const app = new App({
    token: process.env.SLACK_BOT_TOKEN,
    appToken: process.env.SLACK_APP_TOKEN,
    socketMode: true,
    logLevel: LogLevel.INFO,
  });

  register(app, {
    projectKey: process.env.LD_PROJECT_KEY || 'default',
    envKey: process.env.LD_ENV_KEY || 'production',
  });

  await app.start();
  console.log('ld-slack-context-feed running in Socket Mode');

  const stop = async (sig) => {
    console.log(`${sig} received, shutting down`);
    try { await app.stop(); } catch (e) { console.error(e); }
    try { await shutdown(); } catch (e) { console.error(e); }
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
