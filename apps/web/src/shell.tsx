import {
  Camera,
  Clipboard,
  Laptop,
  Link2,
  Presentation,
  QrCode,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Unlink,
} from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type {
  PairingFailure,
  PairingSnapshot,
  PhoneMode,
} from "@phonebridge/rtc";
import type { RetakeRequest } from "./scanner/scan-transfer";
import {
  ConnectedBanner,
  ConnectedCard,
  failures,
  PairingCode,
  PairingError,
  PairingStatus,
  usePairing,
  VerificationCode,
} from "./pairing";
import { Brand, Button, Card, EmptyState, Spinner } from "./ui/primitives";
import { Modal } from "./ui/overlay";
import { Popover } from "./ui/popover";
import { ThemeSwitch } from "./ui/theme-switch";
import { withViewTransition } from "./ui/view-transition";
import { PresentCard } from "./present/present-card";
import {
  DemoChecklist,
  DemoTour,
  readDemoHidden,
  useDemoProgress,
} from "./demo/demo-tour";
import { demoSteps } from "./demo/demo-guide";

const LiveCamera = lazy(() => import("./live/live-camera"));
const LivePage = lazy(() => import("./live/live-page"));
const ScanPreview = lazy(() => import("./scanner/scan-preview"));
const ScanInbox = lazy(() => import("./scanner/scan-inbox"));
const FilePanel = lazy(() => import("./files/file-panel"));
const ClipboardPanel = lazy(() => import("./clipboard/clipboard-panel"));
const Presenter = lazy(() => import("./present/presenter"));
const Clicker = lazy(() => import("./present/clicker"));

/** A floating glass bar: brand on the left, page controls in the middle. */
function AppHeader({
  snapshot,
  center,
  end,
}: {
  snapshot: PairingSnapshot;
  center?: ReactNode;
  end?: ReactNode;
}) {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <Brand />
        {center}
        <div className="app-header-end">
          {end}
          <ThemeSwitch />
          <PairingStatus snapshot={snapshot} />
        </div>
      </div>
    </header>
  );
}

const pairingSteps = [
  {
    icon: Laptop,
    title: "Keep this tab open",
    text: "Your phone’s tools appear here.",
  },
  {
    icon: Smartphone,
    title: "Scan the code",
    text: "Use your phone’s camera app.",
  },
  {
    icon: Link2,
    title: "Tap the link",
    text: "Both devices stay in the browser.",
  },
];

type Tool = "scan" | "live" | "present" | "clipboard";

const tools: {
  id: Tool;
  label: string;
  title: string;
  hint: string;
  icon: typeof Camera;
}[] = [
  {
    id: "scan",
    label: "Scan",
    title: "Scanner",
    hint: "Pages you capture on your phone land here, ready to edit and export.",
    icon: ScanLine,
  },
  {
    id: "live",
    label: "Live camera",
    title: "Document camera",
    hint: "Show a page live, straightened and cleaned up as you move it.",
    icon: Camera,
  },
  {
    id: "present",
    label: "Present",
    title: "Presenter",
    hint: "Open a PDF here, then change slides and point from your phone.",
    icon: Presentation,
  },
  {
    id: "clipboard",
    label: "Clipboard & files",
    title: "Clipboard and files",
    hint: "Send text, images and files between your phone and this laptop.",
    icon: Clipboard,
  },
];

/** The laptop follows the tool the phone has open. */
const toolForPhoneMode: Record<PhoneMode, Tool> = {
  scan: "scan",
  doccam: "live",
  clicker: "present",
  ink: "scan",
  clipboard: "clipboard",
};

function PairingCardContent({
  snapshot,
  reconnect,
  pairNew = false,
}: {
  snapshot: PairingSnapshot;
  reconnect: () => void;
  /** Offer to drop this phone and show a fresh code for another one. */
  pairNew?: boolean;
}) {
  const { failure, phase, sas, url } = snapshot;
  if (failure) return <PairingError failure={failure} reconnect={reconnect} />;
  if (phase === "connected" && sas)
    return (
      <>
        <ConnectedCard peerName={snapshot.peerName} sas={sas} />
        {pairNew && (
          <Button variant="secondary" onClick={reconnect}>
            <QrCode aria-hidden="true" />
            Pair a new phone
          </Button>
        )}
      </>
    );
  return (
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
  );
}

