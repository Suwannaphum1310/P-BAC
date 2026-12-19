export interface CampusActivity {
  id: string;
  titleTh: string;
  titleEn: string;
  descTh: string;
  descEn: string;
  tag: string;
  date?: string;
  time?: string;
  location?: string;
  imageUrl?: string;
  images?: string[];
  isPublished?: boolean;
  order?: number;
  createdAt?: string;
  updatedAt?: string;
}

export const INITIAL_ACTIVITIES: CampusActivity[] = [
  {
    id: 'act-wai-kru',
    titleTh: 'พิธีไหว้ครู น้อมจิตวันทาบูชาครู',
    titleEn: 'Annual Wai Kru Ceremony',
    descTh: 'ประเพณีอันศักดิ์สิทธิ์และงดงามที่นักศึกษาทุกแผนกวิชาได้แสดงความกตัญญูกตเวทิตาต่อคณาจารย์ พร้อมการประกวดพานไหว้ครูประเภทสวยงามและความคิดสร้างสรรค์',
    descEn: 'A revered tradition where students show gratitude to faculty members, featuring artistic and innovative flower tray competitions.',
    tag: 'ประเพณีสำคัญ',
    date: 'มิถุนายน 2569',
    location: 'หอประชุมใหญ่ P-BAC',
    isPublished: true,
    order: 1,
  },
  {
    id: 'act-pikul-games',
    titleTh: 'การแข่งขันกีฬาภายใน "พิกุลเกมส์"',
    titleEn: 'Annual Pikul Games Sports Fest',
    descTh: 'สัปดาห์กีฬาเชื่อมความสามัคคี ชิงชัยทั้งฟุตซอล วอลเลย์บอล เซปักตะกร้อ เปตอง กรีฑา และการประกวดกองเชียร์ขบวนพาเหรดสุดอลังการ',
    descEn: 'Intramural sports festival strengthening camaraderie through futsal, volleyball, takraw, track and field, and grand parade cheer competitions.',
    tag: 'กีฬาและสุขภาพ',
    date: 'ธันวาคม 2569',
    location: 'สนามกีฬาและลานกิจกรรมกลางแจ้ง',
    isPublished: true,
    order: 2,
  },
  {
    id: 'act-welcome-freshmen',
    titleTh: 'กิจกรรมรับน้องสร้างสรรค์และสานสัมพันธ์พี่น้อง P-BAC',
    titleEn: 'Constructive New Student Welcoming',
    descTh: 'กิจกรรมต้อนรับน้องใหม่ที่เปี่ยมด้วยความอบอุ่น ปลอดภัย เสริมสร้างมิตรภาพระหว่างรุ่นพี่รุ่นน้อง ไร้ความรุนแรง เน้นกิจกรรมละลายพฤติกรรมและแนะนำการเรียน',
    descEn: 'Warm and positive orientation activities fostering cross-cohort friendship safely and constructively without hazing.',
    tag: 'สายสัมพันธ์',
    date: 'พฤษภาคม 2569',
    location: 'ลานอเนกประสงค์วิทยาลัย',
    isPublished: true,
    order: 3,
  },
  {
    id: 'act-rover-scout',
    titleTh: 'ค่ายลูกเสือวิสามัญและฝึกภาวะผู้นำ',
    titleEn: 'Rover Scout & Leadership Camp',
    descTh: 'การเข้าค่ายฝึกระเบียบวินัย ความเสียสละ การทำงานเป็นทีม และการแก้ปัญหาเฉพาะหน้า เพื่อปลูกฝังจิตสำนึกความเป็นผู้นำและความรับผิดชอบต่อส่วนรวม',
    descEn: 'Camp sessions fostering discipline, altruism, leadership, and crisis management for vocational students.',
    tag: 'พัฒนาทักษะชีวิต',
    date: 'มกราคม 2570',
    location: 'ค่ายลูกเสือจังหวัดขอนแก่น',
    isPublished: true,
    order: 4,
  },
  {
    id: 'act-volunteer',
    titleTh: 'กิจกรรมจิตอาสาและบริการสังคม P-BAC จิตอาสา',
    titleEn: 'Volunteer Service & Community Care',
    descTh: 'โครงการนำทักษะวิชาชีพออกช่วยเหลือชุมชน เช่น ตรวจเช็กเครื่องยนต์ ซ่อมแซมเครื่องใช้ไฟฟ้า และบริการตรวจวัดสุขภาพเบื้องต้นแก่ชาวอำเภอภูเวียง',
    descEn: 'Vocational outreach programs offering free vehicle tune-ups, appliance repairs, and health screening to the Phuwiang community.',
    tag: 'จิตอาสา',
    date: 'ตลอดปีการศึกษา',
    location: 'ชุมชนอำเภอภูเวียงและพื้นที่ใกล้เคียง',
    isPublished: true,
    order: 5,
  },
  {
    id: 'act-innovation-showcase',
    titleTh: 'นิทรรศการวิชาการและโครงงานนวัตกรรม',
    titleEn: 'Academic Project & Innovation Showcase',
    descTh: 'เวทีแสดงผลงานโครงงานสิ่งประดิษฐ์และนวัตกรรมของนักศึกษา ปวช. และ ปวส. ก่อนสำเร็จการศึกษา เชื่อมโยงสู่สถานประกอบการจริง',
    descEn: 'Graduation capstone projects exhibition showcasing inventions and applied tech to prospective industrial employers.',
    tag: 'วิชาการและนวัตกรรม',
    date: 'กุมภาพันธ์ 2570',
    location: 'ห้องนิทรรศการและลานกิจกรรม',
    isPublished: true,
    order: 6,
  },
];

