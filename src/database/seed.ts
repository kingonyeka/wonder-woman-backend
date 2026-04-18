/**
 * WWS Database Seed Script
 *
 * Populates the database with realistic test data covering the full
 * platform flow — auth, courses, enrollments, orders, live sessions,
 * community, help center, and notifications.
 *
 * Usage:
 *   npx ts-node -r tsconfig-paths/register src/database/seed.ts
 *
 * Or add to package.json scripts:
 *   "seed": "npx ts-node -r tsconfig-paths/register src/database/seed.ts"
 *
 * Safe to re-run — checks for existing data before inserting.
 * To reset: truncate all tables first or drop/recreate the database.
 *
 * Test credentials after seeding:
 *   Admin:    admin@wws.com          / Admin1234!
 *   Creator:  janedoe@wws.com        / Creator1234!
 *   Creator:  mikeobi@wws.com        / Creator1234!
 *   Student:  alice@example.com      / Student1234!
 *   Student:  bob@example.com        / Student1234!
 *   Student:  chioma@example.com     / Student1234!
 *   Student:  david@example.com      / Student1234!
 *   Student:  emeka@example.com      / Student1234!
 */

// import 'reflect-metadata';
// import * as dotenv from 'dotenv';
// import * as bcrypt from 'bcrypt';
// import { DataSource } from 'typeorm';
// import { join } from 'path';

// dotenv.config();

// ─── Entity imports ──────────────────────────────────────────────────────────

// import { User, UserRole, AuthProvider } from '../modules/users/entities/user.entity';
// import { UserProfile } from '../modules/users/entities/user-profile.entity';
// import { UserStreak } from '../modules/users/entities/user-streak.entity';
// import { NotificationSettings } from '../modules/notifications/entities/notification.settings.entity';
// import { Notification, NotificationType } from '../modules/notifications/entities/notification.entity';

// import { CourseCategory } from '../modules/courses/entities/course-category.entity';
// import { Course, CourseStatus } from '../modules/courses/entities/course.entity';
// import { CourseSection } from '../modules/courses/entities/course-section.entity';
// import { CourseLecture, LectureType } from '../modules/courses/entities/course-lecture.entity';
// import { CourseEnrollment } from '../modules/courses/entities/course-enrollment.entity';
// import { CourseReview } from '../modules/courses/entities/course-review.entity';
// import { CourseResource } from '../modules/courses/entities/course-resource.entity';
// import { LectureProgress } from '../modules/courses/entities/lecture-progress.entity';

// import { Order, OrderStatus, PaymentMethod } from '../modules/orders/entities/order.entity';
// import { OrderItem } from '../modules/orders/entities/order.item.entity';
// import { CartItem } from '../modules/orders/entities/cart.item.entity';
// import { PromoCode, DiscountType } from '../modules/orders/entities/promo.code.entity';

// import { LiveSession, LiveSessionStatus } from '../modules/live-sessions/entities/live-session.entity';
// import { LiveSessionAttendee } from '../modules/live-sessions/entities/live-session-attendee.entity';
// import { LiveSessionResource, ResourceType } from '../modules/live-sessions/entities/live-session-resource.entity';

// import { Post } from '../modules/community/entities/post.entity';
// import { PostComment } from '../modules/community/entities/post-comment.entity';
// import { PostLike } from '../modules/community/entities/post-like.entity';
// import { Follow } from '../modules/community/entities/follow.entity';
// import { SavedPost } from '../modules/community/entities/saved-post.entity';

// import { ChatMessage, ChatMessageType } from '../modules/chat/entities/chat-message.entity';

// import { Faq } from '../modules/help-center/entities/faq.entity';
// import { FaqCategory } from '../modules/help-center/entities/faq-category.entity';
// import { SupportTicket, TicketStatus } from '../modules/help-center/entities/support-ticket.entity';
// import { HelpVideo } from '../modules/help-center/entities/help-video.entity';

// ─── Data source ─────────────────────────────────────────────────────────────

// const AppDataSource = new DataSource({
//   type: 'postgres',
//   url: process.env.DATABASE_URL,
//   ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : false,
//   synchronize: true,
//   logging: false,
//   entities: [
//     User, UserProfile, UserStreak, NotificationSettings, Notification,
//     CourseCategory, Course, CourseSection, CourseLecture, CourseEnrollment,
//     CourseReview, CourseResource, LectureProgress,
//     Order, OrderItem, CartItem, PromoCode,
//     LiveSession, LiveSessionAttendee, LiveSessionResource,
//     Post, PostComment, PostLike, Follow, SavedPost,
//     ChatMessage,
//     Faq, FaqCategory, SupportTicket, HelpVideo,
//   ],
// });

// ─── Helpers ─────────────────────────────────────────────────────────────────

// const hash = (password: string) => bcrypt.hash(password, 12);

// function slug(title: string): string {
//   return title
//     .toLowerCase()
//     .replace(/[^a-z0-9\s-]/g, '')
//     .replace(/\s+/g, '-')
//     .replace(/-+/g, '-')
//     .trim();
// }

// function log(msg: string) {
//   console.log(`  ✓ ${msg}`);
// }

// function section(title: string) {
//   console.log(`\n── ${title} ${'─'.repeat(50 - title.length)}`);
// }

// ─── Main ────────────────────────────────────────────────────────────────────

// async function seed() {
//   console.log('\n╔══════════════════════════════════════════════════╗');
//   console.log('║          WWS Database Seed                       ║');
//   console.log('╚══════════════════════════════════════════════════╝\n');

//   await AppDataSource.initialize();
//   console.log('  Database connected\n');

//   const userRepo            = AppDataSource.getRepository(User);
//   const profileRepo         = AppDataSource.getRepository(UserProfile);
//   const streakRepo          = AppDataSource.getRepository(UserStreak);
//   const notifSettingsRepo   = AppDataSource.getRepository(NotificationSettings);
//   const notifRepo           = AppDataSource.getRepository(Notification);
//   const categoryRepo        = AppDataSource.getRepository(CourseCategory);
//   const courseRepo          = AppDataSource.getRepository(Course);
//   const sectionRepo         = AppDataSource.getRepository(CourseSection);
//   const lectureRepo         = AppDataSource.getRepository(CourseLecture);
//   const enrollmentRepo      = AppDataSource.getRepository(CourseEnrollment);
//   const reviewRepo          = AppDataSource.getRepository(CourseReview);
//   const resourceRepo        = AppDataSource.getRepository(CourseResource);
//   const progressRepo        = AppDataSource.getRepository(LectureProgress);
//   const orderRepo           = AppDataSource.getRepository(Order);
//   const orderItemRepo       = AppDataSource.getRepository(OrderItem);
//   const promoRepo           = AppDataSource.getRepository(PromoCode);
//   const sessionRepo         = AppDataSource.getRepository(LiveSession);
//   const attendeeRepo        = AppDataSource.getRepository(LiveSessionAttendee);
//   const sessionResourceRepo = AppDataSource.getRepository(LiveSessionResource);
//   const postRepo            = AppDataSource.getRepository(Post);
//   const commentRepo         = AppDataSource.getRepository(PostComment);
//   const likeRepo            = AppDataSource.getRepository(PostLike);
//   const followRepo          = AppDataSource.getRepository(Follow);
//   const savedPostRepo       = AppDataSource.getRepository(SavedPost);
//   const chatMessageRepo     = AppDataSource.getRepository(ChatMessage);
//   const faqCatRepo          = AppDataSource.getRepository(FaqCategory);
//   const faqRepo             = AppDataSource.getRepository(Faq);
//   const ticketRepo          = AppDataSource.getRepository(SupportTicket);
//   const helpVideoRepo       = AppDataSource.getRepository(HelpVideo);

//   // ── Guard: skip if already seeded ────────────────────────────────────────
//   const existing = await userRepo.findOne({ where: { email: 'admin@wws.com' } });
//   if (existing) {
//     console.log('  Database already seeded. Exiting.\n');
//     console.log('  To re-seed: drop all tables and run again.\n');
//     await AppDataSource.destroy();
//     return;
//   }

//   // ─────────────────────────────────────────────────────────────────────────
//   section('Users');
//   // ─────────────────────────────────────────────────────────────────────────

//   const createUser = async (
//     email: string,
//     password: string,
//     role: UserRole,
//     firstName: string,
//     lastName: string,
//     bio?: string,
//     country?: string,
//     avatar?: string,
//   ): Promise<User> => {
//     const user = userRepo.create({
//       email,
//       password: await hash(password),
//       role,
//       provider: AuthProvider.LOCAL,
//       isEmailVerified: true,
//       isActive: true,
//     });
//     const saved = await userRepo.save(user);

//     await profileRepo.save(profileRepo.create({
//       firstName, lastName, bio, country,
//       avatar: avatar ?? `https://api.dicebear.com/8.x/initials/svg?seed=${firstName}${lastName}`,
//       user: saved,
//     }));

//     await notifSettingsRepo.save(notifSettingsRepo.create({ user: saved }));
//     await streakRepo.save(streakRepo.create({
//       userId: saved.id,
//       currentStreak: Math.floor(Math.random() * 10) + 1,
//       longestStreak: Math.floor(Math.random() * 20) + 5,
//       lastLoginDate: new Date(),
//     }));

//     return saved;
//   };

//   const admin = await createUser(
//     'admin@wws.com', 'Admin1234!', UserRole.ADMIN,
//     'Super', 'Admin',
//     'Platform administrator',
//     'NG',
//     'https://api.dicebear.com/8.x/initials/svg?seed=SuperAdmin&backgroundColor=1a1a4e&textColor=ffffff',
//   );
//   log('Admin: admin@wws.com / Admin1234!');

//   const jane = await createUser(
//     'janedoe@wws.com', 'Creator1234!', UserRole.CREATOR,
//     'Jane', 'Doe',
//     'Award-winning filmmaker and lighting specialist. 10+ years teaching creators how to tell visual stories.',
//     'US',
//     'https://api.dicebear.com/8.x/initials/svg?seed=JaneDoe&backgroundColor=8b0000&textColor=ffffff',
//   );
//   log('Creator: janedoe@wws.com / Creator1234!');

//   const mike = await createUser(
//     'mikeobi@wws.com', 'Creator1234!', UserRole.CREATOR,
//     'Mike', 'Obi',
//     'Brand strategist and social media expert helping African creators monetise their content.',
//     'NG',
//     'https://api.dicebear.com/8.x/initials/svg?seed=MikeObi&backgroundColor=2d4a8a&textColor=ffffff',
//   );
//   log('Creator: mikeobi@wws.com / Creator1234!');

//   const alice = await createUser('alice@example.com', 'Student1234!', UserRole.USER, 'Alice', 'Johnson', undefined, 'US');
//   const bob = await createUser('bob@example.com', 'Student1234!', UserRole.USER, 'Bob', 'Smith', undefined, 'GB');
//   const chioma = await createUser('chioma@example.com', 'Student1234!', UserRole.USER, 'Chioma', 'Eze', undefined, 'NG');
//   const david = await createUser('david@example.com', 'Student1234!', UserRole.USER, 'David', 'Park', undefined, 'KR');
//   const emeka = await createUser('emeka@example.com', 'Student1234!', UserRole.USER, 'Emeka', 'Nwosu', undefined, 'NG');
//   log('Students: alice, bob, chioma, david, emeka @example.com / Student1234!');

//   // ─────────────────────────────────────────────────────────────────────────
//   section('Course Categories');
//   // ─────────────────────────────────────────────────────────────────────────

//   const catVideography = await categoryRepo.save(categoryRepo.create({
//     name: 'Videography',
//     description: 'Camera work, lighting, and cinematography',
//   }));

//   const catBranding = await categoryRepo.save(categoryRepo.create({
//     name: 'Branding & Marketing',
//     description: 'Brand building, social media, and content strategy',
//   }));

//   const catEditing = await categoryRepo.save(categoryRepo.create({
//     name: 'Video Editing',
//     description: 'Post-production, color grading, and effects',
//   }));

//   const catBusiness = await categoryRepo.save(categoryRepo.create({
//     name: 'Business & Finance',
//     description: 'Entrepreneurship, financial literacy, and growth strategies',
//   }));

//   const catPersonalDev = await categoryRepo.save(categoryRepo.create({
//     name: 'Personal Development',
//     description: 'Mindset, productivity, and life skills',
//   }));

//   const catSocialMedia = await categoryRepo.save(categoryRepo.create({
//     name: 'Social Media',
//     description: 'Growth strategies, content creation, and audience building',
//   }));

//   log('Categories: Videography, Branding & Marketing, Video Editing, Business & Finance, Personal Development, Social Media');

//   // ─────────────────────────────────────────────────────────────────────────
//   section('Courses');
//   // ─────────────────────────────────────────────────────────────────────────

//   const createCourse = async (
//     instructor: User,
//     title: string,
//     description: string,
//     price: number,
//     originalPrice: number | undefined,
//     category: CourseCategory,
//     thumbnail: string,
//     status: CourseStatus = CourseStatus.PUBLISHED,
//   ): Promise<Course> => {
//     return courseRepo.save(courseRepo.create({
//       title,
//       slug: slug(title),
//       description,
//       price,
//       originalPrice,
//       isLimitedTimeOffer: !!originalPrice,
//       thumbnailUrl: thumbnail,
//       status,
//       instructor,
//       instructorId: instructor.id,
//       category,
//       categoryId: category.id,
//       hasCertificate: true,
//       hasLifetimeAccess: true,
//       hasMobileAccess: true,
//       rating: 0,
//       ratingCount: 0,
//       enrolledCount: 0,
//     }));
//   };

