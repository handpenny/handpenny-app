# Deploy your own

You can use the contract that is already there. Nobody has any special rights over it. Deploy your own if you want to change it, or to check that what is deployed is what you read.

## Is it the code I can read?

The contract that runs on testnet was built by GitHub, from a commit that everybody can see, in a container image that is pinned by its hash. There are two ways to check that.

**Ask GitHub.** Download the code from the network and ask GitHub where it came from. You need [stellar-cli](https://developers.stellar.org/docs/tools/cli) and [gh](https://cli.github.com).

```sh
stellar contract fetch --network testnet --out-file handpenny.wasm \
  --id CDPEZJVZRKU2SGKL453BIHTTKALULHL6DYE4LV4DRZDR6QWJMOE7KL2X
gh attestation verify handpenny.wasm --repo handpenny/handpenny-contracts
```

It works the same way for [the board](board.md). Its address is on that page.

**Build it yourself.** You need Docker.

```sh
git clone https://github.com/handpenny/handpenny-contracts
cd handpenny-contracts
scripts/build.sh
scripts/compare.sh testnet
```

The last line prints the hashes of both contracts, and says for each whether it is what is deployed.

## Deploy

You need [Rust](https://rustup.rs) and stellar-cli 30 or newer.

```sh
scripts/deploy.sh testnet my-name
```

This builds the contract, creates a testnet account called `my-name` with free test money if you do not have one, deploys, and writes the address to `deployments/testnet.json`. There is nothing to set up afterwards, because the contract has no settings.

To deploy the exact bytes of a release, give it the file:

```sh
gh release download v0.2.0 --repo handpenny/handpenny-contracts --pattern handpenny.wasm
scripts/deploy.sh testnet my-name handpenny.wasm
```

Put `CONTRACT=board` in front to deploy [the board](board.md). It reads the contract that you deployed first, and it writes its address to `deployments/testnet-board.json`.

## Use it

The address is in two places. Change both.

| | |
|---|---|
| `packages/sdk/src/network.ts` in [handpenny-agent](https://github.com/handpenny/handpenny-agent) | `TESTNET.contract` and `TESTNET.board`. The SDK and the agent read it from there. In your own code you can pass another `Network` to `new Handpenny(…)` instead |
| `src/lib/links.ts` in [handpenny-app](https://github.com/handpenny/handpenny-app) | `CONTRACT`, for the links on the home page. A test fails if the two are not the same |

Mandates and bargains live in one contract. Two people can only meet if they use the same one.

## Keep it alive

Stellar charges rent for everything that is stored. Users pay for their own mandates and bargains when they make them. Somebody has to pay for the two contracts themselves.

```sh
scripts/keep-alive.sh testnet my-name 120
```

That pays 120 days ahead for both, which costs about 85 test XLM: 60 for the contract and 25 for the [board](board.md). A [workflow](https://github.com/handpenny/handpenny-contracts/blob/main/.github/workflows/rent.yml) does it twice a month on testnet.

If nobody pays, nothing is lost. A contract is put away then, and the next person who uses it pays to bring it back.

## The test network starts over

Stellar [resets testnet](https://developers.stellar.org/docs/networks) two to four times a year, and says so at least two weeks before. Then everything on it is gone: accounts, mandates, bargains, and this contract.

`scripts/deploy.sh` brings the contract back at the same address, if the same identity runs it. An address is made from the deployer's account and a random number called the salt, and `deployments/testnet.json` keeps that number. So the apps and packages that know the address go on working. The mandates and bargains do not come back.

## On the main network

Please do not. The contract has not been audited. [Security](../protocol/security.md) says what was tested and what was not.
