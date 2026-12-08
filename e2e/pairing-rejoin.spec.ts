import { expect, test } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";

const connected = { name: /^Connected/ };

/** Pair a phone and wait until the laptop has armed recovery. */
async function pair(laptop: Page, browser: Browser) {
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await laptop.goto("/");
  const link = laptop.getByRole("link", { name: "Open pairing link" });
  const url = await link.getAttribute("href", { timeout: 15000 });
  await phone.goto(url!, { waitUntil: "commit" });
  const digits = phone.getByLabel("Verification code");
  await expect(digits).toHaveText(/^\d{4}$/, { timeout: 12000 });
  const code = await digits.innerText();
  await expect(laptop.getByLabel("Verification code")).toHaveText(code);
  // The laptop reports Connected only once both sides have armed recovery.
  await expect(laptop.getByRole("button", connected)).toBeVisible();
  return { phone, link, url: url!, digits, code };
}

test("reloading the laptop restores both identities and revoking the pairing expires the old QR", async ({
  page: laptop,
  browser,
}) => {
  test.setTimeout(60000);
  const { phone, link, url, digits, code } = await pair(laptop, browser);
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const start = Date.now();
      await laptop.reload({ waitUntil: "commit" });
      await expect(laptop.getByRole("button", connected)).toBeVisible({
        timeout: 10000,
      });
      await expect(laptop.getByLabel("Verification code")).toHaveText(code);
      await expect(digits).toHaveText(code);
      expect(Date.now() - start).toBeLessThan(10000);
    }
    await phone.getByRole("button", { name: "Clipboard", exact: true }).click();
    await expect(
      laptop.getByRole("heading", { name: "Clipboard", exact: true }),
    ).toBeVisible();
    const ticket = await laptop.evaluate(
      () =>
        (
          JSON.parse(sessionStorage.getItem("phonebridge.rejoin") ?? "{}") as {
            id?: string;
          }
        ).id,
    );
    expect(ticket).toMatch(/^[a-f0-9]{64}$/);
    const replace = laptop.getByRole("button", { name: "Pair a new phone" });
    if (!(await replace.isVisible()))
      await laptop.locator(".device-menu .popover-trigger").click();
    await replace.click();
    await expect(link).toBeVisible({ timeout: 15000 });
    expect(await link.getAttribute("href")).not.toBe(url);
    await expect
      .poll(() =>
        laptop.evaluate(
          () => sessionStorage.getItem("phonebridge.rejoin") === null,
        ),
      )
      .toBe(true);
    // The old certificate record is deleted, not just the tab ticket.
    await expect
      .poll(() =>
        laptop.evaluate(
          (id) =>
            new Promise<boolean>((resolve, reject) => {
              const open = indexedDB.open("phonebridge.rejoin", 1);
              open.onerror = () => reject(open.error);
              open.onsuccess = () => {
                const db = open.result;
                const read = db
                  .transaction("identities")
                  .objectStore("identities")
                  .get(id);
                read.onsuccess = () => {
                  db.close();
                  resolve(read.result === undefined);
                };
              };
            }),
          ticket!,
        ),
      )
      .toBe(true);
    await phone.goto(url, { waitUntil: "commit" });
    await expect(phone.getByRole("alert")).toContainText(
      "Pairing link expired",
    );
  } finally {
    await phone.close();
  }
});

test("a rejoin is refused when the phone no longer matches the saved fingerprint", async ({
  page: laptop,
  browser,
}) => {
  test.setTimeout(60000);
  const { phone } = await pair(laptop, browser);
  try {
    // Swap the stored phone pin for another valid fingerprint.
    await laptop.evaluate(async () => {
      const ticket = JSON.parse(
        sessionStorage.getItem("phonebridge.rejoin") ?? "null",
      ) as { id: string } | null;
      if (!ticket) throw new Error("No rejoin ticket");
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("phonebridge.rejoin", 1);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction("identities", "readwrite");
        const store = transaction.objectStore("identities");
        const read = store.get(ticket.id);
        read.onsuccess = () => {
          const record = read.result as { remote: string };
          record.remote =
            (record.remote[0] === "a" ? "b" : "a") + record.remote.slice(1);
          store.put(record, ticket.id);
        };
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error);
      });
      db.close();
    });
    await laptop.reload({ waitUntil: "commit" });
    await expect(laptop.getByRole("alert")).toContainText(
      "Pairing not secure",
      {
        timeout: 15000,
      },
    );
    await expect(laptop.getByRole("button", connected)).toHaveCount(0);
    await expect(laptop.getByLabel("Verification code")).toHaveCount(0);
  } finally {
    await phone.close();
  }
});

test("a duplicated laptop tab pairs on its own and leaves the original connected", async ({
  page: laptop,
  browser,
}) => {
  test.setTimeout(60000);
  const { phone, url, digits, code } = await pair(laptop, browser);
  try {
    // window.open copies sessionStorage, including the rejoin ticket.
    const [copy] = await Promise.all([
      laptop.context().waitForEvent("page"),
      laptop.evaluate(() => void window.open(location.href)),
    ]);
    const copyLink = copy.getByRole("link", { name: "Open pairing link" });
    await expect(copyLink).toBeVisible({ timeout: 15000 });
    expect(await copyLink.getAttribute("href")).not.toBe(url);
    await expect(laptop.getByRole("button", connected)).toBeVisible();
    await expect(digits).toHaveText(code);
    await copy.close();
    // The original tab still owns its identity and can rejoin.
    await laptop.reload({ waitUntil: "commit" });
    await expect(laptop.getByRole("button", connected)).toBeVisible({
      timeout: 10000,
    });
    await expect(laptop.getByLabel("Verification code")).toHaveText(code);
  } finally {
    await phone.close();
  }
});

test("reloading the phone needs a new QR because only the laptop can rejoin", async ({
  page: laptop,
  browser,
}) => {
  test.setTimeout(90000);
  const { phone } = await pair(laptop, browser);
  try {
    await phone.reload({ waitUntil: "commit" });
    await expect(phone.getByRole("alert")).toContainText(
      "Pairing link expired",
      { timeout: 15000 },
    );
    await expect(phone.getByLabel("Verification code")).toHaveCount(0);
    // The laptop holds the room for the 30 s grace, then says the phone left.
    await expect(laptop.getByRole("alert")).toContainText("Connection lost", {
      timeout: 40000,
    });
  } finally {
    await phone.close();
  }
});
