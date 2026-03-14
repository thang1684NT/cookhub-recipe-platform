import React, { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { signalRService } from '../services/signalRService';
import { useAuth } from './AuthContext';
import type { MessageItem } from '../types/messaging.types';

interface ChatContextValue {
    isConnected: boolean;
    onNewMessage: (callback: (message: MessageItem) => void) => void;
    offNewMessage: () => void;
}

const ChatContext = createContext<ChatContextValue | undefined>(undefined);

export const ChatProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { isAuthenticated } = useAuth();
    const [isConnected, setIsConnected] = useState(false);
    const [messageCallbacks, setMessageCallbacks] = useState<Array<(message: MessageItem) => void>>([]);

    // Connect to SignalR when user is authenticated
    useEffect(() => {
        if (!isAuthenticated) {
            setIsConnected(false);
            return;
        }

        const token = localStorage.getItem('accessToken');
        if (!token) {
            setIsConnected(false);
            return;
        }

        const connectToSignalR = async () => {
            try {
                await signalRService.connect(token);
                setIsConnected(true);
                console.log('[ChatContext] SignalR connected');
            } catch (error) {
                console.error('[ChatContext] SignalR connection failed:', error);
                setIsConnected(false);
            }
        };

        connectToSignalR();

        // Cleanup on unmount or auth change
        return () => {
            signalRService.disconnect();
            setIsConnected(false);
        };
    }, [isAuthenticated]);

    // Setup message listener
    useEffect(() => {
        if (!isConnected) return;

        const handleReceiveMessage = (message: MessageItem) => {
            console.log('[ChatContext] New message received:', message);
            messageCallbacks.forEach(callback => callback(message));
        };

        signalRService.onMessageReceived(handleReceiveMessage);

        return () => {
            signalRService.removeAllListeners();
        };
    }, [isConnected, messageCallbacks]);

    const onNewMessage = useCallback((callback: (message: MessageItem) => void) => {
        setMessageCallbacks(prev => [...prev, callback]);
    }, []);

    const offNewMessage = useCallback(() => {
        setMessageCallbacks([]);
    }, []);

    const value: ChatContextValue = {
        isConnected,
        onNewMessage,
        offNewMessage
    };

    return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

export const useChat = (): ChatContextValue => {
    const context = useContext(ChatContext);
    if (!context) {
        throw new Error('useChat must be used within ChatProvider');
    }
    return context;
};
