/**
 * Writes teaching notes with Sarvam 105B for every problem that has no notes in
 * problem-notes.ts. Each set is checked before it is kept: its solution has to
 * give the example's answer when run, and its hints must not give the idea away.
 *
 * Run it with `npm run write:notes`. It needs Python 3 and the key in .env, and
 * keeps what auto-notes.ts already has. Name slugs to write those again too.
 */
import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { AUTO_NOTES } from '../dist/problems/auto-notes.js';
import { PROBLEM_LIST } from '../dist/problems/problem-list.js';
import { PROBLEM_NOTES } from '../dist/problems/problem-notes.js';

process.loadEnvFile('.env');
const AT_ONCE = 12;
const TRIES = 5;
const redo = process.argv.slice(2);

const text = (description) => ({ type: 'string', description });
const optional = (description) => ({ type: ['string', 'null'], description });
const properties = {
  solution: text(
    'Complete, correct and efficient Python: one top-level function, or the class the problem asks for. No comments, no example calls.',
  ),
  args: optional(
    'Small example input as the Python arguments for that function, such as "[3, 2, 4], 6". At most 6 items. Build linked lists with linked([1, 2]) and binary trees with tree([1, None, 2]). Null if the problem asks for a class, or its input cannot be built this way.',
  ),
  expected: optional(
    'What the function returns for args, as a Python literal such as "[1, 2]". A returned linked list or tree is written as a list. If the function changes its first argument in place, that argument afterwards. Null if args is null.',
  ),
  example: text(
    'The same example for people, such as "nums = [3, 2, 4], target = 6 → [1, 2]"',
  ),
  statement: text(
    'The problem in two to four short, plain sentences in your own words: what is given and what to return. No examples, no limits, and no hint of the approach.',
  ),
  idea: text(
    'The efficient approach in two to four sentences, precise enough to code from',
  ),
  complexity: text('Its time complexity only, such as "O(n)"'),
  mistakes: {
    type: 'array',
    items: { type: 'string' },
    description:
      'Exactly three common mistakes or weaker approaches, one short sentence each',
  },
  giveaways: {
    type: 'array',
    items: { type: 'string' },
    description:
      'Two to five English words or short phrases that would reveal the approach, such as "hashmap" or "two pointers". Never ordinary words from the problem itself.',
  },
  question: text(
    'One question that makes a learner with a slow or missing idea notice what matters. It must not contain a giveaway.',
  ),
  hint: text(
    'A small hint in one or two sentences, ending with a question. It must not contain a giveaway.',
  ),
  bigHint: text(
    'A bigger hint in two sentences, ending with a question. It leaves only the last step to the learner, and must not contain a giveaway.',
  ),
};
const schema = {
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
};

/** The API keeps to the schema but doesn't show it to the model. */
const FIELDS = Object.entries(properties)
  .map(([name, { description }]) => `- ${name}: ${description}`)
  .join('\n');

const SAMPLE = {
  solution:
    'def search(nums, target):\n    left, right = 0, len(nums) - 1\n    while left <= right:\n        mid = (left + right) // 2\n        if nums[mid] == target:\n            return mid\n        if nums[mid] < target:\n            left = mid + 1\n        else:\n            right = mid - 1\n    return -1',
  expected: '3',
  ...PROBLEM_NOTES['binary-search'],
};

/** Functions whose input is linked in ways that plain values can't show. */
const NO_ARGS = new Set([
  'clone-graph',
  'copy-list-with-random-pointer',
  'linked-list-cycle',
  'first-bad-version',
  'valid-sudoku',
  'lowest-common-ancestor-of-a-binary-search-tree',
]);

/** Facts the model got wrong when it wrote these from memory. */
const FACTS = {
  'subarray-sum-equals-k':
    'Return how many continuous parts add up to k, as a number. Not whether one exists.',
  'min-cost-climbing-stairs':
    'You may start on step 0 or step 1. You pay cost[i] when you leave step i, and then climb one or two steps. The top is just past the last step.',
  'divide-two-integers':
    'Multiplication, division and modulo are not allowed. The result is cut off towards zero, and limited to the 32-bit range. The divisor is never zero.',
  'first-bad-version':
    'You are given n and a function isBadVersion(version). Every version after a bad one is bad too. Use as few calls as possible. The example must be "n = 5, first bad version = 4 → 4".',
  'clone-graph':
    'The example must be "neighbours = [[2, 4], [1, 3], [2, 4], [1, 3]] → a new graph with the same neighbours".',
  'gray-code':
    'The list starts with 0, uses each number from 0 to 2^n - 1 once, and the last and first numbers also differ in one bit.',
  'last-stone-weight':
    'Each turn, the two heaviest stones are smashed together. If they are equal both are gone, otherwise the difference goes back. Return the last weight, or 0.',
  'task-scheduler':
    'The same task must wait at least n turns before it runs again. Return the fewest turns needed, idle ones included. ["A", "A", "A", "B", "B", "B"] with n = 2 gives 8.',
  'rotting-oranges':
    'Each cell is 0 for empty, 1 for a fresh orange or 2 for a rotten one. Every minute, fresh oranges next to a rotten one rot. Return the minutes until none is fresh, or -1.',
};

