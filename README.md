# Git Jump

Instantly jump to modified and new files in your Git repositories.

Git Jump adds a single command that shows all current Git file changes in a Quick Pick and opens the file you select.

## Features

- Shows changed files across open Git repositories in the workspace.
- Includes staged, unstaged, untracked, and merge/conflict changes.
- Displays compact status badges in the picker (`M`, `A`, `D`, `R`, `U`, `!`, etc.).
- Helps disambiguate duplicate names by showing parent folders when needed.

## Usage

1. Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`).
2. Run `Git Jump: Show Changed Files`.
3. Pick a file from the list to open it.

Tip: bind the command to a key via **Preferences: Open Keyboard Shortcuts** and search for `gitJump.showChangedFiles`, or add this to `keybindings.json`:

```json
{ "key": "ctrl+alt+g", "command": "gitJump.showChangedFiles" }
```

Selecting a file that has been deleted shows a warning instead of opening it.

## Requirements

- VS Code `1.109.0` or newer.
- The built-in Git extension (`vscode.git`) enabled; Git Jump depends on it.
- At least one Git repository in the current workspace.

## Extension Settings

This extension does not contribute custom settings yet.

## Known Issues

None yet. Please report problems on [GitHub Issues](https://github.com/jarx64/git-jump/issues).

## Development

Install dependencies:

```bash
pnpm install
```

Build once:

```bash
pnpm run compile
```

Watch mode:

```bash
pnpm run watch
```

Run tests:

```bash
pnpm test
```

Package for marketplace/local install:

```bash
pnpm run vsce:package
```

Publishing is automated by [.github/workflows/publish.yml](.github/workflows/publish.yml) using Marketplace Trusted Publishing (no access token needed). To release:

1. Bump `version` in `package.json` and add a `CHANGELOG.md` entry.
2. Commit, then tag and push: `git tag v0.0.2 && git push origin main v0.0.2`.

## Release Notes

See [CHANGELOG.md](CHANGELOG.md) for release history.

## License

[GPL-3.0](LICENSE)
