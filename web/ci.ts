// Independent regression expectations. Changing the fixture alone cannot move the baseline.
export const baseline: Record<string, [string, string]> = {
  "SAVE-03": ["2 records", "1 record"],
  "NAV-01": ["Row 1", "Row 40"],
  "SYNC-02": ["Original", "Updated"],
  "LINK-04": ["All notes", "Note 42"],
  "INPUT-05": ["Covered", "Reachable"],
  "QUEUE-06": ["No drafts", "Meet at noon"],
};
export const matrix = Object.keys(baseline).flatMap((route) =>
  (["classic", "updated"] as const).flatMap((layout) =>
    (["buggy", "fixed"] as const).map((build, i) => ({
      route,
      layout,
      build,
      expected: baseline[route][i],
    })),
  ),
);
export type Check = (typeof matrix)[number] & {
  actual: string;
  passed: boolean;
};
export type Snapshot = {
  schema: number;
  version: string;
  sha: string;
  run: string;
  attempt: string;
  finished: string;
  checks: Check[];
};
export function validateSnapshot(
  value: unknown,
  version: string,
  sha: string,
): value is Snapshot {
  const data = value as Snapshot;
  if (
    !data ||
    data.schema !== 1 ||
    data.version !== version ||
    data.sha !== sha ||
    !Number.isFinite(Date.parse(data.finished)) ||
    !(sha === "local"
      ? data.run === "local" && data.attempt === "1"
      : /^[a-f0-9]{40}$/.test(sha) &&
        /^[1-9]\d*$/.test(data.run) &&
        /^[1-9]\d*$/.test(data.attempt)) ||
    !Array.isArray(data.checks) ||
    data.checks.length !== matrix.length
  )
    return false;
  return matrix.every(({ route, layout, build, expected }, i) => {
    const row = data.checks[i];
    return (
      row?.route === route &&
      row.layout === layout &&
      row.build === build &&
      row.expected === expected &&
      row.actual === expected &&
      row.passed === true
    );
  });
}
