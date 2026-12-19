import React from 'react';
import {
  IconCategoryAnnouncement,
  IconCategoryActivity,
  IconCategoryGeneral,
  PbacIconProps,
} from '@/components/icons/PbacIcons';

/**
 * Category Management & Parsing Utilities for P-BAC News System
 * Supported Main Categories:
 * 1. ทั้งหมด (All news)
 * 2. ข่าวประชาสัมพันธ์ (Public Relations & Official Announcements)
 * 3. ข่าวกิจกรรมวิทยาลัย (College Events & Student Activities)
 * 4. ข่าวสารทั่วไป (General News & Updates)
 */

export const MAIN_CATEGORIES = [
  'ข่าวประชาสัมพันธ์',
  'ข่าวกิจกรรมวิทยาลัย',
  'ข่าวสารทั่วไป',
] as const;

export type MainCategoryType = typeof MAIN_CATEGORIES[number];

export interface ParsedCategory {
  mainCategory: MainCategoryType;
  subCategory?: string;
  raw: string;
  isPinned: boolean;
}

export const CATEGORY_DISPLAY_META: Record<MainCategoryType, {
  emoji: string;
  icon: React.ComponentType<PbacIconProps>;
  shortLabel: string;
  description: string;
  solidBadgeClass: string;
  activeButtonClass: string;
  outlineBadgeClass: string;
  countPillClass: string;
  textAccentClass: string;
}> = {
  'ข่าวประชาสัมพันธ์': {
    emoji: '',
    icon: IconCategoryAnnouncement,
    shortLabel: 'ประชาสัมพันธ์',
    description: 'ข่าวสารทางการ สมัครเรียน ทุน ระเบียบการ',
    solidBadgeClass: 'bg-[#8b0000] text-white',
    activeButtonClass: 'bg-[#8b0000] text-white border-[#8b0000] shadow-md ring-2 ring-[#8b0000]/20',
    outlineBadgeClass: 'bg-[#8b0000]/15 text-[#F29F24] dark:bg-[#8b0000]/15 dark:text-[#FFD166] border border-[#8b0000]/25',
    countPillClass: 'bg-[#8b0000]/15 dark:bg-[#8b0000]/20 text-[#F29F24] dark:text-[#FFD166]',
    textAccentClass: 'text-[#F29F24] dark:text-[#FFD166]',
  },
  'ข่าวกิจกรรมวิทยาลัย': {
    emoji: '',
    icon: IconCategoryActivity,
    shortLabel: 'กิจกรรมวิทยาลัย',
    description: 'กิจกรรมนักศึกษา แข่งขันทักษะ ประเพณี สานสัมพันธ์',
    solidBadgeClass: 'bg-indigo-700 text-white',
    activeButtonClass: 'bg-indigo-700 text-white border-indigo-700 shadow-md ring-2 ring-indigo-500/20',
    outlineBadgeClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-500/25',
    countPillClass: 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300',
    textAccentClass: 'text-indigo-600 dark:text-indigo-400',
  },
  'ข่าวสารทั่วไป': {
    emoji: '',
    icon: IconCategoryGeneral,
    shortLabel: 'ข่าวสารทั่วไป',
    description: 'ข่าวสารทั่วไป สาระน่ารู้ บทความ เรื่องเล่า',
    solidBadgeClass: 'bg-emerald-700 text-white',
    activeButtonClass: 'bg-emerald-700 text-white border-emerald-700 shadow-md ring-2 ring-emerald-500/20',
    outlineBadgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-500/25',
    countPillClass: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300',
    textAccentClass: 'text-emerald-600 dark:text-emerald-400',
  },
};

export const getCategoryDisplayMeta = (mainCategory: MainCategoryType) =>
  CATEGORY_DISPLAY_META[mainCategory] || CATEGORY_DISPLAY_META['ข่าวประชาสัมพันธ์'];

export const PRESET_SUBCATEGORIES: Record<MainCategoryType, string[]> = {
  'ข่าวประชาสัมพันธ์': [
    'ประกาศวิทยาลัย',
    'ปฏิทินกิจกรรม',
    'รับสมัครนักศึกษา',
    'ทุนการศึกษาและ กยศ.',
    'วิชาการและหลักสูตร',
    'Facebook ทางการ',
    'ข่าวทั่วไป'
  ],
  'ข่าวกิจกรรมวิทยาลัย': [
    'ปฏิทินกิจกรรม',
    'กิจกรรมและพิธีการ',
    'พิธีการและประเพณี',
    'โครงการฝึกทักษะวิชาชีพ',
    'กีฬาและสุขภาพ',
    'นิทรรศการและผลงาน',
    'จิตอาสาและสังคม',
    'บรรยากาศการเรียนการสอน'
  ],
  'ข่าวสารทั่วไป': [
    'ข่าวทั่วไป',
    'สาระน่ารู้',
    'เทคโนโลยีและการเรียนรู้',
    'เกร็ดความรู้และบทความ',
    'เรื่องเล่าชาว P-BAC'
  ]
};

/**
 * Parses a raw category string from DB into structured Main Category, Subcategory, and Pin status
 */