//   // Jane's courses
//   const course1 = await createCourse(
//     jane,
//     'Lighting 101 for Creators',
//     'Master the fundamentals of lighting for video content creation. From natural light to studio setups, this course covers everything a modern creator needs to produce professional-looking videos from any location.',
//     0, undefined,
//     catVideography,
//     'https://images.unsplash.com/photo-1616469829581-73993eb86b02?w=1280&h=720&fit=crop',
//   );

//   const course2 = await createCourse(
//     jane,
//     'Advanced Cinematography Masterclass',
//     'Take your camera work to the next level. Deep dives into composition, movement, colour theory, and storytelling through visuals. Includes full breakdowns of real shoots.',
//     49.99, 79.99,
//     catVideography,
//     'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=1280&h=720&fit=crop',
//   );

//   // Mike's courses
//   const course3 = await createCourse(
//     mike,
//     'Brand Identity for Creators',
//     'Build a brand that people remember. This course walks you through positioning, visual identity, tone of voice, and how to show up consistently across platforms.',
//     34.99, undefined,
//     catBranding,
//     'https://images.unsplash.com/photo-1493612276216-ee3925520721?w=1280&h=720&fit=crop',
//   );

//   const course4 = await createCourse(
//     mike,
//     'Monetising Your Content in 2025',
//     'A complete playbook for turning your content into income — brand deals, digital products, courses, and community. Real strategies used by creators earning full-time.',
//     0, undefined,
//     catBranding,
//     'https://images.unsplash.com/photo-1553729459-efe14ef6055d?w=1280&h=720&fit=crop',
//   );

//   // Additional courses — 6 more across new categories
//   const course5 = await createCourse(
//     jane,
//     'Video Editing Foundations',
//     'Learn to edit like a pro using the most popular editing tools. Covers cutting, transitions, colour correction, audio mixing, and export settings for YouTube, Instagram, and TikTok.',
//     29.99, 59.99,
//     catEditing,
//     'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=1280&h=720&fit=crop',
//   );

//   const course6 = await createCourse(
//     mike,
//     'Content Creator Business Blueprint',
//     'Everything you need to treat your content creation as a real business. From setting up a company to pricing your services, tax basics, contracts, and scaling beyond solo work.',
//     44.99, undefined,
//     catBusiness,
//     'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=1280&h=720&fit=crop',
//   );

//   const course7 = await createCourse(
//     jane,
//     'Colour Grading for Creators',
//     'Master colour grading to give your videos a cinematic look. Hands-on LUTs, scopes, skin tone matching, and how to build a consistent visual style that defines your brand.',
//     39.99, 69.99,
//     catEditing,
//     'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1280&h=720&fit=crop',
//   );

//   const course8 = await createCourse(
//     mike,
//     'Growing Your Audience on Instagram',
//     'A data-backed growth system for Instagram. Covers Reels strategy, carousel storytelling, hashtag research, posting cadence, collaboration tactics, and converting followers to buyers.',
//     0, undefined,
//     catSocialMedia,
//     'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=1280&h=720&fit=crop',
//   );

//   const course9 = await createCourse(
//     jane,
//     'Creator Mindset & Consistency',
//     'The psychological side of content creation — overcoming comparison, building creative routines, managing burnout, and staying consistent when motivation fades.',
//     19.99, undefined,
//     catPersonalDev,
//     'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1280&h=720&fit=crop',
//   );

//   const course10 = await createCourse(
//     mike,
//     'YouTube Growth Masterclass',
//     'A complete A–Z roadmap for growing a profitable YouTube channel. Covers niche selection, SEO, scripting, thumbnail design, analytics, monetisation, and building a loyal community.',
//     54.99, 89.99,
//     catSocialMedia,
//     'https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?w=1280&h=720&fit=crop',
//   );

//   log(`Course (free): "${course1.title}"`);
//   log(`Course (paid): "${course2.title}"`);
//   log(`Course (paid): "${course3.title}"`);
//   log(`Course (free): "${course4.title}"`);
//   log(`Course (paid): "${course5.title}"`);
//   log(`Course (paid): "${course6.title}"`);
//   log(`Course (paid): "${course7.title}"`);
//   log(`Course (free): "${course8.title}"`);
//   log(`Course (paid): "${course9.title}"`);
//   log(`Course (paid): "${course10.title}"`);

//   // ─────────────────────────────────────────────────────────────────────────
//   section('Sections & Lectures');
//   // ─────────────────────────────────────────────────────────────────────────

//   const addSection = async (course: Course, title: string, order: number) =>
//     sectionRepo.save(sectionRepo.create({ title, order, course, courseId: course.id }));

//   const addLecture = async (
//     section: CourseSection,
//     title: string,
//     order: number,
//     durationSeconds: number,
//     isPreview = false,
//     type: LectureType = LectureType.VIDEO,
//     content?: string,
//   ) =>
//     lectureRepo.save(lectureRepo.create({
//       title, order, durationSeconds, isPreview, type, content,
//       section, sectionId: section.id,
//       // playbackUrl will be set by MediaConvert webhook after upload
//     }));

//   // Course 1 — Lighting 101 (3 sections)
//   const c1s1 = await addSection(course1, 'Getting Started with Light', 1);
//   const c1s2 = await addSection(course1, 'Natural Light Mastery', 2);
//   const c1s3 = await addSection(course1, 'Artificial Lighting', 3);

//   const c1l1 = await addLecture(c1s1, 'Welcome — what you will learn', 1, 300, true);
//   const c1l2 = await addLecture(c1s1, 'The 3 qualities of light', 2, 840);
//   const c1l3 = await addLecture(c1s1, 'Understanding colour temperature', 3, 720);
//   const c1l4 = await addLecture(c1s2, 'Working with the golden hour', 1, 960);
//   const c1l5 = await addLecture(c1s2, 'Window light setups', 2, 780);
//   const c1l6 = await addLecture(c1s2, 'Overcast vs harsh sun', 3, 600, false, LectureType.READING, 'Overcast skies act as a giant softbox...');
//   const c1l7 = await addLecture(c1s3, 'Intro to LED panels', 1, 900);
//   const c1l8 = await addLecture(c1s3, 'Building a 3-point light setup', 2, 1200);
//   const c1l9 = await addLecture(c1s3, 'Budget lighting for creators', 3, 660);

//   const c1Lectures = [c1l1, c1l2, c1l3, c1l4, c1l5, c1l6, c1l7, c1l8, c1l9];

//   // Update course total duration
//   await courseRepo.update(course1.id, {
//     totalDurationSeconds: c1Lectures.reduce((a, l) => a + l.durationSeconds, 0),
//   });

//   // Course 2 — Advanced Cinematography (2 sections)
//   const c2s1 = await addSection(course2, 'Composition & Visual Language', 1);
//   const c2s2 = await addSection(course2, 'Camera Movement & Storytelling', 2);

//   const c2l1 = await addLecture(c2s1, 'Rule of thirds and beyond', 1, 900, true);
//   const c2l2 = await addLecture(c2s1, 'Leading lines and framing', 2, 840);
//   const c2l3 = await addLecture(c2s1, 'Depth of field control', 3, 1020);
//   const c2l4 = await addLecture(c2s2, 'Types of camera movement', 1, 780);
//   const c2l5 = await addLecture(c2s2, 'Handheld vs stabilised shooting', 2, 660);
//   const c2l6 = await addLecture(c2s2, 'Building tension through movement', 3, 900);

//   const c2Lectures = [c2l1, c2l2, c2l3, c2l4, c2l5, c2l6];
//   await courseRepo.update(course2.id, {
//     totalDurationSeconds: c2Lectures.reduce((a, l) => a + l.durationSeconds, 0),
//   });

//   // Course 3 — Brand Identity (2 sections)
//   const c3s1 = await addSection(course3, 'Defining Your Brand', 1);
//   const c3s2 = await addSection(course3, 'Visual Identity System', 2);

//   const c3l1 = await addLecture(c3s1, 'What is a brand really?', 1, 540, true);
//   const c3l2 = await addLecture(c3s1, 'Positioning and your niche', 2, 780);
//   const c3l3 = await addLecture(c3s1, 'Finding your tone of voice', 3, 660);
//   const c3l4 = await addLecture(c3s2, 'Logo, colours, and typography', 1, 960);
//   const c3l5 = await addLecture(c3s2, 'Building brand templates', 2, 840);

//   const c3Lectures = [c3l1, c3l2, c3l3, c3l4, c3l5];
//   await courseRepo.update(course3.id, {
//     totalDurationSeconds: c3Lectures.reduce((a, l) => a + l.durationSeconds, 0),
//   });

//   // Course 4 — Monetising Content (2 sections)
//   const c4s1 = await addSection(course4, 'Revenue Streams for Creators', 1);
//   const c4s2 = await addSection(course4, 'Pitching Brand Deals', 2);

//   const c4l1 = await addLecture(c4s1, 'Overview: how creators earn', 1, 480, true);
//   const c4l2 = await addLecture(c4s1, 'Digital products deep dive', 2, 900);
//   const c4l3 = await addLecture(c4s1, 'Community and subscriptions', 3, 720);
//   const c4l4 = await addLecture(c4s2, 'Building your media kit', 1, 840);
//   const c4l5 = await addLecture(c4s2, 'Cold email scripts that work', 2, 600, false, LectureType.READING, 'A strong cold email has three parts...');

//   const c4Lectures = [c4l1, c4l2, c4l3, c4l4, c4l5];
//   await courseRepo.update(course4.id, {
//     totalDurationSeconds: c4Lectures.reduce((a, l) => a + l.durationSeconds, 0),
//   });

//   log('Sections and lectures added to all 4 courses');

//   // ─────────────────────────────────────────────────────────────────────────
//   section('Course Resources');
//   // ─────────────────────────────────────────────────────────────────────────

//   await resourceRepo.save([
//     resourceRepo.create({ courseId: course1.id, title: 'Lighting Setup Reference Sheet', url: 'https://www.w3.org/WAI/WCAG21/Techniques/pdf/pdf-techniques.pdf', fileType: 'pdf', fileSize: 524288 }),
//     resourceRepo.create({ courseId: course1.id, title: 'Equipment Checklist', url: 'https://www.africau.edu/images/default/sample.pdf', fileType: 'pdf', fileSize: 204800 }),
//     resourceRepo.create({ courseId: course2.id, title: 'Shot List Template', url: 'https://www.africau.edu/images/default/sample.pdf', fileType: 'pdf', fileSize: 311296 }),
//     resourceRepo.create({ courseId: course3.id, title: 'Brand Strategy Workbook', url: 'https://www.w3.org/WAI/WCAG21/Techniques/pdf/pdf-techniques.pdf', fileType: 'pdf', fileSize: 1048576 }),
//   ]);

//   await courseRepo.update(course1.id, { downloadableResources: 2 });
//   await courseRepo.update(course2.id, { downloadableResources: 1 });
//   await courseRepo.update(course3.id, { downloadableResources: 1 });

//   log('Course resources added');

//   // ─────────────────────────────────────────────────────────────────────────
//   section('Enrollments');
//   // ─────────────────────────────────────────────────────────────────────────

//   const enroll = async (user: User, course: Course, isPaid: boolean) => {
//     const enrollment = await enrollmentRepo.save(enrollmentRepo.create({
//       course, courseId: course.id,
//       user, userId: user.id,
//       isPaid,
//     }));
//     await courseRepo.increment({ id: course.id }, 'enrolledCount', 1);
//     return enrollment;
//   };

//   // Free course enrollments
//   await enroll(alice, course1, false);
//   await enroll(bob, course1, false);
//   await enroll(chioma, course1, false);
//   await enroll(david, course1, false);
//   await enroll(emeka, course1, false);
//   await enroll(alice, course4, false);
//   await enroll(bob, course4, false);
//   await enroll(chioma, course4, false);

//   // Paid enrollments — alice is intentionally NOT enrolled in course2 or course3
//   // so she can test the add-to-cart, checkout, and payment flows end-to-end.
//   await enroll(bob, course2, true);
//   await enroll(chioma, course3, true);
//   await enroll(david, course3, true);

//   log('Enrollments created (free + paid)');

//   // ─────────────────────────────────────────────────────────────────────────
//   section('Lecture Progress');
//   // ─────────────────────────────────────────────────────────────────────────

//   // Alice has completed all lectures in course1
//   for (const lecture of c1Lectures) {
//     await progressRepo.save(progressRepo.create({
//       userId: alice.id,
//       lectureId: lecture.id,
//       courseId: course1.id,
//     }));
//   }

//   // Bob has completed the first section of course1
//   for (const lecture of [c1l1, c1l2, c1l3]) {
//     await progressRepo.save(progressRepo.create({
//       userId: bob.id,
//       lectureId: lecture.id,
//       courseId: course1.id,
//     }));
//   }

//   // Alice is not enrolled in course2 — no progress recorded.

//   // Issue certificate for alice on course1 (she completed all lectures)
//   const aliceCourse1Enrollment = await enrollmentRepo.findOne({
//     where: { userId: alice.id, courseId: course1.id },
//   });
//   if (aliceCourse1Enrollment) {
//     aliceCourse1Enrollment.certificateUrl = `https://wonderwomanschool.com/certificates/${alice.id}-${course1.id}`;
//     await enrollmentRepo.save(aliceCourse1Enrollment);
//   }

//   log('Lecture progress seeded (Alice completed course 1, partial progress on others)');

//   // ─────────────────────────────────────────────────────────────────────────
//   section('Course Reviews');
//   // ─────────────────────────────────────────────────────────────────────────

