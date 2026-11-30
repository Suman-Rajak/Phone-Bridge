import { expect, test } from "vitest";
import { friendlyDeviceName } from "./device-name";

const pixel =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";
const reduced =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";

test("names phones from their user agent and model hint", () => {
  expect(friendlyDeviceName(pixel, "phone")).toBe("Pixel 8");
  expect(friendlyDeviceName(reduced, "phone")).toBeUndefined();
  expect(friendlyDeviceName(reduced, "phone", "SM-S918B")).toBe("SM-S918B");
  expect(
    friendlyDeviceName(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
      "phone",
    ),
  ).toBe("iPhone");
  expect(friendlyDeviceName("Mozilla/5.0 (X11)", "phone")).toBeUndefined();
});

test("names laptops by platform", () => {
  expect(
    friendlyDeviceName("Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "host"),
  ).toBe("Windows PC");
  expect(
    friendlyDeviceName(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
      "host",
    ),
  ).toBe("Mac");
  expect(
    friendlyDeviceName("Mozilla/5.0 (X11; CrOS x86_64 14541.0.0)", "host"),
  ).toBe("Chromebook");
  expect(friendlyDeviceName("Mozilla/5.0 (X11; Linux x86_64)", "host")).toBe(
    "Linux computer",
  );
});
