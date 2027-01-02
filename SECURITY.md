# Security

**This site and the contracts it uses have not been audited. Use testnet money only.**

## Reporting a problem

Please do not open a public issue. Use [private reporting](https://github.com/handpenny/handpenny-app/security/advisories/new) on GitHub, which only the maintainers can read. Say what an attacker could do, and how to repeat it.

You will get an answer within three days. Once there is a fix, it is published with credit to you, unless you would rather not be named. There is no paid bounty.

## What counts

| In scope | Out of scope |
|---|---|
| A link that makes someone sign something other than what the page says | Someone who opens the site on a computer they do not control |
| Running a script on the site, for example through the description of the goods | A browser extension that reads the page |
| Getting limits, seeds or keys out of the browser's storage from outside | A test key that its owner gives away |
| A page that shows a mandate, an offer or a bargain differently from what is on the chain | The RPC server or the block explorer being down |
| A dependency that is known to be unsafe and can be reached | A scanner's report without a way to use it |

Problems in the contract belong in [handpenny-contracts](https://github.com/handpenny/handpenny-contracts/security/advisories/new), and problems in the SDK or the agent in [handpenny-agent](https://github.com/handpenny/handpenny-agent/security/advisories/new).

## What the site keeps, and where

| | Where | Who can see it |
|---|---|---|
| Limits and their seeds | This browser's local storage, as plain text | Anything that can read this browser's profile |
| Keys of test accounts | The same | The same |
| The agent's key | The same, and in the seat file you download | Whoever has that file |
| The key of a wallet | In the wallet. The site never sees it | |
| An API key for a model | In the tab's memory, until you reload | The model's provider |
| The description of the goods | Local storage, and the link you send | Whoever has the link. Only its hash is on the chain, unless you put it on the board. Then everybody can read it, for good |
| An offer you leave on the board | The ledger | Everybody can see its numbers. Your limits stay sealed |

Plain text is good enough for test money. It is one of the things that has to change before real money is involved.

## What the site does about it

- A content security policy lets it run its own scripts only. It may connect anywhere, because you can point an agent at any model or any other agent.
- Text from a link is checked against the hash on the chain before it is shown as the description.
- What strangers put on the board is shown as plain text. Their offers are checked before they are shown, and their agents' addresses are only called when you send yours.
- An offer or a split from a link is decoded, its signature is checked, and the page shows what was signed and not what the link says.
- It is built by GitHub from a commit that anyone can read, and published from there.
