/** One mandate: what it is about, and what its owner can do with it. */
import { seatFile } from "@handpenny/agent";
import {
  Authority,
  encodeAuthority,
  encodeOffer,
  isLive,
  type Mandate,
  PastLimit,
  secretFromJson,
  type TokenInfo,
} from "@handpenny/sdk";
import { type FormEvent, useState } from "react";
import { agentOf } from "../lib/agent.ts";
import { type ForUs, type Other, useBoard } from "../lib/board.ts";
import { handpenny, ledgerIn, terms, useEvery, useLoad, useWork } from "../lib/chain.ts";
import { type Errand, useErrand } from "../lib/errand.ts";
import { AGENT_PACKAGE } from "../lib/links.ts";
import { link, shareable } from "../lib/router.ts";
import { signerFor } from "../lib/signers.ts";
import { download, type KeptMandate, keepMandate, useKept } from "../lib/store.ts";
import { visible } from "../lib/words.ts";
import { Copy, OnChain, Snippet } from "../ui/bits.tsx";
import { Answers, LeaveOffer, Left, PutUp } from "./OnBoard.tsx";
import {
  limitLabels,
  NumberFields,
  PLAIN_LABELS,
  readTyped,
  STATE_WORDS,
  shortHash,
  TableFacts,
  typed,
  Waiting,
  Work,
} from "./parts.tsx";
import { Out, Send } from "./Send.tsx";

const HOUR = 3600;

export function MandatePage({ id, other }: { id: number; other: string | null }) {
  const mine = useKept().mandates.find((each) => each.id === id);
  const { data, error, reload, refresh } = useLoad(async () => {
    const mandate = await handpenny.mandate(id);
    if (!mandate) throw new Error(`there is no mandate ${id}. It may have ended long ago`);
    const [token, notice] = await Promise.all([
      handpenny.token(mandate.table.token),
      // The words are only on the chain if somebody put them on the board.
      mine ? undefined : handpenny.notice(id),
    ]);
    return { mandate, token, notice: notice?.answers === undefined ? notice : undefined };
  }, `mandate ${id}`);
  const errand = useErrand(id);
  // Somebody may take our offer while we look at this page.
  useEvery(20, () => {
    if (mine && data?.mandate.state.kind === "open" && (!errand || errand.end)) void refresh();
  });
  if (!data) return <Waiting error={error} what={`mandate ${id}`} />;

  const { mandate, token, notice } = data;
  const { state, side } = mandate;
  const open = state.kind === "open" && mandate.expiresAt * 1000 > Date.now();
  const words = notice && isLive({ notice, mandate }, Date.now() / 1000) ? notice.words : undefined;
  // Older ones do not know which mandate they answer, and the link they came from does.
  const answering = mine?.answers ?? (Number(other) || undefined);
  return (
    <>
      <header className="page">
        <p className="state">
          {state.kind === "open" && !open ? "expired" : STATE_WORDS[state.kind]}
        </p>
        <h1>
          Mandate {id}: {side === "buy" ? "someone is buying" : "someone is selling"}
        </h1>
        {mine && <p className="brief">{mine.brief}</p>}
        {words && <p className="brief">{visible(words)}</p>}
      </header>
      {state.kind === "struck" && (
        <p className="next">
          It was used.{" "}
          <a href={link(["bargain", String(state.bargain)])}>See bargain {state.bargain}</a>
        </p>
      )}
      {mine && open && (
        <Owner
          mandate={mandate}
          token={token}
          mine={mine}
          answering={answering}
          errand={errand}
          reload={reload}
        />
      )}
      {mine && !open && errand && (
        <Out mandate={mandate} token={token} mine={mine} errand={errand} reload={reload} />
      )}
      {words && (
        <div className="buttons">
          <a className="button main" href={link(["join", String(id)])}>
            Answer it
          </a>
        </div>
      )}
      {!mine && open && !words && (
        <p>
          To answer it you need the link its owner sends you. Only the hash of the description is on
          the chain, and the link has the words.
        </p>
      )}
      <section>
        <h2>On the chain</h2>
        <TableFacts mandate={mandate} token={token}>
          <dt>Owner</dt>
          <dd>
            <OnChain kind="account" id={mandate.owner} />
          </dd>
          <dt>Agent</dt>
          <dd>
            <OnChain kind="account" id={mandate.agent} />
          </dd>
          <dt>Hash of the description</dt>
          <dd>
            <code>{shortHash(mandate.table.brief)}</code>
          </dd>
          <dt>Sealed limits</dt>
          <dd>
            {(["price", "deposit", "days"] as const).map((field) => (
              <code key={field}>{shortHash(mandate.seals[field])} </code>
            ))}
          </dd>
        </TableFacts>
      </section>
    </>
  );
}