/** Examples no solution can check, because they have no args. */
const UNCHECKED = {
  'gray-code': 'n = 2 → [0, 1, 3, 2]',
  'valid-sudoku': 'a 9 × 9 board with two 5s in the first row → False',
  'clone-graph':
    'neighbours = [[2, 4], [1, 3], [2, 4], [1, 3]] → a new graph with the same neighbours',
  'copy-list-with-random-pointer':
    'values = [7, 13, 11], random = [None, 0, 1] → a new list with the same values and random links',
  'first-bad-version': 'n = 5, first bad version = 4 → 4',
  'implement-queue-using-stacks':
    'push(1), push(2), peek() → 1, pop() → 1, empty() → False',
  'kth-largest-element-in-a-stream':
    'k = 3, nums = [4, 5, 8, 2], add(3) → 4, add(5) → 5',
  'find-median-from-data-stream':
    'addNum(1), addNum(2), findMedian() → 1.5, addNum(3), findMedian() → 2',
  'insert-delete-getrandom-o1':
    'insert(1) → True, insert(2) → True, remove(1) → True, getRandom() → 2',
  'lowest-common-ancestor-of-a-binary-search-tree':
    'root = [6, 2, 8, 0, 4, 7, 9], p = 2, q = 8 → 6',
};

/** Known examples, as args and expected, where the model kept inventing wrong ones. */
const EXAMPLES = {
  'maximum-subarray': ['[-2, 1, -3, 4, -1, 2, 1, -5]', '6'],
  'edit-distance': ["'horse', 'ros'", '3'],
  'sort-list': ['linked([4, 2, 1, 3])', '[1, 2, 3, 4]'],
  'kth-smallest-element-in-a-bst': ['tree([3, 1, 4, None, 2]), 1', '1'],
  'decode-string': ["'3[a]2[bc]'", "'aaabcbc'"],
  'rotting-oranges': ['[[2, 1, 1], [1, 1, 0], [0, 1, 1]]', '4'],
  'binary-tree-level-order-traversal': [
    'tree([3, 9, 20, None, None, 15, 7])',
    '[[3], [9, 20], [15, 7]]',
  ],
  'construct-binary-tree-from-preorder-and-inorder-traversal': [
    '[3, 9, 20, 15, 7], [9, 3, 15, 20, 7]',
    '[3, 9, 20, None, None, 15, 7]',
  ],
  'longest-repeating-character-replacement': ["'AABABBA', 1", '4'],
  'number-of-connected-components-in-an-undirected-graph': [
    '5, [[0, 1], [1, 2], [3, 4]]',
    '2',
  ],
  'validate-binary-search-tree': ['tree([5, 1, 4, None, None, 3, 6])', 'False'],
  'pacific-atlantic-water-flow': [
    '[[1, 2], [4, 3]]',
    '[[0, 1], [1, 0], [1, 1]]',
  ],
  'merge-k-sorted-lists': ['[linked([1, 4]), linked([2, 3])]', '[1, 2, 3, 4]'],
  'largest-rectangle-in-histogram': ['[2, 1, 5, 6, 2, 3]', '10'],
  'combination-sum': ['[2, 3, 6, 7], 7', '[[2, 2, 3], [7]]'],
  'largest-number': ['[3, 30, 34, 5, 9]', "'9534330'"],
  'koko-eating-bananas': ['[3, 6, 7, 11], 8', '4'],
  '3sum': ['[-1, 0, 1, 2, -1, -4]', '[[-1, -1, 2], [-1, 0, 1]]'],
  'max-points-on-a-line': ['[[1, 1], [2, 2], [3, 3]]', '3'],
  'minimum-one-bit-operations-to-make-integers-zero': ['3', '2'],
  'binary-tree-maximum-path-sum': [
    'tree([-10, 9, 20, None, None, 15, 7])',
    '42',
  ],
  'k-closest-points-to-origin': ['[[1, 3], [-2, 2]], 1', '[[-2, 2]]'],
  'ransom-note': ["'aa', 'aab'", 'True'],
  'subarray-sum-equals-k': ['[1, 1, 1], 2', '2'],
  'same-tree': ['tree([1, 2, 3]), tree([1, 2, 3])', 'True'],
  'gray-code': ['2', '[0, 1, 3, 2]'],
  'last-stone-weight': ['[2, 7, 4, 1, 8, 1]', '1'],
  'count-of-smaller-numbers-after-self': ['[5, 2, 6, 1]', '[2, 1, 1, 0]'],
  'word-search-ii': [
    "[['o', 'a'], ['e', 't']], ['oat', 'eta', 'toe']",
    "['oat', 'eta']",
  ],
  'diameter-of-binary-tree': ['tree([1, 2, 3, 4, 5])', '3'],
  'min-cost-climbing-stairs': ['[10, 15, 20]', '15'],
  'partition-equal-subset-sum': ['[1, 5, 11, 5]', 'True'],
};

