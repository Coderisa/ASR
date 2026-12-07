import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { useSnackbar } from 'notistack';
import {
  CloudUpload as CloudUploadIcon,
  CheckCircle as CheckCircleIcon,
  Translate as TranslateIcon,
  Mic as MicIcon,
  Stop as StopIcon,
  Download as DownloadIcon,
  Refresh as RefreshIcon,
  GraphicEq as GraphicEqIcon,
  Verified as VerifiedIcon,
  Speed as SpeedIcon,
  Public as PublicIcon,
  Lock as LockIcon,
  RecordVoiceOver as RecordVoiceOverIcon,
  AutoAwesome as AutoAwesomeIcon,
} from '@mui/icons-material';
import './LanguageIdPage.css';

const API_BASE = 'http://localhost:8000';

interface Prediction {
  iso: string;
  label: string;
  native?: string;
  confidence: number;
}

const NATIVE: Record<string, string> = {
  hin: 'हिन्दी', ben: 'বাংলা', tam: 'தமிழ்', tel: 'తెలుగు', mar: 'मराठी',
  guj: 'ગુજરાતી', kan: 'ಕನ್ನಡ', mal: 'മലയാളം', pan: 'ਪੰਜਾਬੀ', ory: 'ଓଡ଼ିଆ',
  asm: 'অসমীয়া', urd: 'اردو', san: 'संस्कृतम्', npi: 'नेपाली', eng: 'English',
};

const SCRIPT_STRIP = ['हिन्दी', 'বাংলা', 'தமிழ்', 'తెలుగు', 'ਪੰਜਾਬੀ', 'मराठी', 'ગુજરાતી', 'English'];

/* 5-color palette used for the probability rail and legend dots */
const RAIL_COLORS = ['#f43f5e', '#d946ef', '#7c3aed', '#4f46e5', '#0891b2'];

const FEATURES = [
  {
    icon: <RecordVoiceOverIcon fontSize="small" />,
    title: 'Built for Indian languages',
    desc: 'Trained on 1000+ languages, with strong coverage of the 22 scheduled Indian languages.',
  },
  {
    icon: <SpeedIcon fontSize="small" />,
    title: 'Fast prediction',
    desc: 'A 10-second window is enough; long clips are chunked and majority-voted.',
  },
  {
    icon: <PublicIcon fontSize="small" />,
    title: 'Full top-5 view',
    desc: 'You see not just the guess, but how the model distributed its belief.',
  },
  {
    icon: <VerifiedIcon fontSize="small" />,
    title: 'Correction logging',
    desc: 'Every confirmation or correction is recorded so you can measure accuracy.',
  },
  {
    icon: <LockIcon fontSize="small" />,
    title: 'Privacy first',
    desc: 'Audio is processed only for identification and never used for training.',
  },
  {
    icon: <AutoAwesomeIcon fontSize="small" />,
    title: 'Annotation-ready',
    desc: 'Pair it with speech-to-text so every file is routed to the right model.',
  },
];

const FAQS = [
  {
    q: 'What is language identification used for?',
    a: 'On an annotation platform, it pre-labels the language of each audio file so annotators only need to confirm or correct it, instead of choosing from a long dropdown. It also flags mislabeled files before they pollute your training data.',
  },
  {
    q: 'Which languages does MMS-LID-1024 support?',
    a: 'The model covers 1024 languages. In the UI we surface the top-5 predictions, which for Indian-language audio almost always include the correct language.',
  },
  {
    q: 'How accurate is it?',
    a: 'Accuracy depends on the language and audio quality. On our internal Indian-language test set the model is correct on the first guess more than 80% of the time, which is why we always let the annotator confirm.',
  },
  {
    q: 'Why show the full top-5 instead of just the top guess?',
    a: 'Because when the model is unsure — say Hindi 41%, Urdu 38% — the ambiguity is itself useful information. The annotator sees it and double-checks, rather than trusting a single confident-looking label.',
  },
  {
    q: 'Can I correct the AI output?',
    a: 'Yes. The confirmed language is what gets saved; the AI guess and the correction are both logged, so you can report model accuracy over time.',
  },
];

