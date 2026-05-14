# LANCHAT Backend 🏠

> Decentralized LAN messaging with WebRTC peer-to-peer calling — built with **NestJS + SQLite + Socket.io**, designed for **Raspberry Pi 4** (arm64).

---

## Project Structure

```
lanchat-backend/
├── src/
│   ├── auth/              # JWT auth — register, login, strategy
│   ├── users/             # User entity, service, controller
│   ├── chat/
│   │   ├── entities/      # Message & Room TypeORM entities
│   │   ├── dto/           # Validated DTOs + signal/typing interfaces
│   │   ├── gateways/      # ChatGateway — Socket.io + WebRTC signaling
│   │   ├── chat.service.ts
│   │   └── chat.module.ts
│   ├── files/             # Multer upload + static file serving
│   ├── common/guards/     # JwtAuthGuard
│   └── main.ts            # Bootstrap — binds to 0.0.0.0
├── data/                  # SQLite database (auto-created)
├── uploads/               # File uploads (auto-created)
├── test/lan-test.html     # Standalone browser tester for LAN verification
├── startup.sh             # Pi startup script
├── Dockerfile             # Multi-stage arm64-ready image
└── .env.example
```

---

## Quick Start

### Local development

```bash
cp .env.example .env          # edit JWT_SECRET!
npm install
npm run start:dev
```

Server starts on **http://0.0.0.0:3001** — accessible from any device on your LAN.

### On Raspberry Pi (bare metal)

```bash
# 1. Copy the project to the Pi
scp -r lanchat-backend/ pi@<PI_IP>:~/

# 2. SSH in
ssh pi@<PI_IP>

# 3. Install Node 20 (if not already)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
sudo apt-get install -y nodejs build-essential python3

# 4. Install deps & build
cd ~/lanchat-backend
npm install
npm run build

# 5. Start
cp .env.example .env           # set your JWT_SECRET
chmod +x startup.sh
./startup.sh
```

### Docker (Pi)

```bash
docker build --platform linux/arm64 -t lanchat .
docker run -d \
  --name lanchat \
  -p 3001:3001 \
  -v /data/lanchat:/data \
  -v /data/uploads:/app/uploads \
  --env-file .env \
  lanchat
```

---

## Finding Your Pi's IP Address

```bash
# On the Pi
hostname -I

# From another Linux/Mac machine
ip route
# e.g. 192.168.1.42

# Windows
ipconfig
```

Configure your frontend to point to `http://192.168.1.42:3001`.

---

## Socket Events

| Event | Direction | Payload | Description |
|---|---|---|---|
| `message:send` | Client → Server | `{ content, roomId }` | Send a chat message |
| `message:new` | Server → Room | Full `Message` object | Broadcasted to all room members |
| `room:join` | Client → Server | `{ roomId }` | Join a room; receives `room:history` |
| `room:history` | Server → Client | `Message[]` | Last 50 messages on join |
| `typing` | Client → Server | `{ roomId, isTyping }` | Typing indicator |
| `typing` | Server → Room | `{ userId, username, isTyping }` | Forwarded to room peers |
| `signal:exchange` | Client → Server | `{ targetUserId, signal }` | WebRTC relay (offer/answer/ICE) |
| `signal:incoming` | Server → Client | `{ fromUserId, signal }` | Relayed signal from peer |
| `user:online` | Server → All | `{ userId, username }` | User connected |
| `user:offline` | Server → All | `{ userId }` | User disconnected |

### WebRTC Notes

- Signals are relayed **opaquely** — the server never decodes SDP.
- For `getUserMedia` (mic/camera) to work in Chrome/Safari, the page must be served from `localhost` or `https://`. On LAN, set up **mDNS** (e.g. `lanchat.local`) with a self-signed cert, or use a reverse proxy (nginx + Let's Encrypt via local CA).

---

## REST Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | ❌ | Create account |
| POST | `/auth/login` | ❌ | Login → JWT |
| GET | `/users` | ✅ | List all users |
| GET | `/users/me` | ✅ | Own profile |
| GET | `/chat/rooms` | ✅ | List rooms |
| GET | `/chat/rooms/:id/history` | ✅ | Message history |
| POST | `/files/upload` | ✅ | Upload file (max 10 MB) |
| GET | `/files/:filename` | ❌ | Serve uploaded file |

---

## SQLite Concurrency Note

TypeORM queues writes; `better-sqlite3` is synchronous and extremely fast on a Pi. Tested safely up to ~50 concurrent users. If you need more, switch `type` in `app.module.ts` to `postgres`.

---

## LAN Testing

Open `test/lan-test.html` in any browser on your LAN:
1. Change the server URL to your Pi's IP.
2. Click **① Test REST** to register/login and grab a token.
3. Click **② Connect Socket.io** to verify WebSocket connectivity.
4. Click **③ Send Test Message** to confirm message persistence + broadcast.
