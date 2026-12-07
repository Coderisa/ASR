import { useState } from 'react';
import {
  Box, Typography, TextField, Button, Card, CardContent,
  CircularProgress, Avatar, Stack, IconButton, Fab, Paper, Tooltip
} from '@mui/material';
import {
  Send as SendIcon, SmartToy as BotIcon, Person as UserIcon,
  Mic as MicIcon, Stop as StopIcon, Close as CloseIcon,
  Chat as ChatIcon, VolumeUp as VolumeIcon
} from '@mui/icons-material';
import axios from 'axios';
import { useRef, useEffect } from 'react';

interface Message {
  text: string;
  sender: 'user' | 'bot';
}

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { text: "Namaste! Main aapka AI assistant hoon. Aap mic dabakar ya type karke sawal pooch sakte hain.", sender: 'bot' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  
  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Voice Input Setup
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.lang = 'hi-IN';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
        // Auto send after voice input
        handleSend(transcript);
      };
      recognitionRef.current.onend = () => setIsListening(false);
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setInput('');
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  // Voice Output Function (Abhi yeh automatic nahi chalega)
  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'hi-IN';
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSend = async (overrideInput?: string) => {
    const messageText = overrideInput || input;
    if (!messageText.trim()) return;

    setMessages((prev) => [...prev, { text: messageText, sender: 'user' }]);
    setInput('');
    setLoading(true);

    try {
      const response = await axios.post('http://localhost:8000/chat', {
        query: messageText,
        stream: false
      });
      const botReply = response.data.answer || "Sorry, jawab nahi mila.";
      
      setMessages((prev) => [...prev, { text: botReply, sender: 'bot' }]);
      
      // YAHAN SE AUTO-SPEAK HATA DIYA GAYA HAI
      
    } catch (error) {
      setMessages((prev) => [...prev, { text: "Backend connect nahi hai. Server check karein.", sender: 'bot' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Chat Window */}
      {isOpen && (
        <Paper
          elevation={8}
          sx={{
            position: 'fixed',
            bottom: 90,
            right: 24,
            width: { xs: 'calc(100vw - 48px)', sm: 380 },
            height: 550,
            borderRadius: 4,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 9999,
          }}
        >
          {/* Header */}
          <Box sx={{ p: 2, bgcolor: '#0f172a', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Avatar sx={{ bgcolor: '#3b82f6', width: 32, height: 32 }}><BotIcon fontSize="small" /></Avatar>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>IndicASR Bot</Typography>
            </Stack>
            <IconButton size="small" onClick={() => setIsOpen(false)} sx={{ color: 'white' }}>
              <CloseIcon />
            </IconButton>
          </Box>

          {/* Messages */}
          <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 2, bgcolor: '#f1f5f9' }}>
            <Stack spacing={2}>
              {messages.map((msg, i) => (
                <Box key={i} sx={{ display: 'flex', justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start' }}>
                  <Box sx={{
                    p: 1.5, borderRadius: 2, maxWidth: '85%',
                    bgcolor: msg.sender === 'user' ? '#3b82f6' : 'white',
                    color: msg.sender === 'user' ? 'white' : 'text.primary',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.05)'
                  }}>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{msg.text}</Typography>
                    
                    {/* Speaker button - user click karega tabhi bolega */}
                    {msg.sender === 'bot' && (
                      <IconButton size="small" sx={{ mt: 0.5, p: 0.5 }} onClick={() => speakText(msg.text)}>
                        <VolumeIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    )}
                  </Box>
                </Box>
              ))}
              {loading && (
                <Box sx={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'white' }}>
                    <CircularProgress size={16} />
                  </Box>
                </Box>
              )}
              <div ref={messagesEndRef} />
            </Stack>
          </Box>

          {/* Input */}
          <Box sx={{ p: 1.5, bgcolor: 'white', borderTop: '1px solid #e2e8f0' }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <IconButton 
                onClick={toggleListening}
                sx={{ bgcolor: isListening ? '#ef4444' : '#e2e8f0', color: isListening ? 'white' : '#475569' }}
              >
                {isListening ? <StopIcon /> : <MicIcon />}
              </IconButton>
              <TextField
                fullWidth size="small" placeholder="Type a message..."
                value={input} onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                disabled={loading || isListening}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 4 } }}
              />
              <IconButton 
                onClick={() => handleSend()} 
                disabled={loading || !input.trim() || isListening}
                sx={{ bgcolor: '#0f172a', color: 'white', '&:hover': { bgcolor: '#1e293b' } }}
              >
                <SendIcon />
              </IconButton>
            </Stack>
          </Box>
        </Paper>
      )}

      {/* Floating Button */}
      <Tooltip title="Chat with AI">
        <Fab
          color="primary"
          onClick={() => setIsOpen(!isOpen)}
          sx={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            bgcolor: '#0f172a',
            '&:hover': { bgcolor: '#1e293b' },
            zIndex: 9999,
            width: 64,
            height: 64,
          }}
        >
          {isOpen ? <CloseIcon fontSize="large" /> : <ChatIcon fontSize="large" />}
        </Fab>
      </Tooltip>
    </>
  );
}