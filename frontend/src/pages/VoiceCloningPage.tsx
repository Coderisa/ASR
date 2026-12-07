import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { useSnackbar } from 'notistack';
import {
  CloudUpload as CloudUploadIcon,
  Mic as MicIcon,
  Stop as StopIcon,
  Download as DownloadIcon,
  GraphicEq as GraphicEqIcon,
  Refresh as RefreshIcon,
  RecordVoiceOver as RecordVoiceOverIcon,
  AutoAwesome as AutoAwesomeIcon,
  Verified as VerifiedIcon,
  Lock as LockIcon,
  Warning as WarningIcon,
} from '@mui/icons-material';
import './VoiceCloningPage.css';

/**
 * Backend contract (for when your model is ready):
 *
 *   POST {API_BASE}/clone-voice
 *   multipart/form-data:
 *     reference_audio : File   (5–20 s clean single-speaker clip)
 *     text            : string (what the cloned voice should say)
 *     language        : string (BCP-47 or your own language code)
 *
 *   200 → audio/wav  (the generated clip)
 *   4xx → JSON { detail: "reason" }
 *
 * The frontend already sends exactly this. When your model is
 * deployed, you only need to make the endpoint exist.
 */
const API_BASE = 'http://localhost:8000';

/* Optional quick-pick chips. These are *suggestions*, not a closed
   list — the user can type any language code or name in the input. */
const LANGUAGE_HINTS = ['Hindi', 'Marathi', 'Punjabi', 'Bengali', 'Tamil', 'Telugu'];

const FEATURES = [
  {
    icon: <RecordVoiceOverIcon fontSize="small" />,
    title: 'Zero-shot cloning',
    desc: 'No training required. A short reference clip is enough.',
  },
  {
    icon: <AutoAwesomeIcon fontSize="small" />,
    title: 'Built for Indic speech',
    desc: 'Designed around Indian language voices and scripts.',
  },
  {
    icon: <LockIcon fontSize="small" />,
    title: 'Local inference',
    desc: 'Audio never leaves your backend. No external API calls.',
  },
  {
    icon: <VerifiedIcon fontSize="small" />,
    title: 'Consent required',
    desc: 'Only clone voices you have explicit permission to use.',
  },
];

