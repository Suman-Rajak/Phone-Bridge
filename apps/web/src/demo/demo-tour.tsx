import {
  Camera,
  Check,
  Clipboard,
  Download,
  Presentation,
  ScanLine,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { PairingSession } from "@phonebridge/rtc";
import { Button, ButtonLink, Card, ErrorState } from "../ui/primitives";
import {
  completeStep,
  demoFiles,
  demoSteps,
  nextStep,
  noDemoProgress,
  stepForTransfer,
  type DemoProgress,
  type DemoStep,
} from "./demo-guide";

const stepIcons: Record<DemoStep, typeof Camera> = {
  pair: Smartphone,
  scan: ScanLine,
  live: Camera,
  present: Presentation,
  clipboard: Clipboard,
};

const hiddenKey = "phonebridge.demo-guide";

function readHidden() {
  try {
    return localStorage.getItem(hiddenKey) === "hidden";
  } catch {
    // Storage can be blocked; the guide then simply shows again next visit.
    return false;
  }
}

function saveHidden() {
  try {
    localStorage.setItem(hiddenKey, "hidden");
  } catch {
    // Hiding still works for this visit without storage.
  }
}

/** Ticks demo steps as the laptop sees them happen. */
export function useDemoProgress(
  session: PairingSession | null,
  state: { connected: boolean; live: boolean; presenting: boolean },
) {
  const [progress, setProgress] = useState<DemoProgress>(noDemoProgress);
  const { connected, live, presenting } = state;
  useEffect(() => {
    if (connected) setProgress((current) => completeStep(current, "pair"));
  }, [connected]);
  useEffect(() => {
    if (live) setProgress((current) => completeStep(current, "live"));
  }, [live]);
  useEffect(() => {
    if (presenting) setProgress((current) => completeStep(current, "present"));
  }, [presenting]);
  useEffect(
    () =>
      session?.observeTransfers({
        control(message) {
          const step = stepForTransfer(message);
          if (step) setProgress((current) => completeStep(current, step));
        },
      }),
    [session],
  );
  return progress;
}

function DemoDownloads() {
  return (
    <div className="demo-downloads">
      {Object.values(demoFiles).map(({ href, name }) => (
        <ButtonLink key={href} href={href} download>
          <Download aria-hidden="true" />
          {name} <span className="muted">PDF</span>
        </ButtonLink>
      ))}
    </div>
  );
}

/** Laptop home, below the QR code: what to try once the phone is paired. */
export function DemoTour() {
  return (
    <>
      <section className="demo-tour" aria-labelledby="demo-tour-title">
        <div className="demo-tour-intro">
          <h2 id="demo-tour-title">Try it in 60 seconds</h2>
          <p className="muted">
            After pairing, try these four things. Use any page, or print our
            sample.
          </p>
        </div>
        <ol>
          {demoSteps
            .filter(({ id }) => id !== "pair")
            .map(({ id, title, text }) => {
              const Icon = stepIcons[id];
              return (
                <li key={id}>
                  <span className="icon-tile">
                    <Icon aria-hidden="true" />
                  </span>
                  <p className="step-title">{title}</p>
                  <p className="muted">{text}</p>
                </li>
              );
            })}
        </ol>
        <DemoDownloads />
      </section>
      <footer className="home-footer">
        <p>
          <ShieldCheck aria-hidden="true" />
          Your phone and laptop connect directly. Nothing is uploaded or stored.
        </p>
        <a href="/built-with-codex">Built with Codex</a>
        <a href="/diagnostics">Check what this browser supports</a>
      </footer>
    </>
  );
}

/** After pairing: a short checklist that ticks itself off as the demo runs. */
export function DemoChecklist({
  progress,
  openSlides,
}: {
  progress: DemoProgress;
  openSlides: (file: File) => void;
}) {
  const [hidden, setHidden] = useState(readHidden);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  if (hidden) return null;
  const next = nextStep(progress);
  const done = demoSteps.filter(({ id }) => progress[id]).length;

  async function openSampleSlides() {
    setLoading(true);
    setFailed(false);
    try {
      const response = await fetch(demoFiles.slides.href);
      if (!response.ok) throw new Error("The sample slides are missing.");
      const blob = await response.blob();
      openSlides(
        new File([blob], "phonebridge-sample-slides.pdf", {
          type: "application/pdf",
        }),
      );
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="demo-checklist">
      <div className="demo-checklist-heading">
        <h2>{next ? "Quick demo" : "Demo complete"}</h2>
        <p className="muted" role="status">
          {done} of {demoSteps.length} done
        </p>
      </div>
      <ol>
        {demoSteps.map(({ id, title, text }) => (
          <li
            key={id}
            data-done={progress[id]}
            aria-current={id === next ? "step" : undefined}
          >
            <span className="demo-check" aria-hidden="true">
              {progress[id] && <Check />}
            </span>
            <div>
              <p className="step-title">
                {title}
                <span className="sr-only">
                  {progress[id] ? ", done" : ", not done yet"}
                </span>
              </p>
              {id === next && <p className="muted">{text}</p>}
            </div>
          </li>
        ))}
      </ol>
      {!progress.present && (
        <Button
          variant={next === "present" ? "primary" : "secondary"}
          disabled={loading}
          onClick={() => void openSampleSlides()}
        >
          <Presentation aria-hidden="true" />
          {loading ? "Opening slides…" : "Open sample slides"}
        </Button>
      )}
      {failed && (
        <ErrorState
          title="Couldn’t open the sample slides"
          description="Download them below and choose Present a PDF."
        />
      )}
      {failed ? (
        <DemoDownloads />
      ) : (
        !progress.scan && (
          <a className="demo-link" href={demoFiles.page.href} download>
            <Download aria-hidden="true" />
            Print a sample page to scan
          </a>
        )
      )}
      <Button
        variant="ghost"
        size="small"
        onClick={() => {
          saveHidden();
          setHidden(true);
        }}
      >
        Hide demo
      </Button>
    </Card>
  );
}
