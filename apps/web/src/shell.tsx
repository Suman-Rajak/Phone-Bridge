import {
  Clipboard,
  Laptop,
  Link2,
  PenLine,
  Presentation,
  QrCode,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Unlink,
} from "lucide-react";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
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
import type { SpeakerState } from "./present/speaker-receiver";
import { PresentCard } from "./present/present-card";
import { useLaptopInk, usePhoneInk } from "./present/ink-state";
import type { Pen } from "./present/ink-state";
import { inkColors, inkWidths } from "@phonebridge/ink";
import {
  DemoChecklist,
  DemoTour,
  readDemoHidden,
  useDemoProgress,
} from "./demo/demo-tour";
import { demoSteps } from "./demo/demo-guide";

const ScanPreview = lazy(() => import("./scanner/scan-preview"));
const ScanInbox = lazy(() => import("./scanner/scan-inbox"));
const FilePanel = lazy(() => import("./files/file-panel"));
const ClipboardPanel = lazy(() => import("./clipboard/clipboard-panel"));
const SpeakerReceiver = lazy(() => import("./present/speaker-receiver"));
const DeckReceiver = lazy(() => import("./present/deck-transfer"));
const Presenter = lazy(() => import("./present/presenter"));
const Clicker = lazy(() => import("./present/clicker"));
const Whiteboard = lazy(() => import("./present/whiteboard"));
const DrawPad = lazy(() => import("./present/draw-pad"));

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

type Tool = "scan" | "present" | "clipboard";

