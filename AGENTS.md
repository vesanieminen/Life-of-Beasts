# Continuing Life of Beasts

Start each development session by reading HANDOFF.md, ROADMAP.md and the latest entries in PROGRESS.md. Check the current branch, working tree and recent commits before editing. Life of Beasts is the game. Tumble Bay is its harbor neighborhood. Keep multiplayer local for now.

For every development session, append to PROGRESS.md. Record the request, decisions and reasons, completed work, exact verification results, pending issues, release status and next action. Clearly distinguish user requirements from tuning choices. Record partial progress before handing off unfinished work. Keep HANDOFF.md and ROADMAP.md current, and update README.md and in-game help when controls change. Avoid storing secrets or private recordings.

Keep each plan with the code it describes. Maintain CITY_PLAN.md alongside playground/city-plan.js for districts, streets, buildings, play areas and travel stops. Update Motion.md when changing physics or control behavior. Track planned work and verification gaps in ROADMAP.md, current setup and test commands in HANDOFF.md, and results in PROGRESS.md.

Use the commands in HANDOFF.md. Rebuild TumbleBay.html from source for runtime changes and keep it in the same commit. Record the verified Git revision and Sites version in a follow-up log entry when publishing. Preserve work from other sessions.

The owner wants GitHub kept current after every development session. Fetch the latest changes before working. Review the diff, run relevant checks, then commit and push the session's source, assets, tests, build and documentation changes to GitHub. Use main unless the owner specifies a different branch. Verify the remote commit and report anything still local or blocked. Never force-push over other work. Leave dependencies, temporary files, generated screenshots, credentials and private recordings out of Git. Public Sites releases are separate from repository sync.
