# slack-hook

A Claude Code hook integration that forwards Claude's questions and notifications to Slack.

When Claude asks a question or sends a notification, it posts a formatted message to your Slack channel. This is a one-way notification system; responses are not routed back to Claude from Slack.

## How it works

The **hook** (`dist/hook.js`) is invoked by Claude Code on each hook event. It reads the event from stdin, posts to Slack, and immediately writes `{ continue: true }` to stdout. It does not block waiting for a response.

Temporary files are written to `/tmp/slack-hook/`.

### Question formatting

When Claude uses `AskUserQuestion`, the hook formats the question(s) with headers, question text, and options (if any) into a structured Slack message, then continues without waiting for a reply. Free-text questions and questions with options are both handled the same way.

### Notification filtering

The following notification messages are suppressed and not forwarded to Slack:

- "Claude Code needs your attention"
- "Claude is waiting for your input"

### Deduplication

The hook writes a `.question` timestamp file per session when a question is sent. This can be used to detect recently-sent questions within a 30-second window.

## Slack app setup

1. Go to [api.slack.com/apps](https://api.slack.com/apps) and create a new app from scratch.

2. Under **OAuth & Permissions**, add these bot token scopes:
   - `chat:write`
   - `chat:write.public` (or invite the bot to your channel)

3. Install the app to your workspace. Copy the **Bot User OAuth Token** (`xoxb-...`) as your `SLACK_BOT_TOKEN`.

4. Invite the bot to the channel you want to use and copy the channel ID (right-click the channel in Slack, "Copy link", the ID is the last path segment starting with `C`).

## Installation

```bash
git clone <repo>
cd slack-hook
npm install
npm run build
```

Copy the environment file and fill in your values:

```bash
cp .env.example .env
```

```
SLACK_BOT_TOKEN=xoxb-...
SLACK_CHANNEL_ID=C...
```

## Registering the hooks with Claude Code

Add the following to your Claude Code hooks configuration (e.g. `~/.claude/settings.json`):

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "AskUserQuestion",
        "hooks": [
          {
            "type": "command",
            "command": "/path/to/slack-hook/run-hook.sh"
          }
        ]
      }
    ],
    "Notification": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "/path/to/slack-hook/run-hook.sh"
          }
        ]
      }
    ]
  }
}
```

Use the absolute path to `run-hook.sh`.

## Considerations

**Notifications only.** Claude's questions and notifications are forwarded to Slack, but answers are not routed back. Claude will proceed normally after posting to Slack, and will prompt you in the terminal if it needs a response.

**Security.** The bot token and channel ID are read from `.env` at runtime. Never commit `.env`. Anyone with access to your Slack channel can see Claude's questions and notifications.