//   const reviews = [
//     { user: alice, course: course1, rating: 5, comment: 'This completely changed how I approach lighting. The section on natural light alone was worth it.' },
//     { user: bob, course: course1, rating: 4, comment: 'Really clear explanations. Would have liked more content on ring lights specifically.' },
//     { user: chioma, course: course1, rating: 5, comment: "Jane explains things in a way that actually sticks. I've already applied this to my last shoot." },
//     { user: david, course: course1, rating: 4, comment: 'Great intro course. Looking forward to the advanced version.' },
//     { user: bob, course: course2, rating: 5, comment: 'Worth every penny. Professional quality instruction throughout. The camera movement module is exceptional.' },
//     { user: chioma, course: course3, rating: 5, comment: 'As someone building a brand from scratch this was exactly what I needed.' },
//     { user: david, course: course3, rating: 4, comment: "Practical and actionable. Not the usual vague 'find your why' stuff." },
//   ];

//   for (const r of reviews) {
//     await reviewRepo.save(reviewRepo.create({
//       courseId: r.course.id,
//       userId: r.user.id,
//       rating: r.rating,
//       comment: r.comment,
//     }));
//   }

//   // Recalculate ratings on all courses
//   for (const course of [course1, course2, course3, course4]) {
//     const result = await reviewRepo
//       .createQueryBuilder('review')
//       .select('AVG(review.rating)', 'avg')
//       .addSelect('COUNT(review.id)', 'count')
//       .where('review.courseId = :courseId', { courseId: course.id })
//       .getRawOne();

//     if (result?.avg) {
//       await courseRepo.update(course.id, {
//         rating: parseFloat(parseFloat(result.avg).toFixed(2)),
//         ratingCount: parseInt(result.count),
//       });
//     }
//   }

//   log('Course reviews added and ratings recalculated');

//   // ─────────────────────────────────────────────────────────────────────────
//   section('Orders');
//   // ─────────────────────────────────────────────────────────────────────────

//   const createOrder = async (
//     user: User,
//     items: { course: Course; pricePaid: number }[],
//     total: number,
//   ) => {
//     const num = Math.floor(100000 + Math.random() * 900000);
//     const order = await orderRepo.save(orderRepo.create({
//       orderNumber: `#PW-${num}`,
//       user, userId: user.id,
//       subtotal: total,
//       tax: parseFloat((total * 0.08).toFixed(2)),
//       discount: 0,
//       total: parseFloat((total * 1.08).toFixed(2)),
//       paymentMethod: PaymentMethod.MOLLIE,
//       billingFirstName: user.profile?.firstName || 'Student',
//       billingLastName: user.profile?.lastName || '',
//       billingCountry: 'NG',
//       billingZipCode: '100001',
//       status: OrderStatus.COMPLETED,
//       paymentReference: `tr_TEST${Math.random().toString(36).slice(2, 12)}`,
//     }));

//     for (const item of items) {
//       await orderItemRepo.save(orderItemRepo.create({
//         order, orderId: order.id,
//         course: item.course,
//         courseId: item.course.id,
//         pricePaid: item.pricePaid,
//       }));
//     }

//     return order;
//   };

//   await createOrder(alice, [
//     { course: course2, pricePaid: 49.99 },
//     { course: course3, pricePaid: 34.99 },
//   ], 84.98);

//   await createOrder(bob, [{ course: course2, pricePaid: 49.99 }], 49.99);

//   await createOrder(chioma, [{ course: course3, pricePaid: 34.99 }], 34.99);

//   await createOrder(david, [{ course: course3, pricePaid: 34.99 }], 34.99);

//   log('Orders created (completed, Mollie)');

//   // ─────────────────────────────────────────────────────────────────────────
//   section('Promo Codes');
//   // ─────────────────────────────────────────────────────────────────────────

//   await promoRepo.save([
//     promoRepo.create({
//       code: 'WONDER10',
//       discountType: DiscountType.PERCENTAGE,
//       discountValue: 10,
//       isActive: true,
//       maxUses: 500,
//       usedCount: 3,
//       expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
//     }),
//     promoRepo.create({
//       code: 'WELCOME20',
//       discountType: DiscountType.PERCENTAGE,
//       discountValue: 20,
//       isActive: true,
//       maxUses: 100,
//       usedCount: 0,
//       expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
//     }),
//     promoRepo.create({
//       code: 'FLAT10',
//       discountType: DiscountType.FIXED,
//       discountValue: 10,
//       isActive: true,
//       maxUses: 200,
//       usedCount: 0,
//       expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
//     }),
//   ]);

//   log('Promo codes: WONDER10 (10%), WELCOME20 (20%), FLAT10 ($10 fixed)');

//   // ─────────────────────────────────────────────────────────────────────────
//   section('Live Sessions');
//   // ─────────────────────────────────────────────────────────────────────────

//   const sessionLive = await sessionRepo.save(sessionRepo.create({
//     title: 'Live Q&A — Lighting for Small Spaces',
//     description: 'Join Jane for a live session on making the most of limited space and budget when it comes to lighting your videos.',
//     status: LiveSessionStatus.LIVE,
//     scheduledAt: new Date(Date.now() - 30 * 60 * 1000),
//     startedAt: new Date(Date.now() - 25 * 60 * 1000),
//     host: jane,
//     hostId: jane.id,
//     ivsPlaybackUrl: 'https://fcc3ddae59ed.us-east-1.playback.live-video.net/api/video/v1/us-east-1.seed.channel.m3u8',
//     ivsChannelArn: 'arn:aws:ivs:us-east-1:000000000000:channel/seed-channel-abc123',
//     ivsStreamKey: 'seed_stream_key_abc123',
//     viewerCount: 47,
//     thumbnailUrl: 'https://images.unsplash.com/photo-1578269174936-2709b6aeb913?w=1280&h=720&fit=crop',
//   }));

//   const sessionUpcoming1 = await sessionRepo.save(sessionRepo.create({
//     title: 'Colour Grading for a Cinematic Look',
//     description: 'A step-by-step live workshop on achieving a filmic colour grade in DaVinci Resolve, starting from a flat log profile.',
//     status: LiveSessionStatus.SCHEDULED,
//     scheduledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
//     host: jane,
//     hostId: jane.id,
//     thumbnailUrl: 'https://images.unsplash.com/photo-1551269901-5c5e14c25df7?w=1280&h=720&fit=crop',
//   }));

//   const sessionUpcoming2 = await sessionRepo.save(sessionRepo.create({
//     title: 'Pitching to Brands — Live Workshop',
//     description: 'Mike walks through real pitch decks, cold email templates, and negotiation strategies for landing brand deals.',
//     status: LiveSessionStatus.SCHEDULED,
//     scheduledAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
//     host: mike,
//     hostId: mike.id,
//     thumbnailUrl: 'https://images.unsplash.com/photo-1591115765373-5207764f72e7?w=1280&h=720&fit=crop',
//   }));

//   const sessionUpcoming3 = await sessionRepo.save(sessionRepo.create({
//     title: 'Audio Mixing for Creators — Hands-on',
//     description: 'A practical walkthrough of dialogue, music, and ambience mixing for short-form video. Bring your own clip and we\'ll mix it live.',
//     status: LiveSessionStatus.SCHEDULED,
//     scheduledAt: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000),
//     host: jane,
//     hostId: jane.id,
//     thumbnailUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=1280&h=720&fit=crop',
//   }));

//   const sessionUpcoming4 = await sessionRepo.save(sessionRepo.create({
//     title: 'Building a Personal Brand on Instagram in 2026',
//     description: 'Mike breaks down what is actually working on Instagram right now — content pillars, posting cadence, and the metrics that matter.',
//     status: LiveSessionStatus.SCHEDULED,
//     scheduledAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
//     host: mike,
//     hostId: mike.id,
//     thumbnailUrl: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=1280&h=720&fit=crop',
//   }));

//   const sessionUpcoming5 = await sessionRepo.save(sessionRepo.create({
//     title: 'Q&A — Equipment on a Budget',
//     description: 'Open Q&A session focused on building a creator setup for under $500. Bring your questions about cameras, lights, mics, and editing software.',
//     status: LiveSessionStatus.SCHEDULED,
//     scheduledAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
//     host: jane,
//     hostId: jane.id,
//     thumbnailUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=1280&h=720&fit=crop',
//   }));

//   const sessionUpcoming6 = await sessionRepo.save(sessionRepo.create({
//     title: 'Storytelling Workshop — Hooks That Actually Work',
//     description: 'Why most video hooks fail, and a repeatable framework for writing ones that stop the scroll. Live examples and rewrites.',
//     status: LiveSessionStatus.SCHEDULED,
//     scheduledAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
//     host: mike,
//     hostId: mike.id,
//     thumbnailUrl: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=1280&h=720&fit=crop',
//   }));

//   const sessionEnded = await sessionRepo.save(sessionRepo.create({
//     title: 'Intro to Camera Settings — Beginner Workshop',
//     description: 'A recorded beginner workshop covering ISO, shutter speed, aperture, and white balance.',
//     status: LiveSessionStatus.ENDED,
//     scheduledAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
//     startedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000 + 5 * 60 * 1000),
//     endedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000 + 90 * 60 * 1000),
//     host: jane,
//     hostId: jane.id,
//     recordingUrl: 'https://wonder-woman.s3.us-east-1.amazonaws.com/ivs/recordings/seed/stream1/2026-01-01/media/hls/master.m3u8',
//     thumbnailUrl: 'https://images.unsplash.com/photo-1553783641-0cc6872085bf?w=1280&h=720&fit=crop',
//   }));

//   log('Live sessions: 1 live, 6 upcoming, 1 ended (with recording)');

//   // Session resources
//   await sessionResourceRepo.save([
//     sessionResourceRepo.create({
//       title: 'Session Slides',
//       url: 'https://slides.example.com/lighting-small-spaces',
//       type: ResourceType.LINK,
//       session: sessionLive,
//       sessionId: sessionLive.id,
//     }),
//     sessionResourceRepo.create({
//       title: 'Lighting Cheat Sheet',
//       url: 'https://www.africau.edu/images/default/sample.pdf',
//       type: ResourceType.FILE,
//       session: sessionLive,
//       sessionId: sessionLive.id,
//     }),
//   ]);

//   // Session registrations
//   for (const user of [alice, bob, chioma, david, emeka]) {
//     await attendeeRepo.save(attendeeRepo.create({
//       session: sessionUpcoming1,
//       sessionId: sessionUpcoming1.id,
//       user, userId: user.id,
//     }));
//   }

//   for (const user of [alice, chioma, david]) {
//     await attendeeRepo.save(attendeeRepo.create({
//       session: sessionUpcoming2,
//       sessionId: sessionUpcoming2.id,
//       user, userId: user.id,
//     }));
//   }

//   // Register Alice on a few of the new upcoming sessions so "My registrations" is populated
//   for (const session of [sessionUpcoming3, sessionUpcoming4, sessionUpcoming5]) {
//     for (const user of [alice, bob]) {
//       await attendeeRepo.save(attendeeRepo.create({
//         session,
//         sessionId: session.id,
//         user, userId: user.id,
//       }));
//     }
//   }

//   log('Session resources and registrations added');

//   // Seed live chat messages for the currently-live session so the chat panel
//   // isn't empty when the demo opens.
//   const chatSeed: { user: User; body: string; type: ChatMessageType; minutesAgo: number }[] = [
//     { user: bob,    body: 'Hey everyone 👋 just joined', type: ChatMessageType.TEXT,     minutesAgo: 22 },
//     { user: chioma, body: 'Audio is crystal clear today', type: ChatMessageType.TEXT,    minutesAgo: 21 },
//     { user: david,  body: '🔥', type: ChatMessageType.REACTION,                          minutesAgo: 20 },
//     { user: jane,   body: 'Welcome in! We\'ll start with the 3-light setup in a moment', type: ChatMessageType.TEXT, minutesAgo: 19 },
//     { user: emeka,  body: 'Quick question — does this work for vertical video too?', type: ChatMessageType.TEXT, minutesAgo: 17 },
//     { user: jane,   body: 'Yes, same principles. We\'ll cover that toward the end', type: ChatMessageType.TEXT, minutesAgo: 16 },
//     { user: alice,  body: 'This is exactly what I needed', type: ChatMessageType.TEXT,   minutesAgo: 14 },
//     { user: bob,    body: '❤️', type: ChatMessageType.REACTION,                          minutesAgo: 13 },
//     { user: chioma, body: 'Can you show the key light angle one more time?', type: ChatMessageType.TEXT, minutesAgo: 11 },
//     { user: jane,   body: 'Of course — moving the rig back into frame now', type: ChatMessageType.TEXT, minutesAgo: 10 },
//     { user: david,  body: '👏', type: ChatMessageType.REACTION,                          minutesAgo: 8 },
//     { user: emeka,  body: 'The shadow on the wall is so much softer now, wow', type: ChatMessageType.TEXT, minutesAgo: 6 },
//     { user: alice,  body: 'Saving this whole session 😍', type: ChatMessageType.TEXT,    minutesAgo: 4 },
//     { user: bob,    body: '💯', type: ChatMessageType.REACTION,                          minutesAgo: 2 },
//   ];

//   for (const m of chatSeed) {
//     await chatMessageRepo.save(chatMessageRepo.create({
//       sessionId: sessionLive.id,
//       userId: m.user.id,
//       user: m.user,
//       body: m.body,
//       type: m.type,
//       createdAt: new Date(Date.now() - m.minutesAgo * 60 * 1000),
//     }));
//   }

//   log('Live chat messages seeded for the active live session');

//   // ─────────────────────────────────────────────────────────────────────────
//   section('Community');
//   // ─────────────────────────────────────────────────────────────────────────

