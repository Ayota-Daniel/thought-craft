# Assertions Vitest exécutées

## boards.test.ts

- passed — board visual state creates no persisted state merely by viewing an empty workspace
- passed — board visual state stores UUID membership, position and viewport without any entity metadata or edges
- passed — board visual state persists a settled move and restores it through configuration reload
- passed — board visual state removes only board membership and leaves indexed entity data untouched
- passed — board visual state rejects duplicate placement and cross-workspace placement
- passed — board visual state isolates layouts and viewports while the active workspace changes
- passed — board visual state retains a retired workspace layout and reuses it after restoration
- passed — board visual state allows existing disabled, retired and unknown types to stay placed
- passed — board visual state serializes independent operations and skips unchanged viewport/position writes
- passed — board visual state does not publish failed persistence and can recover on the next action
- passed — board visual state rejects unsafe coordinates {"x":null,"y":0}
- passed — board visual state rejects unsafe coordinates {"x":0,"y":null}
- passed — board visual state rejects unsafe coordinates {"x":200000,"y":0}
- passed — board visual state rejects unsafe zoom 0 without altering the board
- passed — board visual state rejects unsafe zoom -1 without altering the board
- passed — board visual state rejects unsafe zoom 10 without altering the board
- passed — board visual state rejects unsafe zoom NaN without altering the board
- passed — board visual state finds a clear nearby slot even when several first offsets are occupied
- passed — board visual state retains malformed saved boards for recovery rather than replacing their raw data
- passed — board visual state uses a small nearby offset for occupied initial placement without rearranging other nodes
- passed — board synchronization and projection waits for index readiness before cleanup, then prunes only stale placements
- passed — board synchronization and projection renames by UUID and resolves external metadata/relation updates without copying them into layout
- passed — board synchronization and projection omits off-board, missing and cross-workspace endpoints without deleting stored relations
- passed — board actions and configuration migration creates an Idea through the existing writer, then places the real UUID in the correct workspace
- passed — board actions and configuration migration rejects new Ideas when disabled and reports a recoverable placement failure without losing the created entity
- passed — board actions and configuration migration rejects an invalid initial board position before creating a Markdown entity
- passed — board actions and configuration migration offers universal/custom options from existing rules and excludes duplicates, self links and incompatible kinds
- passed — board actions and configuration migration preserves M4 configuration and active context while accepting lazy M5 board state

## brainstorm-context-groups.test.ts

- passed — temporary Brainstorm context uses the root workspace and preserves an existing placement
- passed — temporary Brainstorm context places a root not yet on board without changing domain data
- passed — temporary Brainstorm context rejects missing roots and retired workspaces safely
- passed — temporary Brainstorm context recognizes incoming and outgoing neighbors without placing them or including unrelated entities
- passed — temporary Brainstorm context calculates the actual measured card center independently of viewport zoom
- passed — connected ideas creates a real UUID Idea with a single explicit new-to-root relation and nearby placement
- passed — connected ideas offers only valid new-Idea-to-root kinds and uses a chosen alternate
- passed — connected ideas rejects invalid kind unknown-kind before writing
- passed — connected ideas rejects invalid kind appears-in before writing
- passed — connected ideas rechecks retired kinds and disabled Idea creation at commit time
- passed — connected ideas rejects empty content or a removed root without creating orphan notes
- passed — connected ideas inherits the current root group and expands bounds without moving existing cards
- passed — connected ideas reports saved-note recovery after placement failure without losing the real relation
- passed — visual groups fits selected cards with minimum usable size and a stable persisted identity
- passed — visual groups requires at least two ungrouped distinct current nodes, avoiding silent regrouping
- passed — visual groups moves a whole group atomically, preserving member offsets and writing once
- passed — visual groups rejects out-of-bounds movement without changing any positions
- passed — visual groups renames groups and preserves membership, ID and domain data
- passed — visual groups supports explicit membership changes with at most one group
- passed — visual groups explicit transfer removes prior membership and retains both boundaries
- passed — visual groups moving a card clearly outside removes membership; inside movement keeps it
- passed — visual groups removes only a group, preserving absolute positions, relations and every entity
- passed — visual groups remove-from-board cleans membership and preserves the group and remaining member
- passed — visual groups external deletion cleans group membership only after readiness and keeps the empty zone
- passed — visual groups keeps independent group layouts through workspace switching, retirement and restoration
- passed — visual groups upgrades a saved M5 layout without changing positions or viewport
- passed — visual groups retains invalid, dual and stale membership configurations for explicit recovery
- passed — visual groups fits bounds without moving or scaling members
- passed — XYFlow group translation boundary adapts independent absolute zones without parent metadata and previews member translation once

## capture-idea.test.ts

