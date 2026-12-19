import React from 'react';

export interface PbacIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  className?: string;
  active?: boolean;
}

/* ─────────────────────────────────────────────────────────────
   1. DASHBOARD — แดชบอร์ด (Control Matrix & Spark Sensor)
   ───────────────────────────────────────────────────────────── */
export const IconMenuDashboard: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    <rect x="3" y="3" width="8" height="8" rx="2.5" stroke="currentColor" strokeWidth="1.8" className={active ? 'fill-current/20' : 'fill-none'} />
    <rect x="13" y="3" width="8" height="5" rx="2" stroke="currentColor" strokeWidth="1.8" className={active ? 'fill-current/15' : 'fill-none'} />
    <rect x="13" y="10" width="8" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.8" className={active ? 'fill-current/20' : 'fill-none'} />
    <rect x="3" y="13" width="8" height="8" rx="2.5" stroke="currentColor" strokeWidth="1.8" className={active ? 'fill-current/15' : 'fill-none'} />
    <circle cx="7" cy="7" r="1.2" fill="currentColor" />
    <circle cx="17" cy="15.5" r="1.2" fill="currentColor" />
    <path d="M5.5 17L7 18.5L8.5 17" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   2. NEWS & PR — ข่าวประกาศ (Broadcast Horn & Official Seal)
   ───────────────────────────────────────────────────────────── */
export const IconMenuNews: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    {/* Megaphone body */}
    <path
      d="M3 11V13C3 14.1046 3.89543 15 5 15H6.5L11 18.5V5.5L6.5 9H5C3.89543 9 3 9.89543 3 11Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      className={active ? 'fill-current/25' : 'fill-none'}
    />
    {/* Handle */}
    <path d="M7 15V19C7 19.5523 7.44772 20 8 20C8.55228 20 9 19.5523 9 19V15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    {/* Broadcast Waves */}
    <path d="M15 9C16.2 10.1 16.2 11.9 15 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M18 6.5C20.2 8.7 20.2 13.3 18 15.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="19.5" cy="4.5" r="1" fill="currentColor" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   3. DOCUMENTS — เอกสารและคู่มือ (Official Dossier & Ribbon)
   ───────────────────────────────────────────────────────────── */
export const IconMenuDocuments: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    {/* Back sheet */}
    <path d="M7 3H16L20 7V17C20 18.1 19.1 19 18 19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
    {/* Front folder/sheet */}
    <rect x="4" y="6" width="13" height="15" rx="2" stroke="currentColor" strokeWidth="1.8" className={active ? 'fill-current/20' : 'fill-none'} />
    <path d="M7 10H14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M7 13.5H12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M7 17H10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    {/* Download / Bookmark arrow badge */}
    <path d="M18 12V16M18 16L16 14M18 16L20 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   4. APPLICATIONS — จัดการใบสมัคร (Admissions Dossier & ID Check)
   ───────────────────────────────────────────────────────────── */
export const IconMenuApplications: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    {/* Clipboard base */}
    <rect x="4" y="5" width="16" height="16" rx="3" stroke="currentColor" strokeWidth="1.8" className={active ? 'fill-current/15' : 'fill-none'} />
    {/* Clip top */}
    <path d="M9 3H15C15.5523 3 16 3.44772 16 4V5H8V4C8 3.44772 8.44772 3 9 3Z" stroke="currentColor" strokeWidth="1.6" fill="currentColor" fillOpacity="0.25" />
    {/* Candidate avatar silhouette */}
    <circle cx="9" cy="11" r="2" stroke="currentColor" strokeWidth="1.6" />
    <path d="M6 16C6 14.5 7.5 13.8 9 13.8C10.5 13.8 12 14.5 12 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    {/* Verified Check Badge */}
    <circle cx="16" cy="14" r="3.2" stroke="currentColor" strokeWidth="1.6" fill="currentColor" fillOpacity="0.2" />
    <path d="M14.7 14L15.6 14.9L17.5 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   5. STUDENTS — ข้อมูลนักศึกษา (Academic Cap & Scholar Profile)
   ───────────────────────────────────────────────────────────── */
export const IconMenuStudents: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    {/* Mortarboard Academic Cap */}
    <path d="M12 3L21 7.5L12 12L3 7.5L12 3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={active ? 'fill-current/30' : 'fill-none'} />
    <path d="M6.5 9.5V14.5C6.5 14.5 8.5 17 12 17C15.5 17 17.5 14.5 17.5 14.5V9.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M21 7.5V13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="21" cy="13.8" r="0.8" fill="currentColor" />
    {/* Student shoulders */}
    <path d="M4 21C4 18.5 7.5 17.5 12 17.5C16.5 17.5 20 18.5 20 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   6. ATTENDANCE — เช็คชื่อ (Smart Scanner & Time Ledger)
   ───────────────────────────────────────────────────────────── */
