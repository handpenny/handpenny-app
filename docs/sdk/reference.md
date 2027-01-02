# SDK reference

Everything is exported from `@handpenny/sdk`. Types are included.

```ts
import { Handpenny, TESTNET } from "@handpenny/sdk";

const handpenny = new Handpenny(TESTNET);
```

`TESTNET` has the contract's address, the servers and the block explorer. To use your own deployment, pass an object with the same fields:

```ts
interface Network {
  name: string;
  passphrase: string;
  rpcUrl: string;
  horizonUrl: string; // remembers transactions that the RPC server has forgotten
  friendbotUrl?: string; // makes test accounts, for `fund`
  contract: string;
  board?: string; // the contract where strangers meet
  explorer: string; // without a slash at the end
}
```

## Signers

An owner or an agent signs through a small interface, so that a key and a browser wallet work the same way.

```ts
interface Signer {
  address: string;
  signTransaction(envelope: string, passphrase: string): Promise<string>;
}
interface AuthSigner extends Signer {
  signAuth: Keypair | SigningCallback; // to sign an offer, or a proposed split
}
```

`keypairSigner(keypair)` makes one from a `Keypair` of `@stellar/stellar-sdk`. [signers.ts](https://github.com/handpenny/handpenny-app/blob/main/src/lib/signers.ts) in the web app makes one from the Varial wallet.

## Limits

| | |
|---|---|
| `sealLimits(side, numbers)` | Returns `{ secret, seals }`. New random seeds every time |
| `sealsOf(secret)` | The seals again, from the secret |
| `secretToJson(secret)`, `secretFromJson(json)` | To keep an owner's secret in a file or a browser |

`numbers` is always `{ price, deposit, days }`. The price is in price steps, the deposit in percent.

## Authority

```ts
const authority = Authority.grant(secret, { price: 1250, deposit: 25, days: 18 });
```

| | |
|---|---|
| `Authority.grant(secret, numbers)` | For the owner. Throws `PastLimit` if the numbers are past the sealed limits |
| `Authority.receive(json, seals)` | For the agent. Checks what it was given against the seals on the chain |
| `authority.numbers` | How far it goes |
| `authority.covers(numbers)` | `true` if it reaches these numbers |
| `authority.slipsFor(numbers)` | The three slips for them. Throws `PastLimit` if it does not reach |
| `authority.raise(newer)` | Both together. For each number, the one that goes further |
| `encodeAuthority(authority)` | One line of text, for pasting into a chat |
| `decodeAuthority(text, seals)` | Read it, and check it against the seals |

## Offers

| | |
|---|---|
| `handpenny.offer(agent, terms, authority, expiresLedger)` | Sign an offer. Sends nothing |
| `handpenny.check(offer)` | Read both mandates and check the offer against them. Returns who signed it and when it runs out |
| `handpenny.rehearse(taker, offer, authority)` | Ask the contract if it would strike this. Sends nothing, costs nothing. `taker` is an address |
| `handpenny.strike(taker, offer, authority)` | Strike it. Returns `{ id, hash, ledger, fee }`. `taker` signs and pays the fee |
| `handpenny.strikeAnyway(taker, offer, authority, like)` | Send it even if the contract will refuse, so that the refusal is on the ledger. `like` is an `{ offer, authority }` between the same mandates that would work |
| `encodeOffer(offer)`, `decodeOffer(text)` | An offer as one line of text, and back. Decoding does not check the signature |
| `readOffer(offer, where)` | Check the signature only |
| `checkOffer(offer, context)` | What `check` does, for when you already have the mandates |

`terms` is `{ buy, sell, price, deposit, days }`, where `buy` and `sell` are the numbers of the two mandates.

`expiresLedger` is a ledger number. A ledger closes about every five seconds, so this makes an offer that is good for ten minutes:

```ts
const { ledger } = await handpenny.clock();
await handpenny.offer(agent, terms, authority, ledger + 120);
```

An encoded offer is a version byte, the three slips, and the signed authorization as XDR, in base64url. It has everything in it that the other side needs.

## Owners

Each of these sends a transaction, waits until it is in a ledger, and returns `{ hash, ledger, fee }`.

| | Who | |
|---|---|---|
| `handpenny.approve(owner, token, amount, until)` | buyer | Let the contract take up to `amount` when a bargain is struck. Zero switches it off. `until` is `{ ...clock, expiresAt }` |
| `handpenny.open(owner, mandate)` | either | Open a mandate. Returns its `id` as well |
| `handpenny.revoke(owner, id)` | either | Close a mandate, and every offer signed under it |
| `handpenny.deliver(seller, id, evidence)` | seller | The goods have arrived. `evidence` is a hash |
| `handpenny.accept(buyer, id)` | buyer | Pay the balance |
| `handpenny.object(buyer, id, reason)` | buyer | Stop the clock. `reason` is a hash |
| `handpenny.claim(anyone, id)` | anyone | Pay the seller when the time to object is over |
| `handpenny.reclaim(buyer, id)` | buyer | Take the balance back after the due date |
| `handpenny.arbitrate(arbiter, id, toSeller)` | arbiter | Split the balance after an objection |

`open` takes:

```ts
{
  side: "buy" | "sell",
  agent: string,      // the agent's address
  seals: Seals,       // from sealLimits
  table: {
    brief: Uint8Array,   // hashText("…")
    token: string,       // the token's contract
    step: bigint,        // token units in one price step
    inspectSecs: number, // time to object, 60 to 2,592,000
    arbiter?: string,
  },
  onlyWith?: string,  // the only owner that may be on the other side
  expiresAt: number,  // unix seconds, at most 90 days from now
}
```

## Splitting the balance

One owner signs and the other agrees:

```ts
const proposal = await handpenny.proposeSplit(ada, id, 60_0000000n, ledger + 1000);
const text = encodeSettlement(proposal); // send this to Ben

await handpenny.settle(ben, decodeSettlement(text));
```

`toSeller` is what the seller gets out of the balance. The rest goes back to the buyer. `readSettlement(proposal, where)` checks the signature and says who proposed it.

## Reading

None of these needs a key.

| | |
|---|---|
| `handpenny.mandate(id)`, `handpenny.bargain(id)` | One, or `undefined` |
| `handpenny.mandates(ids)`, `handpenny.bargains(ids)` | Many at once. Numbers that do not exist are left out |
| `handpenny.counts()` | `{ mandates, bargains }`. Numbers start at 1, so this is also the latest of each |
| `handpenny.clock()` | `{ ledger, now }`, the network's own idea of the time |
| `handpenny.token(address)` | `{ address, symbol, decimals }` |
| `handpenny.balance(token, owner)`, `handpenny.allowance(token, owner)` | In token units |
| `isOpen(bargain)` | `true` while money is still held |
| `sameTable(a, b)` | `true` if two mandates can meet |

`handpenny.fund(address)` gives an account 10,000 test XLM from Friendbot. It only works on the test network. `handpenny.transact(signer, operations)` sends ordinary Stellar operations. An owner needs one of those to hold a token like USDC.

Many servers answer at one address, and some are a ledger behind the others. After you have written something, these wait for a server that has seen it.

## The board

[The board](../contract/board.md) is where owners who do not know each other meet.

| | |
|---|---|
| `handpenny.notices(before?)` | What is on the public list, newest first, as `{ listings, before }` |
| `handpenny.answers(to, before?)` | Who answered mandate `to`. The same shape |
| `handpenny.notice(id)` | The notice of one mandate, or `undefined` |
| `handpenny.post(agent, id, { words, reach? })` | Put a mandate on the public list. `words` is the description that was hashed |
| `handpenny.answer(agent, id, to, reach)` | Answer mandate `to` with mandate `id`. `reach` is an https address, or an offer from `encodeOffer` |
| `handpenny.takeDown(agent, id)` | Remove the notice |
| `readReach(text)` | `{ kind: "agent", url }`, `{ kind: "offer", offer }`, or `undefined` if it is neither |

Each listing is `{ notice, mandate }`. Mandates that are not open any more are left out. A list comes in parts: if there is a `before`, pass it to the next call to get older ones.

Strangers wrote all of it. Show words as plain text, take addresses from `readReach` only, and call `handpenny.check(offer)` before you use an offer.

In `@handpenny/agent`, `whoAnswered` gives everybody who answered, ready for `shopAround`, and `isKnown(token)` says whether a token is the real XLM or USDC.

## Checking the past

Anyone can check a bargain that others struck, or a theft that failed.

| | |
|---|---|
| `handpenny.past(hash)` | A call to a contract, read back from the ledger: who sent it, what it was called with and whether it worked. For a strike, also the terms, the slips and everyone whose signature on them is good |
| `handpenny.code()` | The SHA-256 of the code the contract runs, worked out from the code. Compare it with `WASM_HASH`. For the board, `handpenny.code(TESTNET.board)` and `BOARD_WASM_HASH` |
| `firstUnproven(side, seals, slips, numbers)` | The first number that its slip does not prove, or `undefined` if all three are good |

## Money and text

| | |
|---|---|
| `parseAmount("1420.50", 7)` | `14205000000n`. Throws if it is not a plain amount |
| `formatAmount(14205000000n, 7)` | `"1,420.5"` |
| `split(step, price, percent)` | `{ total, deposit, held }`, rounded the way the contract rounds |
| `hashText(text)` | SHA-256. Spaces at the ends, Windows line endings and the two ways to write an accented letter make no difference |
| `explorerLink(network, "tx", hash)` | A page on the block explorer. Also for `"contract"` and `"account"` |

## The bare scheme

If you want sealed limits for something else, these know nothing about Handpenny's contract:

| | |
|---|---|
| `seal(side, seed, limit, max)` | The seal for a limit |
| `slip(side, seed, limit, value, max)` | The slip for a value, or `undefined` if it is past the limit |
| `weaken(side, slip, from, to, max)` | The slip for an easier value, without the seed |
| `holds(side, seal, slip, value, max)` | The check the contract makes |

The same check in Rust is a small crate of its own: [`crates/seal`](https://github.com/handpenny/handpenny-contracts/tree/main/crates/seal).

## Errors

| | |
|---|---|
| `Refused` | The contract said no. Has a `code`, a `reason` such as `"NotFunded"`, and a sentence as its `message`. [All of them](../contract/errors.md) |
| `TxFailed` | The transaction failed for another reason. `detail` has what the network said |
| `NoAnswer` | The server stayed silent, or answered with an error every time. It is a `TxFailed` too |
| `PastLimit` | The numbers are past this limit or this authority. Has the `field` |
| `BadOffer` | The offer is broken, has run out, or does not fit its mandates |
