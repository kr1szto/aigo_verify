import { allocate, decimal, micro, freshness, httpsUrl } from "../domain";
describe("AIGO financial invariants", () => {
  test.each(["0", "1.123456", "-0.000001", "9007199254740993.123456"])(
    "round trips exact decimal %s",
    (value) => expect(micro(decimal(micro(value)))).toBe(micro(value)),
  );
  test("allocates rounding residue deterministically without losing money", () => {
    const result = allocate("0.000001", [
      { aiId: "AI-002", percentage: "50" },
      { aiId: "AI-001", percentage: "50" },
    ]);
    expect(result.find((r) => r.aiId === "AI-001")?.amount).toBe("0.000001");
    expect(result.reduce((n, r) => n + micro(r.amount), BigInt(0))).toBe(BigInt(1));
  });
  test("preserves credit signs and unmapped remainder", () => {
    const result = allocate("-12.000001", [{ aiId: "AI-001", percentage: "25" }]);
    expect(result.reduce((n, r) => n + micro(r.amount), BigInt(0))).toBe(micro("-12.000001"));
    expect(result.some((r) => r.aiId === null)).toBe(true);
  });
  test("refuses over-allocation and duplicate IDs", () => {
    expect(() => allocate("1", [{ aiId: "AI-001", percentage: "101" }])).toThrow();
    expect(() =>
      allocate("1", [
        { aiId: "AI-001", percentage: "50" },
        { aiId: "AI-001", percentage: "50" },
      ]),
    ).toThrow();
  });
  test("rejects precision loss rather than rounding silently", () =>
    expect(() => micro("1.1234567")).toThrow());
  test.each([
    "http://example.com",
    "https://localhost",
    "https://127.0.0.1",
    "https://10.1.1.1",
    "https://user:secret@example.com",
  ])("rejects unsafe source %s", (url) => expect(() => httpsUrl(url)).toThrow());
  test("marks future, stale and missing evidence distinctly", () => {
    const now = Date.now();
    expect(freshness({ lastSuccessAt: new Date(now + 3600000).toISOString() }, 24, now)).toBe(
      "Invalid timestamp",
    );
    expect(freshness({}, 24, now)).toBe("Never");
    expect(freshness({ lastSuccessAt: new Date(now - 90000000).toISOString() }, 24, now)).toBe(
      "Stale",
    );
  });
});
