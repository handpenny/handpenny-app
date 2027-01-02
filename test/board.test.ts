import {
  Authority,
  encodeOffer,
  hashText,
  type Listing,
  type Mandate,
  type Numbers,
  type Side,
  sealLimits,
  signOffer,
  TESTNET,
} from "@handpenny/sdk";
import { Keypair } from "@stellar/stellar-sdk";
import { expect, test } from "vitest";
import { readWay } from "../src/lib/board.ts";

const clock = { ledger: 1000, now: 1_800_000_000 };

function seat(side: Side, id: number, limits: Numbers) {
  const agent = Keypair.random();
  const { secret, seals } = sealLimits(side, limits);
  const mandate: Mandate = {
    id,
    side,
    seals,
    owner: Keypair.random().publicKey(),
    agent: agent.publicKey(),
    table: {
      brief: hashText("40 stacking chairs"),
      token: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
      step: 1_000_000n,
      inspectSecs: 3600,
    },
    expiresAt: clock.now + 3600,
    state: { kind: "open" },
  };
  return { mandate, agent, full: Authority.grant(secret, limits) };
}

const buyer = seat("buy", 1, { price: 1500, deposit: 40, days: 30 });
const seller = seat("sell", 2, { price: 1200, deposit: 20, days: 7 });

const offer = async ({ agent, full }: typeof seller, expiresLedger = 1720) =>
  encodeOffer(
    await signOffer({
      contract: TESTNET.contract,
      passphrase: TESTNET.passphrase,
      terms: { buy: 1, sell: 2, price: 1300, deposit: 30, days: 14 },
      authority: full,
      agent: agent.publicKey(),
      sign: agent,
      expiresLedger,
    }),
  );

const left = (reach: string, mandate = seller.mandate): Listing => ({
  mandate,
  notice: { mandate: mandate.id, answers: 1, words: "", reach, place: 1, postedAt: 0 },
});

test("a signed offer on the board is read, with how long it is still good", async () => {
  const way = readWay(left(await offer(seller)), buyer.mandate, clock);
  expect(way).toMatchObject({ kind: "offer", seconds: 3600, offer: { terms: { price: 1300 } } });
});

test("the address of an agent is only read, and not called", () => {
  const way = readWay(left("https://chairs.example/"), buyer.mandate, clock);
  expect(way).toEqual({ kind: "agent", url: "https://chairs.example" });
});

test("nothing else counts, and the page can say why", async () => {
  const good = await offer(seller);
  const cases: [Listing, string][] = [
    [left("call me on 0800 1234"), "neither an offer nor an address"],
    [left("http://chairs.example"), "neither an offer nor an address"],
    [left("https://192.168.1.1"), "neither an offer nor an address"],
    [left(await offer(seller, 1000)), "it has expired"],
    [left(await offer(buyer)), "from our own side"],
    // Somebody else's offer, copied from the board.
    [left(good, { ...seller.mandate, id: 3 }), "it names other mandates"],
  ];
  for (const [listing, problem] of cases) {
    const way = readWay(listing, buyer.mandate, clock);
    expect(way.kind === "nothing" && way.problem).toContain(problem);
  }
});
