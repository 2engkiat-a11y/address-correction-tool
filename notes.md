# Notes

Context for picking up work on this repo in a new session/machine.

## Recent change (2026-07-27)

- **Issue**: On mobile, after submitting a search (postal code / address / lat,long), the on-screen keyboard stayed open instead of dismissing.
- **Fix**: Added `searchInput.blur();` at the top of the search form's `submit` handler in [app.js](app.js), right after `e.preventDefault()` and before any async work. Blurring synchronously within the submit event (a user gesture) is required for mobile browsers to actually close the keyboard.
- Commit: `caef5e3` — "Dismiss on-screen keyboard when search is submitted"

## Working with this repo on a new machine

- Clone: `git clone https://github.com/2engkiat-a11y/address-correction-tool.git`
- GitHub auth (per-machine, not shared via git): `gh auth login --hostname github.com --git-protocol https --web`, then `gh auth setup-git`
- Git identity is set locally (repo-scoped, not global) as:
  - `user.name = "2engkiat-a11y"`
  - `user.email = "2engkiat-a11y@users.noreply.github.com"`
- Site is static HTML/CSS/JS with Leaflet + OneMap, deployed via GitHub Pages from `main` — pushes to `main` go live within a minute or two.
- See [SETUP.md](SETUP.md) for the Apps Script backend deployment details.
