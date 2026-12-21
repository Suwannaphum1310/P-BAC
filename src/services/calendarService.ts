import { supabase } from '@/integrations/supabase/client';

export interface CalendarEvent {
  id: string;
  title: string;
  start_date: string;
  end_date?: string;
  date_display?: string;
  time?: string;
  location?: string;
  academic_year: number;
  semester: string;
  category: 'registration' | 'enrollment' | 'exam' | 'activity' | 'holiday' | 'classes' | 'general';
  description?: string;
  color?: string;
  is_published: boolean;
  display_order: number;
  created_at?: string;
  updated_at?: string;
}

export const DEFAULT_CALENDAR_EVENTS: Omit<CalendarEvent, 'id'>[] = [
  {
    title: 'เปิดภาคเรียนที่ 2/2569',
    start_date: '2026-11-02',
    end_date: '2026-11-02',
    date_display: '2 พฤศจิกายน 2569',
    time: '08:30น.',
    location: 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต',
    academic_year: 2569,
    semester: 'ภาคเรียนที่ 2',
    category: 'classes',
    description: 'เปิดภาคเรียนที่ 2 เริ่มต้นการเรียนการสอนตามตารางสอน',
    color: '#059669',
    is_published: true,
    display_order: 2
  },
  {
    title: 'กิจกรรมวันสถาปนาและนิทรรศการนวัตกรรม',
    start_date: '2026-11-20',
    end_date: '2026-11-20',
    date_display: '20 พฤศจิกายน 2569',
    time: '09:00 - 15:00',
    location: 'หอประชุมใหญ่ P-BAC',
    academic_year: 2569,
    semester: 'ภาคเรียนที่ 2',
    category: 'activity',
    description: 'กิจกรรมนิทรรศการแสดงผลงานสิ่งประดิษฐ์และนวัตกรรมอาชีวศึกษา',
    color: '#2563eb',
    is_published: true,
    display_order: 4
  },
  {
    title: 'วันลอยกระทง สืบสานประเพณีไทย',
    start_date: '2026-11-24',
    end_date: '2026-11-24',
    date_display: '24 พฤศจิกายน 2569',
    time: '16:30 - 20:30',
    location: 'ริมสระบัวและลานกิจกรรมกลางแจ้ง',
    academic_year: 2569,
    semester: 'ภาคเรียนที่ 2',
    category: 'activity',
    description: 'กิจกรรมประดิษฐ์กระทงจากวัสดุธรรมชาติ การประกวดนางนพมาศ และการแสดงศิลปวัฒนธรรม',
    color: '#7c3aed',
    is_published: true,
    display_order: 5
  },
  {
    title: 'วันเปิดภาคเรียนที่ 1/2569 และปฐมนิเทศนักศึกษาใหม่',
    start_date: '2026-05-18',
    end_date: '2026-05-18',
    date_display: '18 พฤษภาคม 2569',
    time: '08:30น.',
    location: 'หอประชุมใหญ่',
    academic_year: 2569,
    semester: 'ภาคเรียนที่ 1',
    category: 'classes',
    description: 'เริ่มการเรียนการสอนทุกสาขาวิชา และจัดกิจกรรมปฐมนิเทศ ณ หอประชุมใหญ่',
    color: '#059669',
    is_published: true,
    display_order: 6
  },
  {
    title: 'พิธีไหว้ครู ประจำปีการศึกษา 2569',
    start_date: '2026-06-11',
    end_date: '2026-06-11',
    date_display: '11 มิถุนายน 2569',
    time: '09:00น.',
    location: 'หอประชุมใหญ่ P-BAC',
    academic_year: 2569,
    semester: 'ภาคเรียนที่ 1',
    category: 'activity',
    description: 'พิธีมอบตัวเป็นศิษย์และคารวะคณาจารย์ผู้ประสิทธิ์ประสาทวิชา',
    color: '#d97706',
    is_published: true,
    display_order: 7
  },
  {
    title: 'สอบกลางภาคเรียนที่ 1/2569',
    start_date: '2026-07-01',
    end_date: '2026-07-05',
    date_display: '1 - 5 กรกฎาคม 2569',
    time: '09:00 - 16:30',
    location: 'ห้องสอบประจำสาขาวิชา',
    academic_year: 2569,
    semester: 'ภาคเรียนที่ 1',
    category: 'exam',
    description: 'การวัดผลประเมินผลกลางภาคเรียนที่ 1 ทุกระดับชั้น',
    color: '#dc2626',
    is_published: true,
    display_order: 8
  },
  {
    title: 'สอบปลายภาคเรียนที่ 1/2569 และปิดภาคเรียน',
    start_date: '2026-09-15',
    end_date: '2026-09-20',
    date_display: '15 - 20 กันยายน 2569',
    time: '09:00 - 16:30',
    location: 'ห้องสอบประจำสาขาวิชา',
    academic_year: 2569,
    semester: 'ภาคเรียนที่ 1',
    category: 'exam',
    description: 'สิ้นสุดการเรียนการสอนและประเมินผลสัมฤทธิ์ปลายภาคเรียน',
    color: '#dc2626',
    is_published: true,
    display_order: 9
  },
  {
    title: 'ลงทะเบียนเรียนภาคเรียนที่ 2/2569',
    start_date: '2026-10-15',
    end_date: '2026-10-30',
    date_display: '15 - 30 ตุลาคม 2569',
    time: 'ตลอด 24 ชั่วโมง',
    location: 'ระบบสารสนเทศนักศึกษาออนไลน์',
    academic_year: 2569,
    semester: 'ภาคเรียนที่ 2',
    category: 'enrollment',
    description: 'เปิดระบบลงทะเบียนเรียนและชำระค่าธรรมเนียมการศึกษาออนไลน์',
    color: '#7c3aed',
    is_published: true,
    display_order: 10
  },
  {
    title: 'สัปดาห์กิจกรรมกีฬาภายใน (พิกุลเกมส์)',
    start_date: '2026-12-14',
    end_date: '2026-12-18',
    date_display: '14 - 18 ธันวาคม 2569',
    time: '08:30 - 17:00',
    location: 'สนามกีฬา P-BAC',
    academic_year: 2569,
    semester: 'ภาคเรียนที่ 2',
    category: 'activity',
    description: 'การแข่งขันกีฬาเพื่อเชื่อมความสัมพันธ์ระหว่างนักศึกษาและบุคลากร',
    color: '#2563eb',
    is_published: true,
    display_order: 11
  },
  {
    title: 'สอบปลายภาคเรียนที่ 2/2569 และปัจฉิมนิเทศผู้สำเร็จการศึกษา',
    start_date: '2027-02-22',
    end_date: '2027-02-27',
    date_display: '22 - 27 กุมภาพันธ์ 2570',
    time: '09:00 - 16:30',
    location: 'หอประชุมใหญ่และห้องสอบ',
    academic_year: 2569,
    semester: 'ภาคเรียนที่ 2',
    category: 'exam',
    description: 'สอบปลายภาคเรียนและจัดกิจกรรมปัจฉิมนิเทศแนะนำการศึกษาต่อและการประกอบอาชีพ',
    color: '#dc2626',
    is_published: true,
    display_order: 12
  }
];

