import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Translate as TranslateIcon,
  RecordVoiceOver as RecordVoiceOverIcon,
  GraphicEq as GraphicEqIcon,
  Download as DownloadIcon,
  Inbox as InboxIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import './DashboardPage.css';

const API_BASE = 'http://localhost:8000';

type Kind = 'language-id' | 'speech-to-text' | 'voice-cloning';

interface Annotation {
  id: number;
  kind: Kind;
  file_name: string;
  language: string;
  detail: string;
  created_at: string;
}

const KIND_LABEL: Record<Kind, string> = {
  'language-id': 'Language ID',
  'speech-to-text': 'Speech-to-text',
  'voice-cloning': 'Voice cloning',
};

const KIND_CLASS: Record<Kind, string> = {
  'language-id': 'lid',
  'speech-to-text': 'stt',
  'voice-cloning': 'vc',
};

const KIND_ICON: Record<Kind, React.ReactNode> = {
  'language-id': <TranslateIcon fontSize="small" />,
  'speech-to-text': <RecordVoiceOverIcon fontSize="small" />,
  'voice-cloning': <GraphicEqIcon fontSize="small" />,
};

function timeAgo(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const diff = Math.max(0, Date.now() - t);
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  return new Date(iso).toLocaleDateString();
}

export default function DashboardPage() {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState<Annotation[] | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | Kind>('all');

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetch(`${API_BASE}/annotations`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<Annotation[]>;
      })
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load');
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const filtered =
    items === null
      ? null
      : filter === 'all'
        ? items
        : items.filter((a) => a.kind === filter);

  const counts = {
    total: items?.length ?? 0,
    lid: items?.filter((a) => a.kind === 'language-id').length ?? 0,
    stt: items?.filter((a) => a.kind === 'speech-to-text').length ?? 0,
    vc: items?.filter((a) => a.kind === 'voice-cloning').length ?? 0,
  };

  const languages = new Set(
    (items ?? []).map((a) => a.language).filter(Boolean)
  );

  const handleExport = () => {
    if (!items) return;
    const blob = new Blob([JSON.stringify(items, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `annotations_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="db-root">
      <div className="db-topbar">
        <div className="db-topbar-inner">
          <div className="db-topbar-left">
            <h1 className="db-title">Dashboard</h1>
          </div>
          {user && <span className="db-user-chip">{user.email}</span>}
        </div>
      </div>

      <div className="db-container">
        <div className="db-hero">
          <h2 className="db-hero-title">
            Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}.
          </h2>
          <p className="db-hero-sub">
            Everything you have saved across the three annotation tasks.
          </p>
        </div>

        {error && <div className="db-error">Could not load annotations: {error}</div>}

        {/* Stats */}
        <div className="db-stats">
          <div className="db-stat" style={{ ['--stat-color' as any]: '#1a1614' }}>
            <p className="db-stat-label">Total saved</p>
            <p className="db-stat-value">{counts.total}</p>
          </div>
          <div className="db-stat" style={{ ['--stat-color' as any]: '#f43f5e' }}>
            <p className="db-stat-label">Language ID</p>
            <p className="db-stat-value">{counts.lid}</p>
          </div>
          <div className="db-stat" style={{ ['--stat-color' as any]: '#7c3aed' }}>
            <p className="db-stat-label">Speech-to-text</p>
            <p className="db-stat-value">{counts.stt}</p>
          </div>
          <div className="db-stat" style={{ ['--stat-color' as any]: '#06b6d4' }}>
            <p className="db-stat-label">Languages seen</p>
            <p className="db-stat-value">{languages.size}</p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="db-toolbar">
          <div className="db-filter-group">
            <button
              className={`db-filter${filter === 'all' ? ' active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All
            </button>
            <button
              className={`db-filter${filter === 'language-id' ? ' active' : ''}`}
              onClick={() => setFilter('language-id')}
            >
              Language ID
            </button>
            <button
              className={`db-filter${filter === 'speech-to-text' ? ' active' : ''}`}
              onClick={() => setFilter('speech-to-text')}
            >
              Speech-to-text
            </button>
            <button
              className={`db-filter${filter === 'voice-cloning' ? ' active' : ''}`}
              onClick={() => setFilter('voice-cloning')}
            >
              Voice cloning
            </button>
          </div>
          <div className="db-spacer" />
          <button
            className="db-btn"
            onClick={handleExport}
            disabled={!items || items.length === 0}
          >
            <DownloadIcon fontSize="small" />
            Export JSON
          </button>
        </div>

        {/* List */}
        {filtered === null ? (
          <div className="db-list">
            <div className="db-skeleton" />
            <div className="db-skeleton" />
            <div className="db-skeleton" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="db-empty">
            <InboxIcon className="db-empty-icon" />
            <p className="db-empty-title">
              {items && items.length > 0
                ? 'No annotations in this category yet'
                : 'No saved annotations yet'}
            </p>
            <p className="db-empty-sub">
              Open one of the annotation tasks and save your first file. It will appear
              here.
            </p>
            <div className="db-empty-actions">
              <button
                className="db-btn"
                onClick={() => navigate('/annotate/language-id')}
              >
                <TranslateIcon fontSize="small" />
                Language ID
              </button>
              <button
                className="db-btn"
                onClick={() => navigate('/annotate/speech-to-text')}
              >
                <RecordVoiceOverIcon fontSize="small" />
                Speech-to-text
              </button>
            </div>
          </div>
        ) : (
          <div className="db-list">
            {filtered.map((a) => (
              <div key={a.id} className="db-row">
                <div className={`db-row-icon ${KIND_CLASS[a.kind]}`}>
                  {KIND_ICON[a.kind]}
                </div>
                <div className="db-row-main">
                  <p className="db-row-file">{a.file_name}</p>
                  <p className="db-row-detail">
                    {KIND_LABEL[a.kind]}
                    {a.detail ? ` · ${a.detail}` : ''}
                  </p>
                </div>
                <div className="db-row-meta">
                  {a.language && <span className="db-row-lang">{a.language}</span>}
                  <span className="db-row-time">{timeAgo(a.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}