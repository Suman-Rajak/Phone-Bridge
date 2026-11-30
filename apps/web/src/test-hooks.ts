/**
 * Development-only browser test hooks. Callers gate every use behind
 * `import.meta.env.DEV`, so production builds drop this module.
 */
type TestCamera = {
  capBitrate(bps: number | null): Promise<void>;
  /** The encoder's current `qualityLimitationReason`. */
  limitation(): Promise<string>;
};
type TestWindow = Window & { __pbTestCamera?: TestCamera };

/** Let E2E cap the camera encoder so Chrome reports a real bandwidth limit. */
export function exposeTestCamera(sender: RTCRtpSender | null): void {
  const target = window as TestWindow;
  if (!sender) {
    delete target.__pbTestCamera;
    return;
  }
  target.__pbTestCamera = {
    async capBitrate(bps) {
      const parameters = sender.getParameters();
      for (const encoding of parameters.encodings ?? []) {
        if (bps === null) delete encoding.maxBitrate;
        else encoding.maxBitrate = bps;
      }
      await sender.setParameters(parameters);
    },
    async limitation() {
      let reason = "unknown";
      (await sender.getStats()).forEach((row) => {
        if (row.type === "outbound-rtp") reason = row.qualityLimitationReason;
      });
      return reason;
    },
  };
}
