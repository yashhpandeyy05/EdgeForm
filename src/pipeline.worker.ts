import detection from '../edge_detection.py?raw';
import evaluation from '../evaluation.py?raw';
import research from '../research_methods.py?raw';
import pipeline from '../run_pipeline.py?raw';

const scope = self as any;
async function initialize() {
  const indexURL = 'https://cdn.jsdelivr.net/pyodide/v0.29.3/full/';
  const { loadPyodide } = await import(/* @vite-ignore */ indexURL + 'pyodide.mjs');
  const py = await loadPyodide({ indexURL });
  await py.loadPackage('opencv-python');
  for (const [name, code] of Object.entries({
    edge_detection: detection, evaluation, research_methods: research, run_pipeline: pipeline
  })) py.FS.writeFile(name + '.py', code);
  py.runPython('import json; from run_pipeline import handle_request');
  return py;
}

let ready: ReturnType<typeof initialize> | undefined;
scope.onmessage = async ({ data: { id, payload } }: MessageEvent) => {
  try {
    const py = await (ready ??= initialize().catch(error => { ready = undefined; throw error; }));
    py.globals.set('request_json', JSON.stringify(payload));
    const result = JSON.parse(py.runPython('json.dumps(handle_request(json.loads(request_json)))'));
    scope.postMessage({ id, result });
  } catch (error) {
    scope.postMessage({ id, error: String(error) });
  }
};
