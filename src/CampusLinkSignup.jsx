import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { User, Mail, Phone, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import AuthShell from "./components/ui/AuthShell";
import { login, signup } from "./services/authService";

/**
 * CampusLink — Créer un compte
 * Formulaire entièrement contrôlé, avec validation obligatoire de chaque
 * champ avant de pouvoir soumettre (impossible d'avancer sans avoir
 * correctement rempli le formulaire).
 *
 * L'inscription ne demande plus de code envoyé par email : les nouveaux
 * inscrits ne recevaient jamais ce code et restaient bloqués. Le compte est
 * actif dès la création, et l'utilisateur est connecté dans la foulée.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function InputField({
  icon: Icon, placeholder, type = "text", toggle, inputMode, autoComplete, value, onChange, error,
}) {
  const [show, setShow] = useState(false);
  const inputType = toggle ? (show ? "text" : "password") : type;

  return (
    <div>
      <div className="relative">
        <Icon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type={inputType}
          inputMode={inputMode}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full rounded-2xl border bg-white py-3 pl-10 pr-10 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-transparent focus:outline-none focus:ring-2 ${
            error ? "border-rose-400 focus:ring-rose-300" : "border-slate-200 focus:ring-brand-400"
          }`}
        />
        {toggle && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          >
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      {error && <p className="text-xs text-rose-500 mt-1">{error}</p>}
    </div>
  );
}

export default function CampusLinkSignup() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [gender, setGender] = useState("MALE");
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const validate = () => {
    const errors = {};

    if (!fullName.trim()) errors.fullName = "Le nom complet est obligatoire.";
    if (!firstName.trim()) errors.firstName = "Le prénom est obligatoire.";

    if (!email.trim()) errors.email = "L'email est obligatoire.";
    else if (!EMAIL_REGEX.test(email.trim())) errors.email = "L'adresse email n'est pas valide.";

    if (!phone.trim()) errors.phone = "Le numéro de téléphone est obligatoire.";

    if (!password) errors.password = "Le mot de passe est obligatoire.";
    else if (password.length < MIN_PASSWORD_LENGTH)
      errors.password = `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`;
    else if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
      errors.password = "Le mot de passe doit contenir au moins une lettre et un chiffre.";

    if (!confirmPassword) errors.confirmPassword = "Merci de confirmer le mot de passe.";
    else if (password && confirmPassword !== password)
      errors.confirmPassword = "Les mots de passe ne correspondent pas.";

    return errors;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    const errors = validate();
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setError("Merci de compléter correctement tous les champs obligatoires.");
      return;
    }
    if (!accepted) {
      setError("Merci d'accepter les conditions d'utilisation.");
      return;
    }

    const cleanEmail = email.trim();

    setSubmitting(true);
    signup({ fullName, firstName, email: cleanEmail, phone, password, confirmPassword, gender })
      // Le compte est immédiatement utilisable : on enchaîne sur la connexion
      // pour amener l'inscrit directement à la complétion de son profil.
      .then(() => login({ email: cleanEmail, password }))
      .then(() => navigate("/onboarding/1"))
      .catch((err) => {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
        if (err.status === 409) {
          setError(
            "Un compte utilise déjà cette adresse. Connectez-vous, ou utilisez « Mot de passe oublié » pour retrouver l'accès."
          );
        } else if (err.status === 401) {
          // Compte créé mais connexion automatique refusée : on invite à se
          // connecter normalement plutôt que d'afficher une erreur bloquante.
          navigate("/connexion?inscrit=1");
        } else {
          setError(err.message || "Impossible de créer le compte. Vérifiez les informations et réessayez.");
        }
      })
      .finally(() => setSubmitting(false));
  };

  return (
    <AuthShell
      title="Créer un compte"
      subtitle="Rejoignez la communauté CampusLink en quelques minutes."
    >

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <InputField
            icon={User}
            placeholder="Nom complet"
            value={fullName}
            onChange={setFullName}
            error={fieldErrors.fullName}
          />
          <InputField
            icon={User}
            placeholder="Prénom"
            value={firstName}
            onChange={setFirstName}
            error={fieldErrors.firstName}
          />
          <InputField
            icon={Mail}
            placeholder="Email"
            type="email"
            value={email}
            onChange={setEmail}
            error={fieldErrors.email}
          />
          <InputField
            icon={Phone}
            placeholder="Téléphone"
            type="tel"
            value={phone}
            onChange={setPhone}
            error={fieldErrors.phone}
          />
          <InputField
            icon={Lock}
            placeholder="Mot de passe (8 caractères minimum)"
            toggle
            value={password}
            onChange={setPassword}
            error={fieldErrors.password}
          />
          <InputField
            icon={Lock}
            placeholder="Confirmer le mot de passe"
            toggle
            value={confirmPassword}
            onChange={setConfirmPassword}
            error={fieldErrors.confirmPassword}
          />

          <div>
            <p className="text-sm font-semibold text-slate-700 mb-2">Je suis</p>
            <div className="grid grid-cols-2 gap-2">
              {[{ value: "MALE", label: "Homme" }, { value: "FEMALE", label: "Femme" }].map((option) => (
                <button
                  type="button"
                  key={option.value}
                  onClick={() => setGender(option.value)}
                  className={`rounded-xl border py-2.5 text-sm font-medium transition ${
                    gender === option.value
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-brand-300"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-start gap-2 text-sm text-slate-500 cursor-pointer">
            <input
              type="checkbox"
              checked={accepted}
              onChange={() => setAccepted((a) => !a)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-400"
            />
            <span>
              J'accepte les{" "}
              <a href="#" className="text-brand-600 font-medium hover:underline">
                Conditions d'utilisation
              </a>{" "}
              et la{" "}
              <a href="#" className="text-brand-600 font-medium hover:underline">
                Politique de confidentialité
              </a>
            </span>
          </label>

          {error && <p className="text-sm text-rose-500">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="cl-btn-primary w-full py-3"
          >
            {submitting ? "Création..." : "Créer mon compte"}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>

          <p className="text-center text-xs text-slate-400">
            Aucun code de vérification : votre compte est prêt dès l'inscription.
          </p>
        </form>

        <p className="mt-8 text-center text-sm text-slate-500">
          Déjà un compte ?{" "}
          <Link to="/connexion" className="font-semibold text-brand-700 hover:underline">
            Se connecter
          </Link>
        </p>
    </AuthShell>
  );
}