function LaptopHome({
  snapshot,
  reconnect,
}: {
  snapshot: PairingSnapshot;
  reconnect: () => void;
}) {
  const [demo, setDemo] = useState(false);
  return (
    <div className="app-shell home-shell">
      <AppHeader
        snapshot={snapshot}
        center={
          <nav className="site-nav" aria-label="Site">
            <button type="button" onClick={() => setDemo(true)}>
              Try the demo
            </button>
            <a href="/built-with-codex">Built with Codex</a>
            <a href="/diagnostics">Browser check</a>
          </nav>
        }
      />
      <main className="home">
        <div className="home-hero">
          <span className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            No app · No account · Nothing uploaded
          </span>
          <h1>
            Connect <em>your phone</em>
          </h1>
          <p>
            Scan the code with your phone camera. It becomes a scanner, document
            camera, clicker and clipboard for this laptop.
          </p>
        </div>
        <div className="hero-orb">
          <Card className="pairing-card hero-card" data-phase={snapshot.phase}>
            <PairingCardContent snapshot={snapshot} reconnect={reconnect} />
          </Card>
        </div>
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
      </main>
      <footer className="home-footer">
        <p>
          <ShieldCheck aria-hidden="true" />
          Your phone and laptop connect directly. Nothing is uploaded or stored.
        </p>
      </footer>
      <Modal
        open={demo}
        onClose={() => setDemo(false)}
        title="Try it in 60 seconds"
      >
        <DemoTour />
      </Modal>
    </div>
  );
}

