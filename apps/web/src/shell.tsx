import {
  Camera,
  Clipboard,
  Laptop,
  Link2,
  Presentation,
  QrCode,
  ScanLine,
  Smartphone,
} from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import type { PairingSnapshot } from "@phonebridge/rtc";
import type { RetakeRequest } from "./scanner/scan-transfer";
import {
  ConnectedBanner,
  ConnectedCard,
  PairingCode,
  PairingError,
  PairingStatus,
  usePairing,
  VerificationCode,
} from "./pairing";
import { Brand, Button, Card, EmptyState, Spinner } from "./ui/primitives";
import { PresentCard } from "./present/present-card";
import { DemoChecklist, DemoTour, useDemoProgress } from "./demo/demo-tour";

const LiveCamera = lazy(() => import("./live/live-camera"));
const LivePage = lazy(() => import("./live/live-page"));
const ScanPreview = lazy(() => import("./scanner/scan-preview"));
const ScanInbox = lazy(() => import("./scanner/scan-inbox"));
const FilePanel = lazy(() => import("./files/file-panel"));
const ClipboardPanel = lazy(() => import("./clipboard/clipboard-panel"));
const Presenter = lazy(() => import("./present/presenter"));
const Clicker = lazy(() => import("./present/clicker"));

function AppHeader({ snapshot }: { snapshot: PairingSnapshot }) {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <Brand />
        <PairingStatus snapshot={snapshot} />
      </div>
    </header>
  );
}

const pairingSteps = [
  {
    icon: Laptop,
    title: "Keep this tab open",
    text: "This is where your phone’s tools will appear.",
  },
  {
    icon: Smartphone,
    title: "Open your phone’s camera",
    text: "Point it at the code when it appears.",
  },
  {
    icon: Link2,
    title: "Tap the link on your phone",
    text: "Both devices stay in the browser.",
  },
];

