/** Send an agent to the other side's agent from this page, and watch it haggle. */
import type { Mandate, Numbers, TokenInfo } from "@handpenny/sdk";
import { type FormEvent, useEffect, useRef, useState } from "react";
import type { SpeakerChoice } from "../demo/state.ts";
import { ready, SpeakerPicker } from "../home/Speaker.tsx";
import { readAddresses } from "../lib/addresses.ts";
import type { Other } from "../lib/board.ts";
import { terms, useWork } from "../lib/chain.ts";
import {
  answer,
  callBack,
  type Errand,
  type Question,
  type Stall,
  send,
  type Visit,
  visit,
} from "../lib/errand.ts";
import { link } from "../lib/router.ts";
import { speakerFor } from "../lib/speaker.ts";
import type { KeptMandate } from "../lib/store.ts";
import { partWay, plural, upTo } from "../lib/words.ts";
import { Busy, Trouble } from "../ui/bits.tsx";
import { Said } from "../ui/Said.tsx";
import { Work } from "./parts.tsx";

interface Props {
  mandate: Mandate;
  token: TokenInfo;
  mine: KeptMandate;
}

/** Where are they, and who is there? `others` are on the board for us. */
export function Send({ mandate, token, mine, others }: Props & { others: Other[] }) {
  const [text, setText] = useState("");
  const [withBoard, setWithBoard] = useState(true);
  const [found, setFound] = useState<Visit[]>();
  const [choice, setChoice] = useState<SpeakerChoice>({ kind: "template" });
  const { busy, error, run } = useWork();
  const other = mandate.side === "buy" ? "seller" : "buyer";
  const useful = others.filter(({ way }) => way.kind !== "nothing");
  const board = withBoard ? useful.map(({ listing }) => listing) : [];
  const stalls = (found ?? []).flatMap(({ stall }): Stall[] => (stall ? [stall] : []));
  const look = (event: FormEvent) => {
    event.preventDefault();
    setFound(undefined);
    void run("Asking who is there", async () => {
      // Those on the board are enough. Without them there has to be an address.
      const typed = board.length > 0 && text.trim() === "" ? [] : readAddresses(text);
      setFound(await visit(mandate, typed, board));
    });
  };
  const go = () =>
    run("Sending your agent", async () => send(mandate, mine, stalls, await speakerFor(choice)));
  return (
    <form onSubmit={look}>
      {useful.length > 0 && (
        <label className="pick">
          <input
            type="checkbox"
            checked={withBoard}
            onChange={(event) => {
              setWithBoard(event.target.checked);
              setFound(undefined);
            }}
          />
          <span>
            Go to {useful.length === 1 ? "the one" : `all ${useful.length}`} on the board
            <small>{useful.map(({ listing }) => `Mandate ${listing.mandate.id}`).join(", ")}</small>
          </span>
        </label>
      )}
      <label className="field">
        Where is the {other}’s agent?
        <textarea
          rows={2}
          required={board.length === 0}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setFound(undefined);
          }}
        />
        <small>
          An address that starts with https://, or http://localhost if it runs on this computer.
          Enter several, each on its own line, and your agent talks to all of them and takes the
          best offer.
        </small>
      </label>
      {found && (
        <ul className="found">
          {found.map(({ where, url, stall, problem }) => (
            <li key={where}>
              {stall ? (
                <>
                  <a href={link(["mandate", String(stall.theirs.id)])}>Mandate {stall.theirs.id}</a>{" "}
                  {stall.theirs.side === "buy" ? "buys" : "sells"} exactly this
                  {"offer" in stall ? (
                    <>, and left an offer: {terms(stall.offer.terms, mandate.table.step, token)}.</>
                  ) : (
                    <>
                      . <code>{url}</code>
                    </>
                  )}
                </>
              ) : (
                <Trouble>
                  {where.startsWith("mandate") && `We cannot bargain with ${where}. `}
                  {problem}
                </Trouble>
              )}
            </li>
          ))}
        </ul>
      )}
      <Work busy={busy} error={error} />
      {stalls.length > 0 && <SpeakerPicker choice={choice} onChoice={setChoice} />}
      <div className="buttons">
        {stalls.length > 0 ? (
          <button
            type="button"
            className="main"
            disabled={busy !== undefined || !ready(choice)}
            onClick={go}
          >
            Send my agent{["", "", " to both"][stalls.length] ?? ` to all ${stalls.length}`}
          </button>
        ) : (
          <button type="submit" className="main" disabled={busy !== undefined}>
            See who is there
          </button>
        )}
      </div>
    </form>
  );
}

