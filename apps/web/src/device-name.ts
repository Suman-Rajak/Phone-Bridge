type Role = "host" | "phone";
type HighEntropyNavigator = Navigator & {
  userAgentData?: {
    platform?: string;
    mobile?: boolean;
    getHighEntropyValues?: (hints: string[]) => Promise<{ model?: string }>;
  };
};

/**
 * A friendly label for this device from its user agent, such as "iPhone",
 * "Pixel 8" or "Windows PC". It is coarse on purpose and shown only to the
 * paired peer. Returns undefined when nothing specific is known, so the peer
 * says "your phone" rather than a bare "Phone".
 */
export function friendlyDeviceName(
  userAgent: string,
  role: Role,
  model?: string,
): string | undefined {
  if (role === "phone") {
    if (/iPhone/.test(userAgent)) return "iPhone";
    if (/iPad/.test(userAgent)) return "iPad";
    if (/Android/.test(userAgent)) {
      // Reduced user agents replace the model with "K".
      const fromAgent = /Android [\d.]+; ([^;)]+?)(?: Build\/[^;)]*)?\)/.exec(
        userAgent,
      )?.[1];
      const name = (model || fromAgent || "").trim();
      return name && name !== "K" && name.length <= 40 ? name : undefined;
    }
    return undefined;
  }
  if (/CrOS/.test(userAgent)) return "Chromebook";
  if (/Macintosh|Mac OS X/.test(userAgent)) return "Mac";
  if (/Windows/.test(userAgent)) return "Windows PC";
  if (/Linux/.test(userAgent)) return "Linux computer";
  return undefined;
}

/** Read the label, asking Chromium on Android for the model when it can. */
export async function readDeviceName(role: Role): Promise<string | undefined> {
  const { userAgent, userAgentData } = navigator as HighEntropyNavigator;
  let model: string | undefined;
  if (
    role === "phone" &&
    /Android/.test(userAgent) &&
    typeof userAgentData?.getHighEntropyValues === "function"
  ) {
    try {
      // Never hold up pairing for a nicer name.
      const values = await Promise.race([
        userAgentData.getHighEntropyValues(["model"]),
        new Promise<{ model?: string }>((resolve) =>
          setTimeout(() => resolve({}), 300),
        ),
      ]);
      model = values.model;
    } catch {
      model = undefined;
    }
  }
  return friendlyDeviceName(userAgent, role, model);
}