export function LaptopShell() {
  const { snapshot, session, reconnect } = usePairing("host");
  const { failure, phase, sas, url } = snapshot;
  const connected = phase === "connected";
  const cameraStream = connected ? snapshot.cameraStream : undefined;
  const [hasTray, setHasTray] = useState(false);
  const [deck, setDeck] = useState<File | null>(null);
  useEffect(() => {
    if (connected) setHasTray(true);
  }, [connected]);
  const demo = useDemoProgress(session, {
    connected,
    live: Boolean(cameraStream),
    presenting: Boolean(deck),
  });

  return (
    <div className="app-shell">
      <AppHeader snapshot={snapshot} />
      <main
        className="laptop-main"
        data-connected={connected}
        data-home={!connected && !hasTray}
        data-live={Boolean(cameraStream) && !deck}
        data-presenting={Boolean(deck)}
      >
        <div className="intro">
          <h1>
            {deck
              ? "Presenter"
              : cameraStream
                ? "Document camera"
                : connected
                  ? "Scanner"
                  : "Connect your phone"}
          </h1>
          {!connected && (
            <p>
              Use your phone as a scanner, document camera, clicker, or
              clipboard right from your browser.
            </p>
          )}
        </div>
        <div className="laptop-side">
          <Card className="pairing-card" data-phase={phase}>
            {failure ? (
              <PairingError failure={failure} reconnect={reconnect} />
            ) : connected && sas ? (
              <ConnectedCard peerName={snapshot.peerName} sas={sas} />
            ) : (
              <>
                {url && phase === "waiting" ? (
                  <PairingCode key={url} url={url} />
                ) : (
                  <div className="pairing-illustration" aria-hidden="true">
                    <QrCode />
                  </div>
                )}
                <h2>Scan with your phone camera. No app needed.</h2>
                <p className="pairing-live" role="status">
                  <span className="live-dot" aria-hidden="true" />
                  {phase === "connecting"
                    ? "Connecting to your phone…"
                    : url
                      ? "Waiting for your phone"
                      : "Preparing your pairing code…"}
                </p>
              </>
            )}
          </Card>
          {(connected || hasTray) && (
            <DemoChecklist progress={demo} openSlides={setDeck} />
          )}
          {(connected || hasTray) && (
            <Suspense fallback={<Spinner label="Loading clipboard" />}>
              <ClipboardPanel
                session={connected ? session : null}
                role="host"
              />
            </Suspense>
          )}
          {(connected || hasTray) && (
            <Suspense fallback={<Spinner label="Loading files" />}>
              <FilePanel session={connected ? session : null} allowDrop />
            </Suspense>
          )}
          {(connected || hasTray) && <PresentCard open={setDeck} />}
        </div>
        {deck && (
          <Suspense fallback={<Spinner label="Loading presenter" />}>
            <Presenter
              session={connected ? session : null}
              file={deck}
              close={() => setDeck(null)}
            />
          </Suspense>
        )}
        {(connected || hasTray) && (
          <Suspense fallback={<Spinner label="Loading scanner" />}>
            <ScanInbox session={connected ? session : null} />
          </Suspense>
        )}
        {cameraStream && !deck && (
          <Suspense fallback={<Spinner label="Loading live page" />}>
            <LivePage
              stream={cameraStream}
              locked={Boolean(snapshot.cameraLocked)}
            />
          </Suspense>
        )}
        {!connected && !hasTray && (
          <section
            className="pairing-steps"
            aria-labelledby="pairing-steps-title"
          >
            <h2 id="pairing-steps-title">How it works</h2>
            <ol>
              {pairingSteps.map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <span className="icon-tile">
                    <Icon aria-hidden="true" />
                  </span>
                  <div>
                    <p className="step-title">{title}</p>
                    <p className="muted">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
        {!connected && !hasTray && <DemoTour />}
      </main>
    </div>
  );
}

const modes = [
  {
    id: "scan",
    label: "Scan",
    title: "Scanner",
    icon: ScanLine,
    text: "Connect to your laptop to scan a document.",
  },
  {
    id: "live",
    label: "Live",
    title: "Document camera",
    icon: Camera,
    text: "Connect to your laptop to share a live view.",
  },
  {
    id: "present",
    label: "Present",
    title: "Presenter",
    icon: Presentation,
    text: "Connect to your laptop to control slides.",
  },
  {
    id: "clipboard",
    label: "Clipboard",
    title: "Clipboard",
    icon: Clipboard,
    text: "Connect to your laptop to share text and files.",
  },
] as const;
const clipboardMode = modes.find(({ id }) => id === "clipboard")!;

export function PhoneShell({ room }: { room: string }) {
  const [mode, setMode] = useState<(typeof modes)[number]>(modes[0]);
  const { snapshot, session } = usePairing("phone", room);
  const { failure, phase, sas } = snapshot;
  const showScanner = phase === "connected" && mode.id === "scan";
  const [retake, setRetake] = useState<RetakeRequest | null>(null);
  useEffect(
    () =>
      session?.observeTransfers({
        control(message) {
          if (message.type === "scan.retake") {
            setRetake({ scanId: message.scanId, requestId: message.id });
            setMode(modes[0]);
          }
        },
      }),
    [session],
  );
  const completeRetake = useCallback((requestId: string) => {
    setRetake((request) => (request?.requestId === requestId ? null : request));
  }, []);
  const Icon = mode.icon;

  return (
    <div className="app-shell phone-shell">
      <AppHeader snapshot={snapshot} />
      <main className="phone-main">
        {/* Without a connection the tools cannot work, so drop them. */}
        <h1>{failure ? "Not connected" : mode.title}</h1>
        {phase === "connected" && (
          <ConnectedBanner peerName={snapshot.peerName} />
        )}
        {session && (
          <Suspense
            fallback={
              mode.id === "clipboard" ? (
                <Spinner label="Loading clipboard" />
              ) : null
            }
          >
            <ClipboardPanel
              session={phase === "connected" ? session : null}
              role="phone"
              visible={mode.id === "clipboard"}
              showClipboard={() => setMode(clipboardMode)}
            />
          </Suspense>
        )}
        {session && (
          <Suspense
            fallback={
              mode.id === "clipboard" ? <Spinner label="Loading files" /> : null
            }
          >
            <FilePanel
              session={phase === "connected" ? session : null}
              visible={mode.id === "clipboard"}
              showFiles={() => setMode(clipboardMode)}
            />
          </Suspense>
        )}
        <Card
          data-failed={Boolean(failure)}
          className={
            showScanner || mode.id === "live"
              ? "scan-workspace"
              : phase === "connected" && mode.id === "present"
                ? "present-workspace"
                : "phone-workspace"
          }
        >
          {failure ? (
            <PairingError failure={failure} />
          ) : phase === "connected" && sas ? (
            <>
              {mode.id === "live" && session && (
                <Suspense fallback={<Spinner label="Loading camera" />}>
                  <LiveCamera
                    session={session}
                    reduced={(snapshot.cameraScale ?? 1) > 1}
                  />
                </Suspense>
              )}
              {mode.id === "present" && session && (
                <Suspense fallback={<Spinner label="Loading presenter" />}>
                  <Clicker session={session} />
                </Suspense>
              )}
              {showScanner && session && (
                <Suspense fallback={<Spinner label="Loading scanner" />}>
                  <ScanPreview
                    session={session}
                    retake={retake}
                    completeRetake={completeRetake}
                  />
                </Suspense>
              )}
              <VerificationCode sas={sas} />
            </>
          ) : (
            <EmptyState
              icon={<Icon />}
              title="Waiting for your laptop"
              description={mode.text}
            />
          )}
        </Card>
      </main>
      <div
        className="mode-bar"
        role="group"
        aria-label="Phone tools"
        hidden={Boolean(failure)}
      >
        {modes.map((item) => (
          <Button
            key={item.id}
            variant="ghost"
            className="mode-button"
            aria-pressed={mode.id === item.id}
            onClick={() => setMode(item)}
          >
            <item.icon aria-hidden="true" />
            {item.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
