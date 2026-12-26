// Runs the learner's Python away from the page, which can stop it at any time.
import { loadPyodide } from "/pyodide/pyodide.mjs";

const loading = (async () => {
  const [python, tracer] = await Promise.all([
    // No access to the browser from Python: the code may come from a photo.
    loadPyodide({ indexURL: "/pyodide/", jsglobals: {} }),
    fetch("/trace/tracer.py").then((response) => response.text()),
  ]);
  python.runPython(tracer);
  return python.globals.get("trace_json");
})();

loading.then(
  () => postMessage({ type: "ready" }),
  () => postMessage({ type: "failed" }),
);

onmessage = async ({ data }) => {
  const trace = await loading;
  postMessage({ type: "done", trace: JSON.parse(trace(data.code, data.args)) });
};
