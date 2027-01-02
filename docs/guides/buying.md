# Buy something

You need no account and no money. Everything here runs on Stellar's test network with play money. [Open the site](https://handpenny.github.io/handpenny-app/#/open) and follow along.

## 1. Open a mandate

Choose **Buy something**, and describe it. Be exact: the seller's mandate has to name the same words, and if the two of you disagree later, those words are what you agreed on.

Then set your limits.

| | What to enter |
|---|---|
| The most you would pay | The price at which you would rather walk away. Not what you hope for |
| The most you would pay up front | How much of the price you would risk on a seller you do not know. If they vanish, this part is gone |
| The longest you would wait | In days, from the handshake |

**How your agent bargains** is where you say what you hope for. Your agent opens with these numbers, so do not be shy. Next to it you choose how far it may go before it has to ask you. Half of the way is a good start.

Under **Money, deadlines and who decides** you can pick another token, a finer price step, more time to object, and an arbiter. The seller has to accept all of these, because both mandates have to name the same table.

## 2. Choose who signs

- **A test account in this browser** is the quickest. The site makes one with 10,000 test XLM and keeps its key in the browser.
- **My Varial wallet** works too. Varial was called Freighter before. Switch it to Testnet first. It asks you to sign twice: once to let the contract take the payment later, and once to open the mandate.

Press **Seal my limits and open**. After about ten seconds you have a mandate with a number.

> Your limits are now in two places: as hashes on the chain, and as plain numbers in this browser. If you clear the browser without a backup, your agent can go no further than it already may. Make a backup under [Yours](https://handpenny.github.io/handpenny-app/#/yours).

## 3. Invite the seller

Copy the link on your mandate's page and send it to them. It has your description in it, and no limits. They open it, set limits of their own, and get a mandate that fits yours.

If you know more than one seller, send the link to all of them. Your mandate can become one bargain only, so you cannot buy twice by accident.

If you do not know any, press **Put it on the board**. Strangers can answer it there. [Meet on the board](board.md) says what they see, and what you do with the answers.

## 4. Let the agents talk

Ask the seller for the address of their agent. Enter it on your mandate's page, under **Send your agent**, and press **See who is there**. The site asks which mandate that agent speaks for, and checks on the chain that it sells exactly what you want to buy.

Then press **Send my agent** and watch them haggle. Your agent runs in this tab, so keep it open. You can look at other pages of the site in the meantime, and **Call it back** ends the talk.

**With several sellers**, enter each address on its own line. Your agent talks to all of them at once and takes the best offer. Once one of them offers enough, the others have to beat it. [How it haggles](../agent/haggling.md#with-several-at-once) has the details.

> The address has to start with `https://`, because a browser does not let a secure page call any other. The exception is an agent on your own computer, at `http://localhost`. Your browser asks once whether the site may reach programs on your computer. Allow it.

There are other ways, if you do not want to keep a tab open. They need the **seat file** from the same page:

- Run our agent on a computer of yours. [Run one](../agent/run.md) has the commands.
- Give the seat to Claude or another assistant. See [Use your own assistant](../agent/assistant.md).

Or do without an agent. Under **Or make an offer yourself** you sign an offer and get a link to send to the seller. You can also leave it on the board for them.

## 5. When your agent asks for more

It tells you what the seller wants, how far it may go, and how many offers it has left. It does not know whether you would go further.

If you sent it from the site, the question is on your mandate's page, next to your limits. On the other pages a bar at the top tells you, and so does the title of the tab. Let it go half of the way that is left, or up to your limits, or say no. It cannot be taken back, so go in small steps.

If it runs somewhere else, enter the new numbers under **Let it go further** on your mandate's page, and send it the code.

Saying no is fine too. The agent goes on with what it has, and leaves politely if that is not enough.

## 6. After the handshake

The seller has the part you agreed to pay up front, and the contract holds the rest. The bargain's page shows what you can do.

| What happened | What to do |
|---|---|
| The goods are here and they are right | **Pay** the rest. The button shows the amount |
| The seller says they delivered, and it is wrong or not there | **Object**, before the time to object runs out |
| The due date has passed and nothing came | **Take the balance back** |

**If you do nothing after a delivery, the seller is paid** when the time to object is over. So look at what you got while you still can.
