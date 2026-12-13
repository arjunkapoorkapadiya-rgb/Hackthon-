import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Music,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';

interface MentalHealthSupportCard {
  id: string;
  feelingLabel: string;
  shortTitle: string;
  comfortMessage: string;
  gentleAction: string;
}

const MENTAL_HEALTH_CARDS: MentalHealthSupportCard[] = [
  {
    id: 'scanxiety',
    feelingLabel: 'Waiting for scan or biopsy results',
    shortTitle: 'You do not have to carry tomorrow’s worries today.',
    comfortMessage:
      'Waiting for results ("scanxiety") is often the hardest part of the process. Taking one slow breath at a time helps calm your nervous system while your care team reviews the full picture.',
    gentleAction:
      'Step away from medical search tabs for 15 minutes, drink a glass of water, and take 3 slow breaths with the circle.',
  },
  {
    id: 'night-fear',
    feelingLabel: 'Feeling anxious or awake late at night',
    shortTitle: 'Everything feels heavier in the quiet hours of the night.',
    comfortMessage:
      'You are not alone. Writing down the one question looping in your mind lets you set it aside until morning so your care team can walk through it with you.',
    gentleAction:
      'Turn on the 432Hz Warm Singing Bowl soundscape, lower screen brightness, and let your shoulders drop away from your ears.',
  },
  {
    id: 'chemo-fatigue',
    feelingLabel: 'Feeling exhausted or guilty for resting',
    shortTitle: 'Resting is not falling behind—rest is part of recovery.',
    comfortMessage:
      'Deep fatigue during treatment reflects how hard your healthy cells are working to repair. Give yourself full permission to pause without guilt.',
    gentleAction:
      'Ask a trusted friend or family member to handle one small errand today so you can take an uninterrupted rest.',
  },
  {
    id: 'caregiver-heart',
    feelingLabel: 'I am a caregiver feeling overwhelmed',
    shortTitle: 'Your steady presence matters far more than perfection.',
    comfortMessage:
      'You do not need to memorize every medical term to be a supportive caregiver. Sitting beside your loved one and taking notes one step at a time is enough.',
    gentleAction:
      'Use the 1-Page Doctor Visit Sheet on the Understand Report workspace so you do not have to hold every detail in memory.',
  },
];

interface CalmBreathePageProps {
  onNavigateHome: () => void;
  onNavigateReport: () => void;
  isSpeaking: boolean;
  onToggleSpeak: (text: string) => void;
}

