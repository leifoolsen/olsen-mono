# Olsen-Mono

A modern, high-performance monorepo architecture built with **TypeScript 6**, **tsdown**,
**pnpm workspaces**, **Turborepo**, **Astro** and **Vite**, optimized for **Node.js 26**.

---

## 🏗 Development Setup

This monorepo requires **Node.js v26** and **pnpm v12**. To avoid configuration conflicts with Turborepo and global
binary execution, we manage Node versions using a version manager.

Follow the steps below depending on your Operating System.

### 💻 macOS Setup

⚠️ **Note:** Do **NOT** install `pnpm` or `nvm` via `npm install -g`‼️

If you have a global installation of pnpm and nvm, it will conflict with the standalone installer. To uninstall, see the
migration guide below for more information:

#### 1. Install Homebrew (if not already installed)

Open your terminal and run:

```bash
/bin/bash -c "\$(curl -fsSL https://githubusercontent.com)"
```

#### 2. Install pnpm via Homebrew

Installing `pnpm` through Homebrew provides a native, independent binary that bypasses standard npm execution
limitations:

```bash
brew install pnpm
```

#### 3. Install Node Version Manager (nvm)

Install the official `nvm` script to handle your Node environments cleanly:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.7/install.sh | bash
```

_Restart your terminal session (`exec zsh`) after installation._

#### 4. Install and Lock Node 26

Use `nvm` to download Node 26 and set it as your system default:

```bash
nvm install 26
nvm use 26
nvm alias default 26
```

---

### Migrating to Standalone nvm and pnpm (macOS)

Follow these steps to completely uninstall the legacy nvm- and pnpm versions and install the robust standalone
alternatives.

#### 1: Remove the global nvm binaries

```bash
npm uninstall -g nvm
```

#### 2: Remove the nvm directory

```bash
rm -rf ~/.nvm
```

#### 3: Clean the shell environment

Open your terminal profile in a text editor. On modern macOS (using Zsh), this is usually .zshrc.

```bash
nano ~/.zshrc
```

Scroll through the file and look for a block of code that looks like this:

```bash
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"  # This loads nvm
[ -s "$NVM_DIR/bash_completion" ] && \. "$NVM_DIR/bash_completion"  # This loads nvm bash_completion
```

Delete those lines.

Press `Ctrl + O` then `Enter` to save, and `Ctrl + X` to exit the nano editor.

For the changes to take effect, close your current terminal window and open a new one, or force-refresh your shell:

```bash
source ~/.zshrc
```

To verify it is completely gone, type `nvm`. You should see a `command not found: nvm error` message.

#### 4: Remove the global pnpm CLI

```bash
npm uninstall -g pnpm
```

#### 5: Verify it is gone

```bash
which pnpm
```

If it returns nothing, the main executable has been successfully removed.

#### 6: Clean up leftover global directories and store

```bash
# Remove the local pnpm state and global configuration
rm -rf ~/.local/share/pnpm
rm -rf ~/.config/pnpm

# Remove the global content-addressable store cache
rm -rf ~/Library/Caches/pnpm
```

#### 7: Remove Environment Variables

Open your shell configuration file.

```bash
nano ~/.zshrc
```

Look for a block of code that looks like this and delete it:

```bash
# pnpm
export PNPM_HOME="/Users/yourusername/.local/share/pnpm"
case ":$PATH:" in
  *":$PNPM_HOME:"*) ;;
  *) export PATH="$PNPM_HOME:$PATH" ;;