- passed — capture use case rejects blank input before invoking the writer
- passed — capture use case passes an intact multiline body and new UUID to the writer

## create-from.test.ts

- passed — Create From creates 'character' from 'idea' with one source-owned origin edge
- passed — Create From creates 'scene' from 'idea' with one source-owned origin edge
- passed — Create From creates 'project' from 'character' with one source-owned origin edge
- passed — Create From creates 'location' from 'scene' with one source-owned origin edge
- passed — Create From creates 'idea' from 'location' with one source-owned origin edge
- passed — Create From rejects a deleted source and an empty title before calling the writer
- passed — entity types and destinations maps the idea type through the same entity mapper
- passed — entity types and destinations maps the character type through the same entity mapper
- passed — entity types and destinations maps the scene type through the same entity mapper
- passed — entity types and destinations maps the location type through the same entity mapper
- passed — entity types and destinations maps the project type through the same entity mapper
- passed — entity types and destinations keeps the configured Idea folder and derives siblings for every other type
- passed — entity types and destinations rejects invalid folder input without migrating settings or moving files

## custom-properties.test.ts

- passed — property parsing accepts absent or empty properties
- passed — property parsing parses a valid property with its stored key
- passed — property parsing parses all five types without interpreting values in the UI
- passed — property parsing reports a malformed property container: null
- passed — property parsing reports a malformed property container: %j
- passed — property parsing reports a malformed property container: "not a mapping"
- passed — property parsing reports a malformed property container: 42
- passed — property parsing ignores an invalid definition without losing valid neighbors: null
- passed — property parsing ignores an invalid definition without losing valid neighbors: %j
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"type":"text","value":"missing label"}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Empty"}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Unknown","type":"relation","value":"other-note"}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Text","type":"text","value":4}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Number","type":"number","value":"4"}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Number","type":"number","value":null}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Number","type":"number","value":null}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Ready","type":"boolean","value":"false"}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Rating","type":"rating","value":6,"max":5}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Rating","type":"rating","value":-1,"max":5}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Rating","type":"rating","value":1.5,"max":5}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Rating","type":"rating","value":1,"max":0}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Rating","type":"rating","value":1}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Tone","type":"select","value":"dark","options":[]}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Tone","type":"select","value":"dark","options":["hopeful"]}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Tone","type":"select","value":"dark","options":["dark","dark"]}
- passed — property parsing ignores an invalid definition without losing valid neighbors: {"label":"Tone","type":"select","value":"dark","options":["dark",4]}
- passed — property parsing rejects malformed machine keys
- passed — property parsing keeps the entity readable when one custom property is invalid
- passed — property domain behavior derives machine keys from labels and handles duplicates deterministically
- passed — property domain behavior keeps the key stable when the label or value changes
- passed — property domain behavior defaults ratings to 0 out of 5 and enforces boundaries
- passed — property domain behavior uses the first select option as its initial value
- passed — property domain behavior rejects empty labels and invalid numeric values
- passed — property frontmatter mutations round-trips a new 'text' property
- passed — property frontmatter mutations round-trips a new 'number' property
- passed — property frontmatter mutations round-trips a new 'rating' property
- passed — property frontmatter mutations round-trips a new 'boolean' property
- passed — property frontmatter mutations round-trips a new 'select' property
- passed — property frontmatter mutations adds without overwriting any existing valid or invalid key
- passed — property frontmatter mutations updates only the value and preserves user metadata, other bs_ fields and unknown definitions
- passed — property frontmatter mutations removes only the selected property
- passed — property frontmatter mutations rejects stale edits and removals instead of overwriting an external value
- passed — property frontmatter mutations does not replace a malformed container with an empty mapping

## entity-index.test.ts

- passed — EntityIndex adds, updates and removes an entity
- passed — EntityIndex notifies subscribers and releases them
- passed — EntityIndex keeps UUID identity across a rename and updates path/title
- passed — EntityIndex handles a path change reported as an upsert
- passed — EntityIndex handles replacing an entity id at the same path
- passed — EntityIndex renames and removes whole folders with safe path boundaries
- passed — EntityIndex excludes files renamed to a non-Markdown extension
- passed — EntityIndex queries inbox only, across workspaces, newest first and with a stable tie-break
- passed — EntityIndex starts empty so a new index can be rebuilt without persisted plugin data

## entity-relations.test.ts

