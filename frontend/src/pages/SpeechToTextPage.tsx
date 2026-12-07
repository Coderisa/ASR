import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { useSnackbar } from 'notistack';
import {
  CloudUpload as CloudUploadIcon,
  Mic as MicIcon,
  Stop as StopIcon,
  Download as DownloadIcon,
  CheckCircle as CheckCircleIcon,
  Refresh as RefreshIcon,
  Translate as TranslateIcon,
  GraphicEq as GraphicEqIcon,
  ContentCopy as ContentCopyIcon,
  Link as LinkIcon,
  Speed as SpeedIcon,
  Public as PublicIcon,
  Lock as LockIcon,
  RecordVoiceOver as RecordVoiceOverIcon,
  Description as DescriptionIcon,
} from '@mui/icons-material';
import './SpeechToTextPage.css';

const API_BASE = 'http://localhost:8000';

interface TranscriptionResponse {
  text: string;
  language?: string;
}

const LANGUAGES = [
  { code: 'hi', label: 'Hindi (हिन्दी)' },
  { code: 'mr', label: 'Marathi (मराठी)' },
  { code: 'pa', label: 'Punjabi (ਪੰਜਾਬੀ)' },
  { code: 'bn', label: 'Bengali (বাংলা)' },
  { code: 'ta', label: 'Tamil (தமிழ்)' },
  { code: 'te', label: 'Telugu (తెలుగు)' },
  { code: 'en', label: 'English' },
];

const FEATURES = [
  {
    icon: <RecordVoiceOverIcon fontSize="small" />,
    title: 'Built for real speech',
    desc: 'Tuned for interviews, meetings, and legal or medical dictation.',
  },
  {
    icon: <SpeedIcon fontSize="small" />,
    title: 'Fast transcription',
    desc: 'Short clips are transcribed in seconds; longer files are chunked internally.',
  },
  {
    icon: <PublicIcon fontSize="small" />,
    title: 'Multilingual',
    desc: 'Seven Indian languages exposed in the selector, with manual override.',
  },
  {
    icon: <TranslateIcon fontSize="small" />,
    title: 'Language-aware',
    desc: 'The AI guesses the language; you confirm or correct it before saving.',
  },
  {
    icon: <LockIcon fontSize="small" />,
    title: 'Privacy first',
    desc: 'Audio is processed only for transcription and never used for training.',
  },
  {
    icon: <GraphicEqIcon fontSize="small" />,
    title: 'Confidence tracking',
    desc: 'Every correction is logged so you can measure model accuracy over time.',
  },
];

const FAQS = [
  {
    q: 'How does the speech-to-text work?',
    a: 'You upload or record audio. The backend runs Whisper to produce a draft transcript and a language guess. You review both, correct the language if needed, and save.',
  },
  {
    q: 'Which languages are supported?',
    a: 'Hindi, Marathi, Punjabi, Bengali, Tamil, Telugu, and English are exposed in the language selector. The model can also auto-detect, but for Indian languages we recommend choosing the language explicitly to avoid misdetection.',
  },
  {
    q: 'Can I transcribe long files?',
    a: 'Yes. The backend handles long audio by chunking it internally. Upload a single file; no manual splitting is needed.',
  },
  {
    q: 'What audio formats are supported?',
    a: 'WAV, MP3, M4A, OGG, FLAC, and WebM. No conversion is required before upload.',
  },
  {
    q: 'Can I correct the AI output?',
    a: 'Yes. Both the detected language and the transcript are editable. Corrections are recorded so you can measure how often the AI was wrong.',
  },
];

