import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Cpu,
  GraduationCap,
  HeartHandshake,
  Mic,
  Send,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { ISL_DICTIONARY } from '../data/islDictionary';
import { DEFAULT_EMERGENCY_PHRASES } from '../data/emergencyPhrases';
import { getApiBaseUrl } from '../services/apiConfig';
import { speechService } from '../services/speechService';
import { useSettingsStore } from '../stores/useSettingsStore';
import { HeroCalibration } from '../components/animations/HeroCalibration';
import { SectionStaggerItem } from '../components/animations/SectionTransition';
import { useT } from '../i18n/translations';

const FLOATING_PARTICLES = [
  { top: '12%', left: '8%', size: 5, delay: '0s' },
  { top: '26%', left: '42%', size: 4, delay: '1.2s' },
  { top: '68%', left: '14%', size: 6, delay: '2.1s' },
  { top: '18%', left: '88%', size: 5, delay: '0.8s' },
  { top: '76%', left: '62%', size: 4, delay: '1.8s' },
  { top: '48%', left: '92%', size: 5, delay: '2.8s' },
];

export const LandingPage: React.FC = () => {
  const { t, lang } = useT();
  const { speech } = useSettingsStore();
  const [feedbackName, setFeedbackName] = useState('');
  const [feedbackSign, setFeedbackSign] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackConsented, setFeedbackConsented] = useState(true);
  const [feedbackStatus, setFeedbackStatus] = useState<string | null>(null);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [consentedCount, setConsentedCount] = useState<number | null>(null);

  const apiBase = getApiBaseUrl();

  useEffect(() => {
    fetch(`${apiBase}/api/feedback/stats`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.consented_feedback_count === 'number') {
          setConsentedCount(data.consented_feedback_count);
        }
      })
      .catch(() => {
        // Backend stats optional when running offline
      });
  }, [apiBase]);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackMessage.trim()) return;
    setSubmittingFeedback(true);
    setFeedbackStatus(null);
    try {
      const response = await fetch(`${apiBase}/api/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consented: feedbackConsented,
          recognized_tokens: feedbackSign.trim() ? [feedbackSign.trim().toUpperCase()] : ['GENERAL_FEEDBACK'],
          suggested_sentence: feedbackName.trim() || 'Community Contributor',
          corrected_sentence: feedbackMessage.trim(),
          language: 'en',
        }),
      });
      if (!response.ok) {
        throw new Error('Failed to submit feedback');
      }
      const data = await response.json();
      setFeedbackStatus(
        data.stored
          ? 'Thank you! Your consented ISL feedback was recorded.'
          : 'Received (not stored because consent was unchecked).'
      );
      setFeedbackMessage('');
      setFeedbackSign('');
      if (data.stored && typeof consentedCount === 'number') {
        setConsentedCount(consentedCount + 1);
      }
    } catch {
      setFeedbackStatus('Unable to reach the feedback server right now. Check that FastAPI is running on port 8000.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  return (
    <div className="space-y-12 pb-10">
      {/* 1. Hero Section - SignBridge AI */}
      <section className="relative overflow-hidden max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-6">
        {/* Animated Obsidian Gold Radial Background Aura + Floating Particles */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 w-[540px] h-[540px] rounded-full blur-3xl animate-hero-aura"
          style={{
            background:
              'radial-gradient(circle, rgba(214, 168, 79, 0.2) 0%, rgba(184, 137, 50, 0.1) 45%, transparent 72%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 right-8 w-[420px] h-[420px] rounded-full blur-3xl animate-hero-aura"
          style={{
            animationDelay: '3.5s',
            background: 'radial-gradient(circle, rgba(234, 217, 166, 0.16) 0%, transparent 70%)',
          }}
        />
        {FLOATING_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full bg-[#D6A84F]/70 animate-float-particle"
            style={{
              top: p.top,
              left: p.left,
              width: p.size,
              height: p.size,
              animationDelay: p.delay,
              boxShadow: '0 0 10px rgba(214, 168, 79, 0.6)',
            }}
          />
        ))}

        <HeroCalibration signCount={ISL_DICTIONARY.length} />
      </section>

      {/* Highlighted Emergency Block */}
      <SectionStaggerItem>
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.4 }}
          aria-label="Emergency Communication Highlight Block"
          className="max-w-7xl mx-auto px-4 sm:px-6"
        >
          <div className="rounded-3xl border-2 border-rose-500/75 bg-gradient-to-br from-rose-950/60 via-[#221116] to-amber-950/25 p-6 sm:p-7 space-y-5 shadow-[0_0_32px_rgba(244,63,94,0.22)]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/50 text-rose-200 text-[11px] font-bold uppercase tracking-wider">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  <span>{t.home.emergencyTag}</span>
                </span>
                <h2 className="text-2xl font-bold text-white">{t.home.emergencyTitle}</h2>
                <p className="text-xs sm:text-sm text-rose-100/85">
                  {t.home.emergencyDesc}
                </p>
              </div>
              <Link
                to="/emergency"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold shadow-[0_0_20px_rgba(225,29,72,0.4)] transition-all shrink-0"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>{t.home.emergencyBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {DEFAULT_EMERGENCY_PHRASES.map((phrase) => (
                <button
                  key={phrase.id}
                  type="button"
                  onClick={() =>
                    speechService.speak(phrase.text[lang] || phrase.text.en, lang, {
                      rate: speech.speechRate,
                      volume: speech.volume,
                      voiceURI: speech.selectedVoiceURI,
                      fallbackEnglishText: phrase.text.en,
                    })
                  }
                  className="flex items-center gap-2.5 p-3 rounded-2xl border border-rose-500/35 bg-black/40 hover:bg-rose-950/65 hover:border-rose-400 text-left transition-all"
                >
                  {phrase.emoji && (
                    <span aria-hidden="true" className="text-2xl leading-none shrink-0 select-none">
                      {phrase.emoji}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300">
                      {phrase.gloss}
                    </div>
                    <div className="text-xs font-semibold text-white truncate">
                      {phrase.text[lang] || phrase.text.en}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </motion.section>
      </SectionStaggerItem>

      {/* 2. Start ISL Translation */}
      <SectionStaggerItem>
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.4 }}
        className="max-w-7xl mx-auto px-4 sm:px-6"
      >
        <div className="glass-card rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
              {t.home.sec2Tag}
            </span>
            <h2 className="text-2xl font-bold text-[var(--text-primary)]">{t.home.sec2Title}</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              {t.home.sec2Desc}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/translate"
              className="btn-gold-primary inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold transition-all duration-300"
            >
              <Camera className="w-4 h-4" />
              {t.home.launchTranslator}
            </Link>
            <Link
              to="/calibration"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] text-sm font-medium transition-all duration-300"
            >
              {t.home.calibrateCamera}
            </Link>
          </div>
        </div>
      </motion.section>
      </SectionStaggerItem>

      {/* 3. ISL to Text & Speech + 4. Text & Speech to ISL */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        <div className="glass-card rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--accent-primary)]">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs uppercase tracking-wider text-[var(--accent-primary)] font-semibold">{t.home.sec3Tag}</span>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">{t.home.sec3Title}</h2>
            </div>
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {t.home.sec3Desc}
          </p>
          <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              Shows live confidence meter and explicit unknown-sign message below threshold
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              Recognizes facial non-manual markers alongside static &amp; dynamic ISL handshapes
            </li>
          </ul>
          <Link to="/translate" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline transition-colors">
            {t.home.sec3Open} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--accent-primary)]">
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs uppercase tracking-wider text-[var(--accent-primary)] font-semibold">{t.home.sec4Tag}</span>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">{t.home.sec4Title}</h2>
            </div>
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {t.home.sec4Desc}
          </p>
          <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              Never fabricates word-for-word English guesses; flags unsupported words honestly
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              Two-Way Split Workspace with 3D avatar &amp; inline Google Drive video playback
            </li>
          </ul>
          <Link to="/conversation" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline transition-colors">
            {t.home.sec4Open} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </motion.section>

      {/* 5. Learn Indian Sign Language + 6. ISL Dictionary */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        <div className="glass-card rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--accent-primary)]">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs uppercase tracking-wider text-[var(--accent-primary)] font-semibold">{t.home.sec5Tag}</span>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">{t.home.sec5Title}</h2>
            </div>
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {t.home.sec5Desc}
          </p>
          <Link
            to="/tutor"
            className="btn-gold-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300"
          >
            {t.home.sec5Btn} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--accent-primary)]">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs uppercase tracking-wider text-[var(--accent-primary)] font-semibold">{t.home.sec6Tag}</span>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">{t.home.sec6Title}</h2>
            </div>
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {t.home.sec6DescPrefix} {ISL_DICTIONARY.length} ISL &amp; @ISLRTC signs.
          </p>
          <Link
            to="/dictionary"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] text-sm font-semibold transition-all duration-300"
          >
            {t.home.sec6Btn} <ArrowRight className="w-4 h-4 text-[var(--accent-primary)]" />
          </Link>
        </div>
      </motion.section>

      {/* 7. How It Works */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4 }}
        className="max-w-7xl mx-auto px-4 sm:px-6"
      >
        <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <span className="text-xs uppercase tracking-wider text-[var(--accent-primary)] font-semibold">{t.home.sec7Tag}</span>
            <h2 className="text-2xl font-bold text-[var(--text-primary)]">{t.home.sec7Title}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {t.home.steps.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/85 p-4 space-y-2 transition-all duration-300 hover:border-[var(--accent-primary)]/60"
              >
                <span className="text-xs font-bold text-[var(--accent-primary)]">STEP {item.step}</span>
                <h3 className="text-lg leading-tight font-semibold text-[var(--text-primary)]">{item.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 8. About the Project */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4 }}
        className="max-w-7xl mx-auto px-4 sm:px-6"
      >
        <div className="glass-card rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
          <div className="space-y-3">
            <span className="text-xs uppercase tracking-wider text-[var(--accent-primary)] font-semibold">{t.home.sec8Tag}</span>
            <h2 className="text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
              <HeartHandshake className="w-6 h-6 text-[var(--accent-primary)]" />
              {t.home.sec8Title}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              SignBridge AI supports <strong className="text-[var(--text-primary)]">Indian Sign Language (ISL)</strong>{' '}
              exclusively through a curated A–Z Drive video library, ISLRTC dictionary clips,
              real-time MediaPipe recognition, and a 360° 3D signer.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/about" className="text-sm font-semibold text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1 transition-colors">
                {t.home.sec8Link} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/85 p-4 space-y-1.5">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              <h3 className="text-lg leading-tight font-semibold text-[var(--text-primary)]">{t.home.noFakeTitle}</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                {t.home.noFakeDesc}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/85 p-4 space-y-1.5">
              <Cpu className="w-5 h-5 text-[var(--accent-primary)]" />
              <h3 className="text-lg leading-tight font-semibold text-[var(--text-primary)]">{t.home.privacyTitle}</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                {t.home.privacyDesc}
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 9. Contact and Feedback */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4 }}
        className="max-w-7xl mx-auto px-4 sm:px-6"
      >
        <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs uppercase tracking-wider text-[var(--accent-primary)] font-semibold">
                {t.home.sec9Tag}
              </span>
              <h2 className="text-2xl font-bold text-[var(--text-primary)]">{t.home.sec9Title}</h2>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                {t.home.sec9Desc}
              </p>
            </div>
            {consentedCount !== null && (
              <span className="px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] text-xs text-[var(--text-primary)]">
                Community feedback entries saved: <strong>{consentedCount}</strong>
              </span>
            )}
          </div>

          <form onSubmit={handleFeedbackSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              value={feedbackName}
              onChange={(e) => setFeedbackName(e.target.value)}
              placeholder="Your name or organization (optional)"
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70"
            />
            <input
              type="text"
              value={feedbackSign}
              onChange={(e) => setFeedbackSign(e.target.value)}
              placeholder="ISL sign / context (e.g., THANK_YOU - Folder T)"
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70"
            />
            <textarea
              rows={3}
              value={feedbackMessage}
              onChange={(e) => setFeedbackMessage(e.target.value)}
              placeholder="Describe the ISL sign correction, regional variation, or grammar feedback..."
              required
              className="md:col-span-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70"
            />
            <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-4">
              <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={feedbackConsented}
                  onChange={(e) => setFeedbackConsented(e.target.checked)}
                />
                <span>I consent to storing this text feedback to improve ISL accuracy</span>
              </label>

              <motion.button
                whileHover={{ y: -1, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={submittingFeedback}
                className="btn-gold-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl disabled:opacity-60 text-sm font-semibold transition-all duration-300"
              >
                <Send className="w-4 h-4" />
                {submittingFeedback ? t.home.submitting : t.home.submitFeedback}
              </motion.button>
            </div>
            {feedbackStatus && (
              <p className="md:col-span-2 text-xs text-[var(--text-primary)] bg-[var(--bg-secondary)] border border-[var(--accent-primary)]/40 rounded-xl px-3.5 py-2">
                {feedbackStatus}
              </p>
            )}
          </form>
        </div>
      </motion.section>
    </div>
  );
};
