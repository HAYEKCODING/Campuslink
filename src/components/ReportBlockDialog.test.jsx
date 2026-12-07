import React from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import ReportBlockDialog, { REPORT_MOTIFS } from "./ReportBlockDialog";

const target = { legacyId: 42, name: "Aminata Dao", matchId: 7 };

describe("ReportBlockDialog", () => {
  it("ne rend rien quand la boîte est fermée", () => {
    const markup = renderToStaticMarkup(
      <ReportBlockDialog open={false} target={target} onClose={() => {}} />
    );
    expect(markup).toBe("");
  });

  it("propose les motifs de signalement et le blocage", () => {
    const markup = renderToStaticMarkup(
      <ReportBlockDialog open target={target} onClose={() => {}} />
    );
    // React échappe les apostrophes du texte rendu en HTML.
    const text = markup.replaceAll("&#x27;", "'");

    expect(text).toContain("Signaler ou bloquer");
    expect(text).toContain("Aminata Dao");
    REPORT_MOTIFS.forEach((motif) => expect(text).toContain(motif));
    expect(text).toContain("Envoyer le signalement");
    expect(text).toContain("Bloquer ce membre");
    expect(text).not.toContain(">Débloquer<");
  });

  it("propose le déblocage quand le membre est déjà bloqué", () => {
    const markup = renderToStaticMarkup(
      <ReportBlockDialog open target={target} blocked onClose={() => {}} />
    );

    expect(markup).toContain("Débloquer ce membre");
    expect(markup).toContain(">Débloquer</button>");
  });
});
