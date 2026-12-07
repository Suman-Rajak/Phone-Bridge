import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Smartphone } from "lucide-react";
import { InkCanvas } from "../present/ink-canvas";
import type { LaptopInk } from "../present/ink-state";
import { Button } from "../ui/primitives";
import { renderSignature, signatureAspect } from "./signature-image";
import type { Signature } from "./signature-image";

// Each capture gets a fresh surface so both devices start blank.
let captureSerial = 0;
const previewWidth = 480;

/**
 * Turns the phone into a signature pad while shown, previews the strokes
 * live, and hands back a trimmed signature image.
 */
export function SignatureCapture({
  ink,
  onCapture,
  onCancel,
}: {
  ink: LaptopInk;
  onCapture: (signature: Signature) => void;
  onCancel: () => void;
}) {
  const [surface] = useState(() => "signature-" + ++captureSerial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const { store, overlay, connected } = ink;
  useEffect(() => {
    overlay({ id: surface, kind: "signature", aspect: signatureAspect });
    return () => overlay(null);
  }, [overlay, surface]);
  const subscribe = useCallback(
    (listener: () => void) => store.subscribe(listener),
    [store],
  );
  useSyncExternalStore(subscribe, () => store.version);
  const strokes = store.strokes(surface);

  return (
    <div className="signature-capture">
      <p className="muted">
        {connected
          ? "Sign with your finger on your phone. It shows the signature pad now."
          : "Connect your phone to sign."}
      </p>
      <div
        className="signature-preview"
        role="img"
        aria-label={
          strokes.length
            ? "Your signature so far"
            : "Waiting for your signature"
        }
        style={{ aspectRatio: String(signatureAspect) }}
      >
        {!strokes.length && (
          <span className="signature-waiting">
            <Smartphone aria-hidden="true" />
            Sign on your phone
          </span>
        )}
        <InkCanvas
          store={store}
          surface={surface}
          width={previewWidth}
          height={previewWidth / signatureAspect}
        />
      </div>
      {failed && (
        <p role="alert">The signature couldn’t be prepared. Try again.</p>
      )}
      <div className="file-actions">
        <Button
          disabled={!strokes.length || busy}
          onClick={() => {
            setBusy(true);
            setFailed(false);
            renderSignature(strokes)
              .then((signature) => {
                if (signature) onCapture(signature);
                else setFailed(true);
              })
              .catch(() => setFailed(true))
              .finally(() => setBusy(false));
          }}
        >
          Use this signature
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
