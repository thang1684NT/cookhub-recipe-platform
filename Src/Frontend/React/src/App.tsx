// src/App.tsx
import { useEffect } from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import { ToastProvider } from './contexts/ToastContext';
import { ChatProvider } from './contexts/ChatContext';
import AppRouter from './router/AppRouter';

function App() {
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css';
    document.head.appendChild(link);
  }, []);

  return (
    <ToastProvider>
      <ChatProvider>
        <Router>
          <AppRouter />
        </Router>
      </ChatProvider>
    </ToastProvider>
  );
}

export default App;
