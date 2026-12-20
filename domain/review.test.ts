import { describe, it, expect } from "vitest";
import { generate, visits } from "../server/draft";
import {
  create,
  empty,
  validate,
  reduce,
  sections,
  block,
  type Action,
  type Review,
} from "./review";
import { POST } from "../app/api/demo/draft/route";
const [alex, jamie] = visits;
const initial = () => create(alex, alex.draft);
const apply = (r: Review, ...actions: Action[]) =>
  actions.reduce((s, a) => reduce(s, a, 1), r);
describe("Draft contract", () => {
  it("runs real structured output and rejects broken responses", async () => {
    expect(await generate(alex)).toEqual(alex.draft);
    await expect(generate(alex, "{")).rejects.toThrow();
    await expect(generate(alex, '{"claims":[]}')).rejects.toThrow();
    const a = apply(
      empty(),
      { type: "begin", requestId: "1" },
      { type: "result", requestId: "1", visit: alex, input: "broken" },
    );
    expect(a.phase).toBe("failed");
  });
  it("rejects foreign links, duplicated conflicts and unknown flags", () => {
    for (const patch of [
      { sourceIds: ["jamie-s1"] },
      { sourceIds: ["fake"] },
      { sourceIds: ["alex-s2", "alex-s2"], flags: ["conflicting_sources"] },
      { flags: ["wrong"] },
      { text: "  " },
    ]) {
      expect(() =>
        validate({ claims: [{ ...alex.draft.claims[0], ...patch }] }, alex),
      ).toThrow();
    }
    expect(
      validate({ claims: [{ ...alex.draft.claims[0], sourceIds: [] }] }, alex)
        .claims[0].flags,
    ).toEqual(["missing_source"]);
    expect(initial().claims[2].flags).toEqual([]);
  });
  it("accepts only synthetic IDs and no extra user text", async () => {
    for (const extra of [
      { visitId: "other" },
      { visitId: "alex", text: "demo" },
    ]) {
      const res = await POST(
        new Request("http://localhost", {
          method: "POST",
          body: JSON.stringify({ requestId: crypto.randomUUID(), ...extra }),
        }),
      );
      expect(res.status).toBe(400);
    }
  });
  it("ignores repeated starts, stale results and responses after manual or reset", () => {
    const pending = apply(empty(), { type: "begin", requestId: "a" });
    const result: Action = {
      type: "result",
      requestId: "a",
      visit: alex,
      input: alex.draft,
    };
    expect(apply(pending, { type: "begin", requestId: "b" })).toBe(pending);
    for (const state of [
      empty(),
      apply(pending, { type: "manual" }),
      apply(pending, { type: "abort" }, { type: "begin", requestId: "b" }),
    ])
      expect(apply(state, result)).toBe(state);
  });
});
describe("Human review", () => {
  it("requires explicit inspection and consent even after an unchanged edit", () => {
    const id = "alex-1",
      r = initial();
    expect(apply(r, { type: "accept", id, confirmed: true })).toBe(r);
    const viewed = apply(r, { type: "open", id });
    expect(apply(viewed, { type: "accept", id })).toBe(viewed);
    expect(
      apply(viewed, { type: "edit", id }, { type: "save", id }).history,
    ).toHaveLength(0);
    expect(
      apply(viewed, { type: "accept", id, confirmed: true }).claims[1].decision,
    ).toBe("accepted");
  });
  it("keeps unsaved changes out of preview and preserves the original through undo", () => {
    const id = "alex-3";
    const r = initial();
    expect(apply(r, { type: "accept", id, confirmed: true })).toBe(r);
    const edited = apply(
      r,
      { type: "edit", id, value: "First." },
      { type: "save", id },
      { type: "edit", id, value: "Second." },
    );
    expect(sections(edited)[0].text).toBe("First.");
    expect(block(edited)).toContain("unfinished");
    const undone = apply(edited, { type: "save", id }, { type: "undo", id });
    expect(undone.claims[3]).toMatchObject({
      currentText: "First.",
      originalText: r.claims[3].text,
      provenance: "Added by clinician",
      selectedSourceIds: [],
    });
    expect(undone.history).toHaveLength(3);
  });
  it("retains the original conflict links and isolates the chosen source", () => {
    const id = "jamie-0";
    const edited = apply(
      create(jamie, jamie.draft),
      { type: "edit", id, value: "Days." },
      { type: "save", id },
    );
    expect(edited.history).toHaveLength(0);
    const c = apply(
      edited,
      { type: "choose", id, value: "jamie-s3" },
      { type: "save", id },
    ).claims[0];
    expect(c.sourceIds).toHaveLength(2);
    expect(c.selectedSourceIds).toEqual(["jamie-s3"]);
  });
  it("rejects empty notes and makes final notes immutable", () => {
    const excluded = initial().claims.reduce(
      (r, c) => apply(r, { type: "exclude", id: c.id }),
      initial(),
    );
    expect(apply(excluded, { type: "finalize" })).toBe(excluded);
    const id = "alex-0",
      done = apply(
        excluded,
        { type: "restore", id },
        { type: "accept", id },
        { type: "finalize" },
      );
    expect(done.final).toBe(true);
    expect(sections(done)).toEqual([
      { title: "Patient report", text: done.claims[0].text },
    ]);
    expect(
      apply(
        done,
        { type: "finalize" },
        { type: "edit", id },
        { type: "undo", id },
        { type: "manual" },
      ),
    ).toBe(done);
  });
});
