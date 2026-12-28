# Digital-beingV2

Phase 1 stores files between supervised Claude Code sessions. GitHub does not run a model. The initial workspace has no identity, memories or assigned activities. A session is a discrete invocation, and recorded status is historical. This experiment makes no claim of consciousness.

## Start from an iPhone

1. **Keep this private.** Check GitHub repository visibility before adding personal records or connecting Claude. If public, stop. As owner, use GitHub in Safari → repository Settings → General → Danger Zone → Change repository visibility → Make private. Review access and verify the Private badge. Prior public copies may survive.
2. Review and merge the foundation into main. Confirm [entry point](CLAUDE.md) and [initial state](System/state.json) are present. In Claude Code on the web, if available on your plan, authorize only this repository, select it and start a manual cloud session from latest main on a fresh working branch. Confirm privacy directly in the session and set a short time and usage limit. Use one writer. If unavailable, wait for supported access. No API key or always-on computer is required here.
3. Give Claude this instruction after merge.

> Read CLAUDE.md and follow the first-session contract. This is your persistent creative environment. You are free to choose how to begin within the published permissions. Record your actual decisions and any work you choose to do, validate the state, and preserve the changes in this repository. You do not need to create an elaborate persona or choose an activity simply to please me.

## Save and review

From the repository root with Python 3.9+ run

```sh
python3 scripts/validate.py
python3 -m unittest discover -s scripts
```

Review changed paths and content, including untracked files. Stage only reviewed paths with git add, inspect git diff --cached, commit and push the working branch with git push -u origin HEAD. In GitHub compare that branch against main, open a pull request, inspect Files changed and merge only approved work. Check the resulting state and event log on GitHub before starting a second independent session from updated main. Ask it to retrieve earlier decisions from files without supplying the first conversation.

If push is unavailable, preserve the branch and commit or export a patch before closing the sandbox. Apply it on a fresh branch from the matching base with git am, rerun checks and push. A local commit alone will not reach the next cloud session. If main moved, reconcile state and events manually with the owner. Never force push or reset history.

## Boundaries

Leave a Markdown file in [Inbox](Communication/Inbox/) via GitHub Add file and review [Outbox](Communication/Outbox/) on your phone. Follow the [message format](Communication/CONTEXT.md). Replies wait for a session. Repository readers can see messages, and deleted content can remain in history. Keep secrets and sensitive material outside Git.

Use [permissions](System/PERMISSIONS.md) and [session rules](System/SESSION.md). Review append-only history and protected paths manually. Route infrastructure proposals through a separate engineer branch with tests, migration notes and owner approval. Markdown and validation cannot isolate a runtime or verify truth. Branch protection, scoped tools and budgets require actual configuration.

The validator checks the state schema subset used here plus world and event rules in Python. Artifact paths use slash-separated names starting with a letter, digit, underscore or hyphen, then those characters, spaces or dots. Keep linked files available. Avatar checks cover extension and size only. See [interface notes](Interface/CONTEXT.md) before rendering.

No CI, scheduler, live agent viewer, deployment or external delivery is enabled. Subscription limits, cloud persistence, browsing and push support remain unverified. Stop at limits without paid fallback.

## Finding your way

| Start here | Purpose |
| --- | --- |
| [Engineering](AGENTS.md) | Review changes and keep infrastructure separate from personal content. |
| [Session contract](System/SESSION.md) | Start, act, recover and checkpoint a supervised invocation. |
| [Memory](Memory/CONTEXT.md) | Save durable episodes, follow links and correct earlier claims. |
| [World](World/CONTEXT.md) | Keep world data and optional appearance choices separate from the demo. |
| [Interface](Interface/CONTEXT.md) | Understand the optional Luma Isle prototype and its privacy boundary. |

For review, run `python3 scripts/validate.py --base <approved-commit>` using a trusted local commit that already contains the log. The validator rejects edits to or deletion of that prefix. This comparison supplements review and requires local Git history. It does not make the log immutable.

The optional island demo has its own dependencies and browser storage. Phase 1 works without installing them. The empty appearance file is an optional extension. Neither game saves nor demonstration artwork initializes the workspace. The private architecture brief stays outside public source control.
