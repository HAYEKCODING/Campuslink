import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  GraduationCap,
  MapPin,
  Menu,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAsyncData } from "./hooks/useAsyncData";
import { getPlatformStats } from "./services/statsService";
import { getTestimonials } from "./services/testimonialsService";
import { sendContactMessage } from "./services/contactService";
import { LoadingState, EmptyState, ErrorState } from "./components/ui/AsyncStates";

/**
 * CampusLink — Landing page
 *
 * Direction artistique : fond marine profond pour le héros, cartes blanches
 * flottantes, accents bleu électrique → cyan. Le contenu éditorial reste
 * identique (sections ancrées, témoignages et contact branchés sur l'API).
 */

const NAV_LINKS = [
  { label: "Accueil", href: "#accueil" },
  { label: "À propos", href: "#a-propos" },
  { label: "Fonctionnalités", href: "#fonctionnalites" },
  { label: "Comment ça marche", href: "#comment-ca-marche" },
  { label: "Témoignages", href: "#temoignages" },
  { label: "Contact", href: "#contact" },
];

const CHECKLIST = [
  "Découvrez des étudiants près de chez vous",
  "Trouvez des binômes de révision et des partenaires de projet",
  "Rejoignez une communauté sécurisée et bienveillante",
];

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Profils vérifiés",
    description: "Chaque étudiant confirme son adresse universitaire avant de rejoindre la communauté.",
    tone: "from-brand-500 to-brand-700",
  },
  {
    icon: Search,
    title: "Recherche par centres d'intérêt",
    description: "Filtrez par université, quartier ou centres d'intérêt pour trouver les bonnes personnes.",
    tone: "from-accent-400 to-accent-700",
  },
  {
    icon: MessageCircle,
    title: "Messagerie intégrée",
    description: "Discutez en toute simplicité avec vos contacts, directement dans l'application.",
    tone: "from-brand-600 to-accent-500",
  },
  {
    icon: Users,
    title: "Communauté active",
    description: "Rejoignez des milliers d'étudiants déjà inscrits sur votre campus et dans votre quartier.",
    tone: "from-ink-700 to-brand-700",
  },
];

const HOW_IT_WORKS = [
  {
    icon: UserPlus,
    title: "Créez votre compte",
    description: "Inscrivez-vous avec votre adresse e-mail et confirmez-la avec le code reçu.",
  },
  {
    icon: User,
    title: "Présentez-vous",
    description: "Complétez votre profil avec votre campus, vos centres d'intérêt et une courte bio.",
  },
  {
    icon: GraduationCap,
    title: "Découvrez et abonnez-vous",
    description: "Parcourez les profils et abonnez-vous aux étudiants avec qui vous souhaitez collaborer.",
  },
  {
    icon: MessageCircle,
    title: "Échangez avec vos contacts",
    description: "Quand l'abonnement est réciproque, vous pouvez discuter dans la messagerie.",
  },
];

function Brand({ light = false }) {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label="CampusLink — accueil">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 text-white shadow-glow transition group-hover:scale-105">
        <GraduationCap className="h-5 w-5" strokeWidth={2.2} />
      </span>
      <span className={`text-lg font-extrabold tracking-tight ${light ? "text-white" : "text-ink-900"}`}>
        Campus<span className={light ? "text-accent-300" : "text-accent-500"}>Link</span>
      </span>
    </Link>
  );
}

function NavLink({ href, label, onClick, light = false }) {
  return (
    <a
      href={href}
      onClick={onClick}
      className={`rounded-full px-3 py-2 text-sm font-medium transition ${
        light ? "text-slate-300 hover:bg-white/10 hover:text-white" : "text-slate-600 hover:bg-slate-100 hover:text-ink-900"
      }`}
    >
      {label}
    </a>
  );
}

