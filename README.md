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

None yet. Please report problems on [GitHub Issues](https://github.com/jahangir1x/git-jump/issues).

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

Publish (requires a Marketplace personal access token for publisher `jarx64`):

```bash
pnpm run vsce:publish
```

## Release Notes

See [CHANGELOG.md](CHANGELOG.md) for release history.

## License

[GPL-3.0](LICENSE)
