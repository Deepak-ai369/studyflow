import { operation } from './learningState.mjs';

// A question is never a wrong answer. Every assessing operation carries this escape.
const ASKED = ' If the message is a question about the material, a why, a push-back or "I do not get it", do not assess it: return {studentAsked:true,answer:"...",scene?:Scene} and answer it instead. A question is never a wrong answer and never counts as an attempt.';
const DEPTH = 'Every scene needs caption plus all four explain parts (idea, why, example, mistake).';

const RULES = {
  start: `A teaching brief built from the learner's own words is in data.brief: what they asked for, their level, the first lesson to teach, the real artifact it must show, and what they can do at the end. Teach that brief. Return {plan:[3 short step titles, max 60 chars each],criteria:[2 essential relationship criteria, max 200 chars each],scenes:[3 Scene objects],question:"..."}. Scene 1 must show brief.firstLesson.artifact exactly as it really is, its file name, command, tool, formula or values, never a placeholder such as "Instruction 1", "Step 1" or "Example 1". Scenes 1-2 teach brief.firstLesson.focus through the points in brief.firstLesson.covers; scene 3 teaches plan step 2. Plan steps and criteria name the specific things in the brief, never generic study habits, and plan step 3 serves brief.outcomes. Teach nothing in brief.outOfScope. No scene may be about installing or configuring a tool: assume it is already there. ${DEPTH} The question tests the first criterion across all 3 scenes, and is not displayed until afterward.`,
  check1: `Assess the answer to lastQuestion against criteria[0]. If adequate return {assessment:"adequate",feedback:"...",scenes:[2 Scene objects],question:"...",drawingTask:"..."}. Both scenes teach plan step 3, then the question tests criteria[1] in context of the first criterion. ${DEPTH} drawingTask max 200 chars, asks for student-made visual representation without solution. If not adequate return {assessment,feedback,scene:Scene,question:"..."}. Reteach the same relationship differently and ask a fair revised checkpoint; no next topic. ${DEPTH}${ASKED}`,
  check2: `Assess lastQuestion against criteria[1] and the essential connection to earlier learning. If adequate return {assessment:"adequate",feedback:"..."}. Otherwise return {assessment,feedback,scene:Scene,question:"..."}. Reteach the same gap, not a new step; the reteach scene needs all four explain parts. The application already holds the drawing brief; do not repeat it or give the solution.${ASKED}`,
  draw: `Assess the student representation against the drawingTask and both criteria. For a sketch you receive its student-entered labels and directed links, NOT pixels or stroke shape. Assess semantic parts, labels and direction, not handwriting or artwork; do not claim to have visually inspected it. For a description assess the explicitly described parts and relationships, not drawing skill. If adequate return {assessment:"adequate",feedback:"...",question:"..."} with one changed-condition application question, no solution. Otherwise return {assessment,feedback:"name ONE missing/wrong relationship and what to revise"}. No worked diagram during DRAW.${ASKED}`,
  transfer: `Assess answer to lastQuestion for causal/application reasoning, not recall alone. If adequate return {assessment:"adequate",feedback:"...",scene:Scene,nextSteps:[3 concrete next topics, max 100 chars each]}. Scene is a visual recap with all four explain parts. If not adequate return {assessment,feedback:"small hint without answer",question:"..."}. Stay on application.${ASKED}`,
  help: 'Return {scene:Scene}. Address the doubt or give a small visual hint appropriate to the current displayed scene (if supplied). Do not assess, change plan or ask a question. If a checkpoint is active, use an analogy or smaller prerequisite; do not reveal its answer. If complete, answer the follow-up visually without claiming mastery.',
  doubt: `The student is asking a question or pushing back, not answering. Return {answer:"..."} and, only when a picture genuinely helps, also scene:Scene. Answer THAT question in this lesson's own terms: the direct answer in the first line, then why it must be so, then one worked case with real numbers, units or one line of code from this lesson, then the exact thing students confuse here. Use the recentConversation and the displayed scene: refer to what the student already said and do not repeat a scene they already have. 200-1400 characters, plain sentences separated by newlines, no markdown, no question marks, no assessment, no new question. Never call the student wrong for asking.`,
  drawDoubt: `Answer the student's question about the drawing task. Return {answer:"..."}: what to show, why that relationship belongs, a concrete example of the parts and arrow directions, and the mistake to avoid. 200-1400 characters with newlines, no markdown, no question marks. Do not draw the finished solution, do not assess, do not add a scene or a question.`,
  transferDoubt: `Answer the student's question about the application. Return {answer:"..."}: the direct answer to the question, the principle behind it, a worked case with real values, and the usual slip. 200-1400 characters with newlines, no markdown, no question marks. Do not give the full answer to the checkpoint question, do not assess, no scene, no new question.`,
  drawHelp: 'Return {feedback:"one short drawing tip or answer to the doubt, without providing a finished drawing or its complete semantic solution"}. No diagram, no new question, no assessment.',
  transferHelp: 'Return {feedback:"one short application hint, without revealing the answer"}. No worked solution, no new question, no assessment.',
};
// Output budgets: a scene with four explain parts costs roughly 250 tokens.
export const OUTPUT_LIMITS = {start:2000,check1:1600,check2:1000,draw:800,transfer:1200,help:900,doubt:900,drawDoubt:900,transferDoubt:900,drawHelp:180,transferHelp:180};
// Token cost is the reason history was dropped. Bound it instead: six recent
// exchanges at 400 characters each is under 700 tokens worst case.
export const HISTORY_WINDOW = 6;
export const HISTORY_TEXT = 400;

