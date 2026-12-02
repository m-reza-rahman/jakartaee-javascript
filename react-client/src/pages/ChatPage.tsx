import { FormEvent, useEffect, useRef, useState } from 'react';
import SendIcon from '@mui/icons-material/Send';
import { Alert, Box, Button, Card, CardContent, Chip, TextField, Typography } from '@mui/material';
import { createChatClient, ChatMessage } from '../services/chatClient';

interface ChatPageProps {
  username: string;
}

const MIN_MESSAGE_LENGTH = 2;
const MAX_MESSAGE_LENGTH = 255;

function ChatPage({ username }: ChatPageProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [status, setStatus] = useState('Connecting...');
  const [errorMsg, setErrorMsg] = useState('');
  const clientRef = useRef<ReturnType<typeof createChatClient> | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const client = createChatClient(username, {
      onMessage: (msg) => {
        setMessages((prev) => [...prev, msg]);
        setErrorMsg('');
      },
      onError: (err) => setErrorMsg(err || 'Connection error'),
      onOpen: () => setStatus('Connected'),
      onClose: () => setStatus('Disconnected'),
    });
    clientRef.current = client;

    return () => {
      if (clientRef.current) {
        clientRef.current.close();
      }
    };
  }, [username]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = (event: FormEvent) => {
    event.preventDefault();
    const text = newMessage.trim();
    if (text.length < MIN_MESSAGE_LENGTH) {
      setErrorMsg(`Message must be at least ${MIN_MESSAGE_LENGTH} characters.`);
      return;
    }
    if (status !== 'Connected' || !clientRef.current) {
      setErrorMsg('Chat is not connected. Your message has not been sent.');
      return;
    }
    if (clientRef.current.send(text)) {
      setNewMessage('');
      setErrorMsg('');
    }
  };

  const trimmedLength = newMessage.trim().length;
  const canSend = status === 'Connected'
    && trimmedLength >= MIN_MESSAGE_LENGTH && trimmedLength <= MAX_MESSAGE_LENGTH;

  return (
    <Box sx={{ p: 3 }}>
      <Card className="chat-card" elevation={2}>
        <CardContent>
          <Typography variant="h5" component="h1">Chat as {username || 'Anonymous'}</Typography>
          <Typography variant="body2" color="text.secondary" component="div" sx={{ mb: 3 }}>
            WebSocket communication with the backend chat endpoint.{' '}
            <Chip label={status} size="small" color={status === 'Connected' ? 'success' : 'default'} />
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div className="chat-box" ref={listRef}>
              <div className="messages-container">
                {messages.map((m, idx) => (
                  <div key={idx} className="message-bubble">
                    <div className="message-header">
                      <span className="message-user">{m.user}</span>
                      <span className="message-timestamp">{m.timestamp}</span>
                    </div>
                    <div className="message-content">{m.message}</div>
                  </div>
                ))}
                {!messages.length && (
                  <Typography color="text.secondary" align="center" sx={{ py: 3 }}>
                    No messages yet.
                  </Typography>
                )}
              </div>
            </div>

            {errorMsg && <Alert severity="error">{errorMsg}</Alert>}

            <Box component="form" sx={{ display: 'flex', gap: 1 }} onSubmit={handleSend}>
              <TextField
                fullWidth
                size="small"
                placeholder="Say hello..."
                value={newMessage}
                slotProps={{
                  htmlInput: {
                    minLength: MIN_MESSAGE_LENGTH,
                    maxLength: MAX_MESSAGE_LENGTH,
                    'aria-describedby': 'chat-input-hint'
                  }
                }}
                onChange={(e) => setNewMessage(e.target.value)}
                required
              />
              <Button type="submit" variant="contained" startIcon={<SendIcon />} disabled={!canSend}>
                Send
              </Button>
            </Box>
            <Typography id="chat-input-hint" variant="caption" color="text.secondary">
              {newMessage.trim().length}/{MAX_MESSAGE_LENGTH} characters (minimum {MIN_MESSAGE_LENGTH})
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

export default ChatPage;
