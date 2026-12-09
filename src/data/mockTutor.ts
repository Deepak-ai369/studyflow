import {
  ChatMessage,
  Conversation,
  PlanStageChip,
  SkillLevel,
  TopicData,
  TopicId,
} from '../types/tutor';

/**
 * ============================================================================
 * StudyFlow Mock Tutor Module (Front-End Only)
 * ----------------------------------------------------------------------------
 * All tutor plans, flowchart diagrams, explanations, and "Check yourself"
 * questions live in this single module so a real AI backend can replace
 * `matchTopic()`, `buildPlanMessage()`, and `buildStageMessage()` later.
 * ============================================================================
 */

export const MOCK_TOPICS: Record<TopicId, TopicData> = {
  'python-loops': {
    id: 'python-loops',
    title: 'Python loops',
    skillLabel: 'Python Loops',
    summary: 'Repeat tasks cleanly using for loops, range(), while loops, and loop controls.',
    stages: [
      {
        stageNumber: 1,
        title: 'How a for loop visits each item',
        shortLabel: '1. For loops',
        diagram: {
          title: 'Flowchart: Python for loop',
          width: 540,
          height: 330,
          nodes: [
            { id: 'start', stepNumber: 1, label: 'Start list', sublabel: '["A", "B", "C"]', kind: 'start', x: 220, y: 34 },
            { id: 'check', stepNumber: 2, label: 'Any item left?', kind: 'decision', x: 220, y: 125 },
            { id: 'body', stepNumber: 3, label: 'Run loop body', sublabel: 'print(item)', kind: 'process', x: 220, y: 230 },
            { id: 'done', stepNumber: 4, label: 'Loop finished', kind: 'end', x: 440, y: 125 },
          ],
          edges: [
            { from: 'start', to: 'check', curve: 'straight' },
            { from: 'check', to: 'body', label: 'Yes', curve: 'straight' },
            { from: 'body', to: 'check', label: 'Next item', curve: 'loop-left' },
            { from: 'check', to: 'done', label: 'No', curve: 'branch-right' },
          ],
        },
        explanationByLevel: {
          'New to this':
            'A for loop lets Python walk through a list one item at a time without you writing the same line over and over. When there are no items left, the loop stops on its own.',
          'Know the basics':
            'A for loop iterates over any sequence (like a list or string). On each turn, Python binds the next element to your loop variable and runs the indented block.',
          'Comfortable':
            'Python’s for loop uses the iterator protocol under the hood: it requests the next item until StopIteration is raised, keeping iteration clean and off-by-one free.',
        },
        codeExample: `subjects = ["Math", "Code", "AI"]\nfor item in subjects:\n    print("Studying", item)`,
        checkQuestion: {
          id: 'py-1',
          prompt: 'How many times will print(item) run for items = ["red", "blue", "green"]?',
          options: ['1 time', '2 times', '3 times', 'It runs forever'],
          correctIndex: 2,
          explanation: 'There are 3 items in the list, so the loop visits each item once and runs 3 times.',
        },
      },
      {
        stageNumber: 2,
        title: 'Counting with range()',
        shortLabel: '2. range()',
        diagram: {
          title: 'Flowchart: Counting with range(1, 4)',
          width: 540,
          height: 335,
          nodes: [
            { id: 'init', stepNumber: 1, label: 'Set n = 1', sublabel: 'range(1, 4)', kind: 'start', x: 220, y: 34 },
            { id: 'cond', stepNumber: 2, label: 'Is n < 4?', kind: 'decision', x: 220, y: 125 },
            { id: 'work', stepNumber: 3, label: 'Use n, then n + 1', sublabel: 'print(n)', kind: 'process', x: 220, y: 232 },
            { id: 'stop', stepNumber: 4, label: 'Stop before 4', kind: 'end', x: 440, y: 125 },
          ],
          edges: [
            { from: 'init', to: 'cond', curve: 'straight' },
            { from: 'cond', to: 'work', label: 'Yes', curve: 'straight' },
            { from: 'work', to: 'cond', label: 'Step +1', curve: 'loop-left' },
            { from: 'cond', to: 'stop', label: 'No', curve: 'branch-right' },
          ],
        },
        explanationByLevel: {
          'New to this':
            'When you want to repeat something a certain number of times, use range(). Remember one golden rule: range(start, stop) includes start, and stops right before stop.',
          'Know the basics':
            'range(start, stop, step) generates numbers lazily on demand. Because stop is exclusive, range(1, 4) produces 1, 2, 3 — never 4.',
          'Comfortable':
            'range() returns an immutable sequence object in O(1) memory. Half-open intervals [start, stop) keep slice lengths exact: len(range(a, b)) equals b - a.',
        },
        codeExample: `for n in range(1, 4):\n    print("Step", n)\n# Prints 1, 2, 3`,
        checkQuestion: {
          id: 'py-2',
          prompt: 'Which numbers does range(2, 6) give you?',
          options: ['2, 3, 4, 5, 6', '2, 3, 4, 5', '3, 4, 5, 6', '1, 2, 3, 4, 5'],
          correctIndex: 1,
          explanation: 'range(2, 6) starts at 2 and stops right before 6, giving 2, 3, 4, and 5.',
        },
      },
      {
        stageNumber: 3,
        title: 'while loops and stop conditions',
        shortLabel: '3. while loops',
        diagram: {
          title: 'Flowchart: while loop guard',
          width: 540,
          height: 340,
          nodes: [
            { id: 'start', stepNumber: 1, label: 'score = 0', kind: 'start', x: 220, y: 34 },
            { id: 'test', stepNumber: 2, label: 'score < 3?', kind: 'decision', x: 220, y: 125 },
            { id: 'update', stepNumber: 3, label: 'score = score + 1', sublabel: 'Must change!', kind: 'process', x: 220, y: 235 },
            { id: 'exit', stepNumber: 4, label: 'Continue code', kind: 'end', x: 440, y: 125 },
          ],
          edges: [
            { from: 'start', to: 'test', curve: 'straight' },
            { from: 'test', to: 'update', label: 'True', curve: 'straight' },
            { from: 'update', to: 'test', label: 'Re-check', curve: 'loop-left' },
            { from: 'test', to: 'exit', label: 'False', curve: 'branch-right' },
          ],
        },
        explanationByLevel: {
          'New to this':
            'A while loop keeps going as long as a rule is True. Always change something inside the loop so the rule eventually becomes False — otherwise your program runs forever!',
          'Know the basics':
            'Use a while loop when you do not know the exact count ahead of time, like waiting for valid user input. Make sure every path moves closer to the exit condition.',
          'Comfortable':
            'while loops test an invariant before each iteration. Ensuring monotonic progress toward the terminating condition prevents infinite loops.',
        },
        codeExample: `tries = 3\nwhile tries > 0:\n    print("Tries left:", tries)\n    tries -= 1`,
        checkQuestion: {
          id: 'py-3',
          prompt: 'What happens if you forget `tries -= 1` inside `while tries > 0:` when `tries = 3`?',
          options: [
            'Python skips the loop',
            'It runs exactly 3 times',
            'It causes an infinite loop',
            'It stops after 1 turn',
          ],
          correctIndex: 2,
          explanation: 'Because tries stays 3 forever, tries > 0 is always True, creating an infinite loop.',
        },
      },
      {
        stageNumber: 4,
        title: 'Using break and continue',
        shortLabel: '4. break & continue',
        diagram: {
          title: 'Flowchart: break vs continue',
          width: 540,
          height: 345,
          nodes: [
            { id: 'next', stepNumber: 1, label: 'Pick next item', kind: 'start', x: 215, y: 34 },
            { id: 'skip', stepNumber: 2, label: 'Skip item?', kind: 'decision', x: 215, y: 125 },
            { id: 'stop', stepNumber: 3, label: 'Found target?', kind: 'decision', x: 215, y: 230 },
            { id: 'run', stepNumber: 4, label: 'Process item', kind: 'process', x: 215, y: 312 },
            { id: 'breakOut', stepNumber: 5, label: 'break: Exit loop', kind: 'end', x: 438, y: 230 },
          ],
          edges: [
            { from: 'next', to: 'skip', curve: 'straight' },
            { from: 'skip', to: 'next', label: 'continue', curve: 'loop-left', laneOffset: 0 },
            { from: 'skip', to: 'stop', label: 'No', curve: 'straight' },
            { from: 'stop', to: 'breakOut', label: 'Yes', curve: 'branch-right' },
            { from: 'stop', to: 'run', label: 'No', curve: 'straight' },
            { from: 'run', to: 'next', label: 'Loop', curve: 'loop-left', laneOffset: 36 },
          ],
        },
        explanationByLevel: {
          'New to this':
            '`continue` skips just the current turn and jumps back to the top of the loop. `break` stops the whole loop immediately and moves on.',
          'Know the basics':
            'Use `continue` to filter out unwanted items early without deep nesting, and `break` as soon as a search finds what it needs.',
          'Comfortable':
            '`continue` short-circuits the current iteration and re-evaluates the loop header; `break` exits the innermost loop immediately without running an attached `else:` clause.',
        },
        codeExample: `for n in [1, 2, 3, 4]:\n    if n == 2:\n        continue  # skip 2\n    if n == 4:\n        break     # stop at 4\n    print(n)`,
        checkQuestion: {
          id: 'py-4',
          prompt: 'In the code above, what numbers get printed?',
          options: ['1 and 3', '1, 2, and 3', '1, 3, and 4', 'Only 1'],
          correctIndex: 0,
          explanation: '1 prints, 2 is skipped by continue, 3 prints, and 4 triggers break before print(n) runs.',
        },
      },
    ],
  },

  recursion: {
    id: 'recursion',
    title: 'Recursion',
    skillLabel: 'Recursion',
    summary: 'Solve big problems by breaking them into smaller self-similar steps with a clear base case.',
    stages: [
      {
        stageNumber: 1,
        title: 'A function calling itself',
        shortLabel: '1. Self-calls',
        diagram: {
          title: 'Flowchart: Countdown using recursion',
          width: 540,
          height: 335,
          nodes: [
            { id: 'call', stepNumber: 1, label: 'countdown(n)', kind: 'start', x: 220, y: 34 },
            { id: 'base', stepNumber: 2, label: 'Is n == 0?', kind: 'decision', x: 220, y: 125 },
            { id: 'step', stepNumber: 3, label: 'Print n, call (n - 1)', sublabel: 'Smaller problem', kind: 'process', x: 220, y: 235 },
            { id: 'done', stepNumber: 4, label: 'Print "Go!" & stop', kind: 'end', x: 440, y: 125 },
          ],
          edges: [
            { from: 'call', to: 'base', curve: 'straight' },
            { from: 'base', to: 'done', label: 'Yes', curve: 'branch-right' },
            { from: 'base', to: 'step', label: 'No', curve: 'straight' },
            { from: 'step', to: 'call', label: 'Call self', curve: 'loop-left' },
          ],
        },
        explanationByLevel: {
          'New to this':
            'Recursion is when a function solves a big task by calling itself on a slightly smaller version of the same task — like opening nested Russian dolls until you reach the tiniest one.',
          'Know the basics':
            'A recursive function splits work into one small step plus a recursive call on a smaller input. Each call gets closer to the simplest case.',
          'Comfortable':
            'Recursion expresses inductive definitions directly in code: reduce problem size n toward a trivial base case while delegating the subproblem to the same function.',
        },
        codeExample: `def countdown(n):\n    if n == 0:\n        print("Go!")\n        return\n    print(n)\n    countdown(n - 1)`,
        checkQuestion: {
          id: 'rec-1',
          prompt: 'When `countdown(3)` calls `countdown(2)`, what changed?',
          options: [
            'The function name changed',
            'The input became smaller (toward 0)',
            'The loop ran backwards',
            'Nothing changed',
          ],
          correctIndex: 1,
          explanation: 'Each recursive call shrinks the input by 1 (3 → 2 → 1 → 0) so the problem gets closer to stopping.',
        },
      },
      {
        stageNumber: 2,
        title: 'The Base Case vs Recursive Case',
        shortLabel: '2. Base case',
        diagram: {
          title: 'Flowchart: Two parts of every recursion',
          width: 540,
          height: 335,
          nodes: [
            { id: 'in', stepNumber: 1, label: 'Receive input n', kind: 'start', x: 220, y: 34 },
            { id: 'guard', stepNumber: 2, label: 'Base case met?', sublabel: 'Simplest input', kind: 'decision', x: 220, y: 125 },
            { id: 'rec', stepNumber: 3, label: 'Recursive case', sublabel: 'Shrink input', kind: 'process', x: 220, y: 235 },
            { id: 'ret', stepNumber: 4, label: 'Return direct answer', kind: 'end', x: 440, y: 125 },
          ],
          edges: [
            { from: 'in', to: 'guard', curve: 'straight' },
            { from: 'guard', to: 'ret', label: 'Yes', curve: 'branch-right' },
            { from: 'guard', to: 'rec', label: 'No', curve: 'straight' },
            { from: 'rec', to: 'guard', label: 'Smaller n', curve: 'loop-left' },
          ],
        },
        explanationByLevel: {
          'New to this':
            'Every recursive function needs two parts: a Base Case (when to stop immediately) and a Recursive Case (how to shrink the problem). Without a base case, it crashes!',
          'Know the basics':
            'Check the base case at the very top of your function. If you miss it or never reach it, Python raises a RecursionError when the call limit fills up.',
          'Comfortable':
            'Total termination requires well-founded recursion: every recursive branch must strictly decrease a bounded measure toward at least one reachable base case.',
        },
        codeExample: `def sum_to(n):\n    if n <= 1:        # Base case\n        return n\n    return n + sum_to(n - 1)  # Recursive case`,
        checkQuestion: {
          id: 'rec-2',
          prompt: 'What happens if a recursive function has NO base case?',
          options: [
            'It returns 0 automatically',
            'It runs once and exits',
            'It keeps calling itself until a crash/error',
            'It converts into a for loop',
          ],
          correctIndex: 2,
          explanation: 'Without a base case, the function never stops calling itself and hits a stack overflow / RecursionError.',
        },
      },
      {
        stageNumber: 3,
        title: 'How the Call Stack remembers steps',
        shortLabel: '3. Call stack',
        diagram: {
          title: 'Flowchart: Call Stack push & unwind',
          width: 540,
          height: 340,
          nodes: [
            { id: 'push', stepNumber: 1, label: 'Pause & push frame', sublabel: 'Save local n', kind: 'process', x: 220, y: 40 },
            { id: 'top', stepNumber: 2, label: 'Reached base case?', kind: 'decision', x: 220, y: 135 },
            { id: 'pop', stepNumber: 3, label: 'Pop frame & combine', sublabel: 'Return upward', kind: 'process', x: 220, y: 242 },
            { id: 'final', stepNumber: 4, label: 'Final result ready', kind: 'end', x: 440, y: 242 },
          ],
          edges: [
            { from: 'push', to: 'top', curve: 'straight' },
            { from: 'top', to: 'push', label: 'No (go deeper)', curve: 'loop-left' },
            { from: 'top', to: 'pop', label: 'Yes (unwind)', curve: 'straight' },
            { from: 'pop', to: 'final', label: 'Stack empty', curve: 'branch-right' },
          ],
        },
        explanationByLevel: {
          'New to this':
            'Think of the Call Stack like a stack of sticky notes. Each paused function waits on the stack until the smaller call finishes and hands back its answer.',
          'Know the basics':
            'Each recursive call creates its own stack frame holding its own local variables. Once the base case returns, frames pop off in reverse order (last in, first out).',
          'Comfortable':
            'Recursion trades O(depth) call-stack space to preserve pending continuations. When unwinding, each frame resumes right after its recursive call site.',
        },
        codeExample: `# sum_to(3) waits for sum_to(2),\n# which waits for sum_to(1) -> returns 1,\n# then 2 + 1 = 3, then 3 + 3 = 6`,
        checkQuestion: {
          id: 'rec-3',
          prompt: 'When `sum_to(3)` calls `sum_to(2)` and then `sum_to(1)`, which one finishes FIRST?',
          options: ['sum_to(3)', 'sum_to(2)', 'sum_to(1)', 'They all finish together'],
          correctIndex: 2,
          explanation: 'sum_to(1) hits the base case first, returns 1, and lets sum_to(2) and sum_to(3) finish in order.',
        },
      },
      {
        stageNumber: 4,
        title: 'Tracing Factorial step by step',
        shortLabel: '4. Factorial trace',
        diagram: {
          title: 'Flowchart: fact(n) = n * fact(n - 1)',
          width: 540,
          height: 335,
          nodes: [
            { id: 'start', stepNumber: 1, label: 'fact(n)', kind: 'start', x: 220, y: 34 },
            { id: 'isOne', stepNumber: 2, label: 'Is n <= 1?', kind: 'decision', x: 220, y: 125 },
            { id: 'mult', stepNumber: 3, label: 'n * fact(n - 1)', sublabel: 'Multiply on return', kind: 'process', x: 220, y: 235 },
            { id: 'one', stepNumber: 4, label: 'Return 1', kind: 'end', x: 440, y: 125 },
          ],
          edges: [
            { from: 'start', to: 'isOne', curve: 'straight' },
            { from: 'isOne', to: 'one', label: 'Yes', curve: 'branch-right' },
            { from: 'isOne', to: 'mult', label: 'No', curve: 'straight' },
            { from: 'mult', to: 'start', label: 'n - 1', curve: 'loop-left' },
          ],
        },
        explanationByLevel: {
          'New to this':
            'Factorial of 4 (written 4!) means 4 × 3 × 2 × 1 = 24. Using recursion, fact(4) simply asks for fact(3), then multiplies the answer by 4.',
          'Know the basics':
            'Trace from the base case up: fact(1) = 1, fact(2) = 2 × 1 = 2, fact(3) = 3 × 2 = 6, fact(4) = 4 × 6 = 24.',
          'Comfortable':
            'Factorial is a classic linear recursion: depth n, O(n) time, O(n) stack space (or O(1) space if rewritten with an accumulator loop).',
        },
        codeExample: `def fact(n):\n    if n <= 1:\n        return 1\n    return n * fact(n - 1)\n\nprint(fact(4))  # 24`,
        checkQuestion: {
          id: 'rec-4',
          prompt: 'What does `fact(3)` return?',
          options: ['3', '5', '6', '9'],
          correctIndex: 2,
          explanation: 'fact(3) computes 3 × fact(2) = 3 × 2 × fact(1) = 3 × 2 × 1 = 6.',
        },
      },
    ],
  },

  'machine-learning-basics': {
    id: 'machine-learning-basics',
    title: 'Machine learning basics',
    skillLabel: 'Machine Learning',
    summary: 'Understand how computers learn patterns from examples instead of fixed if-else rules.',
    stages: [
      {
        stageNumber: 1,
        title: 'Fixed Rules vs Learning from Examples',
        shortLabel: '1. Rules vs ML',
        diagram: {
          title: 'Flowchart: How ML differs from classic code',
          width: 540,
          height: 335,
          nodes: [
            { id: 'data', stepNumber: 1, label: 'Data + Answers', sublabel: 'Labeled examples', kind: 'start', x: 220, y: 34 },
            { id: 'fit', stepNumber: 2, label: 'Find pattern', sublabel: 'Model learns rule', kind: 'process', x: 220, y: 125 },
            { id: 'good', stepNumber: 3, label: 'Pattern accurate?', kind: 'decision', x: 220, y: 228 },
            { id: 'ready', stepNumber: 4, label: 'Predict new items', kind: 'end', x: 440, y: 228 },
          ],
          edges: [
            { from: 'data', to: 'fit', curve: 'straight' },
            { from: 'fit', to: 'good', curve: 'straight' },
            { from: 'good', to: 'fit', label: 'No, refine', curve: 'loop-left' },
            { from: 'good', to: 'ready', label: 'Yes', curve: 'branch-right' },
          ],
        },
        explanationByLevel: {
          'New to this':
            'In normal coding, you write exact rules like `if word == "free": spam`. In Machine Learning, you show the computer thousands of example emails, and it figures out the pattern itself.',
          'Know the basics':
            'Traditional programming takes Rules + Data → Answers. Machine learning flips it: Data + Answers → Rules (a trained model) that can predict unseen examples.',
          'Comfortable':
            'Supervised ML approximates an unknown mapping f(x) ≈ y by optimizing model parameters against empirical data rather than hardcoding brittle heuristics.',
        },
        checkQuestion: {
          id: 'ml-1',
          prompt: 'Which problem is the BEST fit for Machine Learning instead of fixed rules?',
          options: [
            'Adding two numbers together',
            'Sorting 10 names alphabetically',
            'Recognizing handwritten digits in photos',
            'Converting Celsius to Fahrenheit',
          ],
          correctIndex: 2,
          explanation: 'Everyone writes digits slightly differently, so writing manual if-else pixel rules is nearly impossible — learning from examples works much better.',
        },
      },
      {
        stageNumber: 2,
        title: 'Features, Labels, and Datasets',
        shortLabel: '2. Features & Labels',
        diagram: {
          title: 'Flowchart: Preparing data for learning',
          width: 540,
          height: 335,
          nodes: [
            { id: 'raw', stepNumber: 1, label: 'Raw examples', sublabel: 'House size, rooms', kind: 'start', x: 220, y: 34 },
            { id: 'split', stepNumber: 2, label: 'Inputs (X) & Label (y)', sublabel: 'Size -> Price', kind: 'process', x: 220, y: 125 },
            { id: 'clean', stepNumber: 3, label: 'Data clean?', kind: 'decision', x: 220, y: 228 },
            { id: 'train', stepNumber: 4, label: 'Send to training', kind: 'end', x: 440, y: 228 },
          ],
          edges: [
            { from: 'raw', to: 'split', curve: 'straight' },
            { from: 'split', to: 'clean', curve: 'straight' },
            { from: 'clean', to: 'split', label: 'Fix missing', curve: 'loop-left' },
            { from: 'clean', to: 'train', label: 'Yes', curve: 'branch-right' },
          ],
        },
        explanationByLevel: {
          'New to this':
            'Think of a table: the clues you give the model (like study hours and attendance) are called Features. The final answer you want it to guess (exam score) is the Label.',
          'Know the basics':
            'Every row is one example. Features (X) are measurable input columns, and the Label (y) is the target value the model tries to predict.',
          'Comfortable':
            'Feature engineering shapes raw observations into informative numeric vectors X, while clean, representative target labels y define the supervised signal.',
        },
        checkQuestion: {
          id: 'ml-2',
          prompt: 'If a model predicts whether an email is Spam using word count and sender, what is "Spam / Not Spam"?',
          options: ['A feature', 'The label', 'A loop counter', 'The training step'],
          correctIndex: 1,
          explanation: 'The target answer we want the model to predict ("Spam" or "Not Spam") is the label.',
        },
      },
      {
        stageNumber: 3,
        title: 'The Training Loop: Guess, Check, Adjust',
        shortLabel: '3. Training loop',
        diagram: {
          title: 'Flowchart: How a model improves',
          width: 540,
          height: 340,
          nodes: [
            { id: 'guess', stepNumber: 1, label: 'Make prediction', sublabel: 'Model guesses y', kind: 'process', x: 220, y: 40 },
            { id: 'loss', stepNumber: 2, label: 'Measure error (Loss)', sublabel: 'Compare vs truth', kind: 'process', x: 220, y: 128 },
            { id: 'check', stepNumber: 3, label: 'Error small enough?', kind: 'decision', x: 220, y: 225 },
            { id: 'tune', stepNumber: 4, label: 'Adjust weights', kind: 'process', x: 220, y: 312 },
            { id: 'done', stepNumber: 5, label: 'Save trained model', kind: 'end', x: 440, y: 225 },
          ],
          edges: [
            { from: 'guess', to: 'loss', curve: 'straight' },
            { from: 'loss', to: 'check', curve: 'straight' },
            { from: 'check', to: 'done', label: 'Yes', curve: 'branch-right' },
            { from: 'check', to: 'tune', label: 'No', curve: 'straight' },
            { from: 'tune', to: 'guess', label: 'Next epoch', curve: 'loop-left' },
          ],
        },
        explanationByLevel: {
          'New to this':
            'Training works like practicing basketball shots: the model takes a guess, checks how far off it was (called the Loss), and nudges its internal numbers to miss by less next time.',
          'Know the basics':
            'Inside the training loop, the loss function scores how wrong predictions are. An optimizer updates model weights step by step to lower that loss.',
          'Comfortable':
            'Each epoch runs forward inference, evaluates a differentiable loss L(ŷ, y), and takes a gradient-descent step θ ← θ − η∇L until convergence.',
        },
        checkQuestion: {
          id: 'ml-3',
          prompt: 'During training, what does a smaller "Loss" mean?',
          options: [
            'The model lost its data',
            'The model’s guesses are closer to the right answers',
            'The computer is running slower',
            'The dataset has fewer rows',
          ],
          correctIndex: 1,
          explanation: 'Loss measures prediction error — lower loss means the model’s predictions match the real answers better.',
        },
      },
      {
        stageNumber: 4,
        title: 'Testing on New Data & Overfitting',
        shortLabel: '4. Overfitting',
        diagram: {
          title: 'Flowchart: Checking generalization',
          width: 540,
          height: 335,
          nodes: [
            { id: 'split', stepNumber: 1, label: 'Split Train & Test', sublabel: 'Keep test unseen', kind: 'start', x: 220, y: 34 },
            { id: 'eval', stepNumber: 2, label: 'Test on unseen data', kind: 'process', x: 220, y: 125 },
            { id: 'over', stepNumber: 3, label: 'Good on test set?', kind: 'decision', x: 220, y: 228 },
            { id: 'fix', stepNumber: 4, label: 'Simplify / add data', kind: 'process', x: 220, y: 310 },
            { id: 'ship', stepNumber: 5, label: 'Model generalizes!', kind: 'end', x: 440, y: 228 },
          ],
          edges: [
            { from: 'split', to: 'eval', curve: 'straight' },
            { from: 'eval', to: 'over', curve: 'straight' },
            { from: 'over', to: 'ship', label: 'Yes', curve: 'branch-right' },
            { from: 'over', to: 'fix', label: 'No (Overfit)', curve: 'straight' },
            { from: 'fix', to: 'eval', label: 'Re-test', curve: 'loop-left' },
          ],
        },
        explanationByLevel: {
          'New to this':
            'If a student memorizes past exam answers without understanding, they fail new questions. Models do that too — it is called Overfitting. Testing on unseen data catches it.',
          'Know the basics':
            'Always hold out a Test Set the model never saw during training. High training accuracy + low test accuracy is the classic sign of overfitting.',
          'Comfortable':
            'Generalization gap (test loss minus train loss) exposes high-variance overfitting, which you counter with regularization, more diverse data, or simpler model capacity.',
        },
        checkQuestion: {
          id: 'ml-4',
          prompt: 'A model scores 99% on training examples but only 55% on new test examples. What happened?',
          options: [
            'It overfit (memorized training data)',
            'It has too much test data',
            'The loss became negative',
            'It learned too slowly',
          ],
          correctIndex: 0,
          explanation: 'Memorizing training examples instead of learning the real pattern causes high training accuracy and poor test accuracy (overfitting).',
        },
      },
    ],
  },

  'how-http-works': {
    id: 'how-http-works',
    title: 'How HTTP works',
    skillLabel: 'HTTP & Web',
    summary: 'Follow how your browser talks to servers using requests, methods, status codes, and HTTPS.',
    stages: [
      {
        stageNumber: 1,
        title: 'Client, Server, and the URL',
        shortLabel: '1. Client & Server',
        diagram: {
          title: 'Flowchart: Basic HTTP round-trip',
          width: 540,
          height: 335,
          nodes: [
            { id: 'user', stepNumber: 1, label: 'Browser (Client)', sublabel: 'Opens URL', kind: 'start', x: 220, y: 34 },
            { id: 'req', stepNumber: 2, label: 'Send HTTP Request', kind: 'process', x: 220, y: 125 },
            { id: 'srv', stepNumber: 3, label: 'Server found?', kind: 'decision', x: 220, y: 225 },
            { id: 'res', stepNumber: 4, label: 'Return webpage', kind: 'end', x: 440, y: 225 },
            { id: 'err', stepNumber: 5, label: 'Show connection error', kind: 'end', x: 220, y: 310 },
          ],
          edges: [
            { from: 'user', to: 'req', curve: 'straight' },
            { from: 'req', to: 'srv', curve: 'straight' },
            { from: 'srv', to: 'res', label: 'Yes', curve: 'branch-right' },
            { from: 'srv', to: 'err', label: 'No', curve: 'straight' },
          ],
        },
        explanationByLevel: {
          'New to this':
            'HTTP is the language browsers and servers use to talk. Your browser (the Client) sends a polite note asking for a page, and the Server sends the page back.',
          'Know the basics':
            'HTTP follows a strict Request → Response cycle. The URL tells the browser which server to contact (domain) and which specific resource path to ask for.',
          'Comfortable':
            'HTTP is a stateless application-layer protocol over TCP/TLS: the client resolves DNS, opens a socket, transmits a request message, and awaits the server’s response.',
        },
        checkQuestion: {
          id: 'http-1',
          prompt: 'In an HTTP conversation, who starts by sending the Request?',
          options: [
            'The server',
            'The client (such as your web browser)',
            'The database',
            'The Wi-Fi cable',
          ],
          correctIndex: 1,
          explanation: 'The client (your browser or app) always initiates by sending a Request to the server.',
        },
      },
      {
        stageNumber: 2,
        title: 'GET vs POST Requests',
        shortLabel: '2. GET & POST',
        diagram: {
          title: 'Flowchart: Picking GET vs POST',
          width: 540,
          height: 330,
          nodes: [
            { id: 'action', stepNumber: 1, label: 'User action', kind: 'start', x: 220, y: 34 },
            { id: 'type', stepNumber: 2, label: 'Sending new data?', kind: 'decision', x: 220, y: 128 },
            { id: 'get', stepNumber: 3, label: 'Use GET request', sublabel: 'Read / fetch page', kind: 'process', x: 220, y: 235 },
            { id: 'post', stepNumber: 4, label: 'Use POST request', sublabel: 'Submit form / login', kind: 'process', x: 440, y: 128 },
          ],
          edges: [
            { from: 'action', to: 'type', curve: 'straight' },
            { from: 'type', to: 'get', label: 'No (Read)', curve: 'straight' },
            { from: 'type', to: 'post', label: 'Yes (Create)', curve: 'branch-right' },
          ],
        },
        explanationByLevel: {
          'New to this':
            'Every HTTP request has a verb telling the server what you want. `GET` means "Please show me this page." `POST` means "Here is new data to save, like a comment or quiz answer."',
          'Know the basics':
            'GET requests fetch data without changing server state (parameters live in the URL). POST requests carry a body payload to create or submit data.',
          'Comfortable':
            'GET is safe and idempotent (cacheable, no side effects), whereas POST transmits a request body and is non-idempotent—designed for state-mutating operations.',
        },
        checkQuestion: {
          id: 'http-2',
          prompt: 'Which HTTP method should you use when submitting a new comment on a blog?',
          options: ['GET', 'POST', 'PING', 'OPEN'],
          correctIndex: 1,
          explanation: 'POST sends new data (like a comment) in the request body so the server can save it.',
        },
      },
      {
        stageNumber: 3,
        title: 'Status Codes: 200, 404, 500',
        shortLabel: '3. Status codes',
        diagram: {
          title: 'Flowchart: Reading Server Status Codes',
          width: 540,
          height: 340,
          nodes: [
            { id: 'res', stepNumber: 1, label: 'Server checks request', kind: 'start', x: 215, y: 34 },
            { id: 'found', stepNumber: 2, label: 'Resource exists?', kind: 'decision', x: 215, y: 125 },
            { id: 'ok', stepNumber: 3, label: 'Server crash?', kind: 'decision', x: 215, y: 230 },
            { id: 'c200', stepNumber: 4, label: '200 OK — Send data', kind: 'end', x: 215, y: 312 },
            { id: 'c404', stepNumber: 5, label: '404 Not Found', kind: 'end', x: 438, y: 125 },
            { id: 'c500', stepNumber: 6, label: '500 Server Error', kind: 'end', x: 438, y: 230 },
          ],
          edges: [
            { from: 'res', to: 'found', curve: 'straight' },
            { from: 'found', to: 'c404', label: 'No', curve: 'branch-right' },
            { from: 'found', to: 'ok', label: 'Yes', curve: 'straight' },
            { from: 'ok', to: 'c500', label: 'Yes', curve: 'branch-right' },
            { from: 'ok', to: 'c200', label: 'No', curve: 'straight' },
          ],
        },
        explanationByLevel: {
          'New to this':
            'Every reply starts with a 3-digit number so your browser instantly knows what happened: `200` means everything worked, `404` means that page does not exist, and `500` means the server had a bug.',
          'Know the basics':
            '2xx codes mean success, 4xx codes point to a client/URL mistake (like 404 Not Found), and 5xx codes mean something broke on the server.',
          'Comfortable':
            'Status code classes give clients machine-readable outcomes before parsing the body: 2xx Success, 3xx Redirect, 4xx Client Error, 5xx Server Error.',
        },
        checkQuestion: {
          id: 'http-3',
          prompt: 'You mistype a link `/studdy` instead of `/study`. Which status code will the server likely reply with?',
          options: ['200 OK', '404 Not Found', '500 Internal Error', '100 Continue'],
          correctIndex: 1,
          explanation: '404 Not Found means the server is working fine, but no page exists at that mistyped URL.',
        },
      },
      {
        stageNumber: 4,
        title: 'Retries, Caching, and HTTPS',
        shortLabel: '4. Caching & HTTPS',
        diagram: {
          title: 'Flowchart: Cache & Retry Loop',
          width: 540,
          height: 340,
          nodes: [
            { id: 'need', stepNumber: 1, label: 'Need webpage data', kind: 'start', x: 220, y: 34 },
            { id: 'cache', stepNumber: 2, label: 'Fresh copy in cache?', kind: 'decision', x: 220, y: 125 },
            { id: 'fetch', stepNumber: 3, label: 'Fetch via HTTPS', sublabel: 'Encrypted channel', kind: 'process', x: 220, y: 230 },
            { id: 'retry', stepNumber: 4, label: 'Success?', kind: 'decision', x: 220, y: 310 },
            { id: 'use', stepNumber: 5, label: 'Render page fast', kind: 'end', x: 440, y: 125 },
          ],
          edges: [
            { from: 'need', to: 'cache', curve: 'straight' },
            { from: 'cache', to: 'use', label: 'Yes (Fast!)', curve: 'branch-right' },
            { from: 'cache', to: 'fetch', label: 'No', curve: 'straight' },
            { from: 'fetch', to: 'retry', curve: 'straight' },
            { from: 'retry', to: 'fetch', label: 'Retry once', curve: 'loop-left' },
            { from: 'retry', to: 'use', label: '200 OK', curve: 'branch-right-up' },
          ],
        },
        explanationByLevel: {
          'New to this':
            'To load pages faster, browsers save copies of images in a local Cache so they do not re-download them. And the "S" in HTTPS locks the message with encryption so strangers on Wi-Fi cannot read it.',
          'Know the basics':
            'HTTP Headers carry extra instructions like `Cache-Control` (how long to save a copy) and `Content-Type: application/json`. HTTPS wraps HTTP inside TLS encryption.',
          'Comfortable':
            'Cache-Control / ETag headers avoid redundant transfers via 304 Not Modified, while TLS (HTTPS) provides confidentiality, integrity, and server authentication.',
        },
        checkQuestion: {
          id: 'http-4',
          prompt: 'What does the "S" in HTTPS add to normal HTTP?',
          options: [
            'Slower downloads',
            'Encryption so others on the network cannot read your data',
            'Bigger font sizes',
            'Offline storage only',
          ],
          correctIndex: 1,
          explanation: 'HTTPS encrypts the traffic between your browser and the server using TLS so passwords and messages stay private.',
        },
      },
    ],
  },
};

