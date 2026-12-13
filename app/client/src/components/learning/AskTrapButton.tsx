import React from 'react';
import { MessageSquare } from 'lucide-react';

export interface TrapContext {
  questionId: string;
  skillId: string;
  trapType: string;
  prompt: string;
  wrongAnswer?: string;
  correctAnswer?: string;
  explanation?: string;
  code?: string;
}

export function buildTrapPrompt(context: TrapContext): string {
  const { questionId, skillId, trapType, prompt, wrongAnswer, correctAnswer, explanation, code } = context;
  return [
    'Em giúp anh soi bẫy này bằng một ví dụ ngắn và gợi ý bước tiếp theo. Để anh tự làm lại trước khi xem lời giải đầy đủ.',
    `questionId: ${questionId} · skillId: ${skillId} · trapType: ${trapType}`,
    prompt,
    wrongAnswer && `Câu trả lời của anh: ${wrongAnswer}`,
    correctAnswer && `Đáp án tham khảo: ${correctAnswer}`,
    explanation,
    code && `Code hiện tại:\n\`\`\`\n${code}\n\`\`\``,
  ].filter(Boolean).join('\n\n');
}

export function AskTrapButton({ onAsk }: { onAsk: () => void }) {
  return (
    <button
      type="button"
      onClick={onAsk}
      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 px-2.5 py-1.5 text-xs font-semibold text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900 cursor-pointer"
    >
      <MessageSquare className="w-3.5 h-3.5" />
      Hỏi Em soi bẫy
    </button>
  );
}
