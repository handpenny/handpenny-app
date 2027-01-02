/** What the tests do on the site, in the words of the people who would do it. */
import AxeBuilder from "@axe-core/playwright";
import { type Browser, test as base, expect, type Page } from "@playwright/test";

export { expect };

/** Any error in the console fails the test. A blocked script or a failed request shows up there. */
function listen(page: Page, problems: string[]): void {
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
}

export const test = base.extend<{ someone: () => Promise<Page> }>({
  /** A new person with a browser of their own, who shares nothing with the others. */
  someone: async ({ browser }: { browser: Browser }, use) => {
    const problems: string[] = [];
    const pages: Page[] = [];
    await use(async () => {
      const page = await (await browser.newContext()).newPage();
      listen(page, problems);
      pages.push(page);
      return page;
    });
    for (const page of pages) await page.context().close();
    expect(problems).toEqual([]);
  },
});

/** Look for accessibility mistakes that a program can find. */
export async function accessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const found = violations.map(
    ({ id, nodes }) => `${id}: ${nodes.map((n) => n.target).join(", ")}`,
  );
  expect(found).toEqual([]);
}

const BRIEF = "40 stacking chairs, black, steel frame, new. Delivered to the hall in Yaba, Lagos.";

const seal = async (page: Page, share: string) => {
  await page.getByLabel("How far it may go before it asks you").selectOption(share);
  await page.getByRole("button", { name: "Seal my limits and open" }).click();
  const heading = page.getByRole("heading", { name: /^Mandate \d+/ });
  await expect(heading).toBeVisible({ timeout: 90_000 });
  return Number(/\d+/.exec((await heading.textContent()) ?? "")?.[0]);
};

/** The buyer opens a mandate. Gives its number, and the link for a seller. */
export async function invite(buyer: Page, share = "0.5") {
  await buyer.goto("#/open");
  await buyer.getByLabel("What is it?").fill(BRIEF);
  await accessible(buyer);
  const buy = await seal(buyer, share);

  const invitation = buyer.locator("section", { hasText: "Invite the other side" });
  return { buy, link: (await invitation.locator("code").textContent()) ?? "" };
}

/** A seller opens the link, and a mandate for the same goods. */
export async function join(seller: Page, link: string, share = "0.5") {
  await seller.goto(link);
  await expect(seller.getByText("Someone wants to buy this from you")).toBeVisible();
  await expect(seller.getByText(BRIEF)).toBeVisible();
  return seal(seller, share);
}

/** The buyer opens a mandate, and the seller answers it from the link. */
export async function sitDown(buyer: Page, seller: Page, share = "0.5") {
  const { buy, link } = await invite(buyer, share);
  return { buy, sell: await join(seller, link, share) };
}

/** The seller signs an offer for mandate `buy`, and gets a link to it. */
export async function signOffer(seller: Page, buy: number, price: string) {
  const form = seller.locator("section", { hasText: "make an offer yourself" });
  await expect(form.getByLabel("Their mandate number")).toHaveValue(String(buy));
  await form.getByLabel("Price").fill(price);
  await form.getByLabel("Up front").fill("25");
  await form.getByLabel("Days to deliver").fill("14");
  await form.getByRole("button", { name: "Sign the offer" }).click();
  const offer = form.getByRole("link", { name: "Look at it" });
  await expect(offer).toBeVisible();
  return (await offer.getAttribute("href")) ?? "";
}

/** The seller signs an offer by hand, and the buyer takes it. Ends on the bargain's page. */
export async function dealByHand(buyer: Page, seller: Page) {
  const ids = await sitDown(buyer, seller);
  await buyer.goto(await signOffer(seller, ids.buy, "130"));
  await expect(buyer.getByText("signed and valid")).toBeVisible();
  await accessible(buyer);
  await buyer.getByRole("button", { name: "Take this offer" }).click();
  await expect(buyer.getByRole("heading", { name: /^Bargain \d+/ })).toBeVisible();
  await expect(buyer.getByText("97.5 XLM held by the contract")).toBeVisible();
  return ids;
}
