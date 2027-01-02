# The board

A second contract, where owners who do not know each other meet. It holds no money and only reads the [first one](reference.md). It has no admin and no upgrade either. [Meet on the board](../guides/board.md) shows how to use it on the site.

| | |
|---|---|
| Testnet address | [`CDPWRTMA6P3BVVZULKEUCP46PPQYOUC3WGQ3AFP7I76U3VTCV4B6MKAN`](https://stellar.expert/explorer/testnet/contract/CDPWRTMA6P3BVVZULKEUCP46PPQYOUC3WGQ3AFP7I76U3VTCV4B6MKAN) |
| SHA-256 of the code | `29587e7d3eea1d81800e40dde4b41915f3d12d25d6f385ce04f59c3368ffab07` |
| Source | [`contracts/board`](https://github.com/handpenny/handpenny-contracts/tree/main/contracts/board) |
| Specification | [`contracts/board/SPEC.md`](https://github.com/handpenny/handpenny-contracts/blob/main/contracts/board/SPEC.md). If this page and the specification ever differ, the specification is right |

| Function | Who signs | What it does | Network fee |
|---|---|---|---|
| [`post`](#post) | the mandate's agent | Puts a mandate on the public list | 0.010 |
| [`answer`](#answer) | the agent of the one that answers | Answers another mandate | 0.023 with an offer |
| [`take_down`](#take-down) | the mandate's agent | Removes a notice | 0.0005 |
| [`notice`, `posted`, `answered`](#reading) | nobody | Read | free |

The fees are in XLM, measured on testnet on 2 January 2027. They pay for storing the notice until the mandate expires.

The agent signs, and not the owner. It is the one who knows where it can be reached, and an owner whose key is in a wallet does not have to sign again.

## post

```rust
fn post(id: u32, words: String, reach: String) -> u32
```

Puts mandate `id` on the list that everybody reads, and returns its place there.

| Argument | |
|---|---|
| `words` | The description. Its hash has to be the `brief` in the mandate. 1 to 1,000 bytes |
| `reach` | Where its agent is, or nothing. At most 1,000 bytes |

**Refused with** `NoSuchMandate`, `MandateClosed`, `MandateExpired`, `NotInvited` if the mandate is for one owner only, `BadWords`, `BadReach` or `AlreadyPosted`.

**Event** `posted`

## answer

```rust
fn answer(id: u32, to: u32, reach: String) -> u32
```

Puts mandate `id` on the list of mandate `to`, and returns its place there. Mandate `to` does not have to be on the public list, so this works between people who met elsewhere, too.

`reach` is 1 to 1,000 bytes, and one of these:

- the address of an agent, which starts with `https://` and answers as the [HTTP API](../agent/http.md) says
- a signed offer, as `encodeOffer` [writes it](../sdk/reference.md#offers)

The contract stores it and does not read it. Whoever reads the board has to check it, and leave out what is neither.

The contract does check that the two mandates could strike a bargain: both are open, they are on different sides of the same table, the owners and agents differ, and each `only_with` fits.

**Refused with** `NoSuchMandate`, `MandateClosed`, `MandateExpired`, `WrongSide`, `DifferentTables`, `SameParty`, `NotInvited`, `BadReach` or `AlreadyPosted`.

**Event** `posted`

A mandate has one notice at most. Calling `post` or `answer` again changes it and keeps its place. To turn a public notice into an answer, or to answer another mandate, take it down first.

## take_down

```rust
fn take_down(id: u32)
```

Removes the notice. This also works when the mandate is closed or has expired.

**Refused with** `NoSuchNotice`

**Event** `taken_down`

## Reading

```rust
fn notice(id: u32) -> Notice
fn posted() -> u32
fn answered(to: u32) -> u32
```

A `Notice` has the number of its `mandate`, the one it `answers` if it is an answer, its `words`, its `reach`, its `place`, and `posted_at`, when it was last changed.

`posted` and `answered` say how many places each list has. To read a whole list, get the ledger entries `Place(n)`, `Answer(to, n)` and `Notice(id)` straight from an RPC server, up to 200 at a time. These keys are a part of the interface. `handpenny.notices()` and `handpenny.answers(to)` in [the SDK](../sdk/reference.md#the-board) do that, and leave out mandates that are not open any more.

[Errors and events](errors.md#the-board) has the numbers of the errors.
