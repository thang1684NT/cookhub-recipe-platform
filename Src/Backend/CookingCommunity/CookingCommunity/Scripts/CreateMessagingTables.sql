-- =============================================
-- Messaging System Tables Migration
-- =============================================

-- Create conversations table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name =  'conversations')
BEGIN
    CREATE TABLE conversations (
        id INT IDENTITY(1,1) PRIMARY KEY,
        created_at DATETIME NOT NULL DEFAULT GETDATE(),
        updated_at DATETIME NULL
    );
    PRINT 'Created table: conversations';
END

-- Create conversation_participants table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'conversation_participants')
BEGIN
    CREATE TABLE conversation_participants (
        conversation_id INT NOT NULL,
        user_id INT NOT NULL,
        joined_at DATETIME NOT NULL DEFAULT GETDATE(),
        last_read_at DATETIME NULL,
        PRIMARY KEY (conversation_id, user_id),
        FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    PRINT 'Created table: conversation_participants';
END

-- Create messages table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'messages')
BEGIN
    CREATE TABLE messages (
        id INT IDENTITY(1,1) PRIMARY KEY,
        conversation_id INT NOT NULL,
        sender_id INT NOT NULL,
        content NVARCHAR(MAX) NOT NULL,
        sent_at DATETIME NOT NULL DEFAULT GETDATE(),
        is_read BIT NOT NULL DEFAULT 0,
        read_at DATETIME NULL,
        FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
        FOREIGN KEY (sender_id) REFERENCES users(id)
    );
    PRINT 'Created table: messages';
END

-- Create indexes for performance
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_messages_conversation' AND object_id = OBJECT_ID('messages'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_messages_conversation
    ON messages(conversation_id);
    PRINT 'Created index: IX_messages_conversation';
END

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_messages_sender' AND object_id = OBJECT_ID('messages'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_messages_sender
    ON messages(sender_id);
    PRINT 'Created index: IX_messages_sender';
END

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_messages_conversation_sent' AND object_id = OBJECT_ID('messages'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_messages_conversation_sent
    ON messages(conversation_id, sent_at DESC);
    PRINT 'Created index: IX_messages_conversation_sent';
END

PRINT 'Messaging system migration completed successfully!';
