/** The board: what strangers want to buy and sell, newest first. */
import { type Listing, TESTNET, type TokenInfo } from "@handpenny/sdk";
import { useState } from "react";
import { handpenny, useLoad, useWork } from "../lib/chain.ts";
import { link } from "../lib/router.ts";
import { useKept } from "../lib/store.ts";
import { visible, when } from "../lib/words.ts";
import { OnChain } from "../ui/bits.tsx";
import { Token, Waiting, Work } from "./parts.tsx";

interface Part {
  rows: (Listing & { token: TokenInfo })[];
  /** Ask for the ones before this place to see more. */
  before?: number | undefined;
}

async function read(from?: number): Promise<Part> {
  const { listings, before } = await handpenny.notices(from);
  const rows = await Promise.all(
    listings.map(async (listing) => {
      // One broken token must not hide what the others have put up.
      const token = await handpenny.token(listing.mandate.table.token).catch(() => undefined);
      return token && { ...listing, token };
    }),
  );
  return { rows: rows.filter((row) => row !== undefined), before };
}

export function Board() {
  const { data, error } = useLoad(() => read(), "board");
  const [older, setOlder] = useState<Part[]>([]);
  const { busy, error: problem, run } = useWork();
  const parts = data ? [data, ...older] : [];
  const rows = parts.flatMap((part) => part.rows);
  const before = parts.at(-1)?.before;
  return (
    <>
      <header className="page">
        <h1>The board</h1>
        <p>
          What people want to buy and sell right now. Pick one, seal limits of your own, and leave
          an offer or send your agent. Nobody checks what is written here, and nobody can take it
          down but its owner’s agent. It is a contract of its own,{" "}
          {TESTNET.board && <OnChain kind="contract" id={TESTNET.board} />}, and holds no money.
        </p>
      </header>
      {!data ? (
        <Waiting error={error} what="the board" />
      ) : (
        <section aria-label="Notices">
          {rows.length === 0 ? (
            <p>There is nothing on it right now.</p>
          ) : (
            <ul className="list notices">
              {rows.map((row) => (
                <Row key={row.mandate.id} {...row} />
              ))}
            </ul>
          )}
          <Work busy={busy} error={problem} />
          {before !== undefined && (
            <div className="buttons">
              <button
                type="button"
                disabled={busy !== undefined}
                onClick={() =>
                  run("Reading older ones", async () => {
                    const next = await read(before);
                    setOlder((all) => [...all, next]);
                  })
                }
              >
                Show older ones
              </button>
            </div>
          )}
        </section>
      )}
      <section>
        <h2>Put up something yourself</h2>
        <p>
          Open a mandate first. On its page there is a button that puts it here, for everybody to
          answer.
        </p>
        <div className="buttons">
          <a className="button main" href={link(["open"])}>
            Open a mandate
          </a>
        </div>
      </section>
    </>
  );
}

function Row({ notice, mandate, token }: Part["rows"][number]) {
  const { id, side, expiresAt } = mandate;
  const mine = useKept().mandates.some((each) => each.id === id);
  return (
    <li className={side}>
      <b>{side === "buy" ? "Wanted" : "For sale"}</b>
      <a href={link([mine ? "mandate" : "join", String(id)])}>{visible(notice.words)}</a>
      <span>
        {mine ? "This one is yours. " : ""}Paid in <Token token={token} />. Open until{" "}
        {when(expiresAt)}.
      </span>
    </li>
  );
}
