import { useState, useRef, useEffect } from 'react';
import {
  Box, Container, Typography, TextField, Button, Card, CardContent,
  CircularProgress, Avatar, Stack, IconButton, Tooltip,
} from '@mui/material';
import {
  Send as SendIcon, SmartToy as BotIcon, Person as UserIcon,
  Mic as MicIcon, Stop as StopIcon, VolumeUp as VolumeIcon
} from '@mui/icons-material';
import axios from 'axios';

interface Message {
  text: string;
  sender: 'user' | 'bot';
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    { text: "Namaste! Main aapka Voice Assistant hoon. Aap mic dabakar bolein ya type karein.", sender: 'bot' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Voice States
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // --- 1. SPEECH TO TEXT (MICROPHONE) SETUP ---
  useEffect(() => {
    // Browser compatibility check
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'hi-IN'; // Default Hindi (aap badal sakte hain)

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
        // Automatically send message after speaking
        handleSend(transcript);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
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

  // --- 2. TEXT TO SPEECH (BOT SPEAKING) ---
  const speakText = (text: string, lang: string = 'hi-IN') => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // Stop any ongoing speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang; // Hindi voice
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  // --- 3. HANDLE SEND MESSAGE ---
  const handleSend = async (overrideInput?: string) => {
    const messageText = overrideInput || input;
    if (!messageText.trim()) return;

    const userMessage: Message = { text: messageText, sender: 'user' };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      // RAGMill Backend Call
      const response = await axios.post('http://localhost:8000/chat', {
        query: userMessage.text,
        stream: false
      });

      const botReply = response.data.answer || "Sorry, mujhe jawab nahi mila.";
      
      const botMessage: Message = { text: botReply, sender: 'bot' };
      setMessages((prev) => [...prev, botMessage]);

      // Bot bol kar jawab dega
      speakText(botReply);

    } catch (error) {
      console.error("Chat Error:", error);
      const errorMessage: Message = { 
        text: "Backend se connect nahi ho paya. Kya server chal raha hai?", 
        sender: 'bot' 
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Box sx={{ bgcolor: '#f8fafc', minHeight: '100vh', py: 6, display: 'flex', justifyContent: 'center' }}>
      <Container maxWidth="md">
        <Card elevation={3} sx={{ borderRadius: 4, height: '85vh', display: 'flex', flexDirection: 'column' }}>
          
          {/* Header */}
          <Box sx={{ p: 2, bgcolor: '#0f172a', color: 'white', borderTopLeftRadius: 16, borderTopRightRadius: 16 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <Avatar sx={{ bgcolor: '#3b82f6' }}><BotIcon /></Avatar>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>IndicASR Voice Bot</Typography>
                <Typography variant="caption" sx={{ color: '#94a3b8' }}>Speak or type to interact</Typography>
              </Box>
            </Stack>
          </Box>

          {/* Chat Area */}
          <CardContent sx={{ flexGrow: 1, overflowY: 'auto', bgcolor: '#f1f5f9', p: 3 }}>
            <Stack spacing={2}>
              {messages.map((msg, index) => (
                <Box key={index} sx={{ display: 'flex', justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start' }}>
                  <Stack direction={msg.sender === 'user' ? 'row-reverse' : 'row'} spacing={1} alignItems="flex-end" sx={{ maxWidth: '80%' }}>
                    <Avatar sx={{ bgcolor: msg.sender === 'user' ? '#3b82f6' : '#10b981', width: 32, height: 32 }}>
                      {msg.sender === 'user' ? <UserIcon fontSize="small" /> : <BotIcon fontSize="small" />}
                    </Avatar>
                    <Box sx={{
                      p: 2, borderRadius: 2, bgcolor: msg.sender === 'user' ? '#3b82f6' : 'white',
                      color: msg.sender === 'user' ? 'white' : 'text.primary',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                      borderBottomRightRadius: msg.sender === 'user' ? 0 : 8,
                      borderBottomLeftRadius: msg.sender === 'bot' ? 0 : 8,
                    }}>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                        {msg.text}
                      </Typography>
                      {/* Speaker icon for bot messages */}
                      {msg.sender === 'bot' && (
                        <IconButton size="small" sx={{ mt: 1 }} onClick={() => speakText(msg.text)}>
                          <VolumeIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Box>
                  </Stack>
                </Box>
              ))}
              {loading && (
                <Box sx={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Avatar sx={{ bgcolor: '#10b981', width: 32, height: 32 }}><BotIcon fontSize="small" /></Avatar>
                    <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'white' }}>
                      <CircularProgress size={20} sx={{ color: '#10b981' }} />
                    </Box>
                  </Stack>
                </Box>
              )}
              <div ref={messagesEndRef} />
            </Stack>
          </CardContent>

          {/* Input Area */}
          <Box sx={{ p: 2, bgcolor: 'white', borderTop: '1px solid #e2e8f0', borderBottomLeftRadius: 16, borderBottomRightRadius: 16 }}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              {/* Mic Button */}
              <Tooltip title={isListening ? "Stop Listening" : "Speak"}>
                <IconButton 
                  onClick={toggleListening}
                  sx={{ 
                    bgcolor: isListening ? '#ef4444' : '#e2e8f0', 
                    color: isListening ? 'white' : '#475569', 
                    '&:hover': { bgcolor: isListening ? '#dc2626' : '#cbd5e1' } 
                  }}
                >
                  {isListening ? <StopIcon /> : <MicIcon />}
                </IconButton>
              </Tooltip>

              {/* Text Input */}
              <TextField
                fullWidth
                variant="outlined"
                placeholder={isListening ? "Listening..." : "Type or speak your question..."}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyPress}
                disabled={loading || isListening}
                size="small"
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 8, bgcolor: '#f8fafc' } }}
              />

              {/* Send Button */}
              <Button
                variant="contained"
                onClick={() => handleSend()}
                disabled={loading || !input.trim() || isListening}
                sx={{ borderRadius: 8, px: 3, bgcolor: '#0f172a', '&:hover': { bgcolor: '#1e293b' } }}
              >
                <SendIcon />
              </Button>
            </Stack>
          </Box>
        </Card>
      </Container>
    </Box>
  );
}