- passed — relation parsing accepts absent and empty relations
- passed — relation parsing maps one valid relation with a UUID target
- passed — relation parsing parses several relations and normalizes UUID case
- passed — relation parsing reports an invalid entry without hiding valid neighbors: {"type":"related-to","target_entity_id":"06fc0cbc-0100-4b5e-92f4-938b00cb7d08","created_at":"2026-10-28T09:15:00.000Z"}
- passed — relation parsing reports an invalid entry without hiding valid neighbors: {"id":"invalid","type":"related-to","target_entity_id":"06fc0cbc-0100-4b5e-92f4-938b00cb7d08","created_at":"2026-10-28T09:15:00.000Z"}
- passed — relation parsing reports an invalid entry without hiding valid neighbors: {"id":"e2c1b5b7-8856-42f4-a958-63ac4944b441","type":"related-to","created_at":"2026-10-28T09:15:00.000Z"}
- passed — relation parsing reports an invalid entry without hiding valid neighbors: {"id":"e2c1b5b7-8856-42f4-a958-63ac4944b441","type":"related-to","target_entity_id":"Characters/Noah.md","created_at":"2026-10-28T09:15:00.000Z"}
- passed — relation parsing reports an invalid entry without hiding valid neighbors: {"id":"e2c1b5b7-8856-42f4-a958-63ac4944b441","type":"invalid type!","target_entity_id":"06fc0cbc-0100-4b5e-92f4-938b00cb7d08","created_at":"2026-10-28T09:15:00.000Z"}
- passed — relation parsing reports an invalid entry without hiding valid neighbors: {"id":"e2c1b5b7-8856-42f4-a958-63ac4944b441","type":"related-to","target_entity_id":"06fc0cbc-0100-4b5e-92f4-938b00cb7d08","created_at":"yesterday"}
- passed — relation parsing reports an invalid entry without hiding valid neighbors: {"id":"e2c1b5b7-8856-42f4-a958-63ac4944b441","type":"related-to","target_entity_id":"06fc0cbc-0100-4b5e-92f4-938b00cb7d08","created_at":"2026-02-30T10:00:00.000Z"}
- passed — relation parsing reports an invalid entry without hiding valid neighbors: {"id":"e2c1b5b7-8856-42f4-a958-63ac4944b441","type":"related-to","target_entity_id":"ca829f16-35b0-4e68-857b-d54cfc73caed","created_at":"2026-10-28T09:15:00.000Z"}
- passed — relation parsing reports an invalid entry without hiding valid neighbors: null
- passed — relation parsing reports an invalid entry without hiding valid neighbors: %j
- passed — relation parsing reports an invalid entry without hiding valid neighbors: "not an object"
- passed — relation parsing reports a malformed container: null
- passed — relation parsing reports a malformed container: {}
- passed — relation parsing reports a malformed container: "invalid"
- passed — relation parsing reports a malformed container: 12
- passed — relation parsing reports manually duplicated edge identities and exact duplicates
- passed — relation parsing keeps an entity usable despite malformed relation YAML
- passed — relation validation rejects an exact duplicate in domain logic
- passed — relation validation allows different relation types to the same target
- passed — relation validation rejects self-relations including alternate UUID casing
- passed — relation persistence serializes the requested names without paths
- passed — relation persistence adds one edge and preserves other relations, properties and user metadata
- passed — relation persistence removes exactly one edge, preserving malformed neighbors and all metadata
- passed — relation persistence cannot create duplicates even when called without the UI
- passed — relation persistence refuses to replace malformed containers
- passed — relation persistence rejects stale removal and duplicated IDs without changing YAML

## entity-type-registry.test.ts

- passed — global entity type registry seeds seven empty built-ins once and preserves their order after restart
- passed — global entity type registry keeps type identity when label and creation folder change
- passed — global entity type registry normalizes Research Question safely
- passed — global entity type registry normalizes Étrange créature safely
- passed — global entity type registry normalizes 42 safely
- passed — global entity type registry retires and restores a custom type without losing its schema
- passed — global entity type registry rejects built-in retirement, duplicate IDs and unsafe folders
- passed — global entity type registry serializes concurrent changes and publishes only successfully persisted definitions
- passed — global entity type registry retains unreadable definitions for recovery while seeding missing built-ins
- passed — reusable property schemas persists a reusable 'text' definition, independently of instance values
- passed — reusable property schemas persists a reusable 'number' definition, independently of instance values
- passed — reusable property schemas persists a reusable 'rating' definition, independently of instance values
- passed — reusable property schemas persists a reusable 'boolean' definition, independently of instance values
- passed — reusable property schemas persists a reusable 'select' definition, independently of instance values
- passed — reusable property schemas rejects duplicate keys including retired keys, and keeps keys and types immutable
- passed — reusable property schemas rejects invalid schema configuration {"key":"__proto__"}
- passed — reusable property schemas rejects invalid schema configuration {"label":""}
- passed — reusable property schemas rejects invalid schema configuration {"type":"formula"}
- passed — reusable property schemas rejects invalid schema configuration {"type":"rating","max":0}
- passed — reusable property schemas rejects invalid schema configuration {"type":"rating","max":2.5}
- passed — reusable property schemas rejects invalid schema configuration {"type":"rating"}
- passed — reusable property schemas rejects invalid schema configuration {"type":"select","options":[]}
- passed — reusable property schemas rejects invalid schema configuration {"type":"select","options":["a","a"]}
- passed — reusable property schemas rejects invalid schema configuration {"type":"number","defaultValue":"invalid"}
- passed — reusable property schemas rejects invalid schema configuration {"type":"rating","max":3,"defaultValue":5}
- passed — reusable property schemas rejects invalid schema configuration {"type":"boolean","defaultValue":"false"}
- passed — reusable property schemas rejects invalid schema configuration {"type":"select","options":["a"],"defaultValue":"b"}
- passed — reusable property schemas permits max/options changes without migrating incompatible entity values
- passed — registry-driven generic creation creates a custom type with new UUID, inherited workspace, origin and virtual schema fields