esac
# pnpm end
```

Save and exit (Press `Ctrl + O`, `Enter`, then `Ctrl + X`)

Apply the changes to your current terminal session:

```bash
source ~/.zshrc
```

---

### 🪟 Windows Setup

⚠️ **Note:** Do **NOT** install `pnpm` or `nvm` via `npm install -g`‼️

If you have a global installation of pnpm and nvm, it will conflict with the standalone installer. To uninstall, see the
migration guide below for more information:

#### 1. Install pnpm via Standalone Script

Open **PowerShell** as an Administrator and run the official [pnpm standalone installer](https://pnpm.io/installation#on-windows):

```powershell
Invoke-WebRequest https://get.pnpm.io/install.ps1 -UseBasicParsing | Invoke-Expression
```

#### 2. Install NVM for Windows

Windows users must use `nvm-windows` since the Unix bash script does not work natively.

1. Download the latest installer (`nvm-setup.exe`) from the [nvm-windows releases page](https://github.com).
2. Run the installer and complete the setup.
3. Open a **new** PowerShell or Command Prompt window.

#### 3. Install and Lock Node 26

Run the following commands in your terminal:

```powershell
nvm install 26
nvm use 26
```

---

### Migrating to Standalone NVM and pnpm (Windows)

If you previously installed `nvm` or `pnpm` globally via `npm install -g`, it creates circular dependencies tied to a specific Node.js version. Follow this guide to completely uninstall the legacy versions and install the robust standalone alternatives.

---

#### Part 1: Uninstall Legacy Packages

First, remove the globally managed packages from your active Node instance and clear stale files.

1. **Remove via npm:**

   ```powershell
   npm uninstall -g pnpm nvm
   ```

2. **Remove Residual Global Folders:**
   Manually delete or use terminal commands to remove the following directories if they exist:

- `%AppData%\npm\` (Check for and delete any remaining `pnpm` or `nvm` binaries/shims)
- `%USERPROFILE%\.pnpm-store\` (Optional, removes cached packages to start fresh)

3. **Troubleshooting Locked Folders:**
   If Windows throws a _Permission Denied_ or _File in use_ error due to an administrative symlink created by NVM, open **PowerShell as Administrator** and force-delete the specific legacy executable using its absolute path:

   ```powershell
   Remove-Item -Path "C:\Users\<YourUsername>\AppData\Local\Author Software\nvm\.nodejs\pnpm.exe" -Force
   ```

---

#### Part 2: Standalone Installation & Configuration

Always install NVM first, as it handles the underlying Node.js runtimes, followed by pnpm, which runs completely independently.

##### 1. Install nvm-windows (v2.0.0+)

1. Download `nvm-setup.exe` from the official GitHub repository: [coreybutler/nvm-windows/releases](https://github.com).
2. Run the installer and complete the setup wizard.
3. Open a **new** PowerShell window and verify the installation:

   ```powershell
   nvm version
   ```

4. Install and activate your desired Node.js version:

   ```powershell
   nvm install lts
   nvm use <version_number>
   ```

##### 2. Install pnpm (Manual Standalone Executable)

To prevent the installation script from accidentally latching onto NVM's temporary path variables, download the official standalone executable directly into a dedicated directory.

1. Open a **standard PowerShell window** (not as administrator) and run:

   ```powershell
   # Create a clean directory for pnpm
   New-Item -ItemType Directory -Force -Path "C:\Users\<YourUsername>\AppData\Local\pnpm"

   # Download the latest standalone executable
   Invoke-WebRequest -Uri "https://github.com" -OutFile "C:\Users\<YourUsername>\AppData\Local\pnpm\pnpm.exe" -UseBasicParsing
   ```

##### 3. Configure Windows Environment Variables

Register the custom installation directory and establish the global bin repository for your global CLI packages.

1. Run the following commands in PowerShell to update your user profile path:

   ```powershell
   # Register the main pnpm executable path
   [Environment]::SetEnvironmentVariable("PATH", [Environment]::GetEnvironmentVariable('PATH', 'User') + ';C:\Users\<YourUsername>\AppData\Local\pnpm', 'User')

   # Set PNPM_HOME to the core directory
   [Environment]::SetEnvironmentVariable("PNPM_HOME", "C:\Users\<YourUsername>\AppData\Local\pnpm", "User")

   # Register the future global bin folder in PATH
   [Environment]::SetEnvironmentVariable("PATH", [Environment]::GetEnvironmentVariable('PATH', 'User') + ';C:\Users\<YourUsername>\AppData\Local\pnpm\bin', 'User')
   ```

2. Link pnpm's internal configuration to use the newly created bin folder:

   ```powershell
   pnpm config set global-bin-dir "C:\Users\<YourUsername>\AppData\Local\pnpm\bin"
   ```

---

#### Part 3: Verification

Close all terminal windows and open a **fresh PowerShell window** to test that the standalone stack is functioning correctly.

```powershell
# Verify NVM
where.exe nvm
# Target output: ...\AppData\Local\Author Software\nvm\nvm.exe

# Verify pnpm
pnpm -v
where.exe pnpm
# Target output: ...\AppData\Local\pnpm\pnpm.exe

# Test installing a global package
pnpm add -g npm-check-updates
ncu --version
```

---

### 🚀 Verifying and Running the Monorepo

Regardless of your OS, verify your active versions:

```bash
# Should return /opt/homebrew/bin/pnpm (macOS) or a local AppData path (Windows)
which pnpm