const STORAGE_KEY = 'pbac_campus_activities_v1';
const EVENT_CHANGED = 'pbac_campus_activities_changed';

export function getActivities(): CampusActivity[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.sort((a, b) => (a.order || 0) - (b.order || 0));
      }
    }
  } catch (err) {
    console.error('Error reading activities from storage:', err);
  }
  return [...INITIAL_ACTIVITIES];
}

export function saveActivities(list: CampusActivity[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent(EVENT_CHANGED, { detail: list }));
  } catch (err) {
    console.error('Error saving activities to storage:', err);
  }
}

export function addActivity(activity: Omit<CampusActivity, 'id' | 'createdAt'>): CampusActivity {
  const current = getActivities();
  const newActivity: CampusActivity = {
    ...activity,
    id: `act_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    order: current.length + 1,
    isPublished: activity.isPublished !== false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const nextList = [...current, newActivity];
  saveActivities(nextList);
  return newActivity;
}

export function updateActivity(id: string, updates: Partial<CampusActivity>): CampusActivity | null {
  const current = getActivities();
  let updatedItem: CampusActivity | null = null;

  const nextList = current.map(item => {
    if (item.id === id) {
      updatedItem = {
        ...item,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      return updatedItem;
    }
    return item;
  });

  if (updatedItem) {
    saveActivities(nextList);
  }
  return updatedItem;
}

export function deleteActivity(id: string): boolean {
  const current = getActivities();
  const nextList = current.filter(item => item.id !== id);
  if (nextList.length !== current.length) {
    saveActivities(nextList);
    return true;
  }
  return false;
}

export function resetActivitiesToDefault(): CampusActivity[] {
  saveActivities([...INITIAL_ACTIVITIES]);
  return [...INITIAL_ACTIVITIES];
}

export function onActivitiesChanged(callback: (list: CampusActivity[]) => void): () => void {
  const handler = (e: Event) => {
    const custom = e as CustomEvent<CampusActivity[]>;
    callback(custom.detail || getActivities());
  };
  window.addEventListener(EVENT_CHANGED, handler);
  return () => window.removeEventListener(EVENT_CHANGED, handler);
}
