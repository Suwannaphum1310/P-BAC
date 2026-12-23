/**
 * GitHub Pages has no server-side SPA rewrites. Copy the built index.html into
 * a directory for every static route so deep links and refreshes return HTTP 200
 * (e.g. /P-BAC/login/ serves dist/login/index.html), and keep 404.html as the
 * catch-all fallback for dynamic or unknown routes.
 */
import { copyFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const indexFile = path.join(distDir, 'index.html');

await stat(indexFile);

// Static routes from src/App.tsx (parameterised routes such as /teacher/:id
// rely on the 404.html fallback instead).
const staticRoutes = [
  'grades',
  'news',
  'activities-calendar',
  'news/calendar',
  'events-calendar',
  'about',
  'calendar',
  'courses',
  'campus-life',
  'life',
  'downloads',
  'teachers',
  'student-portal',
  'reg',
  'elearning',
  'login',
  'force-change-password',
  'student-login',
  'student-register',
  'auth/signup',
  'signup',
  'register',
  'check-status',
  'application-status',
  'privacy-policy',
  'terms-of-use',
  'sitemap',
  'profile',
  'redirect',
  'dashboard',
  'dashboard/news',
  'dashboard/hero-slides',
  'dashboard/students',
  'dashboard/attendance',
  'dashboard/grades',
  'dashboard/schedule',
  'dashboard/calendar',
  'dashboard/activities',
  'dashboard/subjects',
  'dashboard/programs',
  'dashboard/teachers',
  'dashboard/rooms',
  'dashboard/user-roles',
  'dashboard/applications',
  'dashboard/documents',
  'dashboard/database',
  'dashboard/studio',
  'teacher',
  'teacher/schedule',
  'teacher/attendance',
  'teacher/students',
  'teacher/documents',
  'teacher/committees',
  'teacher/activities',
  'student',
  'student/schedule',
  'student/attendance',
  'student/grades',
  'student/documents',
];

for (const route of staticRoutes) {
  const targetDir = path.join(distDir, ...route.split('/'));
  await mkdir(targetDir, { recursive: true });
  await copyFile(indexFile, path.join(targetDir, 'index.html'));
}

await copyFile(indexFile, path.join(distDir, '404.html'));
console.log(`Generated ${staticRoutes.length} static route entries and 404.html fallback in dist/`);