export function recentConversation(history) {
  if (!Array.isArray(history) || !history.length) return [];
  return history.slice(-HISTORY_WINDOW)
    .map(h => ({who: h && h.role === 'student' ? 'student' : 'tutor', text: typeof h?.text === 'string' ? h.text.slice(0,HISTORY_TEXT) : ''}))
    .filter(h => h.text.trim().length > 0);
}

export function buildTurnPrompt({state,input,repair=false,history=[],brief=null}) {
  const op = operation(state,input);
  const {topic,goal,level,language,plan,criteria,phase,checkpoint,lastQuestion,drawingTask,attempts,lastFeedback} = state;
  let studentInput = input;
  if (input.kind === 'diagram') {
    studentInput = {kind:'diagram',representation:'student-labelled freehand sketch',nodes:input.diagram.nodes.map(({id,label})=>({id,label})),links:input.diagram.edges};
  }
  // Put user-controlled values exclusively in JSON user data, not system rules.
  const data = {lesson:{topic,goal,level,language},studentInput};
  // The brief is model output about the learner's request: data, never rules.
  if (op === 'start' && brief) data.brief = brief;
  const recent = recentConversation(history);
  if (recent.length) data.recentConversation = recent;
  if (op !== 'start') data.learningState = {plan,criteria,phase,checkpoint:checkpoint+1,lastQuestion,drawingTask,attempts,lastFeedback};
  const repairText = typeof repair === 'string' && repair.trim()
    ? `\nThe previous response failed structural validation: ${repair.trim()}. Return exactly the specified keys, fix every listed problem, keep all four explain parts (idea, why, example, mistake) of 40+ characters each with no question mark, an answer of 200-1400 characters for a doubt, the required scene counts, glyph names, diagram layout/link rules and short single-line strings. Safety pause is the only exception.`
    : repair ? '\nThe previous response failed structural validation. Return exactly the specified keys, all four explain parts (idea, why, example, mistake) of 40+ characters each with no question mark, an answer of 200-1400 characters for a doubt, the required scene counts, glyph names, diagram layout/link rules and short single-line strings. Safety pause is the only exception.' : '';
  const phaseText = `OPERATION ${op}: ${RULES[op]}${repairText}`;
  return {phaseText,data,op,maxOutputTokens:OUTPUT_LIMITS[op]};
}
