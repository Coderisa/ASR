import {
  Container,
  Card,
  CardContent,
  Typography,
  Button,
  Stack,
  Avatar,
  Divider,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Card elevation={2}>
        <CardContent sx={{ p: 4, textAlign: 'center' }}>
          <Avatar
            sx={{
              width: 80,
              height: 80,
              mx: 'auto',
              mb: 2,
              bgcolor: 'primary.main',
              fontSize: 32,
            }}
          >
            {user.name.charAt(0).toUpperCase()}
          </Avatar>

          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            {user.name}
          </Typography>

          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {user.email}
          </Typography>

          <Divider sx={{ my: 3 }} />

          <Stack spacing={2}>
            <Button variant="outlined" onClick={() => navigate('/')}>
              Go to Home
            </Button>
            <Button variant="contained" color="error" onClick={handleLogout}>
              Log out
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Container>
  );
}