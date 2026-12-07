import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/api", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

import { api } from "../lib/api";
import { getMessagesPage } from "./messagesService";

describe("getMessagesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("demande la page et la taille attendues puis remet les messages dans l'ordre", async () => {
    api.get.mockResolvedValue({
      content: [
        { id: 30, contenu: "récent" },
        { id: 29, contenu: "plus ancien" },
      ],
      number: 0,
      totalPages: 3,
      totalElements: 75,
    });

    const page = await getMessagesPage(7, 0, 30);

    expect(api.get).toHaveBeenCalledWith("/matches/7/messages?page=0&size=30");
    expect(page.messages.map((message) => message.id)).toEqual([29, 30]);
    expect(page.hasMore).toBe(true);
    expect(page.totalElements).toBe(75);
  });

  it("signale la fin de l'historique sur la dernière page", async () => {
    api.get.mockResolvedValue({
      content: [{ id: 1 }],
      number: 2,
      totalPages: 3,
      totalElements: 75,
    });

    const page = await getMessagesPage(7, 2, 30);

    expect(page.hasMore).toBe(false);
    expect(page.page).toBe(2);
  });

  it("gère une conversation vide", async () => {
    api.get.mockResolvedValue({ content: [], number: 0, totalPages: 0, totalElements: 0 });

    const page = await getMessagesPage(7);

    expect(page.messages).toEqual([]);
    expect(page.hasMore).toBe(false);
  });
});
