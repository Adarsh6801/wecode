// Voice detection and Python run in the browser and load these files at run
// time, so they are served from public/. Runs before `dev` and `build`.
import { copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");

const assets = {
  vad: [
    "@ricky0123/vad-web/dist/vad.worklet.bundle.min.js",
    "@ricky0123/vad-web/dist/silero_vad_v5.onnx",
    "onnxruntime-web/dist/ort-wasm-simd-threaded.mjs",
    "onnxruntime-web/dist/ort-wasm-simd-threaded.wasm",
  ],
  pyodide: [
    "pyodide/pyodide.mjs",
    "pyodide/pyodide.asm.mjs",
    "pyodide/pyodide.asm.wasm",
    "pyodide/pyodide-lock.json",
    "pyodide/python_stdlib.zip",
  ],
};

for (const [folder, files] of Object.entries(assets)) {
  const target = join(root, "public", folder);
  await mkdir(target, { recursive: true });
  await Promise.all(
    files.map((file) =>
      copyFile(
        join(root, "node_modules", file),
        join(target, file.split("/").at(-1)),
      ),
    ),
  );
}