const STORAGE_KEY = 'pbac_academic_calendar_v1';

export const calendarService = {
  /**
   * Returns calendar events, filtering out legacy demo/test entries that may
   * still exist in an older localStorage cache on this device.
   */
  async getEvents(): Promise<CalendarEvent[]> {
    const events = await this.fetchEvents();
    const cleaned = events.filter((event) => !/^ทดสอบ/.test(event.title || ''));
    if (cleaned.length !== events.length) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
      } catch {
        // Ignore storage failures; the filtered result is still returned.
      }
    }
    return cleaned;
  },

  /**
   * Fetches all calendar events from Supabase Cloud (dedicated table or news:ปฏิทินการศึกษา)
   * with automatic fallback to localStorage.
   */
  async fetchEvents(): Promise<CalendarEvent[]> {
    try {
      // 1. Try dedicated academic_calendar table first
      const { data: dedicatedData, error: dedicatedErr } = await (supabase.from as any)('academic_calendar')
        .select('*')
        .order('display_order', { ascending: true });

      if (!dedicatedErr && dedicatedData && dedicatedData.length > 0) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(dedicatedData));
        return dedicatedData;
      }

      // 2. Try Supabase news table (where category = 'ปฏิทินการศึกษา')
      const { data: newsData, error: newsErr } = await supabase
        .from('news')
        .select('id, title, content, is_published, created_at, updated_at')
        .eq('category', 'ปฏิทินการศึกษา')
        .order('created_at', { ascending: false });

      if (!newsErr && newsData && newsData.length > 0) {
        const parsed: CalendarEvent[] = newsData.map((item) => {
          let extra: any = {};
          try {
            extra = typeof item.content === 'string' ? JSON.parse(item.content) : (item.content || {});
          } catch {
            extra = {};
          }
          return {
            id: item.id,
            title: item.title,
            start_date: extra.start_date || '',
            end_date: extra.end_date || '',
            date_display: extra.date_display || '',
            time: extra.time || '',
            location: extra.location || '',
            academic_year: Number(extra.academic_year) || 2569,
            semester: extra.semester || 'ภาคเรียนที่ 1',
            category: (extra.category || 'general') as CalendarEvent['category'],
            description: extra.description || '',
            color: extra.color || '#8b0000',
            is_published: item.is_published ?? true,
            display_order: Number(extra.display_order ?? 0),
            created_at: item.created_at,
            updated_at: item.updated_at,
          };
        });

        parsed.sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        return parsed;
      }

      // 3. Fallback to localStorage
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
        }
      }

      // 4. Fallback to defaults
      const initialized: CalendarEvent[] = DEFAULT_CALENDAR_EVENTS.map((e, idx) => ({
        ...e,
        id: `cal_default_${idx + 1}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialized));
      return initialized;
    } catch (err) {
      console.warn('Failed to get calendar events from cloud, using offline cache:', err);
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        } catch {}
      }
      return DEFAULT_CALENDAR_EVENTS.map((e, idx) => ({
        ...e,
        id: `cal_default_${idx + 1}`
      }));
    }
  },

  /**
   * Creates or updates a calendar event in Supabase and local cache
   */
  async saveEvent(event: Partial<CalendarEvent>): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      let targetId = event.id;

      // 1. Try saving to dedicated table first
      if (targetId) {
        const { error: updateErr } = await (supabase.from as any)('academic_calendar')
          .update({
            title: event.title,
            start_date: event.start_date || null,
            end_date: event.end_date || null,
            date_display: event.date_display,
            academic_year: event.academic_year,
            semester: event.semester,
            category: event.category,
            description: event.description || null,
            color: event.color || '#8b0000',
            display_order: event.display_order ?? 0,
            is_published: event.is_published ?? true,
            updated_at: new Date().toISOString()
          })
          .eq('id', targetId);

        if (updateErr) {
          // Fallback to news table
          const contentJson = JSON.stringify({
            start_date: event.start_date || '',
            end_date: event.end_date || '',
            date_display: event.date_display || '',
            time: event.time || '',
            location: event.location || '',
            academic_year: event.academic_year || 2569,
            semester: event.semester || 'ภาคเรียนที่ 1',
            category: event.category || 'general',
            description: event.description || '',
            color: event.color || '#8b0000',
            display_order: event.display_order ?? 0,
          });

          await supabase.from('news').update({
            title: event.title,
            content: contentJson,
            is_published: event.is_published ?? true,
            updated_at: new Date().toISOString()
          }).eq('id', targetId);
        }
      } else {
        // Insert new
        const { data: insertData, error: insertErr } = await (supabase.from as any)('academic_calendar')
          .insert([{
            title: event.title || 'กำหนดการใหม่',
            start_date: event.start_date || null,
            end_date: event.end_date || null,
            date_display: event.date_display || '',
            academic_year: event.academic_year || 2569,
            semester: event.semester || 'ภาคเรียนที่ 1',
            category: event.category || 'general',
            description: event.description || null,
            color: event.color || '#8b0000',
            display_order: event.display_order ?? 0,
            is_published: event.is_published ?? true,
          }])
          .select('id')
          .single();

        if (insertErr || !insertData) {
          // Fallback to news table
          const contentJson = JSON.stringify({
            start_date: event.start_date || '',
            end_date: event.end_date || '',
            date_display: event.date_display || '',
            time: event.time || '',
            location: event.location || '',
            academic_year: event.academic_year || 2569,
            semester: event.semester || 'ภาคเรียนที่ 1',
            category: event.category || 'general',
            description: event.description || '',
            color: event.color || '#8b0000',
            display_order: event.display_order ?? 0,
          });

          const { data: newsInsertData } = await supabase.from('news').insert([{
            title: event.title || 'กำหนดการใหม่',
            content: contentJson,
            category: 'ปฏิทินการศึกษา',
            is_published: event.is_published ?? true,
          }]).select('id').single();

          targetId = newsInsertData?.id || `cal_${Date.now()}`;
        } else {
          targetId = insertData.id;
        }
      }

      // Update local storage
      const events = await this.getEvents();
      const existingIdx = events.findIndex(e => e.id === targetId);
      const updatedEvent: CalendarEvent = {
        title: event.title || 'กำหนดการใหม่',
        start_date: event.start_date || '',
        end_date: event.end_date || '',
        date_display: event.date_display || '',
        time: event.time || '',
        location: event.location || '',
        academic_year: event.academic_year || 2569,
        semester: event.semester || 'ภาคเรียนที่ 1',
        category: (event.category || 'general') as CalendarEvent['category'],
        description: event.description || '',
        color: event.color || '#8b0000',
        display_order: event.display_order ?? 0,
        is_published: event.is_published ?? true,
        id: targetId!,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      if (existingIdx >= 0) {
        events[existingIdx] = { ...events[existingIdx], ...updatedEvent };
      } else {
        events.push(updatedEvent);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events));

      return { success: true, id: targetId };
    } catch (err: any) {
      console.error('Error saving calendar event:', err);
      return { success: false, error: err.message || 'บันทึกไม่สำเร็จ' };
    }
  },

  /**
   * Deletes a calendar event from Supabase and local cache
   */
  async deleteEvent(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Try dedicated table
      const { error: dedicatedErr } = await (supabase.from as any)('academic_calendar').delete().eq('id', id);
      if (dedicatedErr) {
        // Fallback to news table
        await supabase.from('news').delete().eq('id', id);
      }

      // Update local storage
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          const events: CalendarEvent[] = JSON.parse(stored);
          const filtered = events.filter(e => e.id !== id);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
        } catch {}
      }

      return { success: true };
    } catch (err: any) {
      console.error('Error deleting calendar event:', err);
      return { success: false, error: err.message || 'ลบไม่สำเร็จ' };
    }
  }
};