//   const posts: Post[] = [];

//   const postData = [
//     { author: jane, body: 'Just wrapped a full-day shoot in a tiny Lagos apartment. Natural light only, no reflectors. Sometimes constraints are the best teachers.' },
//     { author: mike, body: 'Hot take: most creators fail at monetisation because they skip the positioning step. You cannot sell everything to everyone. Niche down.' },
//     { author: alice, body: 'Finally completed the Lighting 101 course and I cannot believe how different my videos look. The window light module alone was worth it. Thank you @janedoe!' },
//     { author: chioma, body: 'Anyone else feel like the Brand Identity course is making them rethink everything? I am rewriting my entire content strategy from scratch.' },
//     { author: bob, body: 'Finished the Advanced Cinematography masterclass last night. The section on handheld vs stabilised movement changed how I see camera work completely.' },
//     { author: emeka, body: 'Three weeks into the Monetising Your Content course and just landed my first brand deal. Small one but it is a start. This stuff actually works.' },
//     { author: david, body: 'Quick tip from the Brand Identity course: write your positioning statement in one sentence before you do anything else. "I help [who] achieve [what] without [pain point]." Simple but powerful.' },
//     { author: jane, body: 'New session dropping next week — Colour Grading for a Cinematic Look. We will go from flat log all the way to a finished grade in DaVinci Resolve. Register early, last one filled up in 2 hours.' },
//     { author: mike, body: 'The pitch deck template I shared in the last live session has now been downloaded over 200 times. If you missed it, link is in the session resources.' },
//     { author: alice, body: 'Working through Section 2 of the cinematography course and the composition exercises are genuinely difficult in the best way. My eye is changing.' },
//   ];

//   for (const p of postData) {
//     const post = await postRepo.save(postRepo.create({
//       body: p.body,
//       author: p.author,
//       authorId: p.author.id,
//     }));
//     posts.push(post);
//   }

//   // Likes
//   const likeMap = [
//     [alice, 0], [bob, 0], [chioma, 0], [david, 0], [emeka, 0],
//     [alice, 1], [chioma, 1], [david, 1],
//     [jane, 2], [bob, 2], [david, 2], [emeka, 2],
//     [alice, 3], [jane, 3], [bob, 3],
//     [alice, 4], [chioma, 4], [david, 4], [emeka, 4],
//     [alice, 5], [chioma, 5], [jane, 5], [bob, 5],
//     [alice, 6], [chioma, 6], [jane, 6],
//     [alice, 7], [bob, 7], [chioma, 7], [david, 7], [emeka, 7],
//     [alice, 8], [bob, 8], [chioma, 8],
//     [bob, 9], [chioma, 9], [jane, 9],
//   ] as [User, number][];

//   for (const [user, idx] of likeMap) {
//     await likeRepo.save(likeRepo.create({
//       post: posts[idx],
//       postId: posts[idx].id,
//       user, userId: user.id,
//     }));
//     await postRepo.increment({ id: posts[idx].id }, 'likeCount', 1);
//   }

//   // Comments
//   const commentData = [
//     { author: mike, post: posts[0], body: 'Constraints really do force creativity. Some of my best shots came from improvising with whatever light was available.' },
//     { author: alice, post: posts[0], body: 'This is exactly the mindset shift I needed. Stopped blaming my gear and started working with what I have.' },
//     { author: alice, post: posts[1], body: 'The "niche down" advice is the hardest but most important thing I have had to accept. Took me about 6 months to really believe it.' },
//     { author: emeka, post: posts[1], body: 'Agreed. Positioning changed everything for me. I went from zero traction to consistent engagement in about 3 weeks after narrowing my focus.' },
//     { author: jane, post: posts[2], body: 'This made my day Alice! The window light module is one of my favourites to teach. Keep going.' },
//     { author: bob, post: posts[4], body: 'The handheld section really is next level. I keep rewatching it.' },
//     { author: mike, post: posts[5], body: 'Congrats Emeka! First brand deal is always the hardest to land. It only gets easier from here.' },
//     { author: jane, post: posts[5], body: 'This is exactly why we built this platform. Incredible.' },
//   ];

//   for (const c of commentData) {
//     await commentRepo.save(commentRepo.create({
//       body: c.body,
//       author: c.author,
//       authorId: c.author.id,
//       post: c.post,
//       postId: c.post.id,
//     }));
//     await postRepo.increment({ id: c.post.id }, 'commentCount', 1);
//   }

//   // Follows — students follow creators
//   const followPairs = [
//     [alice, jane], [bob, jane], [chioma, jane], [david, jane], [emeka, jane],
//     [alice, mike], [chioma, mike], [david, mike], [emeka, mike],
//   ] as [User, User][];

//   for (const [follower, following] of followPairs) {
//     await followRepo.save(followRepo.create({
//       follower, followerId: follower.id,
//       following, followingId: following.id,
//     }));
//   }

//   log('10 posts, likes, comments, and follows seeded');

//   // Saved posts — Alice has saved a few posts so the sidebar isn't empty
//   const aliceSavedIndices = [0, 1, 4, 6, 8];
//   for (const idx of aliceSavedIndices) {
//     await savedPostRepo.save(savedPostRepo.create({
//       userId: alice.id,
//       postId: posts[idx].id,
//     }));
//   }

//   // A few saves for other users so counts look realistic
//   for (const [user, idx] of [
//     [bob, 0], [chioma, 0], [david, 1], [emeka, 1],
//     [bob, 4], [emeka, 6], [chioma, 8], [david, 8],
//   ] as [User, number][]) {
//     await savedPostRepo.save(savedPostRepo.create({
//       userId: user.id,
//       postId: posts[idx].id,
//     }));
//   }

//   log('Saved posts seeded (Alice has 5 saved)');

//   // ─────────────────────────────────────────────────────────────────────────
//   section('Notifications');
//   // ─────────────────────────────────────────────────────────────────────────

//   await notifRepo.save([
//     notifRepo.create({
//       userId: alice.id,
//       type: NotificationType.ENROLLMENT,
//       title: 'Enrolled in Lighting 101',
//       body: 'You are now enrolled in "Lighting 101 for Creators". Start watching anytime.',
//       isRead: true,
//     }),
//     notifRepo.create({
//       userId: alice.id,
//       type: NotificationType.CERTIFICATE,
//       title: 'Certificate earned!',
//       body: 'Congratulations — you have completed "Lighting 101 for Creators" and your certificate is ready.',
//       isRead: false,
//       metadata: { courseId: course1.id },
//     }),
//     notifRepo.create({
//       userId: alice.id,
//       type: NotificationType.ORDER_COMPLETE,
//       title: 'Purchase confirmed',
//       body: 'Your order has been confirmed. You now have access to all purchased courses.',
//       isRead: true,
//     }),
//     notifRepo.create({
//       userId: alice.id,
//       type: NotificationType.COMMUNITY_MENTION,
//       title: 'Jane mentioned you',
//       body: 'Jane Doe replied to your post in the community.',
//       isRead: false,
//     }),
//     notifRepo.create({
//       userId: alice.id,
//       type: NotificationType.SESSION_START,
//       title: "We're live!",
//       body: '"Lighting Q&A — Lighting for Small Spaces" is now live. Join now.',
//       isRead: false,
//       metadata: { sessionId: sessionLive.id },
//     }),
//     notifRepo.create({
//       userId: alice.id,
//       type: NotificationType.COMMUNITY_MENTION,
//       title: 'Mike mentioned you',
//       body: 'Mike Obi replied to your comment on a post.',
//       isRead: false,
//     }),
//     notifRepo.create({
//       userId: alice.id,
//       type: NotificationType.SESSION_START,
//       title: 'Reminder — session tomorrow',
//       body: '"Audio Mixing for Creators" starts in less than 24 hours. Don\'t miss it.',
//       isRead: false,
//       metadata: { sessionId: sessionUpcoming3.id },
//     }),
//     notifRepo.create({
//       userId: alice.id,
//       type: NotificationType.ENROLLMENT,
//       title: 'New course recommendation',
//       body: '"Advanced Cinematography" matches what you\'ve been learning. Check it out.',
//       isRead: false,
//       metadata: { courseId: course2.id },
//     }),
//     notifRepo.create({
//       userId: chioma.id,
//       type: NotificationType.ENROLLMENT,
//       title: 'Enrolled in Brand Identity',
//       body: 'You are now enrolled in "Brand Identity for Creators".',
//       isRead: false,
//     }),
//     notifRepo.create({
//       userId: emeka.id,
//       type: NotificationType.ENROLLMENT,
//       title: 'Enrolled in Monetising Your Content',
//       body: 'You are now enrolled in "Monetising Your Content in 2025".',
//       isRead: false,
//     }),
//   ]);

//   log('Notifications seeded');

//   // ─────────────────────────────────────────────────────────────────────────
//   section('Help Center');
//   // ─────────────────────────────────────────────────────────────────────────

//   const catPayments = await faqCatRepo.save(faqCatRepo.create({ name: 'Payments & Billing', sortOrder: 1 }));
//   const catCourses = await faqCatRepo.save(faqCatRepo.create({ name: 'Courses & Learning', sortOrder: 2 }));
//   const catAccount = await faqCatRepo.save(faqCatRepo.create({ name: 'Account & Settings', sortOrder: 3 }));
//   const catCreators = await faqCatRepo.save(faqCatRepo.create({ name: 'For Creators', sortOrder: 4 }));

//   await faqRepo.save([
//     faqRepo.create({
//       question: 'How do I enrol in a paid course?',
//       answer: 'Add the course to your cart, proceed to checkout, and complete payment through our secure checkout. We support cards, iDEAL, Bancontact, PayPal, Apple Pay, and Google Pay. Once payment is confirmed you will have immediate access to all course content.',
//       category: catCourses,
//       categoryId: catCourses.id,
//       sortOrder: 1,
//     }),
//     faqRepo.create({
//       question: 'Can I get a refund?',
//       answer: 'We offer a 7-day money-back guarantee for all paid courses, provided you have completed less than 20% of the course. Contact support with your order number to request a refund.',
//       category: catPayments,
//       categoryId: catPayments.id,
//       sortOrder: 1,
//     }),
//     faqRepo.create({
//       question: 'How do I earn a certificate?',
//       answer: 'Complete all lectures in a course and mark each one as done. Once the final lecture is completed your certificate is generated automatically and sent to your email. You can also download it from your enrollment dashboard.',
//       category: catCourses,
//       categoryId: catCourses.id,
//       sortOrder: 2,
//     }),
//     faqRepo.create({
//       question: 'How do I change my password?',
//       answer: 'Go to Settings → Account → Change Password. You will need to enter your current password first. If you signed up with Google and have never set a password, use the "Forgot Password" flow from the login page.',
//       category: catAccount,
//       categoryId: catAccount.id,
//       sortOrder: 1,
//     }),
//     faqRepo.create({
//       question: 'Which payment methods are accepted?',
//       answer: 'We accept major credit and debit cards, PayPal, iDEAL, Bancontact, Apple Pay, and Google Pay through our secure payment provider Mollie. All transactions are processed securely.',
//       category: catPayments,
//       categoryId: catPayments.id,
//       sortOrder: 2,
//     }),
//     faqRepo.create({
//       question: 'How do I publish my course?',
//       answer: 'Once you have added at least one section with lectures, go to your course dashboard and click "Publish". Your course will be reviewed and made available to students immediately after publishing.',
//       category: catCreators,
//       categoryId: catCreators.id,
//       sortOrder: 1,
//     }),
//     faqRepo.create({
//       question: 'How do I go live?',
//       answer: 'Create a live session from your creator dashboard and set the scheduled time. When you are ready to broadcast, click "Go Live" — you will receive a stream key to use with OBS or your preferred streaming software.',
//       category: catCreators,
//       categoryId: catCreators.id,
//       sortOrder: 2,
//     }),
//   ]);

//   log('FAQ categories and 7 FAQs added');

//   // Support ticket
//   await ticketRepo.save(ticketRepo.create({
//     user: alice,
//     userId: alice.id,
//     subject: 'Certificate not received after completing course',
//     body: 'I completed all 9 lectures in Lighting 101 and marked them all as done but I have not received my certificate email. My dashboard shows the course as complete.',
//     status: TicketStatus.RESOLVED,
//     adminReply: 'Thank you for reaching out Alice! We have resent your certificate email. If you still do not receive it within 10 minutes please check your spam folder. You can also download the certificate directly from your course dashboard.',
//     repliedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
//   }));

//   await ticketRepo.save(ticketRepo.create({
//     user: emeka,
//     userId: emeka.id,
//     subject: 'Payment failed but money was deducted',
//     body: 'I tried to purchase the Advanced Cinematography course. The payment appeared to go through but I have not been enrolled in the course.',
//     status: TicketStatus.IN_REVIEW,
//   }));

//   log('Support tickets seeded (1 resolved, 1 in review)');

//   // Help videos
//   await helpVideoRepo.save([
//     helpVideoRepo.create({
//       title: 'Getting started on Wonder Woman School',
//       description: 'A quick tour of the platform — finding courses, enrolling, and watching your first lecture.',
//       muxPlaybackId: 'DS00Spx1CV902MCtPj5WknGlR102V5HFkDe',
//       durationSeconds: 180,
//       category: 'onboarding',
//       sortOrder: 1,
//     }),
//     helpVideoRepo.create({
//       title: 'How to create and publish your first course',
//       description: 'A walkthrough for new creators — creating sections, uploading videos, setting a price, and going live.',
//       muxPlaybackId: 'DS00Spx1CV902MCtPj5WknGlR102V5HFkDe',
//       durationSeconds: 420,
//       category: 'creators',
//       sortOrder: 1,
//     }),
//     helpVideoRepo.create({
//       title: 'Setting up your first live session',
//       description: 'How to schedule a session, get your stream key, go live with OBS, and share resources with attendees.',
//       muxPlaybackId: 'DS00Spx1CV902MCtPj5WknGlR102V5HFkDe',
//       durationSeconds: 360,
//       category: 'creators',
//       sortOrder: 2,
//     }),
//   ]);