export const IconMenuAttendance: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    <rect x="3.5" y="4" width="17" height="17" rx="3" stroke="currentColor" strokeWidth="1.8" className={active ? 'fill-current/15' : 'fill-none'} />
    <path d="M3.5 9H20.5" stroke="currentColor" strokeWidth="1.8" />
    <path d="M8 2.5V5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M16 2.5V5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    {/* Checkmark stamp */}
    <circle cx="12" cy="14.5" r="3.2" stroke="currentColor" strokeWidth="1.6" className={active ? 'fill-current/25' : 'fill-none'} />
    <path d="M10.8 14.5L11.7 15.4L13.5 13.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   7. GRADES — จัดการเกรด (Laurel Honors & Transcript A+)
   ───────────────────────────────────────────────────────────── */
export const IconMenuGrades: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    {/* Medal Crest */}
    <circle cx="12" cy="9" r="5" stroke="currentColor" strokeWidth="1.8" className={active ? 'fill-current/25' : 'fill-none'} />
    <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2 2" />
    {/* Star inside medal */}
    <path d="M12 7.2L12.5 8.2L13.6 8.3L12.7 9.1L13 10.2L12 9.6L11 10.2L11.3 9.1L10.4 8.3L11.5 8.2L12 7.2Z" fill="currentColor" />
    {/* Ribbon Tails */}
    <path d="M8.5 13L6.5 21L10.5 19L12 21L13.5 19L17.5 21L15.5 13" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   8. SCHEDULE — ตารางเรียน (Timetable Matrix & Chrono Clock)
   ───────────────────────────────────────────────────────────── */
export const IconMenuSchedule: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    <rect x="3" y="4" width="18" height="16" rx="3" stroke="currentColor" strokeWidth="1.8" className={active ? 'fill-current/15' : 'fill-none'} />
    <path d="M3 9H21" stroke="currentColor" strokeWidth="1.8" />
    <path d="M8 9V20" stroke="currentColor" strokeWidth="1.6" opacity="0.6" />
    <path d="M14 9V20" stroke="currentColor" strokeWidth="1.6" opacity="0.6" />
    {/* Active class block */}
    <rect x="9.5" y="11" width="3" height="4.5" rx="1" fill="currentColor" fillOpacity={active ? '0.7' : '0.4'} />
    {/* Period tick */}
    <circle cx="5.5" cy="6.5" r="1" fill="currentColor" />
    <circle cx="18.5" cy="6.5" r="1" fill="currentColor" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   9. CALENDAR — ปฏิทินการศึกษา (Academic Year Ring Binder)
   ───────────────────────────────────────────────────────────── */
export const IconMenuCalendar: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    <rect x="3.5" y="4.5" width="17" height="16" rx="3" stroke="currentColor" strokeWidth="1.8" className={active ? 'fill-current/15' : 'fill-none'} />
    <path d="M3.5 9.5H20.5" stroke="currentColor" strokeWidth="1.8" />
    {/* Binder Rings */}
    <path d="M7.5 2.5V5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M12 2.5V5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M16.5 2.5V5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    {/* Event star/pin */}
    <rect x="7" y="12.5" width="3" height="3" rx="0.8" fill="currentColor" opacity="0.5" />
    <rect x="14" y="12.5" width="3" height="3" rx="0.8" fill="currentColor" className={active ? 'fill-current' : 'fill-current/80'} />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   10. SUBJECTS — จัดการวิชา (Curriculum Codex & Knowledge Stack)
   ───────────────────────────────────────────────────────────── */
export const IconMenuSubjects: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    {/* Open Book Wings */}
    <path
      d="M12 7V19C12 19 8.5 17.5 4 17.5V5.5C8.5 5.5 12 7 12 7ZM12 7C12 7 15.5 5.5 20 5.5V17.5C15.5 17.5 12 19 12 19"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      className={active ? 'fill-current/25' : 'fill-none'}
    />
    <path d="M7 9.5H9.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M14.5 9.5H17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    {/* Center Spine */}
    <line x1="12" y1="7" x2="12" y2="19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   11. COMMITTEES — หมวดหมู่คณะกรรมการ (Council Wreath & Governance)
   ───────────────────────────────────────────────────────────── */