/* ---------- Waveform component ---------- */
function Waveform({
  audioUrl,
  playheadPercent,
}: {
  audioUrl: string;
  playheadPercent: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas || !audioUrl) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const audioCtx = new (window.AudioContext ||
      (window as any).webkitAudioContext)();

    fetch(audioUrl)
      .then((r) => r.arrayBuffer())
      .then((buf) => audioCtx.decodeAudioData(buf))
      .then((decoded) => {
        if (cancelled) return;
        const data = decoded.getChannelData(0);
        const samples = 220;
        const blockSize = Math.floor(data.length / samples);
        const bars: number[] = [];
        for (let i = 0; i < samples; i++) {
          let sum = 0;
          for (let j = 0; j < blockSize; j++) {
            sum += Math.abs(data[i * blockSize + j]);
          }
          bars.push(sum / blockSize);
        }
        const max = Math.max(...bars, 0.01);

        const dpr = window.devicePixelRatio || 1;
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, w, h);

        const barW = w / samples;
        bars.forEach((v, i) => {
          const bh = Math.max(2, (v / max) * (h * 0.85));
          const x = i * barW;
          const y = (h - bh) / 2;
          ctx.fillStyle = '#d97706';
          ctx.globalAlpha = 0.55 + (v / max) * 0.45;
          ctx.fillRect(x, y, Math.max(1, barW - 1), bh);
        });
        ctx.globalAlpha = 1;
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [audioUrl]);

  return (
    <div className="stt-waveform">
      <canvas ref={canvasRef} />
      <div
        className="stt-waveform-playhead"
        style={{ left: `${playheadPercent}%` }}
      />
    </div>
  );
}

