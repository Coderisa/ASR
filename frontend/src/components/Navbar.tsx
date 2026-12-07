import { useState } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  IconButton,
  Avatar,
  Menu,
  MenuItem,
  Divider,
  ListItemIcon,
} from '@mui/material';
import {
  Logout as LogoutIcon,
  Dashboard as DashboardIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    handleMenuClose();
    navigate('/');
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid #e0e0e0',
      }}
    >
      <Toolbar
        disableGutters
        sx={{
          px: { xs: 2, md: 4 },
          minHeight: 72,
          width: '100%',
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        {/* LEFT: Logo */}
        <Box
          component={RouterLink}
          to="/"
          sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}
        >
          <Box
            component="img"
            src="/cdac-logo.png"
            alt="C-DAC Logo"
            sx={{ height: 40, mr: 1.5 }}
          />
          <Typography
            variant="h6"
            sx={{ fontWeight: 800, color: 'primary.main', letterSpacing: '-0.5px' }}
          >
            IndicASR
          </Typography>
        </Box>

        {/* CENTER: Navigation Links */}
        <Box
          sx={{
            display: { xs: 'none', md: 'flex' },
            gap: 2,
            flexGrow: 1,
            justifyContent: 'center',
          }}
        >
          <Button
            component={RouterLink}
            to="/"
            sx={{ color: 'text.primary', fontWeight: 600 }}
          >
            Home
          </Button>
          <Button
            component={RouterLink}
            to="/how-it-works"
            sx={{ color: 'text.secondary', fontWeight: 500 }}
          >
            How It Works
          </Button>
          <Button
            component={RouterLink}
            to="/annotate"
            sx={{ color: 'text.secondary', fontWeight: 500 }}
          >
            Annotate
          </Button>
          {user && (
            <Button
              component={RouterLink}
              to="/dashboard"
              sx={{ color: 'text.secondary', fontWeight: 500 }}
            >
              Dashboard
            </Button>
          )}
        </Box>

        {/* RIGHT: Auth */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {user ? (
            <>
              <IconButton onClick={handleMenuOpen} sx={{ p: 0.5 }}>
                <Avatar sx={{ bgcolor: 'primary.main', width: 36, height: 36 }}>
                  {user.name.charAt(0).toUpperCase()}
                </Avatar>
              </IconButton>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleMenuClose}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              >
                <Box sx={{ px: 2, py: 1 }}>
                  <Typography variant="subtitle2">{user.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {user.email}
                  </Typography>
                </Box>
                <Divider />
                <MenuItem
                  onClick={() => {
                    handleMenuClose();
                    navigate('/dashboard');
                  }}
                >
                  <ListItemIcon>
                    <DashboardIcon fontSize="small" />
                  </ListItemIcon>
                  Dashboard
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    handleMenuClose();
                    navigate('/profile');
                  }}
                >
                  <ListItemIcon>
                    <PersonIcon fontSize="small" />
                  </ListItemIcon>
                  Profile
                </MenuItem>
                <Divider />
                <MenuItem onClick={handleLogout}>
                  <ListItemIcon>
                    <LogoutIcon fontSize="small" />
                  </ListItemIcon>
                  Log out
                </MenuItem>
              </Menu>
            </>
          ) : (
            <>
              <Button
                component={RouterLink}
                to="/login"
                sx={{ color: 'text.primary', fontWeight: 600 }}
              >
                Log in
              </Button>
              <Button
                variant="contained"
                component={RouterLink}
                to="/signup"
                sx={{
                  borderRadius: 99,
                  px: 3,
                  boxShadow: '0 4px 14px 0 rgba(21,101,192,0.39)',
                }}
              >
                Sign up
              </Button>
            </>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
}