## frontmatter-mapper.test.ts

- passed — frontmatter mapper maps a valid idea without relying on the path as identity
- passed — frontmatter mapper requires an id and rejects malformed type identifiers
- passed — frontmatter mapper rejects non-object metadata: null
- passed — frontmatter mapper rejects non-object metadata: undefined
- passed — frontmatter mapper rejects non-object metadata: %s
- passed — frontmatter mapper rejects non-object metadata: yaml
- passed — frontmatter mapper rejects non-object metadata: 3
- passed — frontmatter mapper rejects malformed fields: {"bs_id":"not-a-uuid"}
- passed — frontmatter mapper rejects malformed fields: {"bs_id":42}
- passed — frontmatter mapper rejects malformed fields: {"bs_status":"other"}
- passed — frontmatter mapper rejects malformed fields: {"bs_status":[]}
- passed — frontmatter mapper rejects malformed fields: {"bs_workspace":" "}
- passed — frontmatter mapper rejects malformed fields: {"bs_workspace":1}
- passed — frontmatter mapper rejects malformed fields: {"bs_created":"yesterday"}
- passed — frontmatter mapper rejects malformed fields: {"bs_updated":"2026-99-99T00:00:00Z"}
- passed — frontmatter mapper rejects malformed fields: {"bs_created":"2026-11-26T14:03:07.745Z"}
- passed — frontmatter mapper rejects malformed fields: {}
- passed — frontmatter mapper rejects malformed fields: {"bs_created":"2026-02-30T10:00:00.000Z"}
- passed — frontmatter mapper rejects malformed fields: {"bs_workspace":"two\nlines"}
- passed — frontmatter mapper does not recognize non-Markdown files
- passed — frontmatter mapper normalizes UUID letter case
- passed — frontmatter mapper writes only namespaced metadata and preserves unrelated properties

## inbox-pagination.test.ts

- passed — pagination after query processing returns no rows or page buttons for zero results
- passed — pagination after query processing handles fewer than one page
- passed — pagination after query processing handles exactly one full page
- passed — pagination after query processing renders only the correct first slice
- passed — pagination after query processing renders the middle page with accurate summary
- passed — pagination after query processing renders the partial final page
- passed — pagination after query processing supports previous/next and direct page requests
- passed — pagination after query processing supports 25 rows per page
- passed — pagination after query processing supports 50 rows per page
- passed — pagination after query processing supports 100 rows per page
- passed — pagination after query processing clamps pages after search or filters shrink results
- passed — pagination after query processing normalizes invalid page -4
- passed — pagination after query processing normalizes invalid page 0
- passed — pagination after query processing normalizes invalid page NaN
- passed — pagination after query processing bounds the number of page controls with ellipses
- passed — pagination after query processing scopes Select this page and batch IDs to rendered rows only
- passed — pagination after query processing applies Workspace/search/filter/sort before slicing, with no source mutation
- passed — floating form viewport placement anchors below when there is room
- passed — floating form viewport placement flips above near the bottom edge
- passed — floating form viewport placement shifts away from the right viewport edge
- passed — floating form viewport placement shrinks to narrow widths and supports internal scrolling
- passed — floating form viewport placement caps a tall form to the viewport
- passed — documented canvas controls contains actual supported selection/pan/open controls as text

## interaction-consolidation.test.ts

