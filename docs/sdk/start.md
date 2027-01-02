# Get started

The SDK seals limits, signs offers and strikes bargains. It works in Node.js 22.18 or later and in the browser, and it is written in TypeScript.

## Install

It is not on npm yet. Install it from a release:

```sh
npm install https://github.com/handpenny/handpenny-agent/releases/download/v0.5.1/handpenny-sdk-0.5.1.tgz
```

It brings `@stellar/stellar-sdk` with it, which you will need for keys.

## A whole bargain

This runs as it stands. Save it as `bargain.mjs`, and start it with `node bargain.mjs`. It makes four accounts on the test network, opens two mandates, passes an offer from one agent to the other and strikes it. That takes about half a minute.

```js
import {
  Authority,
  decodeOffer,
  encodeOffer,
  explorerLink,
  Handpenny,
  hashText,
  keypairSigner,
  sealLimits,
  TESTNET,
} from "@handpenny/sdk";
import { Keypair } from "@stellar/stellar-sdk";

const handpenny = new Handpenny(TESTNET);
const XLM = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";

// Two owners, each with an agent. Friendbot gives every account test XLM.
const people = Array.from({ length: 4 }, () => keypairSigner(Keypair.random()));
const [ada, adasAgent, ben, bensAgent] = people;
await Promise.all(people.map(({ address }) => handpenny.fund(address)));

// What is for sale. Both owners have to open on exactly the same table.
const table = {
  brief: hashText("40 stacking chairs, delivered to Yaba, Lagos"),
  token: XLM,
  step: 1_000_000n, // prices move in steps of 0.1 XLM
  inspectSecs: 3600, // time to object after delivery
};
const clock = await handpenny.clock();
const expiresAt = clock.now + 3600;

// Each owner seals a walk-away point. Only the seals go on-chain.
const buying = sealLimits("buy", { price: 1500, deposit: 40, days: 30 });
const selling = sealLimits("sell", { price: 1200, deposit: 20, days: 7 });
await handpenny.approve(ada, XLM, 200_0000000n, { ...clock, expiresAt });
const buy = await handpenny.open(ada, {
  side: "buy",
  agent: adasAgent.address,
  seals: buying.seals,
  table,
  expiresAt,
});
const sell = await handpenny.open(ben, {
  side: "sell",
  agent: bensAgent.address,
  seals: selling.seals,
  table,
  expiresAt,
});

// Each owner lets their agent go part of the way.
const adasReach = Authority.grant(buying.secret, { price: 1350, deposit: 30, days: 21 });
const bensReach = Authority.grant(selling.secret, { price: 1300, deposit: 25, days: 14 });

// Ada's agent signs an offer. It is one line of text, so any channel can carry it.
const terms = { buy: buy.id, sell: sell.id, price: 1340, deposit: 30, days: 18 };
const line = encodeOffer(await handpenny.offer(adasAgent, terms, adasReach, clock.ledger + 120));

// Ben's agent reads it, checks it against both mandates and takes it.
const offer = decodeOffer(line);
await handpenny.check(offer);
const { id, hash } = await handpenny.strike(bensAgent, offer, bensReach);
console.log(`Bargain ${id}: ${explorerLink(TESTNET, "tx", hash)}`);
```

## What just happened

1. **`sealLimits`** picked three random seeds and made three seals from them. `seals` goes on the chain. `secret` is the owner's, and must never reach the agent.
2. **`approve`** let the contract take the payment later. 200 XLM is above Ada's limit on purpose. An allowance of exactly 150 would have told everyone.
3. **`open`** put a mandate on the chain for each owner. Ben's has to name the same `table` as Ada's, to the last byte.
4. **`Authority.grant`** took out slips for part of the way. This is what an owner hands to an agent.
5. **`offer`** signed the five numbers and attached three slips. It sent nothing.
6. **`encodeOffer`** made one line of text out of it, about 700 characters. Put it in a message, a link or a QR code.
7. **`check`** read both mandates, checked the signature, and checked Ada's slips against her seals. Now Ben's agent knows that the offer is good before it pays any fee.
8. **`strike`** sent Ada's signed offer together with Ben's slips.

## After the handshake

The seller says that the goods have arrived, and the buyer pays the rest:

```js
await handpenny.deliver(ben, id, hashText("Waybill 118, signed at the hall"));
await handpenny.accept(ada, id);

const { state } = await handpenny.bargain(id);
console.log(state.kind); // "paid"
```

## When the contract says no

Every refusal has a code, a name and a sentence that you can show to a person. Say Ada has spent her money in the meantime:

```js
import { Refused } from "@handpenny/sdk";

try {
  await handpenny.strike(bensAgent, offer, bensReach);
} catch (error) {
  if (!(error instanceof Refused)) throw error;
  console.log(error.code, error.reason); // 13 "NotFunded"
  console.log(error.message); // "The buyer does not have the money, or has not approved it."
}
```

Most mistakes come out sooner, before anything is sent. An `Authority` throws `PastLimit` if you ask it for more than it has. `check` throws `BadOffer` if an offer is broken or has run out, and `Refused` if the contract would say no to it.

## Three things to remember

- **Secrets.** An owner's `secret` and an agent's `Authority` are secrets. Seals, offers and proposed splits are not.
- **Authority only goes up.** To take it back, `revoke` the mandate.
- **No decimals.** Amounts are `bigint` token units, and everything else is a whole number. `parseAmount` and `formatAmount` turn them into text and back.
