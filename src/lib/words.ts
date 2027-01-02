/** Small pieces of text that appear all over the app. Nothing here loads the Stellar SDK. */
import type { Bargain, Numbers, Side } from "@handpenny/sdk";

/** "GABC...WXYZ" */
export const short = (id: string) => (id.length > 14 ? `${id.slice(0, 4)}…${id.slice(-4)}` : id);

export const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? "" : "s"}`;

/** Part of the way from one set of numbers to another, rounded towards the first. */
export function partWay(from: Numbers, to: Numbers, share: number): Numbers {
  const at = (field: keyof Numbers) => from[field] + Math.trunc((to[field] - from[field]) * share);
  return { price: at("price"), deposit: at("deposit"), days: at("days") };
}

const FIELDS = ["price", "deposit", "days"] as const;

/** Whether numbers are inside a limit. A buyer's limit is the most, and a seller's the least. */
export const inside = (side: Side, limit: Numbers, numbers: Numbers): boolean =>
  FIELDS.every((field) =>
    side === "buy" ? numbers[field] <= limit[field] : numbers[field] >= limit[field],
  );

/** As little further than `edge` as it takes to agree to these numbers. */
export function upTo(side: Side, edge: Numbers, numbers: Numbers): Numbers {
  const further = side === "buy" ? Math.max : Math.min;
  const at = (field: keyof Numbers) => further(edge[field], numbers[field]);
  return { price: at("price"), deposit: at("deposit"), days: at("days") };
}

/** The parts of a bargain's price, and where each of them is now. */
export function whereItIs({
  price,
  deposit,
  state,
}: Pick<Bargain, "price" | "deposit" | "state">): {
  kind: "paid" | "held" | "back";
  amount: bigint;
  words: string;
}[] {
  const balance = price - deposit;
  const back = (amount: bigint) => ({ kind: "back" as const, amount, words: "back to the buyer" });
  const paid = (amount: bigint, words: string) => ({ kind: "paid" as const, amount, words });
  const rest = () => {
    switch (state.kind) {
      case "paid":
        return [paid(balance, "on delivery")];
      case "refunded":
        return [back(balance)];
      case "split":
        return [paid(state.toSeller, "to the seller"), back(balance - state.toSeller)];
      default:
        return [{ kind: "held" as const, amount: balance, words: "held by the contract" }];
    }
  };
  return [paid(deposit, "at the handshake"), ...rest()].filter(({ amount }) => amount > 0n);
}

/** What each side would rather avoid, for labels on a limit. */
export const LIMIT_WORDS: Record<Side, Record<keyof Numbers, string>> = {
  buy: {
    price: "The most you would pay",
    deposit: "The most you would pay up front",
    days: "The longest you would wait",
  },
  sell: {
    price: "The least you would take",
    deposit: "The least you need up front",
    days: "The least time you need to deliver",
  },
};

/** Prices in the demo are in tenths of an XLM. */
export const xlm = (price: number) =>
  `${(price / 10).toLocaleString("en-US", { maximumFractionDigits: 1 })} XLM`;

export const inWords = ({ price, deposit, days }: Numbers) =>
  `${xlm(price)}, ${deposit}% up front, ${plural(days, "day")}`;

export const when = (unixSeconds: number) =>
  new Date(unixSeconds * 1000).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

/** "3 days", "1 hour", "45 seconds" */
export function duration(seconds: number): string {
  for (const [size, name] of [
    [86_400, "day"],
    [3600, "hour"],
    [60, "minute"],
  ] as const) {
    if (seconds >= size && seconds % size === 0) return plural(seconds / size, name);
  }
  return seconds > 7200 ? plural(Math.round(seconds / 3600), "hour") : plural(seconds, "second");
}

/** How long something is still good, in a unit that fits. */
export function roughly(seconds: number): string {
  const unit = seconds >= 2 * 86_400 ? 86_400 : seconds >= 7200 ? 3600 : 60;
  return duration(Math.max(60, Math.round(seconds / unit) * unit));
}

/** What a stranger wrote, without characters that nobody sees. Some of them turn text around. */
export const visible = (text: string): string => text.replace(/\p{Cf}|[^\P{Cc}\n]/gu, "");

/** One sentence for a person, from anything that was thrown. */
export function sayError(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  // An address at the start stays as it is.
  return /^https?:/.test(text) ? text : text.charAt(0).toUpperCase() + text.slice(1);
}
