// This function is also embedded verbatim in exported tests. Keep it self-contained.
export async function exercise(context, plan, emit, login, recorder) {
  const origin = new URL(plan.url).origin;
  let denied = false;
  const allowed = (url) => {
    const u = new URL(url);
    return (
      u.origin === origin &&
      !u.username &&
      !u.password &&
      /^https?:$/.test(u.protocol)
    );
  };
  await context.routeWebSocket("**/*", (socket) => {
    denied = true;
    return socket.close();
  });
  await context.route("**/*", async (route) => {
    const r = route.request();
    const block = () => {
      denied = true;
      return route.abort().catch(() => {});
    };
    if (
      !allowed(r.url()) ||
      (!plan.writes && !["GET", "HEAD"].includes(r.method()))
    )
      return block();
    // Recheck every redirect, including subresources.
    try {
      const response = await route.fetch({ maxRedirects: 0, timeout: 12000 });
      const to = response.headers().location;
      if (
        to &&
        response.status() >= 300 &&
        response.status() < 400 &&
        !allowed(new URL(to, r.url()).href)
      )
        return block();
      await route.fulfill({ response });
    } catch {
      return block();
    }
  });
  const page = await context.newPage();
  context.on("page", (popup) => void popup.close().catch(() => {}));
  page.setDefaultTimeout(5500);
  page.setDefaultNavigationTimeout(16000);
  const check = () => {
    if (!allowed(page.url()) || denied)
      throw Error(
        "A request was blocked or failed. Check the origin, dependencies and write permission.",
      );
  };
  async function frame(title) {
    check();
    if (!emit) return;
    const bytes = await page.screenshot({
      type: "jpeg",
      quality: 68,
      animations: "disabled",
      mask: [page.locator("input,textarea,[contenteditable]")],
    });
    check();
    const controls = (await page.locator("body").ariaSnapshot())
      .split("\n")
      .flatMap((line) => {
        const match = line.match(
          /^\s*- (button|textbox|searchbox|tab|link|checkbox|menuitem) "([^"]{1,80})"/,
        );
        return match ? [match[1] + " · " + match[2]] : [];
      })
      .slice(0, 18);
    emit({ title, image: bytes.toString("base64"), controls });
  }
  const response = await page.goto(plan.url, { waitUntil: "domcontentloaded" });
  if (!response?.ok()) throw Error("The app did not return a successful page.");
  if (login) await login();
  if (recorder) {
    check();
    return recorder(page, plan, emit, check);
  }
  await frame("Opened the app");
  for (const step of plan.steps) {
    check();
    if (step.kind === "reload") {
      if (!(await page.reload({ waitUntil: "domcontentloaded" }))?.ok())
        throw Error("Reload failed.");
    } else {
      const opts = { name: step.label, exact: true };
      const field = step.kind === "fill";
      const roles = field
        ? ["textbox", "searchbox"]
        : ["button", "link", "tab", "checkbox", "menuitem"];
      const combine = (options) =>
        roles
          .map((role) => page.getByRole(role, options))
          .reduce((a, b) => a.or(b));
      let loc = combine(opts);
      if (!(await loc.count())) {
        const words = step.label
          .split(/\s+/)
          .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
        loc = combine({
          name: new RegExp("^\\s*" + words.join("\\s+") + "\\s*$", "i"),
        });
      }
      await loc.waitFor({ state: "visible" });
      if ((await loc.count()) !== 1)
        throw Error("Choose a unique control label.");
      if (field) {
        if (
          !(await loc.evaluate(
            (e) =>
              e.matches(
                "textarea,input:not([type]),input[type=text],input[type=search]",
              ) &&
              !/password|secret|token|cc-|one-time/i.test(
                [e.name, e.id, e.autocomplete].join(" "),
              ),
          ))
        )
          throw Error("Use a plain, non-sensitive text field.");
        await loc.fill(step.value);
      } else await loc.click();
    }
    await frame(
      step.kind === "reload"
        ? "Reloaded the page"
        : (step.kind === "fill" ? "Filled " : "Clicked ") + step.label,
    );
  }
  const target = page
    .getByText(plan.expected, { exact: true })
    .filter({ visible: true });
  try {
    await target.first().waitFor({ state: "visible", timeout: 4500 });
  } catch {
    check();
  }
  await frame("Checked the expected text");
  check();
  return (await target.count()) > 0;
}
export function validate(body, origin, writes) {
  const u = new URL(body.url);
  if (
    u.origin !== origin ||
    u.username ||
    u.password ||
    !/^https?:$/.test(u.protocol) ||
    u.href.length > 1800
  )
    throw Error("Use the allowed origin.");
  const clean = (v) =>
    typeof v === "string" &&
    v.trim() &&
    v.length <= 120 &&
    !/[\x00-\x1f]/.test(v);
  if (
    !clean(body.expected) ||
    !Array.isArray(body.steps) ||
    body.steps.length > 6
  )
    throw Error("Provide an exact text check and up to six actions.");
  const steps = body.steps.map((s) => {
    if (s.kind === "reload") return { kind: "reload" };
    if (
      !["click", "fill"].includes(s.kind) ||
      !clean(s.label) ||
      /password|secret|card number|token|delete|purchase|pay now|place order|transfer|remove account|парол|удал|оплат|перевести/i.test(
        s.label,
      )
    )
      throw Error("Unsupported or sensitive action.");
    if (s.kind === "fill" && !clean(s.value))
      throw Error("Enter a short test value.");
    return {
      kind: s.kind,
      label: s.label,
      ...(s.kind === "fill" ? { value: s.value } : {}),
    };
  });
  return {
    url: u.href,
    steps,
    expected: body.expected,
    mobile: body.mobile === true,
    writes: writes && body.writes === true,
  };
}
export function settings(plan) {
  return {
    viewport: plan.mobile
      ? { width: 390, height: 844 }
      : { width: 1280, height: 800 },
    isMobile: plan.mobile,
    hasTouch: plan.mobile,
    serviceWorkers: "block",
    acceptDownloads: false,
  };
}
export function spec(plan) {
  return `import {test,expect} from "@playwright/test";
const plan = ${JSON.stringify(plan, null, 2)};
test.use(${JSON.stringify(settings(plan))});
test("Expected text is visible", async ({context})=>{
 const found=await exercise(context,plan);
 expect(found, "Expected visible text: "+plan.expected).toBe(true);
});
${exercise.toString()}
`;
}
