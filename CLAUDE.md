# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run build        # compile TypeScript to dist/
npm run dev          # watch mode (tsc --watch)
```

There are no tests. After building, run the hook process via Claude Code (see hook configuration below). The hook is invoked automatically by Claude Code on each relevant event.

## Environment

Copy `.env.example` to `.env` and fill in:

- `SLACK_BOT_TOKEN` - bot token (`xoxb-...`)
- `SLACK_CHANNEL_ID` - target channel

## Architecture

This is a Claude Code hook integration that forwards Claude's questions and notifications to Slack as one-way messages. Responses are not routed back from Slack.

**`hook.ts`** (short-lived, invoked per hook event by Claude Code):
- Reads a JSON `HookInput` from stdin (`PreToolUse` or `Notification` hook event)
- For `PreToolUse` on `AskUserQuestion`: formats the question(s) with headers and options into a Slack message, writes a `.question` timestamp file for dedup, and sends the message; does not block or poll for a response
- For `Notification`: sends a plain Slack message, filtering out "Claude Code needs your attention" and "Claude is waiting for your input"
- Always writes `{ continue: true }` to stdout immediately after sending

**`ipc.ts`**: file-based IPC helpers. `writeResponse`/`pollResponse` manage `.response` files; `writeOptions`/`readOptions` manage `.options.json` files per session ID.

**`slack.ts`**: Slack Web API wrapper. Builds Block Kit messages with context (project name, session ID, cwd). `sendSlackMessage` posts notification-type messages.

## Logs

Hook debug logs go to `/tmp/slack-hook-debug.log`.

## Claude Code hook configuration

Register `hook.ts` as a `PreToolUse` (matcher: `AskUserQuestion`) and `Notification` hook in Claude Code settings, pointing to `run-hook.sh`.
