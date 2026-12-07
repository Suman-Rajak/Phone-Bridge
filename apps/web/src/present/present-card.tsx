import { useRef, useState } from "react";
import { PenLine, Presentation } from "lucide-react";
import { Button, Card, ErrorState } from "../ui/primitives";
import { fetchSampleSlides } from "../demo/demo-tour";

/** Laptop entry point; kept free of pdf.js so it loads with the shell. */
export function PresentCard({
  open,
  openBoard,
}: {
  open: (file: File) => void;
  openBoard: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <Card className="present-card">
      <div>
        <h2>Presenter</h2>
        <p className="muted">
          Open a PDF, then change slides, point and draw from your phone. Or
          start with a blank whiteboard.
        </p>
      </div>
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        aria-label="PDF to present"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) open(file);
        }}
      />
      <div className="file-actions">
        <Button onClick={() => input.current?.click()}>
          <Presentation aria-hidden="true" />
          Present a PDF
        </Button>
        <Button
          variant="secondary"
          disabled={loading}
          onClick={() => {
            setLoading(true);
            setFailed(false);
            fetchSampleSlides()
              .then(open, () => setFailed(true))
              .finally(() => setLoading(false));
          }}
        >
          {loading ? "Opening slides…" : "Use sample slides"}
        </Button>
        <Button variant="secondary" onClick={openBoard}>
          <PenLine aria-hidden="true" />
          Open whiteboard
        </Button>
      </div>
      {failed && (
        <ErrorState
          title="Couldn’t open the sample slides"
          description="Check your connection and try again."
        />
      )}
    </Card>
  );
}
