import { useEffect, useRef, useState } from "react";
import { Copy, Download, ImagePlus, Send, X } from "lucide-react";
import type { PairingSession } from "@phonebridge/rtc";
import { FileTransfers } from "../files/file-transfers";
import type { FileNotice, FileStatus } from "../files/file-transfers";
import { useBlobUrl } from "../scanner/use-blob-url";
import { useImagePolicy } from "./use-image-policy";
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
  const draftPolicy = useImagePolicy(draft);
  const receivedPolicy = useImagePolicy(received);
  const draftUrl = useBlobUrl(
    draftPolicy === "preview" ? (draft ?? undefined) : undefined,
  );
  const receivedUrl = useBlobUrl(received ?? undefined);
  const peer = role === "host" ? "phone" : "laptop";

  useEffect(() => {
    if (!session) {
      setStatus({ incoming: null, outgoing: null });
      return;
    }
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
        },
      },
      clipImageTransfers,
    );
    controller.current = transfers;
    return () => {
      controller.current = null;
      transfers.close();
    };
  }, [role, session]);

  useEffect(() => {
    if (
      !session ||
      role !== "host" ||
      !received ||
      receivedPolicy !== "preview"
    )
      return;
    let active = true;
    const focused =
      typeof document.hasFocus === "function" && document.hasFocus();
    void (focused ? writeImage(received) : Promise.resolve(false)).then(
      (copied) => {
        if (!active) return;
        if (copied) setCopyMessage("Image copied to your clipboard.");
        else setPrompt(true);
      },
    );
    return () => {
      active = false;
    };
  }, [session, role, received, receivedPolicy]);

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
    if (!received || receivedPolicy !== "preview") return;
    setPrompt(false);
    setCopyMessage(
      (await writeImage(received))
        ? "Image copied to your clipboard."
        : "Your browser can’t copy images. Download the image instead.",
    );
  }

  const busy = status.outgoing ?? status.incoming;
  const copyButton =
    receivedPolicy === "preview" && canWriteImage() ? (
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
          {draftPolicy === "oversize" && (
            <p className="muted">
              This image exceeds 16 megapixels. The other device can download
              it.
            </p>
          )}
          {draftPolicy === "unknown" && (
            <p className="muted">
              Preview unavailable. The other device can download this image.
            </p>
          )}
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
          {receivedPolicy === "oversize" && (
            <p role="status">
              This image exceeds 16 megapixels. Download it to view it.
            </p>
          )}
          {receivedPolicy === "unknown" && (
            <p role="status">
              This image could not be previewed. Download it to view it.
            </p>
          )}
          {receivedPolicy === "preview" && receivedUrl && (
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
