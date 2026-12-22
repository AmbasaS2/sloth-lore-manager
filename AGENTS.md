# Contribution guidelines

## Public content

- Create fictional examples and test fixtures from scratch. Never reuse personal material, even after anonymization.
- Keep private conversations, requests, internal instructions, work reports, approval records, credentials, personal data, local paths, private links, performance experiments, comparative research and analyses of other projects' code outside the public repository.
- Preserve author credits, licenses, copyright notices, sources, dependency information and compatibility guidance. Obtain explicit approval from the project owner before publishing optional comparisons or evaluations of other projects.
- Keep README and changelog entries focused on usage, features, changes and attribution. Preserve essential technical specifications and regression tests.
- Apply these rules to code, comments, tests, documentation, images, build artifacts, commit messages, branch names, pull requests, issues and GitHub Actions logs.

## Review and release

- Immediately before each commit, inspect the staged diff and any binary or generated files. Immediately before each push, review every outgoing commit, its message, the branch name and the full outgoing diff. Check proposed posts and workflow output for private information before publication.
- Stop publication if unsuitable material is found. Move it to private storage and review the cleaned changes again. For existing exposures, check history, branches, tags, pull requests, artifacts and logs even after the current file is fixed.
- Exclude unnecessary files, source maps, temporary builds, logs, caches and unused images. Keep all files required for installation and execution, including required release builds.
- Preserve existing features, user settings, installation and automatic update compatibility. Remove completed branches only after checking for unmerged changes and open pull requests.

## Performance and compatibility

- Establish a reproducible baseline using the current default branch, manifest, installed version, host and browser. Trace event handlers and measure call counts before making changes. Never reset user data or translations.
- Preserve responsiveness on startup, entry switches, expansion and input. Remove duplicate work first. Reuse existing events and queues. Avoid polling, repeated timers, nested animation frames, new observers, overlays, automatic retries and full redraws. Document the measured cost and obtain approval for exceptions.
- Update only changed rows. Avoid forced layout, visibility checks on collapsed rows and global DOM scans. Coalesce resize events and avoid reflow for height-only mobile keyboard changes. Preserve native toggles and cancel obsolete work when switching books.
- Reuse translation and content hashes until the source changes. Avoid rebuilding token summaries on every keystroke. Save only the affected book and preserve optional integrations without idle work.
- Use scoped styles and existing in-app dialogs. Keep menu placement within the visible shelf without polling. Preserve explicit single-entry translation, unsaved edits, conflict checks and error reporting.

## Regression checks

- Compare adding and editing one entry in books of 25 and 240 entries. Require zero costly visibility checks on collapsed rows and no unnecessary full layout passes. Preserve existing monitoring limits, cleanup, weak references and width-based resize handling.
- Test book switches during translation, batches of two or three entries, cancellation, late responses, target identity, storage paths and loading state cleanup. Run the full suite and add targeted regression tests.
- Verify changes in an isolated host where possible. Distinguish simulated tests from device checks and document limitations privately. Keep changes scoped, preserve unrelated presentation, prompts and storage, and use fast-forward updates for routine releases.

## Data ownership

- Use an independent namespace for extension settings, chat metadata, browser storage, files, commands, events and UI. Respect the host's shared interfaces and other extensions' ownership of their data.
- Copy legacy data only when the destination is absent. Verify the saved copy by reading it back before treating migration as complete. Preserve legacy data except verified identical duplicates in extension_settings. For a shared upstream identifier, cleanup also requires a complete installed-extension inventory confirming upstream is absent. Never remove other user data or remove user data on uninstall.
- Test installation, migration, updates and coexistence with the upstream extension when applicable. Keep credits, licensing and the provenance of modified code intact.
