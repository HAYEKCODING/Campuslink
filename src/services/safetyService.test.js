import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("../lib/api", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

import { api } from "../lib/api";
import { blockUser, getBlockedUsers, reportUser, unblockUser } from "./safetyService";

describe("safetyService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("envoie un signalement avec le legacyId et le match", async () => {
    api.post.mockResolvedValue({ id: 9 });

    await reportUser({
      cibleId: 42,
      matchId: 7,
      motif: "Harcèlement ou menaces",
      description: "  Messages insistants  ",
    });

    expect(api.post).toHaveBeenCalledWith("/reports", {
      cibleId: 42,
      matchId: 7,
      motif: "Harcèlement ou menaces",
      description: "Messages insistants",
    });
  });

  it("bloque puis débloque un membre", async () => {
    api.post.mockResolvedValue({ cibleId: 42 });
    api.delete.mockResolvedValue(null);

    await blockUser(42);
    await unblockUser(42);

    expect(api.post).toHaveBeenCalledWith("/blocks", { cibleId: 42 });
    expect(api.delete).toHaveBeenCalledWith("/blocks/42");
  });

  it("retourne une liste vide si l'API ne renvoie rien", async () => {
    api.get.mockResolvedValue(null);
    await expect(getBlockedUsers()).resolves.toEqual([]);
  });
});
