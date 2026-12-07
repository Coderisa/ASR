import { Routes, Route } from 'react-router-dom';
import { Box } from '@mui/material';
import Navbar from './components/Navbar';
import HomePage from './pages/home';
import LoginPage from './pages/login';
import SignupPage from './pages/signup';
import ProfilePage from './pages/profile';
import ProtectedRoute from './components/ProtectedRoute';
import HowItWorksPage from './pages/howitworks';
import AnnotationPage from './pages/annotation';
import SpeechToTextPage from './pages/SpeechToTextPage';
import ChatWidget from './components/ChatWidget';
import BatchManagerPage from './pages/BatchManagerPage';
import LanguageIdPage from './pages/LanguageIdPage';
import VoiceCloningPage from './pages/VoiceCloningPage';
import DashboardPage from './pages/DashboardPage';

function App() {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        width: '100vw',
        overflowX: 'hidden',
      }}
    >
      <Navbar />

      <Box component="main" sx={{ flexGrow: 1, width: '100%' }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/annotate" element={<AnnotationPage />} />
          <Route path="/annotate/speech-to-text" element={<SpeechToTextPage />} />
          <Route path="/annotate/voice-cloning" element={<VoiceCloningPage />} />
          <Route path="/annotate/language-id" element={<LanguageIdPage />} />
          <Route path="/annotate/batches" element={<BatchManagerPage />} />
          <Route path="/annotate/batches/:batchId" element={<BatchManagerPage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Catch-all: keep this LAST */}
          <Route path="*" element={<HomePage />} />
        </Routes>
      </Box>

      <ChatWidget />
    </Box>
  );
}

export default App;