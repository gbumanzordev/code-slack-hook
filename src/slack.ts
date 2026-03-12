import { WebClient } from "@slack/web-api";

interface SendMessageOptions {
  token: string;
  channelId: string;
  eventType: "notification";
  message: string;
  sessionId: string;
  cwd: string;
}

export type { SendMessageOptions };

function contextBlock(cwd: string, sessionId: string) {
  const projectName = cwd.split("/").filter(Boolean).pop() ?? cwd;
  const shortSession = sessionId.slice(0, 8);
  return {
    type: "context" as const,
    elements: [
      {
        type: "mrkdwn" as const,
        text: `*Project:* ${projectName}  |  *Session:* ${shortSession}`,
      },
    ],
  };
}

export async function sendSlackMessage(opts: SendMessageOptions): Promise<void> {
  const { token, channelId, message, sessionId, cwd } = opts;
  const client = new WebClient(token);

  await client.chat.postMessage({
    channel: channelId,
    text: message,
    blocks: [
      {
        type: "section",
        text: { type: "mrkdwn", text: message },
      },
      contextBlock(cwd, sessionId),
    ],
  });
}
