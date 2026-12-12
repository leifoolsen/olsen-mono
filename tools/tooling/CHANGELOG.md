# @olsen-mono/tooling

## 0.0.20

### Patch Changes

- fcf8d4c: - Added createAstroRenderer() to centralize Astro component rendering, Happy DOM setup, and cleanup.
  - Updated Astro form and SVG tests to use the factory and fixture-based props.
  - Improved test utility documentation and prevented happy-dom from being bundled by tsdown.

## 0.0.19

### Patch Changes

- 39865ef: * Added required marker to SelectField
  * Initial test for TextInput
  * Lint script should call typecheck-tsc and typecheck-astro
  * Improved handling of error messages in inputs: 'aria-invalid' should not be true if error message is empty
  * vitest.base.ts: Replaced 'packageAliases' with resolve: { conditions: ['development'] }

## 0.0.18

### Patch Changes

- 39f413e: Text link color should use color:currentColor

## 0.0.17

### Patch Changes

- 22318a9: Added vitest-app.ts for Astro Web App test configuration. Improved test coverage setup.

## 0.0.16

### Patch Changes

- 2c6cb7b: Improved workflows to include linting. Added linting tasks to turbo build task.

## 0.0.15

### Patch Changes

- 5afbc2e: Added astro-svg package. Added astro-test-utils package. Improved JIT/no-build config.
- 991be98: Added astro-svg package. Added astro-test-utils package. Improved JIT/no-build config.

## 0.0.14

### Patch Changes

- 01578ca: Modified package export i all packages for improved JIT/no-build. Improved generated typing of CSS. Introduced --camelCase and --watch flag. Added script to watch changes in CSS files. Normalized eol by adding .gitattributes file. Replaced copyfiles with shx. Improved dry-run.
- dd868fa: Fixed flaws in config files that caused ci to fail

## 0.0.13

### Patch Changes

- ec254fc: Added Prettier for linting of *.astro and *.md files

## 0.0.12

### Patch Changes

- e541538: Updated .changeset/config.json to allow versioning of private packages. Improved ./github/workflows files. Added .vscode config for Biome and Prettier.  Added prettier for linting of *.astro files.

## 0.0.11

### Patch Changes

- 0d12756: Replaced ESLint, Prettier, and Stylelint with Biome.

## 0.0.10

### Patch Changes

- 1e2257e: Reactive, formula based, data driven color engine
- c30fd31: Added CSS tokens to css-foundation package and updated hono-htmx application with a test bed to experiment with function based, data driven CSS

## 0.0.9

### Patch Changes

- ccb70cd: Created reactive-state package

## 0.0.8

### Patch Changes

- 893b607: Typesafe path builder and proxy builder

## 0.0.7

### Patch Changes

- 86b166f: Added turbo gen and css-to-dts cli

## 0.0.6

### Patch Changes

- 382debe: Migrated from tsup to tsdown

## 0.0.5

### Patch Changes

- 3860b50: Renamed hello-htmx to hono-htmx

## 0.0.4

### Patch Changes

- 01679c3: Added initial CSS foundation package

## 0.0.3

### Patch Changes

- c0dc0e5: Added is- functions to core-utils. Improved build config.

## 0.0.2

### Patch Changes

- dd7bb33: More infrastructure setup

## 0.0.1

### Patch Changes

- Initial setup for turborepo. Initial release for core-utils and try-catch packages