interface OwnerProps {
  mandate: Mandate;
  token: TokenInfo;
  mine: KeptMandate;
}

function Owner({
  answering,
  errand,
  reload,
  ...props
}: OwnerProps & {
  /** The mandate that this one was opened to answer. */
  answering: number | undefined;
  errand: Errand | undefined;
  reload: () => Promise<void>;
}) {
  const { mandate, token, mine } = props;
  const { step } = mandate.table;
  const { busy, error, run } = useWork();
  const { board, error: unread, reload: lookAgain } = useBoard(mandate, answering);
  const others = board?.others ?? [];
  const answered = others.filter(({ listing }) => listing.notice.answers === mandate.id);
  const posted = board?.ours !== undefined && board.ours.answers === undefined;
  const offer = (
    <MakeOffer {...props} answering={answering} ours={board?.ours} reload={lookAgain} />
  );
  const invite = shareable(link(["join", String(mandate.id)], { brief: mine.brief }));
  return (
    <>
      <section>
        <h2>Only you can see this</h2>
        <dl className="facts">
          <dt>Your limits</dt>
          <dd>{terms(mine.secret.limits, step, token)}</dd>
          <dt>Your agent may go to</dt>
          <dd>{terms(mine.edge, step, token)}</dd>
        </dl>
      </section>
      {answering === undefined ? (
        <section>
          <h2>1. Invite the other side</h2>
          <p>They open this link, seal limits of their own, and name their agent.</p>
          <Snippet text={invite} label="Copy the link" />
          <PutUp {...props} board={board} reload={lookAgain} />
          <Work error={unread} />
        </section>
      ) : (
        offer
      )}
      {(posted || answered.length > 0) && <Answers {...props} others={answered} />}
      {errand && <Out {...props} errand={errand} reload={reload} />}
      {(!errand || errand.end) && <Agent {...props} answering={answering} others={others} />}
      <Further {...props} />
      {answering === undefined && offer}
      <section>
        <h2>Changed your mind?</h2>
        <p>Closing the mandate also cancels every offer your agent has signed.</p>
        <Work busy={busy} error={error} />
        <div className="buttons">
          <button
            type="button"
            disabled={busy !== undefined}
            onClick={() =>
              run("Closing the mandate", async () => {
                await handpenny.revoke(await signerFor(mandate.owner), mandate.id);
                await reload();
              })
            }
          >
            Close this mandate
          </button>
        </div>
      </section>
    </>
  );
}

/** Hand the agent its seat. */
function Agent({
  answering,
  others,
  ...props
}: OwnerProps & { answering: number | undefined; others: Other[] }) {
  const { mandate, mine } = props;
  const name = `${mandate.side === "buy" ? "buyer" : "seller"}-${mandate.id}.json`;
  const command = (rest: string) => `npx --yes --package=${AGENT_PACKAGE} handpenny ${rest}`;
  const save = () => {
    const authority = Authority.grant(secretFromJson(mine.secret), mine.edge);
    const { agentKey, plan, brief } = mine;
    const seat = seatFile({ mandate, agentKey, authority, plan, brief });
    download(name, JSON.stringify(seat, null, 2));
  };
  const assistant = {
    mcpServers: {
      handpenny: {
        command: "npx",
        args: [
          "--yes",
          `--package=${AGENT_PACKAGE}`,
          "handpenny",
          "mcp",
          "--seat",
          `/full/path/to/${name}`,
        ],
      },
    },
  };
  return (
    <section>
      <h2>2. {answering === undefined ? "Send" : "Or send"} your agent</h2>
      <p>It runs in this tab. It asks you here when it wants to go further than you allowed.</p>
      <Send {...props} others={others} />
      <h3>Or run it somewhere else</h3>
      <p>
        The seat file is all an agent needs: its key, how far it may go today, and how to bargain.
        Your limits are not in it. Keep it private.
      </p>
      <div className="buttons">
        <button type="button" onClick={save}>
          Download the seat file
        </button>
      </div>
      <details>
        <summary>Put it at a URL, where the other side’s agent can find it</summary>
        <Snippet text={command(`serve --seat ${name}`)} />
        <p>If others can reach it at an https address, add that, and the board says where it is:</p>
        <Snippet
          text={`--at https://your-address.example${answering === undefined ? "" : ` --answer ${answering}`}`}
        />
      </details>
      <details>
        <summary>Send it to the other side’s agent</summary>
        <Snippet text={command(`haggle https://their-agent.example --seat ${name}`)} />
        <p>Without an address it goes to everybody who answered you on the board.</p>
      </details>
      <details>
        <summary>Give the seat to your own assistant, over MCP</summary>
        <Snippet text={JSON.stringify(assistant, null, 2)} />
      </details>
    </section>
  );
}

