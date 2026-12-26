import { traceFacts, traceRequest } from './trace.js';

const code = 'def f(nums):\n    total = 0\n    return total / 0';
const steps = [{ line: 2, changes: { total: '0' }, returned: null }];

describe('traceFacts', () => {
  it('says what each line did', () => {
    expect(
      traceFacts({
        code,
        steps: [...steps, { line: 3, changes: {}, returned: '[1, 2]' }],
        problem: null,
      }),
    ).toEqual([
      'line 2, `total = 0`: total is now 0',
      'line 3, `return total / 0`: it returns [1, 2]',
    ]);
  });

  it('says what a pointer is on', () => {
    const board = { name: 'nums', values: ['3', '2'], pointers: { i: 1 } };
    const moved = { line: 2, changes: { i: '1' }, returned: null, board };
    expect(traceFacts({ code, steps: [moved], problem: null })[0]).toContain(
      'i is now 1, where nums has 2',
    );
  });

  it('ends with the problem, if the code had one', () => {
    const last = (problem: Parameters<typeof traceFacts>[0]['problem']) =>
      traceFacts({ code, steps, problem }).at(-1);
    expect(last({ kind: 'error', line: 3, message: 'ZeroDivisionError' })).toBe(
      'line 3, `return total / 0` stops with an error: ZeroDivisionError',
    );
    expect(last({ kind: 'endless' })).toContain('may never end');
    expect(last({ kind: 'syntax', line: 1, message: "expected ':'" })).toBe(
      "Python can't read line 1, `def f(nums):`: expected ':'",
    );
  });

  it('refuses more steps than a trace can have', () => {
    const request = { code, problem: null, steps: Array(10).fill(steps[0]) };
    expect(traceRequest.safeParse(request).success).toBe(false);
  });
});
