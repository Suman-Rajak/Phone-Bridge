import { useState } from "react";
import { defaultPlacement } from "@phonebridge/pdf/placement";
import type { LaptopInk } from "../present/ink-state";
import { Modal } from "../ui/overlay";
import { Button } from "../ui/primitives";
import { SignatureCapture } from "./signature-capture";
import type { Signature } from "./signature-image";
import { SignaturePlacer } from "./signature-placer";
import type { Placement } from "./signature-placer";

export const drawnSignatureNote =
  "This adds a picture of your signature, not a certified digital signature.";

/** Capture a signature if needed, then place it on one page. */
export default function SignDialog({
  ink,
  signature,
  setSignature,
  page,
  pageAspect,
  placement,
  onPlace,
  onRemove,
  onClose,
}: {
  ink: LaptopInk;
  signature: Signature | null;
  setSignature: (signature: Signature) => void;
  page: string;
  pageAspect: number;
  placement: Placement | null;
  onPlace: (placement: Placement) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const [capturing, setCapturing] = useState(!signature);
  const [draft, setDraft] = useState<Placement | null>(placement);
  const box =
    signature && (draft ?? defaultPlacement(pageAspect, signature.aspect));

  return (
    <Modal open onClose={onClose} title="Sign this page">
      <div className="sign-dialog">
        {capturing || !signature || !box ? (
          <SignatureCapture
            ink={ink}
            onCapture={(captured) => {
              setSignature(captured);
              setDraft(null);
              setCapturing(false);
            }}
            onCancel={signature ? () => setCapturing(false) : onClose}
          />
        ) : (
          <>
            <SignaturePlacer
              page={page}
              pageAspect={pageAspect}
              signature={signature}
              placement={box}
              onChange={setDraft}
            />
            <p className="muted sign-note">{drawnSignatureNote}</p>
            <div className="file-actions">
              <Button onClick={() => onPlace(box)}>Place signature</Button>
              <Button variant="secondary" onClick={() => setCapturing(true)}>
                Sign again
              </Button>
              {placement && (
                <Button variant="ghost" onClick={onRemove}>
                  Remove from page
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