export const AVAILABLE_TOPICS_LIST: { id: TopicId; title: string; summary: string }[] = [
  { id: 'python-loops', title: 'Python loops', summary: MOCK_TOPICS['python-loops'].summary },
  { id: 'recursion', title: 'Recursion', summary: MOCK_TOPICS['recursion'].summary },
  {
    id: 'machine-learning-basics',
    title: 'Machine learning basics',
    summary: MOCK_TOPICS['machine-learning-basics'].summary,
  },
  { id: 'how-http-works', title: 'How HTTP works', summary: MOCK_TOPICS['how-http-works'].summary },
];

/**
 * Names the built-in topics answer to. A built-in topic is used only when the
 * student asked for exactly that topic; everything else goes to the model, so a
 * question like "Python dictionaries" is never swapped for the loops lesson.
 */
const BUILTIN_ALIASES: Record<TopicId, string[]> = {
  'python-loops': [
    'python loops',
    'python loop',
    'loops in python',
    'python for loop',
    'for loop in python',
    'python while loop',
    'while loop in python',
    'python range function',
    'range in python',
  ],
  recursion: ['recursion', 'recursive function', 'recursive functions', 'what is recursion'],
  'machine-learning-basics': [
    'machine learning basics',
    'machine learning',
    'ml basics',
    'what is machine learning',
  ],
  'how-http-works': ['how http works', 'http basics', 'what is http', 'http request and response'],
};

