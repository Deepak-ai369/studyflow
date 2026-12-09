/** Which language the student wrote in, so the lesson comes back in the same one. */

export type TutorLanguage = 'en' | 'hi';

const HINGLISH =
  /\b(hai|hain|kya|kaise|kaisi|kyu|kyun|nhi|nahi|mujhe|samajh|samjha|batao|bata|karo|karna|seekhna|sikhna|sikhao|padhna|chahiye|matlab|kaise hota|ke bare|kaam)\b/i;

export function detectLanguage(text: string): TutorLanguage {
  const t = String(text || '');
  if (/[\u0900-\u097F]/.test(t)) return 'hi';
  if (HINGLISH.test(t)) return 'hi';
  return 'en';
}

/** A built-in stage has fixed English text; this makes it easier without a model. */
export function simplerFromText(explanation: string, codeExample?: string): string {
  const sentences = String(explanation || '')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const lines = sentences.map((s) => `• ${s}`).join('\n');
  const code = codeExample
    ? '\n\nRead the code on the card one line at a time, top to bottom. Each line does one small job.'
    : '';
  return `Here it is again, one line at a time:\n\n${lines}${code}`;
}
