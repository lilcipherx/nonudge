[![NoNudge — Finish the task. Keep my edits. A skill for Claude Code and Codex.](docs/banner.svg)](https://lilcipherx.github.io/nonudge/)

**Stop typing “continue” and “don’t touch that.”** NoNudge helps your coding agent finish what you asked for, test each requirement and spot lost edits inside the very file you asked it to change.

**[Interactive demo & install commands](https://lilcipherx.github.io/nonudge/)** · [Русский](README.ru.md) · [Run the example](#see-the-missing-edit) · [Read the skill](skills/nonudge/SKILL.md) · [MIT](LICENSE)

## Install in one command

For **Claude Code and Codex**, run this in a terminal with Node.js 22.20+ and Git.

```sh
npx -y skills add lilcipherx/nonudge -g -a claude-code codex -y
```

This installs the skill globally for both agents without prompts. For a guided install in one project, use `npx skills add lilcipherx/nonudge`. Review the [instructions](skills/nonudge/SKILL.md) and [optional local checker](skills/nonudge/scripts/nonudge.mjs) first.

In a new session, start a request with `/nonudge` in Claude Code or `$nonudge` in Codex. Agents can also select the skill by description.

<details>
<summary><strong>Prefer native plugins? Choose one of these instead.</strong></summary>

### Claude Code

In a Claude Code terminal session (2.1.337+), type `/plugin install` yourself and append the repository address.

```text
/plugin install lilcipherx/nonudge
```

On 2.1.275+ use `/plugin install nonudge --marketplace lilcipherx/nonudge`. From a shell with Claude Code 2.1.292+:

```sh
claude plugin install nonudge --marketplace lilcipherx/nonudge
```

Invoke the plugin skill with `/nonudge:nonudge`.

### Codex CLI

With a Codex CLI that supports plugin marketplaces, add this repository and install the plugin in a shell that supports `&&`.

```sh
codex plugin marketplace add lilcipherx/nonudge && codex plugin add nonudge@lilcipherx
```

Start a new session and select NoNudge in `/skills` or type `$nonudge:nonudge`.

Both native options use the project's own GitHub marketplace. Choose one installation method per agent to avoid duplicate skills.

</details>

## See the missing edit

> Change the price to 95. Check totals for four and five items. Keep my uncommitted heading.

At five items a 20% discount kicks in. Both totals should be **380**. Here’s how the tests can pass and the task can still fail.

| Version of cart.mjs | Heading | Price |
| --- | --- | ---: |
| Last commit | Cart | 100 |
| When the task began | **Friday sale** | 100 |
| After a careless rewrite | Cart | 95 |

`git diff HEAD` shows only the price change. Your heading was never committed. The optional checker compares a protected line with the text **at the start of the task** and flags `cart.mjs:1-1`. After the heading is restored, it still recommends reviewing the shared file.

Run the [reproduction](examples/demo.mjs) from a clone with Node.js 20+ and Git. It uses a disposable repository, runs the price checks for both edits and cleans up afterwards. No model or API key required.

```sh
node examples/demo.mjs
```

## What the skill does

1. **Before editing**, collect the request, later corrections and boundaries. For a file with existing edits, capture the starting state.
2. **While working**, carry forward the remaining requirements and check neighboring behavior. A follow-up correction replaces only the part it changes.
3. **Before handing back**, compare the result with the starting state and finish any remaining authorized checks. Report what actually ran and what is still blocked.

The skill is a Markdown instruction. It installs no hooks or background service, starts no second model and never automatically rolls back files.

The [optional checker](skills/nonudge/references/compare.md) uses Node.js 20+ and Git. It stores temporary hashes, paths and requirement labels. It can flag changed protected blocks even if their line numbers moved. It cannot verify a claim that a test passed, identify the author of concurrent edits or guarantee an agent follows instructions. Ignored files and submodule contents are outside the general scan.

## Test and contribute

```sh
node --test tests/*.test.mjs
```

[Share a small reproduction](CONTRIBUTING.md) of something the agent missed. Please remove private code and logs.
