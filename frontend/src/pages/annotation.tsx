import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  CardActionArea,
  Stack,
  Chip,
  Button,
} from '@mui/material';
import {
  Translate as TranslateIcon,
  RecordVoiceOver as RecordVoiceOverIcon,
  GraphicEq as GraphicEqIcon,
  ArrowForward as ArrowForwardIcon,
  AutoAwesome as AutoAwesomeIcon,
  Verified as VerifiedIcon,
  Speed as SpeedIcon,
  CloudUpload as CloudUploadIcon,
} from '@mui/icons-material';

interface TaskCard {
  key: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  gradient: string;
  glow: string;
  bullets: string[];
  route?: string;
  comingSoon?: boolean;
}

const tasks: TaskCard[] = [
  {
    key: 'language-id',
    title: 'Language Identification',
    description:
      'Upload a clip and let the model predict the spoken Indian language. You confirm or correct the label, and every correction is logged.',
    icon: <TranslateIcon sx={{ fontSize: 26 }} />,
    gradient: 'linear-gradient(135deg, #fb923c 0%, #f43f5e 55%, #d946ef 100%)',
    glow: 'rgba(244, 63, 94, 0.18)',
    bullets: ['Top-5 predictions', 'Confidence ring', 'Correction logging'],
    route: '/annotate/language-id',
  },
  {
    key: 'speech-to-text',
    title: 'Speech-to-Text',
    description:
      'Upload or record audio. Whisper drafts a transcript and a language guess; you review, edit, and save. Supports seven Indian languages.',
    icon: <RecordVoiceOverIcon sx={{ fontSize: 26 }} />,
    gradient: 'linear-gradient(135deg, #d97706 0%, #7c3aed 55%, #0d9488 100%)',
    glow: 'rgba(124, 58, 237, 0.18)',
    bullets: ['Real waveform', 'Editable transcript', 'Batch-ready'],
    route: '/annotate/speech-to-text',
  },
  {
    key: 'voice-cloning',
    title: 'Voice Cloning',
    description:
      'Collect and validate speaker recordings for voice cloning datasets. Curate a clean, consent-verified speaker set before training.',
    icon: <GraphicEqIcon sx={{ fontSize: 26 }} />,
    gradient: 'linear-gradient(135deg, #6366f1 0%, #06b6d4 100%)',
    glow: 'rgba(6, 182, 212, 0.18)',
    bullets: ['Speaker enrolment', 'Duration metering', 'Consent checks'],
    route: '/annotate/voice-cloning',
  },
];

const STEPS = [
  {
    n: 1,
    title: 'Pick a task',
    desc: 'Language ID, speech-to-text, or voice cloning.',
    color: '#f43f5e',
  },
  {
    n: 2,
    title: 'Model drafts',
    desc: 'The AI produces a first pass — label, transcript, or speaker set.',
    color: '#7c3aed',
  },
  {
    n: 3,
    title: 'You confirm',
    desc: 'Correct what is wrong, save. The correction is logged.',
    color: '#0d9488',
  },
];