- passed — Workspace-local Inbox queries searches title or type without case sensitivity: TRAIN
- passed — Workspace-local Inbox queries searches title or type without case sensitivity: mIrA
- passed — Workspace-local Inbox queries searches title or type without case sensitivity: character
- passed — Workspace-local Inbox queries searches title or type without case sensitivity:   Zulu
- passed — Workspace-local Inbox queries returns an empty result for an unmatched search
- passed — Workspace-local Inbox queries scopes to the active Workspace and preserves the Idea inbox lifecycle
- passed — Workspace-local Inbox queries omits archived non-Idea entities
- passed — Workspace-local Inbox queries filters by Entity type
- passed — Workspace-local Inbox queries filters board membership in either direction
- passed — Workspace-local Inbox queries counts incoming and outgoing relations, without treating an unrelated entity as related
- passed — Workspace-local Inbox queries retains outgoing dangling links as relations
- passed — Workspace-local Inbox queries uses a documented seven-day updated window
- passed — Workspace-local Inbox queries combines search, type, board, relations and recent filters
- passed — Workspace-local Inbox queries sorts newest deterministically
- passed — Workspace-local Inbox queries sorts oldest deterministically
- passed — Workspace-local Inbox queries sorts updated deterministically
- passed — Workspace-local Inbox queries sorts az deterministically
- passed — Workspace-local Inbox queries sorts za deterministically
- passed — visible selection safety selects, toggles and clears without duplicates
- passed — visible selection safety selects ranges in displayed order
- passed — visible selection safety clears hidden selection before batch actions and invalidates a hidden range anchor
- passed — batch board actions and trash adds several distinct current-Workspace UUIDs in one save without editing entities
- passed — batch board actions and trash skips existing placements, retaining their exact position
- passed — batch board actions and trash rejects moved/missing selections atomically
- passed — batch board actions and trash trashes selected notes only, cleans board/groups and preserves incoming dangling edges
- passed — batch board actions and trash reports partial failures and deduplicates requests without cascading relations
- passed — batch board actions and trash reports successful trash separately from a failed layout cleanup
- passed — batch board actions and trash does not trash an entity moved to another Workspace
- passed — batch board actions and trash settles a selection atomically and keeps its group memberships even beyond bounds
- passed — batch board actions and trash rejects invalid batch positions without publishing a partial move
- passed — temporary multi-root Focus shows one root and its incoming/outgoing neighbors, hiding unrelated entities without changing state
- passed — temporary multi-root Focus unions roots but never recursively expands neighbors of neighbors
- passed — temporary multi-root Focus removing a root recalculates visibility; an empty root list means Show all
- passed — temporary multi-root Focus rejects missing, off-board and moved roots while deduplicating valid roots
- passed — temporary multi-root Focus keeps persisted groups intact while resolving visible members
- passed — temporary multi-root Focus includes a newly connected Idea as a neighbor without making it a root
- passed — concise product documentation includes all five universal kinds, meanings and directed examples

## note-path.test.ts

- passed — note paths uses the first meaningful line, including Markdown heading/list markers
- passed — note paths sanitizes invalid characters and preserves readable Unicode
- passed — note paths limits UTF-8 filename length without splitting an emoji
- passed — note paths generates collision suffixes without overwriting the first filename
- passed — note paths normalizes relative folder separators before the host normalizes the path
- passed — note paths rejects invalid folder
- passed — note paths rejects invalid folder
- passed — note paths rejects invalid folder /
- passed — note paths rejects invalid folder /outside
- passed — note paths rejects invalid folder ../outside
- passed — note paths rejects invalid folder Ideas/../outside
- passed — note paths rejects invalid folder Ideas/./inside
- passed — note paths rejects invalid folder C:\outside
- passed — note paths rejects invalid folder Ideas/bad?
- passed — note paths rejects invalid folder CON
- passed — note paths rejects invalid folder Ideas/folder.
- passed — note paths takes the title from the current filename rather than the original path

## plot-threads.test.ts

- passed — Plot Thread membership through generic relations creates a normal Plot Thread through the existing creation API
- passed — Plot Thread membership through generic relations adds one association using the existing writer with commit-time scope
- passed — Plot Thread membership through generic relations supports multiple threads and removes only the chosen association
- passed — Plot Thread membership through generic relations does not add duplicates when an outgoing association already exists
- passed — Plot Thread membership through generic relations recognizes incoming generic links without writing a reverse duplicate
- passed — Plot Thread membership through generic relations removes both existing directions explicitly while preserving other relation kinds
- passed — Plot Thread membership through generic relations does not reinterpret supports as membership
- passed — Plot Thread membership through generic relations does not reinterpret originated-from as membership
- passed — Plot Thread membership through generic relations does not reinterpret appears-in as membership
- passed — Plot Thread membership through generic relations rejects incompatible endpoints without a write
- passed — Plot Thread membership through generic relations rejects incompatible endpoints without a write
- passed — Plot Thread membership through generic relations rejects a deleted target without reporting success
- passed — Plot Thread membership through generic relations propagates write failure without fabricating membership
- passed — Plot Thread membership through generic relations reports partial removal and retains actual remaining membership
- passed — Plot Thread membership through generic relations preserves unknown fields, narrative ranks and unrelated malformed relation entries
- passed — Plot Thread membership through generic relations is a no-op when removing an absent membership
- passed — Thread progression derived from the M8 Plot orders membership by Section and Scene rank rather than relation creation or title
- passed — Thread progression derived from the M8 Plot presents Unplaced separately and deterministically, including invalid Section references
- passed — Thread progression derived from the M8 Plot recomputes order after native metadata changes without altering membership
- passed — Thread progression derived from the M8 Plot keeps the Plot usable when there are no threads
- passed — Thread progression derived from the M8 Plot scopes discovery to the current Workspace and excludes foreign Scene membership
- passed — Thread progression derived from the M8 Plot reports missing Scene references on a thread without inventing membership
- passed — Thread progression derived from the M8 Plot retains unresolved Scene links and recovers if the same UUID reappears
- passed — Thread progression derived from the M8 Plot reloads serialized relations into a fresh index without new state
- passed — Thread progression derived from the M8 Plot projects 107 Scenes and many threads without mutating Entities or spatial data

