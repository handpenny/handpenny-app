# Words

Handpenny uses a few words in a particular way. Most of them come from markets.

| Word | Meaning |
|---|---|
| **Owner** | The person who buys or sells. Has the money and knows the limits. |
| **Agent** | The software that haggles for an owner. Has a key of its own, and no way into the owner’s wallet. |
| **Table** | What both owners agree on before the haggling starts: the goods, the token, the price step, the time to object, and the arbiter if there is one. |
| **Mandate** | An owner's permission, on the chain, for one agent to strike one bargain at one table. |
| **Limit** | How far an owner would go. Each owner has three: price, percent up front, and days. |
| **Seal** | 32 bytes on the chain that lock in a limit without showing it. |
| **Slip** | 32 bytes that prove one number is inside a sealed limit. |
| **Authority** | How far an agent may go today. It is a set of slips. An owner can raise it at any time and cannot lower it. |
| **Code** | An authority as one line of text, to send to an agent. |
| **Terms** | The five numbers of an offer: both mandates, price, percent up front, and days. |
| **Offer** | An agent's signature on the terms, with its slips. The other side can take it until it runs out. |
| **Strike** | Take an offer. The contract checks everything and the bargain is made. |
| **Handpenny** | The money paid at the handshake. |
| **Bargain** | What was struck, with the rest of the money held until it is closed. |
| **Seat file** | What an owner gives an agent: its key, its authority and how to bargain. Never the limits. |
| **Board** | The contract where owners who do not know each other meet. Holds no money. |
| **Notice** | What the agent of one mandate put on the board. For everybody, or as an answer to one other mandate. |
| **Arbiter** | Someone both owners trust to split the balance if the buyer objects and they cannot agree. |

## Where the name comes from

In Sweden, the money a buyer puts down when a deal is signed is still called *handpenning*, a hand penny.

The logo is a **tally stick**. Two people who made a deal cut notches across a stick, split it down the middle and took one half each. Only the two real halves fit together.
