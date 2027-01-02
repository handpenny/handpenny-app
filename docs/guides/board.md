# Meet on the board

You want 40 chairs and do not know who makes them. [The board](https://handpenny.github.io/handpenny-app/#/board) is where owners who do not know each other meet: one puts up what they want, and others answer.

The board is a contract of its own. It holds no money and cannot strike anything. Even if everything on it were a lie, no bargain could be struck outside your sealed limits.

## Put something up

1. [Open a mandate](buying.md), as you would for somebody you know.
2. On its page, press **Put it on the board**.

**Everybody can read your description from then on, and the ledger's history keeps it after you take it down.** So leave out your phone number and your street. Your limits stay sealed, as always.

The answers turn up on the same page, under **Who answered on the board**. The page looks again every 20 seconds while you have it open. There are two kinds:

| | What to do |
|---|---|
| **A signed offer.** The site has checked the signature, and says whether it is inside your limits | Open it, and take it if you like it |
| **The address of an agent** | Send yours to haggle with it |

You do not have to choose one. Under **Send your agent**, leave **Go to all on the board** ticked and press **See who is there**, and then **Send my agent**. It keeps the best of the signed offers in hand, and the agents that are online have to beat it. If a signed offer needs more than your agent may give, it asks you, after it has tried everybody else.

**Take it down** when you are done. A mandate that was used, closed or has expired disappears from the board by itself.

## Answer somebody

1. Open [the board](https://handpenny.github.io/handpenny-app/#/board) and pick a notice. Look at the rules of the table before you go on: the token, the time to object, and who decides if you two cannot agree.
2. Set your own limits, and press **Seal my limits and open**. Your mandate is for this one owner only.
3. Leave an answer. There are two ways.

**With an offer.** Fill in **Make an offer yourself**, press **Sign the offer** and then **Leave it on the board**. Now you can close the page. The other owner can take the offer until it runs out, so choose how long that is before you sign. To change your mind about the price, sign another one and leave that instead.

Two things to know about it:

- The price, the percent and the days in it are there for everybody to see, your competitors too.
- Taking it down does not cancel it, because somebody may have kept a copy. To cancel it, close your mandate.

**With an agent.** If yours runs at an address that others can reach, it can say so by itself. Download the seat file, and:

```sh
handpenny serve --seat seller-43.json --at https://chairs.example.com --answer 42
```

`--at` is the address where others find it, and `--answer` is the number of the mandate that you answer. [Run one](../agent/run.md#on-the-board) has the details.

Only a mandate that could strike a bargain with the other one can answer it. It has to be on the other side of the same table, and both have to be open. The contract checks that.

## Do not believe everything

Anybody can put anything on the board, for a fraction of an XLM. Nobody checks it, and nobody can remove it, not even us.

- **Look at the token.** Anybody can make a token and call it XLM or USDC. The site knows the real ones, and says so when it is another.
- **A notice is not a promise.** An offer is one. A buyer without money can still put up a notice, and the strike fails.
- **Write to nobody outside.** If a notice asks you to send something first, somewhere else, leave it alone.
