import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useEmblaCarousel from 'embla-carousel-react';
import { motion, useScroll, useSpring } from 'framer-motion';
import './HowItWorksPage.css';

/* ------------------------------------------------------------------ */
/*  Task definitions                                                   */
/* ------------------------------------------------------------------ */

type TaskKey = 'lid-mms' | 'lid-whisper' | 'voice-clone';

interface Stage {
  n: number;
  title: string;
  description: string;
  tags: string[];
  model: string;
  time: string;
  viz: 'wave' | 'ring' | 'matrix' | 'bars' | 'scan' | 'clone';
}

interface Task {
  key: TaskKey;
  kicker: string;
  title: string;
  model: string;
  summary: string;
  stages: Stage[];
}

const TASKS: Task[] = [
  {
    key: 'lid-mms',
    kicker: 'Task 01 · Identify',
    title: 'Language ID — MMS-LID',
    model: 'facebook/mms-lid-1024',
    summary:
      'Meta\u2019s 1024-language classifier. The audio is padded or truncated to a fixed 10-second window, then a single forward pass returns the top-5 languages with confidences.',
    stages: [
      {
        n: 1,
        title: 'Normalise the clip',
        description:
          'Audio is loaded at 16 kHz mono and reshaped to exactly 10 seconds — shorter clips are zero-padded, longer clips are truncated. MMS-LID-1024 has a fixed input shape, so this step is mandatory.',
        tags: ['16 kHz', '10 s window', 'Zero-pad / trim'],
        model: 'preprocess',
        time: '~10 ms',
        viz: 'wave',
      },
      {
        n: 2,
        title: 'Feature extractor',
        description:
          'The Wav2Vec2 feature extractor converts the raw waveform into the same normalised float tensor the model was trained on. No MFCC, no hand-crafted features — the model learns its own.',
        tags: ['Wav2Vec2 frontend', 'Normalised floats'],
        model: 'AutoFeatureExtractor',
        time: '~20 ms',
        viz: 'scan',
      },
      {
        n: 3,
        title: 'Forward pass',
        description:
          'The 1024-way classifier produces one logit per language. Softmax turns the logits into probabilities. The top-5 are returned, along with their confidences, so the UI can show how the belief was distributed.',
        tags: ['Softmax', 'Top-5', 'Confidence'],
        model: 'mms-lid-1024',
        time: '~0.8 s',
        viz: 'matrix',
      },
      {
        n: 4,
        title: 'Human confirm',
        description:
          'The top guess is pre-selected. The annotator confirms it or corrects it. The AI guess and the final label are both recorded, so you can measure top-1 accuracy over time.',
        tags: ['Confirm / correct', 'Correction logged'],
        model: '—',
        time: '~human',
        viz: 'ring',
      },
    ],
  },
  {
    key: 'lid-whisper',
    kicker: 'Task 02 · Identify',
    title: 'Language ID — Whisper',
    model: 'openai/whisper-large-v3-turbo',
    summary:
      'Whisper has its own language-detection head. It runs as the first step of every transcription call. Useful as a cross-check against MMS-LID, especially for code-mixed speech.',
    stages: [
      {
        n: 1,
        title: 'Encode audio',
        description:
          'Whisper converts the audio to a log-Mel spectrogram and passes it through its encoder. Unlike MMS-LID, it accepts variable-length audio up to 30 seconds per window, so long clips are chunked.',
        tags: ['Log-Mel', 'Encoder', '30 s window'],
        model: 'Whisper encoder',
        time: '~1.2 s',
        viz: 'wave',
      },
      {
        n: 2,
        title: 'Language token',
        description:
          'The decoder starts with a special <|lang|> token. Whisper scores every language token in its vocabulary and picks the highest. This is a single-token classification, not a separate model.',
        tags: ['<|lang|> token', 'Decoder head'],
        model: 'Whisper decoder',
        time: '~120 ms',
        viz: 'matrix',
      },
      {
        n: 3,
        title: 'Compare with MMS-LID',
        description:
          'Whisper\u2019s guess is shown next to MMS-LID\u2019s. When the two models agree, confidence is high. When they disagree (common with Hinglish), the annotator is prompted to confirm.',
        tags: ['Cross-check', 'Agreement score'],
        model: 'UI layer',
        time: '—',
        viz: 'bars',
      },
      {
        n: 4,
        title: 'Confirm',
        description:
          'As with MMS-LID, the final label is the annotator\u2019s. The two model guesses are kept alongside the human label, giving you a small ensemble for free.',
        tags: ['Ensemble', 'Logged'],
        model: '—',
        time: '~human',
        viz: 'ring',
      },
    ],
  },
  {
    key: 'voice-clone',
    kicker: 'Task 03 · Clone',
    title: 'Voice Cloning',
    model: 'model — to be decided',
    summary:
      'Enrol a speaker, verify consent, extract a speaker embedding, then synthesise. The exact model is not chosen yet — the stage structure below is what every cloning pipeline shares, so the UI will not change when the model does.',
    stages: [
      {
        n: 1,
        title: 'Enrol speaker',
        description:
          'Collect 30–60 seconds of clean speech from one speaker, split into short clips. The goal is coverage of phonemes, not duration — a monotone read of a legal document is worse than two minutes of natural conversation.',
        tags: ['30–60 s', 'Clean audio', 'Single speaker'],
        model: 'preprocess',
        time: '~human',
        viz: 'wave',
      },
      {
        n: 2,
        title: 'Verify consent',
        description:
          'Every voice in a cloning dataset needs a consent record. The UI captures the speaker\u2019s name, date, and the exact text of the consent, and stores it with the embedding. This is not optional — it is the difference between a dataset and a liability.',
        tags: ['Consent', 'Speaker name', 'Timestamp'],
        model: 'UI + DB',
        time: '~human',
        viz: 'ring',
      },
      {
        n: 3,
        title: 'Extract embedding',
        description:
          'A speaker-encoder turns the enrolled clips into a single fixed-length vector that represents the voice. This is the only artefact that the synthesis model needs — the raw audio can be deleted afterwards if your privacy policy requires it.',
        tags: ['Speaker encoder', 'Fixed vector', 'Deletable audio'],
        model: 'encoder — TBD',
        time: '~1 s',
        viz: 'matrix',
      },
      {
        n: 4,
        title: 'Synthesise',
        description:
          'Given the embedding and a text prompt, the synthesis model renders speech in the target voice. The exact model is still open; the UI exposes a generic "render" action so any model can be plugged in later.',
        tags: ['Text → speech', 'Target voice', 'Render'],
        model: 'vocoder — TBD',
        time: '~3–6 s',
        viz: 'clone',
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/*  Inline SVG illustrations — one per stage viz                       */
/* ------------------------------------------------------------------ */

function VizWave({ active }: { active: boolean }) {
  const bars = 28;
  return (
    <div className="hiw-viz">
      <svg viewBox="0 0 200 140" role="img" aria-hidden="true">
        {Array.from({ length: bars }).map((_, i) => {
          const x = 8 + i * 6.6;
          const baseH = 24 + ((i * 37) % 56);
          return (
            <rect
              key={i}
              className="hiw-bar"
              x={x}
              y={70 - baseH / 2}
              width={4}
              height={baseH}
              rx={2}
              style={{
                animationDelay: `${(i % 6) * 0.12}s`,
                animationPlayState: active ? 'running' : 'paused',
              }}
            />
          );
        })}
      </svg>
    </div>
  );
}

function VizRing({ active }: { active: boolean }) {
  return (
    <div className="hiw-viz">
      <svg viewBox="0 0 200 140" role="img" aria-hidden="true">
        <circle cx="100" cy="70" r="50" fill="none" stroke="#d9d2c6" strokeWidth="1" />
        <circle cx="100" cy="70" r="36" fill="none" stroke="#d9d2c6" strokeWidth="1" strokeDasharray="3 4" />
        <circle
          className="hiw-ring-draw"
          cx="100"
          cy="70"
          r="50"
          style={{ animationPlayState: active ? 'running' : 'paused' }}
        />
        <circle cx="100" cy="20" r="5" fill="#0e0e0e" />
        <circle cx="150" cy="70" r="5" fill="#ff3b1a" className="hiw-dot-pulse" style={{ animationPlayState: active ? 'running' : 'paused' }} />
        <circle cx="100" cy="120" r="5" fill="#0e0e0e" />
        <circle cx="50" cy="70" r="5" fill="#0e0e0e" />
      </svg>
    </div>
  );
}

function VizMatrix({ active }: { active: boolean }) {
  const cells = 5;
  return (
    <div className="hiw-viz">
      <svg viewBox="0 0 200 140" role="img" aria-hidden="true">
        {Array.from({ length: cells }).map((_, r) =>
          Array.from({ length: cells }).map((__, c) => {
            const on = (r + c) % 3 === 0;
            return (
              <rect
                key={`${r}-${c}`}
                x={30 + c * 28}
                y={20 + r * 20}
                width={22}
                height={14}
                rx={3}
                fill={on ? '#0e0e0e' : '#d9d2c6'}
                style={{
                  opacity: on ? 1 : 0.6,
                  transition: 'opacity 0.4s ease',
                  transitionDelay: active ? `${(r + c) * 0.04}s` : '0s',
                }}
              />
            );
          })
        )}
      </svg>
    </div>
  );
}

function VizBars({ active }: { active: boolean }) {
  const data = [70, 40, 22, 14, 9];
  return (
    <div className="hiw-viz">
      <svg viewBox="0 0 200 140" role="img" aria-hidden="true">
        {data.map((v, i) => (
          <rect
            key={i}
            x={30}
            y={14 + i * 22}
            width={v * 1.6}
            height={14}
            rx={4}
            fill={i === 0 ? '#ff3b1a' : '#0e0e0e'}
            style={{
              transformOrigin: '30px center',
              transform: active ? 'scaleX(1)' : 'scaleX(0.4)',
              opacity: i === 0 ? 1 : 0.55,
              transition: 'transform 0.6s cubic-bezier(.2,.7,.1,1)',
              transitionDelay: `${i * 0.06}s`,
            }}
          />
        ))}
      </svg>
    </div>
  );
}

function VizScan({ active }: { active: boolean }) {
  return (
    <div className="hiw-viz">
      <svg viewBox="0 0 200 140" role="img" aria-hidden="true">
        <rect x="24" y="18" width="152" height="104" rx="8" fill="none" stroke="#d9d2c6" />
        {Array.from({ length: 9 }).map((_, i) => (
          <line
            key={i}
            x1={30}
            x2={170}
            y1={30 + i * 11}
            y2={30 + i * 11}
            stroke="#0e0e0e"
            strokeWidth={i % 3 === 0 ? 2 : 1}
            opacity={i % 3 === 0 ? 0.9 : 0.4}
          />
        ))}
        <rect
          x="24"
          y="18"
          width="152"
          height="6"
          fill="#ff3b1a"
          style={{
            transform: active ? 'translateY(98px)' : 'translateY(0)',
            transition: 'transform 1.8s cubic-bezier(.2,.7,.1,1)',
          }}
        />
      </svg>
    </div>
  );
}

function VizClone({ active }: { active: boolean }) {
  return (
    <div className="hiw-viz">
      <svg viewBox="0 0 200 140" role="img" aria-hidden="true">
        <circle cx="70" cy="70" r="28" fill="none" stroke="#0e0e0e" strokeWidth="2" />
        <circle cx="130" cy="70" r="28" fill="none" stroke="#d9d2c6" strokeWidth="2" strokeDasharray="4 4" />
        <path d="M98 70 L102 70" stroke="#0e0e0e" strokeWidth="2" />
        <circle
          cx="130"
          cy="70"
          r="18"
          fill="#ff3b1a"
          className="hiw-dot-pulse"
          style={{
            animationPlayState: active ? 'running' : 'paused',
            transformBox: 'fill-box',
            transformOrigin: 'center',
          }}
        />
        <text x="70" y="75" textAnchor="middle" fontSize="9" fontFamily="Recursive, monospace" fill="#0e0e0e">
          source
        </text>
        <text x="130" y="75" textAnchor="middle" fontSize="9" fontFamily="Recursive, monospace" fill="#0e0e0e">
          target
        </text>
      </svg>
    </div>
  );
}

const VIZ: Record<Stage['viz'], React.FC<{ active: boolean }>> = {
  wave: VizWave,
  ring: VizRing,
  matrix: VizMatrix,
  bars: VizBars,
  scan: VizScan,
  clone: VizClone,
};

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function HowItWorksPage() {
  const navigate = useNavigate();

  const [taskIndex, setTaskIndex] = useState(0);
  const [activeStage, setActiveStage] = useState(0);

  const task = TASKS[taskIndex];

  /* --- Embla slider --- */
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    dragFree: false,
  });
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  useEffect(() => {
    if (!emblaApi) return;
    const update = () => {
      setCanPrev(emblaApi.canScrollPrev());
      setCanNext(emblaApi.canScrollNext());
    };
    update();
    emblaApi.on('select', update);
    emblaApi.on('reInit', update);
  }, [emblaApi]);

  const scrollPrev = () => emblaApi?.scrollPrev();
  const scrollNext = () => emblaApi?.scrollNext();

  // When the user changes task via the slider, scroll the selected slide into view
  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.scrollTo(taskIndex);
    setActiveStage(0);
    // scroll back to top of stages
    document.getElementById('hiw-stages')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [taskIndex, emblaApi]);

  /* --- Scroll progress bar --- */
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 20 });

  /* --- Active stage detection (scroll-driven zoom) --- */
  const stageRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const els = stageRefs.current.filter(Boolean) as HTMLDivElement[];
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        // choose the entry closest to the viewport centre
        const visible = entries.filter((e) => e.isIntersecting);
        if (!visible.length) return;
        const best = visible.reduce((a, b) =>
          Math.abs(b.boundingClientRect.top + b.boundingClientRect.height / 2 - window.innerHeight / 2) <
          Math.abs(a.boundingClientRect.top + a.boundingClientRect.height / 2 - window.innerHeight / 2)
            ? b
            : a
        );
        const idx = els.indexOf(best.target as HTMLDivElement);
        if (idx >= 0) setActiveStage(idx);
      },
      { rootMargin: '-30% 0px -30% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [task]);

  return (
    <div className="hiw-root">
      {/* Top bar */}
      <div className="hiw-topbar">
        <div className="hiw-topbar-inner">
          <div className="hiw-topbar-left">
            <button className="hiw-back" onClick={() => navigate('/')}>← Home</button>
            <h1 className="hiw-title">How it works</h1>
          </div>
          <span className="hiw-badge">3 tasks · {task.stages.length} stages</span>
        </div>
      </div>

      {/* Scroll progress */}
      <div className="hiw-progress">
        <motion.div className="hiw-progress-fill" style={{ scaleX: progress, transformOrigin: '0% 50%' }} />
      </div>

      <div className="hiw-container">
        {/* Hero */}
        <header className="hiw-hero">
          <p className="hiw-kicker">Three tasks, one design</p>
          <h2 className="hiw-hero-title">
            Pick a task. <span className="accent">Walk the stages.</span>
          </h2>
          <p className="hiw-hero-sub">
            Language identification with MMS-LID, language identification with Whisper, and
            voice cloning. Each task has its own pipeline. Scroll through a task to zoom
            into each stage.
          </p>
        </header>

        {/* Task slider */}
        <div className="hiw-slider-wrap">
          <div className="hiw-slider-viewport" ref={emblaRef}>
            <div className="hiw-slider-container">
              {TASKS.map((t, i) => (
                <div
                  key={t.key}
                  className={`hiw-slide${i === taskIndex ? ' is-selected' : ''}`}
                >
                  <button
                    className="hiw-slide-inner"
                    onClick={() => setTaskIndex(i)}
                    aria-pressed={i === taskIndex}
                  >
                    <span className="hiw-slide-kicker">{t.kicker}</span>
                    <h3 className="hiw-slide-title">{t.title}</h3>
                    <span className="hiw-slide-model">{t.model}</span>
                    <span className="hiw-slide-count">
                      {t.stages.length} stages · scroll to walk
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="hiw-slider-nav">
            <button className="hiw-nav-btn" onClick={scrollPrev} disabled={!canPrev} aria-label="Previous task">←</button>
            <button className="hiw-nav-btn" onClick={scrollNext} disabled={!canNext} aria-label="Next task">→</button>
          </div>
        </div>

        {/* Short summary of the selected task */}
        <p className="hiw-hero-sub" style={{ marginTop: 24 }}>
          {task.summary}
        </p>

        {/* Stage list */}
        <div className="hiw-stages" id="hiw-stages">
          {task.stages.map((s, i) => {
            const isActive = i === activeStage;
            const Viz = VIZ[s.viz];
            return (
              <motion.div
                key={`${task.key}-${s.n}`}
                ref={(el) => { stageRefs.current[i] = el; }}
                className={`hiw-stage${isActive ? ' is-active' : ''}`}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-10%' }}
                transition={{ duration: 0.5, delay: 0.05 }}
              >
                <div className="hiw-stage-index">
                  Stage
                  <span>{String(s.n).padStart(2, '0')}</span>
                </div>

                <div className="hiw-stage-body">
                  <h3 className="hiw-stage-title">{s.title}</h3>
                  <p className="hiw-stage-desc">{s.description}</p>
                  <div className="hiw-stage-tags">
                    {s.tags.map((t) => (
                      <span key={t} className="hiw-tag">{t}</span>
                    ))}
                  </div>
                  <p className="hiw-stage-meta">
                    <span>model: <b>{s.model}</b></span>
                    <span>·</span>
                    <span>time: <b>{s.time}</b></span>
                  </p>
                </div>

                <div className="hiw-stage-visual">
                  <Viz active={isActive} />
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* CTA */}
        <section className="hiw-cta">
          <h3 className="hiw-cta-title">Ready to run the pipeline on your own audio?</h3>
          <div className="hiw-cta-actions">
            <button className="hiw-btn" onClick={() => navigate('/annotate')}>
              Open annotation hub
            </button>
            <button
              className="hiw-btn hiw-btn--ghost"
              onClick={() => navigate('/annotate/speech-to-text')}
            >
              Try speech-to-text
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}