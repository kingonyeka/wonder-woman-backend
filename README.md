# WWS — Wonder Woman School API

Backend for the Wonder Woman School learning platform — built with NestJS, GraphQL, TypeORM, PostgreSQL, Mux, Cloudinary, and BullMQ.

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
| Real-time Chat | Socket.io (WebSockets) |
| Email | Resend |
| Auth | JWT + Passport + Google OAuth |
| Payments | PayPal + Coinflow (stub) |
| Containerization | Docker + Docker Compose |
| Runtime | Node.js 20 |

---

## Project Structure

```
wws/
├── src/
│   ├── app.module.ts
│   ├── app.resolver.ts
│   ├── main.ts
│   ├── schema.gql                        # auto-generated GraphQL schema
│   │
│   ├── common/
│   │   └── dto/
│   │       └── message-response.dto.ts
│   │
│   ├── config/                           # global config (if extended)
│   │
│   ├── database/
│   │   ├── database.config.ts
│   │   ├── database.module.ts
│   │   └── seed.ts                       # dev seed script
│   │
│   ├── infrastructure/
│   │   ├── cloudinary/
│   │   │   ├── cloudinary.config.ts
│   │   │   ├── cloudinary.module.ts
│   │   │   └── cloudinary.service.ts     # avatar, thumbnail, promo, resource uploads
│   │   ├── mail/
│   │   │   ├── mail.config.ts
│   │   │   ├── mail.module.ts
│   │   │   ├── mail.service.ts
│   │   │   └── templates/
│   │   │       ├── welcome.mail.ts
│   │   │       ├── verification.mail.ts
│   │   │       ├── password-reset.mail.ts
│   │   │       ├── enrollment.mail.ts
│   │   │       ├── certificate.mail.ts
│   │   │       ├── purchase-receipt.mail.ts
│   │   │       └── live-session.mail.ts
│   │   ├── mux/
│   │   │   ├── mux.config.ts
│   │   │   ├── mux.module.ts
│   │   │   └── mux.service.ts            # video upload, live streams, playback
│   │   └── queue/
│   │       ├── redis.config.ts
│   │       └── redis.module.ts           # Redis / BullMQ configuration
│   │
│   └── modules/
│       ├── auth/
│       │   ├── auth.controller.ts        # Google OAuth + email verification
│       │   ├── auth.module.ts
│       │   ├── auth.resolver.ts
│       │   ├── auth.service.ts
│       │   ├── decorators/
│       │   │   └── auth.decorators.ts    # @CurrentUser, @Roles
│       │   ├── dto/
│       │   │   └── auth.dto.ts
│       │   ├── guards/
│       │   │   ├── auth.guard.ts         # JwtAuthGuard
│       │   │   └── roles.guard.ts
│       │   └── strategies/
│       │       ├── google.strategy.ts
│       │       └── jwt-strategy.ts
│       │
│       ├── chat/
│       │   ├── chat.module.ts
│       │   ├── chat.resolver.ts          # chatHistory GraphQL query
│       │   ├── live-session.gateway.ts   # Socket.io WebSocket gateway
│       │   └── entities/
│       │       └── chat-message.entity.ts
│       │
│       ├── community/
│       │   ├── community.controller.ts   # POST /community/post/:id/media
│       │   ├── community.module.ts
│       │   ├── community.resolver.ts
│       │   ├── community.service.ts
│       │   ├── dto/
│       │   │   └── community.dto.ts
│       │   └── entities/
│       │       ├── post.entity.ts
│       │       ├── post-like.entity.ts
│       │       ├── post-comment.entity.ts
│       │       └── follow.entity.ts
│       │
│       ├── courses/
│       │   ├── course.controller.ts      # thumbnail, promo, resource uploads
│       │   ├── courses.module.ts
│       │   ├── courses.resolver.ts
│       │   ├── courses.service.ts
│       │   ├── dto/
│       │   │   └── course.dto.ts
│       │   └── entities/
│       │       ├── course.entity.ts
│       │       ├── course-category.entity.ts
│       │       ├── course-section.entity.ts
│       │       ├── course-lecture.entity.ts
│       │       ├── course-enrollment.entity.ts
│       │       ├── course-resource.entity.ts
│       │       ├── course-review.entity.ts
│       │       └── lecture-progress.entity.ts
│       │
│       ├── help-center/
│       │   ├── help-center.module.ts
│       │   ├── help-center.resolver.ts
│       │   ├── help-center.service.ts
│       │   ├── dto/
│       │   │   └── help-center.dto.ts
│       │   └── entities/
│       │       ├── faq.entity.ts
│       │       ├── faq-category.entity.ts
│       │       ├── support-ticket.entity.ts
│       │       └── help-video.entity.ts
│       │
│       ├── live-sessions/
│       │   ├── live-session.controller.ts  # thumbnail + file uploads
│       │   ├── live-session.module.ts
│       │   ├── live-session.resolver.ts
│       │   ├── live-session.service.ts
│       │   ├── dto/
│       │   │   └── live-session.dto.ts
│       │   └── entities/
│       │       ├── live-session.entity.ts
│       │       ├── live-session-attendee.entity.ts
│       │       └── live-session-resource.entity.ts
│       │
│       ├── media/                        # reserved for future media handling
│       │
│       ├── notifications/
│       │   ├── notification.settings.module.ts
│       │   ├── notification.settings.resolver.ts
│       │   ├── notification.settings.service.ts
│       │   ├── notification.resolver.ts
│       │   ├── notification.service.ts
│       │   ├── dto/
│       │   │   └── notification.settings.dto.ts
│       │   └── entities/
│       │       ├── notification.entity.ts
│       │       └── notification.settings.entity.ts
│       │
│       ├── orders/
│       │   ├── order.module.ts
│       │   ├── order.resolver.ts
│       │   ├── order.service.ts
│       │   ├── dto/
│       │   │   └── order.dto.ts
│       │   └── entities/
│       │       ├── order.entity.ts
│       │       ├── order.item.entity.ts
│       │       ├── cart.item.entity.ts
│       │       └── promo.code.entity.ts
│       │
│       ├── users/
│       │   ├── users.controller.ts       # POST /users/avatar
│       │   ├── users.module.ts
│       │   ├── users.resolver.ts
│       │   ├── users.service.ts
│       │   ├── dto/
│       │   │   ├── user.dto.ts
│       │   │   └── user-profile.dto.ts
│       │   └── entities/
│       │       ├── user.entity.ts
│       │       ├── user-profile.entity.ts
│       │       └── user-streak.entity.ts
│       │
│       └── webhooks/
│           ├── webhooks.controller.ts    # POST /webhooks/mux + /webhooks/paypal
│           └── webhooks.module.ts
│
├── test/
│   └── app.e2e-spec.ts
├── .env
├── .env.sample
├── .dockerignore
├── .gitignore
├── .prettierrc
├── Dockerfile
├── docker-compose.yml
├── eslint.config.mjs
├── nest-cli.json
├── package.json
├── tsconfig.json
└── tsconfig.build.json
```

