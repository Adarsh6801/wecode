import type { ProblemNotes } from './problems.js';

const HASHMAP = ['hash', 'dictionary', 'dict', 'ஹாஷ்', 'ஹேஷ்', 'ഹാഷ്', 'हैश'];

/** Teaching notes by problem slug. A problem without notes isn't taught yet. */
export const PROBLEM_NOTES: Partial<Record<string, ProblemNotes>> = {
  'two-sum': {
    statement:
      "You get a list of numbers and a target. Find the two numbers that add up to the target and return their positions. There is exactly one answer, and you can't use the same position twice.",
    example: 'nums = [3, 2, 4], target = 6 → [1, 2]',
    idea: 'Walk through the list once, keeping a hashmap from each number seen to its position. For each number, look up target minus that number. If it is there, return both positions; otherwise store the current number.',
    complexity: 'O(n)',
    mistakes: [
      'Storing the current number before looking up, so it pairs with itself',
      'Returning the numbers instead of their positions',
      'Sorting first, which loses the original positions',
    ],
    question:
      'How many pairs would be checked if the list had a million numbers, and what work is being repeated?',
    hint: 'When you stand at one number, you already know exactly which other number you need. How could you find out whether you have already seen it?',
    bigHint:
      'Remember every number you pass, together with its position, somewhere you can look it up instantly. Which structure does that, and what would you look up?',
    giveaways: [...HASHMAP, 'complement', 'target minus', 'target - '],
  },
  'valid-anagram': {
    statement:
      'You get two words. Decide whether the second one uses exactly the same letters as the first, the same number of times each, in any order.',
    example: 's = "listen", t = "silent" → True',
    idea: 'If the lengths differ, return False. Count how often each letter appears in the first word with a hashmap, subtract the letters of the second word, and check that every count ends at zero.',
    complexity: 'O(n)',
    mistakes: [
      'Checking only that the same letters appear, not how many times',
      'Forgetting to compare the lengths',
      'Sorting both words, which works but takes O(n log n)',
    ],
    question:
      'What exactly has to be the same about two words for them to be anagrams, and what does not matter?',
    hint: 'The order of the letters does not matter at all. What would you need to know about each letter instead?',
    bigHint:
      'Go through each word once and keep a number for every letter. What is that number, and how would you compare the two words?',
    giveaways: [...HASHMAP, 'frequency', 'counter'],
  },
  'reverse-linked-list': {
    statement:
      'You get the first node of a singly linked list, where each node only knows the next one. Turn the list around so it runs backwards, and return the new first node.',
    example: '1 → 2 → 3 becomes 3 → 2 → 1',
    idea: 'Walk along the list with two pointers, previous and current. At each node, save the next node, point the current node back to previous, then move both forward. At the end, previous is the new first node.',
    complexity: 'O(n)',
    mistakes: [
      'Changing the link before saving the next node, which loses the rest of the list',
      'Returning current at the end, which is None, instead of previous',
      'Copying the values into an array, which works but needs extra space',
    ],
    question:
      'In the reversed list, where should each arrow point, and what happens to the rest of the list when you change one arrow?',
    hint: 'A node cannot see the one behind it. What would you have to remember while walking, so that an arrow can be turned around?',
    bigHint:
      'At every node there are three things to keep track of: the one behind, the one you are on, and the one ahead. In which order would you save, turn and move?',
    giveaways: ['previous', 'prev', 'two pointers', 'three pointers'],
  },
  'maximum-depth-of-binary-tree': {
    statement:
      'You get the root of a binary tree. Count how many nodes are on the longest path from the root down to a leaf.',
    example: 'A root with one child that also has one child → 3',
    idea: 'Use recursion. An empty tree has depth 0. Otherwise the depth is 1 plus the larger of the left and right depths. Going level by level with a queue and counting the levels is just as good.',
    complexity: 'O(n)',
    mistakes: [
      'Forgetting the case of an empty tree',
      'Adding the left and right depths instead of taking the larger',
      'Forgetting to count the current node',
    ],
    question:
      'If someone already told you how deep the left side and the right side are, how would you get the answer for the whole tree?',
    hint: 'Each side of a tree is itself a smaller tree. What does that say about how to find its depth?',
    bigHint:
      'The same question can be asked again on each smaller tree until there is nothing left. What is the answer for an empty tree, and how would you combine the two sides?',
    giveaways: ['recursion', 'recursive', 'recurse', 'BFS', 'DFS', 'queue'],
  },
  'valid-parentheses': {
    statement:
      'You get a string made only of round, square and curly brackets. Decide whether every opening bracket is closed by the same kind of bracket, in the right order.',
    example: '"{[]}" → True, but "([)]" → False',
    idea: 'Go through the string with a stack. Push every opening bracket. For a closing bracket, pop the top of the stack and check that it is the same kind. At the end the stack must be empty.',
    complexity: 'O(n)',
    mistakes: [
      'Only counting brackets, which accepts "([)]"',
      'Popping from an empty stack when a closing bracket comes first',
      'Forgetting to check that nothing is left open at the end',
    ],
    question:
      'In "([)]" every bracket has a partner, so why is it still wrong?',
    hint: 'When a closing bracket arrives, only one of the brackets still open matters. Which one is it?',
    bigHint:
      'The bracket opened last has to be closed first. Which structure gives back the most recent thing first, and what must be true at the end?',
    giveaways: ['stack', 'LIFO', 'ஸ்டாக்', 'ஸ்டேக்', 'സ്റ്റാക്ക്', 'स्टैक'],
  },
  'number-of-islands': {
    statement:
      'You get a grid where 1 is land and 0 is water. Land cells that touch up, down, left or right belong to the same island. Count the islands.',
    example: '[[1, 1, 0], [0, 0, 0], [0, 0, 1]] → 2',
    idea: 'Look at every cell. On finding land not yet visited, add one island, then visit all the land connected to it with DFS or BFS, marking it so it is never counted again.',
    complexity: 'O(rows × columns)',
    mistakes: [
      'Counting land cells instead of connected groups',
      'Not marking visited land, so an island is counted twice or the search never ends',
      'Checking a neighbour before making sure it is inside the grid',
    ],
    question:
      'When you find one piece of land, how do you know whether it belongs to an island you have already counted?',
    hint: 'After finding a new island, you could deal with the whole island before moving on. How would you reach all of its land?',
    bigHint:
      'From one land cell, step to its four neighbours, then to theirs, and mark each one you visit. What kind of search is that, and when do you add one to the count?',
    giveaways: ['DFS', 'BFS', 'depth first', 'breadth first', 'flood fill'],
  },
};
