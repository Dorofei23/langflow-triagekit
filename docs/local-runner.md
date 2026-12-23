# Test your own web app

[Open Test your app](https://dorofei23.github.io/langflow-triagekit/?demo=app) · [Get the CLI archive](https://github.com/Dorofei23/langflow-triagekit/releases/download/v2.5.1/triagekit-runner-2.5.1.tgz)

Run a short, repeatable browser check against a web app you control. Use an isolated test account with synthetic data. For a tour without any installation, choose **Try live demo** on Home.

![A cart persistence check on localhost](local-form.png)

## First run

1. Install Node.js 22.16+ and Google Chrome. Open TriageKit in desktop Chrome on the same computer. Enter a full app URL, including the path. The runner allows one exact origin (scheme, host and port).
2. Enter a check such as `Click "Add to cart", reload and expect "1 item"`. Replace the quoted text with your app's labels. Select Desktop or Mobile.
3. Select **Set up Local Runner** and run the displayed command in a terminal. For a development app at http://localhost:3000 the public site uses this command.

```sh
npx https://github.com/Dorofei23/langflow-triagekit/releases/download/v2.5.1/triagekit-runner-2.5.1.tgz http://localhost:3000
```

4. Keep the terminal open. Paste the one-time code into TriageKit and select **Connect runner**. If Chrome prompts for local network access, allow it only for the trusted TriageKit page. Verify the origin on screen.
5. Select **Review test**, check each label, then **Run test**. Inspect the step snapshots and click an image to enlarge it. Copy the report, download evidence or export the Playwright test. **Run again** uses a fresh session. Click **Stop** to cancel.
6. Press Ctrl+C in the terminal to disconnect. Restart and pair again after refreshing the UI or changing the allowed origin. The code expires after ten minutes and the runner exits after one hour.

From this repository, run `npm ci --ignore-scripts` then `npm run local-runner -- http://localhost:3000`. For an installed Studio controller append `--ui http://127.0.0.1:8018` using the exact origin shown in your browser. Keep the app and controller on separate origins. The runner binds only to 127.0.0.1 port 47731.

## Record a test

[Try a sample recording](https://dorofei23.github.io/langflow-triagekit/?demo=record) without pairing. Add or remove items, then select **Finish & replay**. This small demo only tracks the two quantity buttons. Its exported test opens the same demo URL and checks the final quantity. It needs access to that site.

![The sample store records three clicks and expects one item](record-demo.png)

For your own site, use Local Runner 2.5 with a graphical desktop.

1. Choose **Record actions** in [Test your app](https://dorofei23.github.io/langflow-triagekit/?demo=app). Pair as above and select **Start recording**. The runner opens a new Chrome window. If manual login is enabled, complete it before starting the recording in the terminal.
2. Wait for the red recording indicator. Click labelled controls, edit ordinary text fields and reload the page as needed. Move focus away from a field to commit it. Recording performs real actions. Only use disposable test data.
3. Select **Pick result** and click a short, non-sensitive text label to check. Select **Finish**. You can also enter the expectation later. Select **Discard** or close the recording window to abandon the draft.

![Recording indicator in a separate Chrome window](recorder-window.png)

4. Check the recorded actions, remove unwanted steps, supply synthetic values for text fields and edit the final assertion. Recording stores the field label and omits typed values. Password fields are skipped. Labels and selected result text can contain private information. Only select content that is safe to share with the paired UI.
5. Choose **Replay test** to verify in a fresh context. Write permission for a recording does not carry over to replay. Replay can repeat external side effects. Check the outcome and download **Export test**. The export uses the recorded start URL, action labels, test values and assertion. It does not depend on the recording toolbar. Use **Edit steps** to adjust the script and run again.

![Review recorded actions and supply a test value](record-review.png)

The window allows five minutes. Recording covers up to six supported top-level actions on the selected origin. Use uniquely labelled controls. The recorder does not capture browser history, arbitrary navigation, keystrokes, scrolling, drag gestures, custom canvas interactions or cross-origin frames. Unsupported controls, ambiguous names and changed app state can prevent a faithful replay. Review the step list before relying on the result. A selected assertion is cleared if you perform another action.

## Supported checks

| Input | Action |
| --- | --- |
| `Click "Add to cart"` | Click one accessible button, link, tab, checkbox or menu item. Press and Tap also work. |
| `Fill "Note" with "Hello"` | Fill a labelled plain text or search field. Use non-sensitive test data. |
| `Reload` | Refresh the current page. |
| `Expect "1 item"` | Check that the exact text is visible within 4.5 seconds. |

Separate up to six actions with commas, newlines or “then”. Finish with one Expect. Control names match exactly, with a case and whitespace fallback. Missing or ambiguous controls stop the run. Expand **Available controls** to inspect names from the last captured screen. Complex widgets, iframes and multi-tab flows are outside this release.

On Pages, **Use plain language with on-device AI** loads Qwen on demand. Include a literal button label and expected text in English. Try “Press Add to cart, refresh the page and check that 1 item is still visible.” This draft mode covers one click and an optional reload. Review the proposal and edit it before execution. Use the explicit syntax for longer flows. After the run Qwen can suggest a follow-up using the scenario and observed result. The browser determines the verdict. Installed Studio supports explicit steps.

![A real run against the test store](local-result.png)

**Expected text missing** means the final visible text check failed. It can indicate a bug, slow rendering or a mismatch in wording. **Check incomplete** means an action failed, a request was blocked or the run stopped. Inspect the screenshots before filing a ticket.

## Scope and data

- Use only trusted, authorized test apps. The runner uses a fresh Chrome context with service workers and downloads disabled. It blocks cross-origin HTTP requests, WebSockets and popups. External fonts, APIs, analytics and federated login may prevent verification. Use a same-origin test build. These controls do not provide OS-level network isolation.
- By default the runner permits GET and HEAD. Even those requests and UI actions can change state. For a disposable test environment append `--writes` and confirm the checkbox before the run. This allows other same-origin HTTP methods. The label filter covers common sensitive actions and cannot identify every destructive operation. Avoid production data and irreversible workflows.
- Add `--headed` to see Chrome. For manual same-origin login, use `--login --writes` from an interactive terminal, confirm write access, sign in inside Chrome and press Enter in the terminal on the desired screen. Never paste credentials into a scenario. Sessions are discarded after each run. Login steps are excluded from the exported script.
- Mobile uses a 390 × 844 Chromium viewport with touch emulation. Desktop uses 1280 × 800. This tests web pages, including responsive layouts. Native iOS and Android apps require separate tooling.
- Snapshots update after actions. Input fields are masked in screenshots. URLs, surrounding content, labels and typed test values may appear in the UI, files and clipboard. The UI receives evidence directly over loopback and keeps it in memory. Only pair with a trusted controller. Review exports before sharing.
- Exported tests contain your URL, actions and permission choices. Review before replaying in a Playwright project using Chromium and @playwright/test 1.66.1. Run `npx playwright test app.spec.js`. Configure any required test authentication separately. A missing expected string fails the exported assertion.

## Verification

After `npm run build:pages`, run `npm run check:runner`. This creates a local test store, launches the CLI, pairs through the UI, checks working and broken storage, replays the downloaded test, tests cancellation and exercises request restrictions. It needs free loopback ports 8049, 47731, 48861 and 48862. Add `RECORD_TEST=1` to exercise discard, click, fill, reload, result selection, privacy and replay using the test-only Chrome driver. Set `VISIBLE_RECORDER=1` alongside it to show the recording window. Add `AI_RUN=1` to include real Qwen planning and review. Model output and inference time may vary.
