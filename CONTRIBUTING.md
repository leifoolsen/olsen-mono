# Contributing Guidelines

This file contains the contributing guide covering branch naming conventions, the rebase-and-squash Git workflow,
multi-branch and collaboration rules, Conventional Commits formatting, recommended .gitconfig settings, and emergency
recovery commands.

To keep our repository history clean, readable, and easy to maintain, please follow these branch naming, Git workflow,
and commit message conventions.

---

## 1. Branch Naming Conventions

Use descriptive, lowercase branch names separated by hyphens (`kebab-case`) with a clear category prefix:

```text
<type>/<optional-ticket-id>-<short-description>
```

### Allowed Prefixes

| Prefix          | When to use                                 | Example                        |
| :-------------- | :------------------------------------------ | :----------------------------- |
| **`feat/`**     | New features or enhancements                | `feat/123-user-profile-avatar` |
| **`fix/`**      | Bug fixes                                   | `fix/456-login-redirect-loop`  |
| **`hotfix/`**   | Urgent production fixes                     | `hotfix/payment-timeout`       |
| **`refactor/`** | Code restructuring without behavior changes | `refactor/auth-middleware`     |
| **`docs/`**     | Documentation updates only                  | `docs/git-workflow-readme`     |
| **`chore/`**    | Maintenance, dependencies, or CI/CD updates | `chore/upgrade-node-22`        |
| **`test/`**     | Adding or updating tests                    | `test/checkout-integration`    |

### Branch Rules

- **Use lowercase only:** Stick to `a-z`, `0-9`, and hyphens `-` (avoid spaces, underscores, or uppercase letters).
- **Keep it concise:** Aim for **2–4 words** in the description.
- **Include ticket IDs when available:** Place them right after the slash (e.g., `fix/89-null-pointer-error`).
- **Clean up after merging:** Delete your local branch once merged (`git branch -d <branch-name>`).

---

## 2. Git Workflow: Updating & Merging Feature Branches

We use a **rebase on feature branches + squash on `main`** workflow to keep commit history linear and avoid recurring merge conflicts.

### Step 1: Keep `main` up to date

Always update your local `main` branch using fast-forward only:

```bash
git checkout main
git pull --ff-only
```

### Step 2: Rebase your feature branch onto `main`

Regularly replay your feature commits on top of the latest `main`. Avoid mixing `git merge` into a branch you intend to rebase.

```bash
git checkout <feature-branch>
git rebase main
```

- **If conflicts occur:** Resolve them in your editor, stage the files with `git add <file>`, and run `git rebase --continue`. (Use `git rebase --abort` to cancel).

### Step 3: Push updates to your remote branch

Because rebasing rewrites branch history, update your remote feature branch safely using `--force-with-lease`:

```bash
git push --force-with-lease
```

### Step 4: Squash when merging into `main`

Only squash commits once the feature is complete and ready to be merged into `main`:

- **Via Pull Request:** Select **Squash and merge** (ensure the PR title follows our Commit Message Conventions below).
- **Via CLI:**
  ```bash
  git checkout main
  git merge --squash <feature-branch>
  git commit -m "feat: add concise description of feature"
  ```

---

## 3. Collaborating & Working with Multiple Branches

### Collaborating on a Shared Feature Branch

If another developer commits changes to a feature branch you are also working on:

1. **Pull their changes using `--rebase`:**
   ```bash
   git pull --rebase
   git push
   ```
2. **Coordinate before rebasing onto `main`:** Do not run `git rebase main` and `git push --force-with-lease` while actively sharing a branch without coordinating with your teammate first, as rewriting history will disrupt their local copy. Either agree on a quick pause before rebasing onto `main`, or use `git merge main` and let the final PR **Squash and merge** clean up the history.

### Scenario A: Independent Feature Branches

If `feat/branch-1` and `feat/branch-2` both branch off `main` independently:

1. Squash-merge `feat/branch-1` into `main`.
2. Update local `main` (`git checkout main && git pull --ff-only`).
3. Rebase `feat/branch-2` onto `main` (`git checkout feat/branch-2 && git rebase main && git push --force-with-lease`).

