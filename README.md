# claude-chat-namer

[![CI](https://github.com/Jamaalx/claude-chat-namer/actions/workflows/ci.yml/badge.svg)](https://github.com/Jamaalx/claude-chat-namer/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/claude-chat-namer)](https://www.npmjs.com/package/claude-chat-namer)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Claude Code plugin** that names, searches, and helps you resume your conversations. No more UUID chaos.

Listed in Anthropic's plugin directory.

Claude Code stores conversations as UUID-named `.jsonl` files. This plugin names them, searches everything you typed across all your projects, gives you a `claude --resume` command that works from anywhere, and can pull an old conversation's context into the one you are in.

> Full features in Claude Code (terminal, desktop app, IDE). In Claude.ai and the other Claude apps it finds and recaps chats through Claude's past-chat search.

## In numbers

Small, but real: published in Anthropic's plugin directory on Oct 2, 2026, and used since. Directory numbers are as of Oct 30, 2026, npm downloads as of Oct 31, 2026.

<p align="center"><img src="docs/stats.svg" alt="chat-namer in numbers, as of Oct 30, 2026: 412 installs by 327 accounts from the Anthropic plugin directory, 51,610 loads with 0 errors, 13 active accounts in the last 28 days, 0 uninstalls, 233 npm downloads" width="820"></p>

<p align="center">
  <img src="docs/directory/installs-by-surface.png" alt="New installs per day by surface in the Anthropic plugin directory, Claude.ai and Cowork, since late September" width="400">
  <img src="docs/directory/active-accounts.png" alt="Accounts that used the plugin each day, since late September" width="400">
</p>

<details>
<summary>Full usage panel from the Anthropic plugin directory (Nov 1, 2026)</summary>

<br>

<img src="docs/directory/usage-overview.png" alt="Directory usage: rank 1,665, 412 installs, 13 active accounts, 30 uses, 0% load error rate over 51,610 loads, new installs per day on Claude.ai" width="820">

</details>

If it saves you some scrolling through UUIDs, a star helps others find it.

## Install

### As Claude Code Plugin (recommended)

The repo is its own plugin marketplace. Add it once, then install the plugin:

```bash
claude plugin marketplace add Jamaalx/claude-chat-namer
claude plugin install chat-namer@claude-chat-namer
```

Or from inside Claude Code:

```
/plugin marketplace add Jamaalx/claude-chat-namer
/plugin install chat-namer@claude-chat-namer
```

Restart Claude Code (or run `/reload-plugins`) and the `/chat-namer:*` commands and the auto-naming hook are active. Update later with `claude plugin update chat-namer@claude-chat-namer`.

### Try it without installing

```bash
git clone https://github.com/Jamaalx/claude-chat-namer.git
claude --plugin-dir ./claude-chat-namer
```

### As standalone CLI

```bash
npx claude-chat-namer
```

Or install globally:

```bash
npm install -g claude-chat-namer
claude-chat-namer list
```

## Features

### Real names, from wherever they come from

Every conversation gets the best name available, tagged with its source:

| Tag | Source |
|-----|--------|
| `[renamed]` | you used `/rename` inside Claude Code |
| `[named]` | you named it with chat-namer |
| `[ai]` | the title Claude Code generated |
| `[summary]` | the compaction summary |
| `[auto]` | the first thing you typed; a slash command such as `/audit src/` only if there is nothing else |

A `Stop` hook also gives each new conversation a first-message name after its first exchange, as a fallback. No configuration needed.

### Just ask

No commands to remember. Ask Claude the way you would ask a colleague, in any language:

```
> where did we talk about the stripe webhook?

  "Stripe billing", Oct 28, in /home/me/shop. To reopen it in a new terminal:
    cd /home/me/shop && claude --resume eeee5555-5555-4555-8555-555555555555
  Want me to pull it in here instead?

> yes, continue where we left off

  That chat stopped after adding signature verification; the open question
  was whether to retry failed events. ...
```

Three skills do the work and Claude picks them on its own:

| Skill | When it runs | Also as |
|-------|--------------|---------|
| `find` | "where did we talk about...", "that chat about...", "my recent chats" | `/chat-namer:find <words>` |
| `recap` | "continue what we did on...", "where did we leave..." | `/chat-namer:recap <words>` |
| `rename` | "name this chat", "give my chats proper names" | `/chat-namer:rename` |

Search covers everything you typed in every project (all words must match, any order; title hits first, content hits with a snippet). The resume command includes the `cd`, so Claude works in the conversation's own directory (older Claude Code versions also only find it from there); if that directory is gone, the `cd` is left out. Subagent traffic, background task results and tool output are left out of the search.

**In Claude.ai and the other Claude apps** the same skills use Claude's own past-chat search when your plan and settings allow it (Settings > Capabilities): they find the chat and give you its link, pull its context into the current chat, and suggest clear names for you to set.

### CLI Usage

```bash
claude-chat-namer                          # Interactive mode (browse + rename)
claude-chat-namer list [--all]             # List conversations
claude-chat-namer search stripe --all      # Search titles and content
claude-chat-namer resume stripe --all      # Jump back in, in the right directory
claude-chat-namer recap stripe --all       # Print the last messages
claude-chat-namer name c348 "Wolt Automation"  # Name by UUID prefix
claude-chat-namer unname c348              # Remove a name
claude-chat-namer auto                     # Auto-name all unnamed
claude-chat-namer help                     # All commands and options
```

Options: `--all`, `--project <name>`, `--limit <n>`, `--json` (machine-readable, for scripts and agents), `--print` (resume: only print), `--turns <n>` (recap).

### Fast on big histories

Transcripts are streamed, never loaded whole, and the metadata is cached. A transcript that only grew is read from where the last run stopped. On 8 GB of transcripts (577 conversations): about 4 s the first time, about 0.3 s after that.

## How it Works

1. Scans `~/.claude/projects/` (or `$CLAUDE_CONFIG_DIR/projects/`) for conversation `.jsonl` files
2. Reads titles, the directory, and what you typed from each transcript
3. Stores your names in a `chat-names.json` file (per project directory) and a speed cache in `~/.claude/chat-namer/`
4. **Never modifies conversation files** and makes no network requests. See [PRIVACY.md](PRIVACY.md)

## Plugin Structure

```
claude-chat-namer/
├── .claude-plugin/
│   ├── plugin.json           # Plugin manifest
│   └── marketplace.json      # Marketplace manifest (lets you `claude plugin install` this repo)
├── assets/icon.svg           # Directory icon
├── skills/
│   ├── find/SKILL.md         # find / list / resume earlier conversations
│   ├── recap/SKILL.md        # continue an earlier conversation here
│   └── rename/SKILL.md       # name conversations
├── hooks/
│   └── hooks.json            # Stop hook for auto-naming
├── scripts/
│   ├── index.js              # Core API
│   ├── cli.js                # CLI interface
│   └── hook-auto-name.js     # Hook script
├── test/
│   └── smoke.sh              # End-to-end test against a throwaway HOME
├── package.json
└── README.md
```

## Development

```bash
bash test/smoke.sh          # runs the CLI + hook against fake transcripts
claude plugin validate .    # checks plugin.json / marketplace.json
```

CI runs the smoke test on Node 18, 20, 22 and 24. See [CHANGELOG.md](CHANGELOG.md) for release notes.

## Zero Dependencies

Uses only Node.js built-ins (`fs`, `path`, `os`, `crypto`, `readline`). No `npm install` needed.

## License

MIT
