import { useEffect, useRef, useState } from "react";
import { FileUp } from "lucide-react";
import type { PairingSession } from "@phonebridge/rtc";
import { FileTransfers } from "../files/file-transfers";
import type { TransferView } from "../files/file-transfers";
import { Button, ProgressBar } from "../ui/primitives";
import { deckLimit, deckMime, deckOptions, isDeck } from "./deck-file";

function percent(view: TransferView) {
  return Math.floor((100 * view.bytes) / Math.max(view.size, 1));
}

export function PhoneDeck({ session }: { session: PairingSession }) {
  const input = useRef<HTMLInputElement>(null);
  const transfer = useRef<FileTransfers | null>(null);
  const [checking, setChecking] = useState(false);
  const [outgoing, setOutgoing] = useState<TransferView | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const sender = new FileTransfers(
      session,
      {
        status: ({ outgoing }) => setOutgoing(outgoing),
        notice: (notice) =>
          setError(
            notice === "sent"
              ? ""
              : "Couldn’t send the slides, please try again.",
          ),
        received: () => {
          /* Only a phone can offer a deck. */
        },
      },
      deckOptions,
    );
    transfer.current = sender;
    return () => {
      transfer.current = null;
      sender.cancel("outgoing");
      sender.close();
    };
  }, [session]);

  async function pick(file: File) {
    const sender = transfer.current;
    if (!sender || checking || outgoing) return;
    setError("");
    if (file.size > deckLimit) {
      setError("Choose a PDF that’s 50 MB or smaller.");
      return;
    }
    setChecking(true);
    try {
      const valid = await isDeck(file);
      if (sender !== transfer.current) return;
      if (!valid) setError("Choose a PDF to present your slides.");
      else sender.send([new File([file], file.name, { type: deckMime })]);
    } catch {
      setError("Choose a PDF your phone can read.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <>
      <input
        ref={input}
        hidden
        type="file"
        accept="application/pdf"
        aria-label="Slides from this phone"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void pick(file);
        }}
      />
      {outgoing ? (
        <ProgressBar label="Sending slides…" value={percent(outgoing)} />
      ) : (
        <Button
          variant="secondary"
          disabled={checking}
          onClick={() => input.current?.click()}
        >
          <FileUp aria-hidden="true" />
          {checking ? "Checking slides…" : "Open slides from this phone"}
        </Button>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}

export default function DeckReceiver({
  session,
  show,
  open,
}: {
  session: PairingSession;
  show: () => void;
  open: (file: File) => void;
}) {
  const [incoming, setIncoming] = useState<TransferView | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const receiver = new FileTransfers(
      session,
      {
        status: ({ incoming }) => {
          if (incoming?.phase === "waiting") {
            setError("");
            show();
          }
          setIncoming(incoming);
        },
        received: ({ file, name }) =>
          open(new File([file], name, { type: deckMime })),
        notice: () =>
          setError(
            "Couldn’t open the slides, please resend the PDF from your phone.",
          ),
      },
      deckOptions,
    );
    return () => receiver.close();
  }, [session, show, open]);
  if (error) return <p role="alert">{error}</p>;
  if (!incoming) return null;
  return (
    <div role="status" className="deck-progress">
      <span dir="auto">{incoming.name}</span>
      <ProgressBar label="Receiving slides…" value={percent(incoming)} />
    </div>
  );
}