# Should return v26
node -v
```

---

### Clone the Repository

```bash
git clone https://github.com/leifoolsen/olsen-mono.git
```

Navigate to the `olsen-mono` project root, bootstrap the monorepo dependencies and execute Turborepo build steps:

```bash
# Install dependencies
pnpm install

# Run compile, typecheck, test, lint via Turborepo
pnpm build
```

---

## Add the Biome plugin to your editor of choice

[Biome](https://biomejs.dev/) is a code formatter for JavaScript, TypeScript, CSS, and more.
Biome replaces Prettier, EsLint, and other code formatters.

Configure Biome to automatically format your code on save.

⚠️ **Note:** Remove _astro and md(x) files_ from the plugin file list. This is because Biome is currently not fully
supported for Astro and Markdown files.

---

## Add the Prettier plugin to your editor of choice

[Prettier](https://prettier.io/) is an opinionated code formatter that automatically enforces a consistent visual style
across your codebase.

Prettier is used for formatting Astro and md(x) files, until Biome's formatter fully supports Astro and Markdown files.

Configure the Prettier plugin to format only `*.astro` and `*.md(x)` files on save.

---

## 🏗 Architecture & Workspace Structure

The project uses a hybrid-minimalist setup. Shared configuration logic lives in a dedicated
internal tooling package, keeping individual workspace definitions "anemic" and maintainable.

```text
olsen-mono/
├── apps/
│   └── astro-design-system/ # Web application documenting components in packages
├── packages/
│   ├── astro-forms/          # Astro form components
│   ├── astro-svg/            # Astro Svg component
│   ├── astro-test-utils/     # Astro test utilities
│   ├── core-utils/           # Shared utility functions
│   ├── css-foundation/       # Modern css reset and type setting utilizing the W3C Design Tokens Standard via Open Props
│   ├── object-builder/       # Typesafe builder pattern for object literals
│   ├── reactive-state/       # Reactive state factory
│   └── ... /
├── tools/
│   ├── css-to-dts/           # CLI tool tailored for `pnpm` monorepos to automatically generate TypeScript definitions (`*.css.d.ts`) from CSS files
│   └── tooling/              # Centralized configuration presets (vitest, tsdown)
├── .changeset/               # Automated versioning and changelog management
├── .github/workflows/        # GitHub Actions (CI & CD Release Pipelines)
├── turbo/                    # Monorepo package templates
├── biome.json                # Biome configuration
├── vitest.workspae.config.ts # Vitest project configurations
├── tsdown.config.ts          # Global build presets for shared libraries
└── package.json              # Root orchestrator and global tasks
```

---

## 🛠 Tech Stack Core

- **Package Manager:** `pnpm >= 12.0.0` with absolute single-source-of-truth configuration (`packageManager` engine locks).
- **Orchestration:** `Turborepo v2` maximizing compiler efficiency using parallel execution graphs and cryptographic caching.
- **Backend Runtime:** `Node.js >= 26.0.0` allowing frictionless execution of native, non-polyfilled APIs like `Temporal` date-time engines.
- **Bundling & Compiling:** `tsdown` for standard library compilation (ESM) and `Vite` for localized application server-side building.
- **Quality Control:** `Biome` for linting and `Vitest` for testing.
- **Versioning:** `Changeset` for automated versioning and changelog generation.
- **Continuous Integration:** `GitHub Actions` for automated testing, linting, and release pipelines.

---

## 💻 Local Development Workflow

All core processes are optimized to utilize single-command global hot-reloading across interconnected libraries.

### Everyday Commands (Root Level)

- **`pnpm dev`**: Automatically builds out dependent workspaces, triggers internal asset sync, and hooks up Vite's HMR server alongside `vite-plugin-live-reload` on port `3000`.
- **`pnpm dev-package`**: Starts a single workspace package in development mode, e.g., `pnpm watch-pkg @olsen-mono/core-utils`.
- **`pnpm lint`**: Triggers immediate macro-analysis across all packages, configurations, and core root files (`--max-warnings 10`).
- **`pnpm test`**: Parallel test runner utilizing `Vitest` scoped natively inside isolated directories using internal workspace aliases.
- **`pnpm test-watch`**: Global live-updating testing environment capturing code state modifications continuously.
- **`pnpm build` / `pnpm compile`**: Compiles shared library workspaces down to production targets and bundles astro-design-system into a standalone Server-Side Rendered (SSR) binary package.

---

## 🔄 Release & Lifecycle Operations

The architecture distinguishes between Pre-Merge Validation (**CI**) and Post-Merge Automation
(**Release**), safeguarded via GitHub Classic Branch Protection rules on `main`.

### 1. Feature Lifecycle

1. Create a workspace feature branch.
2. Introduce logic (e.g., inside `packages/my package`).
3. Run `pnpm build` to validate and build your changes.
4. Execute `pnpm changeset` locally to declare version increment intent (`patch`/`minor`/`major`).
5. Commit both local logic and the `.changeset/*.md` artifact to your branch.
6. Create a GitHub PR. **`ci.yml`** triggers automated global validation tests.

### 2. Post-Merge Version Automation

1. Merging to `main` terminates the feature lifecycle and activates **`release.yml`**.
2. The pipeline registers the fresh changeset file and automatically generates a safe **"Version Packages" Pull Request**.
3. Merging the automated Version PR updates internal dependency numbers, writes localized logs (`CHANGELOG.md`), stamps semantic Git Tags, and handles publication workflows seamlessly.

---

## 📦 Create a new workspace package

1. Create a new workspace package using the `turbo` template: `pnpm turbo`.
2. Follow the prompts to configure the new package.
3. Inspect the generated `package.json` and `tsconfig.json` files for further configuration.
4. Then follow the Feature Lifecycle steps above.

---

## 📦 Client Asset Sync (HTMX Automation).

To achieve 100% self-contained, air-gapped deployments without external CDN runtime dependencies, `apps/hello-htmx` automatically bridges backend resources to public nodes:

- A dedicated synchronization routine (`scripts/copy-htmx.js`) automatically binds to the `pnpm dev` and `pnpm build` cycles.
- It dynamically resolves the targeted `htmx.org` binaries inside the internal storage structures and mirrors it directly to `public/js/htmx.min.js`.
- This architecture enables the server component runtime environments to safely reference local standalone browser layouts directly:

  ```html
  <script src="/js/htmx.min.js"></script>
  ```

## 📝 Automated API Documentation (TODO)

This monorepo automatically generates and syncs API documentation directly from TypeScript source code source-of-truth via [TypeDoc](https://typedoc.org) and [typedoc-plugin-markdown](https://typedoc-plugin-markdown.org).

### 🏛️ Architecture & Philosophy

To keep package overhead at an absolute minimum, we utilize an **anemic package philosophy**:

---

## Dry Run

Use a dry run to check which packages are affected by the code changes.

```bash
# 1. Commit local changes
git commit

# 2. Run changeset and follow the instructions in the terminal to
# select the package(s) you have modified, e.g., @olsen-mono/core-utils.
pnpm changeset

# 2. Dry run: Report changed packages
pnpm changeset-dry

# 3.Update versions in local packages, optional
pnpm version-packages

# 4. Restore versioning of local packages
git restore .
git clean -fd .changeset/
pnpm install

```

---

## Cleaning up Turborepo

To drop all node_modules and completely reinstall everything across the monorepo, delete the workspace
root `node_modules`, all package-level `node_modules`, and the local pnpm stores before running a fresh installation.

Run the following commands in the root directory:

```bash
# 1. Delete all node_modules and dist recursively across the workspace
pnpm -r exec shx rm -rf "node_modules"
pnpm -r exec shx rm -rf "dist"

# 2. Delete the root node_modules and lockfile (optional but recommended for a total reset)
shx rm -rf "node_modules pnpm-lock.yaml"

# 3. Clear the local pnpm store cache to ensure fresh downloads
pnpm store prune

# 4. Perform a completely fresh installation
pnpm install
pnpm build
```

---

## Pnpm

Useful pnpm commands.

```bash
# List outdated dependencies
pnpm outdated -r

# Updated dependencies located in package.json or pnpm-workspace.yaml
pnpm update -r --latest <package-name>

# Update dependencies interactively
pnpm update -r --interactive --latest

# Update dependencies located in pnpm-workspace.yaml, e.g. astro
pnpm update astro @astrojs/node -r --latest

# Bypass cache
pnpm compile --force

# Remove unused dependencies
pnpm prune

# Remove unused dependencies and lockfile
pnpm prune --prod

# Remove unused dependencies and lockfile,
# but keep the lockfile for future installs
pnpm prune --prod --no-frozen-lockfile

# Remove all node_modules and lockfile
pnpm clean -r

# Remove all node_modules and lockfile,
# but keep the lockfile for future installs
pnpm clean -r --no-frozen-lockfile

# Delete a single file
shx rm filename.txt

# Force delete a file (ignores non-existent files)
shx rm -f filename.txt

# Delete an entire directory and all files inside it (Recursive + Force)
shx rm -rf dist/

# Delete files matching a pattern (using wildcards)
shx rm -f src/*.js

# Delete files in sub directories using a recursive glob pattern.
# Wrapping the path in quotes is critical. It prevents your local terminal shell (like Bash or Zsh)
# from expanding the wildcard prematurely, passing the raw string directly to shx so it can handle
# the file search reliably across Windows, Mac, and Linux
shx rm -rf "packages/**/*.d.ts"
```

## Turbo

Useful turbo commands.

```bash
pnpm turbo run test-coverage --summarize
```

---

# Git Workflow: Updating & Merging Feature Branches

To keep commit history clean and avoid recurring merge conflicts, follow this workflow when working on feature branches:

### 1. Keep `main` up to date

Always update your local `main` branch using fast-forward only:

```bash
git checkout main
git pull --ff-only
```

### 2. Rebase your feature branch onto `main`

Regularly replay your feature commits on top of the latest `main`. Avoid mixing `git merge` into a branch you intend to rebase.

```bash
git checkout <feature-branch>
git rebase main
```

- **If conflicts occur:** Resolve them in your editor, stage the files with `git add <file>`, and run `git rebase --continue`. (Use `git rebase --abort` to cancel).

### 3. Push updates to your remote branch

Because rebasing rewrites branch history, update your remote feature branch safely using `--force-with-lease`:

```bash
git push --force-with-lease
```

### 4. Squash when merging into `main`

Only squash commits once the feature is complete and ready to be merged into `main`:

- **Via Pull Request:** Select the **Squash and merge** option.
- **Via CLI:**
  ```bash
  git checkout main
  git merge --squash <feature-branch>
  git commit -m "feat: add concise description of feature"
  ```

---

## Collaborating on a Shared Feature Branch

If another developer commits changes to a feature branch you are also working on:

1. **Pull their changes using `--rebase`:**
   ```bash
   git pull --rebase
   git push
   ```
   This places their commits first and replays any unpushed local commits you have on top without creating an extra merge commit.
2. **Avoid rebasing onto `main` without coordinating:**
   Do not run `git rebase main` and `git push --force-with-lease` while actively sharing a branch, as rewriting history will disrupt your teammate's local copy. Instead, either coordinate a quick pause before rebasing onto `main`, or use `git merge main` and let the final PR **Squash and merge** clean up the history.

---

## Working with Multiple Feature Branches

### Scenario 1: Independent Feature Branches

If `feature-1` and `feature-2` both branch off `main` and do not depend on each other, follow the standard workflow:

1. Squash-merge `feature-1` into `main`.
2. Update your local `main` branch:
   ```bash
   git checkout main
   git pull --ff-only
   ```
3. Rebase `feature-2` onto the updated `main`:
   ```bash
   git checkout feature-2
   git rebase main
   git push --force-with-lease
   ```

### Scenario 2: `feature-2` Needs Code from `feature-1`

If both branches start from `main`, but `feature-2` needs changes from `feature-1` before `feature-1` is merged:

1. **Sync `feature-2` with `feature-1` using rebase** (avoid `git pull` or `git merge`):
   ```bash
   git checkout feature-2
   git rebase feature-1
   ```
2. **Once `feature-1` is squash-merged into `main`**, update `main` and use `--onto` so Git only replays `feature-2`'s commits onto `main` (skipping `feature-1`'s old commits to avoid duplicate conflicts):
   ```bash
   git checkout main
   git pull --ff-only

   git checkout feature-2
   git rebase --onto main feature-1
   git push --force-with-lease
   ```

---

## Recommended Git Configuration

Run these commands once to set helpful defaults for this workflow:

```bash
# Default to fast-forward only when running `git pull`
git config --global pull.ff only

# Remember how you resolved conflicts so Git can auto-resolve them if they reappear
git config --global rerere.enabled true

# Automatically clean up stale remote-tracking branches on fetch/pull
git config --global fetch.prune true
```

---

## Emergency Undo / Safety Net

If a rebase goes wrong, you can always recover cleanly:

- **Cancel an in-progress rebase:** Returns your branch to its exact state before you started rebasing.
  ```bash
  git rebase --abort
  ```
- **Undo a completed rebase:** If you finished a rebase and realized something broke, check your local history log (`reflog`) and reset back to the state right before the rebase started:
  ```bash
  git reflog
  # Find the entry right before "rebase (start)", e.g., HEAD@{2}, then run:
  git reset --hard HEAD@{2}
  ```

---
