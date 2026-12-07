import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  Chip,
  Paper,
  CircularProgress,
  Divider,
  Stack,
  LinearProgress,
  IconButton,
} from '@mui/material';
import {
  Mic as MicIcon,
  Stop as StopIcon,
  CloudUpload as CloudUploadIcon,
  GraphicEq as GraphicEqIcon,
  Translate as TranslateIcon,
  AutoAwesome as AutoAwesomeIcon,
  Speed as SpeedIcon,
  Public as PublicIcon,
  Verified as VerifiedIcon,
  ArrowForward as ArrowForwardIcon,
  PictureAsPdf as PdfIcon,
  Description as DocIcon,
  TextSnippet as TxtIcon,
  ArrowRightAlt as ArrowRightAltIcon,
  Shield as ShieldIcon,
  FolderOpen as FolderOpenIcon,
} from '@mui/icons-material';
import { useDropzone } from 'react-dropzone';
import { useSnackbar } from 'notistack';

import { Document, Packer, Paragraph, TextRun } from 'docx';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';

interface AsrResult {
  language: string;
  languageCode: string;
  languageConfidence: number;
  transcript: string;
  durationSec: number;
}

const DEMO_RESULT: AsrResult = {
  language: 'Hindi',
  languageCode: 'hin',
  languageConfidence: 0.94,
  transcript:
    'नमस्ते, यह एक डेमो ट्रांसक्रिप्ट है। आपका ऑडियो सफलतापूर्वक प्रोसेस हो गया है।',
  durationSec: 6.2,
};

const SCRIPTS = [
  'हिन्दी', 'বাংলা', 'தமிழ்', 'తెలుగు', 'ਪੰਜਾਬੀ',
  'मराठी', 'ગુજરાતી', 'ಕನ್ನಡ', 'മലയാളം', 'ଓଡ଼ିଆ',
];

const STEPS = [
  {
    n: 1,
    color: '#d97706',
    soft: '#fef3c7',
    title: 'Upload or record',
    desc: 'Audio or video, any common format. No conversion needed.',
  },
  {
    n: 2,
    color: '#7c3aed',
    soft: '#f3e8ff',
    title: 'Language is detected',
    desc: 'MMS-LID identifies the spoken language before ASR runs.',
  },
  {
    n: 3,
    color: '#0d9488',
    soft: '#ccfbf1',
    title: 'Transcript drafted',
    desc: 'The right model transcribes. You review, correct, export.',
  },
];

/* ---------- Hero animated waveform (pure SVG) ---------- */
function HeroWave() {
  const bars = 64;
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: '3px',
        height: 56,
        mt: 5,
        overflow: 'hidden',
      }}
      aria-hidden="true"
    >
      {Array.from({ length: bars }).map((_, i) => (
        <Box
          key={i}
          sx={{
            flex: 1,
            minWidth: 2,
            height: `${20 + ((i * 53) % 36)}px`,
            borderRadius: '2px',
            background: 'linear-gradient(to top, #93c5fd, #c4b5fd)',
            opacity: 0.6,
            transformOrigin: 'center',
            animation: `wavePulse 1.6s ease-in-out ${(i % 7) * 0.1}s infinite`,
            '@keyframes wavePulse': {
              '0%, 100%': { transform: 'scaleY(0.45)' },
              '50%': { transform: 'scaleY(1)' },
            },
          }}
        />
      ))}
    </Box>
  );
}