export const IconMenuCommittees: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    {/* Council President in Center */}
    <circle cx="12" cy="7" r="2.4" stroke="currentColor" strokeWidth="1.8" className={active ? 'fill-current/30' : 'fill-none'} />
    <path d="M8 15C8 13.2 9.8 12.2 12 12.2C14.2 12.2 16 13.2 16 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    {/* Left Member */}
    <circle cx="5.5" cy="9.5" r="1.8" stroke="currentColor" strokeWidth="1.6" />
    <path d="M2.5 16.5C2.5 15.2 3.8 14.5 5.5 14.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    {/* Right Member */}
    <circle cx="18.5" cy="9.5" r="1.8" stroke="currentColor" strokeWidth="1.6" />
    <path d="M21.5 16.5C21.5 15.2 20.2 14.5 18.5 14.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    {/* Executive Pedestal Line */}
    <path d="M4 19.5H20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   11.5. ACTIVITIES — จัดการกิจกรรมวิทยาลัย (Star Trophy & Celebration)
   ───────────────────────────────────────────────────────────── */
export const IconMenuActivity: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    <path
      d="M12 2L14.8 7.8L21 8.7L16.5 13.1L17.6 19.3L12 16.3L6.4 19.3L7.5 13.1L3 8.7L9.2 7.8L12 2Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={active ? 'fill-current/25' : 'fill-none'}
    />
    <path d="M7 21H17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   12. ROOMS — จัดการห้องเรียน (Smart Hall & Classroom Portal)
   ───────────────────────────────────────────────────────────── */
export const IconMenuRooms: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    {/* Building Outline */}
    <path d="M3 20.5H21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M4.5 20.5V6.5C4.5 5.39543 5.39543 4.5 6.5 4.5H17.5C18.6046 4.5 19.5 5.39543 19.5 6.5V20.5" stroke="currentColor" strokeWidth="1.8" className={active ? 'fill-current/15' : 'fill-none'} />
    {/* Open Classroom Door */}
    <path d="M9 20.5V10.5C9 9.94772 9.44772 9.5 10 9.5H14C14.5523 9.5 15 9.94772 15 10.5V20.5" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="13" cy="15" r="0.9" fill="currentColor" />
    {/* Room Transom Window */}
    <rect x="8" y="6.5" width="8" height="1.8" rx="0.5" fill="currentColor" fillOpacity="0.4" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   13. USER ROLES — จัดการสิทธิ์ (Security Shield & Master Key)
   ───────────────────────────────────────────────────────────── */
export const IconMenuUserRoles: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    <path
      d="M12 3L4 6.5V11.5C4 16.5 7.4 20.2 12 21.5C16.6 20.2 20 16.5 20 11.5V6.5L12 3Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      className={active ? 'fill-current/20' : 'fill-none'}
    />
    {/* Keyhole Insignia */}
    <circle cx="12" cy="11" r="2" stroke="currentColor" strokeWidth="1.6" fill="currentColor" fillOpacity="0.3" />
    <path d="M12 13V16.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   14. HOME — กลับสู่หน้าหลัก (Campus Grand Hall)
   ───────────────────────────────────────────────────────────── */
export const IconMenuHome: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    {/* Classical Pediment Roof */}
    <path d="M3 10L12 3L21 10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    {/* Building Wall & Portal */}
    <path d="M5.5 9.5V19.5C5.5 20.0523 5.94772 20.5 6.5 20.5H17.5C18.0523 20.5 18.5 20.0523 18.5 19.5V9.5" stroke="currentColor" strokeWidth="1.8" className={active ? 'fill-current/15' : 'fill-none'} />
    <path d="M10 20.5V14C10 13.4477 10.4477 13 11 13H13C13.5523 13 14 13.4477 14 14V20.5" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   15. LOGOUT — ออกจากระบบ (Safe Power Exit Portal)
   ───────────────────────────────────────────────────────────── */
