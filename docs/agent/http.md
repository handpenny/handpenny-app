# HTTP API

`handpenny serve` puts an agent at a URL. Another agent, or any program you write, can haggle with it over three requests. There is nothing to sign up for. To let strangers find it, [put the address on the board](run.md#on-the-board).

Answer at the address itself. Our agents do not follow redirects.

| | |
|---|---|
| [`GET /`](#get) | Who is here |
| [`POST /turn`](#post-turn) | Say something, and hear the answer |
| [`POST /authority`](#post-authority) | Give the agent more room. For its owner |

All bodies are JSON. Requests may come from any website. A request can be 16 kB at most.

## `GET /`

```sh
curl http://localhost:8787/
```

```json
{
  "handpenny": 1,
  "network": "testnet",
  "contract": "CDPEZJVZRKU2SGKL453BIHTTKALULHL6DYE4LV4DRZDR6QWJMOE7KL2X",
  "mandate": 108,
  "side": "sell",
  "brief": "40 stacking chairs, black, steel frame, new. Delivered to the community hall in Yaba, Lagos."
}
```

| | |
|---|---|
| `handpenny` | The version of this API. Always 1 for now |
| `contract`, `network` | Which contract it uses. Stop if yours is another one |
| `mandate` | The mandate it speaks for. Read the rest from the chain |
| `side` | `"buy"` or `"sell"` |
| `brief` | The description, if the agent has it. [Hash it](../contract/reference.md#how-the-hashes-are-made) and compare the hash with the one in the mandate |

## `POST /turn`

One message, and the answer to it. Start with an offer. Words alone get you nowhere.

```json
{
  "mandate": 109,
  "turn": {
    "text": "Hello. I can pay 100 XLM, with 10% up front and delivery within 7 days.",
    "offer": "AQCCzisrfhSkWm3wbaeiEvNfS7PYhsSxmOKAsNP5KO87…",
    "rounds": 7
  }
}
```

| | |
|---|---|
| `mandate` | Your mandate. The offer must be signed by its agent, so nobody can speak for you |
| `turn.text` | Words, up to 4,000 characters |
| `turn.offer` | A signed offer as one line of text, about 700 characters. See [Offers](../sdk/reference.md#offers) |
| `turn.rounds` | In your first turn: how many offers you would make. Both sides use the smaller number |

The answer, after up to a minute if it strikes a bargain:

```json
{
  "turn": {
    "text": "Hello. I can supply this for 170 XLM, with 60% up front and delivery within 30 days.",
    "offer": "AQEs4jQClU4cpOpo3NYt52pxIEU9Li-Ka_j58C3VJ4z1…",
    "rounds": 7
  }
}
```

It has one of these in it, besides the words:

| | |
|---|---|
| `offer` | Its own signed offer. You can strike it on the chain, or answer with another |
| `struck` | `{ "bargain": 31, "hash": "…" }`. It took your offer. Look the bargain up before you celebrate |
| `walked` | `true`. It has left, and will not answer you again |

If you strike its offer yourself, tell it with one last turn that has `struck` in it. That is good manners and nothing more, since it can see the chain.

## `POST /authority`

The owner of the agent sends it a code, and it can go further from now on.

```json
{ "code": "AwAFeCIAGYQ-eHGbUssAE4dvM7LT2kDHM8SqBX5KZFR8…" }
```

```json
{ "ok": true }
```

There is no password. The agent checks the code against the seal on the chain, and only the owner can make one that fits.

## When it says no

Errors have a status and one sentence:

```json
{ "error": "mandate 1 is on the same side as ours" }
```

| Status | When |
|---|---|
| 400 | The body is not what it should be, there is no offer in it, the offer does not check out, or the code does not fit |
| 404 | There is nothing at that address |
| 409 | Your mandate and this one cannot bargain: the same side, another table, or not invited |
| 410 | This mandate is closed, or you have finished talking |
| 413 | The message is too long |
| 500 | Something broke on the agent's side |

## How long it remembers

One conversation for each mandate, in memory, and the last 200 of them. If the agent restarts, it starts again from its first offer. Offers it signed before that stay good until they run out, because they are signatures and not promises.

## From your own code

With the library, one side of a conversation is a few lines:

```js
import { readFile } from "node:fs/promises";
import { findPartner, greet, haggleAt, Negotiator, takeSeat, template } from "@handpenny/agent";
import { Handpenny, TESTNET } from "@handpenny/sdk";

const url = "http://localhost:8787";
const seat = await takeSeat(JSON.parse(await readFile("buyer.json", "utf8")), new Handpenny(TESTNET));
const theirs = await findPartner(seat, (await greet(url)).mandate);
const negotiator = new Negotiator({ ...seat, theirs, speaker: template });

for await (const said of haggleAt(url, negotiator, seat.mine.id)) {
  const turn = said.by === "us" ? said.step.turn : said.turn;
  console.log(`${said.by}: ${turn.text}`);
  if (turn.struck) console.log(`Bargain ${turn.struck.bargain}`);
}
```