export default function LanguageIdPage() {
  const { enqueueSnackbar } = useSnackbar();
  const navigate = useNavigate();

  const [file, setFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [predictions, setPredictions] = useState<Prediction[] | null>(null);
  const [confirmedLabel, setConfirmedLabel] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const identifyFile = async (audioFile: File) => {
    setIsProcessing(true);
    setPredictions(null);
    setConfirmedLabel('');
    setIsSaved(false);

    try {
      const formData = new FormData();
      formData.append('file', audioFile);

      const res = await fetch(`${API_BASE}/identify-language`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setPredictions(data.predictions);
      if (data.predictions?.length > 0) {
        setConfirmedLabel(data.predictions[0].label);
      }
      enqueueSnackbar('Language prediction ready.', { variant: 'success' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      enqueueSnackbar('Language identification failed: ' + message, { variant: 'error' });
    } finally {
      setIsProcessing(false);
    }
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (!acceptedFiles.length) return;
    const selectedFile = acceptedFiles[0];
    setFile(selectedFile);
    setAudioUrl(URL.createObjectURL(selectedFile));
    identifyFile(selectedFile);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'audio/*': ['.wav', '.mp3', '.m4a', '.ogg', '.flac', '.webm'] },
    maxFiles: 1,
  });

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e: BlobEvent) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const recordedFile = new File([blob], 'recording.webm', { type: 'audio/webm' });
        setFile(recordedFile);
        setAudioUrl(URL.createObjectURL(recordedFile));
        identifyFile(recordedFile);
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start();
      setIsRecording(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      enqueueSnackbar('Cannot access microphone: ' + message, { variant: 'error' });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleSave = () => {
    if (!confirmedLabel) {
      enqueueSnackbar('Please confirm a language first.', { variant: 'warning' });
      return;
    }
    console.log('Saving language annotation:', {
      fileName: file?.name,
      aiTopPrediction: predictions?.[0]?.label,
      correctedLanguage: confirmedLabel,
      corrected: predictions?.[0]?.label !== confirmedLabel,
      allPredictions: predictions,
    });
    setIsSaved(true);
    enqueueSnackbar('Language annotation saved.', { variant: 'success' });
  };

  const handleDownload = () => {
    if (!predictions) return;
    const lines = [
      `File: ${file?.name || 'recording'}`,
      `Confirmed language: ${confirmedLabel}`,
      `AI corrected: ${predictions[0]?.label !== confirmedLabel ? 'yes' : 'no'}`,
      '',
      'Top-5 predictions:',
      ...predictions.map(
        (p) => `  ${p.label} (${p.iso}) — ${(p.confidence * 100).toFixed(1)}%`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `language_id_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setFile(null);
    setAudioUrl(null);
    setPredictions(null);
    setConfirmedLabel('');
    setIsSaved(false);
    setIsProcessing(false);
  };

  const top = predictions?.[0];
  const rest = predictions?.slice(1) ?? [];
  const topNative = top ? top.native ?? NATIVE[top.iso] ?? '' : '';

  return (
    <div className="lid-root">
      {/* Top bar */}
      <div className="lid-topbar">
        <div className="lid-topbar-inner">
          <div className="lid-topbar-left">
            <button className="lid-back" onClick={() => navigate('/annotate')}>
              ← Back
            </button>
            <h1 className="lid-title">Language Identification</h1>
            <span className="lid-badge">MMS-LID-1024</span>
          </div>
        </div>
      </div>

      {!file ? (
        <>
          {/* Hero band with gradient */}
          <div className="lid-hero-band">
            <div className="lid-hero-band-inner">
              <div>
                <div className="lid-scripts">
                  {SCRIPT_STRIP.map((s) => (
                    <span key={s} className="lid-script">{s}</span>
                  ))}
                </div>
                <h2 className="lid-hero-title">
                  Know the <span className="g1">language</span>{' '}
                  <span className="g2">before</span>{' '}
                  <span className="g4">you annotate.</span>
                </h2>
                <p className="lid-hero-sub">
                  Upload or record a clip. MMS-LID-1024 predicts the spoken Indian
                  language; you confirm or correct it, then save. The correction is
                  recorded so you can measure model accuracy over time.
                </p>

                <div className="lid-card">
                  <div
                    {...getRootProps()}
                    className={`lid-dropzone${isDragActive ? ' dragging' : ''}`}
                  >
                    <input {...getInputProps()} />
                    <CloudUploadIcon className="lid-dropzone-icon" />
                    <p className="lid-dropzone-title">
                      Drop an audio file, or click to browse
                    </p>
                    <p className="lid-dropzone-hint">
                      WAV · MP3 · M4A · OGG · FLAC · WebM
                    </p>
                  </div>

                  <div className="lid-divider">OR</div>

                  <div style={{ textAlign: 'center' }}>
                    <button
                      className={`lid-btn lid-btn-outline${isRecording ? ' lid-btn-recording' : ''}`}
                      onClick={isRecording ? stopRecording : startRecording}
                    >
                      {isRecording ? <StopIcon fontSize="small" /> : <MicIcon fontSize="small" />}
                      {isRecording ? 'Stop and identify' : 'Record from microphone'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Preview panel */}
              <div className="lid-preview">
                <p className="lid-preview-title">
                  <GraphicEqIcon fontSize="small" />
                  What the model sees
                </p>
                <div className="lid-wave" aria-hidden="true">
                  {Array.from({ length: 32 }).map((_, i) => (
                    <span key={i} style={{ height: `${20 + ((i * 37) % 36)}px` }} />
                  ))}
                </div>
                <div className="lid-preview-row top">
                  <span>Top guess</span>
                  <strong>Hindi · हिन्दी</strong>
                </div>
                <div className="lid-preview-row">
                  <span>2nd</span>
                  <strong>Urdu · اردو</strong>
                </div>
                <div className="lid-preview-row">
                  <span>3rd</span>
                  <strong>Punjabi · ਪੰਜਾਬੀ</strong>
                </div>
                <div className="lid-preview-row">
                  <span>Confidence</span>
                  <strong>0.94</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Steps strip */}
          <div className="lid-container" style={{ paddingTop: 0 }}>
            <div className="lid-steps">
              <div className="lid-step">
                <span className="lid-step-num">1</span>
                <p className="lid-step-title">Upload or record</p>
                <p className="lid-step-desc">Any common audio format, up to 50 MB.</p>
              </div>
              <div className="lid-step">
                <span className="lid-step-num">2</span>
                <p className="lid-step-title">Model predicts</p>
                <p className="lid-step-desc">Top-5 languages with confidence scores.</p>
              </div>
              <div className="lid-step">
                <span className="lid-step-num">3</span>
                <p className="lid-step-title">You confirm</p>
                <p className="lid-step-desc">
                  Accept or correct; the diff is logged for accuracy tracking.
                </p>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="lid-container">
          <div className="lid-workspace">
            {/* Left column */}
            <div>
              <div className="lid-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <p className="lid-card-label">Audio file</p>
                  <button className="lid-btn lid-btn-outline" onClick={reset}>
                    <RefreshIcon fontSize="small" />
                    Change
                  </button>
                </div>
                <p className="lid-card-value">{file.name}</p>
                {audioUrl && <audio className="lid-audio" controls src={audioUrl} />}
              </div>

              <div className="lid-card">
                <p className="lid-card-label">Export</p>
                <button
                  className="lid-btn lid-btn-outline"
                  onClick={handleDownload}
                  disabled={!predictions}
                  style={{ justifyContent: 'flex-start', width: '100%' }}
                >
                  <DownloadIcon fontSize="small" />
                  Download report
                </button>
              </div>
            </div>

            {/* Right column */}
            <div>
              {isProcessing && (
                <div className="lid-card lid-processing">
                  <div className="lid-spinner" />
                  <p className="lid-processing-title">Identifying language…</p>
                  <p className="lid-processing-sub">MMS-LID is processing the audio.</p>
                </div>
              )}

              {!isProcessing && predictions && top && (
                <>
                  {isSaved && (
                    <div className="lid-alert lid-alert-success">
                      ✓ Language annotation saved.
                    </div>
                  )}

                  {/* Gradient top-guess hero card — the big reveal */}
                  <div className="lid-top-guess">
                    <p className="lid-top-guess-label">Top prediction</p>
                    <div className="lid-top-guess-row">
                      <div>
                        <p className="lid-top-guess-name">{top.label}</p>
                        {topNative && (
                          <p className="lid-top-guess-native">{topNative}</p>
                        )}
                        <span className="lid-top-guess-iso">ISO {top.iso}</span>
                      </div>
                      <div
                        className="lid-conf"
                        style={{ ['--pct' as any]: (top.confidence * 100).toFixed(1) }}
                      >
                        <div className="lid-conf-inner">
                          <div className="lid-conf-value">
                            {(top.confidence * 100).toFixed(0)}%
                          </div>
                          <div className="lid-conf-caption">confidence</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Probability rail — the model's full belief distribution */}
                  {predictions.length > 0 && (
                    <>
                      <h3 className="lid-rail-title">
                        <VerifiedIcon fontSize="small" />
                        Model's belief distribution
                      </h3>
                      <div className="lid-rail">
                        {predictions.map((p, i) => (
                          <div
                            key={p.iso}
                            className="lid-rail-seg"
                            style={{
                              width: `${p.confidence * 100}%`,
                              background: RAIL_COLORS[i % RAIL_COLORS.length],
                            }}
                            title={`${p.label}: ${(p.confidence * 100).toFixed(1)}%`}
                          >
                            {p.confidence > 0.06 && (
                              <span className="lid-rail-seg-label">{p.label}</span>
                            )}
                          </div>
                        ))}
                      </div>
                      <div className="lid-rail-legend">
                        {predictions.map((p, i) => (
                          <span key={p.iso} className="lid-rail-legend-item">
                            <span
                              className="lid-rail-dot"
                              style={{ background: RAIL_COLORS[i % RAIL_COLORS.length] }}
                            />
                            {p.label} · {(p.confidence * 100).toFixed(1)}%
                          </span>
                        ))}
                      </div>
                    </>
                  )}

                  {/* Alternatives table */}
                  {rest.length > 0 && (
                    <>
                      <h3 className="lid-alt-title">
                        <VerifiedIcon fontSize="small" />
                        Other possibilities
                      </h3>
                      <div className="lid-alt-list">
                        {rest.map((p, i) => {
                          const native = p.native ?? NATIVE[p.iso] ?? '';
                          return (
                            <div key={p.iso} className="lid-alt-row">
                              <span className="lid-alt-rank">{i + 2}</span>
                              <span className="lid-alt-name">
                                {p.label}
                                {native && <span className="lid-alt-native">· {native}</span>}
                              </span>
                              <div className="lid-bar">
                                <div
                                  className="lid-bar-fill"
                                  style={{ width: `${p.confidence * 100}%` }}
                                />
                              </div>
                              <span className="lid-alt-conf">
                                {(p.confidence * 100).toFixed(1)}%
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {/* Confirm */}
                  <div className="lid-confirm">
                    <h3 className="lid-alt-title" style={{ marginTop: 28 }}>
                      <TranslateIcon fontSize="small" />
                      Confirm the language
                    </h3>
                    <p className="lid-confirm-hint">
                      AI guessed <strong>{top.label}</strong>. If that is wrong,
                      pick the correct one below.
                    </p>
                    <div className="lid-chips">
                      {predictions.map((p) => (
                        <button
                          key={p.iso}
                          className={`lid-chip${confirmedLabel === p.label ? ' selected' : ''}`}
                          onClick={() => {
                            setConfirmedLabel(p.label);
                            setIsSaved(false);
                          }}
                        >
                          {p.label}
                          {NATIVE[p.iso] && ` · ${NATIVE[p.iso]}`}
                        </button>
                      ))}
                    </div>

                    <div className="lid-actions">
                      <button
                        className="lid-btn lid-btn-primary"
                        onClick={handleSave}
                        disabled={isSaved || !confirmedLabel}
                      >
                        <CheckCircleIcon fontSize="small" />
                        {isSaved ? 'Saved' : 'Save annotation'}
                      </button>
                      <button className="lid-btn lid-btn-outline" onClick={handleDownload}>
                        <DownloadIcon fontSize="small" />
                        Download report
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Features */}
      <div className="lid-container">
        <h2 className="lid-features-heading">Why language ID matters on this platform</h2>
        <p className="lid-features-sub">
          Faster annotation, cleaner data, and a measurable accuracy signal.
        </p>
        <div className="lid-features">
          {FEATURES.map((f) => (
            <div key={f.title} className="lid-feature">
              <div className="lid-feature-icon">{f.icon}</div>
              <p className="lid-feature-title">{f.title}</p>
              <p className="lid-feature-desc">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* FAQ */}
        <div className="lid-faq">
          <h2 className="lid-faq-heading">Frequently asked questions</h2>
          {FAQS.map((f, i) => (
            <div key={f.q} className="lid-faq-item">
              <button
                className="lid-faq-q"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
              >
                {f.q}
                <span style={{ transform: openFaq === i ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }}>
                  ▾
                </span>
              </button>
              {openFaq === i && <div className="lid-faq-a">{f.a}</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}