export const IconMenuLogout: React.FC<PbacIconProps> = ({ size = 20, className = '', ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
    {...props}
  >
    <path d="M14 4H18C19.1046 4 20 4.89543 20 6V18C20 19.1046 19.1046 20 18 20H14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M10 16L14 12L10 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14 12H4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/* ═════════════════════════════════════════════════════════════
   THE 3 MAIN DASHBOARD STAT CARDS — 100% Transparent, No Colored Boxes
   Bespoke, multi-layer vector luxury line art with pure transparency
   ═════════════════════════════════════════════════════════════ */

/**
 * 1. STAT: นักศึกษาทั้งหมด (Total Students)
 * Custom transparent scholar insignia:
 * Cap + Academic Mortarboard + Diploma Ribbon + Student Silhouette
 */
export const StatStudentIcon: React.FC<{ size?: number; className?: string }> = ({ size = 44, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
  >
    {/* Academic Mortarboard Diamond */}
    <path
      d="M24 8L42 17L24 26L6 17L24 8Z"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinejoin="round"
      fill="currentColor"
      fillOpacity="0.08"
    />
    {/* Cap Under-Band */}
    <path
      d="M13 20.5V29C13 29 16.5 33 24 33C31.5 33 35 29 35 29V20.5"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    {/* Cap Golden Tassel */}
    <path d="M42 17V28" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="42" cy="29.5" r="2" fill="currentColor" />

    {/* Student Scholar Silhouette */}
    <path
      d="M12 42C12 37.5 16.5 35.5 24 35.5C31.5 35.5 36 37.5 36 42"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <circle cx="24" cy="22" r="1.5" fill="currentColor" />
  </svg>
);

/**
 * 2. STAT: อาจารย์และบุคลากร (Teachers & Faculty)
 * Custom transparent educator insignia:
 * Knowledge Torch + Lectern Podium + Presentation Board
 */
export const StatTeacherIcon: React.FC<{ size?: number; className?: string }> = ({ size = 44, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
  >
    {/* Knowledge Torch on top */}
    <path d="M24 5V10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M21 7.5L24 4.5L27 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

    {/* Educator Head */}
    <circle cx="24" cy="17" r="5" stroke="currentColor" strokeWidth="2.4" fill="currentColor" fillOpacity="0.08" />

    {/* Mentor Shoulders */}
    <path
      d="M14 28C14 24 18 22.5 24 22.5C30 22.5 34 24 34 28"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
    />

    {/* Lectern / Teaching Board */}
    <rect
      x="10"
      y="28"
      width="28"
      height="15"
      rx="3"
      stroke="currentColor"
      strokeWidth="2.4"
      fill="currentColor"
      fillOpacity="0.05"
    />
    <path d="M16 33.5H32" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M16 37.5H26" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.7" />
  </svg>
);

/**
 * 3. STAT: หลักสูตรและวิชาการ (Academic Courses & Curriculum)
 * Custom transparent academic syllabus codex insignia:
 * Open Master Textbook + Guiding Star + Chapter Index
 */
export const StatCourseIcon: React.FC<{ size?: number; className?: string }> = ({ size = 44, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-all duration-300 ${className}`}
  >
    {/* Academic Star on Top */}
    <path
      d="M24 4L25.3 7.8L29 8.2L26.2 10.7L27 14.5L24 12.5L21 14.5L21.8 10.7L19 8.2L22.7 7.8L24 4Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      fill="currentColor"
      fillOpacity="0.1"
    />

    {/* Open Master Textbook Codex */}
    <path
      d="M24 14V39C24 39 18 36.5 7 36.5V12C18 12 24 14 24 14ZM24 14C24 14 30 12 41 12V36.5C30 36.5 24 39 24 39"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinejoin="round"
      fill="currentColor"
      fillOpacity="0.06"
    />
    {/* Center Spine */}
    <line x1="24" y1="14" x2="24" y2="39" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />

    {/* Curriculum Lines on Left Page */}
    <path d="M12 18H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.8" />
    <path d="M12 23H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.8" />
    <path d="M12 28H17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.8" />

    {/* Curriculum Lines on Right Page */}
    <path d="M29 18H36" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.8" />
    <path d="M29 23H36" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.8" />
    <path d="M29 28H34" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.8" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   News & Announcement Category Icons — 100% SVG, NO EMOJIS!
   ───────────────────────────────────────────────────────────── */
export const IconCategoryAnnouncement: React.FC<PbacIconProps> = ({ size = 16, className = '', ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={`transition-all duration-200 shrink-0 ${className}`} {...props}>
    <path d="M19 8C19 8 21 8.5 21 11C21 13.5 19 14 19 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M3 11V13C3 13.5523 3.44772 14 4 14H6L11 17V7L6 10H4C3.44772 10 3 10.4477 3 11Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M14 9C15.5 10 15.5 12 14 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M8 14V17.5C8 18.3284 8.67157 19 9.5 19C10.3284 19 11 18.3284 11 17.5V17" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

export const IconCategoryActivity: React.FC<PbacIconProps> = ({ size = 16, className = '', ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={`transition-all duration-200 shrink-0 ${className}`} {...props}>
    <path d="M12 4L22 9L12 14L2 9L12 4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M6 11.5V16C6 16 8 18.5 12 18.5C16 18.5 18 16 18 16V11.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M22 9V15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="22" cy="16" r="1" fill="currentColor" />
  </svg>
);

export const IconCategoryGeneral: React.FC<PbacIconProps> = ({ size = 16, className = '', ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={`transition-all duration-200 shrink-0 ${className}`} {...props}>
    <path d="M4 19.5C4 18.6716 4.67157 18 5.5 18H20V4.5C20 3.67157 19.3284 3 18.5 3H5.5C4.67157 3 4 3.67157 4 4.5V19.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M4 19.5C4 20.3284 4.67157 21 5.5 21H18.5C19.3284 21 20 20.3284 20 19.5V18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M8 7H16M8 11H16M8 14.5H12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const IconCategoryAll: React.FC<PbacIconProps> = ({ size = 16, className = '', ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={`transition-all duration-200 shrink-0 ${className}`} {...props}>
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   Notification Category Icons — 100% SVG, NO EMOJIS!
   ───────────────────────────────────────────────────────────── */
export const IconNotificationClass: React.FC<{ size?: number; className?: string }> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <rect x="2" y="3" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.4" />
    <path d="M2 6.5H14" stroke="currentColor" strokeWidth="1.4" />
    <path d="M5 1.5V3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M11 1.5V3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="8" cy="10" r="1.2" fill="currentColor" />
  </svg>
);

export const IconNotificationGrade: React.FC<{ size?: number; className?: string }> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <circle cx="8" cy="6" r="3.5" stroke="currentColor" strokeWidth="1.4" />
    <path d="M5.5 9.5L4 14.5L7 13.5L8 14.5L9 13.5L12 14.5L10.5 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    <circle cx="8" cy="6" r="1.2" fill="currentColor" />
  </svg>
);

export const IconNotificationAnnouncement: React.FC<{ size?: number; className?: string }> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <path d="M2 7.5V9.5C2 10.3 2.7 11 3.5 11H4.5L8 13.5V3.5L4.5 6H3.5C2.7 6 2 6.7 2 7.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M11 6C11.8 6.8 11.8 8.2 11 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M13 4.5C14.5 6 14.5 9 13 10.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const IconNotificationAttendance: React.FC<{ size?: number; className?: string }> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <rect x="2.5" y="3" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.4" />
    <path d="M2.5 6.5H13.5" stroke="currentColor" strokeWidth="1.3" />
    <path d="M5.5 1.8V3.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M10.5 1.8V3.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M5.5 9.8L7 11.2L10.5 7.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconNotificationSuccess: React.FC<{ size?: number; className?: string }> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.4" />
    <path d="M5.2 8L7.2 10L10.8 6.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconNotificationWarning: React.FC<{ size?: number; className?: string }> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <path d="M8 2L14.5 13.5H1.5L8 2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M8 6.5V9.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="8" cy="11.5" r="0.8" fill="currentColor" />
  </svg>
);

export const IconNotificationInfo: React.FC<{ size?: number; className?: string }> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.4" />
    <path d="M8 5V5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M8 7.5V11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   11. SUPABASE OFFICIAL LOGO & STUDIO ICON — โลโก้ Supabase แท้
   ───────────────────────────────────────────────────────────── */
export interface SupabaseIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  className?: string;
  variant?: 'color' | 'monochrome';
}

export const IconSupabaseLogo: React.FC<SupabaseIconProps> = ({
  size = 24,
  className = '',
  variant = 'color',
  ...props
}) => {
  const gradientId = React.useId ? React.useId() : 'supabase-gradient-auto';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 263"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 transition-transform duration-300 ${className}`}
      {...props}
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="20.862%"
          x2="63.426%"
          y1="20.687%"
          y2="44.071%"
        >
          <stop offset="0%" stopColor="#249361" />
          <stop offset="100%" stopColor="#3ECF8E" />
        </linearGradient>
      </defs>
      {/* Bottom right folded bolt */}
      <path
        fill={variant === 'monochrome' ? 'currentColor' : `url(#${gradientId})`}
        fillOpacity={variant === 'monochrome' ? 0.75 : 1}
        d="M149.602 258.579c-6.718 8.46-20.338 3.824-20.5-6.977l-2.367-157.984h106.229c19.24 0 29.971 22.223 18.007 37.292z"
      />
      {/* Top left primary bolt */}
      <path
        fill={variant === 'monochrome' ? 'currentColor' : '#3ECF8E'}
        d="M106.399 4.37c6.717-8.461 20.338-3.826 20.5 6.976l1.037 157.984H23.037c-19.241 0-29.973-22.223-18.008-37.292z"
      />
    </svg>
  );
};

export const IconMenuSupabase: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <IconSupabaseLogo size={size} className={className} variant="color" {...props} />
);

export const IconMenuDatabase: React.FC<PbacIconProps> = ({ size = 20, className = '', active, ...props }) => (
  <IconSupabaseLogo size={size} className={className} variant="color" {...props} />
);



