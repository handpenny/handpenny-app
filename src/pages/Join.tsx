/** Answer someone's mandate: the same goods and rules, from the other side. */
import { hashText } from "@handpenny/sdk";
import { handpenny, useLoad } from "../lib/chain.ts";
import { Trouble } from "../ui/bits.tsx";
import { Open } from "./Open.tsx";
import { Waiting } from "./parts.tsx";

const same = (a: Uint8Array, b: Uint8Array) => a.every((byte, i) => byte === b[i]);

/** `sent` is the description in a link that its owner sent. On the board it is there to read. */
export function Join({ id, sent }: { id: number; sent: string | null }) {
  const { data, error } = useLoad(async () => {
    const mandate = await handpenny.mandate(id);
    if (!mandate) throw new Error(`there is no mandate ${id}`);
    const [token, notice] = await Promise.all([
      handpenny.token(mandate.table.token),
      sent ? undefined : handpenny.notice(id),
    ]);
    return { mandate, token, brief: sent || notice?.words };
  }, `join ${id}`);
  if (!data) return <Waiting error={error} what={`mandate ${id}`} />;

  const { mandate, token, brief } = data;
  const problem = () => {
    if (!brief) {
      return "This link has no description, and there is none on the board. Ask its owner for the whole link.";
    }
    if (!same(hashText(brief), mandate.table.brief)) {
      return "This description is not the one that was sealed on the chain. Do not use it.";
    }
    if (mandate.state.kind !== "open") return "This mandate was already used or closed.";
    if (mandate.expiresAt * 1000 < Date.now()) return "This mandate has expired.";
    return undefined;
  };
  const wrong = problem();
  return (
    <>
      <header className="page">
        <h1>
          {mandate.side === "buy"
            ? "Someone wants to buy this from you"
            : "Someone wants to sell you this"}
        </h1>
        <p>
          Seal limits of your own and name an agent. Then the two agents can haggle. Neither of you
          ever learns how far the other would have gone.
        </p>
      </header>
      {wrong ? (
        <Trouble>{wrong}</Trouble>
      ) : (
        <Open invitation={{ mandate, token, brief: brief ?? "" }} startWith="buy" />
      )}
    </>
  );
}
