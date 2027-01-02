import { agent, seat } from "./agents.ts";
import { accessible, dealByHand, expect, invite, join, sitDown, test } from "./people.ts";

test("two owners strike a bargain by hand, and the buyer pays on delivery", async ({ someone }) => {
  const [buyer, seller] = [await someone(), await someone()];
  await dealByHand(buyer, seller);
  await accessible(buyer);

  await seller.goto(buyer.url());
  await seller.getByLabel("Delivery note").fill("Waybill 118, signed at the hall");
  await seller.getByRole("button", { name: "It is delivered" }).click();
  await expect(seller.getByText("Said to be delivered")).toBeVisible();

  await buyer.getByRole("button", { name: "Pay the 97.5 XLM" }).click();
  await expect(buyer.getByText("paid in full")).toBeVisible();
  await expect(buyer.getByText("97.5 XLM on delivery")).toBeVisible();
});

test("the buyer objects, and the two split the balance with a signed link", async ({ someone }) => {
  const [buyer, seller] = [await someone(), await someone()];
  await dealByHand(buyer, seller);
  await seller.goto(buyer.url());
  await seller.getByRole("button", { name: "It is delivered" }).click();
  await expect(seller.getByText("Said to be delivered")).toBeVisible();

  await buyer.reload();
  await buyer.getByLabel("What is wrong").fill("Twelve of the chairs are bent");
  await buyer.getByRole("button", { name: "Object" }).click();
  await expect(buyer.getByText("objected to")).toBeVisible();

  await buyer.getByLabel("To the seller").fill("60");
  await buyer.getByRole("button", { name: "Propose this split" }).click();
  const link = buyer.locator(".snippet code");
  await expect(link).toBeVisible();

  await seller.goto((await link.textContent()) ?? "");
  await expect(seller.getByText("37.5 XLM back to the buyer")).toBeVisible();
  await accessible(seller);
  await seller.getByRole("button", { name: "Agree, as the seller" }).click();
  await expect(seller.getByText("split", { exact: true })).toBeVisible();
  await expect(seller.getByText("37.5 XLM back to the buyer")).toBeVisible();
});

test("two agents haggle with seat files from the site", async ({ someone }, info) => {
  const [buyer, seller] = [await someone(), await someone()];
  // All the way to the limits, because nobody is at the keyboard to answer an agent.
  await sitDown(buyer, seller, "1");
  const sellers = await seat(seller, info.outputPath("seller.json"));
  const running = agent(["serve", "--port", "8791", "--seat", sellers]);
  try {
    await running.says("is at http://localhost:8791");
    const sent = agent([
      "haggle",
      "http://localhost:8791",
      "--seat",
      await seat(buyer, info.outputPath("buyer.json")),
    ]);
    const bargain = /Bargain (\d+) struck/.exec(await sent.says("struck"))?.[1];
    await buyer.goto(`#/bargain/${bargain}`);
    await expect(buyer.getByText("held by the contract")).toBeVisible();
  } finally {
    running.stop();
  }
});

test("a buyer sends their agent from the site to two sellers at once", async ({
  someone,
}, info) => {
  const [buyer, one, two] = [await someone(), await someone(), await someone()];
  // On the live site the browser asks whether it may call agents on this computer.
  if (info.project.use.baseURL?.startsWith("https:"))
    await buyer.context().grantPermissions(["local-network-access"]);
  const { buy, link } = await invite(buyer);
  const sellers = [
    { page: one, port: 8792, id: await join(one, link, "1") },
    { page: two, port: 8793, id: await join(two, link, "1") },
  ];
  const running = [];
  for (const { page, port, id } of sellers) {
    const file = await seat(page, info.outputPath(`seller-${id}.json`));
    running.push(agent(["serve", "--port", String(port), "--seat", file]));
  }
  try {
    for (const each of running) await each.says("is at http://localhost");
    await buyer
      .getByLabel("Where is the seller’s agent?")
      .fill(sellers.map(({ port }) => `localhost:${port}`).join("\n"));
    await buyer.getByRole("button", { name: "See who is there" }).click();
    for (const { id } of sellers)
      await expect(buyer.getByText(`Mandate ${id} sells`)).toBeVisible();
    await accessible(buyer);
    await buyer.getByRole("button", { name: "Send my agent to both" }).click();
    await expect(buyer.getByText("Your agent is haggling")).toBeVisible();

    // It goes on while they look at something else, and finds them there when it is stuck.
    // Half way to the buyer's limits is not enough for these sellers.
    await buyer.getByRole("link", { name: "Yours" }).click();
    const notice = buyer.getByRole("link", { name: `mandate ${buy} needs more room` });
    await expect(notice).toBeVisible({ timeout: 90_000 });
    await expect(buyer).toHaveTitle("Your agent is asking you");
    await accessible(buyer);
    await notice.click();
    await expect(buyer.getByText("Your agent needs more room")).toBeVisible();
    await expect(notice).toBeHidden();
    await accessible(buyer);

    // Somebody who closes the tab now is asked first, and changes their mind.
    const asked = buyer.waitForEvent("dialog");
    await buyer.close({ runBeforeUnload: true });
    const dialog = await asked;
    expect(dialog.type()).toBe("beforeunload");
    await dialog.dismiss();
    await buyer.getByRole("button", { name: "Up to my limits" }).click();

    await expect(buyer).not.toHaveTitle("Your agent is asking you");

    await expect(buyer.getByText("Your agent came back")).toBeVisible({ timeout: 120_000 });
    await expect(buyer.getByText("The others know that it is over.")).toBeVisible();
    await buyer.getByRole("link", { name: "See the bargain" }).click();
    await expect(buyer.getByText("held by the contract")).toBeVisible();
  } finally {
    for (const each of running) each.stop();
  }
});
