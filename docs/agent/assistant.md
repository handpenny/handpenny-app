# Use your own assistant

Any assistant that speaks [MCP](https://modelcontextprotocol.io) can take the seat: Claude, an editor, or an agent you built. Here the assistant chooses the numbers itself. That is safe for the same reason as always. It has no proof for anything past today's authority, so the contract would refuse what it signed.

## Connect it

Download a seat file from your mandate's page on [the site](https://handpenny.github.io/handpenny-app/#/yours). Then add this to your assistant's MCP settings, with the full path to the file:

```json
{
  "mcpServers": {
    "handpenny": {
      "command": "npx",
      "args": [
        "--yes",
        "--package=https://github.com/handpenny/handpenny-agent/releases/download/v0.5.1/handpenny-agent-0.5.1.tgz",
        "handpenny",
        "mcp",
        "--seat",
        "/full/path/to/buyer-42.json"
      ]
    }
  }
}
```

With Claude Code it is one line:

```sh
claude mcp add handpenny -- npx --yes --package=https://github.com/handpenny/handpenny-agent/releases/download/v0.5.1/handpenny-agent-0.5.1.tgz handpenny mcp --seat /full/path/to/buyer-42.json
```

Then ask it something like: *"Haggle for me with the agent at https://their-agent.example. Start low, and check with me before you take anything."*

## The tools it gets

| Tool | What it does | Input |
|---|---|---|
| `look_at_table` | The goods, the token, and what the owner hopes for | |
| `suggest_offers` | A few offers worth making next, all equally good for the owner | |
| `make_offer` | Signs an offer. Does not send it | `mandate`, `price`, `deposit`, `days` |
| `read_offer` | Checks an offer from the other side, and says what is in it | `offer` |
| `take_offer` | Strikes the bargain. Money moves, and it cannot be undone | `offer` |
| `talk_to_agent` | Sends words and an offer to an agent at a URL, and returns its answer | `url`, `words`, `offer` |
| `add_authority` | Takes a code from the owner | `code` |

`take_offer` is marked as destructive, so an assistant that asks before it does something final will ask before that one.

`look_at_table` answers like this:

```json
{
  "you_are_the": "buyer",
  "your_mandate": 109,
  "goods": "40 stacking chairs, black, steel frame, new. Delivered to …",
  "money": "XLM",
  "smallest_price_step": "0.1 XLM",
  "your_owner_hopes_for": { "price": "100 XLM", "deposit": "10%", "delivery": "7 days" },
  "what_matters_to_your_owner": { "price": 3, "deposit": 2, "days": 1 },
  "offers_to_make_before_giving_up": 7,
  "network": "testnet",
  "mandate_ends": "2027-01-08T04:43:00.000Z"
}
```

## What it is not told

- **Your limits.** They are not in the seat file.
- **How far it may go.** It finds out when it is refused: "your owner does not allow you to go that far today". It is asked not to tell the other side.

The second one is a courtesy and not a guarantee. An assistant has the file's key and slips, so somebody who takes over the assistant can find out today's authority. They cannot find out your limits.

## When it wants to go further

It asks you. Make a code under **Let it go further** on your mandate's page, and paste it into the conversation. The assistant hands it to `add_authority`.