export const parseNewsCategory = (
  categoryStr: string | null | undefined, 
  title?: string, 
  content?: string
): ParsedCategory => {
  const raw = (categoryStr || '').trim();
  const isPinned = raw.includes('📌') || raw.startsWith('ปักหมุด');
  const cleanRaw = raw.replace('📌', '').replace('ปักหมุด', '').trim();

  // If already structured with dot/separator: "ข่าวประชาสัมพันธ์ • รับสมัครนักศึกษา"
  if (cleanRaw.includes('•') || cleanRaw.includes(' - ') || cleanRaw.includes('|')) {
    const parts = cleanRaw.split(/[•|]| - /).map(p => p.trim()).filter(Boolean);
    const firstPart = parts[0] || '';
    const secondPart = parts.slice(1).join(' • ');

    if (firstPart.includes('กิจกรรม')) {
      return {
        mainCategory: 'ข่าวกิจกรรมวิทยาลัย',
        subCategory: secondPart || undefined,
        raw,
        isPinned
      };
    } else if (firstPart.includes('ทั่วไป')) {
      return {
        mainCategory: 'ข่าวสารทั่วไป',
        subCategory: secondPart || undefined,
        raw,
        isPinned
      };
    } else {
      return {
        mainCategory: 'ข่าวประชาสัมพันธ์',
        subCategory: secondPart || undefined,
        raw,
        isPinned
      };
    }
  }

  // Exact main category matches without subcategory
  if (cleanRaw === 'ข่าวกิจกรรมวิทยาลัย') {
    return { mainCategory: 'ข่าวกิจกรรมวิทยาลัย', raw, isPinned };
  }
  if (cleanRaw === 'ข่าวสารทั่วไป' || cleanRaw === 'ข่าวทั่วไป' || cleanRaw === 'ทั่วไป') {
    return { mainCategory: 'ข่าวสารทั่วไป', raw, isPinned };
  }
  if (cleanRaw === 'ข่าวประชาสัมพันธ์') {
    return { mainCategory: 'ข่าวประชาสัมพันธ์', raw, isPinned };
  }

  // Keywords heuristics for existing/legacy posts
  const text = `${cleanRaw} ${title || ''} ${content || ''}`.toLowerCase();
  const isActivity = 
    cleanRaw.includes('กิจกรรม') || 
    cleanRaw.includes('พิธี') ||
    text.includes('พิธีไหว้ครู') || 
    text.includes('ถวายพระพร') || 
    text.includes('กิจกรรม') || 
    text.includes('พิกุลเกมส์') || 
    text.includes('กีฬา') || 
    text.includes('โครงการฝึกทักษะ') || 
    text.includes('การประชุมเชิงปฏิบัติการ') ||
    text.includes('บรรยากาศการเรียน') ||
    text.includes('น้อมจิตวันทา');

  if (isActivity) {
    let sub = cleanRaw && cleanRaw !== 'Facebook' ? cleanRaw : undefined;
    if (!sub || sub === 'ข่าวกิจกรรมวิทยาลัย') {
      if (text.includes('ปฏิทิน') || text.includes('กำหนดการกิจกรรม')) sub = 'ปฏิทินกิจกรรม';
      else if (text.includes('พิธี') || text.includes('ไหว้ครู') || text.includes('ถวายพระพร')) sub = 'พิธีการและประเพณี';
      else if (text.includes('โครงการ') || text.includes('ทักษะ')) sub = 'โครงการฝึกทักษะวิชาชีพ';
      else if (text.includes('กีฬา')) sub = 'กีฬาและสุขภาพ';
      else if (text.includes('บรรยากาศการเรียน')) sub = 'บรรยากาศการเรียนการสอน';
      else sub = 'กิจกรรมและสานสัมพันธ์';
    }
    return {
      mainCategory: 'ข่าวกิจกรรมวิทยาลัย',
      subCategory: sub,
      raw,
      isPinned
    };
  }

  // Default to Public Relations
  let prSub = cleanRaw && cleanRaw !== 'Facebook' ? cleanRaw : undefined;
  if (!prSub || prSub === 'ข่าวประชาสัมพันธ์') {
    if (text.includes('รับสมัคร') || text.includes('โควตา')) prSub = 'รับสมัครนักศึกษา';
    else if (text.includes('ปิยมหาราช') || text.includes('สวรรคต') || text.includes('ประกาศ')) prSub = 'ประกาศทางการ';
    else if (text.includes('ประชุม') || text.includes('หลักสูตร')) prSub = 'วิชาการและหลักสูตร';
    else if (cleanRaw === 'Facebook') prSub = 'Facebook ทางการ';
    else prSub = cleanRaw || 'ข่าวทั่วไป';
  }

  return {
    mainCategory: 'ข่าวประชาสัมพันธ์',
    subCategory: prSub,
    raw,
    isPinned
  };
};

/**
 * Formats Main Category, Subcategory, and Pin status into a standard string to save in DB
 */
export const formatCategoryString = (
  main: string, 
  sub?: string, 
  isPinned = false
): string => {
  const pinPrefix = isPinned ? 'ปักหมุด ' : '';
  const trimmedMain = (main || 'ข่าวประชาสัมพันธ์').trim();
  const trimmedSub = (sub || '').trim();

  if (!trimmedSub || trimmedSub === trimmedMain) {
    return `${pinPrefix}${trimmedMain}`;
  }
  return `${pinPrefix}${trimmedMain} • ${trimmedSub}`;
};

