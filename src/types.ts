export interface QuestionOption {
  label: string;
  description?: string;
}

export interface QuestionItem {
  question: string;
  header?: string;
  options?: QuestionOption[];
}

export interface PreToolUseHook {
  hook_event_name: "PreToolUse";
  tool_name: string;
  tool_input: Record<string, unknown>;
  session_id: string;
  cwd: string;
}

export interface NotificationHook {
  hook_event_name: "Notification";
  message: string;
  session_id: string;
  cwd: string;
}

export type HookInput = PreToolUseHook | NotificationHook;

export interface HookOutput {
  continue: boolean;
}
