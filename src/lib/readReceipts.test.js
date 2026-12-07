import { describe, expect, it } from "vitest";
import { canMarkMessagesRead } from "./readReceipts";

describe("canMarkMessagesRead", () => {
  it("accepte un onglet visible", () => {
    expect(canMarkMessagesRead({ visibilityState: "visible" })).toBe(true);
  });

  it("refuse un onglet en arrière-plan", () => {
    expect(canMarkMessagesRead({ visibilityState: "hidden" })).toBe(false);
  });

  it("refuse quand le document n'est pas disponible", () => {
    expect(canMarkMessagesRead(null)).toBe(false);
    expect(canMarkMessagesRead(undefined)).toBe(false);
  });
});
