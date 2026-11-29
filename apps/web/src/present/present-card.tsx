import { useRef } from "react";
import { Presentation } from "lucide-react";
import { Button, Card } from "../ui/primitives";

/** Laptop entry point; kept free of pdf.js so it loads with the shell. */
export function PresentCard({ open }: { open: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <Card className="present-card">
      <div>
        <h2>Presenter</h2>
        <p className="muted">
          Open a PDF, then change slides and point from your phone.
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
      <Button variant="secondary" onClick={() => input.current?.click()}>
        <Presentation aria-hidden="true" />
        Present a PDF
      </Button>
    </Card>
  );
}
