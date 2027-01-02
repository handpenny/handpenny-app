# Contract functions

One contract holds the money. It has no constructor, no admin, no upgrade and no fee, so what you read here is all there is. A second one, [the board](board.md), is where strangers meet. It holds nothing.

| | |
|---|---|
| Testnet address | [`CDPEZJVZRKU2SGKL453BIHTTKALULHL6DYE4LV4DRZDR6QWJMOE7KL2X`](https://stellar.expert/explorer/testnet/contract/CDPEZJVZRKU2SGKL453BIHTTKALULHL6DYE4LV4DRZDR6QWJMOE7KL2X) |
| SHA-256 of the code | `ba12818346e45a560ab853ec1e2820c48c4377fe5c3140c85b72b2000ff10275` |
| Source | [`contracts/handpenny`](https://github.com/handpenny/handpenny-contracts/tree/main/contracts/handpenny) |
| Specification | [`SPEC.md`](https://github.com/handpenny/handpenny-contracts/blob/main/SPEC.md). If this page and the specification ever differ, the specification is right |

It is not on the main network, because it has not been audited.

| Function | Who signs | What it does | Network fee |
|---|---|---|---|
| [`open`](#open) | the owner | Opens a mandate | 0.020 |
| [`revoke`](#revoke) | its owner | Closes a mandate | 0.0005 |
| [`strike`](#strike) | both agents | Strikes a bargain and moves the money | 0.12 |
| [`deliver`](#deliver) | the seller | Says that the goods have arrived | 0.008 |
| [`accept`](#accept) | the buyer | Pays the seller | 0.0008 |
| [`object`](#object) | the buyer | Stops the clock | 0.0033 |
| [`claim`](#claim) | nobody | Pays the seller when the time to object is over | 0.0008 |
| [`reclaim`](#reclaim) | the buyer | Takes the balance back after the due date | 0.0008 |
| [`settle`](#settle) | buyer and seller | Splits the balance as both agreed | 0.0044 |
| [`arbitrate`](#arbitrate) | the arbiter | Splits the balance after an objection | 0.004 |
| [`mandate`, `bargain`, `counts`](#reading) | nobody | Read | free |

The fees are in XLM, measured on testnet on 1 January 2027. `strike` costs 0.08 XLM plus about 0.0024 for each day of delivery time, because it pays ahead for storing the bargain. The buyer also pays 0.0006 for `approve`, which is a function of the token.

"Nobody" means that the contract asks for no signature. Somebody still has to send the transaction and pay its fee.

## Before the handshake

### open

```rust
fn open(owner: Address, agent: Address, side: Side, table: Table, seals: Seals,
        only_with: Option<Address>, expires_at: u64) -> u32
```

Opens a mandate: the permission for one agent to strike one bargain. Returns its number.

| Argument | |
|---|---|
| `owner` | Who buys or sells. Signs this call |
| `agent` | The key that may sign offers. It should be a new one, with no money on it |
| `side` | `Buy` or `Sell` |
| `table` | What both sides have to agree on before they haggle. See [Table](#table) |
| `seals` | The sealed limits for price, deposit and days |
| `only_with` | The only owner that may be on the other side. Leave it out to deal with anyone |
| `expires_at` | When the mandate ends, in unix seconds. At most 90 days from now |

**Refused with** `BadStep`, `BadInspection`, `BadExpiry`, or `SameParty` if the owner is also the arbiter or `only_with`.

**Event** `opened`

The contract cannot tell whether a seal is well made. A seal that is 32 random bytes opens a mandate that no slip fits, so it can never be struck.

### revoke

```rust
fn revoke(id: u32)
```

Closes an open mandate. Every offer that was signed under it is worthless from then on. The mandate's owner signs.

**Refused with** `NoSuchMandate`, or `MandateClosed` if it was already struck or revoked.

**Event** `revoked`

## The handshake

### strike

```rust
fn strike(terms: Terms, buy_slips: Slips, sell_slips: Slips) -> u32
```

Strikes a bargain and moves the money. Returns the number of the bargain.

Both agents sign `terms`, and only `terms`. That is why one side can sign an offer and send it away before the other side has decided anything. The slips travel next to the signature.

The contract checks, in this order:

| | Refused with |
|---|---|
| Both mandates exist, one to buy and one to sell | `NoSuchMandate`, `WrongSide` |
| Both are open and have time left | `MandateClosed`, `MandateExpired` |
| Both name the same table, field for field | `DifferentTables` |
| The owners differ, and so do the agents | `SameParty` |
| Each `only_with` fits the other owner | `NotInvited` |
| The price is 1 to 10,000 steps, the deposit 0 to 100 and the days 0 to 365 | `OutOfRange` |
| Both agents signed exactly these terms | the network refuses the signature |
| The buyer's three slips fit the buyer's seals | `BuyerDeposit`, `BuyerDays`, `BuyerPrice` |
| The seller's three slips fit the seller's seals | `SellerDeposit`, `SellerDays`, `SellerPrice` |
| The buyer has the money and has approved it | `NotFunded` |

Then the money moves, all in the same transaction:

```
price   = step × terms.price
deposit = price × terms.deposit / 100, rounded down     buyer → seller
held    = price − deposit                               buyer → contract
```

If the deposit is 100%, nothing is held and the bargain is `Paid` at once.

**Event** `struck`

## After the handshake

All of these are refused with `NoSuchBargain` if the number is wrong, and with `BargainClosed` once the bargain is `Paid`, `Refunded` or `Split`.

### deliver

```rust
fn deliver(id: u32, evidence: BytesN<32>)
```

The seller says that the goods have arrived. `evidence` is the hash of a waybill, a photo or any other document. From now on the buyer has `inspect_secs` to object.

It works once, also after the due date, as long as the buyer has not taken the balance back.

**Refused with** `AlreadyDelivered` · **Event** `delivered`

### accept

```rust
fn accept(id: u32)
```

The buyer pays the whole balance to the seller. It works in any state before the bargain is closed: before a delivery, after one, and after an objection.

**Event** `closed`

### object

```rust
fn object(id: u32, reason: BytesN<32>)
```

The buyer says that something is wrong, and the clock stops. `reason` is the hash of the words.

**Refused with** `NotDelivered`, or `WindowOver` if the time to object has passed · **Event** `objected`

### claim

```rust
fn claim(id: u32)
```

Pays the balance to the seller when the time to object is over and the buyer did not object. Anyone may call it, because the money can only go to the seller.

**Refused with** `NotDelivered`, which is also the answer after an objection, or `WindowOpen` · **Event** `closed`

### reclaim

```rust
fn reclaim(id: u32)
```

Gives the balance back to the buyer when the due date has passed and the seller never called `deliver`. The buyer signs.

**Refused with** `AlreadyDelivered` or `NotDueYet` · **Event** `closed`

### settle

```rust
fn settle(id: u32, to_seller: i128)
```

Splits the balance the way both owners agreed. `to_seller` is the seller's part in token units, from zero to everything that is held. The rest goes to the buyer. Both owners sign the same number.

**Refused with** `BadSplit` · **Event** `closed`

### arbitrate

```rust
fn arbitrate(id: u32, to_seller: i128)
```

The same, but the arbiter alone decides. It works only after an objection, and only if both mandates named an arbiter.

**Refused with** `NoArbiter`, `NotObjected` or `BadSplit` · **Event** `closed`

## Reading

```rust
fn mandate(id: u32) -> Mandate
fn bargain(id: u32) -> Bargain
fn counts() -> Counts
```

Numbers start at 1 and go up by one. So `counts` and a loop are enough to read everything that ever happened in this contract. The [On-chain page](https://handpenny.github.io/handpenny-app/#/chain) of the app does just that.

## Types

### Table

| Field | | |
|---|---|---|
| `brief` | `BytesN<32>` | The hash of the written description of the goods |
| `token` | `Address` | The token's contract, for example USDC |
| `step` | `i128` | How many token units one price step is worth |
| `inspect_secs` | `u64` | How long the buyer has to object, 60 seconds to 30 days |
| `arbiter` | `Option<Address>` | Who decides after an objection, if the two cannot agree |

### Seals and Slips

Both are `{ price, deposit, days }`, and each of the three is a `BytesN<32>`. [Sealed limits](../protocol/sealed-limits.md) explains how they are made and how they are checked.

### Terms

| Field | | |
|---|---|---|
| `buy`, `sell` | `u32` | The numbers of the two mandates |
| `price` | `u32` | In price steps |
| `deposit` | `u32` | In percent |
| `days` | `u32` | Days to deliver, counted from the strike |

### Mandate

`owner`, `agent`, `side`, `table`, `seals`, `only_with` and `expires_at`, all as they were given to `open`. And `state`, which is `Open`, `Struck(number of the bargain)` or `Revoked`.

### Bargain

| Field | | |
|---|---|---|
| `terms` | `Terms` | What both agents signed |
| `buyer`, `seller` | `Address` | The two owners |
| `token`, `arbiter`, `inspect_secs` | | Copied from the table |
| `price`, `deposit` | `i128` | In token units |
| `held` | `i128` | What the contract still holds for this bargain. Zero once it is closed |
| `struck_at`, `due_at` | `u64` | Unix seconds |
| `evidence`, `objection` | `Option<BytesN<32>>` | The hashes given to `deliver` and `object` |
| `state` | | `Struck`, `Delivered(when)`, `Objected`, `Paid`, `Refunded` or `Split(what the seller got)` |

## How the hashes are made

`brief`, `evidence` and `reason` are SHA-256 hashes of text. The contract takes any 32 bytes, so the tools have to agree on how to make them. Every tool of ours does this:

1. Write the text in Unicode's composed form, NFC.
2. Turn every line ending into a single line feed.
3. Cut the white space at both ends.
4. Hash the UTF-8 bytes.

If two owners paste the same words, they get the same hash, even if one of them uses Windows.

## From the command line

You need [stellar-cli](https://developers.stellar.org/docs/tools/cli). `--source-account` wants any account, so make one first. It gets free test money.

```sh
stellar keys generate me --network testnet --fund
HANDPENNY=CDPEZJVZRKU2SGKL453BIHTTKALULHL6DYE4LV4DRZDR6QWJMOE7KL2X
```

Reading sends nothing:

```sh
stellar contract invoke --id $HANDPENNY --network testnet --source-account me --send=no -- counts
stellar contract invoke --id $HANDPENNY --network testnet --source-account me --send=no -- bargain --id 36
```

This releases a payment when the time to object is over:

```sh
stellar contract invoke --id $HANDPENNY --network testnet --source-account me -- claim --id 36
```

Bargain 36 was paid long ago, so it is refused with error 30, `BargainClosed`. This lists every function and what it takes:

```sh
stellar contract invoke --id $HANDPENNY --network testnet --source-account me -- --help
```
