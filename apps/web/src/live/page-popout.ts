type PictureWindow = Window & {
  documentPictureInPicture?: {
    requestWindow(options: { width: number; height: number }): Promise<Window>;
  };
};

/** Mirror the current output to a window the user can share in a call. */
export async function openPageWindow(
  canvas: HTMLCanvasElement,
  raw: MediaStream | null,
  onOpen: (win: Window | null, release?: () => void) => void,
): Promise<() => void> {
  const pip = (window as PictureWindow).documentPictureInPicture;
  const win =
    typeof pip?.requestWindow === "function"
      ? await pip.requestWindow({ width: 720, height: 540 })
      : window.open("", "_blank", "popup,width=720,height=540");
  if (!win) throw new Error("Allow pop-ups for PhoneBridge and try again.");
  let captured: MediaStream | undefined,
    closed = false;
  function close() {
    if (closed) return;
    closed = true;
    captured?.getTracks().forEach((t) => t.stop());
    onOpen(null);
    if (!win!.closed) win!.close();
  }
  try {
    if (!raw) {
      if (typeof canvas.captureStream !== "function")
        throw new Error(
          "Open the page in a browser that supports sharing a canvas.",
        );
      captured = canvas.captureStream();
    }
    win.document.title = "PhoneBridge · Live page";
    const video = win.document.createElement("video");
    video.autoplay = true;
    video.playsInline = true;
    video.muted = true;
    video.controls = false;
    win.document.body.style.cssText = "margin:0;background:black";
    video.style.cssText =
      "display:block;width:100vw;height:100vh;object-fit:contain";
    win.document.body.replaceChildren(video);
    video.srcObject = raw ?? captured!;
    win.addEventListener("pagehide", close, { once: true });
    onOpen(win, close);
    await video.play();
    return close;
  } catch (error) {
    close();
    throw error;
  }
}