export default function SpeechToTextPage() {
  const { enqueueSnackbar } = useSnackbar();
  const navigate = useNavigate();

  const [file, setFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [aiLanguage, setAiLanguage] = useState('hi');
  const [savedLanguage, setSavedLanguage] = useState('hi');
  const [batchId, setBatchId] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [tab, setTab] = useState<'upload' | 'url'>('upload');
  const [urlInput, setUrlInput] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playheadPercent, setPlayheadPercent] = useState(0);

  // Determine which pipeline stage is active
  const activeStage: 'audio' | 'lang' | 'text' = !file && !transcript
    ? 'audio'
    : !transcript
    ? 'lang'
    : 'text';

  const transcribeFile = async (audioFile: File) => {
    setIsProcessing(true);
    setTranscript('');
    setIsSaved(false);

    try {
      const formData = new FormData();
      formData.append('file', audioFile);
      formData.append('language', savedLanguage);

      const res = await fetch(`${API_BASE}/transcribe`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: TranscriptionResponse = await res.json();

      setTranscript(data.text || '');
      if (data.language) {
        setAiLanguage(data.language);
        setSavedLanguage(data.language);
      }
      enqueueSnackbar('Draft ready. Review the language and transcript.', {
        variant: 'success',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      enqueueSnackbar('Transcription failed: ' + message, { variant: 'error' });
    } finally {
      setIsProcessing(false);
    }
  };

  const transcribeUrl = async () => {
    if (!urlInput.trim()) {
      enqueueSnackbar('Please paste a URL first.', { variant: 'warning' });
      return;
    }
    setIsProcessing(true);
    setTranscript('');
    setIsSaved(false);

    try {
      const formData = new FormData();
      formData.append('url', urlInput);
      formData.append('language', savedLanguage);

      const res = await fetch(`${API_BASE}/transcribe-url`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: TranscriptionResponse = await res.json();
      setTranscript(data.text || '');
      if (data.language) {
        setAiLanguage(data.language);
        setSavedLanguage(data.language);
      }
      enqueueSnackbar('Draft ready. Review the language and transcript.', {
        variant: 'success',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      enqueueSnackbar('Transcription failed: ' + message, { variant: 'error' });
    } finally {
      setIsProcessing(false);
    }
  };

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (!acceptedFiles.length) return;
      const selectedFile = acceptedFiles[0];
      setFile(selectedFile);
      setAudioUrl(URL.createObjectURL(selectedFile));
      transcribeFile(selectedFile);
    },
    [savedLanguage]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'audio/*': ['.wav', '.mp3', '.m4a', '.ogg', '.flac', '.webm'],
    },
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
        const recordedFile = new File([blob], 'recording.webm', {
          type: 'audio/webm',
        });
        setFile(recordedFile);
        setAudioUrl(URL.createObjectURL(recordedFile));
        transcribeFile(recordedFile);
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start();
      setIsRecording(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      enqueueSnackbar('Cannot access microphone: ' + message, {
        variant: 'error',
      });
    }
  };

  const stopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleSave = () => {
    if (!transcript.trim()) {
      enqueueSnackbar('Transcript cannot be empty.', { variant: 'warning' });
      return;
    }
    console.log('Saving annotation:', {
      fileName: file?.name,
      batchId,
      aiLanguage,
      correctedLanguage: savedLanguage,
      languageWasCorrected: aiLanguage !== savedLanguage,
      transcript,
    });
    setIsSaved(true);
    enqueueSnackbar('Annotation saved.', { variant: 'success' });
  };

  const handleDownload = () => {
    const content =
      `Batch: ${batchId || '(none)'}\n` +
      `AI language: ${aiLanguage}\n` +
      `Confirmed language: ${savedLanguage}\n` +
      `File: ${file?.name || urlInput || 'recording'}\n\n${transcript}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcript_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setFile(null);
    setAudioUrl(null);
    setTranscript('');
    setIsSaved(false);
    setIsProcessing(false);
    setUrlInput('');
    setPlayheadPercent(0);
  };

  const langLabel =
    LANGUAGES.find((l) => l.code === savedLanguage)?.label ?? savedLanguage;
  const aiLabel =
    LANGUAGES.find((l) => l.code === aiLanguage)?.label ?? aiLanguage;
  const langCorrected = aiLanguage !== savedLanguage;
  const wordCount = transcript.trim()
    ? transcript.trim().split(/\s+/).length
    : 0;
  const charCount = transcript.length;

  return (
    <div className="stt-root">
      {/* Top bar */}
      <div className="stt-topbar">
        <div className="stt-topbar-inner">
          <div className="stt-topbar-left">
            <button className="stt-back" onClick={() => navigate('/annotate')}>
              ← Back
            </button>
            <h1 className="stt-title">Speech to Text</h1>
            <span className="stt-badge">Whisper Large v3 Turbo</span>
          </div>
          <span className="stt-credits">8,562 credits remaining</span>
        </div>
      </div>

      {/* Pipeline bar — the signature of this page */}
      <div className="stt-pipeline">
        <div
          className={`stt-stage audio${activeStage === 'audio' ? ' is-active' : ''}`}
        >
          <span className="stt-stage-num">1</span>
          <div>
            <p className="stt-stage-label">Stage</p>
            <p className="stt-stage-name">Audio</p>
          </div>
        </div>
        <div
          className={`stt-stage lang${activeStage === 'lang' ? ' is-active' : ''}`}
        >
          <span className="stt-stage-num">2</span>
          <div>
            <p className="stt-stage-label">Stage</p>
            <p className="stt-stage-name">Language</p>
          </div>
        </div>
        <div
          className={`stt-stage text${activeStage === 'text' ? ' is-active' : ''}`}
        >
          <span className="stt-stage-num">3</span>
          <div>
            <p className="stt-stage-label">Stage</p>
            <p className="stt-stage-name">Transcript</p>
          </div>
        </div>
      </div>

      <div className="stt-container">
        {!file && !transcript ? (
          <>
            <div className="stt-hero">
              <div>
                <h2 className="stt-hero-title">
                  <span className="warm">Audio</span> in,{' '}
                  <span className="violet">language</span> detected,{' '}
                  <span className="teal">text</span> out.
                </h2>
                <p className="stt-hero-sub">
                  Upload or record audio. The model drafts a transcript and a
                  language guess; you review, correct, and save. Every
                  correction is logged for accuracy tracking.
                </p>

                <div className="stt-card">
                  <div
                    {...getRootProps()}
                    className={`stt-dropzone${isDragActive ? ' dragging' : ''}`}
                  >
                    <input {...getInputProps()} />
                    <CloudUploadIcon className="stt-dropzone-icon" />
                    <p className="stt-dropzone-title">
                      Drop an audio file, or click to browse
                    </p>
                    <p className="stt-dropzone-hint">
                      WAV · MP3 · M4A · OGG · FLAC · WebM
                    </p>
                  </div>

                  <div className="stt-tabs">
                    <button
                      className={`stt-tab${tab === 'upload' ? ' active' : ''}`}
                      onClick={() => setTab('upload')}
                    >
                      <CloudUploadIcon fontSize="small" />
                      Upload
                    </button>
                    <button
                      className={`stt-tab${tab === 'url' ? ' active' : ''}`}
                      onClick={() => setTab('url')}
                    >
                      <LinkIcon fontSize="small" />
                      URL
                    </button>
                  </div>

                  {tab === 'url' && (
                    <div className="stt-url-row">
                      <input
                        className="stt-url-input"
                        placeholder="Paste a YouTube or direct audio URL (https://…)"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                      />
                      <button
                        className="stt-btn stt-btn-primary"
                        onClick={transcribeUrl}
                        disabled={isProcessing || !urlInput.trim()}
                      >
                        Transcribe URL
                      </button>
                    </div>
                  )}

                  <div className="stt-divider">OR</div>

                  <div style={{ textAlign: 'center' }}>
                    <button
                      className={`stt-btn stt-btn-outline${
                        isRecording ? ' stt-btn-recording' : ''
                      }`}
                      onClick={isRecording ? stopRecording : startRecording}
                    >
                      {isRecording ? (
                        <StopIcon fontSize="small" />
                      ) : (
                        <MicIcon fontSize="small" />
                      )}
                      {isRecording ? 'Stop and transcribe' : 'Record from microphone'}
                    </button>
                  </div>
                </div>

                <div className="stt-card">
                  <p className="stt-card-label">Settings</p>
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    <select
                      className="stt-lang-select"
                      value={savedLanguage}
                      onChange={(e) => setSavedLanguage(e.target.value)}
                      style={{ flex: 1, minWidth: 180 }}
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                    <input
                      className="stt-url-input"
                      placeholder="Batch ID (optional)"
                      value={batchId}
                      onChange={(e) => setBatchId(e.target.value)}
                      style={{ flex: 1, minWidth: 180 }}
                    />
                  </div>
                </div>
              </div>

              <div className="stt-preview">
                <p className="stt-preview-title">
                  <GraphicEqIcon fontSize="small" />
                  What the model sees
                </p>
                <div className="stt-wave" aria-hidden="true">
                  {Array.from({ length: 32 }).map((_, i) => (
                    <span key={i} style={{ height: `${20 + ((i * 37) % 36)}px` }} />
                  ))}
                </div>
                <div className="stt-preview-row top">
                  <span>Language</span>
                  <strong>Hindi · हिन्दी</strong>
                </div>
                <div className="stt-preview-row">
                  <span>Audio length</span>
                  <strong>6.2 s</strong>
                </div>
                <div className="stt-preview-row">
                  <span>Words</span>
                  <strong>~ 18</strong>
                </div>
                <div className="stt-preview-row">
                  <span>Model</span>
                  <strong>Whisper Turbo</strong>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="stt-workspace">
            <div>
              <div className="stt-card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 12,
                  }}
                >
                  <p className="stt-card-label">Source</p>
                  <button className="stt-btn stt-btn-outline" onClick={reset}>
                    <RefreshIcon fontSize="small" />
                    Change
                  </button>
                </div>
                <p className="stt-card-value">
                  {file?.name || urlInput || 'URL transcription'}
                </p>

                {audioUrl && (
                  <>
                    <Waveform
                      audioUrl={audioUrl}
                      playheadPercent={playheadPercent}
                    />
                    <audio
                      ref={audioRef}
                      className="stt-audio"
                      controls
                      src={audioUrl}
                      onTimeUpdate={() => {
                        const a = audioRef.current;
                        if (!a || !a.duration) return;
                        setPlayheadPercent((a.currentTime / a.duration) * 100);
                      }}
                    />
                  </>
                )}
              </div>

              <div className="stt-card">
                <p className="stt-card-label">Language</p>
                <select
                  className="stt-lang-select"
                  value={savedLanguage}
                  onChange={(e) => {
                    setSavedLanguage(e.target.value);
                    setIsSaved(false);
                  }}
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
                {langCorrected && (
                  <p
                    style={{
                      fontSize: 12,
                      color: '#92400e',
                      margin: '8px 0 0',
                    }}
                  >
                    AI originally said <strong>{aiLabel}</strong>. Your correction
                    will be logged.
                  </p>
                )}
              </div>

              <div className="stt-card">
                <p className="stt-card-label">Export</p>
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                >
                  <button
                    className="stt-btn stt-btn-outline"
                    onClick={handleDownload}
                    disabled={!transcript}
                    style={{ justifyContent: 'flex-start' }}
                  >
                    <DownloadIcon fontSize="small" />
                    Download .TXT
                  </button>
                  <button
                    className="stt-btn stt-btn-outline"
                    onClick={() => {
                      navigator.clipboard.writeText(transcript);
                      enqueueSnackbar('Copied to clipboard', { variant: 'info' });
                    }}
                    disabled={!transcript}
                    style={{ justifyContent: 'flex-start' }}
                  >
                    <ContentCopyIcon fontSize="small" />
                    Copy transcript
                  </button>
                </div>
              </div>
            </div>

            <div>
              {isProcessing ? (
                <div className="stt-card stt-processing">
                  <div className="stt-spinner" />
                  <p className="stt-processing-title">Transcribing…</p>
                  <p className="stt-processing-sub">
                    The model is processing the audio.
                  </p>
                </div>
              ) : (
                <>
                  {isSaved && (
                    <div className="stt-alert stt-alert-success">
                      ✓ Annotation saved.
                    </div>
                  )}

                  {transcript && (
                    <div className="stt-result-hero">
                      <div>
                        <p className="stt-result-label">Draft transcription</p>
                        <p className="stt-result-name">{langLabel}</p>
                        <div className="stt-result-meta">
                          <span className="stt-result-iso">
                            ISO {savedLanguage}
                          </span>
                          {langCorrected ? (
                            <span className="stt-corrected-chip">
                              Language corrected
                            </span>
                          ) : (
                            <span className="stt-match-chip">
                              Language matches AI
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="stt-result-stats">
                        <div className="stt-stat">
                          <div className="stt-stat-value">{wordCount}</div>
                          <div className="stt-stat-label">Words</div>
                        </div>
                        <div className="stt-stat">
                          <div className="stt-stat-value">{charCount}</div>
                          <div className="stt-stat-label">Chars</div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="stt-editor-card">
                    <div className="stt-editor-head">
                      <p className="stt-editor-title">
                        <DescriptionIcon fontSize="small" />
                        Transcript
                      </p>
                      <div className="stt-editor-actions">
                        <button
                          className="stt-icon-btn"
                          title="Copy"
                          onClick={() => {
                            navigator.clipboard.writeText(transcript);
                            enqueueSnackbar('Copied', { variant: 'info' });
                          }}
                        >
                          <ContentCopyIcon fontSize="small" />
                        </button>
                        <button
                          className="stt-icon-btn"
                          title="Download"
                          onClick={handleDownload}
                        >
                          <DownloadIcon fontSize="small" />
                        </button>
                      </div>
                    </div>
                    <textarea
                      className="stt-textarea"
                      value={transcript}
                      onChange={(e) => {
                        setTranscript(e.target.value);
                        setIsSaved(false);
                      }}
                      placeholder="Transcript will appear here…"
                    />

                    <div
                      style={{
                        display: 'flex',
                        gap: 12,
                        marginTop: 18,
                        flexWrap: 'wrap',
                      }}
                    >
                      <button
                        className="stt-btn stt-btn-primary"
                        onClick={handleSave}
                        disabled={isSaved || !transcript.trim()}
                      >
                        <CheckCircleIcon fontSize="small" />
                        {isSaved ? 'Saved' : 'Save annotation'}
                      </button>
                      <button
                        className="stt-btn stt-btn-outline"
                        onClick={handleDownload}
                      >
                        <DownloadIcon fontSize="small" />
                        Download
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Features */}
        <h2 className="stt-features-heading">Built for annotation work</h2>
        <p className="stt-features-sub">
          Everything you need to move from raw audio to a verified transcript.
        </p>
        <div className="stt-features">
          {FEATURES.map((f) => (
            <div key={f.title} className="stt-feature">
              <div className="stt-feature-icon">{f.icon}</div>
              <p className="stt-feature-title">{f.title}</p>
              <p className="stt-feature-desc">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* FAQ */}
        <div className="stt-faq">
          <h2 className="stt-faq-heading">Frequently asked questions</h2>
          {FAQS.map((f, i) => (
            <div key={f.q} className="stt-faq-item">
              <button
                className="stt-faq-q"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
              >
                {f.q}
                <span
                  style={{
                    transform: openFaq === i ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.15s ease',
                  }}
                >
                  ▾
                </span>
              </button>
              {openFaq === i && <div className="stt-faq-a">{f.a}</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}