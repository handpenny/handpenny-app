# Errors and events

## Errors

When the contract says no, nothing changes and no money moves. It answers with a number. The SDK turns the number into a name and a sentence, and throws it as [`Refused`](../sdk/reference.md#errors).

Numbers never change their meaning. New errors get new numbers.

### Opening and striking

| | Name | In words | What to do |
|---|---|---|---|
| 1 | `NoSuchMandate` | There is no mandate with that number. | Check the number, and that you are on the right network |
| 2 | `NoSuchBargain` | There is no bargain with that number. | The same |
| 3 | `BadStep` | The price step must be more than zero and not enormous. | Ten thousand steps have to fit in an `i128` |
| 4 | `BadInspection` | The inspection time must be between 1 minute and 30 days. | It is in seconds: 60 to 2,592,000 |
| 5 | `BadExpiry` | The mandate must end in the future and within 90 days. | Use the ledger's clock, not your computer's. `handpenny.clock()` has it |
| 6 | `SameParty` | The two sides must be different people with different agents. | An owner cannot be their own arbiter either |
| 7 | `WrongSide` | One mandate must be for buying and the other for selling. | `terms.buy` and `terms.sell` may be the wrong way round |
| 8 | `MandateClosed` | One of the mandates was already used or revoked. | A mandate is good for one bargain. Open a new one |
| 9 | `MandateExpired` | One of the mandates has expired. | Open a new one |
| 10 | `DifferentTables` | The two owners did not agree on the same goods, token or rules. | Compare the two, field by field. One different letter in the brief is enough |
| 11 | `NotInvited` | One owner only wants to deal with someone else. | Look at `only_with` in both mandates |
| 12 | `OutOfRange` | The price, deposit or delivery days are out of range. | 1 to 10,000 steps, 0 to 100%, 0 to 365 days |
| 13 | `NotFunded` | The buyer does not have the money, or has not approved it. | Look at both: the buyer's balance and the allowance |

### Limits

| | Name | In words |
|---|---|---|
| 20 | `BuyerPrice` | Nothing proves that the buyer would pay this price. |
| 21 | `BuyerDeposit` | Nothing proves that the buyer would pay this much up front. |
| 22 | `BuyerDays` | Nothing proves that the buyer would wait this long. |
| 23 | `SellerPrice` | Nothing proves that the seller would take this price. |
| 24 | `SellerDeposit` | Nothing proves that the seller would take this little up front. |
| 25 | `SellerDays` | Nothing proves that the seller would deliver this soon. |

These six mean that a slip does not fit its seal. Either the number is past the limit, or the slip belongs to another number or another mandate. The contract cannot tell which, and neither can anyone who is watching.

An agent that uses the SDK never gets this far. Its `Authority` has no slip for such a number and throws `PastLimit` before anything is sent.

### After the handshake

| | Name | In words | What to do |
|---|---|---|---|
| 30 | `BargainClosed` | This bargain is already closed. | Nothing. It has been paid, refunded or split |
| 31 | `NotDelivered` | Nothing has been delivered yet. | `object` and `claim` only work after `deliver`. `claim` also gives this answer after an objection |
| 32 | `WindowOpen` | The buyer still has time to object. | Wait, or ask the buyer to call `accept` |
| 33 | `WindowOver` | The time to object has passed. | It is too late to object. The seller can be paid now |
| 34 | `NotDueYet` | The delivery deadline has not passed yet. | Wait until `due_at` is over |
| 35 | `AlreadyDelivered` | The seller already marked this as delivered. | The buyer can object, but not reclaim |
| 36 | `NotObjected` | The arbiter can only act after the buyer objects. | Wait for the buyer |
| 37 | `NoArbiter` | This bargain has no arbiter. | The owners have to settle |
| 38 | `BadSplit` | The split must be between zero and the held balance. | It is in token units. `held` is the most it can be |

### The board

[The board](board.md) has four errors of its own. It uses 1 and 6 to 11 as well, and they mean the same there.

| | Name | In words | What to do |
|---|---|---|---|
| 40 | `NoSuchNotice` | This mandate is not on the board. | Nothing. It was never there, or was taken down |
| 41 | `BadWords` | The board only takes the words that were sealed, and 1,000 bytes at most. | Use exactly the text that was hashed for the `brief`. `handpenny.post` takes care of line endings and spaces |
| 42 | `BadReach` | An answer needs an address or an offer, of 1,000 bytes at most. | An offer has about 700 bytes, so this is probably a long address |
| 43 | `AlreadyPosted` | This mandate has another notice on the board. Take that down first. | A mandate has one notice. Changing the same one is fine |

### Errors that are not the contract's

| You see | What it means |
|---|---|
| `Error(Auth, InvalidAction)` | A signature is missing, or it is for other terms |
| `Error(Contract, #10)` with the token's address next to it | The error comes from the token, not from Handpenny. In the standard token contract, 10 means that the balance is too small |
| The transaction never arrives | The network was busy. The SDK tries again by itself before it gives up with `TxFailed` |

## Events

Each event has its name and the number of its mandate or bargain as topics. That is enough to follow one bargain, and the addresses in `opened` and `struck` are enough to follow one person.

| Name | Topics | Data | Sent by |
|---|---|---|---|
| `opened` | `id`, `owner` | `side`, `brief`, `expires_at` | `open` |
| `revoked` | `id` | | `revoke` |
| `struck` | `id`, `buyer`, `seller` | `terms`, `price`, `deposit`, `held`, `due_at` | `strike` |
| `delivered` | `id` | `evidence`, `object_before` | `deliver` |
| `objected` | `id` | `reason` | `object` |
| `closed` | `id` | `to_seller`, `to_buyer` | `accept`, `claim`, `reclaim`, `settle`, `arbitrate` |

`closed` says what happened to the balance at the end. The deposit was paid earlier and is in `struck`. If a bargain is paid 100% up front there is no `closed`, because nothing was held.

[The board](board.md) has two events of its own:

| Name | Topics | Data | Sent by |
|---|---|---|---|
| `posted` | `mandate`, `answers` | `place` | `post`, `answer` |
| `taken_down` | `mandate` | | `take_down` |

Watch them from the command line:

```sh
stellar events --network testnet --start-ledger 6550300 --count 5 \
  --id CDPEZJVZRKU2SGKL453BIHTTKALULHL6DYE4LV4DRZDR6QWJMOE7KL2X
```

An RPC server only keeps events for about a week, so use a recent ledger number. `handpenny.clock()` tells you the latest one. To see older things, read the mandates and bargains themselves. They hold everything that the events say, except `to_buyer`.