function normalizeTopic(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Matches a student's free-text topic request to one of the 4 built-in topics.
 *
 * mode "strict" (used whenever the model is on): only an exact topic name
 * counts. Anything else returns null and is answered by the model.
 * mode "loose" (demo mode, no model key): a keyword match, so the four
 * hand-written topics are still reachable when nothing else can answer.
 */
export function matchTopic(input: string, mode: 'strict' | 'loose' = 'strict'): TopicId | null {
  const q = normalizeTopic(input);
  if (!q) return null;

  for (const [id, aliases] of Object.entries(BUILTIN_ALIASES) as [TopicId, string[]][]) {
    if (aliases.includes(q)) return id;
  }
  if (mode === 'strict') return null;

  if (q.includes('loop') || q.includes('python') || q.includes('for ') || q.includes('while') || q.includes('range')) {
    return 'python-loops';
  }
  if (q.includes('recurs') || q.includes('base case') || q.includes('call stack') || q.includes('factorial')) {
    return 'recursion';
  }
  if (q.includes('machine learning') || q === 'ml' || q.includes('ml ') || q.includes('ai') || q.includes('overfit') || q.includes('training')) {
    return 'machine-learning-basics';
  }
  if (q.includes('http') || q.includes('web') || q.includes('status code') || q.includes('404') || q.includes('client') || q.includes('server')) {
    return 'how-http-works';
  }

  return null;
}

export function buildPlanMessage(
  topicId: TopicId,
  level: SkillLevel,
  days?: number
): ChatMessage {
  const topic = MOCK_TOPICS[topicId];
  const stages: PlanStageChip[] = topic.stages.map((s) => ({
    stageNumber: s.stageNumber,
    title: s.title,
    shortLabel: s.shortLabel,
  }));

  const paceNote =
    days && days > 0
      ? ` paced across ${days} ${days === 1 ? 'day' : 'days'}`
      : '';

  const levelHint =
    level === 'New to this'
      ? 'We will start from zero with clear everyday examples.'
      : level === 'Know the basics'
        ? 'We will focus on core patterns and tricky edge cases.'
        : 'We will keep explanations crisp and focus on mental models.';

  return {
    id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role: 'tutor-plan',
    topicId,
    topicTitle: topic.title,
    intro: `Here is your ${stages.length}-stage plan for ${topic.title}${paceNote} (${level}). ${levelHint} Each stage opens once you answer the check question in the stage before it. Start with Stage 1:`,
    stages,
  };
}

export function buildStageMessage(
  topicId: TopicId,
  stageNumber: number,
  level: SkillLevel
): ChatMessage {
  const topic = MOCK_TOPICS[topicId];
  const stage =
    topic.stages.find((s) => s.stageNumber === stageNumber) ?? topic.stages[0];

  return {
    id: `stage-${topicId}-${stage.stageNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    role: 'tutor-stage',
    topicId,
    stageNumber: stage.stageNumber,
    stageTitle: stage.title,
    diagram: stage.diagram,
    explanation: stage.explanationByLevel[level],
    codeExample: stage.codeExample,
    checkQuestion: stage.checkQuestion,
  };
}

export function buildDemoOnlyMessage(requestedTopic: string): ChatMessage {
  return {
    id: `demo-only-${Date.now()}`,
    role: 'tutor-demo-only',
    requestedTopic,
    message: `Demo only: "${requestedTopic}" is not in this front-end preview yet. When the AI tutor backend is connected, StudyFlow will generate custom stages and flowcharts for any coding or AI topic. For now, pick one of the 4 built-in topics below:`,
    suggestedTopics: AVAILABLE_TOPICS_LIST.map(({ id, title }) => ({ id, title })),
  };
}

export function buildCompletionMessage(
  topicId: TopicId,
  correctCount: number,
  totalCount: number
): ChatMessage {
  const topic = MOCK_TOPICS[topicId];
  return {
    id: `complete-${Date.now()}`,
    role: 'tutor-complete',
    topicTitle: topic.title,
    correctCount,
    totalCount,
    message: `Nice work finishing all ${totalCount} stages of ${topic.title}! You got ${correctCount} out of ${totalCount} check questions right on your first try. Your skill progress in the sidebar has been updated.`,
  };
}

/**
 * Initial realistic conversation history so the sidebar immediately feels alive
 * while still opening on a clean "New chat" ready for the student.
 */
export function createSeedConversations(): Conversation[] {
  const now = Date.now();
  // Every seeded stage starts unanswered: a green "Correct!" is only ever
  // earned by the student answering the check question in this session.
  const pyStage1 = buildStageMessage('python-loops', 1, 'New to this');

  return [
    {
      id: 'seed-python-loops',
      title: 'Python loops',
      topicId: 'python-loops',
      level: 'New to this',
      days: 4,
      currentStageNumber: 1,
      totalStages: 4,
      updatedAt: now - 1000 * 60 * 45,
      messages: [
        {
          id: 'seed-py-u1',
          role: 'student',
          text: 'Python loops',
          level: 'New to this',
          days: 4,
        },
        buildPlanMessage('python-loops', 'New to this', 4),
        pyStage1,
      ],
    },
    {
      id: 'seed-http',
      title: 'How HTTP works',
      topicId: 'how-http-works',
      level: 'Know the basics',
      days: 3,
      currentStageNumber: 1,
      totalStages: 4,
      updatedAt: now - 1000 * 60 * 60 * 5,
      messages: [
        {
          id: 'seed-http-u1',
          role: 'student',
          text: 'How HTTP works',
          level: 'Know the basics',
          days: 3,
        },
        buildPlanMessage('how-http-works', 'Know the basics', 3),
        buildStageMessage('how-http-works', 1, 'Know the basics'),
      ],
    },
  ];
}
