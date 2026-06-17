# ld-slack-context-feed

A Slack slash command that mocks a customer lookup and registers the resulting contexts in LaunchDarkly, so a flag admin can verify the IDs exist in the Contexts dashboard before pasting them into a targeting rule.

`/lookup Acme` → ephemeral Slack reply with a `cust-<slug>` user context and an `org-<slug>` organization context, both of which now appear in the LD Contexts dashboard.

## Setup

### 1. Create the Slack app

1. Go to https://api.slack.com/apps → **Create New App** → **From a manifest**.
2. Pick your personal workspace.
3. Paste the contents of `manifest.yaml` and create the app.
4. In **Basic Information → App-Level Tokens**, click **Generate Token and Scopes**, add scope `connections:write`, and copy the `xapp-...` token.
5. In **Install App**, install to your workspace.
6. In **OAuth & Permissions**, copy the **Bot User OAuth Token** (`xoxb-...`).

### 2. Configure local env

```sh
cp .env.example .env
```

Fill in:

- `LD_SDK_KEY` — server-side SDK key from your LaunchDarkly account (Account settings → Projects → your env)
- `LD_PROJECT_KEY`, `LD_ENV_KEY` — from the URL bar at app.launchdarkly.com (used only to build the "verify in dashboard" link)
- `SLACK_BOT_TOKEN` — the `xoxb-...` from step 1.6
- `SLACK_APP_TOKEN` — the `xapp-...` from step 1.4

> Don't swap the two Slack tokens. Bolt will reject the combination with an unhelpful `not_allowed_token_type` error.

### 3. Run

```sh
npm install
npm start
```

You should see `ld-slack-context-feed running in Socket Mode` within a couple seconds.

## Use

In any channel or DM where the bot is present, run:

```
/lookup Acme
```

You'll get an ephemeral reply with:

- a customer context key (`cust-293abb6b` for `Acme`)
- an organization context key (`org-293abb6b` for `Acme`)

Both contexts are now in your LD Contexts dashboard. Open app.launchdarkly.com → **Contexts**, filter by kind `user` or `organization`, and you should see them.

Repeat calls with the same name produce identical keys — the slug is a sha1 of the lowercased trimmed name — so the dashboard doesn't accumulate duplicate rows.

## How it works

1. Slash command fires → Bolt's handler `ack()`s within Slack's 3-second deadline.
2. `lookup(name)` builds two `LDContext` objects deterministically from the name.
3. `client.identify(user)` and `client.identify(org)` queue analytics events that register each context in LD.
4. `client.flush()` pushes those events out immediately, so the contexts are in the dashboard by the time the Slack reply arrives.
5. The reply renders the two keys (and best-effort deep links) for the admin to copy into a targeting rule.

LaunchDarkly's `identify` API creates Context dashboard rows without requiring a flag evaluation — see https://launchdarkly.com/docs/sdk/features/identify.

## Files

```
src/index.js     boots LD + Bolt, registers handler, graceful shutdown
src/ld.js        LD client init + identify helpers
src/lookup.js    deterministic mock: name -> {user, org} contexts
src/slack.js     /lookup handler + Block Kit response
manifest.yaml    paste at api.slack.com to create the app
```
