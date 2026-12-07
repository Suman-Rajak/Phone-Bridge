import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Signature as Pen,
} from "lucide-react";
import { defaultPlacement, fitStamp } from "@phonebridge/pdf/placement";
import { signPdf } from "@phonebridge/pdf/worker";
import type { LaptopInk } from "../present/ink-state";
import { openDeck } from "../present/pdf-deck";
import type { Deck } from "../present/pdf-deck";
import { safeFileName } from "../files/file-details";
import { Modal } from "../ui/overlay";
import { Button, ErrorState, Spinner } from "../ui/primitives";
import { drawnSignatureNote } from "./sign-dialog";
import { SignatureCapture } from "./signature-capture";
import type { Signature } from "./signature-image";
import { SignaturePlacer } from "./signature-placer";
import type { Placement } from "./signature-placer";

type PageImage = { url: string; aspect: number };
/** A page’s box, with the page shape so a new signature can be refitted. */
type Placed = Placement & { pageAspect: number };

/** Render one page as an image for placing the signature. */
async function pageImage(deck: Deck, number: number): Promise<PageImage> {
  const page = await deck.getPage(number);
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({
    scale: Math.min(2, 1400 / Math.max(base.width, base.height)),
  });
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  await page.render({ canvas, viewport }).promise;
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("Page preview failed");
  return { url: URL.createObjectURL(blob), aspect: base.width / base.height };
}

/** Place a signature on pages of any PDF and download the signed copy. */
export default function SignPdf({
  file,
  ink,
  signature,
  setSignature,
  onClose,
}: {
  file: File;
  ink: LaptopInk;
  signature: Signature | null;
  setSignature: (signature: Signature) => void;
  onClose: () => void;
}) {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [failure, setFailure] = useState("");
  const [number, setNumber] = useState(1);
  const [image, setImage] = useState<PageImage | null>(null);
  const [placements, setPlacements] = useState<Map<number, Placed>>(
    () => new Map(),
  );
  const [draft, setDraft] = useState<Placement | null>(null);
  const [capturing, setCapturing] = useState(!signature);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<{ url: string; name: string } | null>(
    null,
  );
  const count = deck?.numPages ?? 0;
  const name = useMemo(
    () => safeFileName(file.name).replace(/\.pdf$/i, "") + "-signed.pdf",
    [file],
  );

  useEffect(() => {
    let active = true;
    let release: (() => Promise<void>) | undefined;
    openDeck(file).then(
      (opened) => {
        release = opened.destroy;
        if (active) setDeck(opened.deck);
        else void opened.destroy();
      },
      () =>
        active &&
        setFailure("This PDF couldn’t be opened. Choose another file."),
    );
    return () => {
      active = false;
      void release?.();
    };
  }, [file]);

  useEffect(() => {
    if (!deck) return;
    let active = true;
    let made: PageImage | null = null;
    setImage(null);
    pageImage(deck, number).then(
      (next) => {
        made = next;
        if (active) setImage(next);
        else URL.revokeObjectURL(next.url);
      },
      () => active && setFailure("This page couldn’t be shown. Try another."),
    );
    return () => {
      active = false;
      if (made) URL.revokeObjectURL(made.url);
    };
  }, [deck, number]);

  useEffect(
    () => () => {
      if (saved) URL.revokeObjectURL(saved.url);
    },
    [saved],
  );

  const placed = placements.get(number);
  const box =
    signature && image
      ? (draft ??
        (placed
          ? fitStamp(placed, image.aspect, signature.aspect)
          : defaultPlacement(image.aspect, signature.aspect)))
      : null;

  function go(next: number) {
    setDraft(null);
    setNumber(Math.min(Math.max(1, next), count || 1));
  }
  function update(change: (map: Map<number, Placed>) => void) {
    setPlacements((current) => {
      const next = new Map(current);
      change(next);
      return next;
    });
    setDraft(null);
    setSaved(null);
  }

  async function save() {
    if (!signature) return;
    setSaving(true);
    setFailure("");
    try {
      const stamps = [...placements].map(([page, placement]) => ({
        page: page - 1,
        png: signature.png,
        ...fitStamp(placement, placement.pageAspect, signature.aspect),
      }));
      const blob = await signPdf(file, stamps, new AbortController().signal);
      setSaved({ url: URL.createObjectURL(blob), name });
    } catch (error) {
      setFailure(
        error instanceof Error ? error.message : "Try saving the PDF again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Sign a PDF">
      <div className="sign-dialog">
        {failure && !deck ? (
          <ErrorState title="Couldn’t open this PDF" description={failure} />
        ) : capturing || !signature ? (
          <SignatureCapture
            ink={ink}
            onCapture={(captured) => {
              // Placed boxes keep their spot; their height follows the new shape.
              setSignature(captured);
              setSaved(null);
              setCapturing(false);
            }}
            onCancel={signature ? () => setCapturing(false) : onClose}
          />
        ) : (
          <>
            <div className="sign-pages">
              <Button
                variant="ghost"
                aria-label="Previous page"
                disabled={number <= 1}
                onClick={() => go(number - 1)}
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <p aria-live="polite">
                Page {number} of {count || "…"}
                {placed ? " · signed" : ""}
              </p>
              <Button
                variant="ghost"
                aria-label="Next page"
                disabled={!count || number >= count}
                onClick={() => go(number + 1)}
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
            {image && box ? (
              <SignaturePlacer
                page={image.url}
                pageAspect={image.aspect}
                signature={signature}
                placement={box}
                onChange={setDraft}
              />
            ) : (
              <Spinner label="Loading page" />
            )}
            <p className="muted sign-note">{drawnSignatureNote}</p>
            {failure && <p role="alert">{failure}</p>}
            <div className="file-actions">
              <Button
                variant="secondary"
                disabled={!box}
                onClick={() =>
                  box &&
                  image &&
                  update((map) =>
                    map.set(number, { ...box, pageAspect: image.aspect }),
                  )
                }
              >
                <Pen aria-hidden="true" />
                {placed ? "Update this page" : "Sign this page"}
              </Button>
              {placed && (
                <Button
                  variant="ghost"
                  onClick={() => update((map) => map.delete(number))}
                >
                  Remove from page
                </Button>
              )}
              <Button variant="ghost" onClick={() => setCapturing(true)}>
                Sign again
              </Button>
            </div>
            <div className="file-actions">
              {saved ? (
                <a
                  className="ui-button"
                  data-variant="primary"
                  data-size="medium"
                  href={saved.url}
                  download={saved.name}
                >
                  <Download aria-hidden="true" />
                  Download signed PDF
                </a>
              ) : (
                <Button
                  disabled={!placements.size || saving}
                  onClick={() => void save()}
                >
                  {saving
                    ? "Saving…"
                    : `Save signed PDF (${placements.size} ${
                        placements.size === 1 ? "page" : "pages"
                      })`}
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
