# Instructions for coding agents

This file is a complete brief for an AI agent (or a person) working on this repository. For what the contract does, read [SPEC.md](https://github.com/handpenny/handpenny-contracts/blob/main/SPEC.md) in `handpenny-contracts`. For the SDK and the agent, read `AGENTS.md` in [handpenny-agent](https://github.com/handpenny/handpenny-agent). Where they disagree, `SPEC.md` is right.

## Your role

You maintain the website of Handpenny: a page where a visitor watches an agent haggle inside limits that it is never told, pages where two owners use it for real on testnet, and the documentation.

The rule that everything here serves: **an owner's limits and keys do not leave the browser.** There is no server to send them to, and there must not be one.

## Scope

```
src/home/                   the home page
  Table.tsx, Rail.tsx       the cloth: three sliders, the talk, the struck bargain
  Hack.tsx                  "What if my agent is hacked?"
  Steps.tsx                 the walk of hashes that explains a sealed limit
  Twice.tsx, talks.json     two recorded talks, and the benchmark's numbers
src/demo/
  state.ts                  what the table shows. No Stellar code, so the page loads fast
  engine.ts                 runs four accounts, two mandates and two agents
  hack.ts                   signs a stolen offer and sends it to the contract
src/pages/                  Board, Open, Join, Mandate, Offer, Bargain, Chain, Yours
  Send.tsx                  part of Mandate: send the agent out, watch it, answer it
  OnBoard.tsx               part of Mandate: put it on the board, and see who answered
  parts.tsx                 what several pages share
src/lib/
  chain.ts                  the one Handpenny client, and hooks for loading and for buttons
  signers.ts                who signs for an owner: a test key or the Varial wallet
  agent.ts                  the key that this browser made for the agent of a mandate
  board.ts                  what the board has for one of our mandates, checked
  store.ts                  what this browser keeps for an owner
  errand.ts                 an agent that is out. It goes on while its owner looks at other pages
  news.ts                   what that agent has to tell its owner, for the bar on every page
  addresses.ts              reads the URLs of other agents that somebody typed
  speaker.ts                makes the speaker that somebody picked: plain sentences or a model
  router.ts                 pages live after the #
  links.ts                  every address outside this app, in one place
  words.ts                  numbers, times and errors as text
src/ui/                     small parts for the home page and the others, such as the lines of a talk
src/styles.css              all styles. Custom properties at the top
docs/                       the documentation. Plain Markdown, no VitePress or GitBook syntax
gitbook-docs.yaml           tells GitBook to show docs/. It syncs with the branch gitbook, a copy of main
vercel.json                 for a copy of the site on Vercel: the app, and the docs next to it
test/                       unit tests (Vitest)
e2e/                        a visitor and two owners, in a real browser on testnet (Playwright)
film/                       makes the demo video by using the live site
brand/                      makes the pictures
```

The contracts live in `handpenny-contracts`. `@handpenny/sdk` and `@handpenny/agent` live in `handpenny-agent`, and this app installs both from a release of that repository.

## Versions

| Tool | Version |
|---|---|
| Node | 22.18 or later |
| TypeScript | 7.1 |
| React | 19.3 |
| Vite | 8.4 |
| VitePress | 1.6 |
| @stellar/varial-sdk | 7.0. The wallet was called Freighter before |
| Vitest, Playwright, Biome | 5.1, 1.66, 2.6 |

## Patterns to follow

- **Read the chain, believe nothing else.** A link can say anything. Decode what is in it, check the signature with the SDK, load the mandate, and show that.
- **Strangers write on the board.** Show their words with `visible`, name a token with `<Token>`, and let one broken notice never hide the others.
- **The home page stays light.** Nothing that `Home.tsx` imports may import the Stellar SDK. Types are fine. `engine.ts` is loaded when someone presses the button.
- **One sentence for every failure.** Throw an `Error` whose message a person can act on. `sayError` and `<Trouble>` show it.
- **Buttons go through `useWork`**, so that one thing runs at a time and its error has a place.
- **Loading goes through `useLoad`**, which keeps the old value on the screen while it asks again.
- **A page that needs somebody's signature calls `signerFor(address)`.** It finds the test key or asks the wallet, and says so if neither fits.
- **Words come from `docs/words.md`.** Limit, seal, slip, authority, mandate, offer, strike, bargain. Do not invent a second name for one of them.
- **Everything works with the keyboard, in the dark and at 360 pixels.** The browser tests run axe on the main pages.

To add a call to the contract, use the client from `chain.ts` and wait for it in `useWork`:

```tsx
const { busy, error, run } = useWork();

<button type="button" disabled={busy !== undefined} onClick={() =>
  run("Closing the mandate", async () => {
    await handpenny.revoke(await signerFor(owner), id);
    await reload();
  })
}>
  Close this mandate
</button>
```

`handpenny.revoke` simulates, signs, sends and waits. It throws `Refused` with the contract's reason as a sentence, which `useWork` keeps for you to show.

## Rules for the code

- Money is `bigint` token units until the moment it becomes text. Use `money()` and `parseAmount`.
- No `any`, no `!`. Biome enforces both.
- Import with the `.ts` or `.tsx` extension.
- No inline styles that come from text, and no HTML from a string. The content security policy would block the first, and the second is how limits get stolen.
- No new dependency without a reason in the pull request.
- Comments say why, not what. Write plain English, without marketing words.

## Order of work

Do these in order. Each step is at least one commit.

1. If it needs a change in the SDK, make that first in `handpenny-agent`, and work with `HANDPENNY_AGENT=../handpenny-agent npm run dev`.
2. Write the failing test: in `test` for logic, in `e2e` for something a person does.
3. Change `src/lib`, then the page, then the styles.
4. Look at it in a narrow window, in dark mode, and without a mouse.
5. Change the page in `docs` that describes it.
6. Run every check below.

## Checks

```sh
npm ci
npm run check         # Biome: format and lint
npm test
npm run build         # type check and build
npm run docs:build    # fails on a dead link
npm run test:e2e      # real bargains on testnet, about five minutes
```

## Git

- Work on a branch and open a pull request. `main` is protected, and every push to it is published.
- Stage files by name. Never use `git add .`
- One commit per logical unit: one component, one helper, one group of tests.
- Push after every commit.
- Write commit messages as `type(scope): description`, for example `fix(offer): say when an offer runs out`. Types are `feat`, `fix`, `test`, `docs`, `ci`, `build` and `chore`.

## Environment

| Variable | Used by | Meaning |
|---|---|---|
| `HANDPENNY_AGENT` | `npm run dev` | Use the SDK and the agent from this folder, not the released ones |
| `BASE_PATH` | `npm run build`, `npm run docs:build` | The path the site is served under. `/` if you leave it out |
| `SITE_URL` | the same | The full address, for the picture that chats show |
| `BASE_URL` | `npm run test:e2e`, `film/film.ts` | A site that is already up |
| `BROWSER_CHANNEL` | the same | An installed browser, for example `msedge` |

Nothing here needs a secret.

## Before you say you are finished

- [ ] There is a test that fails without the change
- [ ] Nothing new leaves the browser, and if it does, the page says so
- [ ] It works with the keyboard, in the dark and on a phone
- [ ] The page in `docs` still tells the truth
- [ ] All checks pass