## plot.test.ts

- passed — Story placement mapper reads an unplaced Scene undefined without inventing order
- passed — Story placement mapper reads an unplaced Scene {} without inventing order
- passed — Story placement mapper reads an unplaced Scene {"section_id":null} without inventing order
- passed — Story placement mapper reads an unplaced Scene {"section_id":""} without inventing order
- passed — Story placement mapper reads Scene and Section ranks and normalizes UUID case
- passed — Story placement mapper retains malformed structure null for recovery
- passed — Story placement mapper retains malformed structure %j for recovery
- passed — Story placement mapper retains malformed structure "bad" for recovery
- passed — Story placement mapper retains malformed structure 42 for recovery
- passed — Story placement mapper reports malformed order first without rejecting the Entity
- passed — Story placement mapper reports malformed order NaN without rejecting the Entity
- passed — Story placement mapper reports malformed order Infinity without rejecting the Entity
- passed — Story placement mapper reports malformed order 1.7976931348623157e+308 without rejecting the Entity
- passed — Story placement mapper repairs an invalid reference explicitly while preserving neighboring metadata
- passed — Story placement mapper cleanly removes owned placement fields without overwriting a concurrent edit
- passed — sparse narrative ordering between null and null gives 1000
- passed — sparse narrative ordering between 1000 and null gives 2000
- passed — sparse narrative ordering between null and 1000 gives 0
- passed — sparse narrative ordering between 2000 and 3000 gives 2500
- passed — sparse narrative ordering between 1000 and 1001 gives null
- passed — sparse narrative ordering between 1000 and 1000 gives null
- passed — sparse narrative ordering between 9007199254740991 and null gives null
- passed — sparse narrative ordering changes only the moved Scene when a gap exists
- passed — sparse narrative ordering repeated insertions eventually rebalance only the destination list deterministically
- passed — sparse narrative ordering rebalances missing/duplicate manual ranks and gives a new Section a rank
- passed — Plot projection and generic Section identity seeds one safe built-in, preserving custom conflicts and generic relation compatibility
- passed — Plot projection and generic Section identity derives Section/Scene/global order and display numbering without persisted indexes
- passed — Plot projection and generic Section identity leaves M7 Scenes unplaced without metadata or source mutation
- passed — Plot projection and generic Section identity handles missing, cross-Workspace, wrong-type and malformed references as unresolved
- passed — Plot projection and generic Section identity resolves a Section rename by UUID without changing Scene placement
- passed — Plot application writes places, moves, reorders and unplaces using minimal writes, with untouched other Sections
- passed — Plot application writes rejects invalid source/target types and cross-Workspace Section assignment
- passed — Plot application writes serializes moves against the latest state and preserves index data on failed writes
- passed — Plot application writes reports partial rebalance failure and leaves actual persisted order authoritative
- passed — Plot application writes creates Sections, placed Scenes and unplaced Scenes through generic EntityWriter
- passed — Plot application writes reports a safe created note when placement fails, and rejects nested Sections before creation

## relation-index.test.ts

- passed — EntityIndex relation queries resolves outgoing targets and derives incoming from the source only
- passed — EntityIndex relation queries finds multiple incoming edges across types and sources
- passed — EntityIndex relation queries survives target and source renames without changing edge identity
- passed — EntityIndex relation queries retains dangling relations after target deletion and resolves a restored target
- passed — EntityIndex relation queries updates incoming queries after external metadata edits and source deletion

## release-package.test.mjs

