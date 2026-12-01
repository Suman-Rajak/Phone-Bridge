import { useEffect, useState } from "react";
import type { PreviewPolicy } from "./image-dimensions";
import { clipImageMaxBytes } from "./clip-image";

export function useImagePolicy(image: Blob | null) {
  const [result, setResult] = useState<{
    image: Blob;
    policy: PreviewPolicy;
  }>();
  useEffect(() => {
    if (!image) {
      setResult(undefined);
      return;
    }
    let worker: Worker | undefined;
    const finish = (policy: PreviewPolicy) => {
      setResult({ image, policy });
      worker?.terminate();
    };
    try {
      if (image.size > clipImageMaxBytes || typeof Worker !== "function") {
        finish("unknown");
        return;
      }
      worker = new Worker(
        new URL("./image-dimensions.worker.ts", import.meta.url),
        { type: "module" },
      );
      worker.onmessage = (event: MessageEvent<PreviewPolicy>) =>
        finish(event.data);
      worker.onerror = () => finish("unknown");
      worker.postMessage(image);
    } catch {
      finish("unknown");
    }
    return () => worker?.terminate();
  }, [image]);
  return result?.image === image ? result?.policy : undefined;
}
