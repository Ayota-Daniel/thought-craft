# Thoughtcraft

**« Donner forme aux idées, quelles qu’elles soient, en toute liberté. »**

Thoughtcraft is a creative environment for Obsidian. Capture ideas as Markdown notes, connect them, and add structure when it serves your work. The notes remain usable in Obsidian and other Markdown editors.

- Capture ideas quickly, organize them in Inbox, and develop them in Focus.
- Use Workspaces, custom types, properties, and directed relationships to organize a project.
- Arrange cards and groups freely on Brainstorm boards.
- Create an empty Workspace or start from a template. Manage collections, and save or share reusable Workspace structure as JSON. [Template guide](docs/milestones/M17B/TEMPLATE-LIFECYCLE.md)
- Enable **Story**, the first specialized environment, in a Workspace to develop characters, locations, scenes, sections, and plot threads. Plot order and Brainstorm layout are independent.

## Development status

Thoughtcraft is in pre-release development. The M16R acceptance run covered Story V1 on Linux with Obsidian Desktop 1.15.1. The [M17B template foundations](docs/milestones/M17B/REPORT.md) passed automated checks and await native acceptance. The plugin manifest requires Obsidian Desktop 1.14.5 or later.

The standard build creates V1 notes and supports mixed V1/V2 vaults. Creating V2 notes, migrating note formats, and migrating to portable project storage remain pilot features for isolated vaults. Automatic publishing of `tc_related_notes` is disabled. See the [M16R acceptance report](docs/milestones/M16R/NATIVE-ACCEPTANCE-REPORT.md) and [open issues](docs/milestones/M16R/OPEN-ISSUES.md).

## Develop and install for testing

Use Node.js 22 or later and npm. Run the commands from the repository root.

```sh
npm ci
npm run check
npm run install:dev -- /absolute/path/to/isolated-test-vault
```

Enable **Thought Craft** in **Settings → Community plugins** inside the test vault. Run **Thought Craft: Capture idea** from the Command Palette. For a test ZIP, run `npm run package:candidate` with the system `zip` utility installed. The command prints the output path.

See the [development instructions](AGENTS.md), [architecture decisions](docs/architecture/ARCHITECTURE-DECISIONS.md), [native test guide](docs/milestones/M16/NATIVE-TEST-GUIDE.md), [visual backlog](docs/design/VISUAL-BACKLOG.md), and [historical README](docs/history/README-before-mpl-2.0.md).

## License

Original Thoughtcraft source code is available under the [Mozilla Public License 2.0](LICENSE). Bundled third-party components retain their respective licenses. See [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt).
