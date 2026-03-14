# SignalR Realtime Messaging - Manual Configuration Steps

##  Backend Configuration

### ✅ Already Completed
- [x] Created `ChatHub.cs` in `Hubs/` folder
- [x] Updated `MessageService.cs` to broadcast messages via SignalR

### ⚠️ Manual Steps Required for Program.cs

Add the following lines to `Program.cs`:

**Step 1: Add SignalR service** (after line 108 - after `AddScoped<IConversationService>`)
```csharp
// === SignalR ===
builder.Services.AddSignalR();
```

**Step 2: Update CORS** (replace existing CORS config around line 119-128)
```csharp
// === 8. CORS (Updated for SignalR) ===
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.WithOrigins("http://localhost:3000", "http://localhost:5173", "http://localhost:5000")
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials(); // Required for SignalR
    });
});
```

**Step 3: Map ChatHub endpoint** (before `app.Run()` around line 263)
```csharp
// === SignalR Hub ===
app.MapHub<CookingCommunity.Hubs.ChatHub>("/chathub");
```

---

## Frontend Configuration

### Install SignalR Client

```bash
cd d:\CWeb\ProjectOJT\cooking-community-web\Src\Frontend\React
npm install @microsoft/signalr
```

### Usage Example

```typescript
import * as signalR from '@microsoft/signalr';

// Connect to SignalR Hub
const connection = new signalR.HubConnectionBuilder()
  .withUrl("http://localhost:5000/chathub", {
    accessTokenFactory: () => localStorage.getItem('token') || ''
  })
  .withAutomaticReconnect()
  .build();

// Listen for incoming messages
connection.on("ReceiveMessage", (message) => {
  console.log("New message:", message);
  // Update UI with new message
});

// Start connection
await connection.start();
```

---

## Testing

1. Start backend: `dotnet run`
2. Check logs for "Now listening on: http://localhost:5000"
3. SignalR endpoint available at: `http://localhost:5000/chathub`
4. Send message via REST API `/api/message/send`
5. Recipients online sẽ nhận message realtime via SignalR
