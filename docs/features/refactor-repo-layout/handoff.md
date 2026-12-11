# Hand-off: putting the rewritten history and the refactor on GitHub

Run these in order. Each step needs the one before it. On 2026-12-11, `origin/main` was still
`b39489e0c7eea575e1bcd39203a40e83cfbbd753`, and no PR was open.

0. **Merge nothing else into `main` until step 3's PR is merged.** That includes Dependabot PRs and the web editor. If
   anything lands on `main` before step 1, the history rewrite (plan Task 1) has to be redone. Anything that lands
   between step 1 and step 3 has to be rebased onto the new history. [history-map.md](history-map.md) maps each old
   commit to its new one.

1. **Push the rewritten `main`:**

   ```sh
   git push --force-with-lease=main:b39489e0c7eea575e1bcd39203a40e83cfbbd753 origin main
   ```

   The lease refuses the push if anyone pushed to `main` in the meantime. In that case, stop and redo Task 1. Old
   clones and forks keep the old SHAs. The rewritten commits no longer link to PRs #1–#5.

2. **Repository settings** (on GitHub, before step 3, so that the merge already uses them):
   - Settings → Actions → General → Workflow permissions: turn on **"Allow GitHub Actions to create and approve pull
     requests"**. Without it, release-please can't open its release PR.
   - Settings → General → Pull Requests: allow **squash merging** only, and set its default commit message to **"Pull
     request title"**. That makes every PR title a commit on `main`, and release-please reads those commits.

3. **Push the branch and open the PR:**

   ```sh
   git push -u origin refactor-repo-layout
   gh pr create --base main --head refactor-repo-layout \
     --title "refactor: restructure the repo, add a Nix flake and release with release-please" \
     --body "Moves the code to invoice-core/, desktop/ and desktop/ui/, replaces shell.nix with a flake, and cuts releases with release-please. See docs/features/refactor-repo-layout/."
   ```

   Wait for CI and the `PR title` check, then **squash-merge** it. The squashed commit is a `refactor`, so it raises no
   version by itself.

4. **The first release PR:** after the merge, the `Release` workflow opens `chore(main): release 0.1.0`. Before you
   merge it, check that:
   - it changes only `CHANGELOG.md` and `.release-please-manifest.json` (`0.0.0` → `0.1.0`). The version files already
     say 0.1.0.
   - `CHANGELOG.md` lists each `feat` and `fix` once.

   Merging it tags `v0.1.0`, builds both installers into a draft release and publishes the draft once `latest.json`
   checks out. From the second release on, the release PR also changes one version line each in
   `desktop/Cargo.toml`, `desktop/tauri.conf.json` and `Cargo.lock`.

5. **If a release build fails:**
   - A flaky failure in `build` or `publish`: use **"Re-run failed jobs"**. Never use "Re-run all jobs", because
     release-please would find no new release and skip the build.
   - If `release-please` itself failed, or after you merged a fix to the workflow: run the `Release` workflow by hand
     (Actions → Release → Run workflow) with the tag, e.g. `v0.1.0`. It rebuilds that draft from the tagged source. A
     fix to the app's source needs a new release instead. Delete the abandoned draft, but **keep its tag**:
     release-please finds the last release by that tag. Without it, the next release PR starts over and lists the whole
     history again.
   - If a newer push cancels a manual run, start the run again.
   - Don't make CI or the title check required. Release PRs are opened with `GITHUB_TOKEN` and get no checks. Closing
     and reopening one runs them.
