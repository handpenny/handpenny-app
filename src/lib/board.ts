/** What the board has for one of our mandates. Strangers wrote it, so it is checked here. */
import {
  type Clock,
  checkOffer,
  isLive,
  type Listing,
  type Mandate,
  type Notice,
  type Offer,
  readReach,
  TESTNET,
} from "@handpenny/sdk";
import { handpenny, LEDGER_SECS, useEvery, useLoad } from "./chain.ts";

/** How somebody on the board wants to go on with us. */
export type Way =
  | { kind: "offer"; offer: Offer; code: string; seconds: number }
  | { kind: "agent"; url: string }
  | { kind: "nothing"; problem: string };

export interface Other {
  listing: Listing;
  way: Way;
}

/** Make sense of what somebody left for our mandate, without calling anybody. */
export function readWay({ notice, mandate }: Listing, mine: Mandate, clock: Clock): Way {
  const reach = readReach(notice.reach);
  if (!reach) return { kind: "nothing", problem: "it is neither an offer nor an address" };
  if (reach.kind === "agent") return reach;
  const { offer } = reach;
  const [buy, sell] = mine.side === "buy" ? [mine, mandate] : [mandate, mine];
  try {
    if (offer.by === mine.side) throw new Error("the offer is from our own side");
    const { expiresLedger } = checkOffer(offer, {
      contract: TESTNET.contract,
      passphrase: TESTNET.passphrase,
      buy,
      sell,
      ...clock,
    });
    const seconds = (expiresLedger - clock.ledger) * LEDGER_SECS;
    return { kind: "offer", offer, code: notice.reach, seconds };
  } catch (error) {
    return { kind: "nothing", problem: error instanceof Error ? error.message : String(error) };
  }
}

/** The mandate that ours answers, if its owner says on the board where their agent is. */
async function partner(id: number): Promise<Listing | undefined> {
  const [notice, mandate] = await Promise.all([handpenny.notice(id), handpenny.mandate(id)]);
  if (!notice || !mandate || readReach(notice.reach)?.kind !== "agent") return undefined;
  return { notice, mandate };
}

export interface ForUs {
  /** What our own agent has put up, if anything. */
  ours: Notice | undefined;
  /** Who answered us, newest first. The one we answer comes last, if they have an agent there. */
  others: Other[];
}

/** What is on the board for our mandate. Looks again while somebody has the page open. */
export function useBoard(mine: Mandate, answering: number | undefined) {
  const { id } = mine;
  const { data, error, reload, refresh } = useLoad(async (): Promise<ForUs> => {
    const [ours, { listings }, theirs, clock] = await Promise.all([
      handpenny.notice(id),
      handpenny.answers(id),
      answering === undefined ? undefined : partner(answering),
      handpenny.clock(),
    ]);
    const all = theirs && isLive(theirs, clock.now) ? [...listings, theirs] : listings;
    return {
      ours,
      others: all.map((listing) => ({ listing, way: readWay(listing, mine, clock) })),
    };
  }, `board ${id}`);
  useEvery(20, refresh);
  return { board: data, error, reload };
}
