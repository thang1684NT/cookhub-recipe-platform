import * as signalR from '@microsoft/signalr';

const HUB_URL = 'https://localhost:7060/chathub';

export type MessageReceivedCallback = (message: any) => void;
export type MessageSentCallback = (message: any) => void;
export type UserOnlineCallback = (userId: number) => void;
export type UserOfflineCallback = (userId: number) => void;

class SignalRService {
    private connection: signalR.HubConnection | null = null;
    private isConnecting = false;
    private reconnectAttempts = 0;
    private maxReconnectAttempts = 5;

    /**
     * Initialize and start SignalR connection
     */
    async connect(token: string): Promise<void> {
        if (this.connection?.state === signalR.HubConnectionState.Connected) {
            console.log('[SignalR] Already connected');
            return;
        }

        if (this.isConnecting) {
            console.log('[SignalR] Connection in progress');
            return;
        }

        try {
            this.isConnecting = true;

            this.connection = new signalR.HubConnectionBuilder()
                .withUrl(HUB_URL, {
                    accessTokenFactory: () => token,
                    skipNegotiation: false,  // Must be false for LongPolling
                    transport: signalR.HttpTransportType.LongPolling  // Force LongPolling to avoid WebSocket SSL issues
                })
                .withAutomaticReconnect({
                    nextRetryDelayInMilliseconds: (retryContext) => {
                        // Exponential backoff: 0s, 2s, 10s, 30s, 60s
                        if (retryContext.previousRetryCount === 0) return 0;
                        if (retryContext.previousRetryCount === 1) return 2000;
                        if (retryContext.previousRetryCount === 2) return 10000;
                        if (retryContext.previousRetryCount === 3) return 30000;
                        return 60000;
                    }
                })
                .configureLogging(signalR.LogLevel.Information)
                .build();

            // Handle reconnecting
            this.connection.onreconnecting((error) => {
                console.warn('[SignalR] Reconnecting...', error);
            });

            // Handle reconnected
            this.connection.onreconnected((connectionId) => {
                console.log('[SignalR] Reconnected!', connectionId);
                this.reconnectAttempts = 0;
            });

            // Handle closed
            this.connection.onclose(async (error) => {
                console.error('[SignalR] Connection closed', error);
                this.isConnecting = false;

                // Try manual reconnect if automatic reconnect fails
                if (this.reconnectAttempts < this.maxReconnectAttempts) {
                    this.reconnectAttempts++;
                    console.log(`[SignalR] Manual reconnect attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
                    setTimeout(() => this.connect(token), 5000);
                }
            });

            await this.connection.start();
            console.log('[SignalR] Connected successfully!');
            this.reconnectAttempts = 0;
        } catch (error) {
            console.error('[SignalR] Connection failed:', error);
            throw error;
        } finally {
            this.isConnecting = false;
        }
    }

    /**
     * Stop SignalR connection
     */
    async disconnect(): Promise<void> {
        if (this.connection) {
            await this.connection.stop();
            this.connection = null;
            console.log('[SignalR] Disconnected');
        }
    }

    /**
     * Check if connected
     */
    isConnected(): boolean {
        return this.connection?.state === signalR.HubConnectionState.Connected;
    }

    /**
     * Listen for incoming messages
     */
    onMessageReceived(callback: MessageReceivedCallback): void {
        this.connection?.on('ReceiveMessage', callback);
    }

    /**
     * Listen for message sent confirmation
     */
    onMessageSent(callback: MessageSentCallback): void {
        this.connection?.on('MessageSent', callback);
    }

    /**
     * Listen for user online event
     */
    onUserOnline(callback: UserOnlineCallback): void {
        this.connection?.on('UserOnline', callback);
    }

    /**
     * Listen for user offline event
     */
    onUserOffline(callback: UserOfflineCallback): void {
        this.connection?.on('UserOffline', callback);
    }

    /**
     * Remove all event handlers
     */
    removeAllListeners(): void {
        this.connection?.off('ReceiveMessage');
        this.connection?.off('MessageSent');
        this.connection?.off('UserOnline');
        this.connection?.off('UserOffline');
    }

    /**
     * Send private message (if needed from client side)
     */
    async sendPrivateMessage(recipientId: number, message: string): Promise<void> {
        if (!this.isConnected()) {
            throw new Error('SignalR not connected');
        }
        await this.connection?.invoke('SendPrivateMessage', recipientId, message);
    }
}

// Export singleton instance
export const signalRService = new SignalRService();