- passed — local RC1 release validation accepts the explicit desktop contract without inventing a public version
- passed — local RC1 release validation rejects conflicting release metadata: {"id":"new-id"}
- passed — local RC1 release validation rejects conflicting release metadata: {"version":"1.0.0-rc1"}
- passed — local RC1 release validation rejects conflicting release metadata: {"version":"1.0.0"}
- passed — local RC1 release validation rejects conflicting release metadata: {"minAppVersion":"1.5.0"}
- passed — local RC1 release validation rejects conflicting release metadata: {"isDesktopOnly":false}
- passed — local RC1 release validation rejects conflicting release metadata: {"description":"Missing period"}
- passed — local RC1 release validation rejects non-semantic leading-zero versions even when package metadata agrees
- passed — local RC1 release validation rejects a stale versions.json entry
- passed — local RC1 release validation accepts bundled runtime libraries and externalizes only Obsidian
- passed — local RC1 release validation rejects development input scripts/smoke-m10.mjs
- passed — local RC1 release validation rejects development input tests/obsidian-adapter-stub.ts
- passed — local RC1 release validation rejects development input node_modules/react/cjs/react.development.js
- passed — local RC1 release validation rejects instrumentation/path marker //# sourceMappingURL=local.map
- passed — local RC1 release validation rejects instrumentation/path marker /home/person/Projects/test
- passed — local RC1 release validation rejects instrumentation/path marker window.tcProbe=1
- passed — local RC1 release validation rejects instrumentation/path marker debugger;
- passed — local RC1 release validation rejects an unbundled runtime dependency
- passed — local RC1 release validation rejects assets without bundled notices

## repository-hardening.test.ts

- passed — repository commit and refresh hardening rejects a deleted target even while its index entry remains stale
- passed — repository commit and refresh hardening reads target metadata before commit: {"bs_type":"idea"}
- passed — repository commit and refresh hardening reads target metadata before commit: {"bs_workspace":"elsewhere"}
- passed — repository commit and refresh hardening reads target metadata before commit: {"bs_id":"7631b173-505e-4a2f-b19e-d31e3aab8816"}
- passed — repository commit and refresh hardening rejects a source type changed externally before its queued commit
- passed — repository commit and refresh hardening rejects a target deleted after preparation but before the source callback
- passed — repository commit and refresh hardening does not let an older delayed read overwrite a newer external edit
- passed — repository commit and refresh hardening does not claim success if post-write refresh cannot read persisted data
- passed — repository commit and refresh hardening preserves both original rejection and refresh failure in the error
- passed — repository commit and refresh hardening serializes two additions and rejects the duplicate without losing the first
- passed — repository commit and refresh hardening refreshes externally removed relations after a stale removal rejects
- passed — repository commit and refresh hardening refreshes a stale existing membership before treating Add as a no-op
- passed — repository commit and refresh hardening rejects a changed relation rather than deleting the newer target
- passed — repository commit and refresh hardening rejects malformed containers without overwriting unknown data
- passed — repository commit and refresh hardening recovers from partial removal by rebuilding persisted state before retry

## schema-values.test.ts

- passed — schema value projection distinguishes absent, default and explicit values without materializing defaults
- passed — schema value projection retains incompatible explicit values {"key":"motivation","label":"Motivation","type":"rating","retired":false,"max":3}
- passed — schema value projection retains incompatible explicit values {"key":"motivation","label":"Motivation","type":"select","retired":false,"options":["hero"]}
- passed — schema value projection retains incompatible explicit values {"key":"motivation","label":"Motivation","type":"text","retired":false}
- passed — schema value projection retains incompatible explicit values {"key":"motivation","label":"Motivation","type":"text","retired":false}
- passed — schema value projection retains incompatible explicit values {"key":"motivation","label":"Motivation","type":"number","retired":false}
- passed — schema value projection retains incompatible explicit values {"key":"motivation","label":"Motivation","type":"boolean","retired":false}
- passed — schema value projection preserves unknown type IDs, orphaned values, local properties and relations
- passed — schema value projection keeps malformed roots available for repair: "bad container"
- passed — schema value projection keeps malformed roots available for repair: 1
- passed — schema value projection keeps malformed roots available for repair: null
- passed — schema value projection keeps malformed roots available for repair: 42
- passed — narrow schema value writes writes, updates and resets only an explicit value, preserving all neighbors
- passed — narrow schema value writes writes the undefined value without persisting the schema
- passed — narrow schema value writes writes the undefined value without persisting the schema
- passed — narrow schema value writes writes the undefined value without persisting the schema
- passed — narrow schema value writes writes the undefined value without persisting the schema
- passed — narrow schema value writes writes the undefined value without persisting the schema
- passed — narrow schema value writes resets explicit values to a virtual default
- passed — narrow schema value writes rejects stale values and schema changes without touching metadata
- passed — narrow schema value writes rejects invalid replacements and malformed roots without changing them

## story.test.ts

