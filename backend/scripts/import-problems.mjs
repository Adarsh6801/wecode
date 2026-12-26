/**
 * Turns the 12-Week DSA Checklist into src/problems/problem-list.ts. To update
 * the problems, copy the Notion page into data/dsa-checklist.md as Markdown and
 * run `npm run import:problems`.
 */
import { readFile, writeFile } from 'node:fs/promises';

const markdown = await readFile('data/dsa-checklist.md', 'utf8');
const problems = [];
let week;
let topic;
let difficulty;
for (const [index, line] of markdown.split(/\r?\n/).entries()) {
  const heading = line.match(/^## Week (\d+): (.+)$/);
  const level = line.match(/^### (Easy|Medium|Hard)$/);
  const problem = line.match(
    /^- \[[ x]\] \[(.+)\]\(https:\/\/leetcode\.com\/problems\/([a-z0-9-]+)\/?\)$/,
  );
  if (heading) {
    week = Number(heading[1]);
    topic = heading[2].trim();
    difficulty = undefined;
  } else if (level) difficulty = level[1];
  else if (problem && week && difficulty) {
    const [, title, slug] = problem;
    problems.push({ slug, title, week, topic, difficulty });
  } else if (line.startsWith('- ')) {
    throw new Error(`Line ${index + 1} is not a problem: ${line}`);
  }
}
if (problems.length === 0) throw new Error('No problems found');
const slugs = new Set(problems.map(({ slug }) => slug));
if (slugs.size !== problems.length) throw new Error('A problem is repeated');

await writeFile(
  'src/problems/problem-list.ts',
  `// Made by scripts/import-problems.mjs. Edit data/dsa-checklist.md instead.
import type { ListedProblem } from './problems.js';

export const PROBLEM_LIST: ListedProblem[] = ${JSON.stringify(problems, null, 2)};
`,
);
console.log(`${problems.length} problems over ${week} weeks`);
