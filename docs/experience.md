# Your first run

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/). If a customer says “I tapped Save twice and got two notes”, what would count as a fix? Choose **Try live demo**. No account, prompt or API key is required.

![Home with three tasks and a live demo](home.png)

The animated preview explains four steps. Pause or select a step to read it. Reduced motion starts paused. **Watch the walkthrough** opens a silent recording with English captions. Neither preview runs a test.

## Find your way

**Home** offers three tasks. [Create a test plan](workspace.md) from a report, [record a sample test](https://dorofei23.github.io/langflow-triagekit/?demo=record) without setup, or [test your app](local-runner.md) with Chrome. For your own app, choose a URL, prepare Chrome and Node, run the displayed command and pair with the code from your terminal. Review the steps before running. The result summary explains what happened and suggests the next action.

**History** opens previous reports. **More** holds Workspace and specialist tools. Use **Help** for short instructions, or open [Docs](https://dorofei23.github.io/langflow-triagekit/?demo=docs) in a separate tab. Search for “record” or “Sentry”, select a topic and copy its URL to share the instructions. Four guides include optional GIFs. [What’s new](https://dorofei23.github.io/langflow-triagekit/?demo=new) links each change to a guide.

## See what changed

The live demo runs the Browser Agent. It performs the same double save on two isolated builds of Fieldnotes. Inspect the actual screenshots and counts. Two records before and one after indicate a successful fix for this example. If the observations do not confirm the change, replay from a clean sandbox. You can stop the test, copy the report or download the evidence and Playwright test.

![Observed duplicate and single save in Fieldnotes](comparison.png)

```mermaid
flowchart TD
    A[Try live demo] --> B[Analyze sample report]
    B --> C[Run SAVE-03 on buggy build]
    C --> D[Run SAVE-03 on fixed build]
    D --> E[Compare observations and screenshots]
    E --> F[Copy or export]
    G[Own report or role example] --> H[Workspace]
    H --> I[Review plan and clarify details]
    I --> F
    I --> J[Optional supported sandbox scenario]
```

## Bring a real issue

Choose **Create a test plan** or [open Workspace](https://dorofei23.github.io/langflow-triagekit/?demo=workspace). Describe the action, what happened and what you expected. For example, “On Android the keyboard covers Save in the last field. Save should remain visible.” Select **Generate test plan**, review the steps and copy the report into a ticket.

For practice, expand **More examples by role** on Home. Developers can export a duplicate-save test, QA can check an offline draft, and product managers can turn lost scroll position into a ticket. Each example opens an editable report.

The [sample app](browser.md) supports six scenarios. Choose [Test your app](local-runner.md) on Home to run a separate Chrome check against your own site. Verify native apps on real devices. See the [Workspace guide](workspace.md) for review, data handling, integrations and model settings.