/** The agent is out, or came back. */
export function Out({
  mandate,
  token,
  mine,
  errand,
  reload,
}: Props & { errand: Errand; reload: () => Promise<void> }) {
  const { others, said, lost, question, end } = errand;
  const many = others.length > 1;
  const top = useRef<HTMLElement>(null);
  // In braces, because some browsers give back a promise here, and React would call it.
  useEffect(() => {
    top.current?.scrollIntoView({ block: "start" });
  }, []);
  // The bargain changed the mandate, and this page shows it.
  const over = end !== undefined;
  useEffect(() => {
    if (over) void reload();
  }, [over, reload]);

  const lines = said.map(({ who, by, text, numbers, replaced }) => ({
    by,
    who:
      by === mandate.side
        ? `Your agent${many ? `, to ${who}` : ""}`
        : `The agent of mandate ${who}`,
    text,
    signed: numbers && terms(numbers, mandate.table.step, token),
    replaced,
  }));
  return (
    <section ref={top} className="out">
      <h2>{over ? "Your agent came back" : "Your agent is haggling"}</h2>
      {!over && (
        <p>It runs in this tab, so keep it open. You can look at other pages of this site.</p>
      )}
      <Said lines={lines}>
        {!over && !question && (
          <li className="typing">
            <Busy />
          </li>
        )}
      </Said>
      {lost.map(({ who, why }) => (
        <p key={who}>
          The talk with mandate {who} broke off: {why}.
        </p>
      ))}
      {question && <Ask question={question} mandate={mandate} token={token} mine={mine} />}
      {end?.at === "struck" && (
        <div className="card">
          <h3>Bargain {end.bargain} is struck</h3>
          {many && <p>It is with mandate {end.who}. The others know that it is over.</p>}
          <p>
            <a href={link(["bargain", String(end.bargain)])}>See the bargain</a>
          </p>
        </div>
      )}
      {end?.at === "nothing" && (
        <p className="next">No bargain. Nothing was paid, and your mandate is still open.</p>
      )}
      {end?.at === "failed" && <Trouble>{end.message}</Trouble>}
      {end?.at === "stopped" && (
        <p>
          You called it back. Offers that it has signed stay good for about ten minutes. To end them
          at once, close this mandate.
        </p>
      )}
      {!over && (
        <div className="buttons">
          <button type="button" onClick={() => callBack(mandate.id)}>
            Call it back
          </button>
        </div>
      )}
    </section>
  );
}

/** The agent is stuck, and only its owner can let it go further. */
function Ask({ question, mandate, token, mine }: Props & { question: Question }) {
  const { who, theirs, edge, left } = question;
  const { limits } = mine.secret;
  const words = (numbers: Numbers) => terms(numbers, mandate.table.step, token);
  // An offer on the board does not move. Going further than that gives something away for nothing.
  const fixed = left === 0;
  const further = fixed ? upTo(mandate.side, edge, theirs) : partWay(edge, limits, 0.5);
  const some = words(further) !== words(edge);
  return (
    <section className="card ask" aria-label="Your agent asks for more room">
      <h3>Your agent needs more room</h3>
      <dl>
        <dt>Mandate {who} wants</dt>
        <dd>{words(theirs)}</dd>
        <dt>It may go to</dt>
        <dd>{words(edge)}</dd>
        <dt>Your limits</dt>
        <dd>{words(limits)}</dd>
      </dl>
      <p>
        {fixed
          ? "This is the signed offer on the board, so there is nothing to haggle about. Your agent takes it if you let it go that far."
          : `It has ${plural(left, "offer")} left, and does not know your limits.`}{" "}
        What you allow now cannot be taken back.
      </p>
      <div className="buttons">
        {some && (
          <button type="button" className="main" onClick={() => answer(mandate.id, further)}>
            Up to {words(further)}
          </button>
        )}
        {!fixed && (
          <button
            type="button"
            className={some ? "" : "main"}
            onClick={() => answer(mandate.id, limits)}
          >
            Up to my limits
          </button>
        )}
        <button type="button" onClick={() => answer(mandate.id)}>
          No
        </button>
      </div>
    </section>
  );
}
