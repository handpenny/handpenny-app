/**
 * What this browser keeps for an owner: test keys, sealed limits and the words
 * behind a hash. It stays in local storage and is never sent anywhere.
 */
import type { Plan } from "@handpenny/agent";
import { type Numbers, type OwnerSecretJson, TESTNET } from "@handpenny/sdk";
import { useSyncExternalStore } from "react";

export interface KeptMandate {
  id: number;
  secret: OwnerSecretJson;
  agentKey: string;
  /** The written description, exactly as it was hashed. */
  brief: string;
  plan: Plan;
  /** How far the agent has been allowed to go. */
  edge: Numbers;
  /** The mandate it was opened to answer. */
  answers?: number;
}

interface Kept {
  version: 1;
  /** Another deployment starts its ids again from 1, so the two must not mix. */
  contract: string;
  /** Secret keys of test accounts, by address. */
  keys: Record<string, string>;
  mandates: KeptMandate[];
}

const SHELF = `handpenny:${TESTNET.contract}`;
const EMPTY: Kept = { version: 1, contract: TESTNET.contract, keys: {}, mandates: [] };
const listeners = new Set<() => void>();

/** Check something that came from a file or from storage. */
function read(text: string): Kept {
  const kept = JSON.parse(text) as Partial<Kept>;
  if (kept.version !== 1 || typeof kept.keys !== "object" || !Array.isArray(kept.mandates)) {
    throw new Error("this is not a Handpenny backup");
  }
  if (kept.contract !== TESTNET.contract) {
    throw new Error("this backup is for another Handpenny contract");
  }
  return kept as Kept;
}

function load(): Kept {
  try {
    const text = localStorage.getItem(SHELF);
    return text ? read(text) : EMPTY;
  } catch {
    return EMPTY;
  }
}

let kept = load();

function save(next: Kept): void {
  kept = next;
  localStorage.setItem(SHELF, JSON.stringify(next));
  for (const changed of listeners) changed();
}

export const useKept = () =>
  useSyncExternalStore(
    (changed) => {
      listeners.add(changed);
      return () => listeners.delete(changed);
    },
    () => kept,
  );

export const keptMandate = (id: number) => kept.mandates.find((each) => each.id === id);

export const keyOf = (address: string): string | undefined => kept.keys[address];

export const keepKey = (address: string, secret: string) =>
  save({ ...kept, keys: { ...kept.keys, [address]: secret } });

/** Add a mandate, or replace what was kept for it. */
export const keepMandate = (mandate: KeptMandate) =>
  save({
    ...kept,
    mandates: [...kept.mandates.filter(({ id }) => id !== mandate.id), mandate],
  });

export const backup = () => JSON.stringify(kept, null, 2);

/** Put a backup back. What is here already stays. */
export function restore(text: string): void {
  let from: Kept;
  try {
    from = read(text);
  } catch (error) {
    throw error instanceof SyntaxError ? new Error("this is not a Handpenny backup") : error;
  }
  const here = new Set(kept.mandates.map(({ id }) => id));
  save({
    ...kept,
    keys: { ...from.keys, ...kept.keys },
    mandates: [...kept.mandates, ...from.mandates.filter(({ id }) => !here.has(id))],
  });
}

/** Save a text as a file on the visitor's computer. */
export function download(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}
