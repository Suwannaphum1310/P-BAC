import { supabase } from '@/integrations/supabase/client';

export type NotificationType = 'info' | 'success' | 'warning' | 'class' | 'grade' | 'announcement' | 'attendance';

interface CreateNotificationParams {
    userId: string;
    title: string;
    message: string;
    type: NotificationType;
    link?: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Create a notification for a single user
 */
export async function createNotification({
    userId,
    title,
    message,
    type,
    link,
}: CreateNotificationParams): Promise<boolean> {
    if (!UUID_REGEX.test(userId)) return false;

    try {
        const { error } = await supabase
            .from('notifications')
            .insert({
                user_id: userId,
                title,
                message,
                type,
                link: link || null,
            });

        if (error) {
            console.error('Error creating notification:', error);
            return false;
        }
        return true;
    } catch (error) {
        console.error('Error:', error);
        return false;
    }
}

/**
 * Create notifications for multiple users
 */
export async function createNotificationForUsers(
    userIds: string[],
    title: string,
    message: string,
    type: NotificationType,
    link?: string
): Promise<boolean> {
    const validIds = [...new Set(userIds)].filter((id) => UUID_REGEX.test(id));
    if (validIds.length === 0) return true;

    try {
        const notifications = validIds.map(userId => ({
            user_id: userId,
            title,
            message,
            type,
            link: link || null,
        }));

        const { error } = await supabase
            .from('notifications')
            .insert(notifications);

        if (error) {
            console.error('Error creating notifications:', error);
            return false;
        }
        return true;
    } catch (error) {
        console.error('Error:', error);
        return false;
    }
}

/**
 * Create notification for all users with a specific role.
 * Uses the notify_role RPC so the browser never reads user_roles directly.
 */
export async function notifyAllStudents(
    title: string,
    message: string,
    type: NotificationType = 'announcement',
    link?: string
): Promise<boolean> {
    return notifyRole('student', title, message, type, link);
}

async function notifyRole(
    role: 'admin' | 'teacher' | 'student',
    title: string,
    message: string,
    type: NotificationType,
    link?: string
): Promise<boolean> {
    try {
        const { error } = await supabase.rpc('notify_role', {
            _role: role,
            _title: title,
            _message: message,
            _type: type,
            _link: link ?? null,
        });

        if (error) {
            console.error(`Error notifying ${role}:`, error);
            return false;
        }
        return true;
    } catch (error) {
        console.error('Error:', error);
        return false;
    }
}

/**
 * Create notification for all admins
 */
export async function notifyAllAdmins(
    title: string,
    message: string,
    type: NotificationType = 'info',
    link?: string
): Promise<boolean> {
    return notifyRole('admin', title, message, type, link);
}

/**
 * Create notification for all teachers
 */
export async function notifyAllTeachers(
    title: string,
    message: string,
    type: NotificationType = 'info',
    link?: string
): Promise<boolean> {
    return notifyRole('teacher', title, message, type, link);
}

// ================== Specific Event Notifications ==================

/**
 * Notify when new news/announcement is published
 */
export async function notifyNewAnnouncement(
    newsTitle: string,
    newsId?: string
): Promise<void> {
    const title = 'ประกาศใหม่';
    const message = newsTitle;
    const link = newsId ? `/news` : '/news';

    // Notify all students and teachers
    await Promise.all([
        notifyAllStudents(title, message, 'announcement', link),
        notifyAllTeachers(title, message, 'announcement', link),
    ]);
}

/**
 * Notify student when attendance is marked
 */
export async function notifyAttendanceMarked(
    studentUserId: string,
    subjectName: string,
    status: 'present' | 'late' | 'absent'
): Promise<void> {
    const statusText = {
        present: 'เช็คชื่อสำเร็จ',
        late: 'มาสาย',
        absent: 'ขาดเรียน',
    };

    const title = statusText[status];
    const message = `วิชา${subjectName}`;

    await createNotification({
        userId: studentUserId,
        title,
        message,
        type: 'attendance',
        link: '/student/attendance',
    });
}

/**
 * Notify student when grades are published
 */
export async function notifyGradePublished(
    studentUserId: string,
    subjectName: string
): Promise<void> {
    await createNotification({
        userId: studentUserId,
        title: 'ประกาศผลสอบ',
        message: `ผลการเรียนวิชา${subjectName}ประกาศแล้ว`,
        type: 'grade',
        link: '/student/grades',
    });
}

/**
 * Notify student about schedule change
 */
export async function notifyScheduleChange(
    studentUserId: string,
    dayOfWeek: string
): Promise<void> {
    await createNotification({
        userId: studentUserId,
        title: 'ตารางเรียนเปลี่ยน',
        message: `ตารางเรียนวัน${dayOfWeek}มีการเปลี่ยนแปลง`,
        type: 'class',
        link: '/student/schedule',
    });
}
