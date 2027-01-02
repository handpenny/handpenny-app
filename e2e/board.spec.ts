import type { Page } from "@playwright/test";
import { agent, seat } from "./agents.ts";
import { accessible, expect, invite, join, signOffer, test } from "./people.ts";

/** The buyer opens a mandate, and puts it where strangers find it. */
async function post(buyer: Page, share?: string) {
  const { buy } = await invite(buyer, share);
  await buyer.getByRole("button", { name: "Put it on the board" }).click();
  await expect(buyer.getByText("It is on the board")).toBeVisible();
  await expect(buyer.getByText("Nobody yet.")).toBeVisible();
  return buy;
}

/** A seller who knows nothing but the board answers with an offer. */
async function leaveOffer(seller: Page, buy: number, price: string) {
  await signOffer(seller, buy, price);
  await seller.getByRole("button", { name: "Leave it on the board" }).click();
  await expect(seller.getByText(`On the board for mandate ${buy}`)).toBeVisible();
}

test("strangers who only have a browser find each other, and strike", async ({ someone }) => {
  const [buyer, seller] = [await someone(), await someone()];
  const buy = await post(buyer);

  await seller.goto("#/board");
  const notice = seller.locator(`a[href="#/join/${buy}"]`);
  await expect(notice).toContainText("40 stacking chairs");
  await accessible(seller);
  const sell = await join(seller, `#/join/${buy}`);
  await leaveOffer(seller, buy, "130");
  await accessible(seller);

  // It turns up on the buyer's page without a reload.
  const offer = buyer.getByRole("link", { name: "130 XLM, 25% up front, 14 days" });
  await expect(offer).toBeVisible();
  await expect(buyer.getByText(`from mandate ${sell}`)).toContainText("inside your limits");
  await accessible(buyer);
  await offer.click();
  await buyer.getByRole("button", { name: "Take this offer" }).click();
  await expect(buyer.getByText("97.5 XLM held by the contract")).toBeVisible();

  // And the seller sees that it was taken.
  await expect(seller.getByText("It was used.")).toBeVisible();
  await seller.goto("#/board");
  await expect(seller.getByRole("heading", { name: "The board" })).toBeVisible();
  await expect(notice).toBeHidden();
});

test("an agent asks its owner about an offer that does not move", async ({ someone }) => {
  const [buyer, seller] = [await someone(), await someone()];
  const buy = await post(buyer);
  await join(seller, `#/join/${buy}`);
  await leaveOffer(seller, buy, "145");

  await expect(buyer.getByText("Go to the one on the board")).toBeVisible();
  await buyer.getByRole("button", { name: "See who is there" }).click();
  await expect(buyer.getByText("and left an offer: 145 XLM")).toBeVisible();
  await buyer.getByRole("button", { name: "Send my agent" }).click();
  await expect(buyer.getByText("there is nothing to haggle about")).toBeVisible();
  await accessible(buyer);
  await buyer.getByRole("button", { name: "Up to 145 XLM, 25% up front, 18 days" }).click();
  await expect(buyer.getByText("Your agent came back")).toBeVisible();
  await buyer.getByRole("link", { name: "See the bargain" }).click();
  await expect(buyer.getByText("held by the contract")).toBeVisible();
});

test("a buyer's agent goes to everybody who answered, and gets a better price", async ({
  someone,
}, info) => {
  const [buyer, one, two] = [await someone(), await someone(), await someone()];
  // All the way to the limits, so that nobody has to be asked.
  const buy = await post(buyer, "1");
  const [left, online] = await Promise.all([
    join(one, `#/join/${buy}`),
    join(two, `#/join/${buy}`, "1"),
  ]);
  await leaveOffer(one, buy, "149");

  // The second seller's agent is on the internet, as far as the buyer's browser can tell.
  const address = "https://chairs.example.com";
  await buyer.route(`${address}/**`, async (route) => {
    const url = route.request().url().replace(address, "http://localhost:8794");
    await route.fulfill({ response: await route.fetch({ url, timeout: 90_000 }) });
  });
  const file = await seat(two, info.outputPath("seller.json"));
  const place = ["--at", address, "--answer", String(buy)];
  const running = agent(["serve", "--port", "8794", "--seat", file, ...place]);
  try {
    await running.says("finds it on the board");
    await expect(buyer.getByText("Go to all 2 on the board")).toBeVisible();
    await accessible(buyer);
    await buyer.getByRole("button", { name: "See who is there" }).click();
    await expect(buyer.getByText(`Mandate ${left} sells`)).toContainText("left an offer: 149 XLM");
    await expect(buyer.getByText(`Mandate ${online} sells`)).toContainText(address);
    await buyer.getByRole("button", { name: "Send my agent to both" }).click();
    await expect(buyer.getByText(`It is with mandate ${online}.`)).toBeVisible({
      timeout: 120_000,
    });
  } finally {
    running.stop();
  }
});
