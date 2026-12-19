import { supabase } from '@/integrations/supabase/client';
import type { Database, Json } from '@/integrations/supabase/types';
import {
    resolveApplicationFileUrls,
    stripApplicationFileUrls,
} from '@/services/applicationFileService';

type ApplicationRow = Database['public']['Tables']['applications']['Row'];

/** ใบสมัครที่แสดงในหน้าแอดมินอาจมีฟิลด์เสริม student_id_ref ที่ไม่ได้อยู่ในตารางจริง */
export type TrashedApplication = ApplicationRow & { student_id_ref?: string | null };

export interface ApplicationTrashItem {
    id: string;
    application_id: string;
    data: ApplicationRow;
    deleted_at: string;
    deleted_by: string | null;
    deletion_reason: string | null;
}

const TABLE = 'application_trash';

const MISSING_TABLE_MESSAGE =
    'ยังไม่ได้สร้างตารางถังขยะใบสมัคร (application_trash) กรุณารันไฟล์ supabase/migrations/20261202_create_application_trash.sql ใน Supabase SQL Editor ก่อนใช้งาน';

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
    if (!error) return false;
    const message = error.message || '';
    return (
        error.code === '42P01' ||
        error.code === 'PGRST205' ||
        /application_trash.*(does not exist|schema cache)/i.test(message)
    );
}

function toFriendlyError(error: { code?: string; message?: string } | null): Error {
    if (isMissingTableError(error)) return new Error(MISSING_TABLE_MESSAGE);
    return new Error(error?.message || 'เกิดข้อผิดพลาดกับถังขยะใบสมัคร');
}

/** ตัดฟิลด์ที่ไม่ได้อยู่ในตาราง applications ออกก่อนบันทึก/กู้คืน */
function toApplicationRow(app: TrashedApplication): ApplicationRow {
    const { student_id_ref, ...row } = app as TrashedApplication & Record<string, unknown>;
    void student_id_ref;
    return row as unknown as ApplicationRow;
}

export async function fetchApplicationTrash(): Promise<ApplicationTrashItem[]> {
    const { data, error } = await supabase
        .from(TABLE)
        .select('*')
        .order('deleted_at', { ascending: false });

    if (error) throw toFriendlyError(error);

    return Promise.all(
        (data || []).map(async (item) => ({
            ...item,
            data: await resolveApplicationFileUrls(item.data as unknown as ApplicationRow),
        }))
    );
}

export async function getApplicationTrashCount(): Promise<number> {
    const { count, error } = await supabase
        .from(TABLE)
        .select('id', { count: 'exact', head: true });

    // ป้ายจำนวนไม่ควรทำให้หน้าใบสมัครพัง หากยังไม่ได้รัน migration
    if (error) return 0;
    return count || 0;
}

/**
 * ย้ายใบสมัครไปถังขยะ:
 * 1) บันทึก snapshot ลง application_trash
 * 2) ลบแถวออกจาก applications
 * ถ้าขั้นตอนใดล้มเหลว จะไม่ทิ้งข้อมูลไว้ครึ่งทาง
 */
export async function moveApplicationToTrash(
    app: TrashedApplication,
    deletedBy?: string | null,
    reason?: string | null
): Promise<void> {
    // เก็บเฉพาะ object path ไม่เก็บ signed URL ที่หมดอายุลงในถังขยะ
    const snapshot = toApplicationRow(stripApplicationFileUrls(app));

    const { data: inserted, error: insertError } = await supabase
        .from(TABLE)
        .insert({
            application_id: app.id,
            data: snapshot as unknown as Json,
            deleted_by: deletedBy?.trim() || null,
            deletion_reason: reason?.trim() || null,
        })
        .select('id')
        .single();

    if (insertError) throw toFriendlyError(insertError);

    const { data: deleted, error: deleteError } = await supabase
        .from('applications')
        .delete()
        .eq('id', app.id)
        .select('id');

    if (deleteError) {
        await supabase.from(TABLE).delete().eq('id', inserted.id);
        throw new Error(`ย้ายใบสมัครไปถังขยะไม่สำเร็จ: ${deleteError.message}`);
    }

    if (!deleted || deleted.length === 0) {
        await supabase.from(TABLE).delete().eq('id', inserted.id);
        throw new Error('ไม่พบใบสมัครในระบบ (อาจถูกลบไปแล้ว)');
    }
}

/** กู้คืนใบสมัครจากถังขยะกลับเข้าตาราง applications ด้วย id เดิม */
export async function restoreApplicationFromTrash(trashId: string): Promise<void> {
    const { data: trashRow, error } = await supabase
        .from(TABLE)
        .select('*')
        .eq('id', trashId)
        .maybeSingle();

    if (error) throw toFriendlyError(error);
    if (!trashRow) throw new Error('ไม่พบประวัติใบสมัครในถังขยะ');

    const row = stripApplicationFileUrls(
        trashRow.data as unknown as TrashedApplication
    );
    const insertPayload = toApplicationRow(row) as unknown as Database['public']['Tables']['applications']['Insert'];
    const { error: insertError } = await supabase
        .from('applications')
        .insert(insertPayload);

    if (insertError) {
        if (insertError.code === '23505') {
            throw new Error('ไม่สามารถกู้คืนได้ เพราะมีใบสมัครรหัสเดียวกันอยู่ในระบบแล้ว');
        }
        throw new Error(`กู้คืนใบสมัครไม่สำเร็จ: ${insertError.message}`);
    }

    const { error: deleteError } = await supabase.from(TABLE).delete().eq('id', trashId);
    if (deleteError) {
        throw new Error('กู้คืนใบสมัครสำเร็จ แต่ลบรายการในถังขยะไม่สำเร็จ กรุณาลบรายการซ้ำด้วยตนเอง');
    }
}

/** ลบรายการในถังขยะอย่างถาวร (ไม่สามารถกู้คืนได้) */
export async function deleteApplicationTrashItemPermanently(trashId: string): Promise<void> {
    const { error } = await supabase.from(TABLE).delete().eq('id', trashId);
    if (error) throw toFriendlyError(error);
}

/** ล้างถังขยะทั้งหมดอย่างถาวร */
export async function clearApplicationTrash(): Promise<void> {
    const { error } = await supabase
        .from(TABLE)
        .delete()
        .gte('deleted_at', '1970-01-01T00:00:00.000Z');

    if (error) throw toFriendlyError(error);
}