function TestimonialsSection() {
  const { data: testimonials, loading, error, reload } = useAsyncData(() => getTestimonials(), []);

  return (
    <section id="temoignages" className="scroll-mt-28 bg-white">
      <div className="mx-auto max-w-6xl px-6 py-24 md:px-10">
        <div className="mx-auto mb-14 max-w-xl text-center">
          <span className="cl-eyebrow">Témoignages</span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight md:text-4xl">
            Ce que dit la communauté
          </h2>
        </div>

        {loading && <LoadingState label="Chargement des témoignages..." />}
        {!loading && error && (
          <ErrorState label="Impossible de charger les témoignages." onRetry={reload} />
        )}
        {!loading && !error && (!testimonials || testimonials.length === 0) && (
          <EmptyState label="Pas encore de témoignage à afficher." />
        )}
        {!loading && !error && testimonials && testimonials.length > 0 && (
          <div className="stagger grid gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <figure
                key={t.id}
                className="cl-card cl-card-hover flex h-full flex-col justify-between p-7"
              >
                <blockquote className="text-sm leading-relaxed text-slate-600">« {t.quote} »</blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <div className="h-11 w-11 flex-shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-brand-100 to-accent-100">
                    {t.photo ? (
                      <img src={t.photo} alt={t.name} className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-sm font-bold text-brand-700">
                        {(t.name || "?").charAt(0)}
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-ink-900">{t.name}</p>
                    {t.role && <p className="text-xs text-slate-400">{t.role}</p>}
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function ContactSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error

  const handleSubmit = (e) => {
    e.preventDefault();
    setStatus("sending");
    sendContactMessage({ name, email, message })
      .then(() => {
        setStatus("sent");
        setName("");
        setEmail("");
        setMessage("");
      })
      .catch(() => setStatus("error"));
  };

  return (
    <section id="contact" className="scroll-mt-28 bg-slate-50">
      <div className="mx-auto max-w-6xl px-6 py-24 md:px-10">
        <div className="grid overflow-hidden rounded-4xl bg-ink-900 shadow-lift lg:grid-cols-[1fr_1.15fr]">
          <div className="relative bg-mesh p-10 md:p-12">
            <div className="absolute inset-0 bg-grid opacity-[0.08]" aria-hidden="true" />
            <div className="relative">
              <span className="cl-eyebrow text-accent-300">Contact</span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white md:text-4xl">
                Une question ?
                <br />
                Écrivez-nous
              </h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
                Une remarque sur votre campus, une suggestion d'amélioration ou un partenariat ?
                L'équipe CampusLink vous répond rapidement.
              </p>
              <ul className="mt-10 space-y-4 text-sm text-slate-200">
                <li className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10">
                    <MapPin className="h-4 w-4 text-accent-300" />
                  </span>
                  Bouaké, Côte d'Ivoire
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10">
                    <MessageCircle className="h-4 w-4 text-accent-300" />
                  </span>
                  Réponse sous 24 h ouvrées
                </li>
              </ul>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4 bg-white p-8 md:p-12">
            <label className="block">
              <span className="cl-label">Votre nom</span>
              <input
                type="text"
                placeholder="Amina Dao"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="cl-field"
              />
            </label>
            <label className="block">
              <span className="cl-label">Votre email</span>
              <input
                type="email"
                placeholder="vous@campus.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="cl-field"
              />
            </label>
            <label className="block">
              <span className="cl-label">Votre message</span>
              <textarea
                placeholder="Dites-nous tout…"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={4}
                className="cl-field resize-none"
              />
            </label>

            {status === "error" && (
              <p role="alert" className="text-sm text-rose-500">
                L'envoi a échoué, réessayez dans un instant.
              </p>
            )}
            {status === "sent" && (
              <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                Message envoyé, merci ! Nous revenons vers vous rapidement.
              </p>
            )}

            <button type="submit" disabled={status === "sending"} className="cl-btn-primary w-full py-3">
              <Send className="h-4 w-4" />
              {status === "sending" ? "Envoi..." : "Envoyer le message"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default function CampusLinkLanding() {
  const { data: stats } = useAsyncData(() => getPlatformStats(), []);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900">
      {/* ---------- HEADER ---------- */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 md:px-10">
          <Brand />

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
            {NAV_LINKS.map((link) => (
              <NavLink key={link.label} {...link} />
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <Link to="/connexion" className="cl-btn-ghost">
              Se connecter
            </Link>
            <Link to="/inscription" className="cl-btn-primary">
              S'inscrire
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <button
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={mobileMenuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-700 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-100 bg-white px-6 py-4 md:hidden">
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <NavLink key={link.label} {...link} onClick={() => setMobileMenuOpen(false)} />
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3">
              <Link to="/connexion" className="cl-btn-ghost flex-1">
                Se connecter
              </Link>
              <Link to="/inscription" className="cl-btn-primary flex-1">
                S'inscrire
              </Link>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* ---------- HÉRO ---------- */}
        <section id="accueil" className="relative scroll-mt-28 overflow-hidden bg-ink-900 text-white">
          <div className="absolute inset-0 bg-mesh" aria-hidden="true" />
          <div className="absolute inset-0 bg-grid opacity-[0.06]" aria-hidden="true" />

          <div className="relative mx-auto grid max-w-7xl gap-14 px-6 pb-24 pt-16 md:px-10 md:pt-24 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <div className="animate-fadeUp">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold text-accent-200">
                <Sparkles className="h-3.5 w-3.5" />
                Le réseau étudiant de votre campus
              </span>

              <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                Bienvenue sur
                <br />
                <span className="bg-gradient-to-r from-brand-300 via-accent-200 to-white bg-clip-text text-transparent">
                  CampusLink
                </span>
              </h1>

              <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-300">
                Le réseau éducatif qui relie les étudiants de votre campus et de votre quartier.
              </p>

              <ul className="mt-8 space-y-3">
                {CHECKLIST.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-slate-200">
                    <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-accent-400/20">
                      <Check className="h-3 w-3 text-accent-300" strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link to="/inscription" className="cl-btn-dark px-6 py-3">
                  Commencer maintenant
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#a-propos"
                  className="cl-btn border border-white/20 px-6 py-3 text-white hover:bg-white/10"
                >
                  En savoir plus
                </a>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-5">
                {stats?.memberCount > 0 && (
                  <>
                    {stats.avatarPhotos?.length > 0 && (
                      <div className="flex -space-x-3">
                        {stats.avatarPhotos.slice(0, 4).map((src) => (
                          <img
                            key={src}
                            src={src}
                            alt=""
                            className="h-10 w-10 rounded-full border-2 border-ink-900 object-cover"
                          />
                        ))}
                      </div>
                    )}
                    <div className="text-sm">
                      <span className="font-bold text-white">
                        +{stats.memberCount.toLocaleString("fr-FR")} étudiants
                      </span>
                      <span className="block text-slate-400">déjà inscrits</span>
                    </div>
                    <span className="h-8 w-px bg-white/15" aria-hidden="true" />
                  </>
                )}
                <div className="text-sm">
                  <span className="font-bold text-white">Bouaké</span>
                  <span className="block text-slate-400">Première ville couverte</span>
                </div>
              </div>
            </div>

            {/* Composition visuelle */}
            <div className="relative mx-auto w-full max-w-md animate-fadeUp">
              <div
                className="absolute -inset-6 rounded-[3rem] bg-gradient-to-br from-brand-500/30 via-accent-500/20 to-transparent blur-2xl"
                aria-hidden="true"
              />
              <div className="relative overflow-hidden rounded-4xl border border-white/15 bg-white/5 p-3 backdrop-blur">
                <img
                  src="/hero-students.png"
                  alt="Étudiants souriants regardant un téléphone"
                  className="h-[360px] w-full rounded-3xl object-cover"
                />
              </div>

              <div className="absolute -left-4 top-8 flex items-center gap-2 rounded-2xl bg-white p-3 pr-4 shadow-lift animate-float">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <GraduationCap className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-ink-900">Binôme de révision</p>
                  <p className="text-[11px] text-slate-400">Trouvé en 2 minutes</p>
                </div>
              </div>

              <div
                className="absolute -right-2 bottom-10 flex items-center gap-2 rounded-2xl bg-white p-3 pr-4 shadow-lift animate-float"
                style={{ animationDelay: "1.4s" }}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
                  <MessageCircle className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-ink-900">Nouveau message</p>
                  <p className="text-[11px] text-slate-400">Amina · à l'instant</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- À PROPOS ---------- */}
        <section id="a-propos" className="scroll-mt-28 bg-white">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 md:px-10 lg:grid-cols-2 lg:items-center">
            <div>
              <span className="cl-eyebrow">À propos</span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight md:text-4xl">
                Pensé pour les étudiants,
                <br className="hidden sm:block" /> par des étudiants
              </h2>
              <p className="mt-5 leading-relaxed text-slate-500">
                CampusLink est né d'un constat simple : entre les cours, les stages et la vie
                associative, il n'est pas toujours facile de trouver des étudiants qui partagent
                vraiment son quotidien et ses objectifs d'étude.
              </p>
              <p className="mt-4 leading-relaxed text-slate-500">
                Notre plateforme relie les étudiants d'un même campus ou d'une même ville pour
                collaborer sur des projets et trouver un binôme de révision.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="cl-card flex flex-col justify-between p-7">
                <Sparkles className="h-6 w-6 text-accent-500" />
                <div className="mt-8">
                  <p className="text-3xl font-extrabold text-ink-900">100%</p>
                  <p className="mt-1 text-xs text-slate-500">Profils universitaires</p>
                </div>
              </div>
              <div className="cl-card flex flex-col justify-between bg-ink-900 p-7 text-white">
                <MapPin className="h-6 w-6 text-accent-300" />
                <div className="mt-8">
                  <p className="text-3xl font-extrabold">Bouaké</p>
                  <p className="mt-1 text-xs text-slate-400">Première ville couverte</p>
                </div>
              </div>
              <div className="cl-card bg-gradient-to-br from-brand-600 to-accent-500 p-7 text-white sm:col-span-2">
                <p className="text-sm font-semibold text-white/90">Une communauté bienveillante</p>
                <p className="mt-2 text-sm leading-relaxed text-white/80">
                  Chaque profil est rattaché à un établissement : vous échangez avec de vrais
                  étudiants, pas avec des inconnus.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- FONCTIONNALITÉS ---------- */}
        <section id="fonctionnalites" className="scroll-mt-28 bg-slate-50">
          <div className="mx-auto max-w-6xl px-6 py-24 md:px-10">
            <div className="mx-auto mb-14 max-w-xl text-center">
              <span className="cl-eyebrow">Fonctionnalités</span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight md:text-4xl">
                Tout pour étudier et collaborer sur le campus
              </h2>
            </div>

            <div className="stagger grid gap-5 sm:grid-cols-2">
              {FEATURES.map(({ icon: Icon, title, description, tone }) => (
                <article key={title} className="cl-card cl-card-hover group p-7">
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-glow`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 text-base font-bold text-ink-900">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- COMMENT ÇA MARCHE ---------- */}
        <section id="comment-ca-marche" className="scroll-mt-28 bg-white">
          <div className="mx-auto max-w-6xl px-6 py-24 md:px-10">
            <div className="mx-auto mb-14 max-w-2xl text-center">
              <span className="cl-eyebrow">En quelques étapes</span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight md:text-4xl">
                Comment fonctionne CampusLink ?
              </h2>
              <p className="mt-4 leading-relaxed text-slate-500">
                Créez un profil, trouvez des étudiants qui partagent vos objectifs académiques et
                échangez après un abonnement réciproque.
              </p>
            </div>

            <div className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div
                className="absolute left-8 right-8 top-[3.4rem] hidden h-px bg-gradient-to-r from-brand-200 via-accent-300 to-brand-200 lg:block"
                aria-hidden="true"
              />
              {HOW_IT_WORKS.map(({ icon: Icon, title, description }, index) => (
                <article key={title} className="relative rounded-3xl border border-slate-200/70 bg-white p-6 shadow-soft">
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-bold uppercase tracking-[0.18em] text-slate-300">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 text-sm font-bold text-ink-900">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{description}</p>
                </article>
              ))}
            </div>

            <p className="mt-8 rounded-2xl bg-slate-50 px-5 py-4 text-center text-xs text-slate-500">
              Votre date de naissance et votre âge restent privés et ne sont visibles que dans vos
              paramètres personnels.
            </p>
          </div>
        </section>

        <TestimonialsSection />

        {/* ---------- BANDEAU D'APPEL À L'ACTION ---------- */}
        <section className="bg-slate-50">
          <div className="mx-auto max-w-6xl px-6 pb-8 md:px-10">
            <div className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-brand-700 via-brand-600 to-accent-600 px-8 py-14 text-center shadow-lift md:px-16">
              <div className="absolute inset-0 bg-grid opacity-[0.12]" aria-hidden="true" />
              <div className="relative">
                <h2 className="text-3xl font-extrabold tracking-tight text-white md:text-4xl">
                  Prêt à trouver votre binôme d'étude ?
                </h2>
                <p className="mx-auto mt-3 max-w-lg text-sm text-white/80">
                  Rejoignez votre campus en quelques minutes, sans frais et sans engagement.
                </p>
                <Link to="/inscription" className="cl-btn mt-8 bg-white px-7 py-3 text-brand-700 hover:bg-slate-100">
                  Créer mon compte
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <ContactSection />
      </main>

      {/* ---------- FOOTER ---------- */}
      <footer className="bg-ink-950 text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12 md:px-10">
          <div className="flex flex-col justify-between gap-8 md:flex-row">
            <div className="max-w-xs">
              <Brand light />
              <p className="mt-4 text-sm leading-relaxed">
                Le réseau éducatif des étudiants : binômes de révision, projets de groupe et
                contacts de confiance sur votre campus.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3">
              <div>
                <p className="mb-3 text-xs font-bold uppercase tracking-widest text-white">Produit</p>
                <ul className="space-y-2">
                  {NAV_LINKS.slice(1, 4).map((link) => (
                    <li key={link.label}>
                      <a href={link.href} className="hover:text-white">
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-3 text-xs font-bold uppercase tracking-widest text-white">Compte</p>
                <ul className="space-y-2">
                  <li><Link to="/inscription" className="hover:text-white">Créer un compte</Link></li>
                  <li><Link to="/connexion" className="hover:text-white">Se connecter</Link></li>
                  <li><Link to="/reset-password" className="hover:text-white">Mot de passe oublié</Link></li>
                </ul>
              </div>
              <div>
                <p className="mb-3 text-xs font-bold uppercase tracking-widest text-white">Contact</p>
                <ul className="space-y-2">
                  <li><a href="#contact" className="hover:text-white">Nous écrire</a></li>
                  <li>Bouaké, Côte d'Ivoire</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-2 border-t border-white/10 pt-6 text-xs sm:flex-row">
            <p>© {new Date().getFullYear()} CampusLink. Tous droits réservés.</p>
            <p>Fait pour les étudiants, avec les étudiants.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
