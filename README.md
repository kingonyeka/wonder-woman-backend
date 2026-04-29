# Wonder Woman API

Backend for the Wonder Woman learning platform — built with NestJS, GraphQL, TypeORM, PostgreSQL, AWS IVS, AWS MediaConvert, AWS S3, Mollie, and Socket.IO.

> API: `https://wonder-woman-backend.onrender.com`
> GraphQL Playground: `https://wonder-woman-backend.onrender.com/graphql`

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
| File Storage | AWS S3 |
| Live Streaming | AWS IVS (Interactive Video Service) |
| Video Transcoding | AWS MediaConvert |
| Real-time Chat | Socket.IO (WebSockets) |
| Email | Resend |
| Auth | JWT + Passport + Google OAuth |
| Payments | Mollie |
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
│   ├── database/
│   │   ├── database.config.ts
│   │   ├── database.module.ts
│   │   └── seed.ts                       # dev seed script
│   │
│   ├── infrastructure/
│   │   ├── ivs/
│   │   │   ├── ivs.config.ts             # reads AWS_REGION + IVS_RECORDING_CONFIG_ARN
│   │   │   ├── ivs.module.ts
│   │   │   └── ivs.service.ts            # createLiveStream, endLiveStream, deleteLiveStream
│   │   ├── mediaconvert/
│   │   │   ├── mediaconvert.config.ts    # reads MEDIACONVERT_ENDPOINT + ROLE_ARN
│   │   │   ├── mediaconvert.module.ts
│   │   │   └── mediaconvert.service.ts   # uploadAndTranscode — S3 upload + HLS job
│   │   ├── s3/
│   │   │   ├── s3.config.ts
│   │   │   ├── s3.module.ts
│   │   │   └── s3.service.ts             # avatar, thumbnail, promo, resource uploads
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
│   │   │       ├── purchase-receipt.mail.ts   # renderHtml() shared by email + Order History download
│   │   │       └── live-session.mail.ts
│   │   └── queue/
│   │       ├── redis.config.ts
│   │       └── redis.module.ts
│   │
│   └── modules/
│       ├── auth/
│       │   ├── auth.controller.ts        # Google OAuth + email verification
│       │   ├── auth.module.ts
│       │   ├── auth.resolver.ts
│       │   ├── auth.service.ts
│       │   ├── decorators/
│       │   │   └── auth.decorators.ts    # @CurrentUser, @Roles, @Public
│       │   ├── dto/
│       │   │   └── auth.dto.ts
│       │   ├── guards/
│       │   │   ├── auth.guard.ts
│       │   │   └── roles.guard.ts
│       │   └── strategies/
│       │       ├── google.strategy.ts
│       │       └── jwt-strategy.ts
│       │
│       ├── chat/
│       │   ├── chat.module.ts
│       │   ├── chat.resolver.ts
│       │   ├── live-session.gateway.ts   # Socket.IO WebSocket gateway
│       │   └── entities/
│       │       └── chat-message.entity.ts
│       │
│       ├── community/
│       │   ├── community.controller.ts
│       │   ├── community.module.ts
│       │   ├── community.resolver.ts
│       │   ├── community.service.ts
│       │   ├── dto/
│       │   └── entities/
│       │       ├── post.entity.ts
│       │       ├── post-like.entity.ts
│       │       ├── post-comment.entity.ts
│       │       ├── follow.entity.ts
│       │       └── saved-post.entity.ts
│       │
│       ├── courses/
│       │   ├── course.controller.ts      # thumbnail, promo, resource, lecture video uploads
│       │   ├── courses.module.ts
│       │   ├── courses.resolver.ts
│       │   ├── courses.service.ts
│       │   ├── dto/
│       │   └── entities/
│       │       ├── course.entity.ts
│       │       ├── course-category.entity.ts
│       │       ├── course-section.entity.ts
│       │       ├── course-lecture.entity.ts   # playbackUrl + mediaConvertJobId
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
│       │   └── entities/
│       │       ├── faq.entity.ts
│       │       ├── faq-category.entity.ts
│       │       ├── support-ticket.entity.ts
│       │       └── help-video.entity.ts
│       │
│       ├── live-sessions/
│       │   ├── live-session.controller.ts   # thumbnail + file resource uploads
│       │   ├── live-session.module.ts
│       │   ├── live-session.resolver.ts
│       │   ├── live-session.service.ts
│       │   ├── dto/
│       │   │   └── live-session.dto.ts      # StreamKeyResponse includes ingestEndpoint
│       │   └── entities/
│       │       ├── live-session.entity.ts   # ivsChannelArn, ivsStreamKey, recordingUrl
│       │       ├── live-session-attendee.entity.ts
│       │       └── live-session-resource.entity.ts
│       │
│       ├── notifications/
│       │   ├── notification.settings.module.ts
│       │   ├── notification.settings.resolver.ts
│       │   ├── notification.settings.service.ts
│       │   ├── notification.resolver.ts
│       │   ├── notification.service.ts
│       │   ├── dto/
│       │   └── entities/
│       │
│       ├── orders/
│       │   ├── order.module.ts
│       │   ├── order.resolver.ts            # myOrders + order + orderReceiptHtml + cart/checkout
│       │   ├── order.service.ts             # Mollie payment integration
│       │   ├── dto/
│       │   └── entities/
│       │       ├── order.entity.ts
│       │       ├── order.item.entity.ts
│       │       ├── cart.item.entity.ts
│       │       └── promo.code.entity.ts
│       │
│       ├── users/
│       │   ├── users.controller.ts
│       │   ├── users.module.ts
│       │   ├── users.resolver.ts
│       │   ├── users.service.ts
│       │   ├── dto/
│       │   └── entities/
│       │       ├── user.entity.ts
│       │       ├── user-profile.entity.ts
│       │       └── user-streak.entity.ts
│       │
│       └── webhooks/
│           ├── webhooks.controller.ts    # POST /webhooks/ivs + /mediaconvert + /mollie
│           └── webhooks.module.ts
│
├── test/
├── .env
├── .env.sample
├── .dockerignore
├── .gitignore
├── .prettierrc
├── Dockerfile
├── docker-compose.yml
├── nest-cli.json
├── package.json
├── tsconfig.json
└── tsconfig.build.json
```

---

## Entities

| Entity | Module | Description |
|---|---|---|
| `User` | auth/users | Core user — email, role, provider |
| `UserProfile` | users | firstName, lastName, avatar, bio, country |
| `UserStreak` | users | currentStreak, longestStreak, lastLoginDate |
| `NotificationSettings` | notifications | Email/push toggle preferences |
| `Notification` | notifications | In-app notifications with type + metadata |
| `Course` | courses | Full course with pricing, rating, status |
| `CourseCategory` | courses | Course categories |
| `CourseSection` | courses | Sections within a course |
| `CourseLecture` | courses | Video/reading lectures — `playbackUrl` set by MediaConvert webhook, `isProcessing` while transcoding |
| `CourseEnrollment` | courses | User–course access + certificateUrl |
| `LectureProgress` | courses | Per-user lecture completion tracking |
| `CourseResource` | courses | Downloadable PDFs/docs per course |
| `CourseReview` | courses | Star ratings + comments, auto-recalculates |
| `Order` | orders | Full order with status (`pending` / `completed` / `failed` / `refunded`), items, billing |
| `OrderItem` | orders | Course + price paid per order |
| `CartItem` | orders | Live cart items per user |
| `PromoCode` | orders | Discount codes (% or fixed) |
| `LiveSession` | live-sessions | Scheduled/live/ended sessions — stores IVS channel ARN, stream key, playback URL, and S3 recording URL |
| `LiveSessionAttendee` | live-sessions | Session registrations |
| `LiveSessionResource` | live-sessions | Links + files shared during a session |
| `ChatMessage` | chat | Real-time messages + emoji reactions |
| `Post` | community | Community feed posts |
| `PostLike` | community | Post likes (unique per user) |
| `PostComment` | community | Post comments |
| `Follow` | community | Creator follows |
| `SavedPost` | community | Saved posts per user |
| `Faq` | help-center | FAQ questions + answers |
| `FaqCategory` | help-center | FAQ groupings |
| `SupportTicket` | help-center | User support tickets with admin reply |
| `HelpVideo` | help-center | Tutorial videos |

---

## Prerequisites

- Node.js 20+
- npm
- [Neon](https://neon.tech) — PostgreSQL
- [Upstash](https://upstash.com) — Redis
- AWS account with access to S3, IVS, and MediaConvert
- [Resend](https://resend.com) — transactional email
- [Mollie](https://mollie.com) — payments

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

```bash
cp .env.sample .env
```

Fill in your credentials — see the full reference table below.

### 3. Run in development

```bash
npm run start:dev
```

### 4. Seed the database

Populates the DB with realistic test data — users, courses, enrollments, orders (including pending and failed orders for the Order History page), live sessions, community posts, FAQs, and more. Safe to re-run — exits early if already seeded.

```bash
npm run seed
```

To reseed from scratch:

```bash
# Drop and recreate the public schema
node -e "
require('dotenv').config();
const { Client } = require('pg');
const client = new Client({ connectionString: process.env.DATABASE_URL });
client.connect()
  .then(() => client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;'))
  .then(() => { console.log('DB dropped'); client.end(); })
  .catch(e => { console.error(e.message); client.end(); });
"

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
| GET | `/auth/google` | No | Google OAuth redirect |
| GET | `/auth/verify-email?token=` | No | Email verification |
| POST | `/users/avatar` | User | Upload profile avatar |
| POST | `/courses/:id/thumbnail` | Creator | Upload course thumbnail |
| POST | `/courses/:id/promo` | Creator | Upload promo video |
| POST | `/courses/:id/resource` | Creator | Upload downloadable resource |
| DELETE | `/courses/resource/:resourceId` | Creator | Delete course resource |
| POST | `/courses/lectures/:lectureId/video` | Creator | Upload lecture MP4 → MediaConvert HLS transcode |
| POST | `/live-sessions/:id/thumbnail` | Creator | Upload session thumbnail |
| POST | `/live-sessions/:id/resource` | Creator | Upload session PDF/file |
| POST | `/community/post/:id/media` | User | Upload post image/video |
| POST | `/webhooks/ivs` | Server | IVS recording ready event (EventBridge) |
| POST | `/webhooks/mediaconvert` | Server | MediaConvert job complete event (EventBridge) |
| POST | `/webhooks/mollie` | Server | Mollie payment event |

---

## Live Streaming — AWS IVS

Every live session creates an IVS channel. The creator streams from OBS using the RTMPS ingest endpoint and stream key returned by the `streamKey` GraphQL query. Viewers watch via an HLS player pointed at the channel's playback URL.

When a session ends, IVS automatically records the stream to the `wonder-woman` S3 bucket (requires `IVS_RECORDING_CONFIG_ARN`). Once recording is ready, EventBridge fires `POST /webhooks/ivs` and the session's `recordingUrl` is set — past sessions become playable instantly.

```
Creator → OBS → IVS RTMPS ingest → IVS channel → HLS playback URL → viewers
                                          ↓ (on end)
                               S3 recording → /webhooks/ivs → session.recordingUrl
```

---

## Lecture Video Uploads — AWS MediaConvert

Creators upload MP4 files via `POST /courses/lectures/:lectureId/video`. The file lands in S3, a MediaConvert job is submitted producing 1080p / 720p / 480p HLS renditions, and the lecture's `isProcessing` flag is set to true. When the job completes, EventBridge fires `POST /webhooks/mediaconvert` and `playbackUrl` is set on the lecture.

```
Creator → POST /lectures/:id/video → S3 raw upload → MediaConvert job
                                                            ↓ (on complete)
                                         /webhooks/mediaconvert → lecture.playbackUrl
```

---

## Receipt Template — Single Source of Truth

The `PurchaseReceiptMail.renderHtml(order)` method is the one place receipt HTML is built. It powers both the purchase-receipt email (sent automatically when an order completes) and the Order History "Download Receipt" button (via the `orderReceiptHtml` GraphQL query). Edit the template in one spot and both surfaces update.

---

## WebSocket — Live Chat

Connect to the `/chat` namespace using the HttpOnly auth cookie:

```javascript
const socket = io('http://localhost:4000/chat', {
  withCredentials: true,
  transports: ['websocket'],
});

socket.emit('joinSession',  { sessionId: 'uuid' });  // delivers last 50 messages
socket.emit('sendMessage',  { sessionId: 'uuid', body: 'Hello!' });
socket.emit('sendReaction', { sessionId: 'uuid', emoji: '🔥' }); // 🔥 ❤️ 👏 🙌 💯 😮
socket.emit('leaveSession', { sessionId: 'uuid' });

socket.on('chatHistory',  (messages) => { ... });
socket.on('newMessage',   (message)  => { ... });
socket.on('newReaction',  (reaction) => { ... });
socket.on('viewerCount',  (count)    => { ... });
```

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | API port (default: 4000) |
| `NODE_ENV` | Yes | `development` or `production` |
| `FRONTEND_URL` | Yes | Frontend URL for CORS + email links |
| `ADMIN_CREATION_SECRET` | Yes | Secret required to create admin accounts |
| `SUPPORT_EMAIL` | No | Support email shown in templates |
| `DATABASE_URL` | Yes | Neon PostgreSQL connection string |
| `REDIS_URL` | Yes | Upstash Redis URL |
| `JWT_SECRET` | Yes | JWT signing secret |
| `JWT_EXPIRES_IN` | Yes | Token expiry e.g. `7d` |
| `GOOGLE_CLIENT_ID` | No | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | No | Google OAuth secret |
| `GOOGLE_CALLBACK_URL` | No | Google OAuth callback URL |
| `AWS_REGION` | Yes | AWS region e.g. `us-east-1` |
| `AWS_ACCESS_KEY_ID` | Yes | AWS access key |
| `AWS_SECRET_ACCESS_KEY` | Yes | AWS secret key |
| `S3_BUCKET_NAME` | Yes | S3 bucket name e.g. `wonder-woman` |
| `IVS_RECORDING_CONFIG_ARN` | Yes | IVS recording config ARN — points IVS at S3 |
| `IVS_WEBHOOK_SECRET` | No | Shared secret for `/webhooks/ivs` verification |
| `MEDIACONVERT_ENDPOINT` | Yes | Account-specific MediaConvert endpoint URL |
| `MEDIACONVERT_ROLE_ARN` | Yes | IAM role ARN MediaConvert uses to access S3 |
| `MEDIACONVERT_WEBHOOK_SECRET` | No | Shared secret for `/webhooks/mediaconvert` |
| `MOLLIE_API_KEY` | Yes | Mollie live or test API key |
| `RESEND_API_KEY` | Yes | Resend API key |
| `MAIL_FROM` | Yes | Sender e.g. `Wonder Woman School <no-reply@wws.com>` |

---

## AWS Setup (one-time)

**IVS Recording Configuration**
```bash
aws ivs create-recording-configuration \
  --name "wonder-woman-recordings" \
  --destination-configuration "s3={bucketName=wonder-woman}" \
  --region us-east-1
# Copy the arn → IVS_RECORDING_CONFIG_ARN
```

**MediaConvert Endpoint**
```bash
aws mediaconvert describe-endpoints --region us-east-1
# Copy the url → MEDIACONVERT_ENDPOINT
```

**MediaConvert IAM Role**

In AWS Console → IAM → Roles → Create role:
- Trusted entity: `mediaconvert.amazonaws.com`
- Attach policy: `AmazonS3FullAccess` (or scoped to your bucket)
- Copy the Role ARN → `MEDIACONVERT_ROLE_ARN`

**EventBridge Rules**

Rule 1 — IVS recordings:
```
Source:      aws.ivs
Detail-type: IVS Recording State Change
Target:      HTTP POST https://your-api.com/webhooks/ivs
Header:      X-IVS-Secret: <IVS_WEBHOOK_SECRET>
```

Rule 2 — MediaConvert jobs:
```
Source:      aws.mediaconvert
Detail-type: MediaConvert Job State Change
Target:      HTTP POST https://your-api.com/webhooks/mediaconvert
Header:      X-MediaConvert-Secret: <MEDIACONVERT_WEBHOOK_SECRET>
```

---

## Role Permissions

| Operation | USER | CREATOR | ADMIN |
|---|---|---|---|
| Register / Login | ✅ | ✅ | ✅ |
| `me`, `updateProfile`, `changePassword` | ✅ | ✅ | ✅ |
| Browse courses, categories | ✅ | ✅ | ✅ |
| `enrollFree`, `myEnrollments` | ✅ | ✅ | ✅ |
| `enrolledLecture`, `markLectureComplete` | ✅ | ✅ | ✅ |
| `submitReview`, `courseReviews` | ✅ | ✅ | ✅ |
| Cart, checkout, orders, order history, receipt download | ✅ | ✅ | ✅ |
| Live sessions browse + register | ✅ | ✅ | ✅ |
| Community feed, posts, likes, comments | ✅ | ✅ | ✅ |
| Notifications | ✅ | ✅ | ✅ |
| Help center FAQ, submit ticket | ✅ | ✅ | ✅ |
| `createCourse`, `publishCourse`, CRUD | ❌ | ✅ | ✅ |
| Upload lecture video (MediaConvert) | ❌ | ✅ | ✅ |
| `createLiveSession`, `goLive`, `endLiveSession` | ❌ | ✅ | ✅ |
| `streamKey` (IVS ingest credentials) | ❌ | ✅ | ✅ |
| File uploads (thumbnail, resource, promo) | ❌ | ✅ | ✅ |
| `users`, `deactivateUser`, `activateUser` | ❌ | ❌ | ✅ |
| `adminCourses`, `createCategory` | ❌ | ❌ | ✅ |
| `createPromoCode` | ❌ | ❌ | ✅ |
| `allTickets`, `replyToTicket` | ❌ | ❌ | ✅ |
| `createFaq`, `createHelpVideo` | ❌ | ❌ | ✅ |
| `createAdmin` (requires secret) | ❌ | ❌ | ✅ |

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

## License

Private — All rights reserved © Wonder Woman School