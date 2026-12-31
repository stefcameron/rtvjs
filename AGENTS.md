# AGENTS.md

Guidance for AI coding agents working in this repository. See [README.md](README.md) for tutorials and [API.md](API.md) for the full public API.

## Project overview

RTV.js verifies values at runtime against _typesets_, in browsers and Node.js. It's plain JavaScript (ESM source) and ships no typings.

| Path | Purpose |
| --- | --- |
| `src/rtv.js` | Public entry point; also registers every type's validator |
| `src/lib/` | Implementation; `*.jsdoc` files hold documentation that belongs to no single module |
| `test/` | Jest tests, mirroring `src/` |
| `tools/` | Rollup build, docs script, and pages/scripts for trying builds by hand |
| `docs/` | Jekyll site published at [rtvjs.stefcameron.com](https://rtvjs.stefcameron.com) |
| `API.md` | Generated from JSDoc, but **committed** |
| `docs/index.md`, `docs/pages/API.md`, `docs/pages/CHANGELOG.md` | Git-ignored copies of the root files, made by `docs:cpfiles` |
| `dist/`, `dist_tools/`, `coverage/` | Generated and git-ignored |

## Preparing a change

1. **Before you start,** read [CONTRIBUTING.md](CONTRIBUTING.md), including the PR template and checklist at the end of it. It's the source of truth for what a change must include.
2. **While making the change,** follow every guideline and checklist item that applies to it. If `CHANGELOG.md` has no `UNRELEASED` section, add one at the top.
3. **Before opening the PR,** confirm that each applicable item is met. If one isn't, say which and why in the PR description. GitHub won't fill in the template for you, so copy it into the description yourself.

> 🔺 ALWAYS keep the public documentation in sync with API changes: the JSDoc in `src/`, the `API.md` generated from it, and the README, which is written by hand. Never edit `API.md` directly; change the JSDoc and run `npm run api`. CI checks none of this, not even that `API.md` is current.

The README links to anchors in `API.md`, so also check those links if you rename or move something documented there.

## Commands

Use a current Node LTS release. `engines` in `package.json` is for users of the library; the dev tools need a newer Node.

```sh
npm ci                  # install; also sets up the pre-commit hook
npm run fmt             # write formatting (JS and YAML only, not Markdown)
npm run lint
npm run test:unit       # Jest
npm run test:coverage   # Jest, failing below 100% coverage
npm test                # fmt:check, lint, test:coverage
npm run build           # all builds, into dist/
npm run api             # regenerate API.md
```

Narrower test runs:

```sh
npm run test:unit -- test/lib/types.test.js
npm run test:unit -- -t 'part of the test name'
```

CI runs `ci:lint` (`fmt:check` and `lint`), `ci:build`, and `ci:test` (with coverage). Before finishing a source change, run `npm test`, `npm run build`, and `npm run api`.

To work on the docs site, which needs Ruby, run `npm run docs:install` once, then `npm run docs` to serve it or `npm run docs:build`.

## Architecture

`rtv.check()` returns an `RtvSuccess` or `RtvError`; `rtv.verify()` throws the `RtvError` instead. Both throw a plain `Error` if the typeset itself is invalid, and are no-ops that succeed when `rtv.config.enabled` is `false`.

- **Engine (`src/lib/impl.js`):** `check()` dispatches on the kind of typeset (type name, shape, Array, or custom validator), and calls the validator registered for each type.
- **Validations (`src/lib/validation/is*.js`):** Answer only "is this value of this type?", ignoring qualifiers and arguments. They're leaf modules, so don't import the engine or validators from them. Reuse them instead of calling lodash elsewhere, so each type has one definition.
- **Validators (`src/lib/validator/val*.js`):** One per type, each exporting `type`, `config`, and `validate`. They handle qualifiers, type arguments, nested checks, and results. They get the engine through `config()` rather than importing `impl.js`, which would be circular. Names containing an underscore are left out of what they receive.

These are easy to break:

- **Qualifiers come first:** A validator must return success for a value that its qualifier permits (`valuePermitted()`) before considering type arguments.
- **Nested checks:** Pass `{ originalValue: v, ...context, parent, parentKey }`, as existing validators do, so that the root value and options such as `exactShapes` reach every level.
- **Minimum Viable Value:** Every `RtvSuccess` from a validator needs an `mvv`. Build it from the `mvv` of nested results, not from the original values, so that unchecked data is dropped at every level.
- **Error paths:** Prepend the current key to a nested error's `path`, and keep its `mismatch` and `rootCause`. `mismatch` must be a fully-qualified typeset.
- **Sensitive data:** Never put the value being checked in an error message, since it could contain secrets.
- **Array typesets:** The first matching type wins. A custom validator must come last, and runs only after a type matches, including when the qualifier permitted a `null` or `undefined` value.

### Adding a type

1. Add the constant to `src/lib/onlyTypes.js`, and its definition to `defs` in `src/lib/types.js`. The type lists in the JSDoc there are written by hand.
2. Add its `is*.js` and `val*.js` modules.
3. Import the validator in `src/rtv.js` and add it to the `validators` list.
4. Add both modules to `tools/internals.js`.
5. Add valid values to `getValidValues()` in `test/lib/validationTestUtil.js`, which other types' tests use to check that they reject them. If the new type overlaps with others, as `INT` does with `NUMBER`, exclude it in their tests too. A new primitive type must also be added to the lists of primitives that `isAnyObject.test.js` and `valAnyObject.test.js` exclude. Add tests for both modules, and update the number of known types in `test/lib/impl.test.js`.

## Testing

- Tests run in jsdom against `src/`, never `dist/`. Coverage must stay at 100%, and lint rejects focused or disabled tests.
- Test validations and validators with the helpers in `test/lib/validationTestUtil.js`. A validator's tests must import `src/rtv`, even if unused, to register the types.

### Checking the builds by hand

No automated test loads the files in `dist/`. If you change the build, `exports`, or runtime dependencies, check them in both Node and a browser.

In Node, the scripts start a REPL with `rtv` as a global, so pipe code in if you can't use one:

```sh
npm run build
echo 'console.log(rtv.check(1, rtv.INT).valid)' | npm run node:cjs # dist/node/rtv.cjs
echo 'console.log(rtv.check(1, rtv.INT).valid)' | npm run node     # dist/node/rtv.slim.mjs
```

`npm run node:internals` does the same for the internal modules, as `rtvi`.

Those scripts load files directly, so also check that the package name resolves for `require`, `import`, and bundlers. Each of these should print `true`:

```sh
node -e "console.log(require('rtvjs').check(1, 'INT').valid)"
node --input-type=module -e "import * as rtv from 'rtvjs'; console.log(rtv.check(1, rtv.INT).valid)"
echo "import * as rtv from 'rtvjs'; console.log(rtv.check(1, rtv.INT).valid);" |
  npx rollup --silent -p node-resolve -f es - | node --input-type=module
```

In a browser:

1. Use whatever browser automation MCP you have, such as one for Chrome. If you have none, ask the user to install one.
2. Run `npm run html` in the background. It builds, then serves the page until stopped, at http://localhost:8080 or, if that's taken, at the URL it prints.
3. Open that page, which loads `rtv.esm.dev.js` as `window.rtv`, and run a passing and a failing check in it. Do the same with the production files through `await import('/dist/browser/rtv.esm.js')` and `await import('/dist/browser/rtv.esm.min.js')`.
4. Stop the server.

If the builds still can't be tested in a browser, say so in bold in the PR description: `**🔺 The browser builds could not be tested.**` The only exception is if the user tells you that they tested them. Never claim that they were tested otherwise.

## Code conventions

- **JSDoc is the API reference:** Document public members under the `rtv` or `rtvref` namespaces, using full names in `@name`/`@function` and in `{@link}`, as existing code does. Mark internals `@private` to keep them out of `API.md`.
- **Browser support:** Builds target Browserslist's `defaults`. Babel transpiles syntax but adds no polyfills.
- **lodash:** Import single functions with their full path, such as `lodash-es/isMap.js`.
- Lint rejects comments that start with `DEBUG`, `FIXME`, or `HACK`.

## Builds

- **Slim builds** leave `lodash-es` and `@babel/runtime` external, which is why both are peer dependencies. The others bundle everything.
- **What users get:** In `package.json`, `exports` gives Node the CJS build, even for `import`, and gives bundlers that `import` it the slim browser build. Other files in `dist/` can't be imported by package path, only by URL or file path.

## Releases

Only a maintainer releases, following [RELEASES.md](RELEASES.md). Never run `npm version`, `npm publish`, or a `release:*` script: they push to `master`, tag, and publish. Don't change the package version yourself.

Merging to `master` publishes the docs site right away, including `README.md`, `API.md`, and `CHANGELOG.md`.

## Gotchas

- **The pre-commit hook changes your commit:** It checks formatting and lint for the whole repo, then regenerates and stages `API.md` from the working tree, including any unstaged JSDoc changes. It doesn't run tests.
- **`CI` environment variable:** If it's set, the `docs`, `docs:build`, and `docs:cpfiles` scripts modify `docs/_config.yml`. Don't commit that change.
