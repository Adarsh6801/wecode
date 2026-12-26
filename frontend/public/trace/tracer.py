"""Runs a learner's code on one example and records what every line did.

Used in the browser, where Pyodide keeps it away from the page and the server,
and by backend/scripts/write-auto-notes.mjs to check the automatic notes.
"""

import ast
import collections
import contextlib
import io
import json
import sys

FILE = "<learner>"
# Enough for any example here. Past this, the code is probably looping for ever.
MAX_LINES = 1500
MAX_STEPS = 8
LAST_STEPS = 3
MAX_CELLS = 12
MAX_TEXT = 60


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def linked(values):
    head = None
    for value in reversed(values):
        head = ListNode(value, head)
    return head


def tree(values):
    """Builds a tree from its values level by level, with None for gaps."""
    if not values:
        return None
    root = TreeNode(values[0])
    parents, rest = [root], iter(values[1:])
    for parent in parents:
        for side in ("left", "right"):
            value = next(rest, None)
            if value is not None:
                child = TreeNode(value)
                setattr(parent, side, child)
                parents.append(child)
    return root


def plain(value):
    """Lists and trees as ordinary lists, so they can be shown and compared."""
    if hasattr(value, "val") and hasattr(value, "next"):
        values, seen = [], set()
        while value is not None and id(value) not in seen:
            seen.add(id(value))
            values.append(value.val)
            value = value.next
        return values
    if hasattr(value, "val") and hasattr(value, "left"):
        values, level = [], [value]
        while any(level) and len(values) < 100:
            values += [node.val if node else None for node in level]
            level = [
                child
                for node in level
                if node
                for child in (node.left, node.right)
            ]
        while values and values[-1] is None:
            values.pop()
        return values
    if isinstance(value, (list, tuple)):
        return type(value)(plain(item) for item in value)
    return value


def show(value):
    if hasattr(value, "val") and hasattr(value, "next"):
        text = " → ".join(map(str, plain(value)))
    else:
        text = repr(plain(value))
    return text if len(text) <= MAX_TEXT else text[: MAX_TEXT - 1] + "…"


class Stop(BaseException):
    """Not an Exception, so a learner's `except` can't catch it."""


def names_in(node):
    return {item.id for item in ast.walk(node) if isinstance(item, ast.Name)}


def find_entry(module):
    """The function to call: the last one that no other function uses."""
    functions = []
    for node in module.body:
        if isinstance(node, ast.FunctionDef):
            functions.append(node)
        elif isinstance(node, ast.ClassDef) and node.name == "Solution":
            methods = [
                item
                for item in node.body
                if isinstance(item, ast.FunctionDef)
                and not item.name.startswith("_")
            ]
            if methods:
                return "Solution", methods[0].name
    for node in reversed(functions):
        others = [other for other in functions if other is not node]
        if not any(node.name in names_in(other) for other in others):
            return None, node.name
    return None, functions[-1].name if functions else None


def find_pointers(module):
    """Names used as positions, by what they point into. None is any row."""
    pointers = collections.defaultdict(set)
    for node in ast.walk(module):
        if isinstance(node, ast.Subscript):
            pointers[getattr(node.value, "id", "")] |= names_in(node.slice)
        elif isinstance(node, ast.For) and isinstance(node.iter, ast.Call):
            called = getattr(node.iter.func, "id", "")
            target = node.target
            if called == "enumerate" and isinstance(target, ast.Tuple):
                pointers[None] |= names_in(target.elts[0])
            elif called == "range":
                pointers[None] |= names_in(target)
    return pointers


def is_row(value):
    """Whether a value can be drawn as a row of cells."""
    if isinstance(value, str):
        return len(value) > 0
    return (
        isinstance(value, list)
        and len(value) > 0
        and all(isinstance(item, (int, float, str)) for item in value)
    )