- passed — M7 configuration boundaries upgrades M6.6 without opting in or changing types, relations, boards or source configuration
- passed — M7 configuration boundaries enables/disables/re-enables Story independently of type availability and entity data
- passed — M7 configuration boundaries does not publish failed experience saves
- passed — M7 configuration boundaries enables recommended types through a serialized registry operation without lost updates
- passed — M7 configuration boundaries preserves malformed experience definitions for recovery
- passed — Plot Thread generic identity seeds one stable built-in with its folder and no opinionated schema
- passed — Plot Thread generic identity preserves an existing custom conflict, retired=false, without replacement after restart
- passed — Plot Thread generic identity preserves an existing custom conflict, retired=true, without replacement after restart
- passed — Plot Thread generic identity supports generic creation, properties, relations and Create From
- passed — Story collections and overview scopes 'Scenes' to the active Workspace, retaining disabled/archived material
- passed — Story collections and overview scopes 'Characters' to the active Workspace, retaining disabled/archived material
- passed — Story collections and overview scopes 'Locations' to the active Workspace, retaining disabled/archived material
- passed — Story collections and overview scopes 'Plot Threads' to the active Workspace, retaining disabled/archived material
- passed — Story collections and overview scopes 'Ideas' to the active Workspace, retaining disabled/archived material
- passed — Story collections and overview counts real indexed material only and has no Scene fallback placeholder
- passed — Story collections and overview resolves the latest updated Scene and ignores another Workspace
- passed — Story collections and overview follows native body edits using cached mtime without changing metadata
- passed — Story collections and overview falls back deterministically for unavailable timestamps
- passed — Story collections and overview searches titles only, case-insensitively, before shared pagination
- passed — Story collections and overview reuses updated sorting with stable ties
- passed — Story collections and overview reuses newest sorting with stable ties
- passed — Story collections and overview reuses az sorting with stable ties
- passed — Story collections and overview reuses za sorting with stable ties
- passed — Story collections and overview creates 'Scene' through the same generic writer without extra state
- passed — Story collections and overview creates 'Character' through the same generic writer without extra state
- passed — Story collections and overview creates 'Location' through the same generic writer without extra state
- passed — Story collections and overview creates 'Plot Thread' through the same generic writer without extra state
- passed — Story collections and overview creates 'Idea' through the same generic writer without extra state

## workspaces.test.ts

- passed — workspace configuration and active context seeds default with all pre-existing active types once, without changing the M3 configuration
- passed — workspace configuration and active context preserves the configured pre-M4 capture workspace without inferring IDs from notes
- passed — workspace configuration and active context does not revive the obsolete capture setting after M4 configuration loss
- passed — workspace configuration and active context creates a normalized stable ID, description and default Idea membership
- passed — workspace configuration and active context persists switching and retirement fallback before publishing
- passed — workspace configuration and active context rejects protected retirement, duplicate IDs, unknown switching and unsafe identifiers
- passed — workspace configuration and active context serializes updates, preserves state on persistence failure and unsubscribes
- passed — workspace configuration and active context preserves unreadable configuration for recovery and falls back from a retired active workspace
- passed — workspace creation boundaries and queries filters globally active types through enabled IDs and preserves disabled existing entities
- passed — workspace creation boundaries and queries does not silently enable newly defined global types and excludes retired types
- passed — workspace creation boundaries and queries keeps the source workspace when active context changes and rejects disabled Create From programmatically
- passed — workspace creation boundaries and queries filters Inbox without changing the global UUID index or existing Focus identity
- passed — workspace relation definitions and policy keeps all five universal kinds independent of workspace configuration
- passed — workspace relation definitions and policy resolves a custom relation only in its owning workspace and preserves its stable ID on edits
- passed — workspace relation definitions and policy protects universal ID related-to from custom replacement
- passed — workspace relation definitions and policy protects universal ID supports from custom replacement
- passed — workspace relation definitions and policy protects universal ID alternative-to from custom replacement
- passed — workspace relation definitions and policy protects universal ID depends-on from custom replacement
- passed — workspace relation definitions and policy protects universal ID originated-from from custom replacement
- passed — workspace relation definitions and policy validates character → scene in novel
- passed — workspace relation definitions and policy validates location → scene in novel
- passed — workspace relation definitions and policy validates character → character in novel
- passed — workspace relation definitions and policy validates character → scene in default
- passed — workspace relation definitions and policy interprets empty restrictions as any enabled active type
- passed — workspace relation definitions and policy preserves retired definitions for display but excludes new links and supports restoration
- passed — workspace relation definitions and policy permits universal cross-workspace edges, preserving UUID resolution across rename/delete
- passed — workspace relation definitions and policy marks incompatible manual edges and unknown definitions without discarding target identity
- passed — workspace relation definitions and policy uses the existing YAML structure and duplicate/self protections for custom edges
