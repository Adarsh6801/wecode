import type { ProblemNotes } from './problems.js';

const HASHMAP = ['hash', 'dictionary', 'dict', 'ஹாஷ்', 'ஹேஷ்', 'ഹാഷ്', 'हैश'];

/** Teaching notes written by hand. The rest are in auto-notes.ts. */
export const PROBLEM_NOTES: Record<string, ProblemNotes> = {
  'two-sum': {
    statement:
      "You get a list of numbers and a target. Find the two numbers whose sum equals the target and return their positions. There is exactly one answer, and you can't use the same position twice.",
    example: 'nums = [3, 2, 4], target = 6 → [1, 2]',
    args: '[3, 2, 4], 6',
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
    args: "'listen', 'silent'",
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
    args: 'linked([1, 2, 3])',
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
    args: 'tree([1, 2, None, 3])',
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
    args: "'{[]}'",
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
    args: '[[1, 1, 0], [0, 0, 0], [0, 0, 1]]',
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
  'climbing-stairs': {
    statement:
      'You are at the bottom of a staircase with n steps, and you can climb one or two steps at a time. Count the different ways to reach the top.',
    example: 'n = 4 → 5',
    args: '4',
    idea: 'The last move onto step n came from step n - 1 or step n - 2, so the ways to reach a step are the sum of the ways to reach the two steps below it. Start with 1 way for step 0 and 1 way for step 1, then build up to n, keeping only the last two numbers.',
    complexity: 'O(n)',
    mistakes: [
      'Plain recursion without saving results, which solves the same steps again and again and takes exponential time',
      'Starting from the wrong first two numbers, so every answer is shifted by one',
      'Counting only how many ones and twos are used, and ignoring their order',
    ],
    question:
      'Think about the very last move that puts you on the top step. Where could you have been standing just before it?',
    hint: 'Work out the answers for one, two, three and four steps by hand. How does each answer relate to the ones before it?',
    bigHint:
      'You can arrive at a step only from one step below or from two steps below. If you knew the number of ways to reach both of those, how would you get this one, and which numbers would you have to keep?',
    giveaways: ['fibonacci', 'dynamic programming', 'DP', 'memoi', 'recursion'],
  },
  'kth-largest-element-in-an-array': {
    statement:
      'You get a list of numbers and a number k. Return the k-th largest number in the list. Repeated numbers each count separately.',
    example: 'nums = [3, 2, 1, 5, 6, 4], k = 2 → 5',
    args: '[3, 2, 1, 5, 6, 4], 2',
    idea: 'Keep a min-heap of the k largest numbers seen so far. Push each number, and whenever the heap holds more than k, pop the smallest. At the end the top of the heap is the answer. Quickselect, which partitions around a pivot, is just as good.',
    complexity: 'O(n log k)',
    mistakes: [
      'Sorting the whole list, which works but takes O(n log n)',
      'Using a max-heap of k numbers, which throws away the wrong ones',
      'Removing duplicates first, although repeated numbers count separately',
    ],
    question:
      'If the list had a million numbers and k was three, how much of the list would you really need in order?',
    hint: 'While you walk through the list, you only have to remember a few of the numbers. Which ones, and when can you forget one?',
    bigHint:
      'Hold on to just the k best numbers so far. When a better one arrives, the smallest of them has to go. What would let you find and remove that smallest one quickly?',
    giveaways: [
      'heap',
      'quickselect',
      'quick select',
      'priority queue',
      'pivot',
      'ஹீப்',
      'ഹീപ്പ്',
      'हीप',
    ],
  },
  'happy-number': {
    statement:
      'Take a positive whole number and replace it with the sum of the squares of its digits. Keep doing that. If it reaches 1, the number is happy. Decide whether a given number is happy.',
    example: 'n = 19 → True',
    args: '19',
    idea: 'Repeat the step and keep every number seen in a set. If the number becomes 1, return True. If a number comes up that is already in the set, it is going round in circles, so return False. A slow and a fast pointer work too, without the set.',
    complexity: 'O(log n)',
    mistakes: [
      'Looping until the number is 1, which never ends for an unhappy number',
      'Adding the digits without squaring them',
      'Stopping after a fixed number of steps by guesswork',
    ],
    question:
      'What happens to a number that never reaches 1? Can it keep producing new numbers for ever?',
    hint: 'Try it by hand starting from 4, and write down each number. What do you notice after a while?',
    bigHint:
      'An unhappy number ends up going round in a circle. What would you have to remember so that you notice the first number that comes up again, and what do you answer then?',
    giveaways: [
      'set',
      'hash',
      'cycle',
      'slow and fast',
      'fast and slow',
      'two pointers',
      'floyd',
    ],
  },
  'single-number': {
    statement:
      'You get a list of numbers where every number appears twice, except one that appears only once. Find that one, without using extra memory that grows with the list.',
    example: 'nums = [4, 1, 2, 1, 2] → 4',
    args: '[4, 1, 2, 1, 2]',
    idea: 'XOR all the numbers together. A number XORed with itself gives 0, and with 0 it stays the same, and the order does not matter. So every pair cancels out and only the single number is left.',
    complexity: 'O(n)',
    mistakes: [
      'Counting with a hashmap or set, which works but uses extra memory',
      'Sorting first, which takes O(n log n)',
      'Using OR or AND, which do not cancel pairs',
    ],
    question:
      'If you were not allowed to write anything down, what could you do with two equal numbers to make them disappear?',
    hint: 'Look at the numbers in binary. You want an operation where a number combined with itself leaves nothing. What would that do to the pairs?',
    bigHint:
      'Go bit by bit: two equal bits should give 0, and two different bits should give 1. Which operator does that, and what is left when you combine the whole list with it?',
    giveaways: ['XOR', 'exclusive or', '^', 'எக்ஸ்ஓஆர்'],
  },
  'merge-intervals': {
    statement:
      'You get a list of intervals, each with a start and an end. Join every group of intervals that overlap or touch into one, and return the list that is left.',
    example: '[[1, 3], [2, 6], [8, 10]] → [[1, 6], [8, 10]]',
    args: '[[1, 3], [2, 6], [8, 10]]',
    idea: 'Sort the intervals by their start. Walk through them keeping a result list. If the next one starts at or before the end of the last interval in the result, extend that end to the larger of the two ends. Otherwise add it as a new interval.',
    complexity: 'O(n log n)',
    mistakes: [
      'Comparing neighbours without sorting first, which misses overlaps',
      'Taking the later end instead of the larger one, which breaks when one interval is inside another',
      'Comparing every pair, which takes O(n²)',
    ],
    question:
      'How can you tell from their starts and ends that two intervals overlap, and how many pairs would you have to compare?',
    hint: 'Right now an overlapping interval could be anywhere in the list. How could you arrange things so that you only ever look at the one just before?',
    bigHint:
      'Suppose they came in order of where they begin. Then you only compare each one with the last one you kept. When do you join them, and what is the new end?',
    giveaways: ['sort', 'சார்ட்', 'സോർട്ട്', 'सॉर्ट'],
  },
  'binary-search': {
    statement:
      'You get a list of different numbers in increasing order, and a target. Return the position of the target, or -1 if it is not there. Looking at every number is too slow.',
    example: 'nums = [1, 3, 5, 7, 9], target = 7 → 3',
    args: '[1, 3, 5, 7, 9], 7',
    idea: 'Keep a left and a right end of the part that can still hold the target. Look at the middle. If it is the target, return its position. If it is smaller, move left to middle + 1, and if it is larger, move right to middle - 1. Stop with -1 when left passes right.',
    complexity: 'O(log n)',
    mistakes: [
      'Moving an end to the middle instead of past it, which can loop for ever',
      'Using left < right with an inclusive right end, which misses the last number',
      'Checking every number in turn, which takes O(n)',
    ],
    question:
      'The numbers are in order. If you look at just one of them and it is too small, what do you learn about the others?',
    hint: 'One look can rule out many numbers at once. Which position would you look at first, to rule out as many as possible?',
    bigHint:
      'Every look should throw away half of what is left. Which two positions would you keep to remember the part that is left, and how do they change after each look?',
    giveaways: ['left and right', 'low and high', 'middle', 'mid'],
  },
  'daily-temperatures': {
    statement:
      'You get a list with the temperature of each day. For every day, work out how many days you have to wait for a warmer one. If no warmer day comes, the answer for that day is 0.',
    example: 'temperatures = [73, 74, 71, 72, 76] → [1, 3, 1, 1, 0]',
    args: '[73, 74, 71, 72, 76]',
    idea: 'Keep a stack of the positions of days still waiting for a warmer one. For each new day, pop every waiting day that is colder, and write down how many days it waited. Then push the new day. Days left at the end keep 0.',
    complexity: 'O(n)',
    mistakes: [
      'Looking ahead from every day, which takes O(n²)',
      'Storing only temperatures, so the number of days cannot be worked out',
      'Popping only one waiting day when a warm day answers several',
    ],
    question:
      'When a very warm day arrives, which of the earlier days does it give an answer to?',
    hint: 'Instead of looking ahead from each day, let the days wait for their answer. Which waiting day would you check first when a new one arrives?',
    bigHint:
      'The days still waiting are always getting colder, with the newest at the end. When a warmer day arrives, from which end do you answer them, and when do you stop?',
    giveaways: ['stack', 'monotonic', 'LIFO', 'ஸ்டாக்', 'ஸ்டேக்', 'സ്റ്റാക്ക്', 'स्टैक'],
  },
  'count-of-smaller-numbers-after-self': {
    statement:
      'You get a list of numbers. For each one, count how many numbers to its right are smaller than it, and return all the counts in order.',
    example: 'nums = [5, 2, 6, 1] → [2, 1, 1, 0]',
    args: '[5, 2, 6, 1]',
    idea: 'Use merge sort on the numbers together with their positions. While merging two sorted halves, each time a number from the left half is placed, every number already taken from the right half is smaller and stood to its right, so add that many to its count.',
    complexity: 'O(n log n)',
    mistakes: [
      'Comparing every number with all those after it, which takes O(n²)',
      'Losing the original positions while sorting',
      'Counting equal numbers as smaller',
    ],
    question:
      'How many comparisons would you make for a list of a hundred thousand numbers, and do many of them tell you something you already knew?',
    hint: 'Suppose the left half and the right half were each already in order. How could you count, for the left numbers, the smaller ones on the right in a single pass?',
    bigHint:
      'Split the list in two, solve each part, and then join them in order while remembering where each number came from. When you place a number from the left part, what does the number of right ones already placed tell you?',
    giveaways: [
      'merge sort',
      'fenwick',
      'binary indexed',
      'segment tree',
      'divide and conquer',
    ],
  },
};
