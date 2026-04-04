# WWS (Wonder Woman School) — Backend API Documentation

> **For frontend & mobile developers.** Covers every available endpoint, request/response shapes, auth, WebSocket events, and practical usage notes.

---

## Table of Contents

1. [Overview](#overview)
2. [Base URLs & Environment](#base-urls--environment)
3. [Authentication](#authentication)
4. [GraphQL — How to Use](#graphql--how-to-use)
5. [REST Endpoints](#rest-endpoints)
6. [WebSocket — Live Chat](#websocket--live-chat)
7. [Module Reference](#module-reference)
   - [Auth](#auth-module)
   - [Users & Profile](#users--profile-module)
   - [Notifications](#notifications-module)
   - [Courses](#courses-module)
   - [Orders & Cart](#orders--cart-module)
   - [Live Sessions](#live-sessions-module)
   - [Community](#community-module)
   - [Creator Dashboard](#creator-dashboard-module)
   - [Help Center](#help-center-module)
   - [Webhooks](#webhooks)
8. [Data Types Reference](#data-types-reference)
9. [Error Handling](#error-handling)
10. [Role Permissions Table](#role-permissions-table)
11. [Notes for Mobile Dev](#notes-for-mobile-dev)

---

## Overview

The WWS API is a **hybrid REST + GraphQL** backend built with NestJS.

- **GraphQL** handles all data queries and mutations
- **REST** is used for file uploads (multipart/form-data), OAuth redirects, and webhook receivers
- **WebSocket** (`socket.io`) powers real-time live session chat

**Tech stack:** NestJS · PostgreSQL · TypeORM · GraphQL (Apollo) · JWT · Cloudinary · Mux · Resend · PayPal · Socket.io

---

## Base URLs & Environment

| Environment | Base URL |
|-------------|----------|
| Development | `http://localhost:4000` |
| Production  | `https://your-production-domain.com` |

| Path | Description |
|------|-------------|
| `/graphql` | GraphQL endpoint (POST — all queries & mutations) |
| `/graphql` (GET) | GraphQL Playground (dev only) |
| `/health` | Health check |
| `/chat` | Socket.io namespace for live chat |

---

## Authentication

### How it works

JWT Bearer tokens. After login or registration, you receive an `accessToken`. Send it in every subsequent request:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Token contents

```json
{
  "sub": "user-uuid",
  "email": "user@example.com",
  "role": "user | creator | admin",
  "tokenVersion": 0,
  "iat": 1234567890,
  "exp": 1234567890
}
```

### Token expiry

Configured via `JWT_EXPIRES_IN` (default `7d`). When expired, the user must log in again.

### Invalidate all sessions

Calling `logoutFromAllDevices` increments `tokenVersion`. All existing tokens become invalid immediately.

### Google OAuth (mobile)

Redirect the user to:
```
GET /auth/google              ← student signup/login
GET /auth/google?role=creator ← creator signup/login
```

After Google auth, the user is redirected to your frontend with the token in the URL fragment:
```
https://yourapp.com/#access_token=eyJ...&role=user
```

Extract the token from the fragment and store securely.

---

## GraphQL — How to Use

All GraphQL requests go to `POST /graphql`:

```
Content-Type: application/json
Authorization: Bearer <token>   (required for protected endpoints)
```

**Request body:**
```json
{
  "query": "query { me { id email role profile { firstName lastName avatar } } }"
}
```

**With variables:**
```json
{
  "query": "mutation Login($input: LoginInput!) { userLogin(input: $input) { accessToken user { id email } } }",
  "variables": { "input": { "email": "user@example.com", "password": "Password1!" } }
}
```

---

## REST Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | No | Health check |
| GET | `/auth/google` | No | Google OAuth redirect |
| GET | `/auth/verify-email?token=` | No | Email verification from link |
| POST | `/users/avatar` | User | Upload profile avatar (5MB, jpeg/png/webp) |
| POST | `/courses/:id/thumbnail` | Creator | Upload course thumbnail (10MB, 1280×720) |
| POST | `/courses/:id/promo` | Creator | Upload promo video (100MB) |
| POST | `/courses/:id/resource` | Creator | Upload downloadable resource (50MB) |
| DELETE | `/courses/resource/:resourceId` | Creator | Delete course resource |
| POST | `/live-sessions/:id/thumbnail` | Creator | Upload session thumbnail (10MB) |
| POST | `/live-sessions/:id/resource` | Creator | Upload session PDF/file (50MB) |
| POST | `/community/post/:id/media` | User | Upload post image or video (100MB) |
| POST | `/webhooks/mux` | Server | Mux event receiver (HMAC verified) |
| POST | `/webhooks/paypal` | Server | PayPal event receiver |

### File upload format

All file uploads use `multipart/form-data`. Include the `Authorization` header.

```
POST /courses/:id/resource
Authorization: Bearer <token>
Content-Type: multipart/form-data

resource: <file>
title: "Module 1 Slides"
```

---

## WebSocket — Live Chat

Connect to the `/chat` namespace with your JWT:

```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:4000/chat', {
  auth: { token: 'Bearer eyJ...' }
});
```

The server verifies the JWT on connect. Invalid tokens are rejected and the socket is disconnected.

### Emit events (client → server)

| Event | Payload | Description |
|---|---|---|
| `joinSession` | `{ sessionId: string }` | Join a session room. Server sends `chatHistory` immediately. |
| `leaveSession` | `{ sessionId: string }` | Leave the room. |
| `sendMessage` | `{ sessionId: string, body: string }` | Send a text message (max 500 chars). |
| `sendReaction` | `{ sessionId: string, emoji: string }` | Send an emoji reaction. Allowed: `🔥 ❤️ 👏 🙌 💯 😮` |

### Listen events (server → client)

| Event | Payload | Description |
|---|---|---|
| `chatHistory` | `ChatMessage[]` | Fired on join — last 50 messages in the session. |
| `newMessage` | `ChatMessage` | A new text or system message was sent. |
| `newReaction` | `{ userId, userName, emoji, messageId }` | An emoji reaction was sent. |

---

## Module Reference

---

### Auth Module

#### `mutation userRegister`
Register a new student. Sends verification email + welcome email.

```graphql
mutation {
  userRegister(input: {
    email: "student@example.com"
    password: "Password1!"
    firstName: "Jane"
    lastName: "Doe"
  }) {
    success
    message
  }
}
```

#### `mutation creatorRegister`
Register a new creator account.

```graphql
mutation {
  creatorRegister(input: {
    email: "creator@example.com"
    password: "Password1!"
    firstName: "John"
    lastName: "Smith"
  }) {
    success
    message
  }
}
```

#### `mutation userLogin` / `mutation creatorLogin` / `mutation adminLogin`

```graphql
mutation {
  userLogin(input: { email: "student@example.com", password: "Password1!" }) {
    accessToken
    user { id email role profile { firstName lastName avatar } }
  }
}
```

#### `mutation forgotPassword`
Sends a password reset email (safe response — no email enumeration).

```graphql
mutation {
  forgotPassword(input: { email: "user@example.com" }) {
    success message
  }
}
```

#### `mutation resetPassword`

```graphql
mutation {
  resetPassword(input: { token: "hex-token", newPassword: "NewPass1!" }) {
    success message
  }
}
```

#### `mutation resendVerificationEmail`

```graphql
mutation {
  resendVerificationEmail(email: "user@example.com")
}
```

#### `query me`
Returns the authenticated user with profile.

```graphql
query {
  me {
    id email role isEmailVerified
    profile { firstName lastName avatar bio country }
    notificationSettings { newCourses liveSessionReminders }
  }
}
```

#### `mutation createAdmin`
Requires `adminSecret` env var match.

```graphql
mutation {
  createAdmin(input: {
    email: "admin@wws.com"
    password: "Admin1!"
    firstName: "Super"
    lastName: "Admin"
    adminSecret: "your_secret"
  }) { success message }
}
```

---

### Users & Profile Module

#### `mutation updateProfile`

```graphql
mutation {
  updateProfile(input: { firstName: "Jane", bio: "Creator & educator", country: "NG" }) {
    firstName lastName bio country avatar
  }
}
```

#### `mutation changePassword`

```graphql
mutation {
  changePassword(input: { currentPassword: "OldPass1!", newPassword: "NewPass1!" }) {
    success message
  }
}
```

#### `mutation deleteAccount`
Soft-deletes the account.

#### `mutation logoutFromAllDevices`
Invalidates all existing JWTs by incrementing tokenVersion.

#### `mutation disconnectGoogle`
Clears `googleId` and reverts provider to LOCAL. Requires a password to already be set.

```graphql
mutation {
  disconnectGoogle { success message }
}
```

#### `query myStreak`
Returns the login streak for the authenticated user.

```graphql
query {
  myStreak { currentStreak longestStreak lastLoginDate }
}
```

#### Admin queries

```graphql
# List all users (paginated, searchable)
query {
  users(input: { page: 1, limit: 20, search: "jane" }) {
    users { id email role isActive createdAt profile { firstName } }
    total totalPages hasNextPage
  }
}

mutation { deactivateUser(userId: "uuid") { success message } }
mutation { activateUser(userId: "uuid") { success message } }
```

---

### Notifications Module

#### `query notifications`

```graphql
query {
  notifications(page: 1, limit: 20) {
    notifications { id type title body isRead createdAt metadata }
    total
    unreadCount
  }
}
```

#### `query unreadCount`
Used for the bell badge in the navigation.

```graphql
query { unreadCount }
```

#### `mutation markNotificationRead` / `mutation markAllNotificationsRead`

```graphql
mutation { markNotificationRead(notificationId: "uuid") { success message } }
mutation { markAllNotificationsRead { success message } }
```

#### Notification settings

```graphql
query { notificationSettings { newCourses liveSessionReminders communityMentions platformUpdates mobileAppAlerts } }
mutation { updateNotificationSettings(input: { newCourses: false }) { newCourses } }
```

---

### Courses Module

#### `query courses`
Main course listing with search, filter, sort, pagination.

```graphql
query {
  courses(filter: { page: 1, limit: 9, search: "lighting", isFree: false, sortBy: "rating" }) {
    courses {
      id title slug price isFree thumbnailUrl rating ratingCount enrolledCount
      durationLabel totalLectures
      instructor { profile { firstName lastName avatar } }
      category { name }
    }
    total totalPages hasNextPage totalFree totalPaid
  }
}
```

#### `query course(slug)`
Full course detail page.

```graphql
query {
  course(slug: "lighting-101-for-creators") {
    id title description price originalPrice isLimitedTimeOffer
    thumbnailUrl totalDurationSeconds durationLabel totalLectures
    downloadableResources hasCertificate hasLifetimeAccess
    enrolledCount rating ratingCount
    instructor { profile { firstName lastName avatar } }
    category { name }
    sections {
      id title order
      lectures { id title type durationLabel isPreview order muxPlaybackId }
    }
  }
}
```

#### `query enrolledLecture(lectureId)`
Returns `playbackUrl` only if the user is enrolled. Free preview lectures work without enrollment.

```graphql
query {
  enrolledLecture(lectureId: "uuid") {
    id title muxPlaybackId playbackUrl durationSeconds
  }
}
```

#### `mutation markLectureComplete(lectureId)`
Marks a lecture done and triggers course completion check. Sends certificate email when all lectures are complete.

```graphql
mutation { markLectureComplete(lectureId: "uuid") { success message } }
```

#### `query lectureProgress(courseId)`

```graphql
query {
  lectureProgress(courseId: "uuid") { lectureId completedAt }
}
```

#### `mutation enrollFree(courseId)`
Enroll in a free course. Sends enrollment confirmation email.

```graphql
mutation { enrollFree(courseId: "uuid") { success message } }
```

#### `query myEnrollments`

```graphql
query {
  myEnrollments { id title slug thumbnailUrl rating durationLabel }
}
```

#### `query isEnrolled(courseId)` — returns `Boolean`

#### `query courseResources(courseId)`

```graphql
query {
  courseResources(courseId: "uuid") { id title url fileType fileSize createdAt }
}
```

#### `mutation submitReview`

```graphql
mutation {
  submitReview(courseId: "uuid", rating: 5, comment: "Excellent course!") {
    id rating comment createdAt user { profile { firstName } }
  }
}
```

#### `query courseReviews(courseId)`

#### Creator mutations

```graphql
mutation { createCourse(input: { title: "Lighting 101", price: 29.99, categoryId: "uuid" }) { id slug } }
mutation { updateCourse(input: { id: "uuid", description: "New description" }) { id } }
mutation { publishCourse(courseId: "uuid") { id status } }
mutation { unpublishCourse(courseId: "uuid") { id status } }
mutation { deleteCourse(courseId: "uuid") { success message } }

mutation { createSection(input: { courseId: "uuid", title: "Getting Started", order: 1 }) { id } }
mutation { deleteSection(sectionId: "uuid") { success message } }
mutation { reorderSections(courseId: "uuid", orderedIds: ["id1", "id2", "id3"]) { success message } }

mutation { createLecture(input: { sectionId: "uuid", title: "Intro", type: VIDEO, order: 1 }) { id } }
mutation { deleteLecture(lectureId: "uuid") { success message } }
mutation { reorderLectures(sectionId: "uuid", orderedIds: ["id1", "id2"]) { success message } }

# Step 1: get upload URL
mutation { getMuxUploadUrl { uploadId uploadUrl } }
# Step 2: upload video directly to Mux using uploadUrl
# Step 3: when Mux fires video.asset.ready webhook → lecture is auto-updated
# (Or manually: setLectureVideo as fallback)
mutation { setLectureVideo(lectureId: "uuid", muxAssetId: "x", muxPlaybackId: "y", durationSeconds: 1800) { id } }
```

#### Admin mutations

```graphql
mutation { createCategory(name: "Design", description: "Design courses") { id name } }
query { adminCourses(filter: { page: 1, limit: 20 }) { courses { id title status } total } }
```

---

### Orders & Cart Module

#### `query cartCount`
Nav badge number.

```graphql
query { cartCount }
```

#### `query myCart`

```graphql
query {
  myCart {
    items {
      id addedAt
      course { id title thumbnailUrl price originalPrice durationLabel totalLectures enrolledCount }
    }
    summary { subtotal tax discount total promoCode discountPercentage }
  }
}
```

#### `mutation addToCart` / `mutation removeFromCart` / `mutation clearCart`

```graphql
mutation { addToCart(input: { courseId: "uuid" }) { success message } }
mutation { removeFromCart(courseId: "uuid") { success message } }
mutation { clearCart { success message } }
```

#### `mutation applyPromoCode`

```graphql
mutation {
  applyPromoCode(code: "WONDER10") {
    valid message discountValue discountType
    cartSummary { subtotal tax discount discountPercentage total }
  }
}
```

#### `mutation initiateCheckout`

```graphql
mutation {
  initiateCheckout(input: {
    firstName: "Jane" lastName: "Doe" country: "NG" zipCode: "100001"
    paymentMethod: PAYPAL promoCode: "WONDER10"
  }) {
    orderId
    paypalApprovalUrl   # redirect user here for PayPal
  }
}
```

#### `mutation confirmPayPalPayment`
Called by the frontend after PayPal redirects back. The PayPal webhook also handles this server-side for security.

```graphql
mutation {
  confirmPayPalPayment(orderId: "uuid", paypalOrderId: "PAYPAL-123") {
    id orderNumber status total
  }
}
```

#### `query myOrders`

```graphql
query {
  myOrders(page: 1, limit: 10) {
    orders {
      id orderNumber createdAt total status
      items { course { id title thumbnailUrl } pricePaid }
    }
    total totalPages hasNextPage
  }
}
```

#### `query order(orderId)` — single order for payment success page

#### Admin

```graphql
mutation {
  createPromoCode(code: "SUMMER20", discountType: PERCENTAGE, discountValue: 20, maxUses: 100) { id code }
}
```

---

### Live Sessions Module

#### `query liveSessionsPage`
Single call for the full live sessions page.

```graphql
query {
  liveSessionsPage {
    liveNow { id title thumbnailUrl playbackUrl viewerCount host { profile { firstName } } }
    upcoming { id title scheduledAt thumbnailUrl host { profile { firstName } } }
    recordings { id title muxAssetId thumbnailUrl endedAt }
  }
}
```

#### `query allUpcomingSessions(input)`

#### `query liveSession(id)` — full session with resources

#### `mutation registerForSession(sessionId)` / `mutation unregisterFromSession(sessionId)`

#### `query myRegistrations` / `query isRegistered(sessionId)`

#### Creator mutations

```graphql
mutation {
  createLiveSession(input: { title: "Lighting Masterclass", scheduledAt: "2026-05-01T18:00:00Z", description: "..." }) {
    id muxPlaybackId
  }
}
mutation { goLive(sessionId: "uuid") { id status startedAt } }
mutation { endLiveSession(sessionId: "uuid") { id status endedAt } }
mutation { cancelSession(sessionId: "uuid") { success message } }

query { streamKey(sessionId: "uuid") { streamKey } }   # CREATOR only — for OBS setup
query { myCreatedSessions(input: { page: 1, limit: 10 }) { sessions { id title status } total } }

mutation { addSessionLink(input: { sessionId: "uuid", title: "Slides", url: "https://..." }) { id } }
mutation { removeSessionResource(resourceId: "uuid") { success message } }
```

---

### Community Module

#### `query communityFeed`

```graphql
query {
  communityFeed(page: 1, limit: 20) {
    posts {
      id body mediaUrl mediaType likeCount commentCount createdAt
      author { profile { firstName lastName avatar } }
    }
    total totalPages hasNextPage
  }
}
```

#### `query post(postId)`

#### `mutation createPost`

```graphql
mutation {
  createPost(input: { body: "Just finished my lighting course! 🎬 @wonderwomanschool" }) {
    id body createdAt
  }
}
# Then optionally upload media:
# POST /community/post/:id/media  (field: "media")
```

#### `mutation editPost` / `mutation deletePost`

```graphql
mutation { editPost(input: { postId: "uuid", body: "Updated content" }) { id body } }
mutation { deletePost(postId: "uuid") { success message } }
```

#### `mutation likePost` / `mutation unlikePost`
#### `query isPostLiked(postId)` — returns `Boolean`

#### `mutation addComment`

```graphql
mutation {
  addComment(input: { postId: "uuid", body: "Great post!" }) {
    id body createdAt author { profile { firstName } }
  }
}
```

#### `query comments(postId, page, limit)`
#### `mutation deleteComment(commentId)`

#### `mutation followCreator(creatorId)` / `mutation unfollowCreator(creatorId)`
#### `query followers(userId)` / `query following(userId)`
#### `query isFollowing(creatorId)` — returns `Boolean`

---

### Creator Dashboard Module

All queries require `CREATOR` or `ADMIN` role.

#### `query creatorDashboard`

```graphql
query {
  creatorDashboard {
    totalStudents
    totalEarnings
    totalCourses
    totalLiveSessions
  }
}
```

#### `query earningsChart`

```graphql
query {
  earningsChart(period: "month") {
    date    # "2026-03-15" or "2026-03" depending on period
    amount
  }
}
```

#### `query recentEnrollments`

```graphql
query {
  recentEnrollments(limit: 10) {
    enrolledAt isPaid
    course { id title }
    user { profile { firstName lastName avatar } }
  }
}
```

#### `query topCourses`

```graphql
query {
  topCourses(limit: 5) { id title enrolledCount rating thumbnailUrl }
}
```

#### `query creatorProfile(userId)` — public, no auth required

```graphql
query {
  creatorProfile(userId: "uuid") {
    user { profile { firstName lastName avatar bio } }
    totalStudents
    totalCourses
    avgRating
    courses { id title price rating thumbnailUrl }
  }
}
```

---

### Help Center Module

#### `query faqCategories`

```graphql
query { faqCategories { id name iconUrl } }
```

#### `query faqs(categoryId?)`

```graphql
query { faqs(categoryId: "uuid") { id question answer category { name } } }
```

#### `query searchFaqs(query)`

```graphql
query { searchFaqs(query: "payment") { id question answer } }
```

#### `mutation submitTicket`

```graphql
mutation {
  submitTicket(input: { subject: "Payment issue", body: "I was charged twice..." }) {
    id subject status createdAt
  }
}
```

#### `query myTickets` / `query myTicket(ticketId)`

```graphql
query {
  myTickets(page: 1, limit: 10) {
    tickets { id subject status adminReply repliedAt createdAt }
    total
  }
}
```

#### `query helpVideos(category?)`

```graphql
query { helpVideos { id title description playbackUrl thumbnailUrl durationSeconds } }
```

#### Admin mutations

```graphql
mutation { createFaqCategory(input: { name: "Payments", iconUrl: "..." }) { id } }
mutation { createFaq(input: { question: "How do I...", answer: "...", categoryId: "uuid" }) { id } }
mutation { replyToTicket(input: { ticketId: "uuid", reply: "Please try..." }) { id status adminReply } }
mutation { updateTicketStatus(ticketId: "uuid", status: CLOSED) { id status } }
mutation { createHelpVideo(title: "Getting Started", muxPlaybackId: "abc123", category: "onboarding") { id } }
```

---

### Webhooks

These endpoints are called by Mux and PayPal — not by your app directly.

#### `POST /webhooks/mux`

Handles:
- `video.asset.ready` — auto-sets `muxPlaybackId` + `durationSeconds` on the matching lecture
- `video.live_stream.recording.ready` — auto-sets `muxAssetId` on the session so it appears in `pastRecordings`

Requires `MUX_WEBHOOK_SECRET` in env for HMAC signature verification.

#### `POST /webhooks/paypal`

Handles:
- `PAYMENT.CAPTURE.COMPLETED` — completes the order, enrolls user in all courses, sends receipt email

---

## Data Types Reference

### User

```typescript
{
  id: string (UUID)
  email: string
  role: 'user' | 'creator' | 'admin'
  provider: 'local' | 'google'
  isEmailVerified: boolean
  isActive: boolean
  createdAt: DateTime
  updatedAt: DateTime
  profile: UserProfile
}
```

### UserProfile

```typescript
{
  firstName: string
  lastName: string
  avatar: string | null     // Cloudinary URL
  bio: string | null
  country: string | null    // ISO country code
}
```

### UserStreak

```typescript
{
  currentStreak: number     // consecutive days logged in
  longestStreak: number     // all-time best
  lastLoginDate: Date | null
}
```

### Course

```typescript
{
  id: string
  title: string
  slug: string
  description: string | null
  thumbnailUrl: string | null
  price: number             // 0 = free
  originalPrice: number | null
  isFree: boolean           // computed: price === 0
  isLimitedTimeOffer: boolean
  totalDurationSeconds: number
  durationLabel: string     // "35.40 hours"
  downloadableResources: number
  hasCertificate: boolean
  hasLifetimeAccess: boolean
  hasMobileAccess: boolean
  enrolledCount: number
  rating: number            // 0–5
  ratingCount: number
  totalLectures: number     // computed
  status: 'draft' | 'published' | 'archived'
  instructor: User
  category: CourseCategory | null
  sections: CourseSection[]
  createdAt: DateTime
}
```

### CourseLecture

```typescript
{
  id: string
  title: string
  type: 'video' | 'reading' | 'quiz'
  durationSeconds: number
  durationLabel: string   // "26 mins"
  order: number
  isPreview: boolean
  muxPlaybackId: string | null
  playbackUrl: string | null  // only returned for enrolled users via enrolledLecture query
  content: string | null      // for reading type
}
```

### LectureProgress

```typescript
{
  lectureId: string
  completedAt: DateTime
}
```

### CourseEnrollment

```typescript
{
  id: string
  course: Course
  isPaid: boolean
  certificateUrl: string | null
  enrolledAt: DateTime
}
```

### CourseReview

```typescript
{
  id: string
  rating: number  // 1–5
  comment: string | null
  user: User
  createdAt: DateTime
}
```

### Order

```typescript
{
  id: string
  orderNumber: string     // "#PW-123456"
  status: 'pending' | 'completed' | 'failed'
  paymentMethod: 'PAYPAL' | 'CREDIT_CARD'
  subtotal: number
  tax: number
  discount: number
  total: number
  promoCode: string | null
  items: OrderItem[]
  createdAt: DateTime
}
```

### CartSummary

```typescript
{
  subtotal: number
  tax: number             // 8% of discounted subtotal
  discount: number
  total: number
  promoCode: string | null
  discountPercentage: number | null
}
```

### LiveSession

```typescript
{
  id: string
  title: string
  description: string | null
  thumbnailUrl: string | null
  status: 'scheduled' | 'live' | 'ended' | 'cancelled'
  scheduledAt: DateTime
  startedAt: DateTime | null
  endedAt: DateTime | null
  muxPlaybackId: string | null
  muxAssetId: string | null   // set after stream ends (recording)
  playbackUrl: string | null  // HLS URL
  viewerCount: number
  host: User
  resources: LiveSessionResource[]
}
```

### ChatMessage

```typescript
{
  id: string
  sessionId: string
  body: string
  type: 'text' | 'reaction' | 'system'
  user: User
  createdAt: DateTime
}
```

### Post

```typescript
{
  id: string
  body: string
  mediaUrl: string | null
  mediaType: 'image' | 'video' | null
  likeCount: number
  commentCount: number
  author: User
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Notification

```typescript
{
  id: string
  type: 'enrollment' | 'order_complete' | 'session_start' | 'community_mention' | 'certificate' | 'system'
  title: string
  body: string
  isRead: boolean
  metadata: Record<string, any> | null
  createdAt: DateTime
}
```

### SupportTicket

```typescript
{
  id: string
  subject: string
  body: string
  status: 'open' | 'in_review' | 'resolved' | 'closed'
  adminReply: string | null
  repliedAt: DateTime | null
  user: User
  createdAt: DateTime
}
```

### MessageResponse

```typescript
{
  success: boolean
  message: string
}
```

---

## Error Handling

All GraphQL errors return:

```json
{
  "errors": [
    {
      "message": "Human readable error message",
      "extensions": {
        "code": "BAD_USER_INPUT | UNAUTHENTICATED | FORBIDDEN | NOT_FOUND | CONFLICT"
      }
    }
  ]
}
```

### Error codes

| Code | Meaning | HTTP |
|------|---------|------|
| `UNAUTHENTICATED` | No token or expired token | 401 |
| `FORBIDDEN` | Insufficient role or wrong ownership | 403 |
| `BAD_USER_INPUT` | Validation failed | 400 |
| `NOT_FOUND` | Resource not found | 404 |
| `CONFLICT` | Already exists (enrolled, in cart, liked) | 409 |
| `INTERNAL_SERVER_ERROR` | Server error | 500 |

---

## Role Permissions Table

| Operation | USER | CREATOR | ADMIN |
|---|---|---|---|
| Register / Login | ✅ | ✅ | ✅ |
| `me`, `updateProfile`, `changePassword` | ✅ | ✅ | ✅ |
| `myStreak`, `disconnectGoogle` | ✅ | ✅ | ✅ |
| Browse courses, categories | ✅ | ✅ | ✅ |
| `enrollFree`, `myEnrollments`, `isEnrolled` | ✅ | ✅ | ✅ |
| `enrolledLecture`, `markLectureComplete` | ✅ | ✅ | ✅ |
| `lectureProgress`, `courseResources` | ✅ | ✅ | ✅ |
| `submitReview`, `courseReviews` | ✅ | ✅ | ✅ |
| `cartCount`, `myCart`, cart mutations | ✅ | ✅ | ✅ |
| `initiateCheckout`, `myOrders` | ✅ | ✅ | ✅ |
| Live sessions browse + register | ✅ | ✅ | ✅ |
| Community feed, posts, likes, comments | ✅ | ✅ | ✅ |
| `notifications`, `unreadCount`, mark read | ✅ | ✅ | ✅ |
| Notification settings get + update | ✅ | ✅ | ✅ |
| Help center FAQs, submit ticket | ✅ | ✅ | ✅ |
| `createCourse`, `publishCourse` | ❌ | ✅ | ✅ |
| `createSection`, `createLecture`, reorder | ❌ | ✅ | ✅ |
| `getMuxUploadUrl`, `setLectureVideo` | ❌ | ✅ | ✅ |
| `createLiveSession`, `goLive`, `endLiveSession` | ❌ | ✅ | ✅ |
| `streamKey`, `myCreatedSessions` | ❌ | ✅ | ✅ |
| `creatorDashboard`, `earningsChart` | ❌ | ✅ | ✅ |
| `recentEnrollments`, `topCourses` | ❌ | ✅ | ✅ |
| File uploads (thumbnail, resource, promo) | ❌ | ✅ | ✅ |
| `users`, `deactivateUser`, `activateUser` | ❌ | ❌ | ✅ |
| `adminCourses`, `createCategory` | ❌ | ❌ | ✅ |
| `createPromoCode` | ❌ | ❌ | ✅ |
| `allTickets`, `replyToTicket`, `updateTicketStatus` | ❌ | ❌ | ✅ |
| `createFaq`, `createFaqCategory`, `createHelpVideo` | ❌ | ❌ | ✅ |
| `createAdmin` (requires secret) | ❌ | ❌ | ✅ |

---

## Notes for Mobile Dev

1. **Store the JWT securely** — Keychain on iOS, EncryptedSharedPreferences on Android. Never plain AsyncStorage.

2. **Token refresh** — there is no refresh token. When the token expires (`7d`), redirect to login. Detect `UNAUTHENTICATED` errors and handle logout gracefully.

3. **File uploads** — use `multipart/form-data` for all REST upload endpoints. Include the `Authorization` header. GraphQL cannot handle file uploads.

4. **Google OAuth on mobile** — open the auth URL in an in-app browser (Chrome Custom Tab on Android, SFSafariViewController on iOS). After auth, Google redirects to the frontend URL — extract the token from the URL fragment before the browser closes.

5. **Mux video playback** — use an HLS player (ExoPlayer on Android, AVPlayer on iOS). The `playbackUrl` is an `.m3u8` stream: `https://stream.mux.com/{playbackId}.m3u8`. Only available via `enrolledLecture` query (checks enrollment).

6. **Live chat** — use the socket.io client library. Connect with JWT in the `auth` object. Join the session room to start receiving messages. The server delivers chat history immediately on join.

7. **PayPal payment flow:**
   1. Call `initiateCheckout` → receive `paypalApprovalUrl`
   2. Open URL in in-app browser
   3. User approves payment on PayPal
   4. PayPal webhook fires → `PAYMENT.CAPTURE.COMPLETED` → order auto-completes server-side
   5. Poll `order(orderId)` until status is `completed`, or listen to PayPal redirect back to your app

8. **Mux video upload flow (creator):**
   1. Call `getMuxUploadUrl` → receive `uploadId` + `uploadUrl`
   2. Upload video file directly to `uploadUrl` (PUT request)
   3. Mux fires `video.asset.ready` webhook → lecture auto-updated with `playbackId`
   4. No further action needed from the frontend

9. **Community @mentions** — parse `@username` in post bodies on the frontend for display highlighting. The backend parses them server-side and sends in-app notifications to mentioned users.

10. **Pagination** — all paginated queries follow the same pattern: `page` (starts at 1) and `limit`. Response always includes `total`, `totalPages`, `hasNextPage`.

11. **Image URLs** — all image URLs are Cloudinary CDN URLs. Append transformation params for resizing: `https://res.cloudinary.com/{cloud}/image/upload/w_200,h_200,c_fill/{public_id}.jpg`

12. **GraphQL Playground** — available at `http://localhost:4000/graphql` in development. Use it to explore the full schema interactively.