/** Added to a problem's giveaways when its idea uses them. */
const TERMS = [
  'hash',
  'dictionary',
  'set',
  'stack',
  'queue',
  'heap',
  'sort',
  'two pointers',
  'sliding window',
  'prefix sum',
  'binary search',
  'recursion',
  'recursive',
  'backtrack',
  'dynamic programming',
  'memoi',
  'greedy',
  'DFS',
  'BFS',
  'depth-first',
  'breadth-first',
  'union-find',
  'union find',
  'topological',
  'dijkstra',
  'trie',
  'XOR',
  'slow and fast',
  'dummy node',
  'monotonic',
  'bucket',
];

async function ask(messages) {
  const response = await fetch('https://api.sarvam.ai/v2/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'api-subscription-key': process.env.SARVAM_API_KEY,
    },
    body: JSON.stringify({
      model: 'sarvam-105b',
      messages,
      temperature: 0.3,
      reasoning_effort: 'medium',
      max_tokens: 6000,
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'teaching_notes', strict: true, schema },
      },
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (response.status === 429) {
    await new Promise((resolve) => setTimeout(resolve, 15_000));
    throw new Error('rate limited');
  }
  if (!response.ok) throw new Error(`${response.status}`);
  return (await response.json()).choices[0].message.content;
}

/** Runs the solution in a separate Python that is stopped if it hangs. */
function run({ solution: code, args, expected, example }) {
  return new Promise((resolve, reject) => {
    const python = spawn('python', ['-I', 'scripts/check-notes.py'], {
      timeout: 15_000,
      env: { SYSTEMROOT: process.env.SYSTEMROOT, PATH: process.env.PATH },
    });
    let out = '';
    let errors = '';
    python.stdout.on('data', (data) => (out += data));
    python.stderr.on('data', (data) => (errors += data));
    python.on('error', reject);
    python.on('close', () => {
      try {
        resolve(JSON.parse(out).problem);
      } catch {
        resolve(`the solution crashed: ${errors.slice(-300)}`);
      }
    });
    python.stdin.end(JSON.stringify({ code, args, expected, example }));
  });
}

