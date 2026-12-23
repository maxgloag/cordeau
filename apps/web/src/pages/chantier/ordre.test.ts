import { describe, it, expect } from "vitest";
import { prochainOrdre, trierParOrdre } from "./ordre";

describe("prochainOrdre", () => {
  it("suit le plus grand ordre, même après une suppression", () => {
    expect(prochainOrdre([])).toBe(0);
    expect(prochainOrdre([{ ordre: 1 }, { ordre: 4 }])).toBe(5);
  });
});

describe("trierParOrdre", () => {
  it("départage deux ordres égaux par l'id, quel que soit l'ordre de réponse", () => {
    const a = { id: "a", ordre: 1 };
    const b = { id: "b", ordre: 1 };
    const c = { id: "c", ordre: 0 };
    expect(trierParOrdre([b, a, c])).toEqual([c, a, b]);
    expect(trierParOrdre([a, c, b])).toEqual([c, a, b]);
  });
});
