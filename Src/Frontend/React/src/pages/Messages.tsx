import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import styles from '../styles/Messages.module.scss';
import {
    fetchConversations,
    fetchConversationDetail,
    fetchConversationMessages,
    markConversationRead,
    sendMessage
} from '../services/messageService';
import type {
    ConversationDetail,
    ConversationListItem,
    MessageItem
} from '../types/messaging.types';
import { useAuth } from '../contexts/AuthContext';
import { useChat } from '../contexts/ChatContext';
import { profileService } from '../services/profile/ProfileService';
import { useToast } from '../hooks/useToast';
import { fetchCommunityUsers } from '../services/communityService';
import type { CommunityUser } from '../types/community.types';

interface TargetUserInfo {
    userId: number;
    username?: string;
    avatarUrl?: string | null;
}

interface MessageNavState {
    prefillSearch?: string;
    targetUser?: TargetUserInfo;
}

const resolveRoleName = (roleName?: string | null, roleId?: number | null) => {
    if (roleName) return roleName.toUpperCase();
    if (roleId === 3) return 'ADMIN';
    if (roleId === 2) return 'MODERATOR';
    return undefined;
};

const isPrivilegedUser = (user?: Pick<CommunityUser, 'roleName' | 'roleId'>) => {
    if (!user) return false;
    const normalizedRole = resolveRoleName(user.roleName, user.roleId);
    return normalizedRole === 'ADMIN' || normalizedRole === 'MODERATOR';
};

const formatTimeFromNow = (dateString?: string | null) => {
    if (!dateString) return '';

    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    // Dưới 1 phút
    if (diffInSeconds < 60) {
        return 'Vừa xong';
    }

    // Dưới 1 giờ
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
        return `${diffInMinutes} phút trước`;
    }

    // Dưới 24 giờ
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
        return `${diffInHours} giờ trước`;
    }

    // Dưới 7 ngày
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) {
        return 'Hôm qua';
    }
    if (diffInDays < 7) {
        return `${diffInDays} ngày trước`;
    }

    // Cũ hơn: hiển thị ngày/tháng/năm
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
};

