import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box, Container, Typography, Button, Card, CardContent, TextField, MenuItem,
  Stack, Alert, Chip, IconButton, Divider,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  ArrowForward as ArrowForwardIcon,
  FolderOpen as FolderOpenIcon,
} from '@mui/icons-material';
import { useSnackbar } from 'notistack';

const LANGUAGES = [
  { code: 'hi', label: 'Hindi (हिन्दी)' },
  { code: 'mr', label: 'Marathi (मराठी)' },
  { code: 'pa', label: 'Punjabi (ਪੰਜਾਬੀ)' },
  { code: 'bn', label: 'Bengali (বাংলা)' },
  { code: 'ta', label: 'Tamil (தமிழ்)' },
  { code: 'te', label: 'Telugu (తెలుగు)' },
  { code: 'en', label: 'English' },
];

interface Batch {
  id: string;
  name: string;
  language: string;
  createdAt: string;
  files: string[]; // file names stored as strings for now
}

const STORAGE_KEY = 'indic-asr-batches';

export default function BatchManagerPage() {
  const { enqueueSnackbar } = useSnackbar();
  const navigate = useNavigate();
  const { batchId } = useParams<{ batchId: string }>();

  const [batches, setBatches] = useState<Batch[]>([]);
  const [newName, setNewName] = useState('');
  const [newLanguage, setNewLanguage] = useState('hi');

  // Load from localStorage on mount
  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        setBatches(JSON.parse(raw));
      } catch {
        // ignore corrupt storage
      }
    }
  }, []);

  // Persist on change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(batches));
  }, [batches]);

  const activeBatch = batches.find((b) => b.id === batchId) || null;

  const createBatch = () => {
    if (!newName.trim()) {
      enqueueSnackbar('Batch name is required.', { variant: 'warning' });
      return;
    }
    const batch: Batch = {
      id: `${newLanguage}-${Date.now()}`,
      name: newName.trim(),
      language: newLanguage,
      createdAt: new Date().toISOString(),
      files: [],
    };
    setBatches([batch, ...batches]);
    setNewName('');
    enqueueSnackbar('Batch created.', { variant: 'success' });
  };

  const deleteBatch = (id: string) => {
    setBatches(batches.filter((b) => b.id !== id));
    enqueueSnackbar('Batch deleted.', { variant: 'info' });
  };

  // If the URL contains a batchId, show that batch's detail view
  if (batchId) {
    if (!activeBatch) {
      return (
        <Container maxWidth="md" sx={{ py: 8 }}>
          <Alert severity="warning">Batch not found.</Alert>
          <Button sx={{ mt: 2 }} onClick={() => navigate('/annotate/batches')}>
            Back to batches
          </Button>
        </Container>
      );
    }

    return (
      <Box sx={{ bgcolor: '#f8fafc', minHeight: '100vh', py: 8 }}>
        <Container maxWidth="md">
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
            <IconButton size="small" onClick={() => navigate('/annotate/batches')}>
              <ArrowForwardIcon sx={{ transform: 'rotate(180deg)' }} />
            </IconButton>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              Back to all batches
            </Typography>
          </Stack>

          <Typography variant="h3" sx={{ fontWeight: 800, color: '#0f172a', mb: 1 }}>
            {activeBatch.name}
          </Typography>
          <Chip
            label={LANGUAGES.find((l) => l.code === activeBatch.language)?.label}
            sx={{ mb: 4, bgcolor: '#eff6ff', color: '#1d4ed8', fontWeight: 600 }}
          />

          <Card elevation={0} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', mb: 3 }}>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                Files in this batch
              </Typography>
              {activeBatch.files.length === 0 ? (
                <Typography variant="body2" sx={{ color: '#64748b' }}>
                  No files yet. Open the speech-to-text page with this batch selected and save a file.
                </Typography>
              ) : (
                <Stack spacing={1}>
                  {activeBatch.files.map((f) => (
                    <Box
                      key={f}
                      sx={{
                        p: 1.5,
                        bgcolor: '#f8fafc',
                        borderRadius: 1.5,
                        fontSize: 14,
                        fontFamily: 'monospace',
                      }}
                    >
                      {f}
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>

          <Button
            variant="contained"
            endIcon={<FolderOpenIcon />}
            onClick={() =>
              navigate(`/annotate/speech-to-text?batchId=${activeBatch.id}`)
            }
            sx={{ bgcolor: '#0f172a', fontWeight: 700, textTransform: 'none' }}
          >
            Add a file to this batch
          </Button>
        </Container>
      </Box>
    );
  }

  // Default view: list of batches + create form
  return (
    <Box sx={{ bgcolor: '#f8fafc', minHeight: '100vh', py: 8 }}>
      <Container maxWidth="md">
        <Box sx={{ mb: 6 }}>
          <Typography variant="h3" sx={{ fontWeight: 800, color: '#0f172a', mb: 1 }}>
            Batches
          </Typography>
          <Typography variant="h6" sx={{ color: '#64748b', fontWeight: 400 }}>
            Group files by language, then annotate them one by one.
          </Typography>
        </Box>

        {/* Create batch */}
        <Card elevation={0} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', mb: 4 }}>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
              Create a new batch
            </Typography>
            <Stack spacing={2}>
              <TextField
                label="Batch name"
                size="small"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. legal-hindi-2024-06"
              />
              <TextField
                select
                label="Language"
                size="small"
                value={newLanguage}
                onChange={(e) => setNewLanguage(e.target.value)}
              >
                {LANGUAGES.map((l) => (
                  <MenuItem key={l.code} value={l.code}>
                    {l.label}
                  </MenuItem>
                ))}
              </TextField>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={createBatch}
                sx={{ bgcolor: '#10b981', fontWeight: 700, textTransform: 'none' }}
              >
                Create batch
              </Button>
            </Stack>
          </CardContent>
        </Card>

        <Divider sx={{ mb: 3 }} />

        {/* List batches */}
        <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
          Existing batches
        </Typography>
        {batches.length === 0 ? (
          <Typography variant="body2" sx={{ color: '#64748b' }}>
            No batches yet.
          </Typography>
        ) : (
          <Stack spacing={2}>
            {batches.map((b) => (
              <Card
                key={b.id}
                elevation={0}
                sx={{
                  borderRadius: 3,
                  border: '1px solid #e2e8f0',
                  '&:hover': { borderColor: '#cbd5e1' },
                }}
              >
                <CardContent>
                  <Stack direction="row" alignItems="center" justifyContent="space-between">
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        {b.name}
                      </Typography>
                      <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
                        <Chip
                          size="small"
                          label={LANGUAGES.find((l) => l.code === b.language)?.label}
                          sx={{ bgcolor: '#eff6ff', color: '#1d4ed8', fontWeight: 600 }}
                        />
                        <Chip
                          size="small"
                          label={`${b.files.length} file${b.files.length === 1 ? '' : 's'}`}
                          sx={{ bgcolor: '#f1f5f9', fontWeight: 600 }}
                        />
                      </Stack>
                    </Box>
                    <Stack direction="row" spacing={1}>
                      <Button
                        size="small"
                        endIcon={<ArrowForwardIcon />}
                        onClick={() => navigate(`/annotate/batches/${b.id}`)}
                        sx={{ textTransform: 'none', fontWeight: 600 }}
                      >
                        Open
                      </Button>
                      <IconButton size="small" onClick={() => deleteBatch(b.id)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}
      </Container>
    </Box>
  );
}