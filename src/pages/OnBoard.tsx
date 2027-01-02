/** What the page of a mandate shows of the board: our own notice, and who answered it. */
import { decodeOffer, type Mandate, type Notice, type TokenInfo } from "@handpenny/sdk";
import { agentOf } from "../lib/agent.ts";
import type { ForUs, Other } from "../lib/board.ts";
import { handpenny, terms, useWork } from "../lib/chain.ts";
import { link } from "../lib/router.ts";
import type { KeptMandate } from "../lib/store.ts";
import { inside, roughly } from "../lib/words.ts";
import { Work } from "./parts.tsx";

interface Props {
  mandate: Mandate;
  token: TokenInfo;
  mine: KeptMandate;
}

/** Let strangers find this mandate. */
export function PutUp({
  mandate,
  mine,
  board,
  reload,
}: Props & { board: ForUs | undefined; reload: () => Promise<void> }) {
  const { busy, error, run } = useWork();
  const { id, side, onlyWith } = mandate;
  // The contract refuses it, because nobody else could answer.
  if (onlyWith || !board) return null;
  const { ours } = board;
  if (ours?.answers !== undefined) return null;
  const other = side === "buy" ? "seller" : "buyer";
  const act = (what: string, work: () => Promise<unknown>) =>
    run(what, async () => {
      await work();
      await reload();
    });
  return (
    <>
      <h3>{ours ? "It is on the board" : `Or let a ${other} find you`}</h3>
      {ours ? (
        <p>
          Everybody finds it on <a href={link(["board"])}>the board</a>, and any {other} can answer.
        </p>
      ) : (
        <p>
          Put it on <a href={link(["board"])}>the board</a>, where strangers can answer it.
          Everybody can read your description then, and the ledger’s history keeps it. Your limits
          stay sealed.
        </p>
      )}
      <Work busy={busy} error={error} />
      <div className="buttons">
        {ours ? (
          <button
            type="button"
            disabled={busy !== undefined}
            onClick={() => act("Taking it down", () => handpenny.takeDown(agentOf(mine), id))}
          >
            Take it down
          </button>
        ) : (
          <button
            type="button"
            disabled={busy !== undefined}
            onClick={() =>
              act("Putting it on the board", () =>
                handpenny.post(agentOf(mine), id, { words: mine.brief }),
              )
            }
          >
            Put it on the board
          </button>
        )}
      </div>
    </>
  );
}

/** Everybody who answered, and what they want. */
export function Answers({ others, ...props }: Props & { others: Other[] }) {
  return (
    <section>
      <h2>Who answered on the board</h2>
      {others.length === 0 ? (
        <p>Nobody yet. This page looks again every 20 seconds.</p>
      ) : (
        <>
          <ul className="list">
            {others.map((other) => (
              <Answer key={other.listing.mandate.id} {...props} {...other} />
            ))}
          </ul>
          <p>
            Open an offer to take it. Or send your agent below: it talks to those who have one, and
            they have to beat the offers that are here.
          </p>
        </>
      )}
    </section>
  );
}

function Answer({ mandate, token, mine, listing, way }: Props & Other) {
  const { id } = listing.mandate;
  const who = <a href={link(["mandate", String(id)])}>Mandate {id}</a>;
  switch (way.kind) {
    case "offer": {
      const fits = inside(mandate.side, mine.secret.limits, way.offer.terms);
      return (
        <li>
          <a href={link(["offer", way.code])}>
            {terms(way.offer.terms, mandate.table.step, token)}
          </a>
          <span>
            A signed offer from mandate {id}, good for about {roughly(way.seconds)}.{" "}
            {fits ? "It is inside your limits." : "It is past your limits."}
          </span>
        </li>
      );
    }
    case "agent":
      return (
        <li>
          {who}
          <span>
            Has an agent at <code>{way.url}</code>
          </span>
        </li>
      );
    case "nothing":
      return (
        <li>
          {who}
          <span>Left something that cannot be used: {way.problem}.</span>
        </li>
      );
  }
}

/** What our agent left for the owner of another mandate. */
export function Left({
  mandate,
  token,
  mine,
  ours,
  reload,
}: Props & { ours: Notice; reload: () => Promise<void> }) {
  const { busy, error, run } = useWork();
  const { answers, reach } = ours;
  let offer: string | undefined;
  try {
    offer = terms(decodeOffer(reach).terms, mandate.table.step, token);
  } catch {
    // It is the address of our agent.
  }
  return (
    <div className="card">
      <h3>On the board for mandate {answers}</h3>
      {offer ? (
        <p>
          Your offer: <a href={link(["offer", reach])}>{offer}</a>. Sign another one to replace it.
          Taking it down does not cancel it, because somebody may have kept a copy. To cancel it,
          close this mandate.
        </p>
      ) : (
        <p>
          Your agent, at <code>{reach}</code>
        </p>
      )}
      <Work busy={busy} error={error} />
      <div className="buttons">
        <button
          type="button"
          disabled={busy !== undefined}
          onClick={() =>
            run("Taking it down", async () => {
              await handpenny.takeDown(agentOf(mine), mandate.id);
              await reload();
            })
          }
        >
          Take it down
        </button>
      </div>
    </div>
  );
}

/** A signed offer, as a code. Put it where the other owner finds it. */
export function LeaveOffer({
  mine,
  code,
  to,
  onLeft,
}: Pick<Props, "mine"> & { code: string; to: number; onLeft: () => Promise<void> }) {
  const { busy, error, run } = useWork();
  return (
    <>
      <p>
        Or leave it on the board, where the owner of mandate {to} finds it. Everybody can see its
        price, percent up front and days there.
      </p>
      <Work busy={busy} error={error} />
      <div className="buttons">
        <button
          type="button"
          disabled={busy !== undefined}
          onClick={() =>
            run("Leaving it on the board", async () => {
              await handpenny.answer(agentOf(mine), mine.id, to, code);
              await onLeft();
            })
          }
        >
          Leave it on the board
        </button>
      </div>
    </>
  );
}
