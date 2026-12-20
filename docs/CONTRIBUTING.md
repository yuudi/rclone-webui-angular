# Contribute

## Bug report

Bug reports are welcome, please open an [issue](https://github.com/yuudi/rclone-webui-angular/issues/new/choose) or [discuss](https://github.com/yuudi/rclone-webui-angular/discussions/new/choose)

## Code

For small bugfix, just open a [pull request](https://github.com/yuudi/rclone-webui-angular/pulls)

For new feature or big changes, please open an [issue](https://github.com/yuudi/rclone-webui-angular/issues/new/choose) first to discuss

### Development environment

> Optional: This project ready for Dev-Container, try it out at [GitHub Codespace](https://codespaces.new/yuudi/rclone-webui-angular)

1.  Install Node.js 22.x (22.22.3 or newer), 24.x (24.15.0 or newer), or 26.x.
1.  Install rclone.
1.  create some backend for test purpose

    ```sh
    TMP_DIR=$(mktemp -d)
    mkdir -p $TMP_DIR/pseudo-backend/{backend-a/{folder-1,folder-2},backend-b}
    touch $TMP_DIR/pseudo-backend/backend-a/{folder-1/{file-1.txt,file-2.jpg},file.txt}
    rclone config create pseudo-backend-a alias remote=$TMP_DIR/pseudo-backend/backend-a
    rclone config create pseudo-backend-b alias remote=$TMP_DIR/pseudo-backend/backend-b
    # rm -r $TMP_DIR # when you want to delete them
    ```

1.  start project

    ```sh
    npm start # Starts Angular and the local rclone RC server
    ```

    Open http://localhost:4200. The UI opens the dashboard directly when the local rclone server is reachable.

### Explorer end-to-end tests

Install Google Chrome and put rclone on your PATH (`rclone.exe` on Windows).
CI uses rclone v1.75.0. Run the following commands from the repository root.

```sh
npm ci
npm run e2e
```

Playwright builds the English embedded app once per run. Each test starts its own
authenticated rclone server on a random loopback port. A temporary config defines
`pseudo-backend-a` and `pseudo-backend-b` as aliases for separate temporary
directories. Tests stop the server and remove the test data on teardown.
You can leave your development server running. No manual backend setup is needed.

- `npm run e2e -- navigation` runs one group of tests.
- `npm run e2e:ui` opens the interactive runner. Restart it after changing the Angular app to rebuild.
- `npm run e2e:debug` opens the Playwright inspector.
- `npm run e2e:report` opens the HTML report, including screenshots and traces for failed tests.
- `npm run e2e:typecheck` checks the Playwright config and test code.

Local runs use installed Chrome. GitHub Actions sets `CI=true` and runs
`npm run e2e:install` to install Chromium, Firefox, WebKit and their system
dependencies before running the same suite. Keep browser tests in `e2e/`
and Angular unit tests in `src/`.

## Translation

### Application

If you want to help translate, first search the issue to see if there is already a translation in progress, if not, open an issue to tell others you are working on it

Please use translate tool like [Poedit](https://poedit.net/) to translate the [XLIFF file](../src/locale/messages.xlf), save as `messages.<language code>.xlf` and open a pull request

### Documentation

If you want to write documentation in your language, please create a folder named with your language code in [docs](../docs) and write the documents in it. Translating the "How to use" part is enough, other parts are not necessary. You can also organize the documents in your own way.