const Messages = () => {
    const { user } = useAuth();
    const { isConnected, onNewMessage, offNewMessage } = useChat();
    const location = useLocation();
    const navigationState = location.state as MessageNavState | null;
    const { showError } = useToast();
    const [conversations, setConversations] = useState<ConversationListItem[]>([]);
    const [searchTerm, setSearchTerm] = useState(navigationState?.prefillSearch ?? '');
    const [loadingConversations, setLoadingConversations] = useState(true);
    const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
    const [conversationDetail, setConversationDetail] = useState<ConversationDetail | null>(null);
    const [messages, setMessages] = useState<MessageItem[]>([]);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [messageInput, setMessageInput] = useState('');
    const [sending, setSending] = useState(false);
    const [searchResults, setSearchResults] = useState<CommunityUser[]>([]);
    const [searchingUsers, setSearchingUsers] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement | null>(null);
    const searchDebounceRef = useRef<number | null>(null);
    const navigationHandledRef = useRef(false);

    const currentUserId = useMemo(() => Number(user?.id) || null, [user?.id]);

    const scrollToBottom = () => {
        requestAnimationFrame(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages.length]);

    const loadConversations = useCallback(async () => {
        try {
            setLoadingConversations(true);
            const data = await fetchConversations();
            setConversations(data);
        } catch (error) {
            console.error(error);
            showError('Không thể tải danh sách hội thoại.');
        } finally {
            setLoadingConversations(false);
        }
    }, [showError]);

    const loadConversationDetail = useCallback(async (conversationId: number) => {
        try {
            setLoadingMessages(true);
            const [detail, convoMessages] = await Promise.all([
                fetchConversationDetail(conversationId),
                fetchConversationMessages(conversationId)
            ]);
            setConversationDetail(detail);
            setMessages(convoMessages.sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime()));
            await markConversationRead(conversationId).catch(() => undefined);
        } catch (error) {
            console.error(error);
            showError('Không thể tải hội thoại.');
        } finally {
            setLoadingMessages(false);
        }
    }, [showError]);

    useEffect(() => {
        loadConversations();
    }, [loadConversations]);

    // ✅ SignalR Realtime Listener - Replace polling
    useEffect(() => {
        if (!isConnected) return;

        const handleNewMessage = (message: MessageItem) => {
            console.log('[Messages] Received realtime message:', message);

            // If message is for current conversation, append it
            if (selectedConversationId && message.conversationId === selectedConversationId) {
                setMessages(prev => {
                    // Avoid duplicates
                    if (prev.some(m => m.id === message.id)) return prev;
                    return [...prev, message].sort((a, b) =>
                        new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime()
                    );
                });

                // Mark as read if it's from other user
                if (message.senderId !== currentUserId) {
                    markConversationRead(selectedConversationId).catch(() => undefined);
                }
            }

            // Move conversation with new message to top of list
            setConversations(prev => {
                const conversationId = message.conversationId;
                const index = prev.findIndex(c => c.conversationId === conversationId);

                if (index === -1) {
                    // New conversation, refresh from server
                    loadConversations();
                    return prev;
                }

                // Move to top and update last message info
                const updated = [...prev];
                const [conversation] = updated.splice(index, 1);

                // Update conversation with new message details
                conversation.lastMessage = message.content;
                conversation.lastMessageTime = message.sentAt;

                // Increment unread count if message is from other user and not in current conversation
                if (message.senderId !== currentUserId && selectedConversationId !== conversationId) {
                    conversation.unreadCount = (conversation.unreadCount || 0) + 1;
                }

                // Place at the beginning
                return [conversation, ...updated];
            });

            // Also refresh from server to ensure data consistency
            loadConversations();
        };

        onNewMessage(handleNewMessage);

        return () => {
            offNewMessage();
        };
    }, [isConnected, selectedConversationId, currentUserId, onNewMessage, offNewMessage, loadConversations]);

    const selectedOtherUser = useMemo(() => {
        if (!conversationDetail || currentUserId == null) return null;
        return conversationDetail.participants.find(participant => participant.userId !== currentUserId) ?? null;
    }, [conversationDetail, currentUserId]);

    useEffect(() => {
        if (searchDebounceRef.current) {
            window.clearTimeout(searchDebounceRef.current);
        }

        if (!searchTerm.trim()) {
            setSearchResults([]);
            setSearchingUsers(false);
            return;
        }

        searchDebounceRef.current = window.setTimeout(async () => {
            try {
                setSearchingUsers(true);
                const users = await fetchCommunityUsers({ search: searchTerm.trim(), pageSize: 5 });
                const visibleUsers = users.filter(user => !isPrivilegedUser(user));
                setSearchResults(visibleUsers.slice(0, 5));
            } catch (error) {
                console.error(error);
                showError('Không thể tìm người dùng.');
                setSearchResults([]);
            } finally {
                setSearchingUsers(false);
            }
        }, 350);

        return () => {
            if (searchDebounceRef.current) {
                window.clearTimeout(searchDebounceRef.current);
            }
        };
    }, [searchTerm, showError]);

    const connectWithUser = useCallback(async (userInfo: TargetUserInfo) => {
        if (!userInfo?.userId) return;
        const existing = conversations.find(convo => convo.otherUser.userId === userInfo.userId);

        if (existing) {
            setSelectedConversationId(existing.conversationId);
            await loadConversationDetail(existing.conversationId);
            return;
        }

        // Chưa có hội thoại: chỉ mở khung chat với người đó (không auto gửi)
        setConversationDetail({
            conversationId: 0,
            participants: [
                { userId: currentUserId ?? 0, username: user?.username || 'Tôi' },
                { userId: userInfo.userId, username: userInfo.username || 'Người dùng', avatarUrl: userInfo.avatarUrl }
            ],
            messages: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        } as ConversationDetail);
        setMessages([]);
        setMessageInput('');
        setSelectedConversationId(null);
    }, [conversations, currentUserId, user?.username, loadConversationDetail]);

    const handleSearchSelect = async (userResult: CommunityUser) => {
        if (isPrivilegedUser(userResult)) {
            showError('Không thể nhắn tin với tài khoản quản trị.');
            return;
        }
        setSearchTerm('');
        setSearchResults([]);
        await connectWithUser({ userId: userResult.id, username: userResult.username, avatarUrl: userResult.avatarUrl });
    };

    useEffect(() => {
        if (navigationState?.prefillSearch) {
            setSearchTerm(navigationState.prefillSearch);
        }
    }, [navigationState]);

    useEffect(() => {
        if (!navigationState?.targetUser || navigationHandledRef.current) return;
        if (loadingConversations) return;
        navigationHandledRef.current = true;
        connectWithUser(navigationState.targetUser).catch(() => undefined);
    }, [navigationState, loadingConversations, connectWithUser]);

    const handleSelectConversation = async (conversationId: number) => {
        if (conversationId === selectedConversationId) return;
        setSelectedConversationId(conversationId);
        await loadConversationDetail(conversationId);
        setMessageInput('');
    };

    const handleSendMessage = async () => {
        if (!messageInput.trim()) return;
        if (!selectedOtherUser) {
            showError('Không xác định được người nhận.');
            return;
        }
        try {
            setSending(true);
            const message = await sendMessage({
                recipientId: selectedOtherUser.userId,
                content: messageInput.trim()
            });
            setMessages(prev => [...prev, message]);
            setMessageInput('');
            await loadConversations();
            const targetConversationId = message.conversationId || selectedConversationId;
            if (targetConversationId != null) {
                setSelectedConversationId(targetConversationId);
                await loadConversationDetail(targetConversationId);
            }
        } catch (error) {
            console.error(error);
            showError('Không thể gửi tin nhắn.');
        } finally {
            setSending(false);
        }
    };

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        handleSendMessage();
    };

    const handleMessageKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            handleSendMessage();
        }
    };

    return (
        <div className={styles.page}>
            <section className={styles.conversationPanel}>
                <div className={styles.panelHeader}>
                    <h3 className={styles.panelTitle}>Tin nhắn</h3>
                    <button
                        type="button"
                        className={styles.refreshButton}
                        onClick={loadConversations}
                        disabled={loadingConversations}
                    >
                        {loadingConversations ? 'Đang tải...' : 'Tải lại'}
                    </button>
                </div>
                <div className={styles.searchWrapper}>
                    <input
                        className={styles.searchInput}
                        placeholder="Tìm tên người dùng để nhắn tin"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {searchTerm.trim() && (
                        <div className={styles.searchResults}>
                            {searchingUsers && <div className={styles.searchStatus}>Đang tìm...</div>}
                            {!searchingUsers && searchResults.length === 0 && (
                                <div className={styles.searchStatus}>Không tìm thấy người dùng.</div>
                            )}
                            {searchResults.map(userResult => (
                                <button
                                    type="button"
                                    key={userResult.id}
                                    className={styles.searchResultItem}
                                    onClick={() => handleSearchSelect(userResult)}
                                >
                                    <div className={styles.conversationAvatar}>
                                        {userResult.avatarUrl ? (
                                            <img
                                                src={profileService.buildAvatarUrl(userResult.avatarUrl) || ''}
                                                alt={userResult.username}
                                            />
                                        ) : (
                                            <span>{profileService.getInitials(userResult.username)}</span>
                                        )}
                                    </div>
                                    <div className={styles.searchResultInfo}>
                                        <div className={styles.conversationName}>{userResult.username}</div>
                                        {userResult.fullName && (
                                            <div className={styles.resultMeta}>{userResult.fullName}</div>
                                        )}
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <div className={styles.conversationList}>
                    {conversations.map(item => (
                        <article
                            key={item.conversationId}
                            className={`${styles.conversationItem} ${selectedConversationId === item.conversationId ? styles.active : ''}`}
                            onClick={() => handleSelectConversation(item.conversationId)}
                        >
                            <div className={styles.conversationAvatar}>
                                {item.otherUser.avatarUrl ? (
                                    <img
                                        src={profileService.buildAvatarUrl(item.otherUser.avatarUrl) || ''}
                                        alt={item.otherUser.username}
                                    />
                                ) : (
                                    <span>{profileService.getInitials(item.otherUser.username)}</span>
                                )}
                            </div>
                            <div className={styles.conversationInfo}>
                                <div className={styles.conversationName}>{item.otherUser.username}</div>
                                <div className={styles.conversationPreview}>{item.lastMessage || 'Chưa có tin nhắn'}</div>
                            </div>
                            <div className={styles.conversationMeta}>
                                <span>{formatTimeFromNow(item.lastMessageTime)}</span>
                                {item.unreadCount > 0 && (
                                    <span className={styles.unreadBadge}>{item.unreadCount}</span>
                                )}
                            </div>
                        </article>
                    ))}
                    {!conversations.length && (
                        <p>Không có hội thoại nào.</p>
                    )}
                </div>

            </section>

            <section className={styles.chatPanel}>
                {!conversationDetail && (
                    <div className={styles.chatPlaceholder}>
                        Hãy chọn một hội thoại để bắt đầu trò chuyện.
                    </div>
                )}

                {conversationDetail && (
                    <>
                        <header className={styles.chatHeader}>
                            <div className={styles.conversationAvatar}>
                                {selectedOtherUser?.avatarUrl ? (
                                    <img
                                        src={profileService.buildAvatarUrl(selectedOtherUser.avatarUrl) || ''}
                                        alt={selectedOtherUser.username}
                                    />
                                ) : (
                                    <span>{selectedOtherUser ? profileService.getInitials(selectedOtherUser.username) : '?'}</span>
                                )}
                            </div>
                            <div className={styles.headerInfo}>
                                <div className={styles.headerName}>{selectedOtherUser?.username || 'Người dùng'}</div>
                                <div className={styles.headerMeta}>
                                    {messages.length ? `Tin nhắn gần nhất ${formatTimeFromNow(messages[messages.length - 1]?.sentAt)}` : 'Chưa có tin nhắn'}
                                </div>
                            </div>
                        </header>

                        <div className={styles.messageList}>
                            {loadingMessages && <p>Đang tải tin nhắn...</p>}
                            {!loadingMessages && messages.map(message => (
                                <div
                                    key={message.id}
                                    className={`${styles.messageRow} ${message.senderId === currentUserId ? styles.own : styles.other}`}
                                >
                                    <div className={styles.messageBubble}>
                                        <div className={styles.messageContent}>{message.content}</div>
                                        <div className={styles.messageMeta}>
                                            <span>{formatTimeFromNow(message.sentAt)}</span>
                                            {message.senderId === currentUserId && (
                                                <span>{message.isRead ? 'Đã đọc' : 'Đã gửi'}</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            <div ref={messagesEndRef} />
                        </div>

                        <form className={styles.messageForm} onSubmit={handleSubmit}>
                            <textarea
                                className={styles.messageInput}
                                placeholder="Nhập tin nhắn..."
                                value={messageInput}
                                onChange={(e) => setMessageInput(e.target.value)}
                                onKeyDown={handleMessageKeyDown}
                                disabled={sending}
                            />
                            <button
                                type="submit"
                                className={styles.primaryButton}
                                disabled={sending || !messageInput.trim()}
                            >
                                {sending ? 'Đang gửi...' : 'Gửi'}
                            </button>
                        </form>
                    </>
                )}
            </section>
        </div>
    );
};

export default Messages;