/** Raise the agent's authority with a code. */
function Further({ mandate, token, mine }: OwnerProps) {
  const { step } = mandate.table;
  const [value, setValue] = useState(() => typed(mine.edge, step, token));
  const [code, setCode] = useState<string>();
  const { error, run } = useWork();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setCode(undefined);
    void run("", async () => {
      const edge = readTyped(value, step, token);
      try {
        setCode(encodeAuthority(Authority.grant(secretFromJson(mine.secret), edge)));
      } catch (problem) {
        if (problem instanceof PastLimit) throw new Error("that is past the limits you sealed");
        throw problem;
      }
      keepMandate({ ...mine, edge });
    });
  };
  return (
    <section>
      <h2>Let it go further</h2>
      <p>
        When your agent is stuck it asks you for a code. A code cannot be taken back, so go in small
        steps.
      </p>
      <form onSubmit={submit}>
        <NumberFields
          value={value}
          onValue={setValue}
          labels={limitLabels(mandate.side)}
          symbol={token.symbol}
        />
        <Work error={error} />
        <div className="buttons">
          <button type="submit">Make a code</button>
        </div>
      </form>
      {code && <Snippet text={code} label="Copy the code" />}
    </section>
  );
}

/** Sign an offer by hand, and send it as a link or leave it on the board. */
function MakeOffer({
  mandate,
  token,
  mine,
  answering,
  ours,
  reload,
}: OwnerProps & {
  answering: number | undefined;
  ours: ForUs["ours"];
  reload: () => Promise<void>;
}) {
  const { step } = mandate.table;
  const [partner, setPartner] = useState(String(answering ?? ""));
  const [value, setValue] = useState(() => typed(mine.plan.hope, step, token));
  const [hours, setHours] = useState("24");
  const [offer, setOffer] = useState<{ code: string; to: number }>();
  const { busy, error, run } = useWork();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setOffer(undefined);
    void run("Signing", async () => {
      const numbers = readTyped(value, step, token);
      const id = Number(partner);
      const theirs = Number.isInteger(id) && id > 0 ? await handpenny.mandate(id) : undefined;
      if (!theirs) throw new Error("there is no mandate with that number");
      if (theirs.side === mandate.side) throw new Error(`mandate ${id} is on your own side`);
      let authority: Authority;
      try {
        authority = Authority.grant(secretFromJson(mine.secret), numbers);
      } catch {
        throw new Error("that is past the limits you sealed");
      }
      const [buy, sell] = mandate.side === "buy" ? [mandate.id, id] : [id, mandate.id];
      const clock = await handpenny.clock();
      const signed = await handpenny.offer(
        agentOf(mine),
        { buy, sell, ...numbers },
        authority,
        ledgerIn(clock, Number(hours) * HOUR),
      );
      setOffer({ code: encodeOffer(signed), to: id });
    });
  };
  const address = offer && shareable(link(["offer", offer.code]));
  return (
    <section>
      <h2>{answering === undefined ? "Or make" : "1. Make"} an offer yourself</h2>
      <p>It is signed with your agent’s key. Whoever it is for can strike it until it runs out.</p>
      <form onSubmit={submit}>
        <div className="grid">
          <label className="field">
            Their mandate number
            <input
              inputMode="numeric"
              required
              value={partner}
              onChange={(event) => setPartner(event.target.value)}
            />
          </label>
          <label className="field">
            Good for
            <select value={hours} onChange={(event) => setHours(event.target.value)}>
              <option value="1">1 hour</option>
              <option value="24">1 day</option>
              <option value="72">3 days</option>
            </select>
          </label>
        </div>
        <NumberFields
          value={value}
          onValue={setValue}
          labels={PLAIN_LABELS}
          symbol={token.symbol}
        />
        <Work busy={busy} error={error} />
        <div className="buttons">
          <button type="submit" disabled={busy !== undefined}>
            Sign the offer
          </button>
        </div>
      </form>
      {offer && address && (
        <>
          <div className="snippet">
            <span>
              Your offer is ready. <a href={address}>Look at it</a>, or send the link.
            </span>
            <Copy text={address} label="Copy the link" />
          </div>
          <LeaveOffer
            mine={mine}
            code={offer.code}
            to={offer.to}
            onLeft={async () => {
              await reload();
              setOffer(undefined);
            }}
          />
        </>
      )}
      {ours?.answers !== undefined && (
        <Left mandate={mandate} token={token} mine={mine} ours={ours} reload={reload} />
      )}
    </section>
  );
}
