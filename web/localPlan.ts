export type Action = {
  kind: "click" | "fill" | "reload";
  label?: string;
  value?: string;
};
export const example = 'Click "Add to cart", reload and expect "1 item"';
export function parse(text: string) {
  const steps: Action[] = [];
  let expected = "";
  const pattern =
    /(?:click|press|tap)\s+"([^"]+)"|fill\s+"([^"]+)"\s+with\s+"([^"]+)"|(?:refresh|reload)(?: the page)?|(?:expect|see|check)\s+"([^"]+)"/gi;
  let pos = 0;
  const glue = (s: string) =>
    /^(?:[\s.,;]|and\b|then\b|i\b|should\b)*$/i.test(s);
  for (const match of text.replace(/[“”]/g, '"').matchAll(pattern)) {
    if (!glue(text.slice(pos, match.index)) || expected)
      throw Error("Use the example format or ask AI to draft steps.");
    pos = match.index! + match[0].length;
    const [, click, field, value, check] = match;
    if (check) expected = check;
    else if (click) steps.push({ kind: "click", label: click });
    else if (field) steps.push({ kind: "fill", label: field, value });
    else steps.push({ kind: "reload" });
  }
  if (!glue(text.slice(pos)) || !expected || steps.length > 6)
    throw Error(
      'Use up to six actions and finish with Expect "visible text". Or ask AI to draft steps.',
    );
  return { steps, expected };
}
export function appOrigin(value: string) {
  try {
    const u = new URL(value);
    if (
      !/^https?:$/.test(u.protocol) ||
      u.username ||
      u.password ||
      !/^https?:\/\/[a-z0-9.\-:\[\]]+$/i.test(u.origin)
    )
      return "";
    return u.origin;
  } catch {
    return "";
  }
}
