# WWS (Wonder Woman School) — Backend API Documentation

> **For mobile developers.** This document covers everything you need to integrate the WWS backend into the mobile app — base URLs, authentication, every available endpoint, request/response shapes, and practical usage notes.

---

## Table of Contents

1. [Overview](#overview)
2. [Base URLs & Environment](#base-urls--environment)
3. [Authentication](#authentication)
4. [GraphQL — How to Use](#graphql--how-to-use)
5. [REST Endpoints](#rest-endpoints)
6. [Module Reference](#module-reference)
   - [Auth](#auth-module)
   - [Users & Profile](#users--profile-module)
   - [Notification Settings](#notification-settings-module)
   - [Courses](#courses-module)
   - [Orders & Cart](#orders--cart-module)
   - [Live Sessions](#live-sessions-module)
7. [Data Types Reference](#data-types-reference)
8. [Error Handling](#error-handling)
9. [Role Permissions Table](#role-permissions-table)

---

## Overview

The WWS API is a **hybrid REST + GraphQL** backend built with NestJS.

- **GraphQL** handles all data queries and mutations (the vast majority of endpoints)
- **REST** is used only where GraphQL falls short: file uploads (multipart/form-data) and OAuth redirect flows

**Tech stack:** NestJS · PostgreSQL · TypeORM · GraphQL (Apollo) · JWT Auth · Cloudinary · Mux · Resend · PayPal

---

## Base URLs & Environment

| Environment | Base URL |
|-------------|----------|
| Development | `http://localhost:4000` |
| Production  | `https://your-production-domain.com` |

| Path | Description |
|------|-------------|
| `/graphql` | GraphQL endpoint (all queries & mutations) |
| `/graphql` (GET) | GraphQL Playground (dev only) |
| `/health` | Health check — returns `{ status: "ok", timestamp, environment }` |

---

## Authentication

### How it works

The API uses **JWT Bearer tokens**. After login or registration, you receive an `accessToken`. Send it in every subsequent request.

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

Configured via `JWT_EXPIRES_IN` env var (default `7d`). When a token expires, the user must log in again.

### Invalidating all sessions

Calling `logoutFromAllDevices` increments `tokenVersion` on the user. All existing tokens immediately become invalid, forcing re-login on all devices.

### Google OAuth flow (mobile)

For Google Sign-In on mobile, redirect the user to:

```
GET https://api.yourapp.com/auth/google
GET https://api.yourapp.com/auth/google?role=creator   ← for creator signup
```

After Google authenticates the user, they are redirected to your `FRONTEND_URL` with the token in the URL fragment:

```
https://yourapp.com/#access_token=eyJ...&role=user
```

Extract the token from the fragment and store it securely.

---

## GraphQL — How to Use

All GraphQL requests go to `POST /graphql` with:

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
  "query": "mutation Login($input: LoginInput!) { userLogin(input: $input) { accessToken user { id email role } } }",
  "variables": {
    "input": {
      "email": "user@example.com",
      "password": "Password1!"
    }
  }
}
```

---

## REST Endpoints

These are the only REST endpoints. Everything else is GraphQL.

### `GET /health`
No auth required.
```json
{ "status": "ok", "timestamp": "2026-04-02T10:00:00.000Z", "environment": "production" }
```

### `GET /auth/google`
Redirects to Google OAuth. No auth required.
- Add `?role=creator` for creator signup.

### `GET /auth/google/callback`
Handled automatically by Passport. Do not call directly.

### `GET /auth/verify-email?token=<token>`
No auth required. Called when user clicks the verification link in their email.
- On success: redirects to `FRONTEND_URL/login?verified=true`
- On failure: redirects to `FRONTEND_URL/auth/error?message=...`

### `POST /users/avatar`
**Auth required.** Upload user profile avatar.
- Content-Type: `multipart/form-data`
- Field name: `avatar`
- Max size: 5MB
- Allowed types: `image/jpeg`, `image/png`, `image/webp`
- Returns: `UserProfile` object with updated `avatar` URL

```
POST /users/avatar
Authorization: Bearer <token>
Content-Type: multipart/form-data

avatar: <file>
```

### `POST /courses/:id/thumbnail`
**Auth required (Creator).** Upload course thumbnail image.
- Content-Type: `multipart/form-data`
- Field name: `thumbnail`
- Max size: 10MB
- Allowed types: `image/jpeg`, `image/png`, `image/webp`
- Auto-resized to 1280×720 on Cloudinary
- Returns: updated `Course` object

### `POST /courses/:id/promo`
**Auth required (Creator).** Upload course promo video (plays on card hover).
- Content-Type: `multipart/form-data`
- Field name: `promo`
- Max size: 100MB
- Allowed types: `video/mp4`, `video/webm`, `video/quicktime`
- Returns: updated `Course` object

---

## Module Reference

---

### Auth Module

#### `mutation userRegister`
Register a new student account. Sends verification email.

```graphql
mutation {
  userRegister(input: {
    firstName: "John"
    lastName: "Doe"
    email: "john@example.com"
    password: "Password1!"
  }) {
    success
    message
  }
}
```

**Password rules:** min 8 chars, max 32, must contain uppercase, lowercase, number, and special character (`@$!%*?&`).

**Returns:** `MessageResponse { success: Boolean!, message: String! }`

---

#### `mutation creatorRegister`
Register a new creator account. Same input as `userRegister`.

```graphql
mutation {
  creatorRegister(input: {
    firstName: "Jane"
    lastName: "Smith"
    email: "jane@example.com"
    password: "Password1!"
  }) {
    success
    message
  }
}
```

---

#### `mutation userLogin` / `creatorLogin` / `adminLogin`
Login with email and password. Role-scoped — using `userLogin` with a creator account will fail.

```graphql
mutation {
  userLogin(input: {
    email: "john@example.com"
    password: "Password1!"
  }) {
    accessToken
    user {
      id
      email
      role
      provider
      isEmailVerified
      profile {
        firstName
        lastName
        avatar
        bio
        country
      }
    }
  }
}
```

**Returns:** `AuthResponse { accessToken: String!, user: User! }`

---

#### `mutation createAdmin`
Create an admin account. Requires `adminSecret` matching server config.

```graphql
mutation {
  createAdmin(input: {
    firstName: "Admin"
    lastName: "User"
    email: "admin@example.com"
    password: "Password1!"
    adminSecret: "your-admin-creation-secret"
  }) {
    success
    message
  }
}
```

---

#### `mutation forgotPassword`
Send password reset email. Always returns success (never reveals if email exists).

```graphql
mutation {
  forgotPassword(input: { email: "john@example.com" }) {
    success
    message
  }
}
```

---

#### `mutation resetPassword`
Reset password using token from email link.

```graphql
mutation {
  resetPassword(input: {
    token: "abc123..."
    newPassword: "NewPassword1!"
  }) {
    success
    message
  }
}
```

---

#### `mutation resendVerificationEmail`

```graphql
mutation {
  resendVerificationEmail(email: "john@example.com") {
    success
    message
  }
}
```

---

#### `query me`
Get the currently authenticated user. **Auth required.**

```graphql
query {
  me {
    id
    email
    role
    provider
    isEmailVerified
    isActive
    createdAt
    profile {
      firstName
      lastName
      fullName
      avatar
      bio
      country
    }
    notificationSettings {
      newCourses
      liveSessionReminders
      communityMentions
      platformUpdates
      mobileAppAlerts
    }
  }
}
```

---

### Users & Profile Module

#### `mutation updateProfile`
**Auth required.**

```graphql
mutation {
  updateProfile(input: {
    firstName: "John"
    lastName: "Doe"
    bio: "Content creator and educator"
    country: "Nigeria"
  }) {
    id
    firstName
    lastName
    fullName
    bio
    country
    avatar
    updatedAt
  }
}
```

All fields are optional — only send what changed.

---

#### `mutation changePassword`
**Auth required.** Only works for local (email/password) accounts. Google accounts cannot use this.

```graphql
mutation {
  changePassword(input: {
    currentPassword: "OldPassword1!"
    newPassword: "NewPassword1!"
    confirmPassword: "NewPassword1!"
  }) {
    success
    message
  }
}
```

---

#### `mutation deleteAccount`
**Auth required.** Soft-deletes the account.

```graphql
mutation {
  deleteAccount {
    success
    message
  }
}
```

---

#### `mutation logoutFromAllDevices`
**Auth required.** Invalidates all existing JWT tokens for this user.

```graphql
mutation {
  logoutFromAllDevices {
    success
    message
  }
}
```

---

#### Admin only — User management

```graphql
# List all users (paginated, searchable, filterable by role)
query {
  users(input: { page: 1, limit: 20, search: "john", role: "user" }) {
    users { id email role isActive createdAt profile { firstName lastName } }
    total page totalPages hasNextPage hasPreviousPage
  }
}

# Get single user
query { user(id: "uuid") { id email role profile { firstName } } }

# Deactivate / activate user
mutation { deactivateUser(userId: "uuid") { success message } }
mutation { activateUser(userId: "uuid") { success message } }
```

---

### Notification Settings Module

#### `query notificationSettings`
**Auth required.**

```graphql
query {
  notificationSettings {
    id
    newCourses
    liveSessionReminders
    communityMentions
    platformUpdates
    mobileAppAlerts
    createdAt
    updatedAt
  }
}
```

#### `mutation updateNotificationSettings`
**Auth required.** All fields optional — send only what changed.

```graphql
mutation {
  updateNotificationSettings(input: {
    newCourses: true
    liveSessionReminders: true
    communityMentions: false
    platformUpdates: false
    mobileAppAlerts: true
  }) {
    newCourses
    liveSessionReminders
    communityMentions
    platformUpdates
    mobileAppAlerts
  }
}
```

---

### Courses Module

#### `query courses` — Main listing page
**Auth required.**

```graphql
query {
  courses(filter: {
    page: 1
    limit: 9
    search: "lighting"
    isFree: false          # true = free only, false = paid only, omit = all
    categoryId: "uuid"     # optional category filter
    sortBy: "title"        # createdAt | title | price | rating | enrolledCount
    sortOrder: "ASC"       # ASC | DESC
  }) {
    courses {
      id
      title
      slug
      description
      thumbnailUrl
      price
      originalPrice
      isLimitedTimeOffer
      isFree
      rating
      ratingCount
      enrolledCount
      durationLabel
      totalLectures
      status
      instructor {
        id
        profile { firstName lastName avatar }
      }
      category { id name }
      createdAt
    }
    total
    page
    totalPages
    hasNextPage
    totalFree
    totalPaid
  }
}
```

---

#### `query course` — Course detail page

```graphql
query {
  course(slug: "lighting-101-for-creators-part-one") {
    id
    title
    slug
    description
    thumbnailUrl
    promoVideoPlaybackId
    price
    originalPrice
    isLimitedTimeOffer
    isFree
    totalDurationSeconds
    durationLabel
    downloadableResources
    hasCertificate
    hasLifetimeAccess
    hasMobileAccess
    enrolledCount
    rating
    ratingCount
    status
    instructor {
      id
      profile { firstName lastName avatar bio }
    }
    category { id name }
    sections {
      id
      title
      order
      lectureCount
      lectures {
        id
        title
        type
        durationSeconds
        durationLabel
        order
        isPreview
        muxPlaybackId
      }
    }
    createdAt
    updatedAt
  }
}
```

---

#### `query relatedCourses`

```graphql
query {
  relatedCourses(courseId: "uuid", limit: 3) {
    id title slug thumbnailUrl price isFree rating enrolledCount
    instructor { profile { firstName } }
    category { name }
  }
}
```

---

#### `query isEnrolled`
**Auth required.** Returns `true` if user has access to the course.

```graphql
query {
  isEnrolled(courseId: "uuid")
}
```

---

#### `query myEnrollments`
**Auth required.** All courses the user has access to.

```graphql
query {
  myEnrollments {
    id title slug thumbnailUrl durationLabel totalLectures
    instructor { profile { firstName } }
  }
}
```

---

#### `query categories`

```graphql
query {
  categories {
    id
    name
    description
    iconUrl
  }
}
```

---

#### `mutation enrollFree`
**Auth required.** Enroll in a free course. Paid courses must go through cart/checkout.

```graphql
mutation {
  enrollFree(courseId: "uuid") {
    success
    message
  }
}
```

---

#### Creator — Course management

```graphql
# Create course draft
mutation {
  createCourse(input: {
    title: "Lighting 101 for Creators"
    description: "Learn professional lighting..."
    price: 25.30
    originalPrice: 46.00
    isLimitedTimeOffer: true
    categoryId: "uuid"
  }) {
    id slug status
  }
}

# Update course
mutation {
  updateCourse(input: {
    id: "uuid"
    title: "Updated Title"
    price: 29.99
  }) {
    id title price
  }
}

# Publish course (requires at least one section)
mutation { publishCourse(courseId: "uuid") { id status } }

# Unpublish back to draft
mutation { unpublishCourse(courseId: "uuid") { id status } }

# Delete (soft delete)
mutation { deleteCourse(courseId: "uuid") { success message } }
```

---

#### Creator — Section management

```graphql
# Create section
mutation {
  createSection(input: {
    courseId: "uuid"
    title: "Editing Fundamentals"
    order: 0
  }) {
    id title order
  }
}

# Delete section
mutation { deleteSection(sectionId: "uuid") { success message } }
```

---

#### Creator — Lecture management

```graphql
# Create lecture
mutation {
  createLecture(input: {
    sectionId: "uuid"
    title: "Introduction to Lighting"
    type: "video"           # video | reading | quiz
    durationSeconds: 1560   # 26 minutes
    order: 0
    isPreview: true         # visible without enrollment
    content: null           # for reading type only
  }) {
    id title type durationLabel isPreview
  }
}

# Get Mux direct upload URL (step 1 of video upload)
mutation {
  getMuxUploadUrl {
    uploadId
    uploadUrl   # PUT your video file to this URL directly
  }
}

# After Mux processes the video, link it to the lecture (step 2)
mutation {
  setLectureVideo(
    lectureId: "uuid"
    muxAssetId: "mux-asset-id"
    muxPlaybackId: "mux-playback-id"
    durationSeconds: 1560
  ) {
    id muxPlaybackId durationLabel
  }
}

# Delete lecture (also deletes from Mux)
mutation { deleteLecture(lectureId: "uuid") { success message } }
```

---

#### Admin — Courses

```graphql
# Create category
mutation {
  createCategory(name: "Design", description: "Design courses") {
    id name
  }
}

# Get all courses (all statuses, no filter)
query {
  adminCourses(filter: { page: 1, limit: 20, search: "lighting" }) {
    courses { id title status instructor { profile { firstName } } }
    total
  }
}
```

---

### Orders & Cart Module

#### `query myCart`
**Auth required.**

```graphql
query {
  myCart {
    items {
      id
      addedAt
      course {
        id
        title
        thumbnailUrl
        price
        originalPrice
        isLimitedTimeOffer
        durationLabel
        totalLectures
        enrolledCount
        instructor { profile { firstName } }
      }
    }
    summary {
      subtotal
      tax
      discount
      total
      promoCode
      discountPercentage
    }
  }
}
```

---

#### `mutation addToCart`
**Auth required.** Only for paid courses — use `enrollFree` for free courses.

```graphql
mutation {
  addToCart(input: { courseId: "uuid" }) {
    success
    message
  }
}
```

---

#### `mutation removeFromCart`
**Auth required.**

```graphql
mutation {
  removeFromCart(courseId: "uuid") {
    success
    message
  }
}
```

---

#### `mutation clearCart`
**Auth required.**

```graphql
mutation {
  clearCart {
    success
    message
  }
}
```

---

#### `mutation applyPromoCode`
**Auth required.** Validates code and returns updated cart totals.

```graphql
mutation {
  applyPromoCode(code: "WONDER10") {
    valid
    message
    discountValue
    discountType
    cartSummary {
      subtotal
      tax
      discount
      discountPercentage
      total
      promoCode
    }
  }
}
```

---

#### `mutation initiateCheckout`
**Auth required.** Creates a pending order and returns payment info.

```graphql
# PayPal
mutation {
  initiateCheckout(input: {
    firstName: "John"
    lastName: "Doe"
    country: "United States"
    zipCode: "110097"
    paymentMethod: PAYPAL
    promoCode: "WONDER10"
  }) {
    orderId
    paypalApprovalUrl   # redirect user here to approve PayPal payment
  }
}

# Credit Card
mutation {
  initiateCheckout(input: {
    firstName: "John"
    lastName: "Doe"
    country: "United States"
    zipCode: "110097"
    paymentMethod: CREDIT_CARD
  }) {
    orderId             # use this to confirm after card processing
  }
}
```

---

#### `mutation confirmPayPalPayment`
**Auth required.** Call after user returns from PayPal approval URL.

```graphql
mutation {
  confirmPayPalPayment(
    orderId: "our-internal-order-uuid"
    paypalOrderId: "paypal-order-id-from-approval-url"
  ) {
    id
    orderNumber
    status
    total
    items {
      course { id title }
      pricePaid
    }
  }
}
```

---

#### `mutation confirmCreditCardPayment`
**Auth required.** Call after processing card payment via Coinflow.

```graphql
mutation {
  confirmCreditCardPayment(
    orderId: "our-internal-order-uuid"
    paymentReference: "coinflow-transaction-id"
  ) {
    id
    orderNumber
    status
    total
  }
}
```

---

#### `query myOrders`
**Auth required.** Purchase history.

```graphql
query {
  myOrders(page: 1, limit: 10) {
    orders {
      id
      orderNumber
      createdAt
      subtotal
      tax
      discount
      total
      promoCode
      paymentMethod
      status
      billingFirstName
      billingLastName
      billingCountry
      items {
        id
        pricePaid
        course {
          id
          title
          thumbnailUrl
          durationLabel
          totalLectures
          enrolledCount
        }
      }
    }
    total
    page
    totalPages
    hasNextPage
  }
}
```

---

#### `query order` — Single order (payment success page)

```graphql
query {
  order(orderId: "uuid") {
    id
    orderNumber
    createdAt
    total
    status
    items {
      pricePaid
      course { id title thumbnailUrl durationLabel totalLectures enrolledCount }
    }
  }
}
```

---

#### Admin — Promo codes

```graphql
mutation {
  createPromoCode(
    code: "WONDER10"
    discountType: PERCENTAGE   # PERCENTAGE | FIXED
    discountValue: 10          # 10% off
    expiresAt: "2026-12-31T23:59:59Z"
    maxUses: 500
  ) {
    id code discountType discountValue isActive expiresAt maxUses usedCount
  }
}
```

---

### Live Sessions Module

#### `query liveSessionsPage` — Main page (single call for all sections)
**Auth required.**

```graphql
query {
  liveSessionsPage(
    upcomingInput: { page: 1, limit: 6 }
    recordingsInput: { page: 1, limit: 6 }
  ) {
    liveNow {
      id title status viewerCount thumbnailUrl muxPlaybackId playbackUrl
      host { profile { firstName lastName avatar } }
      resources { id title url type }
    }
    upcoming {
      sessions {
        id title scheduledAt viewerCount thumbnailUrl
        host { profile { firstName lastName avatar } }
      }
      total totalPages hasNextPage
    }
    recordings {
      sessions {
        id title endedAt viewerCount muxPlaybackId muxAssetId playbackUrl thumbnailFallback
        host { profile { firstName lastName avatar } }
      }
      total totalPages hasNextPage
    }
  }
}
```

---

#### `query allUpcomingSessions` — View all upcoming (full grid)

```graphql
query {
  allUpcomingSessions(input: { page: 1, limit: 9 }) {
    sessions {
      id title scheduledAt viewerCount thumbnailUrl
      host { profile { firstName lastName avatar } }
    }
    total totalPages hasNextPage
  }
}
```

---

#### `query liveSession` — Single session (in-session view)

```graphql
query {
  liveSession(id: "uuid") {
    id title description status scheduledAt startedAt endedAt
    viewerCount muxPlaybackId playbackUrl thumbnailUrl thumbnailFallback
    host { id profile { firstName lastName avatar } }
    resources { id title url type fileSize createdAt }
  }
}
```

---

#### `query myRegistrations` / `query isRegistered`
**Auth required.**

```graphql
query { myRegistrations { id title scheduledAt status } }

query { isRegistered(sessionId: "uuid") }
```

---

#### `mutation registerForSession` / `mutation unregisterFromSession`
**Auth required.**

```graphql
mutation { registerForSession(sessionId: "uuid") { success message } }
mutation { unregisterFromSession(sessionId: "uuid") { success message } }
```

---

#### Creator — Session management

```graphql
# Create session (auto-provisions Mux live stream)
mutation {
  createLiveSession(input: {
    title: "Viral Hook Masterclass"
    description: "Learn how to create viral hooks..."
    scheduledAt: "2026-05-01T14:00:00.000Z"
  }) {
    id title status scheduledAt muxPlaybackId
  }
}

# Update session (only while SCHEDULED)
mutation {
  updateLiveSession(input: {
    id: "uuid"
    title: "Updated Title"
    scheduledAt: "2026-05-02T14:00:00.000Z"
  }) {
    id title scheduledAt
  }
}

# Get stream key (paste into OBS/Streamyard to go live)
query {
  streamKey(sessionId: "uuid") {
    streamKey
    sessionId
  }
}

# Go live — sends "We're live!" email to all registered attendees
mutation { goLive(sessionId: "uuid") { id status startedAt } }

# End the live stream
mutation { endLiveSession(sessionId: "uuid") { id status endedAt } }

# Cancel a scheduled session
mutation { cancelLiveSession(sessionId: "uuid") { success message } }

# My created sessions
query {
  myCreatedSessions(input: { page: 1, limit: 10 }) {
    sessions { id title status scheduledAt viewerCount }
    total totalPages hasNextPage
  }
}
```

---

#### Creator — Share resources during session

```graphql
# Share a link (only while session is LIVE)
mutation {
  addSessionLink(input: {
    sessionId: "uuid"
    title: "Transition Checklist"
    url: "https://docs.google.com/your-doc"
  }) {
    id title url type createdAt
  }
}

# Remove a resource
mutation { removeSessionResource(resourceId: "uuid") { success message } }
```

---

## Data Types Reference

### User
```typescript
{
  id: string           // UUID
  email: string
  role: "user" | "creator" | "admin"
  provider: "local" | "google"
  isEmailVerified: boolean
  isActive: boolean
  createdAt: DateTime
  updatedAt: DateTime
  deletedAt?: DateTime
  profile?: UserProfile
  notificationSettings?: NotificationSettings
}
```

### UserProfile
```typescript
{
  id: string
  firstName: string
  lastName: string
  fullName: string     // computed: firstName + lastName
  bio?: string
  country?: string
  avatar?: string      // Cloudinary URL
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Course
```typescript
{
  id: string
  title: string
  slug: string         // URL-friendly unique identifier
  description?: string
  thumbnailUrl?: string
  promoVideoPlaybackId?: string
  price: number        // 0 = free
  originalPrice?: number
  isLimitedTimeOffer: boolean
  isFree: boolean      // computed: price === 0
  totalDurationSeconds: number
  durationLabel: string  // computed: "35.40 hours"
  downloadableResources: number
  hasCertificate: boolean
  hasLifetimeAccess: boolean
  hasMobileAccess: boolean
  enrolledCount: number
  rating: number       // 0.00 - 5.00
  ratingCount: number
  totalLectures: number  // computed: sum of all section lectures
  status: "draft" | "published" | "archived"
  instructor: User
  category?: CourseCategory
  sections?: CourseSection[]
  createdAt: DateTime
  updatedAt: DateTime
}
```

### CourseSection
```typescript
{
  id: string
  title: string
  order: number
  lectureCount: number   // computed
  lectures: CourseLecture[]
  createdAt: DateTime
}
```

### CourseLecture
```typescript
{
  id: string
  title: string
  type: "video" | "reading" | "quiz"
  durationSeconds: number
  durationLabel: string    // computed: "26 mins" or "1.26 hours"
  order: number
  isPreview: boolean       // visible without enrollment
  muxPlaybackId?: string
  playbackUrl?: string     // computed: HLS stream URL
  content?: string         // for reading type
  createdAt: DateTime
}
```

### LiveSession
```typescript
{
  id: string
  title: string
  description?: string
  thumbnailUrl?: string
  status: "scheduled" | "live" | "ended" | "cancelled"
  scheduledAt: DateTime
  startedAt?: DateTime
  endedAt?: DateTime
  muxPlaybackId?: string
  muxAssetId?: string
  viewerCount: number
  playbackUrl?: string       // computed HLS URL
  thumbnailFallback?: string // computed Mux thumbnail
  host: User
  resources: LiveSessionResource[]
  createdAt: DateTime
  updatedAt: DateTime
}
```

### LiveSessionResource
```typescript
{
  id: string
  title: string
  url: string
  type: "link" | "file"
  fileSize?: number
  createdAt: DateTime
}
```

### Order
```typescript
{
  id: string
  orderNumber: string    // e.g. "#PW-982341"
  user: User
  items: OrderItem[]
  subtotal: number
  tax: number
  discount: number
  total: number
  promoCode?: string
  paymentMethod?: "credit_card" | "paypal"
  status: "pending" | "completed" | "failed" | "refunded"
  billingFirstName?: string
  billingLastName?: string
  billingCountry?: string
  billingZipCode?: string
  createdAt: DateTime
  updatedAt: DateTime
}
```

### OrderItem
```typescript
{
  id: string
  course: Course
  pricePaid: number    // price at time of purchase (locked)
  createdAt: DateTime
}
```

### CartItem
```typescript
{
  id: string
  course: Course
  addedAt: DateTime
}
```

### CartSummary
```typescript
{
  subtotal: number
  tax: number            // 8% of (subtotal - discount)
  discount: number
  total: number
  promoCode?: string
  discountPercentage?: number
}
```

### NotificationSettings
```typescript
{
  id: string
  newCourses: boolean           // default: true
  liveSessionReminders: boolean // default: true
  communityMentions: boolean    // default: true
  platformUpdates: boolean      // default: false
  mobileAppAlerts: boolean      // default: false
  createdAt: DateTime
  updatedAt: DateTime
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

All GraphQL errors return in this shape:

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

### Common error codes

| Code | Meaning | HTTP equivalent |
|------|---------|-----------------|
| `UNAUTHENTICATED` | No token or invalid/expired token | 401 |
| `FORBIDDEN` | Valid token but insufficient role | 403 |
| `BAD_USER_INPUT` | Validation failed | 400 |
| `NOT_FOUND` | Resource not found | 404 |
| `CONFLICT` | Resource already exists (e.g. already enrolled, already in cart) | 409 |
| `INTERNAL_SERVER_ERROR` | Something went wrong on the server | 500 |

### Validation errors
When input validation fails (e.g. password too weak, invalid email), the message will describe exactly what's wrong:
- `"Password must contain uppercase, lowercase, number and special character"`
- `"Please provide a valid email address"`

---

## Role Permissions Table

| Endpoint | USER | CREATOR | ADMIN |
|----------|------|---------|-------|
| `userRegister / userLogin` | ✅ | ✅ | ✅ |
| `me`, `updateProfile`, `changePassword` | ✅ | ✅ | ✅ |
| `courses`, `course`, `categories` | ✅ | ✅ | ✅ |
| `enrollFree` | ✅ | ✅ | ✅ |
| `myEnrollments`, `isEnrolled` | ✅ | ✅ | ✅ |
| `myCart`, `addToCart`, `checkout` | ✅ | ✅ | ✅ |
| `myOrders`, `order` | ✅ | ✅ | ✅ |
| `liveSessionsPage`, `allUpcomingSessions` | ✅ | ✅ | ✅ |
| `registerForSession` | ✅ | ✅ | ✅ |
| `notificationSettings`, `updateNotificationSettings` | ✅ | ✅ | ✅ |
| `createCourse`, `publishCourse`, `createSection` | ❌ | ✅ | ✅ |
| `createLiveSession`, `goLive`, `endLiveSession` | ❌ | ✅ | ✅ |
| `streamKey`, `myCreatedSessions` | ❌ | ✅ | ✅ |
| `addSessionLink`, `getMuxUploadUrl` | ❌ | ✅ | ✅ |
| `users`, `user`, `deactivateUser`, `activateUser` | ❌ | ❌ | ✅ |
| `adminCourses`, `createCategory` | ❌ | ❌ | ✅ |
| `createPromoCode` | ❌ | ❌ | ✅ |
| `createAdmin` | ❌ | ❌ | ✅ (with secret) |

---

## Notes for Mobile Dev

1. **Store the JWT securely** — use the platform's secure storage (Keychain on iOS, EncryptedSharedPreferences on Android). Never store in plain SharedPreferences or AsyncStorage.

2. **Token refresh** — there is no refresh token. When the access token expires (7 days), redirect to login. The app should detect `UNAUTHENTICATED` errors and handle logout gracefully.

3. **File uploads** — use `multipart/form-data` for avatar, thumbnail, and promo video. These are REST endpoints, not GraphQL. Include the `Authorization` header.

4. **Google OAuth on mobile** — open the Google auth URL in an in-app browser (Chrome Custom Tab on Android, SFSafariViewController on iOS). After authentication, Google redirects to the frontend URL. Extract the token from the URL fragment before the browser closes.

5. **Mux video playback** — use an HLS player (ExoPlayer on Android, AVPlayer on iOS). The `playbackUrl` field returns an `.m3u8` HLS stream URL: `https://stream.mux.com/{playbackId}.m3u8`

6. **PayPal payment** — open `paypalApprovalUrl` in an in-app browser. After approval, PayPal redirects to your app's deep link or frontend URL. Extract the `paypalOrderId` from the URL and call `confirmPayPalPayment`.

7. **Cart count** — to show the badge number on the cart icon, call `myCart` and count `items.length`. There is no separate `getCartCount` query yet.

8. **Pagination** — all paginated queries follow the same pattern: send `page` (starts at 1) and `limit`. Response always includes `total`, `totalPages`, `hasNextPage`.

9. **Image URLs** — all image URLs are Cloudinary CDN URLs. They are stable and cacheable. Append Cloudinary transformation parameters if you need different sizes: `https://res.cloudinary.com/your-cloud/image/upload/w_200,h_200,c_fill/{public_id}.jpg`

10. **GraphQL Playground** — available at `http://localhost:4000/graphql` in development. Use it to explore the full schema and test queries interactively.
