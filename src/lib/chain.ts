/** One connection to the contract for every page, and what the pages need on top of it. */
import {
  type Clock,
  formatAmount,
  Handpenny,
  MAX,
  type Numbers,
  parseAmount,
  TESTNET,
  type TokenInfo,
} from "@handpenny/sdk";
import { useCallback, useEffect, useRef, useState } from "react";
import { plural, sayError } from "./words.ts";

export const handpenny = new Handpenny(TESTNET);

/** Seconds per ledger, to turn "for two days" into a ledger number. */
export const LEDGER_SECS = 5;
export const ledgerIn = (clock: Clock, seconds: number) =>
  clock.ledger + Math.floor(seconds / LEDGER_SECS);

export const money = (units: bigint, { decimals, symbol }: TokenInfo) =>
  `${formatAmount(units, decimals)} ${symbol}`;

/** Haggled numbers the way a person would say them. */
export const terms = ({ price, deposit, days }: Numbers, step: bigint, token: TokenInfo) =>
  `${money(step * BigInt(price), token)}, ${deposit}% up front, ${plural(days, "day")}`;

/** Turn a price someone typed into price steps. Says what is wrong if it does not fit. */
export function priceSteps(text: string, step: bigint, token: TokenInfo): number {
  const units = parseAmount(text.replaceAll(",", ""), token.decimals);
  if (units % step !== 0n) throw new Error(`prices go in steps of ${money(step, token)}`);
  const steps = units / step;
  if (steps < 1n) throw new Error("the price has to be more than zero");
  if (steps > BigInt(MAX.price)) {
    throw new Error(`the highest price here is ${money(step * BigInt(MAX.price), token)}`);
  }
  return Number(steps);
}

/** Load something, and load it again on demand. Keeps the old value on screen meanwhile. */
export function useLoad<T>(load: () => Promise<T>, key: string) {
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key });
  const latest = useRef(load);
  latest.current = load;
  const turn = useRef(0);
  const reload = useCallback(async () => {
    const mine = ++turn.current;
    try {
      const data = await latest.current();
      if (mine === turn.current) setState({ key, data });
    } catch (error) {
      if (mine === turn.current) setState({ key, error: sayError(error) });
    }
  }, [key]);
  useEffect(() => {
    void reload();
  }, [reload]);
  /** Load it again without being asked. What is on the screen stays if that fails. */
  const refresh = useCallback(async () => {
    const mine = ++turn.current;
    const data = await latest.current().catch(() => undefined);
    if (data !== undefined && mine === turn.current) setState({ key, data });
  }, [key]);
  // Something loaded for another page is not shown here.
  return state.key === key ? { ...state, reload, refresh } : { key, reload, refresh };
}

/** Do something again and again, while somebody is looking at the page. */
export function useEvery(seconds: number, work: () => unknown): void {
  const latest = useRef(work);
  latest.current = work;
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) void latest.current();
    }, seconds * 1000);
    return () => clearInterval(timer);
  }, [seconds]);
}

/** Run one thing at a time for a button, and remember what went wrong. */
export function useWork() {
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const run = async (what: string, work: (say: (step: string) => void) => Promise<void>) => {
    setBusy(what);
    setError(undefined);
    try {
      await work(setBusy);
    } catch (problem) {
      setError(sayError(problem));
    }
    setBusy(undefined);
  };
  return { busy, error, run };
}