export default function CalmBreathePage({
  onNavigateHome,
  onNavigateReport,
  isSpeaking,
  onToggleSpeak,
}: CalmBreathePageProps) {
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale'>('Inhale');
  const [breathCueSpoken, setBreathCueSpoken] = useState(false);
  const [ambientSoundMode, setAmbientSoundMode] = useState<'off' | 'bowl' | 'rain'>('off');
  const [selectedMentalCardId, setSelectedMentalCardId] = useState<string>(
    MENTAL_HEALTH_CARDS[0].id
  );

  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioNodesRef = useRef<{ stop: () => void } | null>(null);

  const activeMentalCard =
    MENTAL_HEALTH_CARDS.find((c) => c.id === selectedMentalCardId) ||
    MENTAL_HEALTH_CARDS[0];

  // 4-second breathing cycle
  useEffect(() => {
    const phases: ('Inhale' | 'Hold' | 'Exhale')[] = ['Inhale', 'Hold', 'Exhale'];
    let idx = 0;
    const timer = window.setInterval(() => {
      idx = (idx + 1) % phases.length;
      setBreathPhase(phases[idx]);
    }, 4000);
    return () => window.clearInterval(timer);
  }, []);

  // Optional gentle spoken breath cues
  useEffect(() => {
    if (!breathCueSpoken) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const cueMap = {
      Inhale: 'Breathe in slowly',
      Hold: 'Hold gently',
      Exhale: 'Let it go',
    };
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(cueMap[breathPhase]);
      u.rate = 0.85;
      u.pitch = 0.95;
      u.volume = 0.85;
      window.speechSynthesis.speak(u);
    } catch {
      // ignore speech synthesis restrictions
    }
  }, [breathPhase, breathCueSpoken]);

  const stopAmbientAudio = () => {
    if (audioNodesRef.current) {
      try {
        audioNodesRef.current.stop();
      } catch {
        // ignore audio stop errors
      }
      audioNodesRef.current = null;
    }
    setAmbientSoundMode('off');
  };

  useEffect(() => {
    return () => {
      if (audioNodesRef.current) {
        try {
          audioNodesRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const toggleAmbientSound = (mode: 'bowl' | 'rain') => {
    if (ambientSoundMode === mode) {
      stopAmbientAudio();
      return;
    }
    stopAmbientAudio();
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current || new AudioCtx();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      if (mode === 'bowl') {
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.001, ctx.currentTime);
        master.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 1.5);
        master.connect(ctx.destination);

        const freqs = [216, 432, 648];
        const oscs = freqs.map((f, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, ctx.currentTime);
          g.gain.setValueAtTime(i === 1 ? 0.5 : 0.25, ctx.currentTime);
          osc.connect(g);
          g.connect(master);
          osc.start();
          return osc;
        });

        audioNodesRef.current = {
          stop: () => {
            master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
            window.setTimeout(() => {
              oscs.forEach((o) => {
                try {
                  o.stop();
                } catch {
                  // ignore
                }
              });
            }, 450);
          },
        };
      } else {
        const bufferSize = ctx.sampleRate * 2;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let b0 = 0,
          b1 = 0,
          b2 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99765 * b0 + white * 0.099046;
          b1 = 0.963 * b1 + white * 0.2965164;
          b2 = 0.57 * b2 + white * 1.0526913;
          output[i] = (b0 + b1 + b2 + white * 0.1848) * 0.04;
        }
        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(620, ctx.currentTime);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 1.2);

        whiteNoise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        whiteNoise.start();

        audioNodesRef.current = {
          stop: () => {
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
            window.setTimeout(() => {
              try {
                whiteNoise.stop();
              } catch {
                // ignore
              }
            }, 400);
          },
        };
      }

      setAmbientSoundMode(mode);
    } catch {
      setAmbientSoundMode('off');
    }
  };

  return (
    <main
      id="main-content"
      className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-12 py-8 space-y-8"
    >
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DCDAD0] pb-5">
        <div className="space-y-1.5 max-w-xl">
          <button
            type="button"
            onClick={onNavigateHome}
            className="text-xs font-semibold text-[#4D5361] hover:text-[#111318] flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Home</span>
          </button>
          <h1 className="text-3xl font-extrabold text-[#111318] tracking-tight">
            Calm &amp; Breathe
          </h1>
          <p className="text-sm text-[#4D5361]">
            Pause for a slow breath, gentle audio, and grounding support.
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateReport}
          className="cura-btn-primary px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <span>Decode Report</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </section>

      {/* Main Split Sanctuary Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Breathing Circle & Web Audio Controls */}
        <div className="lg:col-span-5 rounded-2xl bg-[#102A22] text-white p-6 sm:p-8 flex flex-col justify-between gap-6 border border-emerald-950">
          <div className="space-y-1">
            <p className="text-[11px] font-mono-data uppercase tracking-widest text-emerald-300">
              Guided 4-Second Paced Breathing
            </p>
            <h2 className="text-xl font-display font-bold text-white">
              Follow the rhythm with your breath
            </h2>
          </div>

          <div className="flex flex-col items-center justify-center py-6">
            <div
              aria-live="polite"
              className={`w-44 h-44 rounded-full flex flex-col items-center justify-center transition-all duration-[3600ms] ease-in-out border-2 ${
                breathPhase === 'Inhale'
                  ? 'scale-110 bg-emerald-400/20 border-emerald-300'
                  : breathPhase === 'Hold'
                  ? 'scale-110 bg-teal-400/20 border-teal-200'
                  : 'scale-90 bg-white/5 border-emerald-500/40'
              }`}
            >
              <Wind className="w-6 h-6 text-emerald-200 mb-1.5" aria-hidden="true" />
              <span className="text-2xl font-display font-extrabold tracking-tight text-white">
                {breathPhase}
              </span>
              <span className="text-xs text-emerald-200/80 mt-0.5">4 seconds</span>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/10">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
              Ambient Soundscape (Generated Locally in Browser)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => toggleAmbientSound('bowl')}
                className={`px-3.5 py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  ambientSoundMode === 'bowl'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-white/10 hover:bg-white/15 text-white border border-white/15'
                }`}
              >
                <Music className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{ambientSoundMode === 'bowl' ? 'Stop 432Hz Bowl' : '432Hz Singing Bowl'}</span>
              </button>
              <button
                type="button"
                onClick={() => toggleAmbientSound('rain')}
                className={`px-3.5 py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  ambientSoundMode === 'rain'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-white/10 hover:bg-white/15 text-white border border-white/15'
                }`}
              >
                <Music className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{ambientSoundMode === 'rain' ? 'Stop Soft Rain' : 'Soft Rain Ambience'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setBreathCueSpoken((prev) => !prev)}
              className={`w-full px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer border transition-colors ${
                breathCueSpoken
                  ? 'bg-white text-slate-950 border-white'
                  : 'bg-transparent text-emerald-100 border-white/20 hover:bg-white/10'
              }`}
            >
              {breathCueSpoken ? (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {breathCueSpoken ? 'Mute Spoken Breath Cues' : 'Enable Gentle Spoken Breath Cues'}
              </span>
            </button>
          </div>
        </div>

        {/* Right: Emotional Grounding & Support Cards */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F5132]">
                What feels heaviest right now?
              </p>
              <p className="text-xs text-slate-500">
                Choose the situation closest to how you feel right now for a short grounding note.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {MENTAL_HEALTH_CARDS.map((card) => {
                const selected = card.id === activeMentalCard.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setSelectedMentalCardId(card.id)}
                    className={`text-left p-3.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                      selected
                        ? 'bg-emerald-50/70 border-[#0F5132] text-[#0F5132]'
                        : 'bg-[#FAF9F6] border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {card.feelingLabel}
                  </button>
                );
              })}
            </div>

            <article className="rounded-xl bg-[#FAF9F6] border border-slate-200 p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-[#0F5132]">
                  <Heart className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    Grounding Reminder
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onToggleSpeak(
                      `${activeMentalCard.shortTitle}. ${activeMentalCard.comfortMessage} ${activeMentalCard.gentleAction}`
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#0F5132] text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  {isSpeaking ? (
                    <VolumeX className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
                  )}
                  <span>{isSpeaking ? 'Stop Audio' : 'Read Softly'}</span>
                </button>
              </div>

              <h3 className="text-xl font-display font-extrabold text-slate-950 leading-snug">
                {activeMentalCard.shortTitle}
              </h3>

              <p className="text-sm text-slate-700 leading-relaxed max-w-prose">
                {activeMentalCard.comfortMessage}
              </p>

              <div className="rounded-lg bg-white border border-emerald-200 p-4 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F5132]">
                  One Gentle Step Right Now
                </p>
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                  {activeMentalCard.gentleAction}
                </p>
              </div>
            </article>
          </div>

          <div className="pt-4 border-t border-slate-100 text-xs text-slate-500">
            If you are experiencing an emotional crisis or urgent medical symptoms, please reach out
            to your oncology social worker, care team triage line, or local emergency/crisis support
            (988 in the US/Canada).
          </div>
        </div>
      </section>
    </main>
  );
}