//   log('Help videos seeded');

//   // ─────────────────────────────────────────────────────────────────────────
//   console.log('\n╔══════════════════════════════════════════════════╗');
//   console.log('║  Seed complete                                   ║');
//   console.log('╠══════════════════════════════════════════════════╣');
//   console.log('║  Admin       admin@wws.com / Admin1234!          ║');
//   console.log('║  Creator     janedoe@wws.com / Creator1234!      ║');
//   console.log('║  Creator     mikeobi@wws.com / Creator1234!      ║');
//   console.log('║  Students    alice, bob, chioma, david, emeka    ║');
//   console.log('║              @example.com / Student1234!         ║');
//   console.log('║  Promo codes WONDER10 · WELCOME20 · FLAT10       ║');
//   console.log('╚══════════════════════════════════════════════════╝\n');

//   await AppDataSource.destroy();
// }

// seed().catch((err) => {
//   console.error('\n  Seed failed:\n', err);
//   process.exit(1);
// });

/**
 * WWS Database Seed Script
 *
 * Populates the database with realistic test data covering the full
 * platform flow — auth, courses, enrollments, orders, live sessions,
 * community, help center, and notifications.
 *
 * Usage:
 *   npx ts-node -r tsconfig-paths/register src/database/seed.ts
 *
 * Or add to package.json scripts:
 *   "seed": "npx ts-node -r tsconfig-paths/register src/database/seed.ts"
 *
 * Safe to re-run — checks for existing data before inserting.
 * To reset: truncate all tables first or drop/recreate the database.
 *
 * Test credentials after seeding:
 *   Admin:    admin@wws.com          / Admin1234!
 *   Creator:  janedoe@wws.com        / Creator1234!
 *   Creator:  mikeobi@wws.com        / Creator1234!
 *   Student:  alice@example.com      / Student1234!
 *   Student:  bob@example.com        / Student1234!
 *   Student:  chioma@example.com     / Student1234!
 *   Student:  david@example.com      / Student1234!
 *   Student:  emeka@example.com      / Student1234!
 */

import 'reflect-metadata';
import * as dotenv from 'dotenv';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { join } from 'path';

dotenv.config();

// ─── Public HLS test URLs ────────────────────────────────────────────────────
// Used until real lecture uploads run through MediaConvert. These are well-known
// public test streams (tears of steel, big buck bunny, apple bipbop) that all
// serve valid HLS .m3u8 manifests over CORS-friendly CDNs.

const HLS_TEST_URLS = [
  'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
  'https://test-streams.mux.dev/pts_shift/master.m3u8',
  'https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_16x9/bipbop_16x9_variant.m3u8',
];

const pickHls = (i: number) => HLS_TEST_URLS[i % HLS_TEST_URLS.length];

// ─── Entity imports ──────────────────────────────────────────────────────────

import { User, UserRole, AuthProvider } from '../modules/users/entities/user.entity';
import { UserProfile } from '../modules/users/entities/user-profile.entity';
import { UserStreak } from '../modules/users/entities/user-streak.entity';
import { NotificationSettings } from '../modules/notifications/entities/notification.settings.entity';
import { Notification, NotificationType } from '../modules/notifications/entities/notification.entity';

import { CourseCategory } from '../modules/courses/entities/course-category.entity';
import { Course, CourseStatus } from '../modules/courses/entities/course.entity';
import { CourseSection } from '../modules/courses/entities/course-section.entity';
import { CourseLecture, LectureType } from '../modules/courses/entities/course-lecture.entity';
import { CourseEnrollment } from '../modules/courses/entities/course-enrollment.entity';
import { CourseReview } from '../modules/courses/entities/course-review.entity';
import { CourseResource } from '../modules/courses/entities/course-resource.entity';
import { LectureProgress } from '../modules/courses/entities/lecture-progress.entity';

import { Order, OrderStatus, PaymentMethod } from '../modules/orders/entities/order.entity';
import { OrderItem } from '../modules/orders/entities/order.item.entity';
import { CartItem } from '../modules/orders/entities/cart.item.entity';
import { PromoCode, DiscountType } from '../modules/orders/entities/promo.code.entity';

import { LiveSession, LiveSessionStatus } from '../modules/live-sessions/entities/live-session.entity';
import { LiveSessionAttendee } from '../modules/live-sessions/entities/live-session-attendee.entity';
import { LiveSessionResource, ResourceType } from '../modules/live-sessions/entities/live-session-resource.entity';

import { Post } from '../modules/community/entities/post.entity';
import { PostComment } from '../modules/community/entities/post-comment.entity';
import { PostLike } from '../modules/community/entities/post-like.entity';
import { Follow } from '../modules/community/entities/follow.entity';
import { SavedPost } from '../modules/community/entities/saved-post.entity';

import { ChatMessage, ChatMessageType } from '../modules/chat/entities/chat-message.entity';

import { Faq } from '../modules/help-center/entities/faq.entity';
import { FaqCategory } from '../modules/help-center/entities/faq-category.entity';
import { SupportTicket, TicketStatus } from '../modules/help-center/entities/support-ticket.entity';
import { HelpVideo } from '../modules/help-center/entities/help-video.entity';

// ─── Data source ─────────────────────────────────────────────────────────────

const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : false,
  synchronize: true,
  logging: false,
  entities: [
    User, UserProfile, UserStreak, NotificationSettings, Notification,
    CourseCategory, Course, CourseSection, CourseLecture, CourseEnrollment,
    CourseReview, CourseResource, LectureProgress,
    Order, OrderItem, CartItem, PromoCode,
    LiveSession, LiveSessionAttendee, LiveSessionResource,
    Post, PostComment, PostLike, Follow, SavedPost,
    ChatMessage,
    Faq, FaqCategory, SupportTicket, HelpVideo,
  ],
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

const hash = (password: string) => bcrypt.hash(password, 12);

function slug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

function log(msg: string) {
  console.log(`  ✓ ${msg}`);
}

