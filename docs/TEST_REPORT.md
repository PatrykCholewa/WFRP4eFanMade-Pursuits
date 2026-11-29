# Test report — 0.4.4

Target: Foundry VTT 14 / WFRP4e. `npm test`: 56 passing tests.

Coverage:
- Shared clock, track switching, pause/resume, seek, loops and late joining.
- No overlapping audio, stale loads, delayed unlock, error handling.
- Integrated module entry point in simulated GM/player clients, settings propagation and permissions.
- ID migration preserves old data and existing new settings; standard board paths repaired.
- Chase board creation writes its background to the V14 Level, and opening an existing board repairs an absent image.
- Native playlist DOM fixture with LinkeDOM: existing native rows/controls retained; repeated rendering does not duplicate chain buttons or current track; native play buttons route to shared time; unrelated playlists pass through.
- Player current-track DOM exposes name, timestamp and resync only, without GM transport or seek controls.
- Timestamp parsing, slider preview/commit and ±10 controls.
- User manually verified the chase board and music in Foundry VTT 14; the server-side settings migration fix is covered by an automated regression test.
- Puzzle prerequisites, six rings with mixed couplings (all 4096 configurations reachable and solvable), 12-position cyclic gear, GM overrides and obsolete loot actions. The reset solution is an independent golden test fixture.
- Puzzle DOM, connected cube-net structure, camera framing, observer permissions and reset. Six-ring layout and unfolded net were also inspected in headless Chrome outside Foundry. The key is on the left, opposite the right-side gear: only the unlocking position reveals a highlighted diamond, with no message or gear-side unlock indicator. Tests check all 12 positions, re-closing and pickup. Gear and ring rotations remain forward across wrapping.
- Legacy puzzle upgrade preserves the existing ring positions, key progress, opening, controller and reward history; the primary GM persists six ring positions and the converted gear angle.
- `npm run test:browser` exercises real mouse hit testing in Chrome/Edge through the entire solution: slider, gear, key, socket, coupled rings and seal, plus background drag and unfolding. It reproduced invisible 3D wrapper planes intercepting gear clicks before the pointer-events fix and passes after it. The gear has an asymmetric position marker; successful moves are silent in the text UI. DOM tests verify the absence of inscriptions and instruction tooltips, retaining resistance feedback for blocked attempts.
- Actual puzzle entry point in simulated GM/player/observer clients: sharing, delayed controller propagation, player solve, chat reward, authorized claim over the module socket and urn extraction.
- Inventory fixtures mirror the locally inspected WFRP 10.1.2 behavior that clears item location on creation. Six items are linked into the real container schema only after creation, with reserved IDs and retry recovery after placement/commit failure.
- New and previously claimed puzzle chests use zero capacity with zero-weight original contents (0/0); normalization preserves the items and does not trigger the urn.
- Duplicate claims, stale cards, ownership checks and chat messages arriving before their settings.
- One-shot urn trigger, private GM message and optional macro; whole-chest moves and ordinary contents do not trigger. Nested bags, rapid reinsertion, item deletion/copy to another actor, GM reconnect and reset with previously claimed items are covered.

Package script checks JavaScript syntax, manifest resources, compendium presence and ZIP integrity. LinkeDOM is test-only and excluded from the installable ZIP.

Not verified by automated tests: exact production PlaylistDirectory markup across V14 builds, WFRP themes, native audio output, server-side settings migration against a live world, actual network/socket propagation, compendium loading, and claiming/extracting the urn on a live WFRP actor sheet. Browser preview checks cover the standalone puzzle view; document operations, hooks, sockets and audio APIs in automated tests are simulated.
