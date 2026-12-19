import { supabase } from '@/integrations/supabase/client';

export type ProgramLevel = 'ปวช.' | 'ปวส.';

export type ProgramIconKey =
  | 'wrench'
  | 'cpu'
  | 'laptop'
  | 'heart-pulse'
  | 'book-open'
  | 'graduation-cap';

export type ProgramTheme = 'gold' | 'blue' | 'emerald' | 'purple';

export interface ProgramRecord {
  id: string;
  slug: string;
  name_th: string;
  name_en: string | null;
  levels: ProgramLevel[];
  tagline_th: string | null;
  tagline_en: string | null;
  description_th: string | null;
  description_en: string | null;
  skills_th: string[];
  skills_en: string[];
  careers_th: string[];
  careers_en: string[];
  icon: ProgramIconKey;
  theme: ProgramTheme;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export type ProgramInput = Omit<ProgramRecord, 'id' | 'created_at' | 'updated_at'>;

export const PROGRAM_LEVELS: ProgramLevel[] = ['ปวช.', 'ปวส.'];

export const PROGRAM_ICON_OPTIONS: { value: ProgramIconKey; label: string }[] = [
  { value: 'wrench', label: 'ช่างยนต์ / ประแจ' },
  { value: 'cpu', label: 'อิเล็กทรอนิกส์ / ชิป' },
  { value: 'laptop', label: 'คอมพิวเตอร์ / ดิจิทัล' },
  { value: 'heart-pulse', label: 'สุขภาพ / พยาบาล' },
  { value: 'book-open', label: 'วิชาการ / ทั่วไป' },
  { value: 'graduation-cap', label: 'หลักสูตร / การศึกษา' },
];

export const PROGRAM_THEME_OPTIONS: { value: ProgramTheme; label: string }[] = [
  { value: 'gold', label: 'ทอง (ค่าเริ่มต้น)' },
  { value: 'blue', label: 'น้ำเงิน' },
  { value: 'emerald', label: 'เขียว' },
  { value: 'purple', label: 'ม่วง' },
];

const TABLE = 'programs';

export async function listPrograms(publishedOnly = false): Promise<ProgramRecord[]> {
  let query = supabase
    .from(TABLE)
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (publishedOnly) {
    query = query.eq('is_published', true);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as ProgramRecord[];
}

export async function createProgram(input: ProgramInput): Promise<ProgramRecord> {
  const { data, error } = await supabase.from(TABLE).insert(input).select().single();
  if (error) throw error;
  return data as ProgramRecord;
}

export async function updateProgram(
  id: string,
  input: Partial<ProgramInput>
): Promise<ProgramRecord> {
  const { data, error } = await supabase.from(TABLE).update(input).eq('id', id).select().single();
  if (error) throw error;
  return data as ProgramRecord;
}

export async function deleteProgram(id: string): Promise<void> {
  const { error } = await supabase.from(TABLE).delete().eq('id', id);
  if (error) throw error;
}
