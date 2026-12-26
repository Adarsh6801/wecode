"""Checks a solution against its example with the tracer the browser uses.

Reads {code, args, expected, example} as JSON and writes {"problem": null or why}.
Runs under `python -I`, with only the imports below, since a model wrote it.
"""

import ast
import json
import pathlib
import re
import runpy
import sys

ALLOWED = {
    "bisect", "collections", "functools", "heapq", "itertools", "math",
    "random", "string", "fractions", "typing", "operator", "__future__",
}
BANNED = {"open", "exec", "eval", "compile", "__import__", "globals", "getattr", "setattr"}

root = pathlib.Path(__file__).resolve().parents[2]
tracer = runpy.run_path(str(root / "frontend/public/trace/tracer.py"))


def check(code, args, expected, example):
    try:
        module = ast.parse(code)
    except SyntaxError as error:
        return f"the solution has a syntax error: {error}"
    for node in ast.walk(module):
        used = []
        if isinstance(node, ast.Import):
            used = [name.name.split(".")[0] for name in node.names]
        elif isinstance(node, ast.ImportFrom):
            used = [(node.module or "").split(".")[0]]
        if any(name not in ALLOWED for name in used):
            return f"the solution imports {used}"
        if isinstance(node, ast.Name) and node.id in BANNED:
            return f"the solution uses {node.id}"
        if isinstance(node, ast.Attribute) and node.attr.startswith("__") and node.attr.endswith("__") and node.attr != "__init__":
            return f"the solution uses {node.attr}"
    found = tracer["trace"](code, args)
    if found["problem"]:
        return f"running the solution on args {args} failed: {found['problem']}"
    try:
        same = loose(ast.literal_eval(found["result"])) == loose(ast.literal_eval(expected))
    except (ValueError, SyntaxError) as error:
        return f"expected must be a Python literal: {error}"
    if not same:
        return f"the solution returned {found['result']}, but expected says {expected}"
    if not found["steps"]:
        return "the solution recorded no steps"
    for value in values_in(args):
        if value not in bare(example):
            return f"example must show the same input as args: {args}"
    if bare(expected) not in bare(example):
        return f"example must end with the answer {expected}"
    return None


def bare(text):
    return "".join(text.split()).replace("'", "").replace('"', "")


def values_in(args):
    """Each argument as written, without linked() or tree() around it."""
    for value in ast.parse(f"f({args})", mode="eval").body.args:
        plain = re.sub(r"(linked|tree)\((\[.*?\])\)", r"\2", bare(ast.unparse(value)))
        # A lone number would be found almost anywhere, so it needs its name.
        yield plain if plain.startswith("[") else f"={plain}"


def loose(value):
    """Ignores the order of lists, which many problems leave open."""
    if isinstance(value, (list, tuple)):
        return sorted((loose(item) for item in value), key=repr)
    return round(value, 5) if isinstance(value, float) else value


given = json.load(sys.stdin)
print(json.dumps({"problem": check(**given)}))
