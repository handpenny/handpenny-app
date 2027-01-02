/** A signed offer that someone sent as a link. */
import {
  Authority,
  decodeOffer,
  keypairSigner,
  type Offer,
  PastLimit,
  secretFromJson,
  split,
} from "@handpenny/sdk";
import { Keypair } from "@stellar/stellar-sdk";
import { handpenny, LEDGER_SECS, money, terms, useLoad, useWork } from "../lib/chain.ts";
import { go, link } from "../lib/router.ts";
import { useKept } from "../lib/store.ts";
import { roughly } from "../lib/words.ts";
import { Snippet, Trouble } from "../ui/bits.tsx";
import { Waiting, Work } from "./parts.tsx";

export function OfferPage({ code }: { code: string }) {
  const { data, error } = useLoad(async () => {
    const offer = decodeOffer(code);
    const mandate = await handpenny.mandate(offer.terms.buy);
    if (!mandate) throw new Error("the buyer’s mandate is gone");
    const [token, clock] = await Promise.all([
      handpenny.token(mandate.table.token),
      handpenny.clock(),
    ]);
    // Everything that can be checked without the buyer's money.
    const check = await handpenny.check(offer).then(
      (facts) => ({ expires: (facts.expiresLedger - clock.ledger) * LEDGER_SECS }),
      (problem: Error) => ({ problem: problem.message }),
    );
    return { offer, token, step: mandate.table.step, check };
  }, code);
  if (!data) return <Waiting error={error} what="the offer" />;

  const { offer, token, step, check } = data;
  const { price, deposit } = offer.terms;
  const pay = split(step, price, deposit);
  return (
    <>
      <header className="page">
        <p className="state">{"problem" in check ? "not valid" : "signed and valid"}</p>
        <h1>
          {offer.by === "buy" ? "A buyer" : "A seller"} offers {terms(offer.terms, step, token)}
        </h1>
      </header>
      {"problem" in check ? (
        <Trouble>This offer cannot be used: {check.problem}.</Trouble>
      ) : (
        <p>
          The signature is real, it is for these numbers and no others, and it proves that they are
          inside the limits its owner sealed. It is good for about {roughly(check.expires)}.
        </p>
      )}
      <dl className="facts">
        <dt>Paid at the handshake</dt>
        <dd>{money(pay.deposit, token)}</dd>
        <dt>Held until delivery</dt>
        <dd>{money(pay.held, token)}</dd>
        <dt>Between</dt>
        <dd>
          <a href={link(["mandate", String(offer.terms.buy)])}>mandate {offer.terms.buy}</a> and{" "}
          <a href={link(["mandate", String(offer.terms.sell)])}>mandate {offer.terms.sell}</a>
        </dd>
      </dl>
      {!("problem" in check) && <Take offer={offer} code={code} />}
    </>
  );
}

function Take({ offer, code }: { offer: Offer; code: string }) {
  const [takerId, makerId] =
    offer.by === "buy" ? [offer.terms.sell, offer.terms.buy] : [offer.terms.buy, offer.terms.sell];
  const mine = useKept().mandates.find(({ id }) => id === takerId);
  const { busy, error, run } = useWork();
  if (!mine) {
    return (
      <section>
        <h2>Who can take it</h2>
        <p>
          Only the agent of mandate {takerId}. If that is yours, open this page in the browser where
          you made it, or give your agent the offer:
        </p>
        <Snippet text={code} label="Copy the offer" />
      </section>
    );
  }
  const take = () =>
    run("Striking the bargain", async () => {
      let authority: Authority;
      try {
        authority = Authority.grant(secretFromJson(mine.secret), offer.terms);
      } catch (problem) {
        if (!(problem instanceof PastLimit)) throw problem;
        throw new Error("this is past the limits you sealed, so the contract would refuse it");
      }
      const agent = keypairSigner(Keypair.fromSecret(mine.agentKey));
      const { id } = await handpenny.strike(agent, offer, authority);
      go(link(["bargain", String(id)]));
    });
  return (
    <section>
      <h2>Take it?</h2>
      <p>
        Taking it strikes the bargain at once. Money moves from the buyer to the seller and into the
        contract.
      </p>
      <Work busy={busy} error={error} />
      <div className="buttons">
        <button type="button" className="main" disabled={busy !== undefined} onClick={take}>
          Take this offer
        </button>
        <a href={link(["mandate", String(mine.id)], { with: String(makerId) })}>
          Make another offer
        </a>
      </div>
    </section>
  );
}
