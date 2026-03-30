# WWS — Wonder Woman School API

A production-grade online learning platform backend built with NestJS, GraphQL, TypeORM, and BullMQ.

> API: `http://localhost:4000`
> GraphQL Playground: `http://localhost:4000/graphql`
> Health Check: `http://localhost:4000/health`

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | NestJS 11 |
| Language | TypeScript 5 |
| API | GraphQL (Apollo) + REST |
| Database | PostgreSQL (Neon) |
| ORM | TypeORM |
| Cache & Queues | Redis (Upstash) + BullMQ |
| File Storage | Cloudinary |
| Video Hosting & Streaming | Mux |
| Live Streaming | Mux Live |
| Email | Resend |
| Auth | JWT + Passport |
| Payments | PayPal + Coinflow |
| Containerization | Docker + Docker Compose |
| Runtime | Node.js 20 |

---

## Project Structure
```
wws/
├── src/
│   ├── common/                   # shared guards, decorators, pipes, filters
│   ├── config/                   # global configuration
│   ├── database/
│   │   ├── database.config.ts    # TypeORM connection config
│   │   └── database.module.ts    # TypeORM module registration
│   ├── infrastructure/
│   │   ├── cloudinary/
│   │   │   ├── cloudinary.config.ts
│   │   │   ├── cloudinary.module.ts
│   │   │   └── cloudinary.service.ts
│   │   ├── mux/
│   │   │   ├── mux.config.ts
│   │   │   ├── mux.module.ts
│   │   │   └── mux.service.ts
│   │   ├── mail/
│   │   │   ├── mail.config.ts
│   │   │   ├── mail.module.ts
│   │   │   └── mail.service.ts
│   │   └── queue/
│   │       ├── redis.config.ts
│   │       └── redis.module.ts
│   ├── modules/
│   │   ├── auth/
│   │   ├── courses/
│   │   ├── help-center/
│   │   ├── live-sessions/
│   │   ├── media/
│   │   ├── orders/
│   │   └── users/
│   ├── app.module.ts
│   ├── app.resolver.ts           # temporary health query
│   └── main.ts
├── .env
├── .env.sample
├── .dockerignore
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── nest-cli.json
├── package.json
├── tsconfig.json
└── README.md
```

---

## Prerequisites

- Node.js 20+
- npm
- [Neon](https://neon.tech) account — PostgreSQL
- [Upstash](https://upstash.com) account — Redis
- [Cloudinary](https://cloudinary.com) account — file storage
- [Mux](https://mux.com) account — video hosting and live streaming
- [Resend](https://resend.com) account — transactional email

---

## Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/DSTRCT-Tech/wonder-woman-backend.git

```

### 2. Install dependencies
```bash
npm install
```

### 3. Set up environment variables

Copy the sample env file:
```bash
cp .env.sample .env
```

Fill in your credentials:
```env
# App
PORT=4000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# Database (Neon)
DATABASE_URL=postgresql://username:password@ep-xxx.us-east-2.aws.neon.tech/wws?sslmode=require

# Redis (Upstash)
REDIS_URL=rediss://default:password@us1-xxx.upstash.io:6379

# JWT
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Mux
MUX_TOKEN_ID=your_token_id
MUX_TOKEN_SECRET=your_token_secret
MUX_WEBHOOK_SECRET=

# PayPal
PAYPAL_CLIENT_ID=
PAYPAL_CLIENT_SECRET=
PAYPAL_MODE=sandbox

# Coinflow
COINFLOW_API_KEY=

# Resend
RESEND_API_KEY=re_your_api_key
MAIL_FROM="Wonder Woman School <no-reply@wws.com>"
```

### 4. Run in development
```bash
npm run start:dev
```

---

## Available Scripts

| Script | Description |
|---|---|
| `npm run start:dev` | Run in watch mode |
| `npm run start:prod` | Run production build |
| `npm run build` | Compile TypeScript |
| `npm run lint` | Run ESLint |
| `npm run test` | Run unit tests |
| `npm run test:e2e` | Run end-to-end tests |
| `npm run test:cov` | Run tests with coverage |

---

## Docker

### Run with Docker Compose
```bash
docker compose up --build
```

### Stop containers
```bash
docker compose down
```

### Production build only
```bash
docker build -t wws-api .
docker run -p 4000:4000 --env-file .env wws-api
```

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | API port (default: 4000) |
| `NODE_ENV` | Yes | development or production |
| `FRONTEND_URL` | Yes | Next.js frontend URL for CORS |
| `DATABASE_URL` | Yes | Neon PostgreSQL connection string |
| `REDIS_URL` | Yes | Upstash Redis connection URL |
| `JWT_SECRET` | Yes | Secret for signing JWT tokens |
| `JWT_EXPIRES_IN` | Yes | JWT expiry e.g. 7d |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret |
| `MUX_TOKEN_ID` | Yes | Mux API token ID |
| `MUX_TOKEN_SECRET` | Yes | Mux API token secret |
| `MUX_WEBHOOK_SECRET` | No | Mux webhook signing secret |
| `PAYPAL_CLIENT_ID` | No | PayPal client ID |
| `PAYPAL_CLIENT_SECRET` | No | PayPal client secret |
| `PAYPAL_MODE` | No | sandbox or live |
| `COINFLOW_API_KEY` | No | Coinflow API key |
| `RESEND_API_KEY` | Yes | Resend API key |
| `MAIL_FROM` | Yes | Sender email address |

---

## Infrastructure

### Database
PostgreSQL hosted on [Neon](https://neon.tech). TypeORM handles schema
synchronization in development. Migrations will be used in production.

### Queue System
BullMQ powered by Redis on [Upstash](https://upstash.com). Will handle:
- Email notifications
- Video processing webhooks
- Payment webhook processing
- Certificate generation

### File Storage
[Cloudinary](https://cloudinary.com) handles:
- User avatars (400x400, face crop)
- Course thumbnails (1280x720, 16:9)
- Category and badge icons (128x128)
- Course resources (PDFs, docs, slides)
- Completion certificates
- Course promo videos

### Video
[Mux](https://mux.com) handles:
- Course video storage and transcoding
- HLS streaming to students
- Live sessions for instructors
- Auto-generated video thumbnails
- Watch progress analytics

### Email
[Resend](https://resend.com) handles all transactional emails:
- Welcome emails
- Email verification
- Password reset
- Purchase receipts
- Enrollment confirmations
- Certificate delivery
- Live session reminders

---

## User Roles

| Role | Description |
|---|---|
| `guest` | Browse courses without an account |
| `student` | Buy and watch courses |
| `creator` | Create and manage courses |
| `admin` | Full platform management |

---

## API

### REST Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Health check |

> All other operations are handled via GraphQL at `/graphql`

### GraphQL

Open the playground at `http://localhost:4000/graphql`

Current queries:
```graphql
query {
  health
}
```

More queries and mutations will be added as modules are built.

---

## Roadmap

- [x] Project setup and configuration
- [x] Database connection (Neon + TypeORM)
- [x] Redis connection (Upstash + BullMQ)
- [x] Cloudinary file upload service
- [x] Mux video and live streaming service
- [x] Mail service (Resend)
- [x] Docker and Docker Compose setup
- [x] GraphQL setup
- [ ] Auth module (register, login, JWT, roles)


---

## License

Private — All rights reserved © Wonder Woman 