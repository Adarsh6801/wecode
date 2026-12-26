// Made by scripts/write-auto-notes.mjs with Sarvam 105B. To take one over, move it
// to problem-notes.ts and edit it there.
import type { ProblemNotes } from './problems.js';

export const AUTO_NOTES: Record<string, ProblemNotes> = {
  'best-time-to-buy-and-sell-stock': {
    args: '[7, 1, 5, 3, 6, 4]',
    example: 'prices = [7, 1, 5, 3, 6, 4] → 5',
    statement:
      'You are given a list of daily stock prices. You may complete at most one transaction, meaning you can buy once and sell once later. Return the maximum profit you can make, or 0 if no profit is possible.',
    idea: 'Track the smallest price seen so far as the best day to buy. For each new price, compute the profit if sold today after buying at that minimum. Keep the largest such profit. Return it at the end.',
    complexity: 'O(n)',
    mistakes: [
      'Comparing every pair of days, which takes O(n^2) time',
      'Forgetting to update the minimum price when a lower value appears',
      'Returning the price difference of the last two days instead of the best pair',
    ],
    giveaways: ['single pass', 'running minimum', 'running maximum'],
    question:
      'If you already know the cheapest price so far, what does the profit look like if you sell on the current day?',
    hint: 'You only need to remember two numbers as you scan the list once. What are they, and when do you update each one?',
    bigHint:
      'Think of the list as a timeline from left to right. At each step, decide whether today is a better selling day than any previous day, given the best buying day up to now. What two values should you carry forward?',
  },
  'contains-duplicate': {
    args: '[1, 2, 3, 1]',
    example: 'nums = [1, 2, 3, 1] → True',
    statement:
      'You are given a list of numbers. Return True if any number appears at least twice, and False otherwise.',
    idea: 'Keep a collection of numbers you have already met. For each number, check if it is already inside that collection; if yes, return True. If not, add it and continue. If the loop finishes, return False.',
    complexity: 'O(n)',
    mistakes: [
      'Checking every pair of numbers, which takes O(n^2)',
      'Sorting the list first and then comparing neighbors, which takes O(n log n)',
      'Forgetting to return False after the loop when no duplicate is found',
    ],
    giveaways: ['hashmap', 'seen', 'constant time'],
    question:
      'What can you do to remember the numbers you have already looked at without scanning the whole list again?',
    hint: 'A collection lets you check if an item is present quickly. Can you use it while walking through the list once?',
    bigHint:
      'Build a group of items as you go. If the current item is already inside that group, you can stop immediately. What kind of group gives fast membership tests?',
  },
  'maximum-subarray': {
    args: '[-2, 1, -3, 4, -1, 2, 1, -5]',
    example: 'nums = [-2, 1, -3, 4, -1, 2, 1, -5] → 6',
    statement:
      'You are given a list of numbers that can be positive or negative. Find the largest possible sum of any continuous part of the list.',
    idea: 'Keep two running values: one for the best sum ending at the current position, and one for the best sum seen anywhere so far. At each step, decide whether to start fresh at the current number or to extend the previous ending sum.',
    complexity: 'O(n)',
    mistakes: [
      'Resetting the running sum to zero whenever it becomes negative, which fails when all numbers are negative',
      'Scanning every possible start and end pair, which takes O(n^2) time',
      'Forgetting to update the global best when the current ending sum is larger',
    ],
    giveaways: [
      'running sum',
      'best so far',
      "Kadane's",
      'dynamic programming',
    ],
    question:
      'If the best sum up to the previous position is negative, should you add the current number to it, or start a new sum from the current number?',
    hint: 'At each step you have a choice: extend the previous group or begin a new group. Which choice gives the larger sum ending here?',
    bigHint:
      'Track the largest sum that ends at each index, and keep the maximum of those values. How do you compute the sum ending at index i from the sum ending at index i-1? Why is this enough?',
  },
  'product-of-array-except-self': {
    args: '[1, 2, 3, 4]',
    example: 'nums = [1, 2, 3, 4] → [24, 12, 8, 6]',
    statement:
      'You are given a list of numbers. For each position, return the product of all the other numbers in the list. You must not use division.',
    idea: 'Build an answer list where the first pass stores the product of everything before each index. Then do a second pass from the right, multiplying each answer by the product of everything after that index.',
    complexity: 'O(n)',
    mistakes: [
      'Using division to cancel the current number, which is not allowed',
      'Creating a separate list for left products and another for right products and then combining them, which uses extra space',
      'Multiplying all numbers in the output list by the same running product instead of the correct suffix for each index',
    ],
    giveaways: ['prefix', 'suffix', 'two passes'],
    question:
      'If you already know the product of all numbers before index i, what extra information do you need to get the final answer for that index?',
    hint: 'You can compute the running product from the left and store it directly in the answer. What do you still need for the other side?',
    bigHint:
      'Store the left products in the answer array first. Then walk from the right, keeping a running product of the elements you have passed. How does that running product update after you use it for the current index?',
  },
  '3sum': {
    args: '[-1, 0, 1, 2, -1, -4]',
    example: 'nums = [-1, 0, 1, 2, -1, -4] → [[-1, -1, 2], [-1, 0, 1]]',
    statement:
      'You get a list of numbers. Find every unique group of three numbers that add up to zero. Return them as a list of lists.',
    idea: 'Arrange the numbers in increasing order first. Then for each number as a fixed first value, use two pointers on the remaining part to find pairs that complete the sum to zero. Skip over repeated values to keep results unique.',
    complexity: 'O(n^2)',
    mistakes: [
      'Forgetting to arrange the numbers first, so the two-pointer move is invalid',
      'Not skipping duplicates for the first number, which gives repeated triplets',
      'Using three nested loops, which is too slow',
    ],
    giveaways: ['two pointers', 'skip duplicates'],
    question:
      'If the first number is fixed and the remaining two numbers are too small, which pointer should move and why?',
    hint: 'Fix one value and then look for a pair in the rest. What two positions should you move to change the sum up or down?',
    bigHint:
      'Once the array is arranged, picking a first value lets you treat the remaining part as a smaller arranged list. For that smaller list, how can you find two numbers whose sum equals a needed value in linear time? What must you do when you find a match to avoid repeating the same triplet?',
  },
  'container-with-most-water': {
    args: '[1, 8, 6, 2, 5, 4, 8, 3, 7]',
    example: 'height = [1, 8, 6, 2, 5, 4, 8, 3, 7] → 49',
    statement:
      'You are given a list of vertical lines at each index with a height. Pick two different lines to form a container with the x-axis. Return the largest possible area of water it can hold.',
    idea: 'Start with the widest pair at the two ends. Compute the area using the shorter height and the distance between them. Move the pointer at the shorter side inward, because only a taller line there can possibly improve the area. Repeat until the pointers meet.',
    complexity: 'O(n)',
    mistakes: [
      'Checking every possible pair of lines, which takes O(n^2) time',
      'Moving both pointers inward on every step, which can skip the best pair',
      'Using the taller height instead of the shorter height to compute the area',
    ],
    giveaways: [
      'two pointers',
      'move the shorter side',
      'area = width * min height',
    ],
    question:
      'If one line is very short, can moving it inward ever help find a bigger area?',
    hint: 'The width shrinks as the pointers move closer. What must happen to the height to make the area larger despite the smaller width?',
    bigHint:
      'The best container always uses one of the two outer lines. Start at the widest gap. After computing the area, which pointer should move, and why does that choice keep the best answer possible?',
  },
  'subarray-sum-equals-k': {
    args: '[1, 1, 1], 2',
    example: 'nums = [1, 1, 1], k = 2 → 2',
    statement:
      'You are given a list of numbers and a target sum k. Count how many continuous parts of the list add up to exactly k.',
    idea: 'Walk through the list once while keeping a running sum. For each position, check how many earlier running sums are exactly k less than the current running sum, because each such earlier sum marks the start of a valid part. Store how many times each running sum has occurred so far in a map.',
    complexity: 'O(n)',
    mistakes: [
      'Brute-forcing every start and end pair, which takes O(n^2)',
      'Resetting the sum to zero at each step instead of carrying it forward',
      'Forgetting to count the case where a prefix itself equals k, which needs an initial zero in the map',
    ],
    giveaways: ['prefix sum', 'hashmap', 'cumulative count'],
    question:
      'If you know the sum from the start to the current position, what extra information do you need to know the sum of the part that starts somewhere earlier?',
    hint: 'You need to know the sum up to some earlier point. If the current sum minus that earlier sum equals k, what does that tell you about the part between them?',
    bigHint:
      'Keep a record that tracks how many times each sum has appeared. As you move forward, ask how many earlier sums are exactly k less than the current one, and update the record after using it. What should you put in the record before you start? Do you need to handle the case where the part starts at index 0?',
  },
  'set-matrix-zeroes': {
    args: '[[1, 1, 1], [1, 0, 1], [1, 1, 1]]',
    example:
      'matrix = [[1, 1, 1], [1, 0, 1], [1, 1, 1]] → [[1, 0, 1], [0, 0, 0], [1, 0, 1]]',
    statement:
      'You are given a grid of numbers. If any cell is zero, you must make its entire row and entire column zero. Do this without using extra space for another grid.',
    idea: 'Use the outermost row and column of the grid itself to remember which rows and columns need to be zeroed. First record whether the outermost row and column originally contained zeros. Then scan the inner cells, and whenever you find a zero, set the corresponding cell in the outermost row or column to zero. After that, scan again to zero out cells whose outermost row or column marker is zero. Finally, use the saved original state to zero out the outermost row and column themselves.',
    complexity: 'O(m * n)',
    mistakes: [
      'Using a separate boolean grid of the same size, which uses extra space',
      'Forgetting to save whether the outermost row or column originally had a zero, so they stay wrong',
      'Zeroing the outermost row or column during the first marking pass, which loses the marker information needed for other rows and columns',
    ],
    giveaways: ['outermost row', 'outermost column', 'in-place', 'markers'],
    question:
      'If you change a cell to remember that its row must become zero, what happens to the information about whether its column also needs to become zero?',
    hint: 'You need to remember which rows and columns to zero without building another grid. Can you reuse the grid itself to store that memory?',
    bigHint:
      'The outermost lines overlap with every row and column, so they are special. Save whether they originally had zeros before you start using them to store memory. Then mark the rest of the grid, apply those marks, and finally fix the outermost lines themselves. How would you remember the original state of the outermost lines before you change them?',
  },
  'spiral-matrix': {
    args: '[[1, 2, 3], [4, 5, 6], [7, 8, 9]]',
    example:
      'matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]] → [1, 2, 3, 6, 9, 8, 7, 4, 5]',
    statement:
      'You get a rectangular grid of numbers. Walk around the outside, then the next inside ring, and keep going until every number is visited exactly once. Return the list of numbers in that walking order.',
    idea: 'Track four borders: top, bottom, left, right. Go right along the top, then down the right side, then left along the bottom, then up the left side. After each side, move the matching border inward. Stop when the borders cross.',
    complexity: 'O(rows * cols)',
    mistakes: [
      'Forgetting to shrink the top border after the first row, which repeats the first row',
      'Not checking top <= bottom before the bottom row, which repeats or skips numbers in tall thin grids',
      'Not checking left <= right before the left column, which repeats or skips numbers in wide thin grids',
    ],
    giveaways: [
      'four boundaries',
      'shrink borders',
      'ring by ring',
      'perimeter',
    ],
    question:
      'If you finish one side, what happens to the part of the grid that is still unvisited?',
    hint: 'Each full loop removes one layer from all four sides. What four numbers would you keep to know where that layer is?',
    bigHint:
      'After you walk the top row from left to right, the top edge is done. What is the new top edge, and how do the other three edges move after each of the four walks? Can you draw a 3 by 3 grid and trace the edges?',
  },
  'trapping-rain-water': {
    args: '[0,1,0,2,1,0,1,3,2,1,2,1]',
    example: 'height = [0,1,0,2,1,0,1,3,2,1,2,1] → 6',
    statement:
      'You are given an array of wall heights. Water sits between walls. Return the total amount of water trapped after raining.',
    idea: "Walk from both ends toward the center. Keep the highest wall seen so far on each side. At the shorter side, the water above that spot is the difference between the side's highest wall and the current wall, because the other side is at least as tall. Add that to the answer and move that pointer.",
    complexity: 'O(n)',
    mistakes: [
      'Precomputing the maximum on the left and right for every index, which uses O(n) extra space',
      'Using a stack to track indices, which is harder to code and slower in practice',
      'Forgetting to handle empty input, which causes an index error',
    ],
    giveaways: ['two pointers', 'left max', 'right max'],
    question:
      'If you know the taller wall on one side, why does it matter that the other side is at least as tall?',
    hint: 'At each step, you only need to know the highest wall seen so far on the side you are moving from. Can you decide which side to move based on which current wall is shorter?',
    bigHint:
      'Compare the current heights at the two ends. The shorter side is the bottleneck, so the water there depends only on the highest wall seen on that same side. What do you update and what do you add to the answer? What changes after that?',
  },
  'first-missing-positive': {
    args: '[3, 4, -1, 1]',
    example: 'nums = [3, 4, -1, 1] → 2',
    statement:
      'You are given a list of integers. Find the smallest positive whole number that does not appear in the list. Return 1 if 1 is missing.',
    idea: 'Place each positive number that fits inside the list into its matching index, where value v goes to index v minus one. After that, the first index that does not hold its expected value gives the answer. If all fit, the answer is one more than the length.',
    complexity: 'O(n)',
    mistakes: [
      'Sorting the list first, which takes extra time and space',
      'Using a set to check every positive number from 1 upward, which uses extra space',
      'Forgetting to handle numbers larger than the list length or negative values',
    ],
    giveaways: ['in-place', 'index mapping'],
    question:
      'If a number is bigger than the list length, where should it go if we want to use the list itself as storage?',
    hint: 'We can use the list positions to remember which numbers we have seen. What position matches a value of 1, and what position matches a value of 2?',
    bigHint:
      'Move every valid positive number to the index that equals its value minus one. Keep exchanging the current spot with the target spot until the current spot is either empty of valid numbers or already holds the right value. Then scan once to find the first mismatch. Can you see how to exchange without losing a number?"',
  },
  'valid-palindrome': {
    args: '"A man, a plan, a canal: Panama"',
    example: 's = "A man, a plan, a canal: Panama" → True',
    statement:
      'You get a string that may have spaces and symbols. Check if it reads the same forwards and backwards when you ignore those and only look at letters and digits. Return True or False.',
    idea: 'Use two pointers, one at the start and one at the end. Skip anything that is not a letter or digit. Compare the remaining characters in lower case. If any pair differs, return False. Otherwise, return True after the pointers meet.',
    complexity: 'O(n)',
    mistakes: [
      'Converting the whole string to lowercase and removing symbols first, which uses extra memory',
      'Comparing characters without skipping symbols, which gives wrong results',
      'Moving both pointers by one without skipping non-alphanumeric characters, which can compare symbols',
    ],
    giveaways: ['two pointers', 'skip non-alnum', 'case-insensitive'],
    question:
      'If the first and last useful characters match, what can you say about the characters between them?',
    hint: 'You do not need to build a new cleaned string. Can you look at the original string from both ends and ignore the noise as you go?',
    bigHint:
      'Keep one marker at the start and one at the end. Advance the start marker until it lands on a letter or digit, and move the end marker backward until it does the same. Then compare those two. What do you do with the markers after a match, or when they do not match?',
  },
  'longest-common-prefix': {
    args: '["flower", "flow", "flight"]',
    example: 'strs = ["flower", "flow", "flight"] → "fl"',
    statement:
      'You are given a list of strings. Find the longest prefix that appears at the beginning of every string in the list. Return an empty string if there is none.',
    idea: 'Take one string as the starting guess. Compare it with each remaining string and shrink the guess from the right until it matches the start of that string. If it becomes empty, return empty. After checking all strings, the remaining guess is the answer.',
    complexity: 'O(S)',
    mistakes: [
      'Not handling the empty list case, causing an index error',
      'Returning the first string instead of shrinking it to match all strings',
      'Shrinking from the left instead of the right, which breaks the prefix property',
    ],
    giveaways: ['shrink', 'guess'],
    question:
      'If one string is shorter than the others, how can you make the longer one match it?',
    hint: 'You can make a string smaller by removing characters from its end. How do you do that in Python?',
    bigHint:
      'Start with one string and check it against every other string one by one. If it does not match, remove one character from its end and try again. What happens when the remaining string becomes empty?',
  },
  'longest-substring-without-repeating-characters': {
    args: '"abcabcbb"',
    example: 's = "abcabcbb" → 3',
    statement:
      'You are given a string. Find the length of the longest part where no character appears twice. Return that length.',
    idea: 'Use a sliding window with two ends. Keep a map from each character to its latest index. When a repeat is found inside the current window, move the left end just after the previous occurrence. Track the largest window size seen.',
    complexity: 'O(n)',
    mistakes: [
      'Moving the left end to the next index instead of past the previous occurrence, which keeps the repeat inside the window.',
      "Forgetting to update the character's index in the map after moving the left end, so old positions are reused.",
      'Checking all possible substrings with nested loops, which takes O(n^2) or worse.',
    ],
    giveaways: ['sliding window', 'hashmap', 'two pointers'],
    question:
      'If you know the position of the last seen character, how can you use it to shrink the window from the left?',
    hint: 'You need to remember where each character was last seen. When a character repeats inside your current window, what should happen to the left boundary?',
    bigHint:
      'Keep a map from character to its most recent index. After each step, the window is from left to right. If the character at right was already inside this window, you must shift left past its old index. How do you update the map so future repeats are handled correctly?',
  },
  'group-anagrams': {
    args: '["eat", "tea", "tan", "ate", "nat", "bat"]',
    example:
      'strs = ["eat", "tea", "tan", "ate", "nat", "bat"] → [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]',
    statement:
      'You get a list of words. Group the words that are anagrams of each other together. Return all groups. The order of groups and the order inside groups does not matter.',
    idea: 'Sort the letters of each word to get a normal form. Use a dictionary to collect words that share the same normal form into one list. Return all the collected lists.',
    complexity: 'O(n * k log k)',
    mistakes: [
      'Sorting each word fully every time, which is slower than needed',
      'Using the word itself as a dictionary key, which puts different anagrams in different groups',
      'Building the result by checking every pair of words, which becomes O(n^2)',
    ],
    giveaways: [
      'sorted letters',
      'normal form',
      'dictionary key',
      'dictionary',
      'sort',
    ],
    question:
      'If two words have the same letters rearranged, what stays the same when you rearrange them?',
    hint: 'Think about a way to write each word so that every anagram lands on the same string. What operation on the letters gives that? What data structure maps keys to lists of items?',
    bigHint:
      'Once you have a single string that represents a group, you can use it as a key to collect all matching words. Which built-in operation on a string gives you that single string? How do you update the collection for each key?',
  },
  'longest-repeating-character-replacement': {
    args: "'AABABBA', 1",
    example: "s = 'AABABBA', k = 1 → 4",
    statement:
      'You are given a string of uppercase letters and a number k. You can change at most k letters to any other uppercase letter. Find the longest substring that can become all the same letter after these changes.',
    idea: 'Slide a window with left and right ends. Count letters inside. The most frequent letter in the window tells how many are already correct. If the window is too big to fix with k changes, move the left end forward. Track the biggest valid window size.',
    complexity: 'O(n)',
    mistakes: [
      'Forgetting to shrink the window when it needs more than k changes',
      'Using the wrong letter count as the reference for how many changes are needed',
      'Updating max_len before the window is valid, which gives a wrong answer',
    ],
    giveaways: ['sliding window', 'most frequent letter', 'window size'],
    question:
      'If the current window has 7 letters and the most common one appears 5 times, how many changes are still needed to make them all identical?',
    hint: 'Think about the window length minus the count of the most common character. What does that number tell you about the needed changes?',
    bigHint:
      'Keep a running maximum of how many times any single character appears inside the window. When the window grows too large for the allowed changes, shrink it from the left. What two positions mark the current window?',
  },
  'longest-palindromic-substring': {
    args: '"abacdfgdcaba"',
    example: 's = "abacdfgdcaba" → "aba"',
    statement:
      'You are given a string. Find the longest substring that reads the same forwards and backwards. Return that substring. If there are multiple with the same length, return any one.',
    idea: 'For each position, treat it as the center of a palindrome and expand outward while the characters match. Do this for odd-length centers and even-length centers. Keep the best range found.',
    complexity: 'O(n^2)',
    mistakes: [
      'Checking every possible substring, which is O(n^3)',
      "Only checking odd-length centers and missing even-length ones like 'aa'",
      'Forgetting to update the best range when a longer match is found',
    ],
    giveaways: ['expand around center', 'odd and even', 'longest palindrome'],
    question:
      'If a substring is a palindrome, what must be true about the characters just outside its current left and right ends?',
    hint: 'You can check whether a region is a palindrome by moving outward from a middle point. How would you do that for a single center?',
    bigHint:
      'A palindrome is symmetric around its middle. For every character, you can try using it as a center and grow outward. What two kinds of centers should you try for every index? And how do you remember the best one found so far?',
  },
  'palindromic-substrings': {
    args: "'abc'",
    example: "s = 'abc' → 3",
    statement:
      'You are given a string. Count how many substrings read the same forwards and backwards.',
    idea: 'For every position, treat it as the center of a palindrome and expand outward while the characters match. Do this once for odd-length centers and once for even-length centers.',
    complexity: 'O(n^2)',
    mistakes: [
      'Counting only odd-length palindromes and skipping even-length ones',
      'Expanding from each center without checking bounds, which crashes',
      'Using a separate table to store all palindromes, which uses too much memory',
    ],
    giveaways: ['expand around center', 'odd and even', 'two pointers'],
    question:
      'How can you find all palindromes by starting from a single point and moving outward?',
    hint: 'A palindrome mirrors around its middle. If you fix the center, what happens when you move one step left and one step right?',
    bigHint:
      'Every palindrome has a center. For a string of length n, there are 2n-1 possible centers. For each center, keep moving left and right while the characters are equal. How many times do you add to the answer during this process?',
  },
  'string-to-integer-atoi': {
    args: '"  -42"',
    example: 's = "  -42" → -42',
    statement:
      'You are given a text that may have extra spaces, a plus or minus sign, and digits. Ignore everything after the first non-digit character. Convert the digits into a number, apply the sign, and clamp it to the 32-bit signed integer range. Return 0 if there are no digits after the sign.',
    idea: 'First remove leading spaces. Then note the sign. After that, read digits one by one, building the number by multiplying the current total by 10 and adding the new digit. Stop when a non-digit appears. Apply the sign and clamp to the 32-bit range.',
    complexity: 'O(n)',
    mistakes: [
      'Not skipping leading spaces before reading the sign',
      'Treating the sign as part of the digit sequence and breaking early',
      'Forgetting to clamp the final result to the 32-bit signed integer bounds',
    ],
    giveaways: ['leading spaces'],
    question:
      'What should happen if the text starts with letters instead of a number?',
    hint: 'The first thing to do is to remove extra spaces at the beginning. After that, what is the very next character you should check?',
    bigHint:
      'Build the number by multiplying the running total by 10 and adding each new digit. When do you stop reading, and what do you do with the sign after the digits are done?',
  },
  'minimum-window-substring': {
    args: "'ADOBECODEBANC', 'ABC'",
    example: "s = 'ADOBECODEBANC', t = 'ABC' → 'BANC'",
    statement:
      'You are given two strings, s and t. Find the smallest part of s that contains every letter of t at least as many times as it appears in t. Return that part, or an empty string if there is no such part.',
    idea: 'Slide a window over s with two pointers. Track how many of each needed letter you have inside the window. When all needed letters are satisfied, try to shrink the left side as much as possible while keeping the window valid. Keep the best length seen.',
    complexity: 'O(|s| + |t|)',
    mistakes: [
      'Forgetting to shrink the window from the left after finding a valid one',
      'Using a simple count of unique characters instead of matching exact frequencies',
      'Returning the first valid window instead of the shortest one',
    ],
    giveaways: [
      'sliding window',
      'two pointers',
      'expand and contract',
      'frequency map',
    ],
    question:
      'If you have a valid window and you move the left pointer one step right, what might happen to the letters inside?',
    hint: 'You need to know when the window stops being valid. What information do you keep while expanding the right side?',
    bigHint:
      'Start with an empty window and grow it to the right until it contains all needed letters. Then move the left edge right to drop extra letters, checking if it is still valid. Repeat this grow-and-shrink cycle across the whole string. What two positions do you track to know the current window? What do you store to know if the current letters are enough? What do you store to know the best answer so far?',
  },
  'edit-distance': {
    args: "'horse', 'ros'",
    example: "word1 = 'horse', word2 = 'ros' → 3",
    statement:
      'You are given two strings. You need to find the minimum number of single-character edits needed to turn the first string into the second. The allowed edits are insert, delete, or replace a character.',
    idea: 'Build a table where each cell stores the minimum number of operations to turn the first i characters of the first string into the first j characters of the second string. If the current characters match, carry forward the previous value; otherwise, take the minimum of inserting, deleting, or replacing and add one. The final answer is in the bottom-right cell.',
    complexity: 'O(n*m)',
    mistakes: [
      'Forgetting to initialize the first row and column with the cost of building an empty string',
      'Using the wrong index when comparing characters, such as word1[i] instead of word1[i-1]',
      'Taking the minimum of only two operations instead of all three',
    ],
    giveaways: ['dynamic programming', 'table', 'cost'],
    question:
      'When the current characters are the same, what happens to the value from the previous step?',
    hint: 'Think about the smallest prefix of each string. How does the value change when you add one character to either string?',
    bigHint:
      'Each cell depends on the cell above, the cell to the left, and the diagonal cell. How would you fill the first row and first column before filling the rest? Can you write the recurrence for a cell where the characters differ?',
  },
  'merge-two-sorted-lists': {
    args: 'linked([1, 2, 4]), linked([1, 3, 4])',
    example: 'list1 = [1, 2, 4], list2 = [1, 3, 4] → [1, 1, 2, 3, 4, 4]',
    statement:
      'You are given two chains of nodes, each already in order. Join them into one chain that stays in order. Return the head of the new chain.',
    idea: 'Make a fake start node so you do not have to treat the first real node as special. Walk through both chains, always attaching the smaller current node to your result chain. When one chain runs out, attach the rest of the other chain.',
    complexity: 'O(n + m)',
    mistakes: [
      'Forgetting to attach the rest of the longer chain after one runs out',
      'Using a new node for every step instead of reusing the existing nodes',
      'Losing the head by not keeping a dummy start node',
    ],
    giveaways: ['dummy node', 'reusing nodes', 'tail pointer'],
    question:
      'What happens to the remaining nodes in one list after the other list is fully used?',
    hint: 'You can keep going even after one list ends. How can you attach what is left without checking each node again?',
    bigHint:
      'A fake start node lets you build the result without worrying about the first real node. After you pick the smaller of the two current nodes and move that list forward, what do you do with the node you just added?',
  },
  'linked-list-cycle': {
    example: 'head = [1, 3, 2, 4], pos = 2 → True',
    statement:
      'You are given a linked list that may or may not loop back to an earlier node. Return True if there is a cycle, and False otherwise.',
    idea: 'Keep two references at the start. Advance one by one step and the other by two steps. If they ever refer to the same node, a cycle exists; otherwise the faster one reaches the end.',
    complexity: 'O(n)',
    mistakes: [
      'Using a set to store visited nodes, which uses extra space',
      'Moving both references at the same speed, which never catches a cycle',
      'Forgetting to check fast.next before accessing fast.next.next',
    ],
    giveaways: ['two pointers', 'slow and fast'],
    question:
      'If one reference moves faster than the other, what happens inside a loop when the faster one laps the slower one?',
    hint: 'One reference should advance one step while the other advances two steps. What should you do if the two references point to the same node?',
    bigHint:
      'Start both references at the head. After each step, move the first one one node forward and the second one two nodes forward. If they ever point to the same node, you have found a cycle. What stops the loop when there is no cycle?',
  },
  'middle-of-the-linked-list': {
    args: 'linked([1, 2, 3, 4, 5])',
    example: 'nums = [1, 2, 3, 4, 5] → [3, 4, 5]',
    statement:
      'You are given the first node of a singly linked list. Return the node that sits in the middle of the list. If there are two middle nodes, return the second one.',
    idea: 'Use two pointers starting at the head. Move one step at a time and the other two steps at a time. When the fast one reaches the end, the other one is at the middle.',
    complexity: 'O(n)',
    mistakes: [
      'Traversing the list twice to count nodes first, which wastes time',
      'Moving both pointers at the same speed, so they stay together',
      'Forgetting to check fast.next before moving fast two steps, causing an error on short lists',
    ],
    giveaways: [
      'two pointers',
      'runner technique',
      'fast and slow',
      'hare and tortoise',
    ],
    question:
      'If one pointer moves two steps for every one step the other moves, how many nodes will the fast pointer cover by the time the other pointer reaches the middle?',
    hint: 'Start both pointers at the same place. Let one walk one node and the other walk two nodes each loop. What happens when the fast one can no longer move two steps?',
    bigHint:
      'The fast pointer reaches the end after roughly half the steps of the other pointer. When the loop ends, which pointer is guaranteed to be at the middle node? How do you make sure the loop stops safely when the list has an odd or even number of nodes?',
  },
  'remove-nth-node-from-end-of-list': {
    args: 'linked([1, 2, 3, 4, 5]), 2',
    example: 'nums = [1, 2, 3, 4, 5], n = 2 → [1, 2, 3, 5]',
    statement:
      'You are given a linked list and a number n. Remove the node that is n steps from the end and return the start of the list.',
    idea: 'Create a dummy node before the head so the first node can also be removed easily. Advance a fast pointer n steps ahead from the dummy, then move both fast and slow together until fast reaches the last node. The slow pointer then sits just before the node to remove, so link slow to slow.next.next.',
    complexity: 'O(n)',
    mistakes: [
      'Forgetting the dummy node and handling the head removal as a special case',
      'Moving the fast pointer only n-1 steps, which removes the wrong node',
      'Forgetting to return the new head after removal',
    ],
    giveaways: ['dummy node', 'two pointers', 'fast and slow'],
    question:
      'If you know exactly how many steps the target is from the end, how can you use that to place a second marker before it?',
    hint: 'A fake start node lets you treat the head like any other node. How many steps ahead should the first real marker be?',
    bigHint:
      'After the first marker is n steps ahead, move both markers together until the first one cannot go further. Where does the second marker end up then? What should you link next to skip the target?',
  },
  'reorder-list': {
    args: 'linked([1, 2, 3, 4, 5])',
    example: 'nums = [1, 2, 3, 4, 5] → [1, 5, 2, 4, 3]',
    statement:
      'You are given the head of a singly linked list. Rearrange the nodes so that the first node is followed by the last node, then the second node is followed by the second last node, and so on. Do not create new nodes.',
    idea: 'Find the middle with slow and fast pointers, break the list into two halves, flip the direction of the second half so it walks backward, then weave the two halves together by alternating nodes.',
    complexity: 'O(n)',
    mistakes: [
      'Forgetting to break the link at the middle before walking the second half backward, which creates a cycle',
      'Walking the entire list backward instead of only the second half',
      'Merging by value instead of by re-linking next pointers, which needs new nodes',
    ],
    giveaways: ['slow and fast', 'split', 'flip', 'weave'],
    question:
      'After you find the middle, what must you do before you can safely walk the second half backward?',
    hint: 'The second half is still pointing forward into the first half. How do you stop that?',
    bigHint:
      'Once the second half is walked backward, you have two short lists. How do you stitch them together by only changing next pointers, starting from the head? What happens to the last node of the walked-backward half? Do you need to store anything before you change it?',
  },
  'add-two-numbers': {
    args: 'linked([1, 2, 3]), linked([4, 5, 6])',
    example: 'l1 = [1, 2, 3], l2 = [4, 5, 6] → [5, 7, 9]',
    statement:
      'You are given two linked lists where each node stores a single digit. The digits are stored in reverse order, so the first node is the units place. Add the two numbers and return the result as a new linked list in the same reverse order. If there is a carry at the end, include it as a new node.',
    idea: 'Walk through both lists at the same time, adding the current digits plus any carry from the previous step. Store the ones digit in a new node and keep the tens digit as the next carry. Continue until both lists are exhausted and there is no carry left. Return the list built from a dummy head.',
    complexity: 'O(max(m, n))',
    mistakes: [
      'Forgetting to create the dummy head and trying to handle the first node as a special case',
      'Not advancing both pointers when one list is shorter, which causes a null pointer error',
      'Ignoring the final carry after the last digit is processed',
    ],
    giveaways: ['dummy head'],
    question:
      'What should you do when one list runs out of nodes but the other still has digits, or when a carry remains?',
    hint: 'You can treat a missing node as having value zero. How does that help you keep a single loop running?',
    bigHint:
      'Build the answer list as you go by attaching new nodes to a tail pointer. When both input lists are done, what extra condition must still be checked before you stop?',
  },
  'copy-list-with-random-pointer': {
    example:
      'values = [7, 13, 11], random = [None, 0, 1] → a new list with the same values and random links',
    statement:
      'You are given a singly linked list where each node also has a random pointer that can point to any node in the list or None. Make a deep copy of the entire list, including the random pointers. Return the head of the copied list.',
    idea: "First, create a copy of each node and place it immediately after the original node, so every original is followed by its copy. Then, set each copy's random pointer by following the original's random pointer and moving one step further to reach the corresponding copy. Finally, split the two lists apart to get the clean copied list.",
    complexity: 'O(n)',
    mistakes: [
      'Using a dictionary to map original nodes to copies, which uses extra space',
      'Forgetting to handle the case where the original random pointer is None, causing an error',
      "Splitting the lists by only updating next pointers without also fixing the copy's next pointer, which breaks the copied list",
    ],
    giveaways: ['in-place', 'O(1) extra space', 'set'],
    question:
      'If you could temporarily change the original list structure, how might that help you remember which copy belongs to which original without a separate map?',
    hint: "You can place the copied nodes directly inside the original list. Once they are placed, how can you use the original node's random pointer to find the correct random pointer for the copy?",
    bigHint:
      "After placing each copy right after its original, the copy's random should point to the copy of whatever the original's random points to. When you later separate the two lists, what two steps do you need to take to restore both lists correctly? Does the copy's next pointer need updating too?",
  },
  'swap-nodes-in-pairs': {
    args: 'linked([1, 2, 3, 4])',
    example: 'nums = [1, 2, 3, 4] → [2, 1, 4, 3]',
    statement:
      'You are given the start of a linked list. Swap every two neighboring nodes and return the new start. If there is an odd number of nodes, leave the last one as it is.',
    idea: 'Use a dummy node before the real head so you can treat the first pair the same as the rest. Walk with a prev pointer that points to the node just before the pair you want to swap. For each pair, rewire the three next pointers to flip them, then advance prev to the first node of the flipped pair so the next iteration starts after it.',
    complexity: 'O(n)',
    mistakes: [
      "Forgetting to update the dummy's next when the head itself is swapped",
      'Updating prev to the second node instead of the first, which breaks the chain',
      'Not checking that two nodes exist before accessing the second, causing a null error',
    ],
    giveaways: ['dummy node', 'prev pointer', 'next pointers'],
    question:
      'When you flip two nodes, which node should come next in the list so you can keep walking?',
    hint: 'Think about the node that sits just before the pair you are flipping. After the flip, where does it need to point?',
    bigHint:
      "A fake start node lets you handle the first pair like any other. After you flip a pair, which node becomes the new 'just before' position for the next pair?",
  },
  'sort-list': {
    args: 'linked([4, 2, 1, 3])',
    example: 'nums = [4, 2, 1, 3] → [1, 2, 3, 4]',
    statement:
      'You get the head of a singly linked list. Return the head of the list after sorting it in non-decreasing order.',
    idea: 'Split the list into two halves by advancing one pointer one step and another two steps at a time to reach the middle. Recursively sort each half, then join the two sorted halves back together by rewiring next pointers.',
    complexity: 'O(n log n)',
    mistakes: [
      'Forgetting to break the list at the middle, causing infinite recursion',
      'Joining by creating new nodes instead of rewiring next pointers, which wastes memory',
      'Using a single pointer without a companion, which makes the split unbalanced',
    ],
    giveaways: [
      'slow and fast',
      'split',
      'join',
      'divide and conquer',
      'recursive',
    ],
    question:
      'How can you divide a linked list into two parts without knowing its length in advance?',
    hint: 'Use one pointer that moves one step and another that moves two steps to find the middle. Can you then break the list there and sort each piece separately?',
    bigHint:
      'Once you have two sorted pieces, you can walk through both and always attach the smaller current value next. How do you keep track of where to attach the next node as you walk through both pieces? What should you do when one piece runs out? How do you avoid losing the head of the combined result? How do you move the current reference forward after attaching a node?',
  },
  'reverse-nodes-in-k-group': {
    args: 'linked([1, 2, 3, 4, 5]), 2',
    example: 'nums = [1, 2, 3, 4, 5], k = 2 → [2, 1, 4, 3, 5]',
    statement:
      'You are given the start of a singly linked list and an integer k. Reverse every k consecutive nodes as a block, and leave the remaining nodes at the end as they are. Return the new start of the list.',
    idea: 'Use a dummy before the real head so the first group can be handled uniformly. Walk to find the k-th node to see if a full group exists; if not, stop. Reverse the k nodes by rewiring next pointers, then reconnect the previous part to the new head of the reversed block and move the previous pointer to the old head of the block.',
    complexity: 'O(n)',
    mistakes: [
      'Not checking if there are k nodes before reversing, which crashes on short groups',
      'Forgetting to reconnect the previous part after reversal, breaking the list',
      'Reversing by creating new nodes instead of rewiring next pointers, which wastes memory and time',
    ],
    giveaways: [
      'dummy node',
      'k-th node check',
      'rewire next pointers',
      'reconnect groups',
    ],
    question:
      'If you reverse a block of k nodes, what happens to the node that was at the front of that block? Where should it point after the reversal?',
    hint: 'Think of the block as a small list you flip. The node just before the block still needs to point to the new first node of the block after you are done. How do you keep track of that?',
    bigHint:
      'First, walk k steps from the previous group end to confirm the group is complete. Then reverse those k nodes in place by changing their next links. After reversal, the old first node becomes the last, and the old last becomes the first. How do you stitch the previous part to this new first node? What do you update to prepare for the next group?',
  },
  'invert-binary-tree': {
    args: 'tree([1, 2, 3, 4, 5, 6, 7])',
    example: 'root = [1, 2, 3, 4, 5, 6, 7] → [1, 3, 2, 7, 6, 5, 4]',
    statement:
      'You are given the root of a binary tree. Swap the left and right children of every node. Return the modified tree.',
    idea: 'Use recursion. For each node, swap its left and right pointers, then apply the same step to the new left and new right subtrees. The base case is a missing child, which you return as None.',
    complexity: 'O(n)',
    mistakes: [
      'Swapping before recursing on the original children, which loses one child',
      'Forgetting to return the root after recursion, which breaks the chain',
      'Using an iterative stack but forgetting to push both children, which leaves a subtree untouched',
    ],
    giveaways: ['recursion', 'post-order'],
    question:
      'If you swap the children of a node, what must you do next to the children themselves?',
    hint: 'Think about what happens to the left and right subtrees after you exchange them. Do you need to visit them again?',
    bigHint:
      'After you exchange the left and right pointers of a node, the two new subtrees still need the same treatment. How can you apply the same logic to them without writing separate code? What is the natural way to repeat an action on a smaller piece of the tree?',
  },
  'same-tree': {
    args: 'tree([1, 2, 3]), tree([1, 2, 3])',
    example: 'p = [1, 2, 3], q = [1, 2, 3] → True',
    statement:
      'You get two binary trees. Check if they are exactly the same in shape and in the values at every node.',
    idea: 'Visit both trees at the same time. If both are empty, they match. If only one is empty, they do not match. If the values differ, they do not match. Otherwise, keep checking the left pair and the right pair.',
    complexity: 'O(n)',
    mistakes: [
      'Forgetting to check both children and only checking the root values',
      'Checking the children in the wrong order, which still works here but breaks in other tree problems',
      'Using a loop instead of recursion, which makes the code harder to read for this shape',
    ],
    giveaways: ['recursion', 'both children', 'same time'],
    question:
      'What happens if one tree ends but the other still has nodes below it?',
    hint: 'Think about the empty case first. When does an empty tree match another empty tree, and when does it fail?',
    bigHint:
      'Compare the roots, then the left subtrees, then the right subtrees. If any step fails, you can stop early. How do you combine the results of the left and right checks?',
  },
  'subtree-of-another-tree': {
    args: 'tree([1, 2, 3, None, 4]), tree([4])',
    example: 'root = [1, 2, 3, None, 4], subRoot = [4] → True',
    statement:
      'You get two binary trees. Find out if the second tree matches a connected part of the first tree, including the same shape and the same values at every node. Return True if it does, otherwise False.',
    idea: 'Convert each tree into a string that records every node value and every empty child so the shape is preserved. Then check if the string of the smaller tree appears anywhere inside the string of the larger tree.',
    complexity: 'O(n * m)',
    mistakes: [
      'Only checking whether the root values are equal and ignoring the rest of the structure',
      'Using a simple traversal string without marking null children, which can make different shapes look the same',
      'Recursively comparing every node pair without early exit, which is slower',
    ],
    giveaways: ['serialize', 'string match'],
    question:
      'If two trees have the same values but different shapes, how can you capture the shape in a string?',
    hint: 'You need to record every empty child so the shape is clear. What character or word would you use for an empty spot?',
    bigHint:
      'Build one string for the whole first tree and one for the whole second tree. Then use a built-in way to see if one string sits inside the other. What must you include in the string so that a missing left child does not look like a right child?',
  },
  'binary-tree-level-order-traversal': {
    args: 'tree([3, 9, 20, None, None, 15, 7])',
    example: 'nums = [3, 9, 20, None, None, 15, 7] → [[3], [9, 20], [15, 7]]',
    statement:
      'You are given the root of a binary tree. Return a list of lists containing node values level by level from top to bottom and left to right within each level.',
    idea: 'Use a first-in-first-out structure to visit nodes breadth-first. Before processing a level, record how many nodes are waiting. Pop exactly that many nodes, collect their values, and append their children to the back. Append the collected values to the result and repeat until nothing is left.',
    complexity: 'O(n)',
    mistakes: [
      'Appending children before finishing the current level, which mixes levels',
      'Using a single list instead of a first-in-first-out structure, which loses the left-to-right order',
      'Forgetting to handle an empty root and returning None instead of an empty list',
    ],
    giveaways: [
      'first-in-first-out',
      'children to back',
      'process exactly that many',
      'breadth-first',
    ],
    question:
      'If you visit one node and add its children to the back, how do you make sure you finish all nodes of the current depth before moving to the next depth?',
    hint: 'Think about how many nodes belong to the current level before you start taking them out. Can you record that count?',
    bigHint:
      'Record the size of the waiting structure at the start of each level. Process the current items, then the remaining items belong to the next level. How do you collect the values of the current level before moving on?',
  },
  'validate-binary-search-tree': {
    args: 'tree([5, 1, 4, None, None, 3, 6])',
    example: 'nums = [5, 1, 4, None, None, 3, 6] → False',
    statement:
      'You are given the root of a binary tree. Check whether it follows the rule that every left child is smaller than its parent and every right child is larger than its parent, with no equal values allowed. Return True if it does, otherwise False.',
    idea: 'Carry down the smallest and largest value each node is allowed to have. Start with minus infinity and plus infinity. If a node breaks the bound, return False. Otherwise check the left side with an updated upper bound and the right side with an updated lower bound.',
    complexity: 'O(n)',
    mistakes: [
      'Only checking direct children instead of all ancestors, which misses a violation far up the tree',
      'Using <= or >= instead of strict < and >, which allows equal values',
      'Forgetting to pass the updated bound to the deeper call and using the same bound for both sides',
    ],
    giveaways: ['bounds', 'range', 'ancestor', 'infinity'],
    question:
      'If a node in the left subtree is bigger than the root, does it matter whether it is also bigger than its own parent?',
    hint: 'A node must be smaller than every node above it on the left side, not just its own parent. What two numbers can you remember while walking down?',
    bigHint:
      "Pass the smallest allowed value and the largest allowed value down to each child. When you go left, the largest allowed value becomes the parent's value, and when you go right, the smallest allowed value becomes the parent's value. Can you write the helper that checks one node against these two numbers?",
  },
  'lowest-common-ancestor-of-a-binary-search-tree': {
    example: 'root = [6, 2, 8, 0, 4, 7, 9], p = 2, q = 8 → 6',
    statement:
      'You are given a binary search tree and two nodes in it. Find the first node on the path from the root that can reach both nodes by going left or right.',
    idea: 'Use the search property of a BST. If both values are smaller than the current node, go left. If both are larger, go right. Otherwise the current node is the split point and is the answer.',
    complexity: 'O(h)',
    mistakes: [
      'Assuming the tree is not a BST and doing a general tree traversal',
      'Recursively checking both children every time, which wastes work',
      'Forgetting that one node can be an ancestor of the other and returning None',
    ],
    giveaways: [
      'BST property',
      'search property',
      'left and right',
      'split point',
    ],
    question:
      'When both target values are on the same side of the current node, which way do you move?',
    hint: 'Think about how the ordering of values tells you which subtree to explore. Does one side contain both values?',
    bigHint:
      'If both values are smaller than the current node, the answer must be in the left side. If both are larger, it must be in the right side. What happens when they are on different sides, or one equals the current node? How do you update your search window?',
  },
  'diameter-of-binary-tree': {
    args: 'tree([1, 2, 3, 4, 5])',
    example: 'nums = [1, 2, 3, 4, 5] → 3',
    statement:
      'You are given the root of a binary tree. Find the longest path between any two nodes in the tree, measured by the number of edges on that path. Return that length.',
    idea: 'Traverse the tree and for each node, compute the depth of its left and right subtrees. The longest path through that node is the sum of those two depths. Keep a running maximum of that sum across all nodes. The answer is the maximum sum found.',
    complexity: 'O(n)',
    mistakes: [
      'Counting nodes instead of edges when adding the two depths',
      'Only checking the root and ignoring other nodes as the path center',
      'Using a global variable without nonlocal or a class to store the maximum',
    ],
    giveaways: ['post-order', 'depth', 'left and right'],
    question:
      'If the longest path goes through a node that is not the root, what must you compute for every node along the way?',
    hint: 'For each node, you need the height of its left side and the height of its right side. How can you get both values while visiting the node only once?',
    bigHint:
      'Start from the leaves and work upward. At each node, the longest path through it is the sum of the longest paths from its children. How do you combine those child results to update a global maximum before returning the height upward?',
  },
  'kth-smallest-element-in-a-bst': {
    args: 'tree([3, 1, 4, None, 2]), 1',
    example: 'nums = [3, 1, 4, None, 2], k = 1 → 1',
    statement:
      'You are given a binary search tree and a number k. Find the value of the k-th smallest element in the tree.',
    idea: "Walk the tree by going to the leftmost node first, then visit the node, then go to the right. Keep a counter. When the counter reaches k, save that node's value and stop early.",
    complexity: 'O(h + k)',
    mistakes: [
      'Doing a full traversal even after finding the answer, which wastes time',
      'Using pre-order or post-order instead of the left-visit-right order, which does not give sorted order',
      'Forgetting to stop early and returning the last visited node instead of the k-th one',
    ],
    giveaways: ['leftmost first', 'counter', 'early stop'],
    question:
      'What order does visiting left, then the node itself, then right produce for a binary search tree?',
    hint: 'Think about what happens when you go as far left as possible before visiting any node.',
    bigHint:
      "If you visit nodes in ascending order and count them, which node's value will be the k-th one?",
  },
  'construct-binary-tree-from-preorder-and-inorder-traversal': {
    args: '[3, 9, 20, 15, 7], [9, 3, 15, 20, 7]',
    example:
      'preorder = [3, 9, 20, 15, 7], inorder = [9, 3, 15, 20, 7] → [3, 9, 20, None, None, 15, 7]',
    statement:
      'You are given two lists that describe a binary tree. One list shows the nodes in root-first order, and the other shows them in left-to-right order. Build the actual tree and return its root.',
    idea: 'The first number in the root-first list is always the root. Find that number in the left-to-right list to split it into left and right parts. The left part has the same size as the left subtree, so you know how many numbers belong to the left child. Repeat the same process on the left and right pieces with updated start and end marks.',
    complexity: 'O(n^2)',
    mistakes: [
      'Searching the root value in the left-to-right list with a slow scan each time, which makes the split step expensive',
      'Forgetting to move the start and end marks correctly when going deeper, so the slices overlap or skip nodes',
      'Mixing up which list gives the root and which gives the split, and building the tree backwards',
    ],
    giveaways: ['split', 'divide'],
    question:
      'If the first list always starts with the root, what does the second list tell you once you find the root in it?',
    hint: 'The first element of the first list is the root. Once you find where it sits in the second list, you know which values belong to the left side and which belong to the right side. Can you see how to pass the correct ranges down to the children?',
    bigHint:
      'The size of the left part in the second list equals the number of nodes in the left subtree. Use that size to pick the correct next chunk from the first list for the left child, and the rest for the right child. What ranges would you keep for each deeper call?',
  },
  'implement-trie-prefix-tree': {
    example:
      'trie = Trie(); trie.insert("apple"); trie.search("apple") → True; trie.search("app") → False; trie.startsWith("app") → True',
    statement:
      'You need to build a data structure that stores strings. It must support adding a word, checking if a full word exists, and checking if any stored word begins with a given prefix.',
    idea: 'Keep one root node with a dictionary of children for each character. For insert, walk down creating nodes when a character is missing, then mark the last node as a complete word. For search and startsWith, walk down the same way and return whether the path exists, and for search also check the final node is marked as a complete word.',
    complexity: 'O(L)',
    mistakes: [
      'Forgetting to mark the end of a word, so search returns True for prefixes',
      'Returning True as soon as a prefix node is reached during search, even if it is not a complete word',
      'Using a list or array for children instead of a dictionary, which makes the code harder to write and slower for sparse data',
    ],
    giveaways: [
      'prefix tree',
      'root node',
      'children dictionary',
      'dictionary',
    ],
    question:
      'When you insert a word, how do you know later that this exact word was stored and not just a prefix of another word?',
    hint: 'You need a flag on the node that tells you whether a word ends there. What should you set it to during insertion?',
    bigHint:
      'Each character leads to a new node, and you store a map from character to child node. How do you know when you have reached the end of a word you inserted, and what extra information must that node carry? What flag would you set at that point? How do you use it when searching?',
  },
  'binary-tree-maximum-path-sum': {
    args: 'tree([-10, 9, 20, None, None, 15, 7])',
    example: 'root = [-10, 9, 20, None, None, 15, 7] → 42',
    statement:
      'You are given a binary tree. Find the largest sum you can get along any path that goes from one node down to another node. The path can go through any nodes and must follow parent-child links.',
    idea: 'Do a depth-first search from the root. At each node, find the best sum coming from the left child and the best sum coming from the right child, but only if they are positive. Combine the node value with both sides to update a global maximum. Return to the parent the best single-side sum that includes the current node, which is the node value plus the larger of the two positive sides. This way the parent can extend the path upward.',
    complexity: 'O(n)',
    mistakes: [
      'Returning the sum of both children plus the node to the parent, which blocks the path from continuing upward',
      'Forgetting to update the global maximum when the best path is entirely inside a subtree and does not pass through the root',
      'Using a plain recursive sum without taking max(0, ...) so negative child contributions are included',
    ],
    giveaways: [
      'post-order',
      'global maximum',
      'single path',
      'negative values',
      'depth-first',
    ],
    question:
      'If a child subtree gives a negative sum, should the path include it or skip it when moving upward to the parent?',
    hint: 'When you go back up to the parent, you can only choose one side to continue the path. What should you do with a side that gives a negative contribution?',
    bigHint:
      'At each node you need two pieces of information: one to update the best overall path, and one to pass upward to the parent. The first one can use both children, while the second one must pick only one child. How do you compute both from the calls made to the children?',
  },
  'word-search-ii': {
    example:
      "board = [['o', 'a'], ['e', 't']], words = ['oat', 'eta', 'toe'] → ['oat', 'eta']",
    statement:
      'You get a grid of letters and a list of words. Find every word from the list that can be formed by moving to adjacent cells in the grid. Each cell can be used only once in a single word.',
    idea: 'Build a prefix tree from all words. For each cell, run depth-first search that follows the prefix tree branches. Mark visited cells temporarily so they are not reused, and unmark them after backtracking. Collect words when a node marks the end of a word.',
    complexity: 'O(m * n * 4^L)',
    mistakes: [
      'Reusing the same cell within one word',
      'Forgetting to unmark a cell after backtracking, which blocks other paths',
      'Building a plain set of words and checking every path from scratch, which is too slow',
    ],
    giveaways: [
      'trie',
      'backtracking',
      'visited mark',
      'backtrack',
      'depth-first',
    ],
    question:
      'If you are building a word and you have already used one cell, how do you make sure you do not use it again in the same word?',
    hint: 'You need to remember which cells are already used during the current search. What simple change can you make to the board itself to show this?',
    bigHint:
      'For every starting cell, walk through the prefix tree structure and the grid together. When you go deeper, temporarily change the board to block that cell, and change it back when you return. Which two structures guide the search at each step?',
  },
  'implement-queue-using-stacks': {
    example: 'push(1), push(2), peek() → 1, pop() → 1, empty() → False',
    statement:
      'You need to build a queue that supports push, pop, peek and empty. You must use only two stacks to do this. A queue gives items in the order they arrived, while a stack gives the most recent item first.',
    idea: 'Keep one stack for incoming items and another for outgoing items. When you need to remove or look at the front item and the outgoing stack is empty, move everything from the incoming stack to the outgoing stack. This reverses the order so the oldest item is on top of the outgoing stack. Then pop or peek from the outgoing stack.',
    complexity: 'O(1) amortized, O(n) worst case',
    mistakes: [
      'Forgetting to move items between stacks before pop or peek',
      'Moving items back and forth on every operation instead of only when needed',
      'Using a single stack and trying to find the bottom item on pop, which is slow',
    ],
    giveaways: ['reverse order', 'incoming', 'outgoing'],
    question:
      'If you only have one stack, which item is at the bottom and why is that hard to reach?',
    hint: 'A stack only lets you touch the top. What happens if you dump all items into a second stack? Does the oldest item move to the top?',
    bigHint:
      'Keep one pile for new items and another pile for items ready to leave. When the ready pile is empty and you need to take something out, empty the new pile into the ready pile. What order does the ready pile have now?',
  },
  'implement-stack-using-queues': {
    example:
      'stack = MyStack(); stack.push(1); stack.push(2); stack.pop() → 2; stack.top() → 1; stack.empty() → False',
    statement:
      'You need to build a stack using only queue operations. The stack must support push, pop, top, and empty checks. Use only queue behavior, not direct stack storage.',
    idea: 'Keep two lists acting as queues. When you push, put the item at the back of the first list. When you pop or peek, move all but the last item to the second list, then take the last item from the first list. Swap the lists so the second becomes the main one. This makes the last pushed item come out first.',
    complexity: 'O(n) per operation',
    mistakes: [
      'Using a single list and always rotating, which makes pop and top O(n) but wastes work on every push',
      'Forgetting to swap the lists after pop or top, so the next operation sees the wrong order',
      'Using list append and pop from the end as a real stack instead of using queue front and back operations',
    ],
    giveaways: ['swap', 'rotate'],
    question:
      'If you only have a queue, how can you make the newest item sit at the front so it comes out first?',
    hint: 'You can move items between two helper lists. What happens if you move everything except the last item to the other list?',
    bigHint:
      'Keep one list for real work and another as a helper. After you take the last item, the helper must become the main list. How do you exchange their roles so the next push and pop work correctly?',
  },
  'min-stack': {
    example:
      'MinStack operations: push(-2), push(0), push(-3), getMin() → -3, pop(), top() → 0, getMin() → -2',
    statement:
      'Design a stack that can return the smallest value currently in it, along with the usual push and pop.',
    idea: 'Keep a second stack that stores the current minimum at each step. When pushing, add the value to the main stack and also push it onto the min stack if it is less than or equal to the current top of the min stack. When popping, remove from both stacks if the popped value equals the min stack top. The getMin operation then just reads the top of the min stack.',
    complexity: 'O(1)',
    mistakes: [
      'Using a single stack and scanning it every time to find the minimum, which makes getMin slow',
      'Forgetting to pop from the min stack when the minimum value is removed, which breaks future getMin calls',
      'Pushing every value onto the min stack without checking against the current minimum, which wastes space and can cause incorrect minimums when equal values are popped',
    ],
    giveaways: ['auxiliary stack', 'second stack'],
    question:
      'If you need the smallest value in constant time, what extra information must you remember when you push a new number?',
    hint: 'You can keep track of the smallest value seen so far. What should you do with that smallest value when you remove the current top?',
    bigHint:
      'Store the minimum value at every step in a separate structure. When you remove the top of the main structure, how do you know whether the minimum has changed? Would you need to remove from the second structure too?',
  },
  'evaluate-reverse-polish-notation': {
    args: "['2', '1', '+', '3', '*']",
    example: "tokens = ['2', '1', '+', '3', '*'] → 9",
    statement:
      'You are given a list of strings where each string is either a number or an operator. Evaluate the expression in reverse polish notation and return the final number.',
    idea: 'Read the list from left to right. When you see a number, push it onto a stack. When you see an operator, pop the top two numbers, apply the operator, and push the result back. The final stack value is the answer.',
    complexity: 'O(n)',
    mistakes: [
      'Using the wrong order for subtraction and division, so a - b instead of b - a',
      'Forgetting to convert strings to integers before pushing',
      'Assuming the input is a valid expression and not handling empty stack errors',
    ],
    giveaways: ['stack', 'push', 'pop'],
    question:
      'When you meet an operator, which two numbers do you need to combine, and in what order?',
    hint: 'Keep the most recent numbers ready so you can use them right away when an operator appears. What data structure lets you grab the last item quickly?',
    bigHint:
      'Store each number as you read it. When an operator arrives, take the last two stored numbers, compute, and put the result back. What should you do with the result after computing? Should you keep it for later operators? What should you do at the end?',
  },
  'decode-string': {
    args: "'3[a]2[bc]'",
    example: "s = '3[a]2[bc]' → 'aaabcbc'",
    statement:
      'You are given a string with letters, digits, and square brackets. The digits tell how many times to repeat the part inside the matching brackets. Build and return the final decoded string.',
    idea: 'Read the string left to right. When you see a digit, build the number. When you see an opening bracket, save the current string and the number onto a list and reset them. When you see a closing bracket, retrieve the number and the previous string, then repeat the current string that many times and append it to the previous string. After the loop, the current string holds the answer.',
    complexity: 'O(n)',
    mistakes: [
      'Forgetting to multiply the inner string by the popped number before appending',
      'Using a single list to hold mixed values without separating numbers and strings, which causes type errors',
      'Not resetting the current string and number after an opening bracket, causing carry-over',
    ],
    giveaways: ['last in first out', 'save state', 'LIFO'],
    question:
      'When you finish a bracket group, what two pieces of information do you need to remember to continue correctly?',
    hint: 'Think about what you need to restore after you finish the inner part. What should you keep safe while you are inside the brackets?',
    bigHint:
      'Every time you open a bracket, store the work done so far and the count that follows it. When you close the bracket, use those stored values to rebuild the outer part. What two things would you save so that the most recent one is retrieved first?',
  },
  'asteroid-collision': {
    args: '[5, 10, -5]',
    example: 'asteroids = [5, 10, -5] → [5, 10]',
    statement:
      'You get a list of numbers where each number is an asteroid. Positive means moving right, negative means moving left. When a right-moving asteroid meets a left-moving one, the larger one survives and the smaller one is destroyed. If they are equal, both are destroyed. Return the final list after all collisions.',
    idea: 'Walk through the list once. Keep a stack of asteroids that have not yet collided. When the current asteroid is moving left and the top of the stack is moving right, they collide. Remove from the stack while the top is smaller than the current absolute value. If equal, remove the top and skip adding the current. If the top is larger, stop and add the current. If no collision happens, just add the current.',
    complexity: 'O(n)',
    mistakes: [
      'Forgetting to handle the case where both asteroids have the same size and both disappear',
      'Not using a stack and instead checking all previous asteroids for every new one, which becomes slow',
      'Adding the current asteroid to the stack before checking collisions with the top element',
    ],
    giveaways: ['stack', 'last in first out'],
    question:
      'When a left-moving asteroid arrives, which already-placed asteroid can it hit first?',
    hint: 'Think about which direction each asteroid is going. The one that just arrived might need to compare with the one that was placed most recently. What structure keeps the most recent item on top?',
    bigHint:
      'Process the list from left to right. After placing an asteroid, the next one can only meet the one immediately before it if their directions oppose. Keep a running list where you can easily remove the last placed asteroid when a collision happens. What do you call a list where you remove from the end?',
  },
  'car-fleet': {
    args: '100, [12, 10, 8, 5, 3], [2, 4, 1, 1, 3]',
    example:
      'position = [12, 10, 8, 5, 3], speed = [2, 4, 1, 1, 3], target = 100 → 3',
    statement:
      'You have several cars on a road heading to the same destination. Each car starts at a given position and moves at a given speed. A car catches up to the car in front and they drive together as one fleet. Return how many fleets reach the destination.',
    idea: 'Sort the cars by starting position from closest to farthest. For each car, compute how long it takes to reach the target. If this time is larger than the car just ahead, this car will join that fleet. Otherwise it forms its own fleet. Keep the largest time seen so far in a stack to count fleets.',
    complexity: 'O(n log n)',
    mistakes: [
      'Sorting by speed instead of position',
      'Using position directly without computing time to target',
      'Comparing speeds instead of arrival times',
    ],
    giveaways: [
      'sort by position',
      'stack of times',
      'arrival time',
      'stack',
      'sort',
    ],
    question:
      'If a car behind reaches the destination later than the car in front, what happens to the two cars?',
    hint: 'Think about which car decides the speed of the group once they meet. How can you compare two cars without simulating every moment?',
    bigHint:
      'A car behind can never overtake the car ahead. So the fleet speed is set by the car that arrives last. Work out the time each car needs to reach the target, and process them from the car nearest the target backward.',
  },
  'largest-rectangle-in-histogram': {
    args: '[2, 1, 5, 6, 2, 3]',
    example: 'heights = [2, 1, 5, 6, 2, 3] → 10',
    statement:
      'You are given a list of bar heights. Each bar is 1 unit wide. Find the largest rectangular area you can make by choosing a contiguous group of bars and taking the shortest height in that group. Return that area.',
    idea: 'Scan left to right while keeping a list of bar indices whose heights are increasing. When you meet a shorter bar, pop the taller one and compute the area it can form using the current index and the new top of the list. Append the current index after the pops.',
    complexity: 'O(n)',
    mistakes: [
      'Forgetting to append a dummy 0 height at the end to flush the list',
      'Using the wrong width by not subtracting the list top index',
      'Popping all bars before computing area, losing the left boundary',
    ],
    giveaways: ['monotonic', 'dummy', 'width'],
    question:
      'When a new bar is shorter than the bar on top of the growing list, what does that tell you about the rectangle that taller bar can form?',
    hint: 'A bar can only grow left until it meets a shorter bar. How do you know where that shorter bar is?',
    bigHint:
      'Keep indices of bars that are still growing. When a shorter bar arrives, the taller bar has hit its right wall. How do you find its left wall from the list? What area does it give?',
  },
  'sliding-window-maximum': {
    args: '[1,3,-1,-3,5,3,6,7], 3',
    example: 'nums = [1, 3, -1, -3, 5, 3, 6, 7], k = 3 → [3, 3, 5, 5, 6, 7]',
    statement:
      'You are given a list of numbers and a window size. Slide the window from left to right across the list and return the largest number inside each window.',
    idea: 'Keep a deque of candidate maximums. When a new number arrives, remove smaller numbers from the back. When the window moves forward, remove the front if it is the outgoing number. The front always holds the current maximum.',
    complexity: 'O(n)',
    mistakes: [
      'Using a plain queue and scanning the whole window each time, which is O(n*k)',
      'Forgetting to remove the outgoing element from the front when the window slides',
      'Keeping all elements in the deque without removing smaller ones, which makes the front stale or the deque grow too large',
    ],
    giveaways: ['deque', 'monotonic queue', 'front and back'],
    question:
      'If a new number is larger than the numbers already in your candidate list, what should happen to those smaller numbers?',
    hint: 'Think about which numbers can ever become the maximum once a bigger number has arrived. Can they stay in your candidate list? Why or why not?',
    bigHint:
      'You need to quickly drop numbers that leave the window from the front, and quickly drop smaller numbers from the back when a bigger number arrives. How would you keep the largest candidate at the front so you can read it in O(1)?',
  },
  'flood-fill': {
    args: '[[1,1,1],[1,1,0],[1,0,1]], 1, 1, 2',
    example:
      'image = [[1,1,1],[1,1,0],[1,0,1]], sr = 1, sc = 1, newColor = 2 → [[2,2,2],[2,2,0],[2,0,1]]',
    statement:
      'You are given a grid of colors and a starting cell. Replace the color of that cell and every connected cell of the same original color with a new color. Return the updated grid.',
    idea: 'Start from the given cell and spread to the four neighbors. If a neighbor has the same original color and is not already the new color, change it and keep going. Use depth-first search or breadth-first search to visit every connected cell.',
    complexity: 'O(m * n)',
    mistakes: [
      'Changing the original color to the new color before checking neighbors, which stops the search early',
      'Forgetting to check bounds before accessing the grid, causing an index error',
      'Using recursion without a visited set, which can crash on large grids due to deep recursion',
    ],
    giveaways: [
      'four directions',
      'connected component',
      'DFS',
      'BFS',
      'depth-first',
      'breadth-first',
    ],
    question:
      'What happens to the original color once you change it, and how does that affect the next cells you visit?',
    hint: 'If you change a cell to the new color, how can you still know which cells still need to be changed?',
    bigHint:
      'Keep the original color in a separate variable. When you visit a cell, first check if it still has that original color, then change it and move to its neighbors. What should you do if a neighbor already has the new color? Stop or continue? Stop.',
  },
  'find-if-path-exists-in-graph': {
    args: '3, [[0, 1], [1, 2]]',
    example: 'n = 3, edges = [[0, 1], [1, 2]] → True',
    statement:
      'You are given the number of nodes and a list of undirected edges. Check whether there is a route from node 0 to node n - 1.',
    idea: 'Build an adjacency list from the edges. Then explore starting from node 0, marking each node you reach so you do not visit it again. If you ever reach node n - 1, return True; otherwise return False after the search finishes.',
    complexity: 'O(n + m)',
    mistakes: [
      'Treating the edges as one-way, which misses paths in the opposite direction',
      'Forgetting to mark a node as visited before adding it to the queue, causing repeated work',
      'Starting the search from the wrong node, such as node 1 instead of node 0',
    ],
    giveaways: ['adjacency list', 'visited set', 'queue'],
    question:
      'How do you make sure you do not explore the same node twice while moving through the graph?',
    hint: 'You need a way to remember which nodes you have already seen. What structure would help you check this quickly as you move from one node to the next?',
    bigHint:
      'Start from node 0 and walk through the connections step by step. Keep a record of every node you have reached so far. When do you know you can stop early?',
  },
  'clone-graph': {
    example:
      'neighbours = [[2, 4], [1, 3], [2, 4], [1, 3]] → a new graph with the same neighbours',
    statement:
      'You are given one node of an undirected graph. Make a full deep copy of the whole graph starting from that node and return the copy of the starting node.',
    idea: 'Keep a map from every original node to its copied version so you do not copy the same node twice. Visit every node once. For each node, link its copied neighbours through the map.',
    complexity: 'O(V + E)',
    mistakes: [
      'Forgetting to store the copy in the map before visiting neighbours, which causes infinite loops on cycles',
      'Copying neighbours without checking if they were already copied, leading to duplicate nodes in the result',
      'Using a list or set to track visited nodes instead of a map, which makes it hard to link neighbours correctly',
    ],
    giveaways: ['queue', 'map', 'visited'],
    question:
      'How do you make sure you do not enter an infinite loop when a node points back to a node you already processed?',
    hint: "Remember each original node by giving it a partner in the new graph. What should you do before you look at a neighbour's neighbours?",
    bigHint:
      'Start by putting the starting node into a structure that lets you process nodes in the order you discover them, and give it a fresh copy right away. Then, for every node you pull out, add its unvisited neighbours and link them through the copy. What structure lets you process items in the order you discover them?',
  },
  'rotting-oranges': {
    args: '[[2, 1, 1], [1, 1, 0], [0, 1, 1]]',
    example: 'grid = [[2, 1, 1], [1, 1, 0], [0, 1, 1]] → 4',
    statement:
      'You get a grid of cells that hold empty, fresh, or rotten oranges. Every minute, fresh oranges next to a rotten one turn rotten. Return how many minutes until no fresh oranges remain, or -1 if some stay fresh forever.',
    idea: 'Count fresh oranges and put every rotten one into a queue. Repeatedly process one layer of the queue: for each rotten orange, rot its fresh neighbours and add them to the queue. Increase minutes after each layer. Stop when the queue empties or no fresh is left. Return minutes if fresh is zero, else -1.',
    complexity: 'O(m * n)',
    mistakes: [
      'Forgetting to count fresh oranges before starting and returning 0 too early',
      'Using a simple list as a queue with pop(0), which is slow',
      'Processing the queue without levels, so minutes grows by one for each single orange instead of one per minute',
    ],
    giveaways: ['queue', 'layer by layer', 'BFS', 'multi-source'],
    question:
      'If a fresh orange is surrounded by empty cells and never touches a rotten one, what should the final answer be?',
    hint: 'Think about how to spread the rot from all rotten oranges at the same time. What data structure helps you process them in waves?',
    bigHint:
      'Start by putting every rotten orange into your structure. Then, in each round, let all currently rotten oranges act at once on their neighbours. How do you know when one minute has passed? How do you track whether any fresh orange is still left?',
  },
  'course-schedule': {
    args: '3, [[1, 0], [2, 1]]',
    example: 'numCourses = 3, prerequisites = [[1, 0], [2, 1]] → True',
    statement:
      'You are given a number of courses and a list of pairs where each pair says one course must be taken before another. Tell if it is possible to finish all courses without any cycle.',
    idea: 'Build the graph and count how many incoming edges each course has. Start from courses with no incoming edges and remove them one by one, lowering the incoming count of their neighbors. If you can remove every course this way, there is no cycle.',
    complexity: 'O(V + E)',
    mistakes: [
      'Building the graph in the wrong direction and checking the wrong incoming count',
      'Forgetting to lower the incoming count of neighbors after removing a course',
      'Using a simple visited set without tracking how many courses were actually removed, which can miss cycles',
    ],
    giveaways: [
      'indegree',
      "Kahn's algorithm",
      'topological sort',
      'queue',
      'in-degree',
    ],
    question:
      'If a course has no other course that must come before it, what can you do with it first?',
    hint: 'Think about which courses have no prerequisites. How can you use them to unlock the next courses?',
    bigHint:
      'Remove courses one by one starting from those with zero prerequisites, and each time you remove a course, reduce the prerequisite count of the courses that depended on it. Can you keep going until every course is removed? If not, what does that mean?',
  },
  'pacific-atlantic-water-flow': {
    args: '[[1, 2], [4, 3]]',
    example: 'heights = [[1, 2], [4, 3]] → [[0, 1], [1, 0], [1, 1]]',
    statement:
      'You get a grid of land heights. Water can flow from a cell to any neighbor that is at the same height or lower. Find all cells from which water can reach both the Pacific and Atlantic oceans. The Pacific touches the left and top edges, and the Atlantic touches the right and bottom edges.',
    idea: 'Start from every cell on the Pacific border and walk inward only to cells that are not higher than the current cell. Mark those reachable cells. Do the same from the Atlantic border. A cell that is marked by both searches can reach both oceans.',
    complexity: 'O(m * n)',
    mistakes: [
      'Walking from every cell outward to both oceans, which is too slow',
      'Allowing water to flow uphill, which breaks the rule',
      'Forgetting to mark cells visited in each search, which causes infinite loops',
    ],
    giveaways: ['reverse flow', 'DFS from edges', 'two visited grids'],
    question:
      'If water can only go downhill or flat, what happens if you start from the ocean edge and walk backward?',
    hint: 'Instead of checking every cell, try starting from the borders where each ocean touches the land. Can you walk inward while respecting the height rule?',
    bigHint:
      'Imagine water flowing out to the ocean. If you run the search backward from the ocean, you only move to cells that are at least as high as the current one. What two starting borders do you need, and how do you combine the results?',
  },
  'number-of-connected-components-in-an-undirected-graph': {
    args: '5, [[0, 1], [1, 2], [3, 4]]',
    example: 'n = 5, edges = [[0, 1], [1, 2], [3, 4]] → 2',
    statement:
      'You are given the number of nodes and a list of undirected edges. Return how many groups of nodes are connected to each other. A group means every node can reach every other node inside it using the edges.',
    idea: 'Treat each node as its own group at first. For every edge, merge the two groups that the edge joins. After all edges, count how many different group roots remain.',
    complexity: 'O(n + m)',
    mistakes: [
      'Counting edges instead of node groups, which gives the wrong answer',
      'Running a full search from every node without marking visited, which repeats work',
      'Assuming the graph is already sorted or ordered, which it is not',
    ],
    giveaways: ['union find', 'disjoint set', 'merge groups'],
    question:
      'If two nodes are joined by an edge, do they belong to the same group or to different groups?',
    hint: 'Start by giving every node its own group. Then look at each edge and decide what to do with the two nodes it connects. What should happen when you see an edge between two nodes that are already in the same group?',
    bigHint:
      'Keep a map from each node to the representative of its group. When you process an edge, update the representative so both nodes point to the same one. After all edges, how many different representatives are there among all nodes?',
  },
  'redundant-connection': {
    args: '[[1, 2], [1, 3], [2, 3]]',
    example: 'edges = [[1, 2], [1, 3], [2, 3]] → [2, 3]',
    statement:
      'You are given a list of pairs, each representing an undirected link between two nodes. The list forms a tree plus one extra link. Return the extra link that creates a cycle.',
    idea: 'Treat each node as a set and keep merging sets. Before adding a link, check if both ends are already in the same set. If they are, this link is the extra one. Otherwise merge the two sets.',
    complexity: 'O(n α(n))',
    mistakes: [
      'Using a plain set or dictionary without path compression, which slows lookups',
      'Merging by always attaching one root to another without union by rank, which can create deep chains',
      'Checking for duplicates by scanning all previous edges instead of using a parent map',
    ],
    giveaways: [
      'union find',
      'disjoint set',
      'parent map',
      'cycle detection',
      'set',
    ],
    question:
      'How can you tell in constant time whether two nodes are already connected by earlier links?',
    hint: 'Keep a representative for each node that points to the current group. When you follow pointers, do you ever need to remember where you started so you can skip ahead next time?',
    bigHint:
      'Each node remembers who its group leader is. When you join two groups, you update the leader of one group to point to the leader of the other. What happens when both ends of a new link already point to the same leader?',
  },
  'network-delay-time': {
    args: '[[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2',
    example: 'times = [[2, 1, 1], [2, 3, 1], [3, 4, 1]], n = 4, k = 2 → 2',
    statement:
      'You are given a list of directed edges with travel times, a total number of nodes, and a starting node. Find the longest shortest travel time from the start to any other node. If some node is unreachable, return -1.',
    idea: "Treat the graph as a weighted directed graph and run Dijkstra's algorithm from the start node to find the shortest path to every node. Keep the longest of those shortest paths as the answer. If any node stays at infinity, return -1.",
    complexity: 'O(E log V)',
    mistakes: [
      'Running BFS without weights, which ignores travel times',
      'Using a simple loop instead of a priority queue, which does not pick the closest node next',
      'Forgetting to check for unreachable nodes and returning the max of infinities',
    ],
    giveaways: ['Dijkstra', 'priority queue', 'shortest path', 'dijkstra'],
    question:
      'What should you do when you have many nodes with different travel times and need the closest one next?',
    hint: 'You need a structure that always gives you the node with the smallest known travel time. What is that structure called?',
    bigHint:
      'Start from the source and repeatedly settle the node with the smallest distance, then relax its outgoing edges. Keep a distance array and update neighbors only if a shorter path is found. How do you efficiently pick the next node to settle?',
  },
  'word-ladder': {
    args: '"hit", "cog", ["hot", "dot", "dog", "lot", "log", "cog"]',
    example:
      'beginWord = "hit", endWord = "cog", wordList = ["hot", "dot", "dog", "lot", "log", "cog"] → 5',
    statement:
      'You are given a starting word and a target word, plus a list of allowed words. You can change one letter at a time to form a new word that must be in the allowed list. Find the shortest number of steps to reach the target. Return 0 if it is impossible.',
    idea: 'Treat every allowed word as a node and edges between words that differ by exactly one letter. Do a breadth-first search from the start word, tracking the current length. When you reach the target, return that length. Remove visited words from the set to avoid revisiting them.',
    complexity: 'O(N * L * 26)',
    mistakes: [
      'Using depth-first search, which may find a long path instead of the shortest',
      'Forgetting to remove visited words, which causes infinite loops or repeated work',
      'Generating all possible one-letter changes and checking the set, but not handling the case where endWord is missing from the list',
    ],
    giveaways: [
      'breadth-first search',
      'queue',
      'visited set',
      'one letter change',
      'set',
      'breadth-first',
    ],
    question:
      'If you want the shortest number of steps, which order should you explore the words in?',
    hint: 'Think about exploring level by level. What data structure helps you visit all words at the current step before moving to the next step?',
    bigHint:
      'Build the connections by trying every possible letter at every position. Once you find a valid next word, mark it as used and put it in line for the next round. How do you keep track of how many steps you have taken so far?',
  },
  'swim-in-rising-water': {
    args: '[[1, 2], [3, 4]]',
    example: 'grid = [[1, 2], [3, 4]] → 4',
    statement:
      'You get a square grid where each cell holds a height. You start at the top-left corner and want to reach the bottom-right corner. The water level rises over time, and you can only step to a neighbor if the water level is at least as high as that neighbor. Return the earliest time you can reach the destination.',
    idea: 'Use a priority queue ordered by height. Start from the top-left. Repeatedly expand to the smallest unvisited neighbor. Track the highest height seen so far along the path, because that is the time when the water is high enough for all steps taken. Return that highest height when the destination is reached.',
    complexity: 'O(n^2 log n)',
    mistakes: [
      'Using plain BFS without tracking the maximum height along the path, which returns a path length instead of the required time',
      'Visiting cells in arbitrary order instead of always expanding the smallest height first, which can miss the optimal time',
      'Forgetting to mark cells as visited before pushing them into the queue, leading to duplicate work or infinite loops',
    ],
    giveaways: ['priority queue', 'Dijkstra-like', 'max height', 'queue'],
    question:
      'If you step onto a cell with height 5 after already stepping on height 1, what time must the water reach before that step is allowed?',
    hint: 'Think about what time is needed to cross each individual step. The answer is not the number of steps.',
    bigHint:
      'Always expand the cell with the smallest height among those you can reach. Keep a running maximum of the heights you have encountered. When you finally reach the bottom-right, that running maximum is your answer. How would you organize the cells so you always pick the smallest next?',
  },
  'fibonacci-number': {
    args: '5',
    example: 'n = 5 → 5',
    statement:
      'You are given a whole number n. Return the nth number in the Fibonacci sequence, where the sequence starts with 0 and 1 and each next number is the sum of the top two previous ones.',
    idea: 'Start from the first two numbers and build up one by one until you reach the nth position. Keep only the last two values at any time instead of storing the whole sequence.',
    complexity: 'O(n)',
    mistakes: [
      'Calling the function for n-1 and n-2 again and again, which is very slow',
      'Storing every Fibonacci number in a list up to n, which uses too much memory',
      'Using a loop that starts from 0 and runs n times, which gives the wrong value',
    ],
    giveaways: ['bottom-up', 'two variables', 'previous two'],
    question:
      'If you already know the two numbers right before the one you want, how can you get the next one?',
    hint: 'You do not need to remember the whole past. What two values are enough to build the next step? Can you update them in a loop?',
    bigHint:
      'Begin with 0 and 1. In each step, replace the older of the two with their sum so the pair always holds the latest two numbers. How many steps do you need to reach position n?',
  },
  'min-cost-climbing-stairs': {
    args: '[10, 15, 20]',
    example: 'cost = [10, 15, 20] → 15',
    statement:
      'You are given a list of costs for each step. You can start on step 0 or step 1. When you leave a step, you pay its cost. You may climb one or two steps at a time. Return the cheapest total cost to reach the top, which is just past the last step.',
    idea: 'Build an array where each entry holds the cheapest cost to reach that step. For each step, add its own cost to the cheaper of the two previous steps. The answer is the smaller of the last two entries because you can step past the top from either one.',
    complexity: 'O(n)',
    mistakes: [
      'Forgetting that you can start on step 1, so the first step cost is not mandatory',
      'Adding cost[i] to both previous entries instead of taking the minimum',
      'Returning dp[n - 1] alone, missing the option to come from step n - 2',
    ],
    giveaways: ['dynamic programming', 'minimum cost'],
    question:
      'If you know the cheapest way to reach step i, what do you need to know to find the cheapest way to reach step i + 1?',
    hint: 'Think about the last move that lands on step i. It must have come from step i - 1 or step i - 2, and you pay the cost of the step you are leaving. What two values would you keep to compute the next one?',
    bigHint:
      'Keep an array where each index stores the cheapest cost to stand on that step. For each new step, add its cost to the smaller of the two previous values. Which two steps can directly reach the top, so the final answer uses them both?',
  },
  'house-robber': {
    args: '[1, 2, 3, 1]',
    example: 'nums = [1, 2, 3, 1] → 4',
    statement:
      'You are given a list of money in houses in a row. You cannot rob two houses that are next to each other. Return the maximum money you can collect.',
    idea: 'For each house, decide whether to rob it or skip it. If you rob it, add its money to the best total two houses back; if you skip it, carry forward the best total from the house before. Track only the last two totals.',
    complexity: 'O(n)',
    mistakes: [
      'Robbing every other house with a fixed pattern, which misses better skips and takes',
      'Using recursion without memoization, which repeats the same subproblems many times',
      'Storing the full table of results for all houses even though only the last two values are needed',
    ],
    giveaways: [
      'two previous values',
      'max of skip and take',
      'rolling variables',
    ],
    question:
      'If you are at house i, what two choices do you have, and what past result does each choice depend on?',
    hint: 'Think about the best total up to house i-1 and up to house i-2. How does the answer for house i build on those two?',
    bigHint:
      'You only need to remember the best total for the previous house and the one before that. Can you update two variables as you walk through the list once?',
  },
  'house-robber-ii': {
    args: '[2, 3, 2]',
    example: 'nums = [2, 3, 2] → 3',
    statement:
      'You are given a row of houses with money in each. You cannot rob two neighboring houses. Return the best total you can steal. The first and last house are neighbors, so you cannot rob both.',
    idea: 'Split the row into two smaller rows. One row skips the first house and includes the rest. The other row skips the last house and includes the rest. Run the simple house robber logic on each and return the better of the two.',
    complexity: 'O(n)',
    mistakes: [
      'Forgetting to handle the circular connection and just running the simple logic once',
      'Using recursion without memoization, which repeats the same subproblems',
      'Returning the sum of all houses instead of the maximum non-adjacent sum',
    ],
    giveaways: ['split into two', 'skip first', 'skip last', 'two cases'],
    question:
      'If you cannot rob the first house, what houses are still available to rob?',
    hint: 'The circular link means you must leave out at least one end house. Which two choices cover all possibilities?',
    bigHint:
      'If you fix the first house as safe, the last house becomes free to consider. If you fix the last house as safe, the first house becomes free. Run the standard non-adjacent logic on each freed segment. How do you write the standard logic as a helper?',
  },
  'coin-change': {
    args: '[1, 2, 5], 11',
    example: 'coins = [1, 2, 5], amount = 11 → 3',
    statement:
      'You are given a list of coin values and a target amount. Find the smallest number of coins needed to make that amount. If it is impossible, return -1.',
    idea: 'Build an array where each index stores the minimum coins needed for that amount. Start with 0 for amount 0. For each amount from 1 up, try every coin that fits and update the value using the already computed smaller amount.',
    complexity: 'O(n * amount)',
    mistakes: [
      'Using plain recursion without memoization, which repeats the same subproblems many times',
      'Starting dp with 1 instead of infinity, which lets invalid sums sneak in as valid',
      'Forgetting to return -1 when the final amount stays unreachable',
    ],
    giveaways: ['dp array', 'bottom-up', 'subproblem', 'min coins'],
    question:
      'If you know the best way to make amount 3, how does that help you find the best way to make amount 5?',
    hint: 'Think about how the answer for a bigger amount can reuse the answer for a smaller amount. What should you store to reuse it?',
    bigHint:
      'Fill an array from 0 up to the target. For each index, look at every coin and see if adding that coin to a smaller already solved amount gives a better result. What should you initialize the array with so you can tell when an amount is still impossible?',
  },
  'unique-paths': {
    args: '3, 4',
    example: 'm = 3, n = 4 → 10',
    statement:
      'You have a grid with m rows and n columns. You start at the top-left corner and can only move right or down. Count how many different ways you can reach the bottom-right corner.',
    idea: 'Fill a table where each cell holds the number of ways to reach it. The first row and first column each have one way because you can only move straight. For every other cell, add the ways from the cell above and the cell to the left. The answer is the bottom-right cell.',
    complexity: 'O(m * n)',
    mistakes: [
      'Starting the table with all zeros and forgetting to set the first row and column to 1',
      'Using the wrong recurrence by multiplying instead of adding the two previous cells',
      'Building a full table when only the previous row is needed, which wastes space',
    ],
    giveaways: ['dp table'],
    question:
      'If you are standing on a cell, where could you have come from in the last move?',
    hint: 'Think about the last step into a cell. What two cells feed into it? Can you write a small formula for that?',
    bigHint:
      'The top row and left column each have exactly one path because you can only go straight. How can you use that base case to build the rest of the table row by row? What do you put in the cell just below and to the right of the start?',
  },
  'longest-increasing-subsequence': {
    args: '[10, 9, 2, 5, 7, 101, 18]',
    example: 'nums = [10, 9, 2, 5, 7, 101, 18] → 4',
    statement:
      'You are given a list of numbers. Find the length of the longest subsequence where the numbers strictly increase. A subsequence keeps the original order but can skip items.',
    idea: 'Build an array where each entry stores the longest increasing subsequence ending at that position. For each position, look at all earlier positions that have a smaller value and extend their lengths by one. The answer is the largest value in that array.',
    complexity: 'O(n^2)',
    mistakes: [
      'Treating the problem as a contiguous subarray instead of a subsequence, which misses non-adjacent picks',
      'Using a greedy scan that only keeps the smallest tail for each length without tracking the actual subsequence, which gives the wrong length for some inputs',
      'Reversing the comparison to nums[j] > nums[i] and counting decreasing runs instead',
    ],
    giveaways: ['dp array', 'tails'],
    question:
      'If you know the longest increasing subsequence that ends at one position, what extra information do you need to extend it to a later position?',
    hint: 'For each number, you can look back at all numbers before it. If an earlier number is smaller, it can be followed by the current one. How would you store the best length found so far for each ending point?',
    bigHint:
      'Maintain an array where the i-th entry is the length of the longest increasing subsequence that ends exactly at index i. When you are at index i, which earlier indices j can you use to improve dp[i], and what update rule do you apply?',
  },
  'longest-common-subsequence': {
    args: "'abcde', 'ace'",
    example: "text1 = 'abcde', text2 = 'ace' → 3",
    statement:
      'You are given two strings. Find the length of the longest sequence of characters that appears in the same order in both strings, though not necessarily next to each other.',
    idea: 'Build a table where each cell stores the best length using the first i characters of text1 and the first j characters of text2. If the current characters are equal, extend the previous diagonal value by one. If they are not equal, take the larger of the value above or the value to the left.',
    complexity: 'O(m * n)',
    mistakes: [
      'Using a single list and updating it in place without keeping the previous row, which corrupts the diagonal value needed for equality',
      'Forgetting to handle the empty prefix case, leading to index errors',
      'Confusing subsequence with substring by requiring contiguous characters',
    ],
    giveaways: ['dp table', 'equal', 'extend', 'previous diagonal'],
    question:
      'If the last characters of the two prefixes are the same, what does that tell you about the best length for those prefixes?',
    hint: 'Think about the smaller prefixes before those last characters. What value from the table do you need to add one to?',
    bigHint:
      'Start with a table of zeros for empty prefixes. Fill it row by row. When characters are identical, look one step back in both directions; when they differ, carry forward the best of the two directions. What do the row and column indices represent? What is the final cell you return?',
  },
  'partition-equal-subset-sum': {
    args: '[1, 5, 11, 5]',
    example: 'nums = [1, 5, 11, 5] → True',
    statement:
      'You are given a list of positive integers. You need to decide whether you can split them into two groups with the same sum. Return True if it is possible, otherwise False.',
    idea: 'First check if the total sum is even. If it is odd, return False. Otherwise, find a subset of numbers that adds up to half of the total. Use a boolean array where dp[s] means a sum s can be formed from some of the numbers seen so far. Update it backwards for each number so each number is used at most once.',
    complexity: 'O(n * target)',
    mistakes: [
      'Updating the dp array from low to high, which lets a number be used more than once',
      'Forgetting to check if the total sum is odd before starting',
      'Using a full 2D table when a 1D array is enough and faster',
    ],
    giveaways: ['dp array', 'backwards loop', '1D dp'],
    question:
      'If the total of all numbers is odd, can you ever split them into two equal whole-number sums?',
    hint: 'Think about what the two groups must add up to. If the total is even, what is the exact sum each group must reach? Can you build that sum step by step?',
    bigHint:
      'Keep a boolean flag for every possible sum up to half the total. For each number, update those flags from high to low so you do not reuse the same number. What does the last flag tell you?',
  },
  'combination-sum': {
    args: '[2, 3, 6, 7], 7',
    example: 'candidates = [2, 3, 6, 7], target = 7 → [[2, 2, 3], [7]]',
    statement:
      'You get a list of numbers that can be used again and again, and a target sum. Return all unique groups of numbers from the list that add up exactly to the target.',
    idea: 'Pick one number and try to build the rest of the sum with it and the same or later numbers. When the remaining sum becomes zero, save the group. Stop early if the next number is already larger than the remaining sum.',
    complexity: 'O(2^n)',
    mistakes: [
      'Forgetting to pass the same index so the same number can be reused',
      'Using i + 1 instead of i, which skips valid repeats',
      'Not sorting or breaking early, so the same group appears in different orders',
    ],
    giveaways: ['backtrack', 'start index', 'remaining sum'],
    question:
      'If you pick a number, can you pick it again in the next step, or must you move to a larger one?',
    hint: 'Think of building the group step by step. After you choose a number, what should the next call know about where it is allowed to look next?',
    bigHint:
      'Each call should carry the current group and the amount still needed. When the needed amount hits zero, record the group. How do you move the start position forward so you do not create duplicate groups?',
  },
  subsets: {
    args: '[1, 2, 3]',
    example:
      'nums = [1, 2, 3] → [[1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3], []]',
    statement:
      'You are given a list of distinct numbers. Return all possible groups you can make by picking any number of them, including none and all. The order inside each group and the order of the groups does not matter.',
    idea: 'Start with an empty group in the result. For each number, take every group you already have and add the number to it, then add those new groups to the result. This builds every possible combination step by step.',
    complexity: 'O(2^n)',
    mistakes: [
      'Forgetting to include the empty group at the start, so the single-number groups are missed',
      'Reusing the same list object when extending, which causes all groups to share the same tail',
      'Building groups by always appending the current number, which only gives one fixed order and misses other permutations',
    ],
    giveaways: ['build up', 'extend'],
    question:
      'If you already know all groups made from the first few numbers, how can you get the groups made from one more number?',
    hint: 'Think about what happens when you add one new number to every group you already have. Does the empty group matter too?',
    bigHint:
      'Keep a running list of groups you have built so far. When you see a new number, create new groups by adding that number to each existing group, then merge those into your running list. What should your running list start with?',
  },
  permutations: {
    args: '[1, 2, 3]',
    example:
      'nums = [1, 2, 3] → [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]',
    statement:
      'You are given a list of unique numbers. Make every possible ordering of these numbers. Return all of them as a list of lists.',
    idea: 'Build each ordering step by step. At each step, pick one number that is still free, add it to the current ordering, and then continue with the rest. When no numbers are left, you have one complete ordering.',
    complexity: 'O(n * n!)',
    mistakes: [
      'Using a single list and swapping in place without tracking visited state, which produces duplicates or misses some',
      'Calling the function with the same list object and mutating it in place, which corrupts earlier branches',
      'Forgetting to copy the current path before appending it, so later changes overwrite previous results',
    ],
    giveaways: ['backtrack', 'choose and explore', 'remaining', 'path'],
    question:
      'When you have placed some numbers, what must you do with the others before you can safely continue?',
    hint: 'Think about which numbers are still free to use. How can you pass only those to the next step?',
    bigHint:
      'At each level, you need a list of what is left to place. After you pick one, the next level gets a smaller list. When the list is empty, you save the current ordering. How do you build that smaller list?',
  },
  'burst-balloons': {
    args: '[3, 1, 5, 8]',
    example: 'nums = [3, 1, 5, 8] → 167',
    statement:
      'You have a row of balloons, each with a value. When you pop one, you get points equal to the product of its value and its immediate left and right neighbors. After it is popped, the two sides become neighbors. Find the order of popping that gives the maximum total points.',
    idea: 'Treat every balloon as the last one to burst inside a given interval. Add dummy 1s at both ends so every balloon has two neighbors. For each interval, try every possible last balloon, add the coins from that burst, and combine the best scores from the left and right sub-intervals. Fill a table bottom-up by interval length.',
    complexity: 'O(n^3)',
    mistakes: [
      'Trying every order with brute force, which is exponential',
      'Forgetting to add dummy 1s at the ends, which breaks neighbor products',
      'Using the wrong sub-interval boundaries when combining left and right results',
    ],
    giveaways: ['dp table', 'last balloon', 'interval length', 'sub-intervals'],
    question:
      'If you decide which balloon to burst last in a group, what happens to the balloons on its left and right?',
    hint: 'Think about the moment when one balloon is the very last one to go inside a chosen range. What values multiply together at that moment, and what smaller problems remain?',
    bigHint:
      'Add 1s at both ends so every balloon has two real neighbors. For every range, pick each balloon as the last one to burst, take the coins from that burst, and add the best results from the left and right of that balloon. How do you fill the table by increasing range size? How do you combine the two sides?',
  },
  'last-stone-weight': {
    args: '[2, 7, 4, 1, 8, 1]',
    example: 'stones = [2, 7, 4, 1, 8, 1] → 1',
    statement:
      'You are given a list of stone weights. Each turn, smash the two heaviest stones together. If they are equal both disappear. Otherwise the heavier one becomes the difference of their weights and goes back. Return the last remaining weight, or 0 if none are left.',
    idea: 'Turn the list into a structure where the largest item is always at the top. Repeatedly remove the two largest, compute their difference if they differ, and put the result back. When only one or zero items remain, return its weight or 0.',
    complexity: 'O(n log n)',
    mistakes: [
      'Using a plain list and sorting it every turn, which is slower than a priority queue',
      'Forgetting to push the result back, so the stone count drops too fast',
      'Using a min-style built-in directly without negating the values, which gives the smallest stone instead of the heaviest',
    ],
    giveaways: ['max-heap', 'negate values', 'difference back'],
    question:
      'What data structure lets you quickly find and remove the largest item, then insert a new one?',
    hint: "Python's built-in module only gives a min-style container. How can you make it behave like a max-style container? What do you do with the two largest values once you have them?",
    bigHint:
      'Store every weight as a negative number so the smallest negative is the largest original. After popping the two largest, if they are not equal, push the negative of their remaining value back into the container. What is the final answer when the structure is empty or has one item? Why do you need to negate it again?',
  },
  'kth-largest-element-in-a-stream': {
    example: 'k = 3, nums = [4, 5, 8, 2], add(3) → 4, add(5) → 5',
    statement:
      'You are given a number k and a starting list of numbers. Build a class that can receive new numbers one by one and, after each addition, return the k-th largest number seen so far.',
    idea: 'Keep only the k largest numbers in a structure where the smallest of those k is at the top. When a new number arrives, add it to that structure. If it grew past k, remove the smallest element. The top of the structure is always the k-th largest.',
    complexity: 'O(n log k)',
    mistakes: [
      'Keeping all numbers in a max-structure and searching for the k-th each time, which is slower',
      'Using a sorted list and inserting in order, which is O(n) per addition',
      'Forgetting to remove the extra element after pushing, so the structure grows unbounded',
    ],
    giveaways: ['min-heap', 'k largest', 'top of heap'],
    question:
      'If you only need the k-th largest, why store every single number?',
    hint: 'A structure can quickly give you the smallest or largest element. Which one helps you keep track of the top k?',
    bigHint:
      'Store the k biggest values. When a new value comes in, compare it to the smallest of those k. If it belongs, swap it in and drop the smallest. How do you keep that smallest at the top? What data structure does that naturally?',
  },
  'top-k-frequent-elements': {
    args: '[1, 1, 1, 2, 2, 3], 2',
    example: 'nums = [1, 1, 1, 2, 2, 3], k = 2 → [1, 2]',
    statement:
      'You are given a list of numbers and a number k. Find the k numbers that appear most often in the list. Return them in any order.',
    idea: 'Count how many times each number appears. Then take the k numbers with the highest counts.',
    complexity: 'O(n log k)',
    mistakes: [
      'Sorting all unique numbers by count, which is O(n log n)',
      'Using a max-heap for all elements, which uses O(n) extra space',
      'Forgetting to handle the case where k equals the number of unique elements',
    ],
    giveaways: ['Counter', 'most_common', 'heap'],
    question:
      'If you only need the top k items, do you really need to know the exact rank of every single number?',
    hint: 'Can you keep only a small group of candidates while scanning the list?',
    bigHint:
      'Maintain a structure that holds the k most common items seen so far. When a new number appears, compare its count to the smallest count in that group and replace if needed. What structure lets you quickly remove the least frequent? What structure lets you quickly add a new candidate?',
  },
  'k-closest-points-to-origin': {
    args: '[[1, 3], [-2, 2]], 1',
    example: 'points = [[1, 3], [-2, 2]], K = 1 → [[-2, 2]]',
    statement:
      'You are given a list of points on a grid, each as a pair of coordinates. You need to return the K points that are closest to the origin. If two points are equally close, either order is fine.',
    idea: 'Put every point into a structure that keeps the smallest distance on top. Then remove the smallest entry K times and return those points. Since the structure always exposes the closest point first, each removal gives the next closest point.',
    complexity: 'O(n log n)',
    mistakes: [
      'Pushing all points into a max-structure of size K and then discarding the farthest, which is harder to code and slower for large K.',
      'Using the actual square root of the distance as the key, which is slower and needs floating point math.',
      'Sorting the entire list by distance and then slicing the first K, which works but uses extra memory and time compared to the structure.',
    ],
    giveaways: ['min-heap', 'priority queue', 'squared distance'],
    question:
      'If you only need the K smallest items, do you really need to arrange everything from smallest to largest?',
    hint: 'A structure can keep the smallest item on top. How can you use that to grab the K closest points without arranging the whole list?',
    bigHint:
      "Build a collection where each entry stores the point's distance from the origin. Then remove the smallest entry K times. What should the collection order by, and what do you return after those removals?",
  },
  'task-scheduler': {
    args: '["A", "A", "A", "B", "B", "B"], 2',
    example: 'tasks = ["A", "A", "A", "B", "B", "B"], n = 2 → 8',
    statement:
      'You get a list of tasks and a gap. Each task type must wait at least that many other tasks before it can run again. Return the total number of time slots, including empty slots, needed to finish all tasks.',
    idea: 'Count how many times each task type appears. The type with the highest count sets the main pattern. Between two runs of that type there must be at least n other slots. If there are not enough other tasks to fill those slots, you must add idle slots. The total length is the original number of tasks plus any extra idle slots.',
    complexity: 'O(k)',
    mistakes: [
      'Forgetting to add idle slots when the most common task cannot be spaced out enough',
      'Using the total number of tasks instead of the count of the top task to build the pattern',
      'Counting idle slots as the full gap between every pair of same tasks without checking if other tasks can fill them',
    ],
    giveaways: [
      'frequency count',
      'top task',
      'idle slots',
      'cooling period',
      'set',
    ],
    question:
      'If one task type appears much more than the others, what happens to the gaps between its runs?',
    hint: 'The task that appears the most creates the skeleton of the schedule. What does that skeleton look like, and what fills the gaps?',
    bigHint:
      'Build a frame with the task that appears the highest number of times at the corners. The spaces between corners must be at least n long. If other tasks are too few to fill those spaces, what must you add? How does that affect the total length?',
  },
  'reorganize-string': {
    args: '"aab"',
    example: 's = "aab" → "aba"',
    statement:
      'You are given a string made of letters. Rearrange the letters so that no two same letters sit next to each other. Return any valid arrangement, or an empty string if it is impossible.',
    idea: 'Count how many times each letter appears. Always pick the letter that still has the most copies left, but never use the same letter twice in a row. Keep the previously used letter aside, use the current most frequent one, then put the previous one back into the pool.',
    complexity: 'O(n log k)',
    mistakes: [
      'Placing the same letter back immediately, which creates adjacent duplicates',
      'Using a simple sort by frequency and building the result left to right without tracking the last placed letter',
      'Forgetting to check if the most frequent letter appears more than half the length plus one, which makes the task impossible',
    ],
    giveaways: ['heap', 'max frequency', 'previous letter'],
    question:
      'If one letter appears much more often than all others combined, can you ever separate them with different letters?',
    hint: 'You need to always choose the most remaining letter, but you must avoid repeating the one you just placed. What do you do with the letter you just placed while you pick the next one?',
    bigHint:
      'Store the letter you just placed in a temporary holding area so you cannot pick it again right away. After you pick a new letter, put the held one back into the pool. What data structure lets you quickly get the letter with the largest remaining count?',
  },
  'find-k-pairs-with-smallest-sums': {
    args: '[1, 7, 11], [2, 4, 6], 3',
    example:
      'nums1 = [1, 7, 11], nums2 = [2, 4, 6], k = 3 → [[1, 2], [1, 4], [1, 6]]',
    statement:
      'You are given two lists of numbers. You need to return the k pairs with the smallest sums, where each pair uses one number from each list.',
    idea: 'Put the smallest possible pair from each element in nums1 into a min-heap keyed by sum. Repeatedly pop the smallest sum, add the pair to the answer, and push the next pair from the same nums1 element with the next nums2 element.',
    complexity: 'O(k log k)',
    mistakes: [
      'Pushing all possible pairs into the heap at once, which is too slow and memory-heavy',
      'Using a max-heap instead of a min-heap, which gives the largest sums',
      'Forgetting to check if j + 1 is inside nums2 before pushing, which causes an index error',
    ],
    giveaways: [
      'min-heap',
      'priority queue',
      'push and pop',
      'next index',
      'heap',
    ],
    question:
      'If you already know the smallest pair using nums1[i] and nums2[0], what is the next smallest pair that can come from the same nums1[i]?',
    hint: 'Start with the first element of nums2 for every starting element in nums1. Which data structure keeps the smallest sum at the top?',
    bigHint:
      'For each nums1[i], the pairs grow as you move right in nums2. How can you keep track of the smallest next pair across all starting nums1 values without checking every combination? Which structure lets you always grab the smallest sum next? Which two indices change when you take a pair out?',
  },
  'find-median-from-data-stream': {
    example:
      'addNum(1), addNum(2), findMedian() → 1.5, addNum(3), findMedian() → 2',
    statement:
      'You keep receiving numbers one by one. After each new number, you need to know the middle value of all numbers seen so far. If there are two middle values, return their average.',
    idea: 'Keep two groups. One group holds the smaller half of the numbers in a max-heap, and the other group holds the larger half in a min-heap. Keep the sizes of the two groups within one of each other. The median is the top of the larger group, or the average of both tops when sizes are equal.',
    complexity: 'O(log n) per add and O(1) for find',
    mistakes: [
      'Using a single sorted list and inserting in the middle each time, which is O(n) per add',
      'Forgetting to rebalance the two heaps after every insertion, causing wrong median',
      'Mixing up which heap stores the smaller half and which stores the larger half',
    ],
    giveaways: ['max-heap', 'min-heap', 'two heaps', 'rebalance', 'heap'],
    question:
      'If you only know the largest number in the lower half and the smallest number in the upper half, can you figure out the middle without seeing all numbers again?',
    hint: 'Think about how you can split all numbers into a lower part and an upper part. What structure lets you grab the largest of the lower part quickly?',
    bigHint:
      'Maintain two groups that together hold every number. Keep the lower group as large or one more than the upper group. After adding a number, move one element between groups if needed so the sizes stay within one of each other. How would you get the middle from the two group tops?',
  },
  'merge-k-sorted-lists': {
    args: '[linked([1, 4]), linked([2, 3])]',
    example: 'lists = [[1, 4], [2, 3]] → [1, 2, 3, 4]',
    statement:
      'You are given several linked lists that are already sorted. Combine them into one sorted linked list and return it. The input is a list of list heads.',
    idea: 'Put the first node of each list into a min-heap keyed by value. Repeatedly take the smallest, attach it to the result, and push its next node into the heap if it exists. This keeps the smallest remaining node always on top.',
    complexity: 'O(N log k)',
    mistakes: [
      'Merging two lists at a time in a loop, which gives O(N k) time',
      'Building a flat list of all values and sorting it, which loses the linked list structure',
      'Forgetting to push the next node after popping, so the heap runs out too early',
    ],
    giveaways: ['heap', 'min-heap', 'priority queue'],
    question:
      'If you always need the smallest remaining value, where should you keep track of the current heads of all lists?',
    hint: 'A structure that always gives the smallest item first can help. What extra information do you need to store alongside each value so you can find the next node later?',
    bigHint:
      'Start by putting the first node from each list into a structure that orders by value. After you remove the smallest, what is the next node you should put back in, and why does that keep the next smallest ready?',
  },
  'ransom-note': {
    args: "'aa', 'aab'",
    example: "ransomNote = 'aa', magazine = 'aab' → True",
    statement:
      'You are given two strings, one is the note you want to write and the other is the letters available. Return True if you can build the note using the letters from the magazine, using each letter at most once.',
    idea: 'Count how many times each letter appears in the magazine. Then walk through the note and subtract one for each letter you use. If any letter count drops to negative, return False. Otherwise return True after the whole note.',
    complexity: 'O(n + m)',
    mistakes: [
      'Sorting both strings and then matching, which is slower and uses extra space',
      'Counting only the note and ignoring the magazine limits',
      'Forgetting to check that the count does not go below zero',
    ],
    giveaways: ['Counter', 'count letters', 'frequency map'],
    question:
      'What happens if the note asks for more of a letter than the magazine actually has?',
    hint: 'Think about how many times each letter appears in the magazine before you start using them.',
    bigHint:
      'Store the available letters in a map from letter to count, then reduce the count as you use each letter from the note. What should you do if a count becomes negative?',
  },
  'isomorphic-strings': {
    args: '"egg", "add"',
    example: 's = "egg", t = "add" → True',
    statement:
      'You are given two strings of the same length. Each character in the first string must map to exactly one character in the second string, and the mapping must be consistent in both directions. Return true if such a mapping exists.',
    idea: 'Build two dictionaries. One records which character from the first string maps to which from the second. The other records the reverse. While scanning both strings together, if any recorded mapping conflicts with the current pair, return false. If the scan finishes without conflict, return true.',
    complexity: 'O(n)',
    mistakes: [
      'Using only one dictionary and missing the reverse conflict case',
      'Assuming the strings are identical when they are not',
      'Forgetting to check that the lengths match first',
    ],
    giveaways: ['two maps', 'bidirectional', 'dictionary'],
    question:
      'If the first string has two different letters that both map to the same letter in the second string, is the mapping still valid?',
    hint: 'A single character in the first string should never point to two different characters in the second. What extra check do you need to be sure the second string does not also point back to two different characters?',
    bigHint:
      'Think about what happens if two different characters from the first string both map to the same character in the second string. You need to track both directions to catch this. What two pieces of information must you store while scanning the strings together? How do you know when to stop early and return false?',
  },
  'encode-and-decode-strings': {
    example: "strs = ['Hello', 'World'] → ['Hello', 'World']",
    statement:
      'You get a list of strings. You must turn it into one string, and later turn it back into the exact original list.',
    idea: 'Write the length of each string, then a hash symbol, then the string itself. When reading back, read the length up to the hash, then read that many characters as the next string, and repeat.',
    complexity: 'O(n)',
    mistakes: [
      'Using a plain separator like comma, which breaks when a string itself contains that character',
      'Forgetting to move the pointer past the string after reading it, causing overlap',
      'Parsing the length incorrectly when it has more than one digit',
    ],
    giveaways: ['length prefix', 'delimiter', 'length#string', 'hash'],
    question:
      "If one of your strings is 'a#b', how can you still tell where it starts and ends?",
    hint: 'You need extra information beyond just the characters themselves. What single extra piece of data can you store before each string to mark its size?',
    bigHint:
      'Store a number right before each block of text. When decoding, read that number first, then jump exactly that many characters ahead. How do you know where the number ends and the text begins?',
  },
  'insert-delete-getrandom-o1': {
    example:
      'insert(1) → True, insert(2) → True, remove(1) → True, getRandom() → 2',
    statement:
      'You need a data structure that supports adding a value, removing a value, and picking a random value from the current items. Each operation should be fast.',
    idea: 'Keep a list for the items so you can pick a random one by index. Keep a map from value to its index in that list. When removing, swap the item with the last one and update the map, so the list stays compact and removal stays O(1).',
    complexity: 'O(1)',
    mistakes: [
      'Removing by shifting all later items, which makes remove O(n)',
      "Forgetting to update the swapped item's index in the map, causing wrong positions",
      'Using a set and then converting to a list for random, which makes random O(n)',
    ],
    giveaways: ['list and map', 'swap with last', 'index mapping'],
    question:
      'If you need to remove something from the middle of a list in constant time, what can you do with the last element?',
    hint: 'Think about how to keep the list compact without moving many items. What extra information do you need to find a value quickly?',
    bigHint:
      'Store values in a list for fast random access. To remove fast, move the last value into the gap. What must you also update so the lookup stays correct after the swap?',
  },
  'find-all-anagrams-in-a-string': {
    args: '"cbaebabacd", "abc"',
    example: 's = "cbaebabacd", p = "abc" → [0, 6]',
    statement:
      "You are given a longer string and a shorter pattern. Return every starting index in the longer string where a substring of the same length as the pattern is a rearrangement of the pattern's letters.",
    idea: 'Count the letters of the pattern. Slide a window of that length over the longer string, keeping a running count of the current window. At each step, add the new right letter and remove the left letter. If the window count matches the pattern count, record the start index.',
    complexity: 'O(n)',
    mistakes: [
      'Re-counting the whole window from scratch at every position, which makes it O(n * m)',
      'Forgetting to remove the left letter when the window moves forward',
      "Comparing the two lists with 'is' instead of '=='",
    ],
    giveaways: ['sliding window', 'frequency count', 'hashmap'],
    question:
      'If you already know the letter counts for one window, what can you do when the window shifts by one instead of starting over?',
    hint: 'Keep a running tally. When the window moves one step to the right, which two letters change inside it?',
    bigHint:
      'Fix the window size to the length of the pattern. Start by counting the first window fully. Then each step only touches the new rightmost character and the old leftmost character. What two operations do you perform on your tally, and when do you check for a match?',
  },
  'valid-sudoku': {
    example: 'a 9 × 9 board with two 5s in the first row → False',
    statement:
      'You get a 9 by 9 grid with digits and dots. Check that no digit repeats in any horizontal line, any vertical line, and any 3 by 3 box. Return True if the grid is valid, else False.',
    idea: 'Keep three lists of sets, one for each horizontal line, one for each vertical line, and one for each 3 by 3 box. Scan every cell. For each digit, check if it is already in the matching line set, vertical set, or box set. If yes, return False. Otherwise add it. If you finish without a clash, return True.',
    complexity: 'O(1)',
    mistakes: [
      'Only checking horizontal and vertical lines and forgetting the 3 by 3 boxes',
      'Building the full 9 by 9 grid of sets before scanning, which uses too much memory',
      'Using a single set for the whole board and only checking overall uniqueness, which misses line clashes',
    ],
    giveaways: ['set'],
    question:
      'If a digit appears twice in the same horizontal line, does the small square check alone catch it?',
    hint: 'You need to remember what you have seen in each horizontal line, each vertical line, and each small square. How can you store those memories so you can check quickly?',
    bigHint:
      'A 3 by 3 box can be named by its top-left corner coordinates. Can you turn the two grid indices into one box index from 0 to 8? Once you have that, what three containers do you need to fill while scanning the grid?',
  },
  'contiguous-array': {
    args: '[0, 1, 0, 1]',
    example: 'nums = [0, 1, 0, 1] → 4',
    statement:
      'You get a list of zeros and ones. Find the longest part where the count of zeros and ones is the same. Return its length, or 0 if none exists.',
    idea: 'Treat 0 as -1 and 1 as +1, so equal counts mean the running total is the same at two points. Store the first index where each total occurs. When the same total appears again, the distance between those indices is a valid window. Track the largest such distance.',
    complexity: 'O(n)',
    mistakes: [
      'Scanning all pairs of start and end to count zeros and ones inside, which is O(n^2)',
      'Forgetting to record the first occurrence of each running total, so later repeats are not compared',
      'Using a plain dictionary without initializing balance 0 at index -1, which misses windows starting at 0',
    ],
    giveaways: ['running total', 'first occurrence', 'balance', 'prefix sum'],
    question:
      'If two prefixes of the array have the same number of 1s and 0s, what does the slice between them contain?',
    hint: 'Map each 0 to -1 so that equal counts become equal sums. What value should you remember at the very start before the loop begins?',
    bigHint:
      'When the same running sum appears twice, the slice between those two points has equal 0s and 1s. Keep a map from each running sum to the earliest index where it was seen. How do you update the answer when you see a running sum that is already in the map?',
  },
  'brick-wall': {
    args: '[[1, 2, 2, 1], [3, 1, 2], [1, 3, 2], [2, 4], [3, 1, 2], [1, 3, 2], [1, 1, 2, 2, 1]]',
    example:
      'wall = [[1, 2, 2, 1], [3, 1, 2], [1, 3, 2], [2, 4], [3, 1, 2], [1, 3, 2], [1, 1, 2, 2, 1]] → 2',
    statement:
      'You are given a list of rows, where each row is a list of brick lengths. A vertical line drawn across the wall crosses a brick if it passes through the middle of a brick. Find the position where the line crosses the fewest bricks. Return that minimum count.',
    idea: 'For every row except the last brick, keep a running sum of lengths. Each running sum marks a vertical edge between two bricks. Count how many rows share each edge with a hash map. The row count minus the highest edge count gives the fewest bricks crossed.',
    complexity: 'O(n*m)',
    mistakes: [
      'Counting the very end of each row, which is the wall edge and not a brick edge',
      'Returning the highest edge count instead of the row count minus that count',
      'Using a nested loop without a running sum, which is slower and harder to read',
    ],
    giveaways: ['hash map', 'running sum', 'edge count', 'hash'],
    question:
      'If you draw a line exactly at a boundary between two bricks in one row, what happens in that same row?',
    hint: 'You only need to look at gaps between bricks, not the bricks themselves. What running total tells you where each gap is?',
    bigHint:
      'A gap in one row is a vertical line that does not cross a brick in that row. If you count how many rows share the same gap, what does the biggest count mean? How do you turn that into the answer?',
  },
  'max-points-on-a-line': {
    args: '[[1, 1], [2, 2], [3, 3]]',
    example: 'points = [[1, 1], [2, 2], [3, 3]] → 3',
    statement:
      'You are given a list of points on a 2D plane. Find the largest number of points that all lie on a single straight line.',
    idea: 'For each point, count how many other points share the same slope from it by storing slope as a key in a dictionary. The largest group of matching slopes plus the base point gives the line count. Handle duplicate points separately.',
    complexity: 'O(n^2)',
    mistakes: [
      'Using integer division for slope which loses precision for vertical lines',
      'Forgetting to add the base point count when computing the largest group',
      'Not handling duplicate points separately, causing wrong counts',
    ],
    giveaways: [
      'slope dictionary',
      'same point count',
      'duplicate handling',
      'dictionary',
    ],
    question:
      'If two points are exactly the same, what slope do they have with respect to a third point?',
    hint: 'A line is defined by its direction from one point to another. How can you group points by that direction?',
    bigHint:
      'Pick one point and measure the direction to every other point. If many share the same direction, they are on the same line through the first point. How do you store these directions efficiently? How do you count the base point itself? What about points that sit exactly on top of the first point? How do you combine the duplicate count with the biggest slope group? What is the final answer for each starting point?',
  },
  'longest-duplicate-substring': {
    args: "'banana'",
    example: "s = 'banana' → 'ana'",
    statement:
      'You are given a string. Find the longest piece that appears at least twice in the string. Return that piece. If there is no duplicate piece, return an empty string.',
    idea: 'Use binary search on the length of the substring. For each length, roll a numeric value over the string to find two equal pieces quickly. If a duplicate of that length exists, try a longer one; otherwise try shorter.',
    complexity: 'O(n log n)',
    mistakes: [
      'Storing every substring in a set, which uses too much memory and time',
      'Skipping the actual string comparison after a hash match, causing false positives from collisions',
      'Searching lengths from longest to shortest without binary search, which wastes time',
    ],
    giveaways: ['rolling value', 'double value', 'Rabin-Karp', 'binary search'],
    question:
      'How can you avoid re-reading the same long piece over and over when you move one character forward?',
    hint: 'Keep a running value that you update with one multiplication and one subtraction when the window slides. Can you keep it modulo a large number?',
    bigHint:
      'For a fixed length, you can find any duplicate in linear time by storing numeric values in a map. Then search over lengths with a divide-and-conquer strategy on the answer. What two lengths should you keep as bounds when searching? What does the check function return when it finds a match? What does it return when it does not?',
  },
  'number-of-1-bits': {
    args: '11',
    example: 'n = 11 → 3',
    statement:
      'You are given a non-negative integer. Return how many bits are set to 1 in its binary form.',
    idea: 'Repeatedly remove the lowest set bit using n &= n - 1. Each removal means one more 1-bit. Stop when n becomes 0 and return the count.',
    complexity: 'O(k) where k is the number of 1 bits',
    mistakes: [
      "Counting bits by converting to a binary string and counting '1' characters, which is slower and uses extra memory",
      'Shifting bits one by one and checking the last bit with n & 1, which takes O(log n) time',
      "Using recursion without a base case, which can hit Python's recursion limit",
    ],
    giveaways: ['n & (n - 1)'],
    question:
      'What happens to the lowest set bit when you subtract 1 from the number?',
    hint: 'Subtracting 1 flips the lowest 1 to 0 and turns all lower bits to 1. How can that help you drop one 1 at a time?',
    bigHint:
      'Each time you clear one 1-bit, the number gets smaller. What operation clears the lowest 1-bit and leaves the rest unchanged? How do you know when you are done?',
  },
  'counting-bits': {
    args: '5',
    example: 'n = 5 → [0, 1, 1, 2, 1, 2]',
    statement:
      'You are given a whole number n. Return a list where the value at each index i is the number of 1 bits in the binary form of i.',
    idea: 'Build the list step by step. For each i, the number of 1 bits equals the number of 1 bits in i right-shifted by one, plus the least significant bit of i.',
    complexity: 'O(n)',
    mistakes: [
      "Recomputing the count from scratch for every i using bin(i).count('1'), which is slower",
      'Forgetting to include 0 in the result list',
      'Using i >> 1 on a negative number, which does not behave as expected',
    ],
    giveaways: ['dynamic programming', 'i >> 1', 'i & 1'],
    question:
      'How can the count for i reuse the work already done for a smaller number?',
    hint: 'Think about what happens to the binary form when you shift right by one. Does the new least significant bit add anything?',
    bigHint:
      'The count for i is the count for i divided by two, plus whether i is odd. Can you fill the list in increasing order using that relation? What is the base case?',
  },
  'missing-number': {
    args: '[3, 0, 1]',
    example: 'nums = [3, 0, 1] → 2',
    statement:
      'You get a list of n different numbers from 0 to n. One number is missing. Return the missing number.',
    idea: 'Add up all numbers from 0 to n using the formula n times n plus 1 divided by 2. Then subtract the sum of the given list. The difference is the missing number.',
    complexity: 'O(n)',
    mistakes: [
      'Using a set to find the missing number, which uses extra space',
      'Sorting the list first and then scanning for a gap, which takes extra time',
      'Trying to XOR all numbers with the indices and forgetting to include n in the XOR',
    ],
    giveaways: ['sum', 'formula', 'expected total'],
    question:
      'If you know what the total should be without looking at the list, what do you get by comparing it to the actual total?',
    hint: 'Think about the total of all numbers from 0 up to n. Can you compute that without adding them one by one?',
    bigHint:
      'The missing value is what is missing from the full range. If you compute the full range total and subtract the given list total, what remains? How can you get the full range total in one step?',
  },
  'reverse-bits': {
    args: '43261596',
    example: 'n = 43261596 → 964176192',
    statement:
      'You are given a 32-bit unsigned integer. Reverse the order of all 32 bits and return the resulting integer.',
    idea: 'Process the input 32 times. In each step, take the lowest bit of the input, append it to the result on the left, and shift the input right by one. After 32 steps, the result holds the reversed bits.',
    complexity: 'O(32)',
    mistakes: [
      'Shifting the result left by more than one bit at a time, which loses bits',
      'Forgetting to mask the input with 1 before shifting, which reads garbage bits',
      'Using a fixed 16-bit loop instead of 32, which gives a wrong length output',
    ],
    giveaways: ['mask'],
    question:
      'What happens to the bits you have already placed if you do not move the current result one place to the left before adding the new bit?',
    hint: 'Each new bit should go to the rightmost empty spot. How do you move the current result one place to the left to make room?',
    bigHint:
      'You need to look at one bit at a time from the original number. After taking that bit, what should you do to the original number to see the next bit? And how do you build the answer bit by bit? Can you see why 32 steps are enough?',
  },
  'sum-of-two-integers': {
    args: '3, 2',
    example: 'a = 3, b = 2 → 5',
    statement:
      'You are given two integers. Return their sum without using the + or - operators.',
    idea: 'Use bitwise XOR for the sum without carry and bitwise AND with left shift for the carry. Repeat until there is no carry left, masking to 32 bits to handle negatives.',
    complexity: 'O(log max(a, b))',
    mistakes: [
      'Forgetting to mask intermediate results, which lets Python integers grow forever',
      'Using only XOR and ignoring the carry, so the result is wrong',
      'Forgetting to convert the final 32-bit result back to a signed Python int',
    ],
    giveaways: ['XOR', 'mask'],
    question:
      'What happens to the bits when two 1s are added in the same position?',
    hint: 'Think about how addition works bit by bit. What operation gives the sum of two bits without the extra bit?',
    bigHint:
      'First find the sum without the extra bit, then find where that extra bit goes, and repeat until there is no extra bit left. How do you combine these two pieces each step? What limits the number of steps?',
  },
  'bitwise-and-of-numbers-range': {
    args: '5, 7',
    example: 'left = 5, right = 7 → 4',
    statement:
      'You are given two whole numbers with left less than or equal to right. Return the bitwise AND of every whole number from left to right, inclusive. The result is the same as AND-ing all numbers in that range together.',
    idea: 'When you right-shift both numbers until they become equal, you are finding the common prefix of their binary forms. The differing lower bits will always become zero after an AND across the range, so the answer is that common prefix shifted back left by the number of shifts.',
    complexity: 'O(log(right))',
    mistakes: [
      'Shifting only one number and leaving the other unchanged, which gives a wrong prefix',
      'Forgetting to shift the common prefix back left by the number of shifts, which yields a much smaller value',
      'Using a loop that ANDs every number from left to right, which is too slow for large ranges',
    ],
    giveaways: ['right-shift', 'common prefix', 'shift back'],
    question:
      'What happens to the lower bits when a range covers more than one number?',
    hint: 'Look at the binary form of the start and end. Which bits are guaranteed to stay the same across the whole range? What happens to the bits that change? Can you find a fast way to keep only the stable bits?',
    bigHint:
      'Keep shifting both numbers right until they match. That matching value holds the stable higher bits. How many times did you shift, and how do you put those bits back where they belong? Do you need to check every number in between?',
  },
  'single-number-ii': {
    args: '[2, 2, 2, 3]',
    example: 'nums = [2, 2, 2, 3] → 3',
    statement:
      'You are given a list where every number appears three times except one number that appears only once. Return that single number.',
    idea: 'Track two bit masks, ones and twos. When a bit is seen once, it goes into ones. When it is seen twice, it moves to twos. When it is seen a third time, it is cleared from both. After all numbers, ones holds the answer.',
    complexity: 'O(n)',
    mistakes: [
      'Using a dictionary to count frequencies, which uses extra space',
      'Using XOR alone, which only works when every other number appears twice',
      'Forgetting to clear bits that have appeared three times, so bits stay stuck in ones or twos',
    ],
    giveaways: ['bit mask', 'clear bits', '3 times'],
    question:
      'If a bit is set in both masks after processing a number, what does that mean about how many times you have seen that bit so far?',
    hint: 'Think about what happens to a single bit across three identical numbers. How can you use two masks to know when a bit has been seen once, twice, or three times?',
    bigHint:
      'You need two masks because one mask cannot tell the difference between once and twice. After each number, remove any bit that is present in both masks, since that means it has reached three appearances. What two masks would you update first, and then how would you clean them?',
  },
  'divide-two-integers': {
    args: '10, 3',
    example: 'dividend = 10, divisor = 3 → 3',
    statement:
      'You are given two integers. Return the whole number result of dividing the first by the second, without using multiplication, division, or modulo. The answer is cut off towards zero and must stay inside the 32-bit signed range.',
    idea: 'Use the absolute values and figure out the sign separately. Repeatedly subtract the biggest shifted copy of the divisor that still fits into the remaining dividend, doubling the shift each time to speed up. Add the matching power of two to the quotient. Finally apply the sign and clamp to 32-bit limits.',
    complexity: 'O(log n)',
    mistakes: [
      'Subtracting the divisor one by one, which is too slow',
      'Forgetting to handle the sign and applying it too early',
      'Forgetting to clamp the final result to the 32-bit range',
    ],
    giveaways: ['bit shift', 'left shift', 'right shift'],
    question:
      'How can you subtract many copies of the divisor at once instead of just one?',
    hint: 'Think about doubling the divisor by shifting it left. How many times can you shift before it exceeds what is left?',
    bigHint:
      "Start with the absolute values and the sign. For the remaining dividend, find the largest shift where the shifted divisor still fits, subtract it, and add that shift's power of two to the answer. Repeat until the remainder is smaller than the divisor. How do you update the remaining dividend and the answer after each step? Does the loop stop when the remaining value is less than the divisor?",
  },
  'gray-code': {
    args: '2',
    example: 'n = 2 → [0, 1, 3, 2]',
    statement:
      'You are given a number n. You need to return a list of all numbers from 0 to 2^n - 1, arranged so that every two neighbors differ in exactly one bit, and the last and first also differ in one bit.',
    idea: 'Start with [0]. For each new bit position, copy the current list and add 2^(i-1) to each copied value, then append this new block after the original. This mirrors the list and flips the new bit, keeping the one-bit difference property.',
    complexity: 'O(2^n)',
    mistakes: [
      'Building the list by trying every permutation, which is way too slow',
      'Using a simple loop that only flips the last bit, which breaks the one-bit rule for longer lists',
      'Forgetting to flip the order of the second half, which causes two identical numbers next to each other',
    ],
    giveaways: ['mirror', 'flip bit', 'symmetric'],
    question:
      'If you already have a correct list for n-1, how can you use it to build the list for n without checking every pair of neighbors?',
    hint: 'Think about what happens when you add a new highest bit to every number in the existing list. How can you arrange the second half so the join still differs by one bit?',
    bigHint:
      'Take the list for n-1 and create a second copy where you add 2^(n-1) to each element. Place this copy after the original in the opposite order. Does the join between the original end and the reversed start still differ by one bit? What about inside each half?',
  },
  'maximum-xor-of-two-numbers-in-an-array': {
    args: '[3, 10, 5, 25, 2, 8]',
    example: 'nums = [3, 10, 5, 25, 2, 8] → 28',
    statement:
      'You are given a list of non-negative integers. Pick any two different numbers and compute the bitwise XOR of them. Return the largest possible result.',
    idea: 'Build the answer bit by bit from the highest bit to the lowest. For each bit, keep only the lower bits of every number. Check whether two numbers exist whose lower bits differ exactly at this bit. If yes, keep this bit in the answer and continue; otherwise, leave it out. Use a collection of these lower-bit values to test quickly.',
    complexity: 'O(n log C)',
    mistakes: [
      'Trying every pair of numbers and computing their XOR, which is O(n^2)',
      'Building the answer from the lowest bit upward, which needs to re-check earlier bits',
      'Using a plain list instead of a hash-based collection for the prefixes, which makes the lookup slow',
    ],
    giveaways: ['mask', 'prefix', 'hash'],
    question:
      'If you know the highest bit of the answer, what does that tell you about the two numbers that produce it?',
    hint: 'Can you decide whether a certain bit belongs in the answer without looking at the other bits yet? How would you test that using the numbers you have?',
    bigHint:
      'Start from the most significant bit and try to set it in the answer. For each bit, form a smaller version of every number by keeping only the bits up to that point. If two of these smaller versions differ at the current bit, you can keep it. How do you store these smaller versions to check for a pair quickly?',
  },
  'minimum-one-bit-operations-to-make-integers-zero': {
    args: '3',
    example: 'n = 3 → 2',
    statement:
      'You are given a non-negative integer. You need to find the minimum number of one-bit operations to make it zero.',
    idea: 'The answer follows a pattern where each bit flips in a Gray code-like sequence. Compute the highest power of two less than or equal to n and apply a recurrence that mirrors the Gray code transformation.',
    complexity: 'O(1)',
    mistakes: [
      'Assuming a simple bit-count or popcount gives the answer',
      'Trying to simulate the operation step by step without recognizing the pattern',
      'Using a greedy approach on individual bits without the overall structure',
    ],
    giveaways: ['Gray code', 'recursive pattern', 'highest power of two'],
    question:
      'If you write out the answers for small numbers, what repeating shape do you notice in the binary form?',
    hint: 'Look at how the bits change when you move from one number to the next. Does the pattern resemble a known binary sequence?',
    bigHint:
      'The answer for n can be built from the answer for the largest power of two below it, then flipping a bit and shifting. How would you express that with bitwise operations? Does the answer for 3 come from the answer for 1 in a simple way?',
  },
  'merge-sorted-array': {
    args: '[1, 2, 3, 0, 0, 0], 3, [2, 5, 6], 3',
    example:
      'nums1 = [1, 2, 3, 0, 0, 0], m = 3, nums2 = [2, 5, 6], n = 3 → [1, 2, 2, 3, 5, 6]',
    statement:
      'You are given two lists of numbers that are already sorted. The first list has enough empty space at the end to hold all items from the second list. Merge the second list into the first so that the whole thing stays sorted. Do this without using extra space for another list.',
    idea: 'Start from the back of both lists and the back of the first list. Copy the larger value into the last free slot, then move the pointers left. When the second list still has items left, copy them over.',
    complexity: 'O(m + n)',
    mistakes: [
      'Copying from the front, which overwrites values from nums1 before they are used',
      'Using extra space to build a new list and then copying it back',
      'Forgetting to copy the remaining items from nums2 after the first loop',
    ],
    giveaways: [
      'merge from the back',
      'two pointers from the end',
      'in-place from the end',
    ],
    question:
      'If you copy from the front of nums1, what happens to the numbers that are still needed later?',
    hint: 'Think about which direction lets you write without destroying data you still need.',
    bigHint:
      'Place three pointers at the last real element of nums1, the last element of nums2, and the last empty slot of nums1. Compare and write backwards. What happens when one list runs out? How do you finish?',
  },
  'sort-array-by-parity': {
    args: '[3, 1, 2, 4]',
    example: 'nums = [3, 1, 2, 4] → [2, 4, 1, 3]',
    statement:
      'You are given a list of numbers. Put all the even numbers before all the odd numbers. The order inside each group does not matter.',
    idea: 'Keep one pointer at the start and one at the end. Advance the start pointer until it points to an odd number, and retreat the end pointer until it points to an even number. Then exchange the two values, and continue until the pointers meet.',
    complexity: 'O(n)',
    mistakes: [
      'Moving both pointers inward before checking parity, which can skip a valid exchange',
      'Using a second list to collect evens and odds, which uses extra space',
      'Swapping every adjacent pair without checking, which may break the even-first rule',
    ],
    giveaways: ['two pointers', 'exchange', 'even first', 'odd last'],
    question:
      'If the number at the start is already even, what should happen to that pointer before you look further?',
    hint: 'You only need to move a pointer when it is pointing to the wrong kind of number. What is the wrong kind at the start, and what is the wrong kind at the end?',
    bigHint:
      'When the start pointer lands on an odd number and the end pointer lands on an even number, those two are in the wrong places. How can you fix both at once with a single operation, and then continue from there?',
  },
  'squares-of-a-sorted-array': {
    args: '[-4, -1, 0, 3, 10]',
    example: 'nums = [-4, -1, 0, 3, 10] → [0, 1, 9, 16, 100]',
    statement:
      'You are given a list of numbers in increasing order, where some may be negative. Return a new list containing the square of each number, sorted in increasing order.',
    idea: 'The largest square must come from one of the two ends. Compare the squares of the leftmost and rightmost remaining numbers, place the larger one at the end of the result, and shrink the side you took from. Repeat until the whole result is filled.',
    complexity: 'O(n)',
    mistakes: [
      'Squaring every number first and then sorting the whole list, which takes O(n log n)',
      'Using a single pointer from the left and appending, which gives a wrong order when negatives are present',
      'Forgetting to fill the result array from the back, which leads to a reversed sorted array',
    ],
    giveaways: ['two ends', 'fill from back', 'largest square'],
    question:
      'If the list has both negative and positive numbers, where is the biggest square most likely to come from?',
    hint: 'Think about which numbers have the largest absolute value. Where do they sit in the original list?',
    bigHint:
      'The answer array needs to be in increasing order, but the biggest squares come from the extremes. How can you place the biggest square first without breaking the order of the rest?',
  },
  'sort-an-array': {
    args: '[5, 2, 3, 1]',
    example: 'nums = [5, 2, 3, 1] → [1, 2, 3, 5]',
    statement:
      'You are given a list of numbers. Return a new list with the same numbers arranged from smallest to largest. You may not use the built-in sort.',
    idea: 'Break the list into smaller pieces until each piece has at most one item. Then repeatedly combine two pieces by taking the smaller front item from each and appending it to a new list until one piece is empty, then append the rest of the other piece.',
    complexity: 'O(n log n)',
    mistakes: [
      'Using the built-in sort, which the task forbids',
      'Only checking pairs and swapping them without breaking the list into halves',
      'Forgetting to copy the remaining items when one half runs out during merge',
    ],
    giveaways: ['merge sort', 'halves', 'combine'],
    question:
      'If you break a list into two smaller lists, what must you do with them before you can join them back into one sorted list?',
    hint: 'Think about the smallest possible list that is already sorted. How can you build a sorted list from those tiny sorted pieces?',
    bigHint:
      'Take the whole list and break it into two parts. Sort each part by doing the same thing again. Once both parts are sorted, how do you put them together in order? What information do you need from each part to decide which item comes next?',
  },
  'insert-interval': {
    args: '[[1, 3], [6, 9]], [2, 5]',
    example:
      'intervals = [[1, 3], [6, 9]], new_interval = [2, 5] → [[1, 5], [6, 9]]',
    statement:
      'You are given a list of non-overlapping intervals sorted by start time, and a new interval to add. Return the list of intervals after inserting the new one and merging any overlapping ones.',
    idea: 'Walk through the list once. Copy intervals that end before the new one starts. Then merge all intervals that overlap with the new one by taking the smallest start and largest end. After that, copy the rest. This is one linear pass.',
    complexity: 'O(n)',
    mistakes: [
      'Forgetting to merge overlapping intervals and just inserting the new one',
      'Using the wrong comparison and missing intervals that touch at a boundary',
      'Modifying the original intervals list instead of building a new result list',
    ],
    giveaways: ['merge', 'one pass'],
    question:
      'If an existing interval ends exactly where the new interval begins, do they overlap or stay separate?',
    hint: 'Think about what happens when one interval ends at 3 and the new one starts at 3. Should they be joined into one range?',
    bigHint:
      'You can split the work into three parts: the ones before, the ones that touch or cross the new interval, and the ones after. What is the smallest start and largest end you need among the touching ones?',
  },
  'sort-colors': {
    args: '[2, 0, 2, 1, 1, 0]',
    example: 'nums = [2, 0, 2, 1, 1, 0] → [0, 0, 1, 1, 2, 2]',
    statement:
      'You are given a list that contains only 0s, 1s, and 2s. Rearrange the list so that all 0s come first, then all 1s, then all 2s. You must do this in place without using extra space.',
    idea: 'Use three pointers: one for the boundary of 0s, one for the current element, and one for the boundary of 2s. Move the current element to the correct side and shrink the unknown middle part.',
    complexity: 'O(n)',
    mistakes: [
      'Swapping the current element with the low pointer without moving low first, which can overwrite a 0 that was already placed',
      'Moving the mid pointer forward when the current element is 2, which can skip checking a new element brought from the high end',
      'Using a separate list or counting sort with extra space, which violates the in-place requirement',
    ],
    giveaways: ['three pointers', 'Dutch national flag', '0, 1, 2'],
    question:
      'If you know where the last 2 should go, what happens to the elements you swap out from the end?',
    hint: 'You can keep track of three regions: the 0s region, the unknown region, and the 2s region. How do you expand or shrink these regions when you see a 0, 1, or 2?',
    bigHint:
      'Start with the unknown region covering the whole array. When you see a 0, swap it to the front and grow the 0s region. When you see a 2, swap it to the back and shrink the unknown region from the right. What do you do with a 1?',
  },
  'largest-number': {
    args: '[3, 30, 34, 5, 9]',
    example: 'nums = [3, 30, 34, 5, 9] → 9534330',
    statement:
      'You are given a list of non-negative integers. Arrange them in an order that makes the biggest possible number when you put them together as digits, and return that number as a string.',
    idea: 'Turn every number into a string. Order them using a custom rule: for any two strings, place the one that makes a larger combined string first. Then join all strings in that order and return as an integer.',
    complexity: 'O(n log n)',
    mistakes: [
      'Sorting by the numeric value of each string, which puts 30 before 3',
      'Sorting by length, which puts longer strings first without checking combinations',
      'Joining the strings before sorting, which loses the digit order',
    ],
    giveaways: ['custom comparator', 'string concatenation', 'ordering rule'],
    question:
      'If you have 3 and 30, which one should come first to make the bigger number, and why?',
    hint: 'Try writing 3 and 30 next to each other in both orders and see which string is larger.',
    bigHint:
      'Compare two strings by looking at which order of putting them together gives a bigger string. Use this rule to arrange all strings, then join them. Can you write that comparison in code?',
  },
  'sort-characters-by-frequency': {
    args: "'abacabad'",
    example: "s = 'abacabad' → 'aaaabbcd'",
    statement:
      'You are given a string. Rearrange its letters so that the most frequent letter comes first, then the next frequent, and so on. If two letters appear the same number of times, the one that comes first alphabetically should come first.',
    idea: 'Count how many times each character appears. Then sort the characters by how often they appear, from high to low, and break ties by the character itself in normal order. Finally, build the result string by repeating each character its count times.',
    complexity: 'O(n log n)',
    mistakes: [
      'Sorting only by frequency and forgetting the tie-breaker, which gives wrong order for equal counts',
      'Building the string by concatenating in a loop instead of using join, which is slower',
      'Using a list of characters and sorting it directly, which mixes frequencies and loses grouping',
    ],
    giveaways: ['frequency count', 'sort by count', 'counter', 'tie-breaker'],
    question:
      'If two letters appear the same number of times, what decides which one should appear first?',
    hint: 'You need to look at how many times each letter appears before you can order them. What Python tool gives you that mapping?',
    bigHint:
      'Once you have the counts, you need to order the letters by how often they appear. After ordering, how do you turn each letter back into the string with the right number of copies? How do you handle the case where two letters have the same count?',
  },
  'h-index': {
    args: '[3, 0, 6, 1, 5]',
    example: 'citations = [3, 0, 6, 1, 5] → 3',
    statement:
      "You get a list of citation counts for a researcher's papers. Return the largest number h such that there are at least h papers with at least h citations each.",
    idea: 'Arrange the list from small to large. For each position i, the number of papers from i to the end is n - i. If the citation at i is at least that many, then h can be n - i. The first such position gives the largest h.',
    complexity: 'O(n log n)',
    mistakes: [
      'Not arranging first, which makes it hard to count how many papers meet a threshold',
      'Checking only the first paper instead of scanning all positions after arranging',
      'Returning the first i that satisfies instead of n - i, which gives the wrong count',
    ],
    giveaways: ['arranging', 'sorted order', 'count from the end'],
    question:
      'After the list is in order, how does the position you look at tell you how many papers are still to the right?',
    hint: 'Once the list is in order, what does the position tell you about how many papers are still to the right?',
    bigHint:
      'Arrange the list first. Then walk through it and for each spot check if the citation there is big enough for the number of papers from that spot to the end. What value do you return the moment you find such a spot? Why is that the largest possible h? Why do you return 0 if none work? Why does the position matter for the count?',
  },
  'reverse-pairs': {
    args: '[1, 3, 2, 3, 1]',
    example: 'nums = [1, 3, 2, 3, 1] → 2',
    statement:
      'Given an array of numbers, count how many pairs of indices (i, j) exist such that i is smaller than j and the first number is more than twice the second number. Return that count.',
    idea: 'Use divide and conquer. Split the array into two halves, count pairs inside each half, then count pairs where the first index is in the left half and the second index is in the right half. After counting, arrange the combined half in ascending order so the next level can use it. The cross pairs are found by moving a pointer through the right half while the left element is more than twice the right element.',
    complexity: 'O(n log n)',
    mistakes: [
      'Counting pairs by checking every i and j with two nested loops, which is O(n^2).',
      'Forgetting to arrange the halves after counting, which breaks the order needed for the next level.',
      'Using the wrong comparison direction, such as checking nums[i] < 2 * nums[j], which counts the wrong pairs.',
    ],
    giveaways: ['divide and conquer', 'merge sort', 'two pointers'],
    question:
      'When the left half is arranged in ascending order and the right half is also arranged in ascending order, what can you say about the relationship between any element in the left half and any element in the right half?',
    hint: 'If you know the left half is arranged and the right half is arranged, how can you find all pairs where the left value is more than twice the right value without checking every combination?',
    bigHint:
      'After you split the array and arrange both halves, you can walk through the right half with one pointer while keeping the left half fixed. What happens to that pointer when the left value is still more than twice the current right value, and when it is not? How does this help you count all valid cross pairs in one pass?',
  },
  'search-insert-position': {
    args: '[1, 3, 5, 6], 5',
    example: 'nums = [1, 3, 5, 6], target = 5 → 2',
    statement:
      'You get a sorted list of different numbers and a target value. Return the index where the target should be placed so the list stays sorted. If the target is already in the list, return its current index.',
    idea: 'Keep a left and a right end of the part that can still hold the target. Look at the middle. If it equals the target, return it. If it is smaller, move left to middle + 1. If it is larger, move right to middle - 1. When the loop ends, left is the correct spot.',
    complexity: 'O(log n)',
    mistakes: [
      'Moving an end to the middle instead of past it, which can loop forever',
      'Using left < right with an inclusive right end, which misses the last number',
      'Checking every number in turn, which takes O(n)',
    ],
    giveaways: ['left and right', 'low and high', 'middle', 'mid'],
    question:
      'The list is sorted. If you look at one number and it is too small, what do you learn about the numbers before it?',
    hint: 'One look can rule out half of the remaining numbers. Which position would you look at first, to rule out as many as possible?',
    bigHint:
      'Every look should throw away half of what is left. Which two positions would you keep to remember the part that is left, and how do they change after each look? Do you need to look at the very last position? Why or why not? What do you return when nothing is left to check? Does the left pointer still point to a valid spot? Why?',
  },
  'first-bad-version': {
    example: 'n = 5, first bad version = 4 → 4',
    statement:
      'You are given a total number of versions and a way to check if a version is bad. Find the first version that is bad. All versions after it are also bad.',
    idea: 'Treat the versions as a sorted list where bad versions are 1 and good versions are 0. Use binary search to narrow the range. When the middle is bad, the answer is at mid or before it, so move the right end to mid. When it is good, the answer is after mid, so move the left end to mid + 1. Stop when left equals right and return it.',
    complexity: 'O(log n)',
    mistakes: [
      'Calling isBadVersion on the same version twice in a loop without narrowing the search space',
      'Moving left to mid when the middle is bad, which can skip the first bad version',
      'Using left <= right with a mid that can stay the same, causing an infinite loop',
    ],
    giveaways: ['binary search', 'sorted', 'sort'],
    question:
      'If you check a version and it is bad, what do you know about every version before it?',
    hint: 'Think of the versions as a list where bad means 1 and good means 0. Which half can you safely ignore when the middle is bad?',
    bigHint:
      'Keep two markers for the current range. When the middle is bad, the first bad version is at mid or to its left, so update the right marker. When it is good, it must be to the right, so update the left marker. How do you make sure the loop eventually stops?',
  },
  'search-in-rotated-sorted-array': {
    args: '[4, 5, 6, 7, 0, 1, 2], 0',
    example: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 0 → 4',
    statement:
      'You get a sorted list that was rotated at some unknown point, and a target. Return the index of the target, or -1 if it is missing. The list has no duplicates.',
    idea: 'At each step, check if the left half from left to mid is sorted. If it is, see whether the target lies inside it; if yes, search there, else search the right half. If the left half is not sorted, the right half must be sorted, so check the target against that sorted right half instead.',
    complexity: 'O(log n)',
    mistakes: [
      'Assuming the whole array is sorted and using a normal binary search directly',
      'Forgetting to check which half is sorted before deciding where to go',
      'Using < instead of <= when comparing bounds, which can skip the target at an edge',
    ],
    giveaways: ['sorted half', 'which side'],
    question:
      'If you look at the middle and one side is in order, what can you tell about the other side?',
    hint: 'One of the two halves must still be in increasing order. Can you test that with just the ends and the middle?',
    bigHint:
      'After finding the middle, compare the left end with the middle to know which half is sorted. Then use the target to decide whether to keep that half or move to the other half. What two positions do you need to update after each look?',
  },
  'find-minimum-in-rotated-sorted-array': {
    args: '[4, 5, 6, 7, 0, 1, 2]',
    example: 'nums = [4, 5, 6, 7, 0, 1, 2] → 0',
    statement:
      'You are given a list that was originally sorted in increasing order, then rotated at some unknown pivot. Return the smallest number in the list. The list has no duplicates.',
    idea: 'Compare the middle value with the rightmost value. If the middle is larger, the smallest value must be to the right of mid, so move left to mid + 1. Otherwise, the smallest is at mid or to the left, so move right to mid. Keep going until left equals right, then return nums[left].',
    complexity: 'O(log n)',
    mistakes: [
      'Moving left to mid instead of mid + 1 when nums[mid] > nums[right], which can loop forever',
      'Using <= instead of < in the while condition, which can return a wrong index when left equals right',
      'Scanning from left to right to find the drop point, which takes O(n)',
    ],
    giveaways: ['binary search', 'rightmost'],
    question:
      'If the middle number is bigger than the last number, where can the smallest value be?',
    hint: 'The last number is a fixed reference. How does comparing the middle to this reference tell you which half to keep?',
    bigHint:
      'Each step should cut the search space in half. Which two indices would you keep to remember the part you still need to search, and how do they update when the middle is larger than the right end?',
  },
  'search-a-2d-matrix': {
    args: '[[1,3,5,7],[10,11,13,15],[16,18,19,21],[24,25,26,29]], 5',
    example:
      'matrix = [[1,3,5,7],[10,11,13,15],[16,18,19,21],[24,25,26,29]], target = 5 → True',
    statement:
      'You are given a list of lists where each inner list is sorted in increasing order and the first number of each inner list is larger than the last number of the previous inner list. You need to find whether a target number exists in the whole structure. Return True if it exists, otherwise False.',
    idea: 'Treat the whole thing as one long sorted list by using row and column math. Keep a left and right index for this virtual list. Look at the middle, convert it to row and column, compare, and move the ends like in normal binary search.',
    complexity: 'O(log(m*n))',
    mistakes: [
      'Searching each row one by one, which takes O(m*n)',
      'Treating the 2D shape as 2D without flattening the index, which leads to wrong row or column math',
      'Using the wrong total count of items, such as rows instead of rows times columns',
    ],
    giveaways: ['binary search', 'virtual list', 'flattened index'],
    question:
      'If the rows and columns are both sorted, can you use a search that cuts the search space in half each time?',
    hint: 'Imagine the matrix is laid out as a single line. How would you map a position in that line back to a row and a column?',
    bigHint:
      'Every step should cut the search area in half. You only need two numbers to track the current area. Which two numbers would you keep, and how do you turn a single number into a row and column inside the matrix?',
  },
  'koko-eating-bananas': {
    args: '[3, 6, 7, 11], 8',
    example: 'piles = [3, 6, 7, 11], H = 8 → 4',
    statement:
      'Koko has several piles of bananas. She can eat at a fixed speed per hour. Find the smallest speed so that she finishes all piles within H hours.',
    idea: 'The answer is a speed. If she eats faster, she takes less time, so the time needed is a decreasing function of speed. We can binary search on the speed between 1 and the largest pile. For each speed, compute the total hours needed. If it fits in H, try a smaller speed; otherwise try a larger one.',
    complexity: 'O(n log m)',
    mistakes: [
      'Using a linear scan from 1 upward, which is too slow for large piles',
      'Computing hours as p // speed and forgetting the remainder case',
      'Setting right to max(piles) - 1, which misses the answer when it equals the max pile',
    ],
    giveaways: ['binary search', 'monotonic', 'decreasing', 'hours needed'],
    question:
      'If Koko eats faster, does the total time she needs go up or go down?',
    hint: 'Faster eating means fewer hours. What is the range of possible speeds to try?',
    bigHint:
      'For a guessed speed, add up how many hours each pile takes. If that total is within the limit, can we try an even smaller speed? If not, what must we do?',
  },
  'find-first-and-last-position-of-element-in-sorted-array': {
    args: '[5, 7, 7, 8, 8, 10], 8',
    example: 'nums = [5, 7, 7, 8, 8, 10], target = 8 → [3, 4]',
    statement:
      'You get a sorted list and a target value. Return the starting and ending positions of that target in the list. If the target is not present, return [-1, -1].',
    idea: 'Run a binary search twice. First, find the leftmost index where the target could start by moving the right end left when the middle is at least the target. Second, find the rightmost index by moving the left end right when the middle is at most the target. If the left result is larger than the right result, the target is absent.',
    complexity: 'O(log n)',
    mistakes: [
      'Using a single binary search and returning the first match found, which misses the far end',
      'Forgetting to check if the target is absent and returning [left, right] blindly',
      'Using left < right instead of left <= right in the loop, which can skip the last candidate',
    ],
    giveaways: ['binary search', 'leftmost index', 'rightmost index'],
    question:
      'If the middle value equals the target, do you know immediately where the first and last occurrence are?',
    hint: 'You can treat the two ends as two separate searches. What rule should you use to move the right bound left when looking for the first occurrence, and what rule for the left bound right when looking for the last?',
    bigHint:
      'Run the search twice with slightly different comparison directions. For the first pass, when the middle is at least the target, shrink from the right side. For the second pass, when the middle is at most the target, shrink from the left side. Can you write the two helper loops? What do you return if the first index is past the second?',
  },
  'find-peak-element': {
    args: '[1, 2, 3, 1]',
    example: 'nums = [1, 2, 3, 1] → 2',
    statement:
      'You are given a list of numbers where the ends are treated as smaller than any real number. Find any position where a number is greater than both its neighbors. Return that position.',
    idea: 'Use binary search on the index range. At each step, compare the middle value with its right neighbor. If it is larger, the peak must be at mid or to the left, so shrink right to mid. Otherwise the peak is to the right, so move left to mid + 1. When left equals right, that index is a peak.',
    complexity: 'O(log n)',
    mistakes: [
      'Checking every index one by one, which takes O(n) time',
      'Comparing with the left neighbor instead of the right neighbor, which can move away from the peak',
      'Forgetting to handle the last index when the peak is at the end',
    ],
    giveaways: ['binary search', 'compare with neighbor', 'shrink half'],
    question:
      'If the middle number is smaller than the number just after it, which side must contain a peak?',
    hint: 'Look at the direction where the numbers are going up. What does that tell you about where a peak might be?',
    bigHint:
      'At each step, you only need to decide which half to keep. If the middle is smaller than its right neighbor, the peak cannot be in the left half including mid. Which index should you move, and why does the other half still hold a peak?',
  },
  'time-based-key-value-store': {
    example: 'TimeMap().set("foo", "bar", 1); TimeMap().get("foo", 3) → "bar"',
    statement:
      'You keep a collection of keys, each with a list of values tied to timestamps. When asked for a key and a time, return the value from the latest timestamp that is not after the given time. If no such timestamp exists, return an empty string.',
    idea: 'For each key, store its values in a list ordered by timestamp. To answer a query, binary search for the largest timestamp that is less than or equal to the query time, and return the matching value.',
    complexity: 'O(log n) per operation',
    mistakes: [
      'Storing values in a plain dictionary without timestamps, so later updates overwrite earlier ones',
      'Using a linear scan from the end of the list, which is O(n) instead of binary search',
      'Forgetting to check if the key exists before searching, which causes an index error',
    ],
    giveaways: ['binary search', 'sorted list'],
    question:
      'If the list for a key is ordered by time, what can you do to find the right value quickly instead of checking every entry?',
    hint: 'You can jump to the middle of the list and decide which half to keep. What condition on the timestamp tells you to move left or right?',
    bigHint:
      'Keep two ends that mark the part still possible. After looking at the middle, shift one end so the next look covers only the remaining half. What is the final index you want when the search stops? What value sits there?',
  },
  'median-of-two-sorted-arrays': {
    args: '[1, 3], [2]',
    example: 'nums1 = [1, 3], nums2 = [2] → 2.0',
    statement:
      'You are given two lists that are already in order. Find the middle value when they are put together as one long list. If the total number of items is even, return the average of the two middle values.',
    idea: 'Pick a cut point in the first list and a matching cut in the second so that everything on the left is not bigger than everything on the right. Use repeated halving on the smaller list to find that cut. Once the cut is right, take the largest left value and the smallest right value to build the median.',
    complexity: 'O(log(min(m, n)))',
    mistakes: [
      'Merging the two lists fully and then picking the middle, which wastes time and space',
      'Searching for a specific value instead of adjusting a cut point between the two lists',
      'Off-by-one errors when computing the matching cut in the second list or the edge values',
    ],
    giveaways: ['cut point', 'partition', 'repeated halving'],
    question:
      'If you know how many items are on the left side of the cut, how can you find how many items should be on the left side of the other list?',
    hint: 'The total number of items on the left side must be half of the total, rounded up. If you move the cut in one list, what must happen to the cut in the other list to keep the total left count correct?',
    bigHint:
      'Imagine drawing a line between the two lists so that all items on the left are smaller than all items on the right. You need to find the right place for that line in the smaller list by repeatedly discarding half of the remaining options. Once the line is placed, how do you read off the largest left item and the smallest right item to get the median?',
  },
  'split-array-largest-sum': {
    args: '[1, 2, 3, 4, 5], 2',
    example: 'nums = [1, 2, 3, 4, 5], m = 2 → 9',
    statement:
      'You have a list of numbers and a number of groups. Split the list into exactly that many groups so that the largest sum of any group is as small as possible. Return that smallest largest sum.',
    idea: 'The answer is the smallest value such that you can split the list into at most m groups without any group sum exceeding it. Search that value between the biggest single number and the total sum. For each guess, scan once to count how many groups you need if no group may exceed the guess. If the count is within m, try a smaller guess; otherwise try a larger one.',
    complexity: 'O(n log S)',
    mistakes: [
      'Assuming you can rearrange numbers, which is not allowed',
      'Using a greedy split that always makes the smallest groups first, which may use too many groups',
      'Forgetting that the search space is between max(nums) and sum(nums)',
    ],
    giveaways: ['binary search', 'feasibility check', 'search space'],
    question:
      'If you pick a limit for each group, how can you quickly know whether m groups are enough?',
    hint: 'Pick a candidate largest sum. Walk through the array and form groups greedily without exceeding it. Does the number of groups stay within m?',
    bigHint:
      'The answer must be at least the largest single number and at most the total sum. Try a middle value. If you can split into m or fewer groups with that limit, the answer is smaller or equal; otherwise it is larger. How do you update the two ends based on that?',
  },
};