### Scenario B: `feat/branch-2` Needs Code from `feat/branch-1`

If both branches start from `main`, but `feat/branch-2` needs changes from `feat/branch-1` before `feat/branch-1` is merged:

1. **Sync `feat/branch-2` with `feat/branch-1` using rebase** (avoid `git pull` or `git merge`):
   ```bash
   git checkout feat/branch-2
   git rebase feat/branch-1
   ```
2. **Once `feat/branch-1` is squash-merged into `main`**, update `main` and use `--onto` so Git only replays `feat/branch-2`'s commits onto `main`:
   ```bash
   git checkout main
   git pull --ff-only

   git checkout feat/branch-2
   git rebase --onto main feat/branch-1
   git push --force-with-lease
   ```

---

## 4. Commit Message & PR Title Conventions

We follow **Conventional Commits**. Because we **Squash and merge** into `main`, **your Pull Request title must follow this format** (it becomes the permanent commit message on `main`).

### Format

```text
<type>(<optional-scope>): <short description>

[optional body]

[optional footer(s)]
```

### Allowed Types

| Type           | When to use                                                        |
| :------------- | :----------------------------------------------------------------- |
| **`feat`**     | A new feature or user-facing capability                            |
| **`fix`**      | A bug fix                                                          |
| **`docs`**     | Documentation changes only (`README`, comments, guides)            |
| **`refactor`** | Code changes that neither fix a bug nor add a feature              |
| **`test`**     | Adding or updating tests                                           |
| **`chore`**    | Maintenance tasks, dependency updates, or build/CI config          |
| **`style`**    | Code formatting changes (whitespace, linting) with no logic impact |
| **`perf`**     | Performance improvements                                           |

### Rules & Examples

- **Both the type and the first word after `: ` must start with lowercase:** e.g., `docs: add contributing guide` (not `docs: Add contributing guide`).
- **Use imperative, present tense:** `"add feature"` (not `"added feature"` or `"adds feature"`).
- **Omit trailing period & keep subject concise:** Aim for **72 characters** or fewer.
- **Mark breaking changes:** Add `!` before the colon (`feat!: drop support for Node 18`) or add `BREAKING CHANGE:` in the footer.

```text
feat(auth): add password reset via email link
fix(api): handle null response when user profile is incomplete
docs: add Git rebase and squash workflow to CONTRIBUTING.md
```

---

## 5. Versioning & Changesets

We use [`@changesets/cli`](https://github.com/changesets/changesets) to manage package versions and changelogs automatically on merge to `main`.

### When to Add a Changeset

Run `pnpm changeset` on your feature branch **before opening or merging a PR** whenever your changes affect published packages or components:

- **`patch`**: Bug fixes, style tweaks, or internal refactors that don't alter public APIs.
- **`minor`**: New components, new props, or backward-compatible features.
- **`major`**: Breaking changes to existing component APIs, props, or behavior.

Commit the generated `.changeset/*.md` file along with your branch changes.

### When to Skip a Changeset

You do **not** need to run `pnpm changeset` for changes that do not affect published package code—such as `docs:`, `test:`, `chore:`, or CI workflow updates.

---

## 6. Recommended Git Configuration

Run these commands once locally to set helpful defaults for this workflow:

```bash
# Default to fast-forward only when running `git pull`
git config --global pull.ff only

# Remember how you resolved conflicts so Git can auto-resolve them if they reappear
git config --global rerere.enabled true

# Automatically clean up stale remote-tracking branches on fetch/pull
git config --global fetch.prune true
```

---

## 7. Emergency Undo / Safety Net

If a rebase goes wrong, you can always recover cleanly:

- **Cancel an in-progress rebase:** Returns your branch to its exact state before you started rebasing.
  ```bash
  git rebase --abort
  ```
- **Undo a completed rebase:** Find the state right before `"rebase (start)"` in your local `reflog` and reset to it:
  ```bash
  git reflog
  # Example: if HEAD@{2} is right before the rebase started:
  git reset --hard HEAD@{2}
  ```
