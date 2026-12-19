import { supabase } from '@/integrations/supabase/client';

/**
 * Bucket สำหรับเอกสารส่วนบุคคลของผู้สมัคร (บัตรประชาชน, ทะเบียนบ้าน, ฯลฯ)
 * เป็น bucket แบบ private — อ่านได้เฉพาะเจ้าหน้าที่ที่ล็อกอินแล้วผ่าน signed URL
 *
 * หมายเหตุ: bucket `applications` เดิมเป็น bucket สาธารณะที่ใช้เก็บทั้งไฟล์มีเดีย
 * และเอกสารส่วนบุคคล ระบบนี้จึงแยกไฟล์ PII ออกมาเก็บที่ bucket นี้แทน
 */
export const APPLICATION_FILES_BUCKET = 'application-documents';

export const APPLICATION_FILE_FIELDS = [
  'photo_url',
  'id_card_file_url',
  'house_reg_file_url',
  'transcript_file_url',
  'medical_cert_file_url',
  'parent_id_file_url',
] as const;

type ApplicationFileField = (typeof APPLICATION_FILE_FIELDS)[number];
type FileRow = Partial<Record<ApplicationFileField, string | null | undefined>>;

/** แปลงค่าในฐานข้อมูล (path หรือ URL เดิม) ให้เป็น object path ภายใน bucket */
export function toApplicationStoragePath(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^https?:\/\//i.test(trimmed)) return trimmed;

  const match = trimmed.match(
    /\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/]+)\/([^?#]+)/i
  );
  if (!match) return null;

  const [, bucket, path] = match;
  if (bucket !== APPLICATION_FILES_BUCKET) return null;
  return decodeURIComponent(path);
}

/**
 * สร้าง signed URL ชั่วคราวสำหรับฟิลด์ไฟล์ทั้งหมดในใบสมัคร
 * ใช้ก่อนแสดงผลในหน้าแอดมิน เพื่อไม่ให้ URL ถาวรหลุดออกไป
 */
export async function resolveApplicationFileUrls<T extends FileRow>(
  row: T,
  expiresInSeconds = 3600
): Promise<T> {
  const patch: Partial<Record<ApplicationFileField, string | null>> = {};

  await Promise.all(
    APPLICATION_FILE_FIELDS.map(async (field) => {
      const path = toApplicationStoragePath(row[field]);
      if (!path) return;
      const { data, error } = await supabase.storage
        .from(APPLICATION_FILES_BUCKET)
        .createSignedUrl(path, expiresInSeconds);
      if (!error && data?.signedUrl) {
        patch[field] = data.signedUrl;
      }
    })
  );

  return { ...row, ...patch };
}

/** แปลง signed/public URL กลับเป็น object path ก่อนบันทึกลงฐานข้อมูลหรือถังขยะ */
export function stripApplicationFileUrls<T extends FileRow>(row: T): T {
  const patch: Partial<Record<ApplicationFileField, string | null>> = {};

  for (const field of APPLICATION_FILE_FIELDS) {
    const value = row[field];
    if (typeof value !== 'string') continue;
    const path = toApplicationStoragePath(value);
    // เก็บค่าที่แปลงกลับไม่ได้ (เช่น URL ของ bucket เก่า) ไว้ตามเดิม ไม่ลบทิ้ง
    if (path !== null) patch[field] = path;
  }

  return { ...row, ...patch };
}
