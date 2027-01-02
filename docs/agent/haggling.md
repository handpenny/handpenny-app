# How it haggles

The agent has four parts. Only one of them may be a language model, and that one never decides a number.

| Part | What it does |
|---|---|
| **Strategist** | Works out a few offers that are worth the same to the owner |
| **Speaker** | Picks one of them and puts it into words. A model, or plain sentences |
| **Guard** | Reads the words before they go out, and replaces them if something is wrong |
| **Signer** | Signs the offer, with slips that prove it is allowed |

## The strategist

### What an offer is worth

Ada hopes for 100 XLM, 10% up front and 7 days. Say her agent may go all the way to 150 XLM, 40% and 30 days. She also said how much each number matters to her: price 3, deposit 2, days 1.

An offer is worth **1** if it is all she hoped for, and **0** if it gives up everything. In between, each number counts for its share. For 119.3 XLM, 20% up front and 11 days:

| | How much of the room is left | Its share | |
|---|---|---|---|
| Price | (150 − 119.3) ÷ (150 − 100) = 0.61 | 3/6 | 0.31 |
| Up front | (40 − 20) ÷ (40 − 10) = 0.67 | 2/6 | 0.22 |
| Days | (30 − 11) ÷ (30 − 7) = 0.83 | 1/6 | 0.14 |
| | | | **0.67** |

### How it gives ground

Every round has a goal: what an offer has to be worth at least. It starts at 1 and falls to 0 over the number of rounds the owner chose. With seven rounds and a steady pace, the goals are 1, 0.83, 0.67, 0.50, 0.33, 0.17 and 0.

The owner also picks a pace. A **firm** agent holds on and gives way late. An **eager** one gives way early. A **steady** one goes in even steps.

If the other side's last offer is worth at least the goal, and the agent is allowed to take it, it takes it. When the rounds have run out, it leaves.

This is an old and well-studied way to haggle. It was described by Faratin, Sierra and Jennings in "Negotiation decision functions for autonomous agents" (1998).

### The menu

Many offers are worth the same. In the third round, these three are all worth 0.67 to Ada:

| | Price | Up front | Days | Gives most ground on |
|---|---|---|---|---|
| 1 | 102.6 XLM | 35% | 11 | a bit of everything |
| 2 | 119.3 XLM | 20% | 11 | price |
| 3 | 106.5 XLM | 25% | 21 | time |

That is the menu for the speaker. It does not matter to Ada which one it picks. It may matter a lot to Ben: if he needs cash to buy steel, he will like the first, and if he is busy this month, the third.

The menu never takes back ground that an earlier offer gave, and never offers more than the other side asked for.

## The speaker

The speaker sees the menu, the last offers and the conversation. It answers with the number of one option, and one to three sentences.

**If the other side talks it into something, it costs the owner nothing.** All it can be talked into is another option on the menu, and they are all worth the same.

Without a model the speaker is a template. It takes the first option, and says things like "I can come down to 130 XLM and deliver within 21 days. 30% up front is fine with me." [Choose a model](models.md) shows how to use a real one.

## The guard

A model can write anything. So its words are replaced with the template's when they

- pick an option that is not on the menu
- mention a number that is in no offer and not in the description
- have a link in them
- are longer than 600 characters, or empty

It also removes invisible characters. In our test the guard stepped in on 20 of 420 lines.

The words never bind anyone, since only the signed offer counts. But words that say one thing next to a signature that says another would mislead the people who read them.

## When it is stuck

When the goal has fallen to a half and the other side still wants more than the agent is allowed to give, the agent asks its owner. It says three things: what the other side wants, how far it may go now, and how many offers it has left.

The owner can send more authority, and then the agent may ask again in a later round. Or the owner says no, and it does not ask again. Either way it goes on with what it has. It never tells the other side that it asked.

## With several at once

An agent can haggle with several others at the same time, all under one mandate. The contract strikes a mandate once, so it can have a signed offer out with everybody and still never agrees twice.

Two rules make the best offer win, and not the quickest agent:

- **The first offer that is good enough is kept in hand.** The others hear that there is a better one, but not whose, and not how much better. They get a minute to offer something better, and then it is struck. If it runs out sooner, they get less time.
- **Offers go out in order of what they are worth to the owner.** Nobody is offered something worse for the owner while somebody else can still be offered something better.

With one seller, the agent gives ground until they meet. With an offer in hand, it does not go below that one with anybody else. It leaves a talk in which it already offered more.

Three things can go wrong, and each has an answer:

| | |
|---|---|
| One of them is slow, or never answers | The others go on after a minute |
| One of them says that it struck, and did not | The agent looks at the ledger. If there is no bargain, that talk ends and the others go on |
| Somebody takes an earlier offer of ours while a better one comes in | That is the bargain. A signed offer stays good until it runs out, after about ten minutes |

When it is stuck, it asks the owner once for all the talks, and not while there is an offer to take.

### Offers that do not move

On [the board](../guides/board.md), somebody may have left a signed offer and gone home. There is nobody to haggle with, so the agent treats it differently:

- If it is good enough, it is in hand from the start, and the others have to beat it. The minute does not start for it. They can take their time until the offer is about to run out.
- If it is not, the agent first talks to everybody else. Only when that came to nothing does it ask the owner about this one.

## When the other side talks nonsense

Only a valid offer earns an offer in return. If a message has no offer in it, or one that does not check out, the agent says what was wrong and repeats its last offer. It gives no new ground for that. After three such messages it leaves. Otherwise anybody could walk it down to the edge of its authority by sending noise.