class Tracer:
    def __init__(self, pointers):
        self.pointers = pointers
        self.lines = 0
        self.steps = []
        self.frames = {}
        self.row = None

    def variables(self, frame):
        return {
            name: value
            for name, value in frame.f_locals.items()
            if name != "self"
            and not name.startswith("__")
            and not callable(value)
            and type(value).__name__ != "module"
        }

    def board(self, values):
        if self.row is None:
            self.row = next((n for n, v in values.items() if is_row(v)), None)
        row = values.get(self.row)
        if not is_row(row):
            return self.steps[-1]["board"] if self.steps else None
        cells = list(row)[:MAX_CELLS]
        pointers = self.pointers[None] | self.pointers[self.row]
        return {
            "name": self.row,
            "values": [str(cell) for cell in cells],
            "hidden": max(0, len(row) - MAX_CELLS),
            "pointers": {
                name: value
                for name, value in values.items()
                if name in pointers
                and type(value) is int
                and 0 <= value < len(cells)
            },
        }

    def record(self, frame, returned=None):
        line, before = self.frames[id(frame)]
        values = self.variables(frame)
        after = {name: show(value) for name, value in values.items()}
        changes = {
            name: text
            for name, text in after.items()
            if before.get(name) != text
        }
        self.steps.append(
            {
                "line": line,
                "changes": changes,
                "vars": after,
                "board": self.board(values),
                "returned": returned,
            }
        )
        return after

    def __call__(self, frame, event, value):
        code = frame.f_code
        if code.co_filename != FILE or (
            code.co_name.startswith("<") and code.co_name != "<module>"
        ):
            return None
        if event == "call":
            shown = {
                name: show(value)
                for name, value in self.variables(frame).items()
            }
            self.frames[id(frame)] = (None, shown)
            self.board(self.variables(frame))
        elif event == "line":
            self.lines += 1
            if self.lines > MAX_LINES:
                raise Stop
            line, before = self.frames[id(frame)]
            after = before if line is None else self.record(frame)
            self.frames[id(frame)] = (frame.f_lineno, after)
        elif event == "return":
            if self.frames[id(frame)][0] is not None:
                module = code.co_name == "<module>"
                # None is also what an exception looks like here.
                self.record(
                    frame, None if module or value is None else show(value)
                )
        return self


def condense(steps):
    """Only steps where something happened, and only the ends of a long run."""
    useful = [step for step in steps if step["changes"] or step["returned"]]
    skipped = len(useful) - MAX_STEPS
    if skipped > 0:
        useful = useful[: MAX_STEPS - LAST_STEPS] + useful[-LAST_STEPS:]
        useful[-LAST_STEPS]["skipped"] = skipped
    return useful


def trace(code, args):
    """Returns the steps, and the problem if the code could not finish."""
    try:
        module = ast.parse(code, FILE)
    except SyntaxError as error:
        return {
            "steps": [],
            "problem": {
                "kind": "syntax",
                "line": error.lineno,
                "message": error.msg,
            },
            "result": None,
        }
    space = {"__name__": "learner"}
    exec(
        "import bisect, collections, functools, heapq, itertools, math, random, string\n"
        "from collections import *\nfrom typing import *\n"
        "from functools import lru_cache, cache, reduce\n"
        "from heapq import *\nfrom bisect import *\nfrom math import inf",
        space,
    )
    space.update(
        ListNode=ListNode, TreeNode=TreeNode, linked=linked, tree=tree
    )
    owner, name = find_entry(module)
    tracer = Tracer(find_pointers(module))
    problem = result = None
    given = ()
    # A learner's print or input must not reach the real ones.
    with contextlib.redirect_stdout(io.StringIO()):
        keyboard, sys.stdin = sys.stdin, io.StringIO()
        before = sys.gettrace()
        try:
            compiled = compile(module, FILE, "exec")
            if name and args:
                exec(compiled, space)
                given = eval(f"({args},)", space)
                target = getattr(space[owner](), name) if owner else space[name]
                sys.settrace(tracer)
                result = target(*given)
            else:
                sys.settrace(tracer)
                exec(compiled, space)
        except Stop:
            problem = {"kind": "endless"}
        except BaseException as error:
            sys.settrace(None)
            line, at = None, error.__traceback__
            while at:
                if at.tb_frame.f_code.co_filename == FILE:
                    line = at.tb_lineno
                at = at.tb_next
            problem = {
                "kind": "error",
                "line": line,
                "message": f"{type(error).__name__}: {error}"[:200],
            }
        finally:
            sys.settrace(before)
            sys.stdin = keyboard
    if result is None and given:
        result = given[0]  # changed in place
    return {
        "steps": condense(tracer.steps),
        "problem": problem,
        "result": repr(plain(result)),
    }


def trace_json(code, args):
    return json.dumps(trace(code, args))
