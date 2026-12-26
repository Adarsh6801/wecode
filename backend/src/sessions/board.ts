import type { BoardAction } from '../sarvam/board-reader.js';

/** The array the learner sees while they explain. */
export interface Board {
  name: string;
  /** Each value keeps its id when it moves, so a swap can be animated. */
  cells: { id: number; value: string }[];
  /** How many more values there are than fit on the screen. */
  hidden: number;
  pointers: { name: string; index: number }[];
  marked: number[];
}

export const MAX_CELLS = 12;
const MAX_POINTERS = 4;

/**
 * Runs whiteboard commands in order. The facts, in English, say what happened,
 * so the tutor can confirm it or explain why it couldn't be done.
 */
export function applyActions(
  before: Board | undefined,
  actions: BoardAction[],
): { board?: Board; facts: string[] } {
  let board = before;
  const facts: string[] = [];

  for (const { do: action, name, values, indexes } of actions) {
    if (action === 'show_array') {
      if (!values?.length) continue;
      board = {
        name: name ?? 'nums',
        cells: values
          .slice(0, MAX_CELLS)
          .map((value, id) => ({ id, value: value.slice(0, 8) })),
        hidden: Math.max(0, values.length - MAX_CELLS),
        pointers: [],
        marked: [],
      };
      facts.push(
        `${describe(board)} is on the screen`,
        ...(board.hidden ? [`only the first ${MAX_CELLS} values fit`] : []),
      );
      continue;
    }
    if (!board) {
      if (action !== 'clear') {
        facts.push(
          'there is no array on the screen yet; they can say its values first',
        );
      }
      continue;
    }
    if (action === 'clear') {
      board = undefined;
      facts.push('the screen is clear');
      continue;
    }

    if (!indexes?.length) continue;
    const { cells } = board;
    const outside = indexes.find((index) => index < 0 || index >= cells.length);
    if (outside !== undefined) {
      facts.push(
        `there is no index ${outside}; the indexes go from 0 to ${cells.length - 1}`,
      );
      continue;
    }
    if (action === 'move_pointer' && name) {
      const others = board.pointers.filter((pointer) => pointer.name !== name);
      const pointers = [...others, { name, index: indexes[0] }];
      board = { ...board, pointers: pointers.slice(-MAX_POINTERS) };
      facts.push(
        `${name} is at index ${indexes[0]}, on ${cells[indexes[0]].value}`,
      );
    } else if (action === 'swap' && indexes.length === 2) {
      const [a, b] = indexes;
      const swapped = [...cells];
      [swapped[a], swapped[b]] = [cells[b], cells[a]];
      board = { ...board, cells: swapped, marked: [a, b] };
      facts.push(
        `indexes ${a} and ${b} were swapped, and now ${describe(board)}`,
      );
    } else if (action === 'highlight') {
      board = { ...board, marked: indexes };
      facts.push(`index ${indexes.join(' and ')} is highlighted`);
    }
  }
  return { board, facts };
}

/** The board in words, for prompts. */
export function describe({ name, cells, pointers }: Board): string {
  const values = cells.map(({ value }) => value).join(', ');
  const places = pointers.map((each) => `, ${each.name} at ${each.index}`);
  return `${name} = [${values}]${places.join('')}`;
}