export default function AnnotationPage() {
  const navigate = useNavigate();

  return (
    <Box sx={{ bgcolor: '#fdfcfb', minHeight: '100vh' }}>
      {/* ============ HERO ============ */}
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          pt: { xs: 8, md: 12 },
          pb: { xs: 8, md: 12 },
          background:
            'radial-gradient(ellipse at 15% 0%, rgba(251,146,60,0.18), transparent 55%),' +
            'radial-gradient(ellipse at 85% 10%, rgba(124,58,237,0.16), transparent 55%),' +
            'radial-gradient(ellipse at 50% 100%, rgba(13,148,136,0.12), transparent 60%),' +
            'linear-gradient(180deg, #fffaf4 0%, #fdfcfb 100%)',
          borderBottom: '1px solid #ece9e4',
        }}
      >
        <Container maxWidth="lg">
          <Box sx={{ textAlign: 'center', maxWidth: 760, mx: 'auto' }}>
            <Chip
              icon={<AutoAwesomeIcon sx={{ fontSize: 16, color: '#7c3aed !important' }} />}
              label="AI-assisted annotation"
              sx={{
                mb: 3,
                bgcolor: 'rgba(255,255,255,0.75)',
                border: '1px solid #ece9e4',
                fontWeight: 600,
                color: '#7c7268',
                backdropFilter: 'blur(6px)',
              }}
            />
            <Typography
              variant="h2"
              sx={{
                fontWeight: 800,
                fontSize: { xs: '2.4rem', md: '3.6rem' },
                letterSpacing: '-2px',
                lineHeight: 1.05,
                color: '#1a1614',
                mb: 2,
              }}
            >
              The <Box component="span" sx={{ color: '#f43f5e' }}>annotation</Box>{' '}
              <Box component="span" sx={{ color: '#7c3aed' }}>hub</Box>{' '}
              <Box component="span" sx={{ color: '#0d9488' }}>for Indian speech.</Box>
            </Typography>
            <Typography
              variant="h6"
              sx={{
                color: '#7c7268',
                fontWeight: 400,
                lineHeight: 1.65,
                fontSize: { xs: '1rem', md: '1.15rem' },
                mb: 4,
                maxWidth: 620,
                mx: 'auto',
              }}
            >
              Three annotation tasks, one workspace. Every task pre-labels with an AI
              model, then asks you to confirm — so your corrections become the ground
              truth, and the model's accuracy gets measured for free.
            </Typography>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              justifyContent="center"
            >
              <Button
                variant="contained"
                size="large"
                endIcon={<ArrowForwardIcon />}
                onClick={() => navigate('/annotate/speech-to-text')}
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
                Start with speech-to-text
              </Button>
              <Button
                variant="outlined"
                size="large"
                onClick={() => navigate('/annotate/language-id')}
                sx={{
                  borderColor: '#ece9e4',
                  color: '#1a1614',
                  px: 3.5,
                  py: 1.4,
                  borderRadius: 2.5,
                  fontWeight: 700,
                  textTransform: 'none',
                  fontSize: '0.95rem',
                  bgcolor: 'rgba(255,255,255,0.6)',
                  '&:hover': { borderColor: '#f43f5e', color: '#f43f5e' },
                }}
              >
                Try language ID
              </Button>
            </Stack>
          </Box>
        </Container>
      </Box>

      {/* ============ TASK CARDS ============ */}
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 8 } }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
          {tasks.map((task) => (
            <Card
              key={task.key}
              elevation={0}
              sx={{
                flex: 1,
                borderRadius: 4,
                border: '1px solid #ece9e4',
                bgcolor: 'white',
                overflow: 'hidden',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: `0 24px 48px -20px ${task.glow}`,
                },
              }}
            >
              {/* Gradient banner */}
              <Box
                sx={{
                  height: 92,
                  background: task.gradient,
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'flex-end',
                  px: 3,
                  pb: 2,
                }}
              >
                {/* Decorative circles */}
                <Box
                  sx={{
                    position: 'absolute',
                    top: -30,
                    right: -30,
                    width: 120,
                    height: 120,
                    borderRadius: '50%',
                    bgcolor: 'rgba(255,255,255,0.12)',
                  }}
                />
                <Box
                  sx={{
                    position: 'absolute',
                    top: 20,
                    right: 40,
                    width: 60,
                    height: 60,
                    borderRadius: '50%',
                    bgcolor: 'rgba(255,255,255,0.1)',
                  }}
                />
                <Box
                  sx={{
                    width: 52,
                    height: 52,
                    borderRadius: 2,
                    bgcolor: 'rgba(255,255,255,0.92)',
                    color: '#1a1614',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 8px 20px -8px rgba(0,0,0,0.25)',
                    position: 'relative',
                    zIndex: 1,
                  }}
                >
                  {task.icon}
                </Box>
                {task.comingSoon && (
                  <Chip
                    label="Coming soon"
                    size="small"
                    sx={{
                      position: 'absolute',
                      top: 14,
                      right: 14,
                      bgcolor: 'rgba(255,255,255,0.85)',
                      color: '#1a1614',
                      fontWeight: 700,
                      fontSize: '0.7rem',
                      height: 22,
                    }}
                  />
                )}
              </Box>

              <CardActionArea
                disabled={task.comingSoon}
                onClick={() => task.route && navigate(task.route)}
                sx={{ p: 0, '& .MuiCardActionArea-focusHighlight': { display: 'none' } }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 800,
                      color: '#1a1614',
                      letterSpacing: '-0.6px',
                      mb: 1,
                    }}
                  >
                    {task.title}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ color: '#7c7268', mb: 2.5, lineHeight: 1.7, fontSize: '0.9rem' }}
                  >
                    {task.description}
                  </Typography>

                  <Stack spacing={0.8} sx={{ mb: 2.5 }}>
                    {task.bullets.map((b) => (
                      <Stack key={b} direction="row" alignItems="center" spacing={1}>
                        <VerifiedIcon sx={{ fontSize: 15, color: '#a8a29e' }} />
                        <Typography variant="caption" sx={{ color: '#7c7268', fontSize: '0.78rem' }}>
                          {b}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>

                  {task.comingSoon ? (
                    <Button
                      variant="outlined"
                      size="small"
                      sx={{
                        textTransform: 'none',
                        fontWeight: 700,
                        borderColor: '#ece9e4',
                        color: '#1a1614',
                        '&:hover': { borderColor: '#06b6d4', color: '#06b6d4' },
                      }}
                    >
                      Join waitlist
                    </Button>
                  ) : (
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={0.6}
                      sx={{ color: '#1a1614', fontWeight: 700, fontSize: '0.85rem' }}
                    >
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                        Open task
                      </Typography>
                      <ArrowForwardIcon sx={{ fontSize: 16 }} />
                    </Stack>
                  )}
                </CardContent>
              </CardActionArea>
            </Card>
          ))}
        </Stack>
      </Container>

      {/* ============ HOW IT WORKS ============ */}
      <Box sx={{ bgcolor: '#fffaf4', borderTop: '1px solid #ece9e4', borderBottom: '1px solid #ece9e4', py: { xs: 6, md: 8 } }}>
        <Container maxWidth="lg">
          <Box sx={{ mb: 5 }}>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 800,
                color: '#1a1614',
                letterSpacing: '-1px',
                fontSize: { xs: '1.6rem', md: '2rem' },
                mb: 1,
              }}
            >
              How annotation works here
            </Typography>
            <Typography variant="body1" sx={{ color: '#7c7268', maxWidth: 600 }}>
              Every task follows the same three-step pattern, so your team only has to
              learn one workflow.
            </Typography>
          </Box>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
            {STEPS.map((s) => (
              <Box
                key={s.n}
                sx={{
                  flex: 1,
                  p: 3,
                  bgcolor: 'white',
                  borderRadius: 3,
                  border: '1px solid #ece9e4',
                  position: 'relative',
                  overflow: 'hidden',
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
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    bgcolor: `${s.color}18`,
                    color: s.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '0.9rem',
                    mb: 2,
                  }}
                >
                  {s.n}
                </Box>
                <Typography sx={{ fontWeight: 700, color: '#1a1614', mb: 0.5, fontSize: '0.95rem' }}>
                  {s.title}
                </Typography>
                <Typography variant="body2" sx={{ color: '#7c7268', lineHeight: 1.6, fontSize: '0.85rem' }}>
                  {s.desc}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Container>
      </Box>

      {/* ============ RECENT ACTIVITY ============ */}
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 8 } }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1.4fr 1fr' },
            gap: 3,
          }}
        >
          <Box>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 800,
                color: '#1a1614',
                letterSpacing: '-1px',
                fontSize: { xs: '1.4rem', md: '1.7rem' },
                mb: 1,
              }}
            >
              Your recent activity
            </Typography>
            <Typography variant="body2" sx={{ color: '#7c7268', mb: 3 }}>
              Everything you save across the three tasks shows up here, so you can pick
              up where you left off.
            </Typography>
            <Stack spacing={1.5}>
              {[
                {
                  label: 'Language ID · 10013.mp3',
                  detail: 'Hindi · confirmed',
                  time: '3 minutes ago',
                  color: '#f43f5e',
                  icon: <TranslateIcon sx={{ fontSize: 16 }} />,
                },
                {
                  label: 'Speech-to-text · interview_02.wav',
                  detail: 'Transcript saved · 312 words',
                  time: '1 hour ago',
                  color: '#7c3aed',
                  icon: <RecordVoiceOverIcon sx={{ fontSize: 16 }} />,
                },
                {
                  label: 'Language ID · 10013 (2).mp3',
                  detail: 'Punjabi · corrected from Hindi',
                  time: 'Yesterday',
                  color: '#f43f5e',
                  icon: <TranslateIcon sx={{ fontSize: 16 }} />,
                },
              ].map((a) => (
                <Box
                  key={a.label}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    p: 2,
                    bgcolor: 'white',
                    borderRadius: 2.5,
                    border: '1px solid #ece9e4',
                    transition: 'border-color 0.15s ease',
                    '&:hover': { borderColor: '#d6cfc6' },
                  }}
                >
                  <Box
                    sx={{
                      width: 34,
                      height: 34,
                      borderRadius: 1.5,
                      bgcolor: `${a.color}18`,
                      color: a.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {a.icon}
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      sx={{
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        color: '#1a1614',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {a.label}
                    </Typography>
                    <Typography sx={{ fontSize: '0.75rem', color: '#7c7268' }}>
                      {a.detail}
                    </Typography>
                  </Box>
                  <Typography
                    sx={{
                      fontSize: '0.72rem',
                      color: '#a8a29e',
                      flexShrink: 0,
                      ml: 1,
                    }}
                  >
                    {a.time}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Box>

          {/* Side panel — mini onboarding */}
          <Box
            sx={{
              p: 3,
              borderRadius: 3,
              background:
                'radial-gradient(ellipse at 0% 0%, rgba(251,146,60,0.16), transparent 60%),' +
                'radial-gradient(ellipse at 100% 100%, rgba(124,58,237,0.16), transparent 60%),' +
                '#fffaf4',
              border: '1px solid #ece9e4',
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: 2,
                bgcolor: '#1a1614',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mb: 2,
              }}
            >
              <SpeedIcon />
            </Box>
            <Typography sx={{ fontWeight: 800, color: '#1a1614', fontSize: '1.05rem', mb: 1 }}>
              New here?
            </Typography>
            <Typography variant="body2" sx={{ color: '#7c7268', lineHeight: 1.65, mb: 2.5 }}>
              Most teams start with speech-to-text on 10–20 short clips. That gives you a
              feel for the model, a baseline error rate, and your first batch of
              corrections — in under an hour.
            </Typography>
            <Button
              fullWidth
              variant="contained"
              startIcon={<CloudUploadIcon />}
              onClick={() => navigate('/annotate/speech-to-text')}
              sx={{
                bgcolor: '#1a1614',
                color: 'white',
                borderRadius: 2,
                fontWeight: 700,
                textTransform: 'none',
                py: 1.1,
                '&:hover': { bgcolor: '#2c2521' },
              }}
            >
              Upload your first file
            </Button>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}