const tools: {
  id: Tool;
  label: string;
  title: string;
  hint: string;
  icon: typeof ScanLine;
}[] = [
  {
    id: "scan",
    label: "Scan",
    title: "Scanner",
    hint: "Pages you capture on your phone land here, ready to edit and export.",
    icon: ScanLine,
  },
  {
    id: "present",
    label: "Present",
    title: "Presenter",
    hint: "Open a PDF on either device, then use your phone as a clicker and pen.",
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
  clicker: "present",
  ink: "present",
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
            <a href="/results">Results</a>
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
            Scan the code with your phone camera. It becomes a scanner, clicker
            and clipboard for this laptop.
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
        <a
          className="inline-flex min-h-touch items-center pr-3 underline md:hidden"
          href="/results"
        >
          Results
        </a>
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
  const [showing, setShowing] = useState(false);
  const [hasTray, setHasTray] = useState(false);
  const [localDeck, setLocalDeck] = useState<File | null>(null);
  const [phoneDeck, setPhoneDeck] = useState<File | null>(null);
  const deck = phoneDeck ?? localDeck;
  const [tool, setTool] = useState<Tool>("scan");
  const [board, setBoard] = useState(false);
  const [deviceOpen, setDeviceOpen] = useState(true);
  const noticeTimer = useRef<number | undefined>(undefined);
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
    noticeTimer.current = window.setTimeout(() => setDeviceOpen(false), 6000);
    return () => window.clearTimeout(noticeTimer.current);
  }, [connected]);
  // Declared before the effects that read it; filled in below.
  const signingRef = useRef<() => boolean>(() => false);
  useEffect(() => {
    // While signing, the phone shows its pad without moving the laptop.
    if (peerMode && !signingRef.current())
      switchTool(toolForPhoneMode[peerMode]);
  }, [peerMode, switchTool]);
  // Drawing needs a surface: without slides, the phone draws on the whiteboard.
  const hasDeck = Boolean(deck);
  useEffect(() => {
    if (peerMode === "ink" && !hasDeck && !signingRef.current()) setBoard(true);
  }, [peerMode, hasDeck]);
  const demo = useDemoProgress(session, {
    connected,
    showing,
    presenting: Boolean(deck),
  });
  const openDeck = useCallback(
    (file: File) => {
      setLocalDeck(file);
      setPhoneDeck(null);
      setBoard(false);
      switchTool("present");
    },
    [switchTool],
  );

  const showSlides = useCallback(() => switchTool("present"), [switchTool]);
  const receiveSlides = useCallback(
    (file: File) => {
      setLocalDeck(null);
      setPhoneDeck(file);
      setBoard(false);
      showSlides();
    },
    [showSlides],
  );
  const liveSession = connected ? session : null;
  const ink = useLaptopInk(liveSession);
  signingRef.current = ink.overlaid;
  useEffect(() => {
    setPhoneDeck(null);
  }, [liveSession]);

  if (!connected && !hasTray)
    return <LaptopHome snapshot={snapshot} reconnect={reconnect} />;

  const active = tools.find(({ id }) => id === tool)!;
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
              onOpenChange={(open) => {
                // The initial notice must never close a manually reopened menu.
                window.clearTimeout(noticeTimer.current);
                setDeviceOpen(open);
              }}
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
            <ScanInbox
              session={liveSession}
              active={tool === "scan"}
              onShowing={setShowing}
              ink={ink}
            />
          </Suspense>
        </div>
        <div className="tool-panel" hidden={tool !== "present"}>
          {liveSession && (
            <Suspense fallback={null}>
              <DeckReceiver
                session={liveSession}
                show={showSlides}
                open={receiveSlides}
              />
            </Suspense>
          )}
          {deck ? (
            <Suspense fallback={<Spinner label="Loading presenter" />}>
              <Presenter
                session={liveSession}
                file={deck}
                close={() => {
                  setPhoneDeck(null);
                  setLocalDeck(null);
                  setBoard(false);
                }}
                ink={ink}
                board={board}
                setBoard={setBoard}
              />
            </Suspense>
          ) : board ? (
            <Suspense fallback={<Spinner label="Loading whiteboard" />}>
              <Whiteboard ink={ink} close={() => setBoard(false)} />
            </Suspense>
          ) : (
            <PresentCard open={openDeck} openBoard={() => setBoard(true)} />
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
    id: "present",
    phoneMode: "clicker",
    label: "Present",
    title: "Presenter",
    icon: Presentation,
    text: "Connect to your laptop to control slides.",
  },
  {
    id: "draw",
    phoneMode: "ink",
    label: "Draw",
    title: "Drawing pad",
    icon: PenLine,
    text: "Connect to your laptop to draw on slides or a whiteboard.",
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
const drawMode = modes.find(({ id }) => id === "draw")!;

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
  const [speaker, setSpeaker] = useState<SpeakerState | null>(null);
  const ink = usePhoneInk(session);
  // The laptop asks for a signature: show the pad, then go back afterwards.
  const signing = ink.surface.kind === "signature";
  const beforeSigning = useRef<(typeof modes)[number] | null>(null);
  useEffect(() => {
    if (signing)
      setMode((current) => {
        if (current.id !== "draw") beforeSigning.current = current;
        return drawMode;
      });
    else if (beforeSigning.current) {
      setMode(beforeSigning.current);
      beforeSigning.current = null;
    }
  }, [signing]);
  // Kept here so the chosen colour and width survive switching tools.
  const [pen, setPen] = useState<Pen>({
    color: inkColors[0].value,
    width: inkWidths[0].value,
  });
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
          <h1 key={mode.id}>
            {signing && mode.id === "draw" ? "Sign here" : mode.title}
          </h1>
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
        {session && phase === "connected" && (
          <Suspense fallback={null}>
            <SpeakerReceiver session={session} update={setSpeaker} />
          </Suspense>
        )}
        {(mode.id !== "clipboard" || phase !== "connected") && (
          <Card
            data-failed={Boolean(failure)}
            className={
              showScanner
                ? "scan-workspace"
                : phase === "connected" && mode.id === "present"
                  ? "present-workspace"
                  : phase === "connected" && mode.id === "draw"
                    ? "present-workspace draw-workspace"
                    : "phone-workspace"
            }
          >
            {failure ? (
              <PairingError failure={failure} />
            ) : phase === "connected" && sas ? (
              <>
                {mode.id === "present" && session && (
                  <Suspense fallback={<Spinner label="Loading presenter" />}>
                    <Clicker session={session} speaker={speaker} />
                  </Suspense>
                )}
                {mode.id === "draw" && session && (
                  <Suspense fallback={<Spinner label="Loading drawing pad" />}>
                    <DrawPad
                      session={session}
                      ink={ink}
                      speaker={speaker}
                      pen={pen}
                      setPen={setPen}
                    />
                  </Suspense>
                )}
                {showScanner && session && (
                  <Suspense fallback={<Spinner label="Loading scanner" />}>
                    <ScanPreview
                      showing={Boolean(snapshot.showOnScreen)}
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
