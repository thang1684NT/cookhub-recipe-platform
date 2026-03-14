# SignalR Debug Checklist

## Bước 1: Kiểm tra Console Logs

Mở **Browser Console** (F12) và tìm các log sau:

### ✅ Logs tốt (SignalR hoạt động):
```
[ChatContext] SignalR connected
[SignalR] Connected successfully!
[Messages] Received realtime message: {...}
```

### ❌ Logs lỗi (SignalR không hoạt động):
```
[SignalR] Connection failed: ...
[ChatContext] SignalR connection failed: ...
Failed to connect to SignalR
CORS error...
```

---

## Bước 2: Kiểm tra Backend có chạy không

**Mở Terminal và check:**
```bash
cd d:\CWeb\ProjectOJT\cooking-community-web\Src\Backend\CookingCommunity\CookingCommunity
dotnet run
```

**Phải thấy:**
```
Now listening on: http://localhost:5000
```

**Test SignalR endpoint:**
Mở browser: `http://localhost:5000/chathub`
- Nếu thấy "404" → CHƯA map hub endpoint trong Program.cs
- Nếu thấy blank page / error khác → OK, endpoint đã có

---

## Bước 3: Kiểm tra CORS

**Trong Program.cs**, CORS phải như này:
```csharp
policy.WithOrigins("http://localhost:3000", "http://localhost:5173", "http://localhost:5000")
      .AllowAnyMethod()
      .AllowAnyHeader()
      .AllowCredentials(); // ← QUAN TRỌNG!
```

**KHÔNG được dùng:**
```csharp
policy.AllowAnyOrigin() // ← Lỗi vì không tương thích với AllowCredentials()
```

---

## Bước 4: Kiểm tra Frontend URL

**Trong `signalRService.ts` (line 3):**
```typescript
const HUB_URL = 'http://localhost:5000/chathub';
```

Port phải khớp với backend đang chạy!

---

## Bước 5: Test thủ công

### A. Check connection status
Mở Messages page, mở Console, gõ:
```javascript
localStorage.getItem('accessToken')
```
→ Phải có token

### B. Force reconnect
Refresh page (F5) và xem Console logs

### C. Test gửi tin nhắn
1. Gửi tin nhắn
2. Check Console logs xem có log `[Messages] Received realtime message` không

---

## Bước 6: Fallback nếu SignalR fail

Nếu SignalR không connect được, tin nhắn VẪN GỬI ĐƯỢC (qua REST API) nhưng sẽ không realtime. Bạn phải reload để thấy.

**Code trong MessageService.cs đã có fallback:**
```csharp
try {
    await _hubContext.Clients.Client(connectionId).SendAsync("ReceiveMessage", messageResponse);
} catch {
    // SignalR failed but message still saved to DB
}
```

---

## Quick Fix: Temporary Polling

Nếu SignalR vẫn không work, thêm tạm polling lại vào Messages.tsx:

```typescript
// Thêm vào sau dòng 108
useEffect(() => {
    if (!selectedConversationId || isConnected) return; // Chỉ poll nếu SignalR chưa connect

    const intervalId = setInterval(async () => {
        const freshMessages = await fetchConversationMessages(selectedConversationId);
        setMessages(freshMessages.sort((a, b) => 
            new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime()
        ));
    }, 3000);

    return () => clearInterval(intervalId);
}, [selectedConversationId, isConnected]);
```

---

## Common Issues

| Lỗi | Nguyên nhân | Fix |
|-----|------------|-----|
| CORS error | CORS chưa có `.AllowCredentials()` | Update Program.cs CORS |
| 404 /chathub | Chưa map hub | Thêm `app.MapHub<ChatHub>("/chathub")` |
| Connection timeout | Backend chưa chạy | `dotnet run` |
| Token null | Chưa login | Login lại |
| No logs in console | `ChatContext` chưa được wrap | Check App.tsx có `<ChatProvider>` |
