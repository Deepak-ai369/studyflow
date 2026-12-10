import { operation } from './learningState.mjs';

const RULES = {
  start: 'Return {plan:[3 short step titles, max 60 chars each],criteria:[2 essential relationship criteria, max 200 chars each],scenes:[3 Scene objects],question:"..."}. Scenes 1-2 teach plan step 1; scene 3 teaches step 2. Establish the topic visually in scene 1. The question tests the first criterion across all 3 scenes, and is not displayed until afterward. No product/third-step teaching yet unless necessary for overview. Plan step 3 integrates the topic.',
  check1: 'Assess the answer to lastQuestion against criteria[0]. If adequate return {assessment:"adequate",feedback:"...",scenes:[2 Scene objects],question:"...",drawingTask:"..."}. Both scenes teach plan step 3, then the question tests criteria[1] in context of the first criterion. drawingTask max 200 chars, asks for student-made visual representation without solution. If not adequate return {assessment,feedback,scene:Scene,question:"..."}. Reteach the same relationship differently, then ask a fair revised checkpoint; no next topic.',
  check2: 'Assess lastQuestion against criteria[1] and the essential connection to earlier learning. If adequate return {assessment:"adequate",feedback:"..."}. Otherwise return {assessment,feedback,scene:Scene,question:"..."}. Reteach the same gap, not a new step. The application already holds the drawing brief; do not repeat it or give the solution.',
  draw: 'Assess the student representation against the drawingTask and both criteria. For a sketch you receive its student-entered labels and directed links, NOT pixels or stroke shape. Assess semantic parts, labels and direction, not handwriting or artwork; do not claim to have visually inspected it. For a description assess the explicitly described parts and relationships, not drawing skill. If adequate return {assessment:"adequate",feedback:"...",question:"..."} with one changed-condition application question, no solution. Otherwise return {assessment,feedback:"name ONE missing/wrong relationship and what to revise"}. No worked diagram during DRAW.',
  transfer: 'Assess answer to lastQuestion for causal/application reasoning, not recall alone. If adequate return {assessment:"adequate",feedback:"...",scene:Scene,nextSteps:[3 concrete next topics, max 100 chars each]}. Scene is a visual recap. If not adequate return {assessment,feedback:"small hint without answer",question:"..."}. Stay on application.',
  help: 'Return {scene:Scene}. Address the doubt or give a small visual hint appropriate to the current displayed scene (if supplied). Do not assess, change plan or ask a question. If a checkpoint is active, use an analogy or smaller prerequisite; do not reveal its answer. If complete, answer the follow-up visually without claiming mastery.',
  drawHelp: 'Return {feedback:"one short drawing tip or answer to the doubt, without providing a finished drawing or its complete semantic solution"}. No diagram, no new question, no assessment.',
  transferHelp: 'Return {feedback:"one short application hint, without revealing the answer"}. No worked solution, no new question, no assessment.',
};
export const OUTPUT_LIMITS = {start:1600,check1:1200,check2:650,draw:400,transfer:750,help:650,drawHelp:180,transferHelp:180};

export function buildTurnPrompt({state,input,repair=false}) {
  const op = operation(state,input);
  const {topic,goal,level,language,plan,criteria,phase,checkpoint,lastQuestion,drawingTask,attempts,lastFeedback} = state;
  let studentInput = input;
  if (input.kind === 'diagram') {
    studentInput = {kind:'diagram',representation:'student-labelled freehand sketch',nodes:input.diagram.nodes.map(({id,label})=>({id,label})),links:input.diagram.edges};
  }
  // Put user-controlled values exclusively in JSON user data, not system rules.
  const data = {lesson:{topic,goal,level,language},studentInput};
  if (op !== 'start') data.learningState = {plan,criteria,phase,checkpoint:checkpoint+1,lastQuestion,drawingTask,attempts,lastFeedback};
  const phaseText = `OPERATION ${op}: ${RULES[op]}${repair ? '\nThe previous response failed structural validation. Return exactly the specified keys, counts, glyph names, diagram layout/link rules and short single-line strings. Safety pause is the only exception.' : ''}`;
  return {phaseText,data,op,maxOutputTokens:OUTPUT_LIMITS[op]};
}
