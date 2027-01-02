import { expect, test } from "vitest";
import {
  duration,
  inside,
  inWords,
  partWay,
  plural,
  roughly,
  sayError,
  short,
  upTo,
  visible,
  whereItIs,
} from "../src/lib/words.ts";

test("durations use the biggest unit that fits", () => {
  const cases: [number, string][] = [
    [86_400, "1 day"],
    [3 * 86_400, "3 days"],
    [3600, "1 hour"],
    [120, "2 minutes"],
    [45, "45 seconds"],
    [86_400 + 1, "24 hours"],
  ];
  for (const [seconds, words] of cases) expect(duration(seconds)).toBe(words);
});

test("numbers the way a person would say them", () => {
  expect(inWords({ price: 1385, deposit: 25, days: 1 })).toBe("138.5 XLM, 25% up front, 1 day");
  expect(plural(0, "bargain")).toBe("0 bargains");
});

test("what is left of an offer is said in whole minutes, hours or days", () => {
  const cases: [number, string][] = [
    [3, "1 minute"],
    [2990, "50 minutes"],
    [3570, "1 hour"],
    [86_310, "1 day"],
    [100_000, "28 hours"],
    [259_000, "3 days"],
  ];
  for (const [seconds, words] of cases) expect(roughly(seconds)).toBe(words);
});

test("a stranger's words have no characters that nobody sees, and keep their lines", () => {
  expect(visible("40 chairs\u202e, \u200bnew\u0007\nin Yaba 👍")).toBe(
    "40 chairs, new\nin Yaba 👍",
  );
});

test("the agent is allowed just enough for an offer, and no number goes back", () => {
  const offer = { price: 1300, deposit: 20, days: 14 };
  const buyer = { price: 1250, deposit: 25, days: 18 };
  expect(inside("buy", buyer, offer)).toBe(false);
  const more = upTo("buy", buyer, offer);
  expect(more).toEqual({ price: 1300, deposit: 25, days: 18 });
  expect(inside("buy", more, offer)).toBe(true);
  // A seller's limits are the least it takes.
  const seller = { price: 1350, deposit: 15, days: 21 };
  expect(inside("sell", seller, offer)).toBe(false);
  expect(upTo("sell", seller, offer)).toEqual({ price: 1300, deposit: 15, days: 14 });
});

test("part of the way never goes past the first number or the last, on either side", () => {
  const buyer = [
    { price: 1000, deposit: 10, days: 7 },
    { price: 1500, deposit: 40, days: 30 },
  ] as const;
  expect(partWay(...buyer, 0)).toEqual(buyer[0]);
  expect(partWay(...buyer, 1)).toEqual(buyer[1]);
  expect(partWay(...buyer, 0.5)).toEqual({ price: 1250, deposit: 25, days: 18 });
  // A seller comes down. Rounding must not give away a day more than was asked for.
  const seller = [buyer[1], { price: 1200, deposit: 15, days: 7 }] as const;
  expect(partWay(...seller, 0.5)).toEqual({ price: 1350, deposit: 28, days: 19 });
});

test("every unit of the price is somewhere, whatever becomes of a bargain", () => {
  const price = 1_300_000_000n;
  const deposit = 325_000_000n;
  const shown = (state: Parameters<typeof whereItIs>[0]["state"], up = deposit) => {
    const parts = whereItIs({ price, deposit: up, state });
    expect(parts.reduce((sum, { amount }) => sum + amount, 0n)).toBe(price);
    return parts.map(({ kind, amount, words }) => `${kind} ${amount / 100_000n}: ${words}`);
  };
  const first = "paid 3250: at the handshake";
  expect(shown({ kind: "struck" })).toEqual([first, "held 9750: held by the contract"]);
  expect(shown({ kind: "objected" })).toEqual([first, "held 9750: held by the contract"]);
  expect(shown({ kind: "paid" })).toEqual([first, "paid 9750: on delivery"]);
  expect(shown({ kind: "refunded" })).toEqual([first, "back 9750: back to the buyer"]);
  expect(shown({ kind: "split", toSeller: 600_000_000n })).toEqual([
    first,
    "paid 6000: to the seller",
    "back 3750: back to the buyer",
  ]);
  // Parts that are nothing are left out.
  expect(shown({ kind: "split", toSeller: 0n })).toEqual([first, "back 9750: back to the buyer"]);
  expect(shown({ kind: "paid" }, price)).toEqual(["paid 13000: at the handshake"]);
});

test("errors become one sentence, and long ids are cut in the middle", () => {
  expect(sayError(new Error("the wallet said no"))).toBe("The wallet said no");
  expect(sayError("odd")).toBe("Odd");
  expect(sayError("https://a.example is shut")).toBe("https://a.example is shut");
  expect(short("CDPEZJVZRKU2SGKL453BIHTTKALULHL6")).toBe("CDPE…LHL6");
  expect(short("XLM")).toBe("XLM");
});
