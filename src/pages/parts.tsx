/** Pieces that several pages share. */
import { isKnown } from "@handpenny/agent";
import type { Mandate, Numbers, Side, TokenInfo } from "@handpenny/sdk";
import type { ReactNode } from "react";
import { money, priceSteps } from "../lib/chain.ts";
import { duration, LIMIT_WORDS, short } from "../lib/words.ts";
import { Busy, OnChain, Trouble } from "../ui/bits.tsx";

/** Three haggled numbers while someone is typing them. */
export type Typed = Record<keyof Numbers, string>;

export function typed(numbers: Numbers, step: bigint, { decimals, symbol }: TokenInfo): Typed {
  const price = money(step * BigInt(numbers.price), { decimals, symbol, address: "" });
  return {
    price: price.split(" ")[0]?.replaceAll(",", "") ?? "",
    deposit: String(numbers.deposit),
    days: String(numbers.days),
  };
}

/** Read what was typed. Says which one is wrong, and why. */
export function readTyped(text: Typed, step: bigint, token: TokenInfo): Numbers {
  const whole = (field: "deposit" | "days", most: number, what: string) => {
    const value = Number(text[field]);
    if (text[field].trim() === "" || !Number.isInteger(value) || value < 0 || value > most) {
      throw new Error(`${what} has to be a whole number from 0 to ${most}`);
    }
    return value;
  };
  return {
    price: priceSteps(text.price, step, token),
    deposit: whole("deposit", 100, "the percent up front"),
    days: whole("days", 365, "the number of days"),
  };
}

export const PLAIN_LABELS = { price: "Price", deposit: "Up front", days: "Days to deliver" };
export const limitLabels = (side: Side) => LIMIT_WORDS[side];

export function NumberFields({
  value,
  onValue,
  labels,
  symbol,
}: {
  value: Typed;
  onValue: (value: Typed) => void;
  labels: Record<keyof Numbers, string>;
  symbol: string;
}) {
  const units = { price: symbol, deposit: "%", days: "days" };
  return (
    <div className="fields">
      {(["price", "deposit", "days"] as const).map((field) => (
        <label key={field} className="field">
          {labels[field]}
          <span className="unit">
            <input
              inputMode={field === "price" ? "decimal" : "numeric"}
              value={value[field]}
              onChange={(event) => onValue({ ...value, [field]: event.target.value })}
              required
            />
            {units[field]}
          </span>
        </label>
      ))}
    </div>
  );
}

/** What a bargain is paid in. Anybody can make a token and call it XLM, so say which one it is. */
export function Token({ token }: { token: TokenInfo }) {
  if (isKnown(token)) return token.symbol;
  return (
    <>
      a token that calls itself “{token.symbol}” (<OnChain kind="contract" id={token.address} />
      ). Anybody can make one, so look at it first
    </>
  );
}

/** What both owners agreed on before their agents sit down. */
export function TableFacts({
  mandate: { table, onlyWith, expiresAt },
  token,
  children,
}: {
  mandate: Pick<Mandate, "table" | "onlyWith" | "expiresAt">;
  token: TokenInfo;
  children?: ReactNode;
}) {
  return (
    <dl className="facts">
      <dt>Paid in</dt>
      <dd>
        <Token token={token} /> {isKnown(token) && <OnChain kind="contract" id={table.token} />}
      </dd>
      <dt>Prices go in steps of</dt>
      <dd>{money(table.step, token)}</dd>
      <dt>Time to object after delivery</dt>
      <dd>{duration(table.inspectSecs)}</dd>
      <dt>If they cannot agree</dt>
      <dd>
        {table.arbiter ? (
          <>
            <OnChain kind="account" id={table.arbiter} /> decides
          </>
        ) : (
          "Nobody else decides. The money stays held until they do"
        )}
      </dd>
      {onlyWith && (
        <>
          <dt>Only deals with</dt>
          <dd>
            <OnChain kind="account" id={onlyWith} />
          </dd>
        </>
      )}
      <dt>Open until</dt>
      <dd>
        <time dateTime={new Date(expiresAt * 1000).toISOString()}>
          {new Date(expiresAt * 1000).toLocaleString(undefined, {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </time>
      </dd>
      {children}
    </dl>
  );
}

/** A page whose data is on its way, or is not there. */
export function Waiting({ error, what }: { error?: string | undefined; what: string }) {
  return error ? (
    <Trouble>{error}</Trouble>
  ) : (
    <p>
      Reading {what} from Stellar
      <Busy />
    </p>
  );
}

export function Work({ busy, error }: { busy?: string | undefined; error?: string | undefined }) {
  return (
    <div aria-live="polite" className="work">
      {busy && (
        <p>
          {busy}
          <Busy />
        </p>
      )}
      {error && <Trouble>{error}</Trouble>}
    </div>
  );
}

export const STATE_WORDS = {
  open: "open",
  struck: "struck",
  revoked: "revoked",
  delivered: "delivered",
  objected: "objected to",
  paid: "paid in full",
  refunded: "paid back",
  split: "split",
} as const;

export const shortHash = (bytes: Uint8Array) =>
  short(Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(""));
