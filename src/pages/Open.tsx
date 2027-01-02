/** Open a mandate: say what it is about, seal your limits, and name an agent. */
import { type Plan, TESTNET_XLM } from "@handpenny/agent";
import {
  Authority,
  hashText,
  type Mandate,
  type Numbers,
  parseAmount,
  type Side,
  sealLimits,
  secretToJson,
  type Table,
  type TokenInfo,
} from "@handpenny/sdk";
import { Keypair } from "@stellar/stellar-sdk";
import { type FormEvent, useState } from "react";
import { handpenny, useWork } from "../lib/chain.ts";
import { go, link } from "../lib/router.ts";
import { connectWallet, newTestAccount } from "../lib/signers.ts";
import { keepMandate } from "../lib/store.ts";
import { partWay, visible } from "../lib/words.ts";
import { limitLabels, NumberFields, readTyped, TableFacts, type Typed, Work } from "./parts.tsx";

const DAY = 86_400;
const UNITS = { minutes: 60, hours: 3600, days: DAY };

/** What to fill in first. The buyer's numbers are the lower ones. */
const EXAMPLE: Record<Side, { hope: Typed; limit: Typed }> = {
  buy: {
    hope: { price: "100", deposit: "10", days: "7" },
    limit: { price: "150", deposit: "40", days: "30" },
  },
  sell: {
    hope: { price: "170", deposit: "60", days: "30" },
    limit: { price: "120", deposit: "20", days: "7" },
  },
};

const HOPE_LABELS = {
  price: "First price",
  deposit: "First percent up front",
  days: "First delivery time",
};

/** The other owner's mandate, when this one answers it. */
export interface Invitation {
  mandate: Mandate;
  token: TokenInfo;
  brief: string;
}

