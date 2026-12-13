# NoNudge

**Stop typing “continue” and “don’t touch that.”**

A small skill for Claude Code and Codex. It asks the agent to finish each requested change, check the result, and leave your other work alone.

[Русский](README.ru.md) · [How it works](skills/nonudge/SKILL.md) · [Local comparison](skills/nonudge/references/compare.md) · [MIT](LICENSE)

## Install

```sh
npx skills add lilcipherx/nonudge --skill nonudge -a claude-code -a codex -g
```

Omit `-g` for a single project. Use just one `-a` option if you only use one agent. Review the [skill](skills/nonudge/SKILL.md) and [optional helper](skills/nonudge/scripts/nonudge.mjs) before installing.

| Agent | Explicit invocation |
| --- | --- |
| Claude Code | `/nonudge Change the cart price to 95. Keep the discount. Test both sides of the threshold.` |
| Codex | `$nonudge Fix pagination for partial pages. Keep the title and locale unchanged.` |

Your agent can select NoNudge automatically for matching tasks. Mention it explicitly when you want to be sure it is loaded.

## A change that fits in one line

> Change the price to 95. Check totals for 4 and 5 items. Keep the discount and my uncommitted heading.

| What could go wrong | What NoNudge asks the agent to check |
| --- | --- |
| Tests pass, but only the unit price was tested | Verify both quantities. Four at full price and five at 20% off should each total 380. |
| The agent replaces your heading in the same file | Compare the protected lines against their actual starting text, including uncommitted edits. |
| A formatter rewrites unrelated files | Inspect paths that changed since the task began. Preserve edits made by other people. |
| The agent offers to run the tests next | Run the requested checks now if they are permitted and available. |

The example is drawn from a local trial. A second trial changed the requested title back to “leave it alone” and checked pagination at 0, 25 and 26 items. These examples illustrate behavior. They do not measure the success rate on other tasks.

## What runs

The skill is a short Markdown instruction. It does not install a background process, change your global rules, launch another model, or loop after the agent stops.

For tighter boundaries it includes an optional local checker using Node.js 20+ and Git. It records a temporary snapshot of dirty paths, fingerprints, requirement labels and any explicitly protected line ranges. It can notice a lost edit even when `git diff HEAD` ends up empty. It writes no source files and never rolls anything back.

- **Measured** — changed paths, touched pre-existing edits, protected text and missing labels.
- **Agent-reported** — whether each requirement was actually met. The agent must still run the relevant checks and inspect their results.
- **Limits** — a snapshot cannot identify who made a concurrent edit or guarantee equivalent behavior. Ignored files and submodule internals are outside the general scan. Modified HEAD or unsupported file types require manual review.

NoNudge can work alongside planning and code review skills. User instructions, permissions and host limits still apply.

## Try the checks locally

From a clone of this project, with Node.js 20+ and Git installed:

```sh
node --test tests/nonudge.test.mjs
```

Read [the checker guide](skills/nonudge/references/compare.md) for the command-line interface or [contribute a small reproduction](CONTRIBUTING.md).
