import type { BoardAction } from '../sarvam/board-reader.js';
import { applyActions, describe as inWords, type Board } from './board.js';

const act = (
  action: BoardAction['do'],
  fields: Partial<BoardAction> = {},
): BoardAction => ({
  do: action,
  name: null,
  values: null,
  indexes: null,
  ...fields,
});
const show = (...values: string[]) => act('show_array', { values });
const words = (board?: Board) => board && inWords(board);

describe('applyActions', () => {
  it('runs commands in order', () => {
    const { board, facts } = applyActions(undefined, [
      show('3', '2', '4'),
      act('move_pointer', { name: 'i', indexes: [1] }),
      act('move_pointer', { name: 'i', indexes: [2] }),
      act('swap', { indexes: [0, 2] }),
    ]);
    expect(words(board)).toBe('nums = [4, 2, 3], i at 2');
    expect(board?.cells.map(({ id }) => id)).toEqual([2, 1, 0]);
    expect(board?.marked).toEqual([0, 2]);
    expect(facts).toHaveLength(4);
  });

  it('says which indexes exist, and leaves the board alone', () => {
    const { board } = applyActions(undefined, [show('3', '2', '4')]);
    const after = applyActions(board, [
      act('move_pointer', { name: 'i', indexes: [9] }),
    ]);
    expect(after.board).toEqual(board);
    expect(after.facts[0]).toContain('from 0 to 2');
  });

  it('shows the first 12 values of a long array', () => {
    const { board, facts } = applyActions(undefined, [
      show(...Array.from({ length: 15 }, (_, index) => String(index))),
    ]);
    expect(board?.cells).toHaveLength(12);
    expect(board?.hidden).toBe(3);
    expect(facts[1]).toContain('first 12');
  });

  it('needs an array before anything can move', () => {
    const { board, facts } = applyActions(undefined, [
      act('swap', { indexes: [0, 1] }),
    ]);
    expect(board).toBeUndefined();
    expect(facts[0]).toContain('no array');
    expect(
      applyActions(applyActions(undefined, [show('1')]).board, [act('clear')])
        .board,
    ).toBeUndefined();
  });

  it('skips commands with nothing to act on', () => {
    expect(applyActions(undefined, [show(), act('clear')])).toEqual({
      board: undefined,
      facts: [],
    });
  });
});