---

## Entities

| Entity | Module | Description |
|---|---|---|
| `User` | auth/users | Core user — email, role, provider, tokenVersion |
| `UserProfile` | users | firstName, lastName, avatar, bio, country |
| `UserStreak` | users | currentStreak, longestStreak, lastLoginDate |
| `NotificationSettings` | notifications | 5 email/push toggle preferences |
| `Notification` | notifications | In-app notifications with type + metadata |
| `Course` | courses | Full course with pricing, rating, status |
| `CourseCategory` | courses | Course categories |
| `CourseSection` | courses | Sections within a course |
| `CourseLecture` | courses | Video/reading lectures + Mux playback |
| `CourseEnrollment` | courses | User–course access + certificateUrl |
| `LectureProgress` | courses | Per-user lecture completion tracking |
| `CourseResource` | courses | Downloadable PDFs/docs per course |
| `CourseReview` | courses | Star ratings + comments, auto-recalculates |
| `Order` | orders | Full order with status, items, billing |
| `OrderItem` | orders | Course + price paid per order |
| `CartItem` | orders | Live cart items per user |
| `PromoCode` | orders | Discount codes (% or fixed) |
| `LiveSession` | live-sessions | Scheduled/live/ended stream sessions |
| `LiveSessionAttendee` | live-sessions | Session registrations |
| `LiveSessionResource` | live-sessions | Links + uploaded files shared in session |
| `ChatMessage` | chat | Real-time messages + emoji reactions |
| `Post` | community | Community feed posts with media |
| `PostLike` | community | Post likes (unique per user) |
| `PostComment` | community | Post comments |
| `Follow` | community | Creator follows |
| `Faq` | help-center | FAQ questions + answers |
| `FaqCategory` | help-center | FAQ groupings |
| `SupportTicket` | help-center | User support tickets with admin reply |
| `HelpVideo` | help-center | Tutorial videos via Mux |

