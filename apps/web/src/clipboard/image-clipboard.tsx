import { useEffect, useRef, useState } from "react";
import { Copy, Download, ImagePlus, Send, X } from "lucide-react";
import type { PairingSession } from "@phonebridge/rtc";
import { FileTransfers } from "../files/file-transfers";
import type { FileNotice, FileStatus } from "../files/file-transfers";
import { useBlobUrl } from "../scanner/use-blob-url";
import { Button, ProgressBar, Toast } from "../ui/primitives";
import {
  acceptClipImage,
  canWriteImage,
  clipImageMaxBytes,
  clipImageMimes,
  clipImageName,
  clipImageTransfers,
  pastedImage,
  writeImage,
} from "./clip-image";

const notices: Record<FileNotice, string> = {
  sent: "Image sent.",
  canceled: "The image transfer was canceled.",
  declined: "Share a PNG, JPEG, GIF or WebP image up to 20 MB.",
  too_large: "Share a PNG, JPEG, GIF or WebP image up to 20 MB.",
  failed: "The image didn’t arrive. Keep both devices connected and try again.",
};

/** Send and receive clipboard images as verified `clip-image` transfers. */
export function ImageClipboard({
  session,
  role,
  draft,
  setDraft,
  onReceived,
}: {
  session: PairingSession | null;
  role: "host" | "phone";
  draft: Blob | null;
  setDraft: (image: Blob | null) => void;
  onReceived?: () => void;
}) {
  const controller = useRef<FileTransfers | null>(null);
  const arrived = useRef(onReceived);
  useEffect(() => {
    arrived.current = onReceived;
  });
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<FileStatus>({
    incoming: null,
    outgoing: null,
  });
  const [notice, setNotice] = useState("");
  const [received, setReceived] = useState<Blob | null>(null);
  const [copyMessage, setCopyMessage] = useState("");
  const [prompt, setPrompt] = useState(false);
  const draftUrl = useBlobUrl(draft ?? undefined);
  const receivedUrl = useBlobUrl(received ?? undefined);
  const peer = role === "host" ? "phone" : "laptop";

  useEffect(() => {
    if (!session) {
      setStatus({ incoming: null, outgoing: null });
      return;
    }
    let active = true;
    const transfers = new FileTransfers(
      session,
      {
        status: setStatus,
        notice: (value) => setNotice(notices[value]),
        received({ mime, file }) {
          const image = new Blob([file], { type: mime });
          setReceived(image);
          setNotice("");
          setCopyMessage("");
          setPrompt(false);
          arrived.current?.();
          if (role !== "host") return;
          const focused =
            typeof document.hasFocus === "function" && document.hasFocus();
          void (focused ? writeImage(image) : Promise.resolve(false)).then(
            (copied) => {
              if (!active) return;
              if (copied) setCopyMessage("Image copied to your clipboard.");
              else setPrompt(true);
            },
          );
        },
      },
      clipImageTransfers,
    );
    controller.current = transfers;
    return () => {
      active = false;
      controller.current = null;
      transfers.close();
    };
  }, [role, session]);

  // Ctrl+V or the phone's Paste command anywhere on the page stages an image.
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const image = pastedImage(event);
      if (!image) return;
      event.preventDefault();
      choose(image);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });

  function choose(image: Blob) {
    setNotice("");
    if (!acceptClipImage(image.type) || image.size > clipImageMaxBytes) {
      setNotice(notices.too_large);
      return;
    }
    setDraft(image);
  }

  function send() {
    if (!draft || !controller.current || status.outgoing) return;
    setNotice("");
    controller.current.send([
      new File([draft], clipImageName(draft.type), { type: draft.type }),
    ]);
    setDraft(null);
  }

  async function copy() {
    if (!received) return;
    setPrompt(false);
    setCopyMessage(
      (await writeImage(received))
        ? "Image copied to your clipboard."
        : "Your browser can’t copy images. Download the image instead.",
    );
  }

  const busy = status.outgoing ?? status.incoming;
  const copyButton = canWriteImage() ? (
    <Button variant="secondary" onClick={() => void copy()}>
      <Copy aria-hidden="true" /> Copy image
    </Button>
  ) : null;

  return (
    <div className="clipboard-image">
      <input
        ref={input}
        type="file"
        accept={clipImageMimes.join(",")}
        hidden
        aria-label="Image to share"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) choose(file);
        }}
      />
      {draft ? (
        <figure className="clipboard-thumbnail">
          {draftUrl && <img src={draftUrl} alt="Image ready to send" />}
          <figcaption className="file-actions">
            <Button
              disabled={!session || Boolean(status.outgoing)}
              onClick={send}
            >
              <Send aria-hidden="true" /> Send image
            </Button>
            <Button variant="ghost" onClick={() => setDraft(null)}>
              <X aria-hidden="true" /> Remove
            </Button>
          </figcaption>
        </figure>
      ) : (
        <Button variant="secondary" onClick={() => input.current?.click()}>
          <ImagePlus aria-hidden="true" /> Choose image
        </Button>
      )}
      {busy && busy.phase !== "waiting" && (
        <ProgressBar
          label={status.outgoing ? "Sending image" : "Receiving image"}
          value={Math.round((busy.bytes / Math.max(1, busy.size)) * 100)}
        />
      )}
      {notice && (
        <p className="muted" role="status">
          {notice}
        </p>
      )}
      {received && (
        <section className="clipboard-received" aria-label="Received image">
          {prompt && (
            <Toast action={copyButton} onDismiss={() => setPrompt(false)}>
              Image received from your {peer}.
            </Toast>
          )}
          {receivedUrl && (
            <img
              className="clipboard-thumbnail"
              src={receivedUrl}
              alt={`Image received from your ${peer}`}
            />
          )}
          <div className="file-actions">
            {!prompt && copyButton}
            {receivedUrl && (
              <a
                className="ui-button"
                data-variant="secondary"
                data-size="medium"
                href={receivedUrl}
                download={clipImageName(received.type)}
              >
                <Download aria-hidden="true" /> Download image
              </a>
            )}
          </div>
          {copyMessage && (
            <p className="muted" role="status">
              {copyMessage}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
