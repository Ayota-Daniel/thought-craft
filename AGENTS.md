# Thoughtcraft coding expectations

Human readability is a first-class requirement. The owner reads the code to learn from it.

- Use consistent indentation and one logical operation per line.
- Never compress multiple statements or JSX into dense one-line expressions.
- Use descriptive names, short focused functions, and whitespace between concepts.
- Extract complex conditions into named helpers when that makes intent clearer.
- Prefer explicit, straightforward code over clever shortcuts.
- Avoid speculative frameworks, unnecessary abstractions, factories, inheritance, complex generics, and extra architectural layers. Introduce them only when the current feature needs them.
- Explain non-obvious intent, constraints, or behavior in comments; do not restate the code.
- Apply the same readability standards to tests.
- Improve dense legacy code locally when touching it. Avoid unrelated repository-wide refactors.
- Keep Markdown authoritative and use Obsidian APIs for vault/frontmatter changes.
- Preserve unrelated frontmatter and Markdown bodies. Do not store entities in plugin settings.
- Keep changes within the requested milestone. Run build, lint and relevant tests; record real Obsidian validation where requested.

## Architecture decision register

Read [the architecture decision register](docs/architecture/ARCHITECTURE-DECISIONS.md) at the start of each milestone and before structural changes. Reference the relevant decisions and update the register before closing each milestone.

For each significant decision, record context, the decision and its origin, alternatives, reasons, trade-offs, limits, evidence, conditions for review, and implications for a future standalone app. Distinguish product invariants, Obsidian constraints and revisable implementation choices. Separate owner approval, implementation and validation. Preserve earlier entries and link each superseded decision to its successor.

Keep specifications, validation reports and the visual backlog in their own locations.

## Launching Obsidian safely

The owner's personal vaults and Obsidian profile must never be opened by an agent. During M17C, `obsidian --version` started Obsidian with the personal profile, because the launcher has no version flag and treats every argument as an Electron switch.

- Never run `obsidian`, `/usr/bin/obsidian` or Electron yourself, with any argument. Start Obsidian only through the recipe runners (`scripts/m16r-native.mjs`, `scripts/m16r-historical.sh`).
- To learn the runtime version, read the retained ASAR file name (`~/.config/obsidian/obsidian-X.Y.Z.asar`) or the package manager. Do not read `obsidian.json`: it lists personal vaults.
- The runners call `scripts/obsidian-launch-guard.mjs` before every launch. It refuses a profile that overlaps `~/.config/obsidian`, a profile or vault outside the recipe folders, a vault without the fixture marker, any path inside a Syncthing folder, a missing `--user-data-dir`, and flags such as `--no-sandbox`. Do not bypass or weaken it.
- Use fresh fixtures from `node scripts/m16-recette.mjs prepare`. Keep them under `.artifacts/`, never in a synchronised folder. Do not change the Syncthing configuration.
- Stop only the processes a runner started (it kills its own child). Never close an Obsidian window the owner may have open.
- Obsidian 1.15 does not show modals while its window is unfocused. A run that fails with `HOST: the Obsidian window is not focused` reports a host condition, not a product result. Record it; do not hide it with retries.
- `npm run install:dev` refuses a pilot build. Pass `--allow-pilot` only for an isolated fixture vault.