export function Open({ invitation, startWith }: { invitation?: Invitation; startWith: Side }) {
  const given = invitation?.mandate;
  const [side, setSide] = useState<Side>(
    given ? (given.side === "buy" ? "sell" : "buy") : startWith,
  );
  const [brief, setBrief] = useState(invitation?.brief ?? "");
  const [tokenAddress, setTokenAddress] = useState<string>(TESTNET_XLM);
  const [step, setStep] = useState("0.1");
  const [inspect, setInspect] = useState({ count: "2", unit: "days" as keyof typeof UNITS });
  const [arbiter, setArbiter] = useState("");
  const [onlyWith, setOnlyWith] = useState("");
  const [lasts, setLasts] = useState("7");
  const [limit, setLimit] = useState(EXAMPLE[side].limit);
  const [hope, setHope] = useState(EXAMPLE[side].hope);
  const [share, setShare] = useState("0.5");
  const [signer, setSigner] = useState<"test" | "wallet">("test");
  const { busy, error, run } = useWork();

  const pickSide = (next: Side) => {
    setSide(next);
    setLimit(EXAMPLE[next].limit);
    setHope(EXAMPLE[next].hope);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run("Checking the numbers", async (say) => {
      const token = invitation?.token ?? (await handpenny.token(tokenAddress.trim()));
      const table: Table = given?.table ?? {
        brief: hashText(brief),
        token: token.address,
        step: parseAmount(step, token.decimals),
        inspectSecs: Math.round(Number(inspect.count) * UNITS[inspect.unit]),
        ...(arbiter.trim() ? { arbiter: arbiter.trim() } : {}),
      };
      if (table.step <= 0n) throw new Error("the price step has to be more than zero");
      const limits = readTyped(limit, table.step, token);
      const plan = planFrom(side, readTyped(hope, table.step, token), limits);
      const { secret, seals } = sealLimits(side, limits);
      const edge = partWay(plan.hope, limits, Number(share));
      // Throws here, before anything is sent, if the numbers do not fit together.
      Authority.grant(secret, edge);

      say(signer === "test" ? "Making you a test account" : "Waiting for your wallet");
      const owner = signer === "test" ? await newTestAccount() : await connectWallet();
      const agentKey = Keypair.random();
      say("Giving your agent some test XLM for its fees");
      const [clock] = await Promise.all([handpenny.clock(), handpenny.fund(agentKey.publicKey())]);
      const expiresAt = given?.expiresAt ?? clock.now + Math.round(Number(lasts) * DAY);

      if (side === "buy") {
        say("Letting the contract take a payment when a bargain is struck");
        // The highest price this table allows, so the allowance gives no hint.
        await handpenny.approve(owner, token.address, table.step * 10_000n, {
          ...clock,
          expiresAt,
        });
      }
      say("Sealing your limits in the contract");
      const { id } = await handpenny.open(owner, {
        agent: agentKey.publicKey(),
        side,
        table,
        seals,
        expiresAt,
        ...(given || onlyWith.trim() ? { onlyWith: given?.owner ?? onlyWith.trim() } : {}),
      });
      const words = invitation?.brief ?? brief;
      keepMandate({
        id,
        secret: secretToJson(secret),
        agentKey: agentKey.secret(),
        brief: words,
        plan,
        edge,
        ...(given ? { answers: given.id } : {}),
      });
      go(link(["mandate", String(id)], given ? { with: String(given.id) } : {}));
    });
  };

  const symbol = invitation?.token.symbol ?? (tokenAddress === TESTNET_XLM ? "XLM" : "");
  return (
    <form className="form" onSubmit={submit}>
      {invitation && given ? (
        <section>
          <h2>What it is about</h2>
          <p className="brief">{visible(invitation.brief)}</p>
          <TableFacts mandate={given} token={invitation.token} />
        </section>
      ) : (
        <>
          <fieldset className="sides">
            <legend>What do you want to do?</legend>
            {(["buy", "sell"] as const).map((each) => (
              <label key={each} className="pick">
                <input
                  type="radio"
                  name="side"
                  checked={side === each}
                  onChange={() => pickSide(each)}
                />
                <span>{each === "buy" ? "Buy something" : "Sell something"}</span>
              </label>
            ))}
          </fieldset>
          <label className="field">
            What is it?
            <textarea
              rows={3}
              required
              value={brief}
              onChange={(event) => setBrief(event.target.value)}
              placeholder="40 stacking chairs, black, steel frame, new. Delivered to …"
            />
            <small>
              Only a hash of this goes on the chain, unless you put it on the board later. The other
              side needs the same words, and the link you send them has them.
            </small>
          </label>
        </>
      )}

      <section>
        <h2>Your limits</h2>
        <p>
          Sealed on the chain. They are kept in this browser and shown to nobody, not even your
          agent.
        </p>
        <NumberFields value={limit} onValue={setLimit} labels={limitLabels(side)} symbol={symbol} />
      </section>

      <section>
        <h2>How your agent bargains</h2>
        <NumberFields value={hope} onValue={setHope} labels={HOPE_LABELS} symbol={symbol} />
        <label className="field">
          How far it may go before it asks you
          <select value={share} onChange={(event) => setShare(event.target.value)}>
            <option value="0.5">Half of the way to my limits</option>
            <option value="0.8">Most of the way</option>
            <option value="1">All the way, without asking</option>
          </select>
        </label>
      </section>

      {!given && (
        <details>
          <summary>Money, deadlines and who decides</summary>
          <div className="grid">
            <label className="field">
              Token contract
              <input
                value={tokenAddress}
                onChange={(event) => setTokenAddress(event.target.value)}
              />
              <small>This is XLM. Any token on Stellar’s test network works.</small>
            </label>
            <label className="field">
              Price step
              <input
                inputMode="decimal"
                value={step}
                onChange={(event) => setStep(event.target.value)}
              />
              <small>The highest price is 10,000 steps.</small>
            </label>
            <div className="field">
              <label htmlFor="inspect">Time to object after delivery</label>
              <span className="pair">
                <input
                  id="inspect"
                  inputMode="numeric"
                  value={inspect.count}
                  onChange={(event) => setInspect({ ...inspect, count: event.target.value })}
                />
                <select
                  aria-label="Unit"
                  value={inspect.unit}
                  onChange={(event) =>
                    setInspect({ ...inspect, unit: event.target.value as keyof typeof UNITS })
                  }
                >
                  {Object.keys(UNITS).map((unit) => (
                    <option key={unit}>{unit}</option>
                  ))}
                </select>
              </span>
            </div>
            <label className="field">
              Days until this closes
              <input
                inputMode="decimal"
                value={lasts}
                onChange={(event) => setLasts(event.target.value)}
              />
              <small>90 at most.</small>
            </label>
            <label className="field">
              Arbiter, if you want one
              <input value={arbiter} onChange={(event) => setArbiter(event.target.value)} />
              <small>An account that splits the balance if you two cannot agree.</small>
            </label>
            <label className="field">
              Only deal with
              <input value={onlyWith} onChange={(event) => setOnlyWith(event.target.value)} />
              <small>The other owner’s account, if you know it.</small>
            </label>
          </div>
        </details>
      )}

      <fieldset className="sides">
        <legend>Who signs for you?</legend>
        <label className="pick">
          <input
            type="radio"
            name="signer"
            checked={signer === "test"}
            onChange={() => setSigner("test")}
          />
          <span>
            A test account in this browser
            <small>Made for you, with 10,000 test XLM.</small>
          </span>
        </label>
        <label className="pick">
          <input
            type="radio"
            name="signer"
            checked={signer === "wallet"}
            onChange={() => setSigner("wallet")}
          />
          <span>
            My Varial wallet
            <small>Set to Testnet. Varial was called Freighter before.</small>
          </span>
        </label>
      </fieldset>

      <Work busy={busy} error={error} />
      <div className="buttons">
        <button type="submit" className="main" disabled={busy !== undefined}>
          Seal my limits and open
        </button>
      </div>
    </form>
  );
}

/** Everything matters equally, and seven offers are enough. The seat file can be edited. */
function planFrom(side: Side, hope: Numbers, limits: Numbers): Plan {
  for (const [field, name] of [
    ["price", "price"],
    ["deposit", "percent up front"],
    ["days", "delivery time"],
  ] as const) {
    const wrong = side === "buy" ? hope[field] > limits[field] : hope[field] < limits[field];
    if (wrong) throw new Error(`your first ${name} is already past your limit`);
  }
  return { hope, care: { price: 1, deposit: 1, days: 1 }, rounds: 7, pace: "steady" };
}
