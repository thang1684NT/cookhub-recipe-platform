export interface OtherUser {
    userId: number;
    username: string;
    avatarUrl?: string | null;
}

export interface ConversationListItem {
    conversationId: number;
    otherUser: OtherUser;
    lastMessage?: string | null;
    lastMessageTime?: string | null;
    unreadCount: number;
}

export interface MessageItem {
    id: number;
    conversationId: number;
    senderId: number;
    senderUsername: string;
    senderAvatarUrl?: string | null;
    content: string;
    sentAt: string;
    isRead: boolean;
    readAt?: string | null;
}

export interface ConversationDetail {
    conversationId: number;
    participants: OtherUser[];
    messages: MessageItem[];
    createdAt: string;
    updatedAt?: string | null;
}

export interface SendMessageInput {
    recipientId: number;
    content: string;
}
