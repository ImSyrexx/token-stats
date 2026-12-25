# token-stats

A Claude Code mod: a pane with statistics on the tokens you burn.

- **Activity heatmap** by day.
- **Totals** for today, the week, month, half-year and year: total / input / output / cache.
- **This session** — tokens of the current session together with its subagents.
- **Per-model breakdown** for the selected period, with share and bar.
- In the desktop app — cards, an SVG heatmap with hover tooltips and model bars; in the terminal — a text view.
- A status line with today's total.

## Installation

In a Claude Code terminal session:

```
/plugin install token-stats --marketplace ImSyrexx/token-stats
```

Answer `y` to add the marketplace, then choose the install scope.

From a regular shell:

```
claude plugin install token-stats --marketplace ImSyrexx/token-stats
```

In the desktop app: click «+» next to the prompt box → Plugins → Add marketplace → `ImSyrexx/token-stats` → Add plugin.

Requires Node.js.

## Usage

- `/tokens` — open the pane and rescan.
- In the pane: `r` — refresh, `1`–`5` — period for the per-model breakdown, `6` — current session.
- The pane opens only on `/tokens`. Data refreshes in the background after every turn and every 5 minutes.

«Total» = input + output + cache writes + cache reads × 0.1: a cache read re-sends context that was already sent and costs about 10% of regular input. The «Cache» column shows writes and reads as they are.

## Language

The pane speaks the language you write in:

1. the `language` setting of Claude Code, if you set one;
2. otherwise the language of your messages — English, Russian and Ukrainian are built in;
3. for any other language, one small request to a fast model names the language and translates the interface once; the result is kept across sessions, so later sessions need no request;
4. before you write anything, the system language if it is built in, else English.

If the translation request fails, the pane stays in English and tries again a day later.

## Where the data comes from

Claude Code logs `~/.claude/projects/**/*.jsonl` — the `usage` field of every model response, deduplicated by message id. The scanner is `scripts/scan.mjs`; per-file results are cached in `~/.claude/token-stats/cache-v1.json`, so a repeat scan reads only changed files. Dates use local time.

## License

MIT