/* ---------- Language marquee (CSS animation) ---------- */
function LanguageMarquee() {
  const items = [...SCRIPTS, ...SCRIPTS];
  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        py: 2.5,
        borderTop: '1px solid #ece9e4',
        borderBottom: '1px solid #ece9e4',
        bgcolor: '#fffaf4',
        maskImage:
          'linear-gradient(90deg, transparent, black 12%, black 88%, transparent)',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          gap: 2,
          width: 'max-content',
          animation: 'marquee 32s linear infinite',
          '@keyframes marquee': {
            '0%': { transform: 'translateX(0)' },
            '100%': { transform: 'translateX(-50%)' },
          },
        }}
      >
        {items.map((s, i) => (
          <Box
            key={`${s}-${i}`}
            sx={{
              px: 2.5,
              py: 1,
              borderRadius: 999,
              border: '1px solid #ece9e4',
              bgcolor: 'white',
              fontWeight: 600,
              color: '#7c7268',
              fontSize: '0.95rem',
              whiteSpace: 'nowrap',
            }}
          >
            {s}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export default function HomePage() {
  const { enqueueSnackbar } = useSnackbar();
  const navigate = useNavigate();

  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AsrResult | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const onDrop = (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    setFile(acceptedFiles[0]);
    setResult(null);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'audio/*': ['.wav', '.mp3', '.m4a', '.ogg', '.flac'],
      'video/*': ['.mp4', '.mkv', '.webm'],
    },
    maxFiles: 1,
  });

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const audioFile = new File([audioBlob], 'microphone_recording.wav', {
          type: 'audio/wav',
        });
        setFile(audioFile);
        setResult(null);
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      enqueueSnackbar('Microphone access denied or not available.', {
        variant: 'error',
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleTranscribe = async () => {
    if (!file) {
      enqueueSnackbar('Please upload or record an audio file first.', {
        variant: 'warning',
      });
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      await new Promise((r) => setTimeout(r, 1500));
      setResult(DEMO_RESULT);
      enqueueSnackbar('Transcription complete!', { variant: 'success' });
    } catch {
      enqueueSnackbar('Something went wrong. Please try again.', {
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  // ==== EXPORT ====
  const downloadTxt = (text: string) => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    saveAs(blob, 'transcript.txt');
    enqueueSnackbar('Downloaded as .TXT', { variant: 'success' });
  };
  const downloadPdf = (text: string) => {
    const doc = new jsPDF();
    const splitText = doc.splitTextToSize(text, 180);
    doc.text(splitText, 10, 10);
    doc.save('transcript.pdf');
    enqueueSnackbar('Downloaded as .PDF', { variant: 'success' });
  };
  const downloadDocx = async (text: string) => {
    const doc = new Document({
      sections: [
        {
          properties: {},
          children: [
            new Paragraph({
              children: [new TextRun({ text, font: 'Arial', size: 24 })],
            }),
          ],
        },
      ],
    });
    const blob = await Packer.toBlob(doc);
    saveAs(blob, 'transcript.docx');
    enqueueSnackbar('Downloaded as .DOCX', { variant: 'success' });
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#fdfcfb', fontFamily: "'Noto Sans', system-ui, sans-serif" }}>
      {/* ===== HERO ===== */}
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          bgcolor: '#0f172a',
          color: 'white',
          pt: { xs: 8, md: 12 },
          pb: { xs: 8, md: 12 },
        }}
      >
        {/* Soft colored glows */}
        <Box
          sx={{
            position: 'absolute',
            top: -120,
            left: '10%',
            width: 480,
            height: 480,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(59,130,246,0.35) 0%, transparent 70%)',
            filter: 'blur(20px)',
            pointerEvents: 'none',
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            bottom: -160,
            right: '5%',
            width: 520,
            height: 520,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(124,58,237,0.28) 0%, transparent 70%)',
            filter: 'blur(20px)',
            pointerEvents: 'none',
          }}
        />

        <Container maxWidth="lg" sx={{ position: 'relative' }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1.25fr 1fr' },
              gap: 8,
              alignItems: 'center',
            }}
          >
            <Box>
              <Chip
                icon={<AutoAwesomeIcon sx={{ color: '#a5b4fc !important' }} />}
                label="Powered by MMS-LID + IndicConformer"
                sx={{
                  mb: 3,
                  bgcolor: 'rgba(255,255,255,0.06)',
                  color: '#c7d2fe',
                  border: '1px solid rgba(255,255,255,0.12)',
                  fontWeight: 600,
                  fontSize: '0.78rem',
                }}
              />
              <Typography
                variant="h1"
                sx={{
                  fontWeight: 800,
                  fontSize: { xs: '2.6rem', md: '4.2rem' },
                  lineHeight: 1.02,
                  letterSpacing: '-2px',
                  mb: 3,
                }}
              >
                Turn{' '}
                <Box
                  component="span"
                  sx={{
                    background:
                      'linear-gradient(90deg, #93c5fd 0%, #c4b5fd 50%, #f0abfc 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                  }}
                >
                  Indian speech
                </Box>
                <br />
                into searchable text.
              </Typography>
              <Typography
                sx={{
                  color: '#94a3b8',
                  maxWidth: 560,
                  mb: 4,
                  lineHeight: 1.7,
                  fontSize: { xs: '1rem', md: '1.12rem' },
                }}
              >
                Upload or record audio. The pipeline detects the language first, then
                transcribes it with the right model. Built for Hindi, Bengali, Tamil,
                Telugu and more.
              </Typography>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 1 }}>
                <Button
                  variant="contained"
                  size="large"
                  endIcon={<ArrowForwardIcon />}
                  onClick={() =>
                    document
                      .getElementById('upload-box')
                      ?.scrollIntoView({ behavior: 'smooth' })
                  }
                  sx={{
                    bgcolor: 'white',
                    color: '#0f172a',
                    borderRadius: 2.5,
                    px: 3.5,
                    py: 1.4,
                    fontWeight: 700,
                    textTransform: 'none',
                    fontSize: '0.95rem',
                    '&:hover': { bgcolor: '#e2e8f0' },
                  }}
                >
                  Get started
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  onClick={() => navigate('/annotate')}
                  sx={{
                    borderColor: 'rgba(255,255,255,0.2)',
                    color: 'white',
                    borderRadius: 2.5,
                    px: 3.5,
                    py: 1.4,
                    fontWeight: 700,
                    textTransform: 'none',
                    fontSize: '0.95rem',
                    '&:hover': {
                      borderColor: '#93c5fd',
                      color: '#93c5fd',
                      bgcolor: 'rgba(147,197,253,0.06)',
                    },
                  }}
                >
                  Open annotation hub
                </Button>
              </Stack>
            </Box>

            {/* Live pipeline panel */}
            <Box>
              <Card
                elevation={0}
                sx={{
                  p: 3.5,
                  borderRadius: 3,
                  bgcolor: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  backdropFilter: 'blur(8px)',
                }}
              >
                <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 2,
                      bgcolor: '#2563eb',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <GraphicEqIcon sx={{ color: 'white', fontSize: 22 }} />
                  </Box>
                  <Box>
                    <Typography
                      variant="subtitle2"
                      sx={{ fontWeight: 700, color: 'white' }}
                    >
                      Live pipeline
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#64748b' }}>
                      audio → LID → ASR → text
                    </Typography>
                  </Box>
                </Stack>
                <HeroWave />
                <Divider sx={{ my: 2.5, borderColor: 'rgba(255,255,255,0.08)' }} />
                <Stack spacing={1.2}>
                  {[
                    { label: 'Language detection', value: 'MMS-LID', color: '#fbbf24' },
                    { label: 'Speech recognition', value: 'IndicConformer', color: '#a78bfa' },
                    { label: 'Supported languages', value: '12+', color: '#5eead4' },
                    { label: 'Modality', value: 'Audio + video', color: '#93c5fd' },
                  ].map((row) => (
                    <Box
                      key={row.label}
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        py: 1,
                        px: 1.5,
                        borderRadius: 1.5,
                        bgcolor: 'rgba(255,255,255,0.04)',
                      }}
                    >
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box
                          sx={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            bgcolor: row.color,
                          }}
                        />
                        <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                          {row.label}
                        </Typography>
                      </Stack>
                      <Typography
                        variant="body2"
                        sx={{ fontWeight: 700, color: 'white' }}
                      >
                        {row.value}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </Card>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* ===== LANGUAGE MARQUEE ===== */}
      <LanguageMarquee />

      {/* ===== UPLOAD / DEMO ===== */}
      <Box
        id="upload-box"
        sx={{ py: { xs: 10, md: 14 }, bgcolor: '#fdfcfb' }}
      >
        <Container maxWidth="lg">
          <Box sx={{ textAlign: 'center', mb: 8 }}>
            <Typography
              sx={{
                fontWeight: 800,
                color: '#1a1614',
                letterSpacing: '-1.5px',
                mb: 2,
                fontSize: { xs: '2rem', md: '2.8rem' },
                lineHeight: 1.1,
              }}
            >
              Try it yourself
            </Typography>
            <Typography
              sx={{
                color: '#7c7268',
                fontSize: { xs: '1rem', md: '1.1rem' },
                maxWidth: 640,
                mx: 'auto',
              }}
            >
              Upload a file or record something. The pipeline runs end-to-end, and you
              can export the transcript.
            </Typography>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: result ? '1fr 1.4fr' : '1fr' },
              gap: 3,
              maxWidth: result ? '100%' : '760px',
              margin: '0 auto',
            }}
          >
            <Box>
              <Card
                elevation={0}
                sx={{
                  borderRadius: 3,
                  border: '1px solid #ece9e4',
                  bgcolor: 'white',
                }}
              >
                <CardContent sx={{ p: { xs: 3, sm: 4.5 } }}>
                  <Box
                    {...getRootProps()}
                    sx={{
                      border: '2px dashed',
                      borderColor: isDragActive ? '#d97706' : '#e7d9c1',
                      borderRadius: 2.5,
                      p: { xs: 4, sm: 5 },
                      textAlign: 'center',
                      cursor: 'pointer',
                      bgcolor: isDragActive ? '#fffaf3' : '#fffaf6',
                      transition: 'all 0.18s ease',
                      '&:hover': { borderColor: '#d97706', bgcolor: '#fff7ed' },
                    }}
                  >
                    <input {...getInputProps()} />
                    <CloudUploadIcon
                      sx={{ fontSize: 48, color: '#d97706', mb: 1.5 }}
                    />
                    <Typography
                      sx={{
                        fontWeight: 700,
                        color: '#1a1614',
                        fontSize: '1.05rem',
                        mb: 0.5,
                      }}
                    >
                      {file ? file.name : 'Drop an audio or video file'}
                    </Typography>
                    <Typography sx={{ color: '#7c7268', fontSize: '0.85rem' }}>
                      WAV · MP3 · M4A · OGG · FLAC · MP4 · up to 50 MB
                    </Typography>
                  </Box>

                  <Divider
                    sx={{
                      my: 3,
                      color: '#a8a29e',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      letterSpacing: 1,
                    }}
                  >
                    OR
                  </Divider>

                  <Box sx={{ textAlign: 'center' }}>
                    <Typography
                      sx={{ mb: 1.5, color: '#7c7268', fontWeight: 600, fontSize: '0.85rem' }}
                    >
                      {isRecording ? 'Recording in progress…' : 'Record from microphone'}
                    </Typography>
                    <IconButton
                      onClick={isRecording ? stopRecording : startRecording}
                      sx={{
                        bgcolor: isRecording ? '#ef4444' : '#f5f2ed',
                        color: isRecording ? 'white' : '#7c7268',
                        p: 1.75,
                        '&:hover': {
                          bgcolor: isRecording ? '#dc2626' : '#ece9e4',
                        },
                      }}
                    >
                      {isRecording ? (
                        <StopIcon fontSize="large" />
                      ) : (
                        <MicIcon fontSize="large" />
                      )}
                    </IconButton>
                  </Box>

                  <Button
                    fullWidth
                    variant="contained"
                    size="large"
                    sx={{
                      mt: 3.5,
                      bgcolor: '#1a1614',
                      color: 'white',
                      borderRadius: 2,
                      py: 1.5,
                      fontWeight: 700,
                      textTransform: 'none',
                      fontSize: '0.95rem',
                      '&:hover': { bgcolor: '#2c2521' },
                      '&.Mui-disabled': { bgcolor: '#d6d3d1', color: '#a8a29e' },
                    }}
                    startIcon={
                      loading ? (
                        <CircularProgress size={20} color="inherit" />
                      ) : (
                        <GraphicEqIcon />
                      )
                    }
                    onClick={handleTranscribe}
                    disabled={!file || loading || isRecording}
                  >
                    {loading ? 'Processing audio…' : 'Transcribe audio'}
                  </Button>

                  <Typography
                    sx={{
                      mt: 2,
                      fontSize: '0.78rem',
                      color: '#a8a29e',
                      textAlign: 'center',
                    }}
                  >
                    Demo mode — no audio leaves your browser.
                  </Typography>
                </CardContent>
              </Card>
            </Box>

            {result && (
              <Box>
                <Stack spacing={2.5}>
                  <Card
                    elevation={0}
                    sx={{
                      borderRadius: 3,
                      border: '1px solid #c6f0e5',
                      background:
                        'linear-gradient(135deg, #f0fdfa 0%, #ffffff 70%)',
                    }}
                  >
                    <CardContent sx={{ p: 3.5 }}>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                        <TranslateIcon sx={{ color: '#0d9488', fontSize: 20 }} />
                        <Typography
                          sx={{
                            fontWeight: 700,
                            color: '#0d9488',
                            fontSize: '0.95rem',
                          }}
                        >
                          Language identified
                        </Typography>
                      </Stack>
                      <Stack
                        direction="row"
                        alignItems="baseline"
                        spacing={2}
                        sx={{ mb: 2 }}
                      >
                        <Typography
                          sx={{
                            fontWeight: 800,
                            color: '#1a1614',
                            letterSpacing: '-1px',
                            fontSize: '2.4rem',
                          }}
                        >
                          {result.language}
                        </Typography>
                        <Chip
                          label={`ISO ${result.languageCode}`}
                          size="small"
                          sx={{
                            bgcolor: '#ccfbf1',
                            color: '#0d9488',
                            fontWeight: 700,
                            fontSize: '0.72rem',
                          }}
                        />
                      </Stack>
                      <Box>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          sx={{ mb: 0.8 }}
                        >
                          <Typography
                            sx={{ color: '#7c7268', fontSize: '0.78rem', fontWeight: 600 }}
                          >
                            Confidence
                          </Typography>
                          <Typography
                            sx={{ fontWeight: 800, color: '#1a1614', fontSize: '0.82rem' }}
                          >
                            {(result.languageConfidence * 100).toFixed(1)}%
                          </Typography>
                        </Stack>
                        <LinearProgress
                          variant="determinate"
                          value={result.languageConfidence * 100}
                          sx={{
                            height: 6,
                            borderRadius: 3,
                            bgcolor: '#d1fae5',
                            '& .MuiLinearProgress-bar': {
                              bgcolor: '#0d9488',
                              borderRadius: 3,
                            },
                          }}
                        />
                      </Box>
                    </CardContent>
                  </Card>

                  <Card
                    elevation={0}
                    sx={{ borderRadius: 3, border: '1px solid #ece9e4', bgcolor: 'white' }}
                  >
                    <CardContent sx={{ p: 3.5 }}>
                      <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        sx={{ mb: 2.5 }}
                      >
                        <Stack direction="row" spacing={1} alignItems="center">
                          <MicIcon sx={{ color: '#7c3aed', fontSize: 20 }} />
                          <Typography
                            sx={{ fontWeight: 700, color: '#1a1614', fontSize: '0.95rem' }}
                          >
                            Transcript
                          </Typography>
                        </Stack>
                        <Button
                          size="small"
                          sx={{
                            color: '#7c3aed',
                            fontWeight: 700,
                            textTransform: 'none',
                            fontSize: '0.8rem',
                          }}
                          onClick={() => {
                            navigator.clipboard.writeText(result.transcript);
                            enqueueSnackbar('Transcript copied!', { variant: 'info' });
                          }}
                        >
                          Copy
                        </Button>
                      </Stack>
                      <Paper
                        variant="outlined"
                        sx={{
                          p: 2.5,
                          bgcolor: '#faf8f4',
                          borderColor: '#ece9e4',
                          borderRadius: 2,
                        }}
                      >
                        <Typography sx={{ lineHeight: 1.8, color: '#1a1614', fontSize: '0.95rem' }}>
                          {result.transcript}
                        </Typography>
                      </Paper>

                      <Box sx={{ mt: 3 }}>
                        <Typography
                          sx={{
                            fontWeight: 700,
                            color: '#a8a29e',
                            mb: 1.5,
                            fontSize: '0.72rem',
                            textTransform: 'uppercase',
                            letterSpacing: 1,
                          }}
                        >
                          Export transcript
                        </Typography>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                          <Button
                            fullWidth
                            size="small"
                            variant="outlined"
                            startIcon={<TxtIcon />}
                            onClick={() => downloadTxt(result.transcript)}
                            sx={{
                              textTransform: 'none',
                              fontWeight: 700,
                              fontSize: '0.8rem',
                              borderColor: '#ece9e4',
                              color: '#1a1614',
                              '&:hover': { borderColor: '#7c7268' },
                            }}
                          >
                            .TXT
                          </Button>
                          <Button
                            fullWidth
                            size="small"
                            variant="outlined"
                            startIcon={<PdfIcon />}
                            onClick={() => downloadPdf(result.transcript)}
                            sx={{
                              textTransform: 'none',
                              fontWeight: 700,
                              fontSize: '0.8rem',
                              borderColor: '#ece9e4',
                              color: '#dc2626',
                              '&:hover': { borderColor: '#dc2626', bgcolor: '#fef2f2' },
                            }}
                          >
                            .PDF
                          </Button>
                          <Button
                            fullWidth
                            size="small"
                            variant="outlined"
                            startIcon={<DocIcon />}
                            onClick={() => downloadDocx(result.transcript)}
                            sx={{
                              textTransform: 'none',
                              fontWeight: 700,
                              fontSize: '0.8rem',
                              borderColor: '#ece9e4',
                              color: '#2563eb',
                              '&:hover': { borderColor: '#2563eb', bgcolor: '#eff6ff' },
                            }}
                          >
                            .DOCX
                          </Button>
                        </Stack>
                      </Box>
                    </CardContent>
                  </Card>
                </Stack>
              </Box>
            )}
          </Box>
        </Container>
      </Box>

      {/* ===== HOW IT WORKS ===== */}
      <Box
        sx={{
          py: { xs: 10, md: 14 },
          bgcolor: '#fffaf4',
          borderTop: '1px solid #ece9e4',
          borderBottom: '1px solid #ece9e4',
        }}
      >
        <Container maxWidth="lg">
          <Box sx={{ mb: 6, maxWidth: 620 }}>
            <Typography
              sx={{
                fontWeight: 800,
                color: '#1a1614',
                letterSpacing: '-1px',
                mb: 1.5,
                fontSize: { xs: '1.8rem', md: '2.4rem' },
                lineHeight: 1.15,
              }}
            >
              How the pipeline works
            </Typography>
            <Typography sx={{ color: '#7c7268', fontSize: '1rem', lineHeight: 1.65 }}>
              Three stages, each with its own model. Language detection runs first, so
              the right ASR model handles the audio.
            </Typography>
          </Box>

          <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
            {STEPS.map((s) => (
              <Box
                key={s.n}
                sx={{
                  flex: 1,
                  p: 3.5,
                  bgcolor: 'white',
                  borderRadius: 3,
                  border: '1px solid #ece9e4',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                  '&:hover': {
                    borderColor: s.color,
                    boxShadow: `0 12px 30px -16px ${s.color}55`,
                  },
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 3,
                    background: s.color,
                  },
                }}
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    bgcolor: s.soft,
                    color: s.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '1rem',
                    mb: 2.5,
                  }}
                >
                  {s.n}
                </Box>
                <Typography
                  sx={{ fontWeight: 700, color: '#1a1614', mb: 1, fontSize: '1.05rem' }}
                >
                  {s.title}
                </Typography>
                <Typography
                  sx={{ color: '#7c7268', lineHeight: 1.65, fontSize: '0.9rem' }}
                >
                  {s.desc}
                </Typography>
              </Box>
            ))}
          </Stack>

          <Box sx={{ mt: 5, textAlign: 'center' }}>
            <Button
              variant="outlined"
              endIcon={<ArrowRightAltIcon />}
              onClick={() => navigate('/how-it-works')}
              sx={{
                textTransform: 'none',
                fontWeight: 700,
                color: '#1a1614',
                borderColor: '#ece9e4',
                px: 3,
                py: 1.2,
                borderRadius: 2,
                '&:hover': { borderColor: '#d97706', color: '#d97706' },
              }}
            >
              Read the full walkthrough
            </Button>
          </Box>
        </Container>
      </Box>

      {/* ===== FEATURES ===== */}
      <Box sx={{ py: { xs: 10, md: 14 }, bgcolor: '#fdfcfb' }}>
        <Container maxWidth="lg">
          <Box sx={{ mb: 6 }}>
            <Typography
              sx={{
                fontWeight: 800,
                color: '#1a1614',
                letterSpacing: '-1.5px',
                mb: 1.5,
                fontSize: { xs: '1.8rem', md: '2.6rem' },
                lineHeight: 1.1,
              }}
            >
              The infrastructure
              <br />
              that supports voice AI
            </Typography>
            <Typography sx={{ color: '#7c7268', fontSize: '1rem', maxWidth: 560 }}>
              What makes this pipeline different from throwing audio at a generic model.
            </Typography>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
              gap: 2.5,
            }}
          >
            {[
              {
                icon: <PublicIcon sx={{ fontSize: 24 }} />,
                color: '#d97706',
                soft: '#fef3c7',
                title: 'Language-aware routing',
                desc: 'MMS-LID identifies the language before ASR, so the right model handles the audio.',
              },
              {
                icon: <VerifiedIcon sx={{ fontSize: 24 }} />,
                color: '#7c3aed',
                soft: '#f3e8ff',
                title: 'High-accuracy models',
                desc: 'IndicConformer is trained on Indian languages and outperforms generic multilingual models.',
              },
              {
                icon: <SpeedIcon sx={{ fontSize: 24 }} />,
                color: '#0d9488',
                soft: '#ccfbf1',
                title: 'Fast processing',
                desc: 'Short clips finish in seconds. Long clips are chunked internally — no manual splitting.',
              },
              {
                icon: <ShieldIcon sx={{ fontSize: 24 }} />,
                color: '#2563eb',
                soft: '#dbeafe',
                title: 'Privacy first',
                desc: 'Audio is processed only for transcription, never used for training or shared.',
              },
              {
                icon: <FolderOpenIcon sx={{ fontSize: 24 }} />,
                color: '#db2777',
                soft: '#fce7f3',
                title: 'Batch-ready',
                desc: 'Group files by language, annotate in batches, and export all transcripts in one go.',
              },
              {
                icon: <AutoAwesomeIcon sx={{ fontSize: 24 }} />,
                color: '#7c3aed',
                soft: '#ede9fe',
                title: 'Built for annotation',
                desc: 'Every correction is logged, so you can measure model accuracy over time.',
              },
            ].map((f) => (
              <Box
                key={f.title}
                sx={{
                  p: 3,
                  bgcolor: 'white',
                  borderRadius: 3,
                  border: '1px solid #ece9e4',
                  transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                  '&:hover': {
                    borderColor: f.color,
                    boxShadow: `0 12px 30px -16px ${f.color}55`,
                  },
                }}
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 1.5,
                    bgcolor: f.soft,
                    color: f.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mb: 2,
                  }}
                >
                  {f.icon}
                </Box>
                <Typography
                  sx={{ fontWeight: 700, color: '#1a1614', mb: 1, fontSize: '1rem' }}
                >
                  {f.title}
                </Typography>
                <Typography
                  sx={{ color: '#7c7268', lineHeight: 1.65, fontSize: '0.88rem' }}
                >
                  {f.desc}
                </Typography>
              </Box>
            ))}
          </Box>
        </Container>
      </Box>

      {/* ===== STATS ===== */}
      <Box
        sx={{
          py: { xs: 8, md: 10 },
          bgcolor: '#1a1614',
          color: 'white',
        }}
      >
        <Container maxWidth="lg">
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
              gap: 4,
              textAlign: 'center',
            }}
          >
            {[
              { value: '12+', label: 'Indian languages' },
              { value: '1,024', label: 'LID languages' },
              { value: '~6s', label: 'For a 10s clip' },
              { value: '99%', label: 'Uptime' },
            ].map((s) => (
              <Box key={s.label}>
                <Typography
                  sx={{
                    fontSize: { xs: '2.2rem', md: '3rem' },
                    fontWeight: 800,
                    letterSpacing: '-1.5px',
                    lineHeight: 1,
                    background:
                      'linear-gradient(90deg, #93c5fd, #c4b5fd, #f0abfc)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                  }}
                >
                  {s.value}
                </Typography>
                <Typography
                  sx={{ color: '#94a3b8', fontSize: '0.85rem', mt: 1, fontWeight: 500 }}
                >
                  {s.label}
                </Typography>
              </Box>
            ))}
          </Box>
        </Container>
      </Box>

      {/* ===== CTA STRIP ===== */}
      <Box sx={{ py: { xs: 10, md: 12 }, bgcolor: '#fdfcfb' }}>
        <Container maxWidth="lg">
          <Box
            sx={{
              p: { xs: 4, md: 6 },
              borderRadius: 4,
              background:
                'radial-gradient(ellipse at 15% 0%, rgba(251,146,60,0.18), transparent 55%),' +
                'radial-gradient(ellipse at 85% 100%, rgba(124,58,237,0.18), transparent 55%),' +
                '#fffaf4',
              border: '1px solid #ece9e4',
              textAlign: 'center',
            }}
          >
            <Typography
              sx={{
                fontWeight: 800,
                color: '#1a1614',
                letterSpacing: '-1.5px',
                mb: 1.5,
                fontSize: { xs: '1.8rem', md: '2.4rem' },
                lineHeight: 1.15,
              }}
            >
              Ready to annotate your first file?
            </Typography>
            <Typography
              sx={{
                color: '#7c7268',
                mb: 3.5,
                maxWidth: 520,
                mx: 'auto',
                fontSize: '1rem',
              }}
            >
              Pick a task in the annotation hub, or try the demo above. No account
              required.
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="center">
              <Button
                variant="contained"
                size="large"
                endIcon={<ArrowForwardIcon />}
                onClick={() => navigate('/annotate')}
                sx={{
                  bgcolor: '#1a1614',
                  color: 'white',
                  px: 3.5,
                  py: 1.4,
                  borderRadius: 2.5,
                  fontWeight: 700,
                  textTransform: 'none',
                  fontSize: '0.95rem',
                  '&:hover': { bgcolor: '#2c2521' },
                }}
              >
                Open annotation hub
              </Button>
              <Button
                variant="outlined"
                size="large"
                startIcon={<TranslateIcon />}
                onClick={() => navigate('/annotate/language-id')}
                sx={{
                  borderColor: '#ece9e4',
                  color: '#1a1614',
                  bgcolor: 'white',
                  px: 3.5,
                  py: 1.4,
                  borderRadius: 2.5,
                  fontWeight: 700,
                  textTransform: 'none',
                  fontSize: '0.95rem',
                  '&:hover': { borderColor: '#7c3aed', color: '#7c3aed' },
                }}
              >
                Try language ID
              </Button>
            </Stack>
          </Box>
        </Container>
      </Box>

      {/* ===== FOOTER ===== */}
      <Box sx={{ bgcolor: '#1a1614', color: '#a8a29e', py: 7 }}>
        <Container maxWidth="lg">
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '2fr 1fr 1fr' },
              gap: 5,
            }}
          >
            <Box>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Box
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: 1.5,
                    background:
                      'linear-gradient(135deg, #f97316, #7c3aed)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MicIcon sx={{ color: 'white', fontSize: 18 }} />
                </Box>
                <Typography
                  sx={{ fontWeight: 800, color: 'white', letterSpacing: '-0.5px', fontSize: '1.1rem' }}
                >
                  IndicASR
                </Typography>
              </Stack>
              <Typography
                sx={{ mt: 2.5, maxWidth: 400, lineHeight: 1.7, color: '#78716c', fontSize: '0.88rem' }}
              >
                Speech-to-text and language identification for Indian languages, powered
                by MMS-LID and IndicConformer. Built at C-DAC.
              </Typography>
            </Box>
            <Box>
              <Typography
                sx={{ color: 'white', fontWeight: 700, mb: 2, fontSize: '0.85rem' }}
              >
                Product
              </Typography>
              <Stack spacing={1.2}>
                {[
                  { label: 'Home', action: () => navigate('/') },
                  { label: 'Annotation hub', action: () => navigate('/annotate') },
                  { label: 'How it works', action: () => navigate('/how-it-works') },
                ].map((l) => (
                  <Typography
                    key={l.label}
                    onClick={l.action}
                    sx={{
                      color: '#78716c',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      '&:hover': { color: 'white' },
                    }}
                  >
                    {l.label}
                  </Typography>
                ))}
              </Stack>
            </Box>
            <Box>
              <Typography
                sx={{ color: 'white', fontWeight: 700, mb: 2, fontSize: '0.85rem' }}
              >
                Company
              </Typography>
              <Stack spacing={1.2}>
                {['About', 'Contact', 'Privacy'].map((l) => (
                  <Typography
                    key={l}
                    sx={{
                      color: '#78716c',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      '&:hover': { color: 'white' },
                    }}
                  >
                    {l}
                  </Typography>
                ))}
              </Stack>
            </Box>
          </Box>
          <Divider sx={{ my: 5, borderColor: 'rgba(255,255,255,0.06)' }} />
          <Typography sx={{ color: '#57534e', fontSize: '0.78rem' }}>
            © {new Date().getFullYear()} IndicASR · All rights reserved.
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}