---

## Prerequisites

- Node.js 20+
- npm
- [Neon](https://neon.tech) — PostgreSQL
- [Upstash](https://upstash.com) — Redis
- [Cloudinary](https://cloudinary.com) — file storage
- [Mux](https://mux.com) — video hosting and live streaming
- [Resend](https://resend.com) — transactional email
- [PayPal Developer](https://developer.paypal.com) — payments

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/DSTRCT-Tech/wonder-woman-backend.git
cd wonder-woman-backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

```bash
cp .env.sample .env
```

Fill in your credentials:

```env
# App
PORT=4000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
ADMIN_CREATION_SECRET=your_admin_secret
SUPPORT_EMAIL=support@wonderwomanschool.com

# Database (Neon)
DATABASE_URL=postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/wws?sslmode=require

# Redis (Upstash)
REDIS_URL=rediss://default:password@us1-xxx.upstash.io:6379

# JWT
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d

# Google OAuth
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=http://localhost:4000/auth/google/callback

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Mux
MUX_TOKEN_ID=your_token_id
MUX_TOKEN_SECRET=your_token_secret
MUX_WEBHOOK_SECRET=your_webhook_signing_secret

# PayPal
PAYPAL_CLIENT_ID=
PAYPAL_CLIENT_SECRET=
PAYPAL_MODE=sandbox

# Coinflow
COINFLOW_API_KEY=

# Resend
RESEND_API_KEY=re_your_api_key
MAIL_FROM="Wonder Woman School <no-reply@wonderwomanschool.com>"
```

### 4. Run in development

```bash
npm run start:dev
```

### 5. Seed the database (optional)

Populates the database with realistic test data — users, courses, enrollments, orders, live sessions, community posts, FAQs, and more.

```bash
npm run seed
```

Test credentials after seeding:

| Role | Email | Password |
|---|---|---|
| Admin | admin@wws.com | Admin1234! |
| Creator | janedoe@wws.com | Creator1234! |
| Creator | mikeobi@wws.com | Creator1234! |
| Student | alice@example.com | Student1234! |
| Student | bob@example.com | Student1234! |
| Student | chioma@example.com | Student1234! |
| Student | david@example.com | Student1234! |
| Student | emeka@example.com | Student1234! |

Promo codes: `WONDER10` (10% off) · `WELCOME20` (20% off) · `FLAT10` ($10 off)

---

## Available Scripts

| Script | Description |
|---|---|
| `npm run start:dev` | Run in watch mode (hot reload) |
| `npm run start:prod` | Run production build |
| `npm run build` | Compile TypeScript |
| `npm run seed` | Seed database with test data |
| `npm run lint` | Run ESLint |
| `npm run test` | Run unit tests |
| `npm run test:e2e` | Run end-to-end tests |

---

## REST Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | No | Health check |
| GET | `/auth/google` | No | Google OAuth redirect |
| GET | `/auth/verify-email?token=` | No | Email verification link |
| POST | `/users/avatar` | User | Upload profile avatar |
| POST | `/courses/:id/thumbnail` | Creator | Upload course thumbnail |
| POST | `/courses/:id/promo` | Creator | Upload promo video |
| POST | `/courses/:id/resource` | Creator | Upload downloadable resource |
| DELETE | `/courses/resource/:resourceId` | Creator | Delete course resource |
| POST | `/live-sessions/:id/thumbnail` | Creator | Upload session thumbnail |
| POST | `/live-sessions/:id/resource` | Creator | Upload session PDF/file |
| POST | `/community/post/:id/media` | User | Upload post image/video |
| POST | `/webhooks/mux` | Server | Mux event webhook |
| POST | `/webhooks/paypal` | Server | PayPal event webhook |

---

## WebSocket (Live Chat)

Connect to the `/chat` namespace:

```javascript
const socket = io('http://localhost:4000/chat', {
  auth: { token: 'Bearer eyJ...' }
});

// Join a session room (delivers last 50 messages on join)
socket.emit('joinSession', { sessionId: 'uuid' });

// Send a text message
socket.emit('sendMessage', { sessionId: 'uuid', body: 'Hello!' });

// Send an emoji reaction — allowed: 🔥 ❤️ 👏 🙌 💯 😮
socket.emit('sendReaction', { sessionId: 'uuid', emoji: '🔥' });

// Leave
socket.emit('leaveSession', { sessionId: 'uuid' });

// Incoming events
socket.on('chatHistory',  (messages) => { ... });  // on join
socket.on('newMessage',   (message)  => { ... });  // text + system
socket.on('newReaction',  (reaction) => { ... });  // emoji reactions
```

---

## Docker

```bash
# Start everything
docker compose up --build

# Stop
docker compose down

# Production image only
docker build -t wws-api .
docker run -p 4000:4000 --env-file .env wws-api
```

---

## Environment Variables Reference

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | API port (default: 4000) |
| `NODE_ENV` | Yes | `development` or `production` |
| `FRONTEND_URL` | Yes | Frontend URL for CORS + redirects |
| `ADMIN_CREATION_SECRET` | Yes | Secret required to create admin accounts |
| `SUPPORT_EMAIL` | No | Support email shown in email templates |
| `DATABASE_URL` | Yes | Neon PostgreSQL connection string |
| `REDIS_URL` | Yes | Upstash Redis URL |
| `JWT_SECRET` | Yes | JWT signing secret |
| `JWT_EXPIRES_IN` | Yes | Token expiry e.g. `7d` |
| `GOOGLE_CLIENT_ID` | No | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | No | Google OAuth secret |
| `GOOGLE_CALLBACK_URL` | No | Google callback URL |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret |
| `MUX_TOKEN_ID` | Yes | Mux API token ID |
| `MUX_TOKEN_SECRET` | Yes | Mux API token secret |
| `MUX_WEBHOOK_SECRET` | No | Mux webhook signing secret (HMAC) |
| `PAYPAL_CLIENT_ID` | No | PayPal client ID |
| `PAYPAL_CLIENT_SECRET` | No | PayPal secret |
| `PAYPAL_MODE` | No | `sandbox` or `live` |
| `COINFLOW_API_KEY` | No | Coinflow API key |
| `RESEND_API_KEY` | Yes | Resend API key |
| `MAIL_FROM` | Yes | Sender name + address |

---

## Role Permissions

| Operation | USER | CREATOR | ADMIN |
|---|---|---|---|
| Register / Login | ✅ | ✅ | ✅ |
| `me`, `updateProfile`, `changePassword` | ✅ | ✅ | ✅ |
| `myStreak`, `disconnectGoogle` | ✅ | ✅ | ✅ |
| Browse courses, categories | ✅ | ✅ | ✅ |
| `enrollFree`, `myEnrollments` | ✅ | ✅ | ✅ |
| `enrolledLecture`, `markLectureComplete` | ✅ | ✅ | ✅ |
| `submitReview`, `courseReviews` | ✅ | ✅ | ✅ |
| Cart, checkout, orders | ✅ | ✅ | ✅ |
| Live sessions browse + register | ✅ | ✅ | ✅ |
| Community feed, posts, likes, comments | ✅ | ✅ | ✅ |
| Notifications (get, mark read) | ✅ | ✅ | ✅ |
| Help center FAQ, submit ticket | ✅ | ✅ | ✅ |
| `createCourse`, `publishCourse`, CRUD | ❌ | ✅ | ✅ |
| `createLiveSession`, `goLive`, `endLiveSession` | ❌ | ✅ | ✅ |
| `creatorDashboard`, `earningsChart` | ❌ | ✅ | ✅ |
| File uploads (thumbnail, resource, promo) | ❌ | ✅ | ✅ |
| `users`, `deactivateUser`, `activateUser` | ❌ | ❌ | ✅ |
| `adminCourses`, `createCategory` | ❌ | ❌ | ✅ |
| `createPromoCode` | ❌ | ❌ | ✅ |
| `allTickets`, `replyToTicket` | ❌ | ❌ | ✅ |
| `createFaq`, `createHelpVideo` | ❌ | ❌ | ✅ |
| `createAdmin` (requires secret) | ❌ | ❌ | ✅ |

---

## License

Private — All rights reserved © Wonder Woman School