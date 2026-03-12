import { appendFileSync, writeFileSync, existsSync, readFileSync, mkdirSync } from "fs";
import { join } from "path";
import { sendSlackMessage } from "./slack.js";
import type { HookInput, HookOutput, QuestionItem } from "./types.js";

const IPC_DIR = "/tmp/slack-hook";

function markQuestionSent(sessionId: string): void {
  mkdirSync(IPC_DIR, { recursive: true });
  writeFileSync(join(IPC_DIR, `${sessionId}.question`), String(Date.now()));
}

function questionRecentlySent(sessionId: string, withinMs = 30_000): boolean {
  const path = join(IPC_DIR, `${sessionId}.question`);
  if (!existsSync(path)) return false;
  const ts = Number(readFileSync(path, "utf8"));
  return Date.now() - ts < withinMs;
}

function log(msg: string) {
  appendFileSync("/tmp/slack-hook-debug.log", `[${new Date().toISOString()}] ${msg}\n`);
}

async function main(): Promise<void> {
  let raw = "";
  for await (const chunk of process.stdin) {
    raw += chunk;
  }

  const output: HookOutput = { continue: true };

  try {
    const input: HookInput = JSON.parse(raw);
    log(`event=${input.hook_event_name} tool=${"tool_name" in input ? input.tool_name : "n/a"}`);

    const token = process.env["SLACK_BOT_TOKEN"];
    const channelId = process.env["SLACK_CHANNEL_ID"];

    if (!token || !channelId) {
      log("missing SLACK_BOT_TOKEN or SLACK_CHANNEL_ID");
      process.stdout.write(JSON.stringify(output));
      return;
    }

    if (
      input.hook_event_name === "PreToolUse" &&
      input.tool_name === "AskUserQuestion"
    ) {
      const questions = input.tool_input["questions"] as
        | Array<QuestionItem>
        | undefined;

      const message =
        questions
          ?.map((q) => {
            const parts: string[] = [];
            if (q.header) parts.push(`*${q.header}*`);
            parts.push(`*${q.question}*`);
            if (q.options?.length) {
              parts.push(
                q.options
                  .map((o) =>
                    o.description ? `• *${o.label}*: ${o.description}` : `• *${o.label}*`
                  )
                  .join("\n")
              );
            }
            return parts.join("\n");
          })
          .join("\n\n") ??
        (input.tool_input["question"] as string | undefined) ??
        JSON.stringify(input.tool_input);

      markQuestionSent(input.session_id);
      log(`sending question notification`);
      await sendSlackMessage({
        token,
        channelId,
        eventType: "notification",
        message,
        sessionId: input.session_id,
        cwd: input.cwd,
      });
    } else if (input.hook_event_name === "Notification") {
      const questionNoise = [
        "Claude Code needs your attention",
        "Claude is waiting for your input",
      ];
      const isQuestionNoise = questionNoise.includes(input.message);
      if (!isQuestionNoise || !questionRecentlySent(input.session_id)) {
        await sendSlackMessage({
          token,
          channelId,
          eventType: "notification",
          message: input.message,
          sessionId: input.session_id,
          cwd: input.cwd,
        });
      }
    }
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    log(`error: ${detail}`);
  }

  process.stdout.write(JSON.stringify(output));
}

main();
