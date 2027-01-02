<p align="center">
  <img src=".github/assets/banner.png" alt="Handpenny. Let an AI agent haggle for you without telling it how far you would go." width="100%">
</p>

<p align="center">
  <a href="https://github.com/handpenny/handpenny-app/actions/workflows/ci.yml"><img src="https://github.com/handpenny/handpenny-app/actions/workflows/ci.yml/badge.svg" alt="ci"></a>
  <a href="https://github.com/handpenny/handpenny-app/actions/workflows/testnet.yml"><img src="https://github.com/handpenny/handpenny-app/actions/workflows/testnet.yml/badge.svg" alt="testnet"></a>
  <a href="https://github.com/handpenny/handpenny-app/actions/workflows/site.yml"><img src="https://github.com/handpenny/handpenny-app/actions/workflows/site.yml/badge.svg" alt="site"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0f7b5f" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://handpenny.github.io/handpenny-app/">Open the app</a> ·
  <a href="https://handpenny.github.io/handpenny-app/demo.mp4">Watch the film</a> ·
  <a href="https://handpenny.github.io/handpenny-app/docs/">Documentation</a> ·
  <a href="https://github.com/handpenny/handpenny-app/issues">Open issues</a>
</p>

# Handpenny app

The web app for Handpenny, and its documentation.

Handpenny lets an AI agent haggle over a purchase without knowing how far its owner would go. The owner's limit is sealed in a [contract on Stellar](https://github.com/handpenny/handpenny-contracts), which refuses a bargain past it, whoever signs. On this site you can try that with play money, and use it with somebody else.

[![Two agents haggling over 40 chairs. Watch the film, three minutes.](docs/assets/film.jpg)](https://handpenny.github.io/handpenny-app/demo.mp4)

In the film an open model with 7 billion parameters does the talking, and every bargain is a real transaction on Stellar's test network.

## What you can do here

| | |
|---|---|
| **Try it** | You are the buyer. Slide three seals to your limits, send your agent in, and let it go further when it asks. Then steal its key and see how far you get. It takes about a minute and needs no wallet |
| **Open a mandate** | Say what you want to buy or sell, seal your limits, and send somebody the link |
| **Meet on [the board](https://handpenny.github.io/handpenny-app/#/board)** | Put your mandate where strangers find it, or answer one with a signed offer. Two people with nothing but a browser can find each other there and strike a bargain |
| **Send your agent** | Enter the address of a seller's agent, or of several. Yours haggles with all of them at once from your browser, takes the best offer, and asks you when it is stuck |
| **Run it elsewhere** | Download a seat file for [our agent](https://github.com/handpenny/handpenny-agent), or for your own assistant over MCP |
| **Haggle by hand** | An offer is a signature, and a signature fits in a link. Sign one, or take the one you were sent |
| **See a bargain through** | Deliver, pay, object, split the balance, or decide as the arbiter |
| **Look around** | Every mandate and bargain there is, read straight from the contract |

## How it works

```mermaid
flowchart LR
    subgraph browser["Your browser"]
        ui["Pages<br>React"] --> agent["Your agent<br>@handpenny/agent"]
        ui --> sdk["@handpenny/sdk"]
        agent --> sdk
        kept[("Limits and test keys<br>local storage")] --- ui
    end
    wallet["Varial wallet<br>optional"] --- ui
    agent -. "offers to choose from" .-> model["A language model<br>optional"]
    sdk -- "Stellar RPC" --> contract["Handpenny contract<br>testnet"]
    sdk -- "notices and answers" --> board["The board<br>holds no money"]
    board -- "reads mandates" --> contract
    other["The other side's<br>browser or agent"] -- "Stellar RPC" --> contract
    other --> board
    ui <-- "links that carry<br>invitations and offers" --> other
```

There is no server. The site is a folder of files on GitHub Pages, and your agent runs in your browser. So there is nobody who could read your limits, and nothing that could be switched off except the page itself.

- **Limits and test keys stay in your browser.** You can save them to a file and put them back.
- **Scripts come from the site and nowhere else.** A content security policy sees to that.
- **The first page is small.** It loads 80 kB of script. The Stellar SDK comes when you start something.

## Run it

You need [Node](https://nodejs.org) 22.18 or later.

```sh
git clone https://github.com/handpenny/handpenny-app
cd handpenny-app
npm ci
npm run dev
```

There is nothing to set up, because the site uses the contract that is already on testnet.

| | |
|---|---|
| `npm test` | Unit tests, in a few seconds |
| `npm run build && npm run test:e2e` | Uses the site like a visitor and like two owners. Strikes real bargains on testnet, in about five minutes |
| `npm run docs:dev` | The documentation |
| `HANDPENNY_AGENT=../handpenny-agent npm run dev` | Uses the agent and the SDK from the folder next to this one |

[AGENTS.md](AGENTS.md) has the map of the code and the patterns to follow.

**Not audited. Testnet money only.**

## The three repositories

| | |
|---|---|
| [handpenny-contracts](https://github.com/handpenny/handpenny-contracts) | The Soroban contracts |
| [handpenny-agent](https://github.com/handpenny/handpenny-agent) | The TypeScript SDK, and an agent that haggles |
| **handpenny-app** | The web app and the documentation. You are here |

[handpenny](https://github.com/handpenny/handpenny) has all three in one clone, and one command that shows them working together.

## Contributing

Issues are open to anyone and say what to change and how to tell it is done. Start with [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems [privately](https://github.com/handpenny/handpenny-app/security/advisories/new).

| Maintainer | Role | Contact |
|---|---|---|
| [@adelekevictor12](https://github.com/adelekevictor12) | Contract, agent and app | [Discussions](https://github.com/handpenny/handpenny-app/discussions), or an issue |

<a href="https://github.com/handpenny/handpenny-app/graphs/contributors"><img src="https://contrib.rocks/image?repo=handpenny/handpenny-app" alt="Contributors"></a>

MIT
