import { useState } from 'react';
import { FileText, LogOut, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { TERMS_DOCUMENTS, TERMS_LANGUAGES, type TermsLanguage } from '../utils/termsContent';

interface TermsReaderProps {
  language: TermsLanguage;
  onLanguageChange: (lang: TermsLanguage) => void;
  compact?: boolean;
}

export function TermsReader({ language, onLanguageChange, compact = false }: TermsReaderProps) {
  const doc = TERMS_DOCUMENTS[language];

  return (
    <div className="space-y-3.5">
      {/* Trilingual Language Switcher */}
      <div
        className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0D0D10] border border-white/[0.08]"
        role="tablist"
        aria-label="Terms language"
      >
        {TERMS_LANGUAGES.map((lang) => {
          const active = language === lang;
          return (
            <button
              key={lang}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onLanguageChange(lang)}
              className={`btn-luxury min-h-[36px] px-2 rounded-lg text-xs font-semibold transition-colors ${
                active ? 'bg-[#E5B869] text-[#09090B]' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {TERMS_DOCUMENTS[lang].tabLabel}
            </button>
          );
        })}
      </div>

      {/* Terms Body */}
      <div
        className={`rounded-2xl bg-[#0D0D10] border border-white/[0.07] p-4 space-y-3.5 ${
          compact ? 'max-h-[250px] overflow-y-auto mobile-scroll' : ''
        }`}
      >
        <div className="flex items-start gap-2.5 pb-2.5 border-b border-white/[0.07]">
          <FileText className="h-4 w-4 text-[#E5B869] shrink-0 mt-0.5" aria-hidden="true" />
          <h3 className="font-display text-sm font-bold text-white leading-snug">{doc.title}</h3>
        </div>

        <div className="space-y-3">
          {doc.sections.map((sec) => (
            <div key={sec.heading} className="space-y-1">
              <h4 className="text-xs font-semibold text-[#E5B869]">{sec.heading}</h4>
              <p className="text-xs text-zinc-300 leading-relaxed">{sec.body}</p>
              {sec.bullets && (
                <ul className="space-y-1.5 pt-1 pl-3.5 list-disc text-xs text-zinc-400 leading-relaxed marker:text-[#E5B869]">
                  {sec.bullets.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>

        <p className="pt-2.5 border-t border-white/[0.07] text-xs font-medium text-zinc-200 leading-relaxed">
          {doc.closing}
        </p>
      </div>
    </div>
  );
}

interface AboutTermsSheetProps {
  open: boolean;
  onClose: () => void;
}

export function AboutTermsSheet({ open, onClose }: AboutTermsSheetProps) {
  const [lang, setLang] = useState<TermsLanguage>('en');

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center animate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="About WorkLK and Terms of Use"
    >
      <div className="w-full max-h-[92%] bg-[#111114] border-t border-white/[0.1] rounded-t-[28px] flex flex-col overflow-hidden animate-sheet-up">
        <div className="shrink-0 px-5 pt-4 pb-3 border-b border-white/[0.07] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-[#E5B869]/12 border border-[#E5B869]/30 flex items-center justify-center text-[#E5B869] shrink-0">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-white truncate">
                About &amp; Terms
              </h2>
              <p className="text-[11px] text-zinc-400">WorkLK · Sri Lanka</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close About and Terms"
            className="btn-luxury h-9 w-9 rounded-xl bg-[#1A1A1F] hover:bg-[#24242B] flex items-center justify-center text-zinc-300 shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto mobile-scroll px-5 py-5 space-y-5">
          {/* About WorkLK Card */}
          <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-4 space-y-2">
            <p className="text-xs font-semibold text-[#E5B869]">About WorkLK</p>
            <p className="text-xs text-zinc-300 leading-relaxed">
              WorkLK connects customers across all 25 districts of Sri Lanka directly with
              ID-verified independent workers — including personal drivers, electricians, plumbers,
              AC &amp; appliance technicians, carpenters, cleaners, and gardeners. WorkLK acts
              strictly as a connection platform: all job arrangements, document checks, and LKR
              payments take place directly between Customer and Worker.
            </p>
            <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-zinc-500">
              <span>Coverage</span>
              <span className="text-zinc-300 font-medium">8 Categories · All 25 Districts</span>
            </div>
          </div>

          {/* Full Trilingual Terms */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
              <ShieldAlert className="h-3.5 w-3.5 text-[#E5B869]" aria-hidden="true" />
              <span>Legal Terms &amp; Limitation of Liability</span>
            </div>
            <TermsReader language={lang} onLanguageChange={setLang} />
          </div>
        </div>

        <div className="shrink-0 p-4 border-t border-white/[0.08] bg-[#111114]">
          <button
            type="button"
            onClick={onClose}
            className="btn-luxury w-full min-h-[46px] rounded-xl bg-[#1A1A20] hover:bg-[#24242C] border border-white/[0.08] text-xs font-semibold text-white"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

interface ConfirmLogoutModalProps {
  open: boolean;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmLogoutModal({
  open,
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmLogoutModalProps) {
  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-5 animate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Confirm log out"
    >
      <div className="w-full max-w-[330px] rounded-3xl bg-[#141417] border border-white/[0.1] p-6 space-y-5 shadow-[0_24px_60px_rgba(0,0,0,0.75)] animate-sheet-up">
        <div className="text-center space-y-2.5">
          <div className="h-12 w-12 mx-auto rounded-2xl bg-rose-500/12 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-bold text-white">Log Out of WorkLK?</h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Are you sure you want to sign out? You can sign back in anytime with your Google
            account.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="btn-luxury min-h-[46px] rounded-xl bg-[#1D1D23] hover:bg-[#272730] border border-white/[0.08] text-xs font-semibold text-zinc-200 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="btn-luxury min-h-[46px] rounded-xl bg-rose-500 hover:bg-rose-400 text-xs font-bold text-white disabled:opacity-60"
          >
            {busy ? 'Signing out...' : 'Yes, Log Out'}
          </button>
        </div>
      </div>
    </div>
  );
}