export default function VoiceCloningPage() {
  const { enqueueSnackbar } = useSnackbar();
  const navigate = useNavigate();

  const [refFile, setRefFile] = useState<File | null>(null);
  const [refUrl, setRefUrl] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [language, setLanguage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [consent, setConsent] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (!acceptedFiles.length) return;
    const selected = acceptedFiles[0];
    setRefFile(selected);
    setRefUrl(URL.createObjectURL(selected));
    setOutputUrl(null);
    setOutputBlob(null);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'audio/*': ['.wav', '.mp3', '.m4a', '.ogg', '.flac'] },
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
        const recorded = new File([blob], 'reference.webm', { type: 'audio/webm' });
        setRefFile(recorded);
        setRefUrl(URL.createObjectURL(recorded));
        setOutputUrl(null);
        setOutputBlob(null);
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      enqueueSnackbar('Cannot access microphone.', { variant: 'error' });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleClone = async () => {
    if (!refFile) {
      enqueueSnackbar('Upload or record a reference voice first.', { variant: 'warning' });
      return;
    }
    if (!text.trim()) {
      enqueueSnackbar('Enter the text you want spoken.', { variant: 'warning' });
      return;
    }
    if (!language.trim()) {
      enqueueSnackbar('Choose or type a language.', { variant: 'warning' });
      return;
    }
    if (!consent) {
      enqueueSnackbar('Please confirm you have permission to clone this voice.', {
        variant: 'warning',
      });
      return;
    }

    setIsProcessing(true);
    setOutputUrl(null);
    setOutputBlob(null);

    try {
      const formData = new FormData();
      formData.append('reference_audio', refFile);
      formData.append('text', text);
      formData.append('language', language);

      const res = await fetch(`${API_BASE}/clone-voice`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const blob = await res.blob();
      setOutputBlob(blob);
      setOutputUrl(URL.createObjectURL(blob));
      enqueueSnackbar('Voice cloned successfully.', { variant: 'success' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      enqueueSnackbar('Cloning failed: ' + message, { variant: 'error' });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!outputBlob || !outputUrl) return;
    const a = document.createElement('a');
    a.href = outputUrl;
    a.download = `cloned_voice_${Date.now()}.wav`;
    a.click();
  };

  const reset = () => {
    setRefFile(null);
    setRefUrl(null);
    setText('');
    setLanguage('');
    setOutputUrl(null);
    setOutputBlob(null);
    setConsent(false);
    setIsProcessing(false);
  };

  return (
    <div className="vc-root">
      {/* Top bar */}
      <div className="vc-topbar">
        <div className="vc-topbar-inner">
          <div className="vc-topbar-left">
            <button className="vc-back" onClick={() => navigate('/annotate')}>← Back</button>
            <h1 className="vc-title">Voice Cloning</h1>
            <span className="vc-badge">Model — coming soon</span>
          </div>
        </div>
      </div>

      <div className="vc-container">
        {!refFile ? (
          <>
            <div className="vc-hero">
              <div>
                <h2 className="vc-hero-title">
                  Clone a voice. <span className="accent">Speak your text.</span>
                </h2>
                <p className="vc-hero-sub">
                  Upload a short reference clip (5–20 seconds of clean, single-speaker
                  speech) and type what you want it to say. The model will synthesize
                  new audio in that voice.
                </p>

                <div className="vc-card">
                  <div
                    {...getRootProps()}
                    className={`vc-dropzone${isDragActive ? ' dragging' : ''}`}
                  >
                    <input {...getInputProps()} />
                    <CloudUploadIcon className="vc-dropzone-icon" />
                    <p className="vc-dropzone-title">Drop a reference voice clip</p>
                    <p className="vc-dropzone-hint">
                      WAV · MP3 · M4A · OGG · FLAC · 5–20 s ideal
                    </p>
                  </div>

                  <div className="vc-divider">OR</div>

                  <div style={{ textAlign: 'center' }}>
                    <button
                      className={`vc-btn vc-btn-outline${isRecording ? ' vc-btn-recording' : ''}`}
                      onClick={isRecording ? stopRecording : startRecording}
                    >
                      {isRecording ? (
                        <StopIcon fontSize="small" />
                      ) : (
                        <MicIcon fontSize="small" />
                      )}
                      {isRecording ? 'Stop recording' : 'Record from microphone'}
                    </button>
                  </div>
                </div>

                <div className="vc-consent-note">
                  <WarningIcon sx={{ fontSize: 18, color: '#b45309' }} />
                  <span>
                    Only clone voices you have explicit permission to use. This page does
                    not verify consent — that is your responsibility.
                  </span>
                </div>
              </div>

              <div className="vc-preview">
                <p className="vc-preview-title">
                  <GraphicEqIcon fontSize="small" />
                  How it works
                </p>
                <div className="vc-preview-row top">
                  <span>1. Reference clip</span>
                  <strong>5–20 s</strong>
                </div>
                <div className="vc-preview-row">
                  <span>2. Text input</span>
                  <strong>any length</strong>
                </div>
                <div className="vc-preview-row">
                  <span>3. Output</span>
                  <strong>WAV audio</strong>
                </div>
                <div className="vc-preview-row">
                  <span>Model</span>
                  <strong>to be plugged in</strong>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="vc-workspace">
            {/* Left column */}
            <div>
              <div className="vc-card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 12,
                  }}
                >
                  <p className="vc-card-label">Reference voice</p>
                  <button className="vc-btn vc-btn-outline" onClick={reset}>
                    <RefreshIcon fontSize="small" />
                    Change
                  </button>
                </div>
                <p className="vc-card-value">{refFile.name}</p>
                {refUrl && <audio className="vc-audio" controls src={refUrl} />}
              </div>

              <div className="vc-card">
                <p className="vc-card-label">Language</p>
                <input
                  className="vc-lang-input"
                  placeholder="Type a language, e.g. Hindi, Marathi, Punjabi…"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                />
                <div className="vc-hint-chips">
                  {LANGUAGE_HINTS.map((h) => (
                    <button
                      key={h}
                      type="button"
                      className={`vc-hint-chip${language === h ? ' selected' : ''}`}
                      onClick={() => setLanguage(h)}
                    >
                      {h}
                    </button>
                  ))}
                </div>
                <p className="vc-hint-note">
                  Suggestions only — type any language your model supports.
                </p>
              </div>

              <div className="vc-card">
                <p className="vc-card-label">Export</p>
                <button
                  className="vc-btn vc-btn-outline"
                  onClick={handleDownload}
                  disabled={!outputBlob}
                  style={{ justifyContent: 'flex-start', width: '100%' }}
                >
                  <DownloadIcon fontSize="small" />
                  Download WAV
                </button>
              </div>
            </div>

            {/* Right column */}
            <div>
              {isProcessing ? (
                <div className="vc-card vc-processing">
                  <div className="vc-spinner" />
                  <p className="vc-processing-title">Cloning voice…</p>
                  <p className="vc-processing-sub">The model is synthesizing audio.</p>
                </div>
              ) : (
                <>
                  {outputUrl && (
                    <div className="vc-result-hero">
                      <div>
                        <p className="vc-result-label">Cloned audio</p>
                        <p className="vc-result-name">Ready</p>
                        <div className="vc-result-meta">
                          {language && (
                            <span className="vc-result-lang">{language}</span>
                          )}
                          <span className="vc-result-ok">Generated</span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="vc-editor-card" style={{ marginTop: outputUrl ? 20 : 0 }}>
                    <div className="vc-editor-head">
                      <p className="vc-editor-title">
                        <RecordVoiceOverIcon fontSize="small" />
                        Text to speak
                      </p>
                    </div>
                    <textarea
                      className="vc-textarea"
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Type the text you want the cloned voice to say…"
                    />

                    <label className="vc-consent-check">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                      />
                      <span>I have permission to clone this voice.</span>
                    </label>

                    {outputUrl && (
                      <div style={{ marginTop: 16 }}>
                        <audio className="vc-audio" controls src={outputUrl} />
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: 12, marginTop: 18, flexWrap: 'wrap' }}>
                      <button
                        className="vc-btn vc-btn-primary"
                        onClick={handleClone}
                        disabled={isProcessing || !refFile || !text.trim() || !language.trim() || !consent}
                      >
                        <GraphicEqIcon fontSize="small" />
                        {isProcessing ? 'Cloning…' : 'Clone voice'}
                      </button>
                      {outputBlob && (
                        <button className="vc-btn vc-btn-outline" onClick={handleDownload}>
                          <DownloadIcon fontSize="small" />
                          Download
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Features */}
        <h2 className="vc-features-heading">Built for controlled voice cloning</h2>
        <div className="vc-features">
          {FEATURES.map((f) => (
            <div key={f.title} className="vc-feature">
              <div className="vc-feature-icon">{f.icon}</div>
              <p className="vc-feature-title">{f.title}</p>
              <p className="vc-feature-desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}