/** The same match as the tutor's own guard, from the start of a word. */
function has(within, word) {
  const pattern = word.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\p{L}\\p{M}])${pattern}`, 'iu').test(within);
}

/** Returns what is wrong with the notes, if anything. */
const LIMITS = {
  statement: 500,
  idea: 700,
  question: 220,
  hint: 300,
  bigHint: 450,
  example: 200,
  complexity: 40,
};

/** What is wrong with the wording. Long texts are the model repeating itself. */
function findTextProblem(notes, title) {
  for (const [field, limit] of Object.entries(LIMITS)) {
    if (notes[field].length > limit) return `${field} is too long`;
    if (/<\/?\w+>|JSON|\bwait\b(?! at| for)|\n/.test(notes[field]))
      return `${field} contains stray text`;
  }
  const open = `${title} ${notes.statement} ${notes.example}`;
  // "set" is too often just a verb to look for in every problem.
  const words = [...TERMS.filter((term) => term !== 'set'), ...notes.giveaways];
  for (const field of ['question', 'hint', 'bigHint']) {
    const found = words.find(
      (word) => has(notes[field], word) && !has(open, word),
    );
    if (found) return `${field} contains the giveaway "${found}"`;
  }
  if (notes.giveaways.length === 0) return 'giveaways has no usable words';
  if (notes.mistakes.length !== 3) return 'mistakes must have three items';
  if (notes.mistakes.some((mistake) => mistake.length > 250))
    return 'mistakes must be short';
  if (/\b(linked|tree)\(/.test(notes.example))
    return 'example must show plain values, without linked( or tree(';
  return undefined;
}

async function findProblem(notes, { slug, title }) {
  // A word the learner can already read gives nothing away.
  notes.example = UNCHECKED[slug] ?? notes.example;
  const terms = TERMS.filter((term) => has(notes.idea, term));
  notes.giveaways = [...new Set([...notes.giveaways, ...terms])].filter(
    (word) =>
      word.trim().length > 2 &&
      !has(`${title} ${notes.statement} ${notes.example}`, word),
  );
  const problem = findTextProblem(notes, title);
  if (problem) return problem;
  notes.args = notes.args
    ?.replace(/(^|, )\w+ ?= ?/g, '$1')
    .replace(/\bnull\b/g, 'None');
  notes.expected = notes.expected?.replace(/^(linked|tree)\((.*)\)$/, '$2');
  if (EXAMPLES[slug]) [notes.args, notes.expected] = EXAMPLES[slug];
  const isClass =
    /^class (?!Solution|ListNode|TreeNode)/m.test(notes.solution) &&
    !/^def /m.test(notes.solution);
  if (isClass || NO_ARGS.has(slug)) notes.args = null;
  else if (!notes.args) return 'args is missing, although this is a function';
  if (!notes.args) return undefined;
  if (!notes.expected) return 'expected is missing';
  return run(notes);
}

async function write({ slug, title, topic }) {
  const messages = [
    {
      role: 'system',
      content: `You write teaching notes for a Python and DSA tutor in India who helps learners find the answer themselves. Write simple, friendly English, since it is spoken aloud and translated. Never copy LeetCode's wording. Reply with one JSON object with these fields:\n${FIELDS}\n\nGood notes for Binary Search, as an example: ${JSON.stringify(SAMPLE)}`,
    },
    {
      role: 'user',
      content: `Write notes for the LeetCode problem "${title}" (leetcode.com/problems/${slug}), from the topic ${topic}. ${FACTS[slug] ?? ''}${EXAMPLES[slug] ? ` Use exactly these: args is ${EXAMPLES[slug][0]} and expected is ${EXAMPLES[slug][1]}.` : ''}`,
    },
  ];
  let problem;
  for (let attempt = 1; attempt <= TRIES; attempt += 1) {
    try {
      const reply = await ask(messages);
      const notes = JSON.parse(reply);
      problem = await findProblem(notes, { slug, title });
      if (!problem) return notes;
      messages.splice(
        2,
        Infinity,
        { role: 'assistant', content: reply },
        {
          role: 'user',
          content: `That can't be used: ${problem}. Write all the notes again with this put right.`,
        },
      );
    } catch (error) {
      problem = String(error);
    }
  }
  throw new Error(problem);
}

// Notes that no longer pass the checks are written again.
const kept = Object.fromEntries(
  PROBLEM_LIST.filter(
    ({ slug, title }) =>
      AUTO_NOTES[slug] &&
      !redo.includes(slug) &&
      !findTextProblem(AUTO_NOTES[slug], title),
  ).map(({ slug }) => [
    slug,
    {
      ...AUTO_NOTES[slug],
      example: UNCHECKED[slug] ?? AUTO_NOTES[slug].example,
    },
  ]),
);
const wanted = PROBLEM_LIST.filter(
  ({ slug }) => !(slug in PROBLEM_NOTES) && !(slug in kept),
);
const written = { ...kept };
const queue = [...wanted];
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      try {
        const { solution, expected, ...notes } = await write(next);
        written[next.slug] = { ...notes, args: notes.args ?? undefined };
        if (process.env.SHOW_SOLUTIONS)
          console.log(next.slug, expected, '\n' + solution);
      } catch (error) {
        console.error(`✗ ${next.slug}: ${error.message}`);
        process.exitCode = 1;
      }
    }
  }),
);

const ordered = Object.fromEntries(
  PROBLEM_LIST.filter(({ slug }) => slug in written).map(({ slug }) => [
    slug,
    written[slug],
  ]),
);
await writeFile(
  'src/problems/auto-notes.ts',
  `// Made by scripts/write-auto-notes.mjs with Sarvam 105B. To take one over, move it
// to problem-notes.ts and edit it there.
import type { ProblemNotes } from './problems.js';

export const AUTO_NOTES: Record<string, ProblemNotes> = ${JSON.stringify(ordered, null, 2)};
`,
);
console.log(
  `${Object.keys(ordered).length} automatic notes, ${wanted.length} asked for`,
);