function section(title: string) {
  console.log(`\n── ${title} ${'─'.repeat(50 - title.length)}`);
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function seed() {
  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║          WWS Database Seed                       ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  await AppDataSource.initialize();
  console.log('  Database connected\n');

  const userRepo            = AppDataSource.getRepository(User);
  const profileRepo         = AppDataSource.getRepository(UserProfile);
  const streakRepo          = AppDataSource.getRepository(UserStreak);
  const notifSettingsRepo   = AppDataSource.getRepository(NotificationSettings);
  const notifRepo           = AppDataSource.getRepository(Notification);
  const categoryRepo        = AppDataSource.getRepository(CourseCategory);
  const courseRepo          = AppDataSource.getRepository(Course);
  const sectionRepo         = AppDataSource.getRepository(CourseSection);
  const lectureRepo         = AppDataSource.getRepository(CourseLecture);
  const enrollmentRepo      = AppDataSource.getRepository(CourseEnrollment);
  const reviewRepo          = AppDataSource.getRepository(CourseReview);
  const resourceRepo        = AppDataSource.getRepository(CourseResource);
  const progressRepo        = AppDataSource.getRepository(LectureProgress);
  const orderRepo           = AppDataSource.getRepository(Order);
  const orderItemRepo       = AppDataSource.getRepository(OrderItem);
  const promoRepo           = AppDataSource.getRepository(PromoCode);
  const sessionRepo         = AppDataSource.getRepository(LiveSession);
  const attendeeRepo        = AppDataSource.getRepository(LiveSessionAttendee);
  const sessionResourceRepo = AppDataSource.getRepository(LiveSessionResource);
  const postRepo            = AppDataSource.getRepository(Post);
  const commentRepo         = AppDataSource.getRepository(PostComment);
  const likeRepo            = AppDataSource.getRepository(PostLike);
  const followRepo          = AppDataSource.getRepository(Follow);
  const savedPostRepo       = AppDataSource.getRepository(SavedPost);
  const chatMessageRepo     = AppDataSource.getRepository(ChatMessage);
  const faqCatRepo          = AppDataSource.getRepository(FaqCategory);
  const faqRepo             = AppDataSource.getRepository(Faq);
  const ticketRepo          = AppDataSource.getRepository(SupportTicket);
  const helpVideoRepo       = AppDataSource.getRepository(HelpVideo);

  // ── Guard: skip if already seeded ────────────────────────────────────────
  const existing = await userRepo.findOne({ where: { email: 'admin@wws.com' } });
  if (existing) {
    console.log('  Database already seeded. Exiting.\n');
    console.log('  To re-seed: drop all tables and run again.\n');
    await AppDataSource.destroy();
    return;
  }

  // ─────────────────────────────────────────────────────────────────────────
  section('Users');
  // ─────────────────────────────────────────────────────────────────────────

  const createUser = async (
    email: string,
    password: string,
    role: UserRole,
    firstName: string,
    lastName: string,
    bio?: string,
    country?: string,
    avatar?: string,
  ): Promise<User> => {
    const user = userRepo.create({
      email,
      password: await hash(password),
      role,
      provider: AuthProvider.LOCAL,
      isEmailVerified: true,
      isActive: true,
    });
    const saved = await userRepo.save(user);

    await profileRepo.save(profileRepo.create({
      firstName, lastName, bio, country,
      avatar: avatar ?? `https://api.dicebear.com/8.x/initials/svg?seed=${firstName}${lastName}`,
      user: saved,
    }));

    await notifSettingsRepo.save(notifSettingsRepo.create({ user: saved }));
    await streakRepo.save(streakRepo.create({
      userId: saved.id,
      currentStreak: Math.floor(Math.random() * 10) + 1,
      longestStreak: Math.floor(Math.random() * 20) + 5,
      lastLoginDate: new Date(),
    }));

    return saved;
  };

  const admin = await createUser(
    'admin@wws.com', 'Admin1234!', UserRole.ADMIN,
    'Super', 'Admin',
    'Platform administrator',
    'NG',
    'https://api.dicebear.com/8.x/initials/svg?seed=SuperAdmin&backgroundColor=1a1a4e&textColor=ffffff',
  );
  log('Admin: admin@wws.com / Admin1234!');

  const jane = await createUser(
    'janedoe@wws.com', 'Creator1234!', UserRole.CREATOR,
    'Jane', 'Doe',
    'Award-winning filmmaker and lighting specialist. 10+ years teaching creators how to tell visual stories.',
    'US',
    'https://api.dicebear.com/8.x/initials/svg?seed=JaneDoe&backgroundColor=8b0000&textColor=ffffff',
  );
  log('Creator: janedoe@wws.com / Creator1234!');

  const mike = await createUser(
    'mikeobi@wws.com', 'Creator1234!', UserRole.CREATOR,
    'Mike', 'Obi',
    'Brand strategist and social media expert helping African creators monetise their content.',
    'NG',
    'https://api.dicebear.com/8.x/initials/svg?seed=MikeObi&backgroundColor=2d4a8a&textColor=ffffff',
  );
  log('Creator: mikeobi@wws.com / Creator1234!');

  const alice = await createUser('alice@example.com', 'Student1234!', UserRole.USER, 'Alice', 'Johnson', undefined, 'US');
  const bob = await createUser('bob@example.com', 'Student1234!', UserRole.USER, 'Bob', 'Smith', undefined, 'GB');
  const chioma = await createUser('chioma@example.com', 'Student1234!', UserRole.USER, 'Chioma', 'Eze', undefined, 'NG');
  const david = await createUser('david@example.com', 'Student1234!', UserRole.USER, 'David', 'Park', undefined, 'KR');
  const emeka = await createUser('emeka@example.com', 'Student1234!', UserRole.USER, 'Emeka', 'Nwosu', undefined, 'NG');
  log('Students: alice, bob, chioma, david, emeka @example.com / Student1234!');

  // ─────────────────────────────────────────────────────────────────────────
  section('Course Categories');
  // ─────────────────────────────────────────────────────────────────────────

  const catVideography = await categoryRepo.save(categoryRepo.create({
    name: 'Videography',
    description: 'Camera work, lighting, and cinematography',
  }));

  const catBranding = await categoryRepo.save(categoryRepo.create({
    name: 'Branding & Marketing',
    description: 'Brand building, social media, and content strategy',
  }));

  const catEditing = await categoryRepo.save(categoryRepo.create({
    name: 'Video Editing',
    description: 'Post-production, color grading, and effects',
  }));

  const catBusiness = await categoryRepo.save(categoryRepo.create({
    name: 'Business & Finance',
    description: 'Entrepreneurship, financial literacy, and growth strategies',
  }));

  const catPersonalDev = await categoryRepo.save(categoryRepo.create({
    name: 'Personal Development',
    description: 'Mindset, productivity, and life skills',
  }));

  const catSocialMedia = await categoryRepo.save(categoryRepo.create({
    name: 'Social Media',
    description: 'Growth strategies, content creation, and audience building',
  }));

  log('Categories: Videography, Branding & Marketing, Video Editing, Business & Finance, Personal Development, Social Media');

  // ─────────────────────────────────────────────────────────────────────────
  section('Courses');
  // ─────────────────────────────────────────────────────────────────────────

  const createCourse = async (
    instructor: User,
    title: string,
    description: string,
    price: number,
    originalPrice: number | undefined,
    category: CourseCategory,
    thumbnail: string,
    status: CourseStatus = CourseStatus.PUBLISHED,
  ): Promise<Course> => {
    return courseRepo.save(courseRepo.create({
      title,
      slug: slug(title),
      description,
      price,
      originalPrice,
      isLimitedTimeOffer: !!originalPrice,
      thumbnailUrl: thumbnail,
      status,
      instructor,
      instructorId: instructor.id,
      category,
      categoryId: category.id,
      hasCertificate: true,
      hasLifetimeAccess: true,
      hasMobileAccess: true,
      rating: 0,
      ratingCount: 0,
      enrolledCount: 0,
    }));
  };

  // Jane's courses
  const course1 = await createCourse(
    jane,
    'Lighting 101 for Creators',
    'Master the fundamentals of lighting for video content creation. From natural light to studio setups, this course covers everything a modern creator needs to produce professional-looking videos from any location.',
    0, undefined,
    catVideography,
    'https://images.unsplash.com/photo-1616469829581-73993eb86b02?w=1280&h=720&fit=crop',
  );

  const course2 = await createCourse(
    jane,
    'Advanced Cinematography Masterclass',
    'Take your camera work to the next level. Deep dives into composition, movement, colour theory, and storytelling through visuals. Includes full breakdowns of real shoots.',
    49.99, 79.99,
    catVideography,
    'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=1280&h=720&fit=crop',
  );

  // Mike's courses
  const course3 = await createCourse(
    mike,
    'Brand Identity for Creators',
    'Build a brand that people remember. This course walks you through positioning, visual identity, tone of voice, and how to show up consistently across platforms.',
    34.99, undefined,
    catBranding,
    'https://images.unsplash.com/photo-1493612276216-ee3925520721?w=1280&h=720&fit=crop',
  );

  const course4 = await createCourse(
    mike,
    'Monetising Your Content in 2025',
    'A complete playbook for turning your content into income — brand deals, digital products, courses, and community. Real strategies used by creators earning full-time.',
    0, undefined,
    catBranding,
    'https://images.unsplash.com/photo-1553729459-efe14ef6055d?w=1280&h=720&fit=crop',
  );

  // Additional courses — 6 more across new categories
  const course5 = await createCourse(
    jane,
    'Video Editing Foundations',
    'Learn to edit like a pro using the most popular editing tools. Covers cutting, transitions, colour correction, audio mixing, and export settings for YouTube, Instagram, and TikTok.',
    29.99, 59.99,
    catEditing,
    'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=1280&h=720&fit=crop',
  );

  const course6 = await createCourse(
    mike,
    'Content Creator Business Blueprint',
    'Everything you need to treat your content creation as a real business. From setting up a company to pricing your services, tax basics, contracts, and scaling beyond solo work.',
    44.99, undefined,
    catBusiness,
    'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=1280&h=720&fit=crop',
  );

  const course7 = await createCourse(
    jane,
    'Colour Grading for Creators',
    'Master colour grading to give your videos a cinematic look. Hands-on LUTs, scopes, skin tone matching, and how to build a consistent visual style that defines your brand.',
    39.99, 69.99,
    catEditing,
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1280&h=720&fit=crop',
  );

  const course8 = await createCourse(
    mike,
    'Growing Your Audience on Instagram',
    'A data-backed growth system for Instagram. Covers Reels strategy, carousel storytelling, hashtag research, posting cadence, collaboration tactics, and converting followers to buyers.',
    0, undefined,
    catSocialMedia,
    'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=1280&h=720&fit=crop',
  );

  const course9 = await createCourse(
    jane,
    'Creator Mindset & Consistency',
    'The psychological side of content creation — overcoming comparison, building creative routines, managing burnout, and staying consistent when motivation fades.',
    19.99, undefined,
    catPersonalDev,
    'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1280&h=720&fit=crop',
  );

  const course10 = await createCourse(
    mike,
    'YouTube Growth Masterclass',
    'A complete A–Z roadmap for growing a profitable YouTube channel. Covers niche selection, SEO, scripting, thumbnail design, analytics, monetisation, and building a loyal community.',
    54.99, 89.99,
    catSocialMedia,
    'https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?w=1280&h=720&fit=crop',
  );

  log(`Course (free): "${course1.title}"`);
  log(`Course (paid): "${course2.title}"`);
  log(`Course (paid): "${course3.title}"`);
  log(`Course (free): "${course4.title}"`);
  log(`Course (paid): "${course5.title}"`);
  log(`Course (paid): "${course6.title}"`);
  log(`Course (paid): "${course7.title}"`);
  log(`Course (free): "${course8.title}"`);
  log(`Course (paid): "${course9.title}"`);
  log(`Course (paid): "${course10.title}"`);

  // ─────────────────────────────────────────────────────────────────────────
  section('Sections & Lectures');
  // ─────────────────────────────────────────────────────────────────────────

  const addSection = async (course: Course, title: string, order: number) =>
    sectionRepo.save(sectionRepo.create({ title, order, course, courseId: course.id }));

  const addLecture = async (
    section: CourseSection,
    title: string,
    order: number,
    durationSeconds: number,
    isPreview = false,
    type: LectureType = LectureType.VIDEO,
    content?: string,
  ) =>
    lectureRepo.save(lectureRepo.create({
      title, order, durationSeconds, isPreview, type, content,
      section, sectionId: section.id,
      // Every VIDEO lecture gets a working public HLS test stream so the
      // course player is testable end-to-end until a real MediaConvert upload
      // replaces it via the webhook. READING/QUIZ types stay null.
      playbackUrl: type === LectureType.VIDEO ? pickHls(order) : undefined,
    }));

  // Course 1 — Lighting 101 (3 sections)
  const c1s1 = await addSection(course1, 'Getting Started with Light', 1);
  const c1s2 = await addSection(course1, 'Natural Light Mastery', 2);
  const c1s3 = await addSection(course1, 'Artificial Lighting', 3);

  const c1l1 = await addLecture(c1s1, 'Welcome — what you will learn', 1, 300, true);
  const c1l2 = await addLecture(c1s1, 'The 3 qualities of light', 2, 840);
  const c1l3 = await addLecture(c1s1, 'Understanding colour temperature', 3, 720);
  const c1l4 = await addLecture(c1s2, 'Working with the golden hour', 1, 960);
  const c1l5 = await addLecture(c1s2, 'Window light setups', 2, 780);
  const c1l6 = await addLecture(c1s2, 'Overcast vs harsh sun', 3, 600, false, LectureType.READING, 'Overcast skies act as a giant softbox...');
  const c1l7 = await addLecture(c1s3, 'Intro to LED panels', 1, 900);
  const c1l8 = await addLecture(c1s3, 'Building a 3-point light setup', 2, 1200);
  const c1l9 = await addLecture(c1s3, 'Budget lighting for creators', 3, 660);

  const c1Lectures = [c1l1, c1l2, c1l3, c1l4, c1l5, c1l6, c1l7, c1l8, c1l9];

  // Update course total duration
  await courseRepo.update(course1.id, {
    totalDurationSeconds: c1Lectures.reduce((a, l) => a + l.durationSeconds, 0),
  });

  // Course 2 — Advanced Cinematography (2 sections)
  const c2s1 = await addSection(course2, 'Composition & Visual Language', 1);
  const c2s2 = await addSection(course2, 'Camera Movement & Storytelling', 2);

  const c2l1 = await addLecture(c2s1, 'Rule of thirds and beyond', 1, 900, true);
  const c2l2 = await addLecture(c2s1, 'Leading lines and framing', 2, 840);
  const c2l3 = await addLecture(c2s1, 'Depth of field control', 3, 1020);
  const c2l4 = await addLecture(c2s2, 'Types of camera movement', 1, 780);
  const c2l5 = await addLecture(c2s2, 'Handheld vs stabilised shooting', 2, 660);
  const c2l6 = await addLecture(c2s2, 'Building tension through movement', 3, 900);

  const c2Lectures = [c2l1, c2l2, c2l3, c2l4, c2l5, c2l6];
  await courseRepo.update(course2.id, {
    totalDurationSeconds: c2Lectures.reduce((a, l) => a + l.durationSeconds, 0),
  });

  // Course 3 — Brand Identity (2 sections)
  const c3s1 = await addSection(course3, 'Defining Your Brand', 1);
  const c3s2 = await addSection(course3, 'Visual Identity System', 2);

  const c3l1 = await addLecture(c3s1, 'What is a brand really?', 1, 540, true);
  const c3l2 = await addLecture(c3s1, 'Positioning and your niche', 2, 780);
  const c3l3 = await addLecture(c3s1, 'Finding your tone of voice', 3, 660);
  const c3l4 = await addLecture(c3s2, 'Logo, colours, and typography', 1, 960);
  const c3l5 = await addLecture(c3s2, 'Building brand templates', 2, 840);

  const c3Lectures = [c3l1, c3l2, c3l3, c3l4, c3l5];
  await courseRepo.update(course3.id, {
    totalDurationSeconds: c3Lectures.reduce((a, l) => a + l.durationSeconds, 0),
  });

  // Course 4 — Monetising Content (2 sections)
  const c4s1 = await addSection(course4, 'Revenue Streams for Creators', 1);
  const c4s2 = await addSection(course4, 'Pitching Brand Deals', 2);

  const c4l1 = await addLecture(c4s1, 'Overview: how creators earn', 1, 480, true);
  const c4l2 = await addLecture(c4s1, 'Digital products deep dive', 2, 900);
  const c4l3 = await addLecture(c4s1, 'Community and subscriptions', 3, 720);
  const c4l4 = await addLecture(c4s2, 'Building your media kit', 1, 840);
  const c4l5 = await addLecture(c4s2, 'Cold email scripts that work', 2, 600, false, LectureType.READING, 'A strong cold email has three parts...');

  const c4Lectures = [c4l1, c4l2, c4l3, c4l4, c4l5];
  await courseRepo.update(course4.id, {
    totalDurationSeconds: c4Lectures.reduce((a, l) => a + l.durationSeconds, 0),
  });

  log('Sections and lectures added to all 4 courses');

  // ─────────────────────────────────────────────────────────────────────────
  section('Course Resources');
  // ─────────────────────────────────────────────────────────────────────────

  await resourceRepo.save([
    resourceRepo.create({ courseId: course1.id, title: 'Lighting Setup Reference Sheet', url: 'https://www.w3.org/WAI/WCAG21/Techniques/pdf/pdf-techniques.pdf', fileType: 'pdf', fileSize: 524288 }),
    resourceRepo.create({ courseId: course1.id, title: 'Equipment Checklist', url: 'https://www.africau.edu/images/default/sample.pdf', fileType: 'pdf', fileSize: 204800 }),
    resourceRepo.create({ courseId: course2.id, title: 'Shot List Template', url: 'https://www.africau.edu/images/default/sample.pdf', fileType: 'pdf', fileSize: 311296 }),
    resourceRepo.create({ courseId: course3.id, title: 'Brand Strategy Workbook', url: 'https://www.w3.org/WAI/WCAG21/Techniques/pdf/pdf-techniques.pdf', fileType: 'pdf', fileSize: 1048576 }),
  ]);

  await courseRepo.update(course1.id, { downloadableResources: 2 });
  await courseRepo.update(course2.id, { downloadableResources: 1 });
  await courseRepo.update(course3.id, { downloadableResources: 1 });

  log('Course resources added');

  // ─────────────────────────────────────────────────────────────────────────
  section('Enrollments');
  // ─────────────────────────────────────────────────────────────────────────

  const enroll = async (user: User, course: Course, isPaid: boolean) => {
    const enrollment = await enrollmentRepo.save(enrollmentRepo.create({
      course, courseId: course.id,
      user, userId: user.id,
      isPaid,
    }));
    await courseRepo.increment({ id: course.id }, 'enrolledCount', 1);
    return enrollment;
  };

  // Free course enrollments
  await enroll(alice, course1, false);
  await enroll(bob, course1, false);
  await enroll(chioma, course1, false);
  await enroll(david, course1, false);
  await enroll(emeka, course1, false);
  await enroll(alice, course4, false);
  await enroll(bob, course4, false);
  await enroll(chioma, course4, false);

  // Paid enrollments — alice is intentionally NOT enrolled in course2 or course3
  // so she can test the add-to-cart, checkout, and payment flows end-to-end.
  await enroll(bob, course2, true);
  await enroll(chioma, course3, true);
  await enroll(david, course3, true);

  log('Enrollments created (free + paid)');

  // ─────────────────────────────────────────────────────────────────────────
  section('Lecture Progress');
  // ─────────────────────────────────────────────────────────────────────────

  // Alice has completed all lectures in course1
  for (const lecture of c1Lectures) {
    await progressRepo.save(progressRepo.create({
      userId: alice.id,
      lectureId: lecture.id,
      courseId: course1.id,
    }));
  }

  // Bob has completed the first section of course1
  for (const lecture of [c1l1, c1l2, c1l3]) {
    await progressRepo.save(progressRepo.create({
      userId: bob.id,
      lectureId: lecture.id,
      courseId: course1.id,
    }));
  }

  // Alice is not enrolled in course2 — no progress recorded.

  // Issue certificate for alice on course1 (she completed all lectures)
  const aliceCourse1Enrollment = await enrollmentRepo.findOne({
    where: { userId: alice.id, courseId: course1.id },
  });
  if (aliceCourse1Enrollment) {
    aliceCourse1Enrollment.certificateUrl = `https://wonderwomanschool.com/certificates/${alice.id}-${course1.id}`;
    await enrollmentRepo.save(aliceCourse1Enrollment);
  }

  log('Lecture progress seeded (Alice completed course 1, partial progress on others)');

  // ─────────────────────────────────────────────────────────────────────────
  section('Course Reviews');
  // ─────────────────────────────────────────────────────────────────────────

  const reviews = [
    { user: alice, course: course1, rating: 5, comment: 'This completely changed how I approach lighting. The section on natural light alone was worth it.' },
    { user: bob, course: course1, rating: 4, comment: 'Really clear explanations. Would have liked more content on ring lights specifically.' },
    { user: chioma, course: course1, rating: 5, comment: "Jane explains things in a way that actually sticks. I've already applied this to my last shoot." },
    { user: david, course: course1, rating: 4, comment: 'Great intro course. Looking forward to the advanced version.' },
    { user: bob, course: course2, rating: 5, comment: 'Worth every penny. Professional quality instruction throughout. The camera movement module is exceptional.' },
    { user: chioma, course: course3, rating: 5, comment: 'As someone building a brand from scratch this was exactly what I needed.' },
    { user: david, course: course3, rating: 4, comment: "Practical and actionable. Not the usual vague 'find your why' stuff." },
  ];

  for (const r of reviews) {
    await reviewRepo.save(reviewRepo.create({
      courseId: r.course.id,
      userId: r.user.id,
      rating: r.rating,
      comment: r.comment,
    }));
  }

  // Recalculate ratings on all courses
  for (const course of [course1, course2, course3, course4]) {
    const result = await reviewRepo
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'avg')
      .addSelect('COUNT(review.id)', 'count')
      .where('review.courseId = :courseId', { courseId: course.id })
      .getRawOne();

    if (result?.avg) {
      await courseRepo.update(course.id, {
        rating: parseFloat(parseFloat(result.avg).toFixed(2)),
        ratingCount: parseInt(result.count),
      });
    }
  }

  log('Course reviews added and ratings recalculated');

  // ─────────────────────────────────────────────────────────────────────────
  section('Orders');
  // ─────────────────────────────────────────────────────────────────────────

  const createOrder = async (
    user: User,
    items: { course: Course; pricePaid: number }[],
    total: number,
  ) => {
    const num = Math.floor(100000 + Math.random() * 900000);
    const order = await orderRepo.save(orderRepo.create({
      orderNumber: `#PW-${num}`,
      user, userId: user.id,
      subtotal: total,
      tax: parseFloat((total * 0.08).toFixed(2)),
      discount: 0,
      total: parseFloat((total * 1.08).toFixed(2)),
      paymentMethod: PaymentMethod.MOLLIE,
      billingFirstName: user.profile?.firstName || 'Student',
      billingLastName: user.profile?.lastName || '',
      billingCountry: 'NG',
      billingZipCode: '100001',
      status: OrderStatus.COMPLETED,
      paymentReference: `tr_TEST${Math.random().toString(36).slice(2, 12)}`,
    }));

    for (const item of items) {
      await orderItemRepo.save(orderItemRepo.create({
        order, orderId: order.id,
        course: item.course,
        courseId: item.course.id,
        pricePaid: item.pricePaid,
      }));
    }

    return order;
  };

  await createOrder(alice, [
    { course: course2, pricePaid: 49.99 },
    { course: course3, pricePaid: 34.99 },
  ], 84.98);

  await createOrder(bob, [{ course: course2, pricePaid: 49.99 }], 49.99);

  await createOrder(chioma, [{ course: course3, pricePaid: 34.99 }], 34.99);

  await createOrder(david, [{ course: course3, pricePaid: 34.99 }], 34.99);

  log('Orders created (completed, Mollie)');

  // ─────────────────────────────────────────────────────────────────────────
  section('Promo Codes');
  // ─────────────────────────────────────────────────────────────────────────

  await promoRepo.save([
    promoRepo.create({
      code: 'WONDER10',
      discountType: DiscountType.PERCENTAGE,
      discountValue: 10,
      isActive: true,
      maxUses: 500,
      usedCount: 3,
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    }),
    promoRepo.create({
      code: 'WELCOME20',
      discountType: DiscountType.PERCENTAGE,
      discountValue: 20,
      isActive: true,
      maxUses: 100,
      usedCount: 0,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    }),
    promoRepo.create({
      code: 'FLAT10',
      discountType: DiscountType.FIXED,
      discountValue: 10,
      isActive: true,
      maxUses: 200,
      usedCount: 0,
      expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    }),
  ]);

  log('Promo codes: WONDER10 (10%), WELCOME20 (20%), FLAT10 ($10 fixed)');

  // ─────────────────────────────────────────────────────────────────────────
  section('Live Sessions');
  // ─────────────────────────────────────────────────────────────────────────

  const sessionLive = await sessionRepo.save(sessionRepo.create({
    title: 'Live Q&A — Lighting for Small Spaces',
    description: 'Join Jane for a live session on making the most of limited space and budget when it comes to lighting your videos.',
    status: LiveSessionStatus.LIVE,
    scheduledAt: new Date(Date.now() - 30 * 60 * 1000),
    startedAt: new Date(Date.now() - 25 * 60 * 1000),
    host: jane,
    hostId: jane.id,
    ivsPlaybackUrl: HLS_TEST_URLS[0],
    ivsChannelArn: 'arn:aws:ivs:us-east-1:000000000000:channel/seed-channel-abc123',
    ivsStreamKey: 'seed_stream_key_abc123',
    viewerCount: 47,
    thumbnailUrl: 'https://images.unsplash.com/photo-1578269174936-2709b6aeb913?w=1280&h=720&fit=crop',
  }));

  const sessionUpcoming1 = await sessionRepo.save(sessionRepo.create({
    title: 'Colour Grading for a Cinematic Look',
    description: 'A step-by-step live workshop on achieving a filmic colour grade in DaVinci Resolve, starting from a flat log profile.',
    status: LiveSessionStatus.SCHEDULED,
    scheduledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    host: jane,
    hostId: jane.id,
    thumbnailUrl: 'https://images.unsplash.com/photo-1551269901-5c5e14c25df7?w=1280&h=720&fit=crop',
  }));

  const sessionUpcoming2 = await sessionRepo.save(sessionRepo.create({
    title: 'Pitching to Brands — Live Workshop',
    description: 'Mike walks through real pitch decks, cold email templates, and negotiation strategies for landing brand deals.',
    status: LiveSessionStatus.SCHEDULED,
    scheduledAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    host: mike,
    hostId: mike.id,
    thumbnailUrl: 'https://images.unsplash.com/photo-1591115765373-5207764f72e7?w=1280&h=720&fit=crop',
  }));

  const sessionUpcoming3 = await sessionRepo.save(sessionRepo.create({
    title: 'Audio Mixing for Creators — Hands-on',
    description: 'A practical walkthrough of dialogue, music, and ambience mixing for short-form video. Bring your own clip and we\'ll mix it live.',
    status: LiveSessionStatus.SCHEDULED,
    scheduledAt: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000),
    host: jane,
    hostId: jane.id,
    thumbnailUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=1280&h=720&fit=crop',
  }));

  const sessionUpcoming4 = await sessionRepo.save(sessionRepo.create({
    title: 'Building a Personal Brand on Instagram in 2026',
    description: 'Mike breaks down what is actually working on Instagram right now — content pillars, posting cadence, and the metrics that matter.',
    status: LiveSessionStatus.SCHEDULED,
    scheduledAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    host: mike,
    hostId: mike.id,
    thumbnailUrl: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=1280&h=720&fit=crop',
  }));

  const sessionUpcoming5 = await sessionRepo.save(sessionRepo.create({
    title: 'Q&A — Equipment on a Budget',
    description: 'Open Q&A session focused on building a creator setup for under $500. Bring your questions about cameras, lights, mics, and editing software.',
    status: LiveSessionStatus.SCHEDULED,
    scheduledAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    host: jane,
    hostId: jane.id,
    thumbnailUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=1280&h=720&fit=crop',
  }));

  const sessionUpcoming6 = await sessionRepo.save(sessionRepo.create({
    title: 'Storytelling Workshop — Hooks That Actually Work',
    description: 'Why most video hooks fail, and a repeatable framework for writing ones that stop the scroll. Live examples and rewrites.',
    status: LiveSessionStatus.SCHEDULED,
    scheduledAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    host: mike,
    hostId: mike.id,
    thumbnailUrl: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=1280&h=720&fit=crop',
  }));

  const sessionEnded = await sessionRepo.save(sessionRepo.create({
    title: 'Intro to Camera Settings — Beginner Workshop',
    description: 'A recorded beginner workshop covering ISO, shutter speed, aperture, and white balance.',
    status: LiveSessionStatus.ENDED,
    scheduledAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
    startedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000 + 5 * 60 * 1000),
    endedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000 + 90 * 60 * 1000),
    host: jane,
    hostId: jane.id,
    recordingUrl: HLS_TEST_URLS[1],
    thumbnailUrl: 'https://images.unsplash.com/photo-1553783641-0cc6872085bf?w=1280&h=720&fit=crop',
  }));

  log('Live sessions: 1 live, 6 upcoming, 1 ended (with recording)');

  // Session resources
  await sessionResourceRepo.save([
    sessionResourceRepo.create({
      title: 'Session Slides',
      url: 'https://slides.example.com/lighting-small-spaces',
      type: ResourceType.LINK,
      session: sessionLive,
      sessionId: sessionLive.id,
    }),
    sessionResourceRepo.create({
      title: 'Lighting Cheat Sheet',
      url: 'https://www.africau.edu/images/default/sample.pdf',
      type: ResourceType.FILE,
      session: sessionLive,
      sessionId: sessionLive.id,
    }),
  ]);

  // Session registrations
  for (const user of [alice, bob, chioma, david, emeka]) {
    await attendeeRepo.save(attendeeRepo.create({
      session: sessionUpcoming1,
      sessionId: sessionUpcoming1.id,
      user, userId: user.id,
    }));
  }

  for (const user of [alice, chioma, david]) {
    await attendeeRepo.save(attendeeRepo.create({
      session: sessionUpcoming2,
      sessionId: sessionUpcoming2.id,
      user, userId: user.id,
    }));
  }

  // Register Alice on a few of the new upcoming sessions so "My registrations" is populated
  for (const session of [sessionUpcoming3, sessionUpcoming4, sessionUpcoming5]) {
    for (const user of [alice, bob]) {
      await attendeeRepo.save(attendeeRepo.create({
        session,
        sessionId: session.id,
        user, userId: user.id,
      }));
    }
  }

  log('Session resources and registrations added');

  // Seed live chat messages for the currently-live session so the chat panel
  // isn't empty when the demo opens.
  const chatSeed: { user: User; body: string; type: ChatMessageType; minutesAgo: number }[] = [
    { user: bob,    body: 'Hey everyone 👋 just joined', type: ChatMessageType.TEXT,     minutesAgo: 22 },
    { user: chioma, body: 'Audio is crystal clear today', type: ChatMessageType.TEXT,    minutesAgo: 21 },
    { user: david,  body: '🔥', type: ChatMessageType.REACTION,                          minutesAgo: 20 },
    { user: jane,   body: 'Welcome in! We\'ll start with the 3-light setup in a moment', type: ChatMessageType.TEXT, minutesAgo: 19 },
    { user: emeka,  body: 'Quick question — does this work for vertical video too?', type: ChatMessageType.TEXT, minutesAgo: 17 },
    { user: jane,   body: 'Yes, same principles. We\'ll cover that toward the end', type: ChatMessageType.TEXT, minutesAgo: 16 },
    { user: alice,  body: 'This is exactly what I needed', type: ChatMessageType.TEXT,   minutesAgo: 14 },
    { user: bob,    body: '❤️', type: ChatMessageType.REACTION,                          minutesAgo: 13 },
    { user: chioma, body: 'Can you show the key light angle one more time?', type: ChatMessageType.TEXT, minutesAgo: 11 },
    { user: jane,   body: 'Of course — moving the rig back into frame now', type: ChatMessageType.TEXT, minutesAgo: 10 },
    { user: david,  body: '👏', type: ChatMessageType.REACTION,                          minutesAgo: 8 },
    { user: emeka,  body: 'The shadow on the wall is so much softer now, wow', type: ChatMessageType.TEXT, minutesAgo: 6 },
    { user: alice,  body: 'Saving this whole session 😍', type: ChatMessageType.TEXT,    minutesAgo: 4 },
    { user: bob,    body: '💯', type: ChatMessageType.REACTION,                          minutesAgo: 2 },
  ];

  for (const m of chatSeed) {
    await chatMessageRepo.save(chatMessageRepo.create({
      sessionId: sessionLive.id,
      userId: m.user.id,
      user: m.user,
      body: m.body,
      type: m.type,
      createdAt: new Date(Date.now() - m.minutesAgo * 60 * 1000),
    }));
  }

  log('Live chat messages seeded for the active live session');

  // ─────────────────────────────────────────────────────────────────────────
  section('Community');
  // ─────────────────────────────────────────────────────────────────────────

  const posts: Post[] = [];

  const postData = [
    { author: jane, body: 'Just wrapped a full-day shoot in a tiny Lagos apartment. Natural light only, no reflectors. Sometimes constraints are the best teachers.' },
    { author: mike, body: 'Hot take: most creators fail at monetisation because they skip the positioning step. You cannot sell everything to everyone. Niche down.' },
    { author: alice, body: 'Finally completed the Lighting 101 course and I cannot believe how different my videos look. The window light module alone was worth it. Thank you @janedoe!' },
    { author: chioma, body: 'Anyone else feel like the Brand Identity course is making them rethink everything? I am rewriting my entire content strategy from scratch.' },
    { author: bob, body: 'Finished the Advanced Cinematography masterclass last night. The section on handheld vs stabilised movement changed how I see camera work completely.' },
    { author: emeka, body: 'Three weeks into the Monetising Your Content course and just landed my first brand deal. Small one but it is a start. This stuff actually works.' },
    { author: david, body: 'Quick tip from the Brand Identity course: write your positioning statement in one sentence before you do anything else. "I help [who] achieve [what] without [pain point]." Simple but powerful.' },
    { author: jane, body: 'New session dropping next week — Colour Grading for a Cinematic Look. We will go from flat log all the way to a finished grade in DaVinci Resolve. Register early, last one filled up in 2 hours.' },
    { author: mike, body: 'The pitch deck template I shared in the last live session has now been downloaded over 200 times. If you missed it, link is in the session resources.' },
    { author: alice, body: 'Working through Section 2 of the cinematography course and the composition exercises are genuinely difficult in the best way. My eye is changing.' },
  ];

  for (const p of postData) {
    const post = await postRepo.save(postRepo.create({
      body: p.body,
      author: p.author,
      authorId: p.author.id,
    }));
    posts.push(post);
  }

  // Likes
  const likeMap = [
    [alice, 0], [bob, 0], [chioma, 0], [david, 0], [emeka, 0],
    [alice, 1], [chioma, 1], [david, 1],
    [jane, 2], [bob, 2], [david, 2], [emeka, 2],
    [alice, 3], [jane, 3], [bob, 3],
    [alice, 4], [chioma, 4], [david, 4], [emeka, 4],
    [alice, 5], [chioma, 5], [jane, 5], [bob, 5],
    [alice, 6], [chioma, 6], [jane, 6],
    [alice, 7], [bob, 7], [chioma, 7], [david, 7], [emeka, 7],
    [alice, 8], [bob, 8], [chioma, 8],
    [bob, 9], [chioma, 9], [jane, 9],
  ] as [User, number][];

  for (const [user, idx] of likeMap) {
    await likeRepo.save(likeRepo.create({
      post: posts[idx],
      postId: posts[idx].id,
      user, userId: user.id,
    }));
    await postRepo.increment({ id: posts[idx].id }, 'likeCount', 1);
  }

  // Comments
  const commentData = [
    { author: mike, post: posts[0], body: 'Constraints really do force creativity. Some of my best shots came from improvising with whatever light was available.' },
    { author: alice, post: posts[0], body: 'This is exactly the mindset shift I needed. Stopped blaming my gear and started working with what I have.' },
    { author: alice, post: posts[1], body: 'The "niche down" advice is the hardest but most important thing I have had to accept. Took me about 6 months to really believe it.' },
    { author: emeka, post: posts[1], body: 'Agreed. Positioning changed everything for me. I went from zero traction to consistent engagement in about 3 weeks after narrowing my focus.' },
    { author: jane, post: posts[2], body: 'This made my day Alice! The window light module is one of my favourites to teach. Keep going.' },
    { author: bob, post: posts[4], body: 'The handheld section really is next level. I keep rewatching it.' },
    { author: mike, post: posts[5], body: 'Congrats Emeka! First brand deal is always the hardest to land. It only gets easier from here.' },
    { author: jane, post: posts[5], body: 'This is exactly why we built this platform. Incredible.' },
  ];

  for (const c of commentData) {
    await commentRepo.save(commentRepo.create({
      body: c.body,
      author: c.author,
      authorId: c.author.id,
      post: c.post,
      postId: c.post.id,
    }));
    await postRepo.increment({ id: c.post.id }, 'commentCount', 1);
  }

  // Follows — students follow creators
  const followPairs = [
    [alice, jane], [bob, jane], [chioma, jane], [david, jane], [emeka, jane],
    [alice, mike], [chioma, mike], [david, mike], [emeka, mike],
  ] as [User, User][];

  for (const [follower, following] of followPairs) {
    await followRepo.save(followRepo.create({
      follower, followerId: follower.id,
      following, followingId: following.id,
    }));
  }

  log('10 posts, likes, comments, and follows seeded');

  // Saved posts — Alice has saved a few posts so the sidebar isn't empty
  const aliceSavedIndices = [0, 1, 4, 6, 8];
  for (const idx of aliceSavedIndices) {
    await savedPostRepo.save(savedPostRepo.create({
      userId: alice.id,
      postId: posts[idx].id,
    }));
  }

  // A few saves for other users so counts look realistic
  for (const [user, idx] of [
    [bob, 0], [chioma, 0], [david, 1], [emeka, 1],
    [bob, 4], [emeka, 6], [chioma, 8], [david, 8],
  ] as [User, number][]) {
    await savedPostRepo.save(savedPostRepo.create({
      userId: user.id,
      postId: posts[idx].id,
    }));
  }

  log('Saved posts seeded (Alice has 5 saved)');

  // ─────────────────────────────────────────────────────────────────────────
  section('Notifications');
  // ─────────────────────────────────────────────────────────────────────────

  await notifRepo.save([
    notifRepo.create({
      userId: alice.id,
      type: NotificationType.ENROLLMENT,
      title: 'Enrolled in Lighting 101',
      body: 'You are now enrolled in "Lighting 101 for Creators". Start watching anytime.',
      isRead: true,
    }),
    notifRepo.create({
      userId: alice.id,
      type: NotificationType.CERTIFICATE,
      title: 'Certificate earned!',
      body: 'Congratulations — you have completed "Lighting 101 for Creators" and your certificate is ready.',
      isRead: false,
      metadata: { courseId: course1.id },
    }),
    notifRepo.create({
      userId: alice.id,
      type: NotificationType.ORDER_COMPLETE,
      title: 'Purchase confirmed',
      body: 'Your order has been confirmed. You now have access to all purchased courses.',
      isRead: true,
    }),
    notifRepo.create({
      userId: alice.id,
      type: NotificationType.COMMUNITY_MENTION,
      title: 'Jane mentioned you',
      body: 'Jane Doe replied to your post in the community.',
      isRead: false,
    }),
    notifRepo.create({
      userId: alice.id,
      type: NotificationType.SESSION_START,
      title: "We're live!",
      body: '"Lighting Q&A — Lighting for Small Spaces" is now live. Join now.',
      isRead: false,
      metadata: { sessionId: sessionLive.id },
    }),
    notifRepo.create({
      userId: alice.id,
      type: NotificationType.COMMUNITY_MENTION,
      title: 'Mike mentioned you',
      body: 'Mike Obi replied to your comment on a post.',
      isRead: false,
    }),
    notifRepo.create({
      userId: alice.id,
      type: NotificationType.SESSION_START,
      title: 'Reminder — session tomorrow',
      body: '"Audio Mixing for Creators" starts in less than 24 hours. Don\'t miss it.',
      isRead: false,
      metadata: { sessionId: sessionUpcoming3.id },
    }),
    notifRepo.create({
      userId: alice.id,
      type: NotificationType.ENROLLMENT,
      title: 'New course recommendation',
      body: '"Advanced Cinematography" matches what you\'ve been learning. Check it out.',
      isRead: false,
      metadata: { courseId: course2.id },
    }),
    notifRepo.create({
      userId: chioma.id,
      type: NotificationType.ENROLLMENT,
      title: 'Enrolled in Brand Identity',
      body: 'You are now enrolled in "Brand Identity for Creators".',
      isRead: false,
    }),
    notifRepo.create({
      userId: emeka.id,
      type: NotificationType.ENROLLMENT,
      title: 'Enrolled in Monetising Your Content',
      body: 'You are now enrolled in "Monetising Your Content in 2025".',
      isRead: false,
    }),
  ]);

  log('Notifications seeded');

  // ─────────────────────────────────────────────────────────────────────────
  section('Help Center');
  // ─────────────────────────────────────────────────────────────────────────

  const catPayments = await faqCatRepo.save(faqCatRepo.create({ name: 'Payments & Billing', sortOrder: 1 }));
  const catCourses = await faqCatRepo.save(faqCatRepo.create({ name: 'Courses & Learning', sortOrder: 2 }));
  const catAccount = await faqCatRepo.save(faqCatRepo.create({ name: 'Account & Settings', sortOrder: 3 }));
  const catCreators = await faqCatRepo.save(faqCatRepo.create({ name: 'For Creators', sortOrder: 4 }));

  await faqRepo.save([
    faqRepo.create({
      question: 'How do I enrol in a paid course?',
      answer: 'Add the course to your cart, proceed to checkout, and complete payment through our secure checkout. We support cards, iDEAL, Bancontact, PayPal, Apple Pay, and Google Pay. Once payment is confirmed you will have immediate access to all course content.',
      category: catCourses,
      categoryId: catCourses.id,
      sortOrder: 1,
    }),
    faqRepo.create({
      question: 'Can I get a refund?',
      answer: 'We offer a 7-day money-back guarantee for all paid courses, provided you have completed less than 20% of the course. Contact support with your order number to request a refund.',
      category: catPayments,
      categoryId: catPayments.id,
      sortOrder: 1,
    }),
    faqRepo.create({
      question: 'How do I earn a certificate?',
      answer: 'Complete all lectures in a course and mark each one as done. Once the final lecture is completed your certificate is generated automatically and sent to your email. You can also download it from your enrollment dashboard.',
      category: catCourses,
      categoryId: catCourses.id,
      sortOrder: 2,
    }),
    faqRepo.create({
      question: 'How do I change my password?',
      answer: 'Go to Settings → Account → Change Password. You will need to enter your current password first. If you signed up with Google and have never set a password, use the "Forgot Password" flow from the login page.',
      category: catAccount,
      categoryId: catAccount.id,
      sortOrder: 1,
    }),
    faqRepo.create({
      question: 'Which payment methods are accepted?',
      answer: 'We accept major credit and debit cards, PayPal, iDEAL, Bancontact, Apple Pay, and Google Pay through our secure payment provider Mollie. All transactions are processed securely.',
      category: catPayments,
      categoryId: catPayments.id,
      sortOrder: 2,
    }),
    faqRepo.create({
      question: 'How do I publish my course?',
      answer: 'Once you have added at least one section with lectures, go to your course dashboard and click "Publish". Your course will be reviewed and made available to students immediately after publishing.',
      category: catCreators,
      categoryId: catCreators.id,
      sortOrder: 1,
    }),
    faqRepo.create({
      question: 'How do I go live?',
      answer: 'Create a live session from your creator dashboard and set the scheduled time. When you are ready to broadcast, click "Go Live" — you will receive a stream key to use with OBS or your preferred streaming software.',
      category: catCreators,
      categoryId: catCreators.id,
      sortOrder: 2,
    }),
  ]);

  log('FAQ categories and 7 FAQs added');

  // Support ticket
  await ticketRepo.save(ticketRepo.create({
    user: alice,
    userId: alice.id,
    subject: 'Certificate not received after completing course',
    body: 'I completed all 9 lectures in Lighting 101 and marked them all as done but I have not received my certificate email. My dashboard shows the course as complete.',
    status: TicketStatus.RESOLVED,
    adminReply: 'Thank you for reaching out Alice! We have resent your certificate email. If you still do not receive it within 10 minutes please check your spam folder. You can also download the certificate directly from your course dashboard.',
    repliedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
  }));

  await ticketRepo.save(ticketRepo.create({
    user: emeka,
    userId: emeka.id,
    subject: 'Payment failed but money was deducted',
    body: 'I tried to purchase the Advanced Cinematography course. The payment appeared to go through but I have not been enrolled in the course.',
    status: TicketStatus.IN_REVIEW,
  }));

  log('Support tickets seeded (1 resolved, 1 in review)');

  // Help videos
  // Note: HelpVideo.playbackUrl is a computed getter: https://stream.mux.com/${muxPlaybackId}.m3u8
  // Using Mux's public test playback ID (x36xhzz / tears of steel) so this resolves to a real
  // playable HLS manifest. When the help-video entity is fully migrated off Mux, rename this
  // column to playbackUrl and store the full URL directly.
  await helpVideoRepo.save([
    helpVideoRepo.create({
      title: 'Getting started on Wonder Woman School',
      description: 'A quick tour of the platform — finding courses, enrolling, and watching your first lecture.',
      muxPlaybackId: 'x36xhzz',
      durationSeconds: 180,
      category: 'onboarding',
      sortOrder: 1,
    }),
    helpVideoRepo.create({
      title: 'How to create and publish your first course',
      description: 'A walkthrough for new creators — creating sections, uploading videos, setting a price, and going live.',
      muxPlaybackId: 'x36xhzz',
      durationSeconds: 420,
      category: 'creators',
      sortOrder: 1,
    }),
    helpVideoRepo.create({
      title: 'Setting up your first live session',
      description: 'How to schedule a session, get your stream key, go live with OBS, and share resources with attendees.',
      muxPlaybackId: 'x36xhzz',
      durationSeconds: 360,
      category: 'creators',
      sortOrder: 2,
    }),
  ]);

  log('Help videos seeded');

  // ─────────────────────────────────────────────────────────────────────────
  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║  Seed complete                                   ║');
  console.log('╠══════════════════════════════════════════════════╣');
  console.log('║  Admin       admin@wws.com / Admin1234!          ║');
  console.log('║  Creator     janedoe@wws.com / Creator1234!      ║');
  console.log('║  Creator     mikeobi@wws.com / Creator1234!      ║');
  console.log('║  Students    alice, bob, chioma, david, emeka    ║');
  console.log('║              @example.com / Student1234!         ║');
  console.log('║  Promo codes WONDER10 · WELCOME20 · FLAT10       ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error('\n  Seed failed:\n', err);
  process.exit(1);
});