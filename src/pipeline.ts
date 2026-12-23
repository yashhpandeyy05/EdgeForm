let worker: Worker | undefined;
let nextId = 0;
const pending = new Map<number, { resolve: (value: any) => void; reject: (error: Error) => void }>();

export function runPipeline<T>(payload: object): Promise<T> {
  if (!worker) {
    worker = new Worker(new URL('./pipeline.worker.ts', import.meta.url));
    worker.onmessage = ({ data }) => {
      const job = pending.get(data.id);
      pending.delete(data.id);
      if (data.error) job?.reject(new Error(data.error));
      else job?.resolve(data.result);
    };
    worker.onerror = () => {
      worker?.terminate();
      worker = undefined;
      for (const job of pending.values()) job.reject(new Error('Image engine failed to start. Reload to retry.'));
      pending.clear();
    };
  }
  const id = ++nextId;
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker!.postMessage({ id, payload });
  });
}