export function LaptopShell() {
  const { snapshot, session, reconnect } = usePairing("host");
  const { phase, peerMode, sas } = snapshot;
  const connected = phase === "connected";
  const cameraStream = connected ? snapshot.cameraStream : undefined;
  const [hasTray, setHasTray] = useState(false);
  const [deck, setDeck] = useState<File | null>(null);
  const [tool, setTool] = useState<Tool>("scan");
  const [deviceOpen, setDeviceOpen] = useState(true);
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoHidden, setDemoHidden] = useState(readDemoHidden);
  const switchTool = useCallback(
    (next: Tool) => withViewTransition(() => setTool(next)),
    [],
  );
  useEffect(() => {
    if (connected) setHasTray(true);
  }, [connected]);
  // Show who joined (and the code to compare) for a moment, then tuck it into
  // the header chip. Without a connection the card stays open to reconnect.
  useEffect(() => {
    setDeviceOpen(true);
    if (!connected) return;
    const timer = setTimeout(() => setDeviceOpen(false), 6000);
    return () => clearTimeout(timer);
  }, [connected]);
  useEffect(() => {
    if (peerMode) switchTool(toolForPhoneMode[peerMode]);
  }, [peerMode, switchTool]);
  useEffect(() => {
    if (cameraStream) switchTool("live");
  }, [cameraStream, switchTool]);
  const demo = useDemoProgress(session, {
    connected,
    live: Boolean(cameraStream),
    presenting: Boolean(deck),
  });
  const openDeck = useCallback(
    (file: File) => {
      setDeck(file);
      switchTool("present");
    },
    [switchTool],
  );

  if (!connected && !hasTray)
    return <LaptopHome snapshot={snapshot} reconnect={reconnect} />;

  const active = tools.find(({ id }) => id === tool)!;
  const liveSession = connected ? session : null;
  const done = demoSteps.filter(({ id }) => demo[id]).length;
  return (
    <div className="app-shell app-frame">
      <AppHeader
        snapshot={snapshot}
        center={
          <nav className="tool-tabs" aria-label="Tools">
            <ul>
              {tools.map(({ id, label, icon: Icon }) => (
                <li key={id}>
                  <button
                    type="button"
                    className="tool-tab"
                    aria-current={id === tool ? "page" : undefined}
                    onClick={() => switchTool(id)}
                  >
                    <Icon aria-hidden="true" />
                    <span>{label}</span>
                    {id === "live" && cameraStream && (
                      <span className="tool-live" aria-label="Streaming" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        }
        end={
          <>
            {!demoHidden && (
              <Popover
                className="demo-menu"
                title="Quick demo"
                open={demoOpen}
                onOpenChange={setDemoOpen}
                trigger={
                  <>
                    <Sparkles aria-hidden="true" />
                    <span>Quick demo</span>
                    <span className="menu-badge">
                      {done}/{demoSteps.length}
                    </span>
                  </>
                }
              >
                <DemoChecklist
                  progress={demo}
                  openSlides={(file) => {
                    setDemoOpen(false);
                    openDeck(file);
                  }}
                  onHide={() => {
                    setDemoOpen(false);
                    setDemoHidden(true);
                  }}
                />
              </Popover>
            )}
            <Popover
              className="device-menu"
              title="Connection"
              open={deviceOpen}
              onOpenChange={setDeviceOpen}
              trigger={
                <>
                  <Smartphone aria-hidden="true" />
                  <span>
                    {connected
                      ? (snapshot.peerName ?? "Phone")
                      : "Not connected"}
                  </span>
                  {connected && sas && (
                    <span className="menu-badge">{sas}</span>
                  )}
                </>
              }
            >
              <Card className="pairing-card device-card" data-phase={phase}>
                <PairingCardContent
                  snapshot={snapshot}
                  reconnect={reconnect}
                  pairNew
                />
              </Card>
            </Popover>
          </>
        }
      />
      <main className="tool-stage" data-tool={tool}>
        <div className="stage-heading" key={tool}>
          <h1>{active.title}</h1>
          <p>{active.hint}</p>
        </div>
        <div className="tool-panel" hidden={tool !== "scan"}>
          <Suspense fallback={<Spinner label="Loading scanner" />}>
            <ScanInbox session={liveSession} />
          </Suspense>
        </div>
        <div className="tool-panel" hidden={tool !== "live"}>
          {cameraStream ? (
            <Suspense fallback={<Spinner label="Loading live page" />}>
              <LivePage
                stream={cameraStream}
                locked={Boolean(snapshot.cameraLocked)}
              />
            </Suspense>
          ) : (
            <Card className="stage-empty">
              <EmptyState
                icon={<Camera />}
                title="No live camera yet"
                description="On your phone, choose Live and tap Share live camera. The page appears here, straightened."
              />
            </Card>
          )}
        </div>
        <div className="tool-panel" hidden={tool !== "present"}>
          {deck ? (
            <Suspense fallback={<Spinner label="Loading presenter" />}>
              <Presenter
                session={liveSession}
                file={deck}
                close={() => setDeck(null)}
              />
            </Suspense>
          ) : (
            <PresentCard open={openDeck} />
          )}
        </div>
        <div
          className="tool-panel clipboard-grid"
          hidden={tool !== "clipboard"}
        >
          <Suspense fallback={<Spinner label="Loading clipboard" />}>
            <ClipboardPanel session={liveSession} role="host" />
          </Suspense>
          <Suspense fallback={<Spinner label="Loading files" />}>
            <FilePanel session={liveSession} allowDrop />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

const modes = [
  {
    id: "scan",
    phoneMode: "scan",
    label: "Scan",
    title: "Scanner",
    icon: ScanLine,
    text: "Connect to your laptop to scan a document.",
  },
  {
    id: "live",
    phoneMode: "doccam",
    label: "Live",
    title: "Document camera",
    icon: Camera,
    text: "Connect to your laptop to share a live view.",
  },
  {
    id: "present",
    phoneMode: "clicker",
    label: "Present",
    title: "Presenter",
    icon: Presentation,
    text: "Connect to your laptop to control slides.",
  },
  {
    id: "clipboard",
    phoneMode: "clipboard",
    label: "Clipboard",
    title: "Clipboard",
    icon: Clipboard,
    text: "Connect to your laptop to share text and files.",
  },
] as const;
const clipboardMode = modes.find(({ id }) => id === "clipboard")!;

/** Phone: what happened and exactly how to get going again. */
function PhoneDisconnected({ failure }: { failure: PairingFailure }) {
  const { title, description } = failures[failure];
  return (
    <main className="phone-lost">
      <span className="phone-lost-icon" aria-hidden="true">
        <Unlink />
      </span>
      <div role="alert" className="phone-lost-copy">
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <ol className="phone-lost-steps">
        <li>
          <span>Open the PhoneBridge tab on your laptop.</span>
        </li>
        <li>
          <span>
            Choose <strong>Pair a new phone</strong> or{" "}
            <strong>Reconnect</strong>.
          </span>
        </li>
        <li>
          <span>Scan the new code with your camera.</span>
        </li>
      </ol>
      <Button
        variant="secondary"
        size="large"
        onClick={() => window.location.reload()}
      >
        <RefreshCw aria-hidden="true" />
        Try this link again
      </Button>
    </main>
  );
}

export function PhoneShell({ room }: { room: string }) {
  const [mode, setMode] = useState<(typeof modes)[number]>(modes[0]);
  const { snapshot, session } = usePairing("phone", room);
  const { failure, phase, sas } = snapshot;
  const showScanner = phase === "connected" && mode.id === "scan";
  const [retake, setRetake] = useState<RetakeRequest | null>(null);
  // The laptop follows whichever tool is open here.
  useEffect(() => {
    session?.sendMode(mode.phoneMode);
  }, [session, mode.phoneMode]);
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

  if (failure)
    return (
      <div className="app-shell phone-shell">
        <AppHeader snapshot={snapshot} />
        <PhoneDisconnected failure={failure} />
      </div>
    );

  return (
    <div className="app-shell phone-shell">
      <AppHeader snapshot={snapshot} />
      <main className="phone-main">
        <div className="phone-heading">
          <h1 key={mode.id}>{mode.title}</h1>
          {phase === "connected" && sas && (
            <VerificationCode sas={sas} compact />
          )}
        </div>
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
        {(mode.id !== "clipboard" || phase !== "connected") && (
          <Card
            data-failed={Boolean(failure)}
            className={
              showScanner || (phase === "connected" && mode.id === "live")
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
              </>
            ) : (
              <EmptyState
                key={mode.id}
                icon={<Icon />}
                title="Waiting for your laptop"
                description={mode.text}
              />
            )}
          </Card>
        )}
      </main>
      <div className="mode-bar" role="group" aria-label="Phone tools">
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
