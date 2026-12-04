/** The guided demo on the laptop home, kept free of React so it can be tested. */
export type DemoStep = "pair" | "scan" | "showing" | "present" | "clipboard";

export type DemoStepInfo = {
  id: DemoStep;
  title: string;
  text: string;
};

export const demoSteps: readonly DemoStepInfo[] = [
  {
    id: "pair",
    title: "Pair your phone",
    text: "Scan the code above with your phone camera and open the link.",
  },
  {
    id: "scan",
    title: "Scan a page",
    text: "On your phone, choose Scan, then Start camera, and hold a page in view.",
  },
  {
    id: "showing",
    title: "Show on screen",
    text: "Turn on Show on screen in Scan, then lay down another page.",
  },
  {
    id: "present",
    title: "Present slides",
    text: "Open the sample slides here, then choose Present on your phone.",
  },
  {
    id: "clipboard",
    title: "Send some text",
    text: "Choose Clipboard on your phone, type a note, and tap Send.",
  },
];

export type DemoProgress = Record<DemoStep, boolean>;

export const noDemoProgress: DemoProgress = {
  pair: false,
  scan: false,
  showing: false,
  present: false,
  clipboard: false,
};

/** Steps only ever complete; leaving a mode never unticks it. */
export function completeStep(
  progress: DemoProgress,
  step: DemoStep,
): DemoProgress {
  return progress[step] ? progress : { ...progress, [step]: true };
}

/** The first step still to do, or null once the whole demo is complete. */
export function nextStep(progress: DemoProgress): DemoStep | null {
  return demoSteps.find(({ id }) => !progress[id])?.id ?? null;
}

/** Which demo step a laptop-side transfer message completes, if any. */
export function stepForTransfer(message: {
  type: string;
  kind?: string;
}): DemoStep | null {
  if (message.type === "scan.meta") return "scan";
  if (message.type === "clip.text") return "clipboard";
  if (message.type === "file.offer" && message.kind === "clip-image")
    return "clipboard";
  return null;
}

/** Files served with the site so the demo works without bringing anything. */
export const demoFiles = {
  slides: {
    href: "/demo/phonebridge-sample-slides.pdf",
    name: "Sample slides",
  },
  page: { href: "/demo/phonebridge-sample-page.pdf", name: "Printable page" },
} as const;
