import { useEffect } from "react";
import type { PairingSession } from "@phonebridge/rtc";
import { FileTransfers } from "../files/file-transfers";
import { previewOptions } from "./slide-preview";

export type SpeakerState = {
  page: number;
  count: number;
  started: number | null;
  images: Map<number, Blob>;
};

export default function SpeakerReceiver({
  session,
  update,
}: {
  session: PairingSession;
  update: (state: SpeakerState | null) => void;
}) {
  useEffect(() => {
    let state: SpeakerState | null = null;
    const unsubscribe = session.observePresenter({
      control(message) {
        if (message.type !== "slide.state") return;
        if (!message.count) {
          state = null;
          update(null);
          return;
        }
        const { page, count } = message;
        const changed = state && state.page !== page;
        const started = state?.started ?? (changed ? performance.now() : null);
        const images = new Map<number, Blob>();
        for (const n of [page, page + 1]) {
          const image = state?.images.get(n);
          if (image) images.set(n, image);
        }
        state = { page, count, started, images };
        update(state);
      },
    });
    const receiver = new FileTransfers(
      session,
      {
        status: () => {},
        notice: () => {},
        received: ({ name, file }) => {
          if (!state || !/^\d+\.jpg$/.test(name)) return;
          const n = Number(name.slice(0, -4));
          if (n > state.count || (n !== state.page && n !== state.page + 1))
            return;
          const image = file.slice(0, file.size, "image/jpeg");
          state = { ...state, images: new Map(state.images).set(n, image) };
          update(state);
        },
      },
      previewOptions,
    );
    return () => {
      unsubscribe();
      receiver.close();
      update(null);
    };
  }, [session, update]);
  return null;
}
