// The voice detection model runs in the browser and loads these files at run
// time, so they are served from public/vad. Runs before `dev` and `build`.
import { copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const modules = join(import.meta.dirname, "..", "node_modules");
const target = join(import.meta.dirname, "..", "public", "vad");

const files = [
  ["@ricky0123/vad-web/dist", "vad.worklet.bundle.min.js"],
  ["@ricky0123/vad-web/dist", "silero_vad_v5.onnx"],
  ["onnxruntime-web/dist", "ort-wasm-simd-threaded.mjs"],
  ["onnxruntime-web/dist", "ort-wasm-simd-threaded.wasm"],
];

await mkdir(target, { recursive: true });
await Promise.all(
  files.map(([folder, file]) =>
    copyFile(join(modules, folder, file), join(target, file)),
  ),
);
