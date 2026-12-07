import React, { useEffect, useState } from "react";
import { Ban, CheckCheck, Flag, LoaderCircle, X } from "lucide-react";
import { blockUser, reportUser, unblockUser } from "../services/safetyService";

export const REPORT_MOTIFS = [
  "Harcèlement ou menaces",
  "Spam ou arnaque",
  "Contenu inapproprié",
  "Usurpation d'identité",
  "Autre",
];

/**
 * Boîte de dialogue commune au profil et au chat : signaler un membre à la
 * modération et/ou le bloquer. Le blocage est réversible depuis le même écran.
 */
export default function ReportBlockDialog({
  open,
  target,
  blocked = false,
  onClose,
  onReported,
  onBlocked,
  onUnblocked,
}) {
  const [motif, setMotif] = useState(REPORT_MOTIFS[0]);
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open || !target) return null;

  const legacyId = target.legacyId;
  const name = target.name || "ce membre";

  const submitReport = async (event) => {
    event.preventDefault();
    if (submitting || !legacyId) return;
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await reportUser({
        cibleId: legacyId,
        matchId: target.matchId ?? null,
        motif,
        description,
      });
      setSuccess("Votre signalement a été transmis à la modération.");
      onReported?.();
    } catch (err) {
      setError(err.message || "Impossible d'envoyer le signalement.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleBlock = async () => {
    if (blocking) return;
    if (!legacyId) {
      setError("Ce profil ne peut pas encore être bloqué.");
      return;
    }
    setBlocking(true);
    setError("");
    setSuccess("");
    try {
      if (blocked) {
        await unblockUser(legacyId);
        setSuccess(`${name} est débloqué.`);
        onUnblocked?.();
      } else {
        await blockUser(legacyId);
        setSuccess(`${name} est bloqué : il ne peut plus vous contacter.`);
        onBlocked?.();
      }
    } catch (err) {
      setError(err.message || "Impossible de modifier le blocage.");
    } finally {
      setBlocking(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/55 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-block-title"
        className="max-h-[min(90vh,720px)] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-lift md:p-6"
      >
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 id="report-block-title" className="text-lg font-extrabold text-ink-900">
              Signaler ou bloquer
            </h2>
            <p className="mt-1 text-sm text-slate-500">{name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {success && (
          <p role="status" className="mt-4 flex items-start gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <CheckCheck className="mt-0.5 h-4 w-4 shrink-0" />
            {success}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
            {error}
          </p>
        )}

        <form onSubmit={submitReport} className="mt-5 space-y-4">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-ink-900">
              <Flag className="h-4 w-4 text-rose-500" />
              Signaler à la modération
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Le membre ne sait pas qui l'a signalé. La modération traite le signalement.
            </p>
          </div>

          <label className="block text-sm font-semibold text-slate-700">
            Motif
            <select
              value={motif}
              onChange={(event) => setMotif(event.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            >
              {REPORT_MOTIFS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Précisions <span className="font-normal text-slate-400">(optionnel)</span>
            <textarea
              value={description}
              maxLength={1000}
              rows={3}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Décrivez ce qui s'est passé…"
              className="mt-1.5 w-full resize-y rounded-2xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            />
          </label>

          <button
            type="submit"
            disabled={submitting || !legacyId}
            className="cl-btn-primary w-full justify-center disabled:opacity-50"
          >
            {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Flag className="h-4 w-4" />}
            {submitting ? "Envoi…" : "Envoyer le signalement"}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink-900">
            <Ban className="h-4 w-4 text-slate-500" />
            {blocked ? "Débloquer ce membre" : "Bloquer ce membre"}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {blocked
              ? "Le membre pourra de nouveau vous écrire et s'abonner à votre profil."
              : "Il ne pourra plus vous envoyer de message ni s'abonner à votre profil. Vous pouvez annuler à tout moment."}
          </p>
          <button
            type="button"
            onClick={toggleBlock}
            disabled={blocking || !legacyId}
            className={`mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition disabled:opacity-50 ${
              blocked
                ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                : "bg-rose-600 text-white hover:bg-rose-700"
            }`}
          >
            {blocking ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Ban className="h-4 w-4" />}
            {blocking ? "Traitement…" : blocked ? "Débloquer" : "Bloquer ce membre"}
          </button>
        </div>
      </section>
    </div>
  );
}
