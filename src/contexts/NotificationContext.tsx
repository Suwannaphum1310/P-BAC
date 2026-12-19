import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import soundManager from '@/utils/soundEffects';

export interface Notification {
    id: string;
    title: string;
    message: string;
    type: 'info' | 'success' | 'warning' | 'class' | 'grade' | 'announcement' | 'attendance';
    read: boolean;
    createdAt: Date;
    link?: string;
}

interface NotificationContextType {
    notifications: Notification[];
    unreadCount: number;
    loading: boolean;
    markAsRead: (id: string) => Promise<void>;
    markAllAsRead: () => Promise<void>;
    clearNotification: (id: string) => Promise<void>;
    addNotification: (notification: Omit<Notification, 'id' | 'read' | 'createdAt'>) => Promise<void>;
    refreshNotifications: () => Promise<void>;
    soundEnabled: boolean;
    toggleSound: () => boolean;
    playTestSound: () => void;
    sendTestNotification: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RECENT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const APP_RECENT_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

function isValidUuid(id?: string | null): id is string {
    return Boolean(id && UUID_REGEX.test(id));
}

function getStorageSet(key: string): Set<string> {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? new Set(parsed) : new Set();
    } catch {
        return new Set();
    }
}

function addToStorageSet(key: string, ids: string[]) {
    try {
        const current = getStorageSet(key);
        ids.forEach((id) => current.add(id));
        // Keep up to 250 most recent keys to avoid unbounded growth
        const trimmed = Array.from(current).slice(-250);
        localStorage.setItem(key, JSON.stringify(trimmed));
    } catch {
        // Ignore storage errors in private browsing
    }
}

export function NotificationProvider({ children }: { children: ReactNode }) {
    const { user, role, session } = useAuth();
    const hasSupabaseAuth = Boolean(session?.user?.id);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [soundEnabled, setSoundEnabled] = useState<boolean>(() => soundManager.isEnabled());

    const resolveEffectiveRole = useCallback((): 'admin' | 'teacher' | 'student' | null => {
        // ใช้บทบาทจาก AuthContext เท่านั้น (Supabase session + user_roles)
        return role ?? null;
    }, [role]);

    const toggleSound = () => {
        const next = soundManager.toggleSound();
        setSoundEnabled(next);
        return next;
    };

    const playTestSound = () => {
        soundManager.playNotificationChime();
    };

    const sendTestNotification = () => {
        soundManager.playNotificationChime();
        soundManager.requestSystemNotificationPermission().then(() => {
            soundManager.showSystemNotification('ทดสอบการแจ้งเตือน P-BAC', {
                body: 'ระบบเสียงและการแจ้งเตือนพร้อมทำงานเรียบร้อยแล้ว!',
            });
        });

        const testItem: Notification = {
            id: 'test-' + Date.now(),
            title: 'ทดสอบการแจ้งเตือนสด',
            message: 'ระบบแจ้งเตือนและเสียงเตือนทำงานปกติ',
            type: 'announcement',
            read: false,
            createdAt: new Date(),
            link: '/dashboard/news',
        };
        setNotifications(prev => [testItem, ...prev]);
    };

    // Fetch direct DB notifications + real role-based activity feed from live Supabase tables
    const fetchNotifications = useCallback(async () => {
        if (!user) {
            setNotifications([]);
            setLoading(false);
            return;
        }

        const effectiveRole = resolveEffectiveRole();
        const readKey = `pbac_notif_read_${user.id}`;
        const dismissedKey = `pbac_notif_dismissed_${user.id}`;
        const readSet = getStorageSet(readKey);
        const dismissedSet = getStorageSet(dismissedKey);
        const now = Date.now();

        try {
            const dbNotifications: Notification[] = [];
            const feedNotifications: Notification[] = [];

            // 1. Direct rows in `notifications` table (requires a real Supabase Auth session;
            //    student portal sessions are not Supabase Auth users and must not query this table)
            if (hasSupabaseAuth && isValidUuid(user.id)) {
                const { data, error } = await supabase
                    .from('notifications')
                    .select('*')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false })
                    .limit(30);

                if (!error && data) {
                    data.forEach((n) => {
                        dbNotifications.push({
                            id: n.id,
                            title: n.title,
                            message: n.message,
                            type: n.type as Notification['type'],
                            read: Boolean((n as Record<string, unknown>).is_read ?? (n as Record<string, unknown>).read ?? false),
                            createdAt: new Date(n.created_at),
                            link: n.link || undefined,
                        });
                    });
                } else if (error && error.code !== '42P01') {
                    console.error('Error fetching notifications:', error);
                }
            }

            // 2. Role-based live activity feed from real Supabase records
            const feedPromises: Promise<void>[] = [];

            // Published news & calendar updates for all signed-in roles
            feedPromises.push(
                (async () => {
                    const { data: newsItems, error } = await supabase
                        .from('news')
                        .select('id, title, category, created_at')
                        .eq('is_published', true)
                        .order('created_at', { ascending: false })
                        .limit(8);

                    if (error || !newsItems) return;

                    newsItems.forEach((item) => {
                        const id = `feed-news-${item.id}`;
                        if (dismissedSet.has(id)) return;

                        const isCalendar =
                            item.category === 'academic_calendar' ||
                            item.category === 'ปฏิทินการศึกษา';
                        const createdAt = new Date(item.created_at);
                        const isRecent = now - createdAt.getTime() <= RECENT_WINDOW_MS;

                        const link =
                            effectiveRole === 'admin'
                                ? isCalendar
                                    ? '/dashboard/calendar'
                                    : '/dashboard/news'
                                : isCalendar
                                ? '/calendar'
                                : '/news';

                        feedNotifications.push({
                            id,
                            title: isCalendar ? 'ปฏิทินการศึกษา' : 'ข่าวประกาศวิทยาลัย',
                            message: item.title,
                            type: isCalendar ? 'class' : 'announcement',
                            read: readSet.has(id) || !isRecent,
                            createdAt,
                            link,
                        });
                    });
                })()
            );

            // Admin: recent & pending student admission applications
            if (effectiveRole === 'admin') {
                feedPromises.push(
                    (async () => {
                        const { data: apps, error } = await supabase
                            .from('applications')
                            .select('id, prefix, first_name, last_name, course, status, created_at')
                            .order('created_at', { ascending: false })
                            .limit(12);

                        if (error || !apps) return;

                        apps.forEach((app) => {
                            const id = `feed-app-${app.id}-${app.status}`;
                            if (dismissedSet.has(id)) return;

                            const createdAt = new Date(app.created_at);
                            const isPending = app.status === 'pending';
                            const isRecent = now - createdAt.getTime() <= APP_RECENT_WINDOW_MS;

                            const title = isPending
                                ? 'ใบสมัครใหม่รอตรวจสอบ'
                                : app.status === 'rejected'
                                ? 'ใบสมัครไม่ผ่านการอนุมัติ'
                                : 'อนุมัติใบสมัครแล้ว';

                            feedNotifications.push({
                                id,
                                title,
                                message: `${app.prefix || ''}${app.first_name} ${app.last_name} — ${app.course}`,
                                type: isPending ? 'warning' : app.status === 'rejected' ? 'info' : 'success',
                                read: readSet.has(id) || (!isPending && !isRecent),
                                createdAt,
                                link: '/dashboard/applications',
                            });
                        });
                    })()
                );
            }

            // Student: personal attendance checks and published grades
            if (effectiveRole === 'student' && isValidUuid(user.id)) {
                feedPromises.push(
                    (async () => {
                        const { data: attRows, error } = await supabase
                            .from('attendance')
                            .select('id, status, check_in_time, created_at')
                            .eq('student_id', user.id)
                            .order('check_in_time', { ascending: false })
                            .limit(8);

                        if (error || !attRows) return;

                        const statusLabelMap: Record<string, string> = {
                            present: 'เช็คชื่อ: มาเรียน',
                            late: 'เช็คชื่อ: มาสาย',
                            absent: 'เช็คชื่อ: ขาดเรียน',
                            leave: 'เช็คชื่อ: ลาเรียน',
                        };

                        attRows.forEach((att) => {
                            const id = `feed-att-${att.id}-${att.status}`;
                            if (dismissedSet.has(id)) return;

                            const createdAt = new Date(att.check_in_time || att.created_at);
                            const isRecent = now - createdAt.getTime() <= RECENT_WINDOW_MS;
                            const dateText = createdAt.toLocaleDateString('th-TH', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                            });

                            feedNotifications.push({
                                id,
                                title: statusLabelMap[att.status] || 'บันทึกการเข้าเรียน',
                                message: `วันที่ ${dateText}`,
                                type:
                                    att.status === 'late' || att.status === 'absent'
                                        ? 'warning'
                                        : 'attendance',
                                read: readSet.has(id) || !isRecent,
                                createdAt,
                                link: '/student/attendance',
                            });
                        });
                    })(),
                    (async () => {
                        const { data: gradeRows, error } = await supabase
                            .from('grades')
                            .select('id, grade_letter, semester, academic_year, updated_at, subjects(name)')
                            .eq('student_id', user.id)
                            .order('updated_at', { ascending: false })
                            .limit(8);

                        if (error || !gradeRows) return;

                        gradeRows.forEach((g) => {
                            const id = `feed-grade-${g.id}-${g.grade_letter || 'none'}`;
                            if (dismissedSet.has(id)) return;

                            const createdAt = new Date(g.updated_at);
                            const isRecent = now - createdAt.getTime() <= RECENT_WINDOW_MS;
                            const subjectInfo = g.subjects as { name?: string } | null;
                            const subjectName = subjectInfo?.name || 'รายวิชา';

                            feedNotifications.push({
                                id,
                                title: 'ประกาศผลการเรียน',
                                message: `${subjectName} — เกรด ${g.grade_letter || '-'} (ภาคเรียน ${g.semester}/${g.academic_year})`,
                                type: 'grade',
                                read: readSet.has(id) || !isRecent,
                                createdAt,
                                link: '/student/grades',
                            });
                        });
                    })()
                );
            }

            await Promise.all(feedPromises);

            // Merge direct DB rows & real activity feed, newest first
            const mergedMap = new Map<string, Notification>();
            [...dbNotifications, ...feedNotifications].forEach((item) => {
                if (!mergedMap.has(item.id)) {
                    mergedMap.set(item.id, item);
                }
            });

            const sorted = Array.from(mergedMap.values())
                .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
                .slice(0, 50);

            setNotifications(sorted);
        } catch (error) {
            console.error('Error loading notifications:', error);
        } finally {
            setLoading(false);
        }
    }, [user, hasSupabaseAuth, resolveEffectiveRole]);

    // Initial load + realtime listeners across notifications, news, applications, attendance, and grades
    useEffect(() => {
        if (!user) {
            setNotifications([]);
            setLoading(false);
            return;
        }

        fetchNotifications();

        const effectiveRole = resolveEffectiveRole();
        const realtimeChannel = supabase.channel(`pbac-live-notif:${user.id}`);

        if (hasSupabaseAuth && isValidUuid(user.id)) {
            realtimeChannel.on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'notifications',
                    filter: `user_id=eq.${user.id}`,
                },
                (payload) => {
                    if (payload.eventType === 'INSERT') {
                        const row = payload.new as Record<string, unknown>;
                        const isRead = Boolean(row.is_read ?? row.read ?? false);
                        const newNotification: Notification = {
                            id: String(row.id),
                            title: String(row.title || ''),
                            message: String(row.message || ''),
                            type: (row.type as Notification['type']) || 'info',
                            read: isRead,
                            createdAt: new Date(String(row.created_at || new Date().toISOString())),
                            link: row.link ? String(row.link) : undefined,
                        };
                        setNotifications((prev) =>
                            prev.some((n) => n.id === newNotification.id)
                                ? prev
                                : [newNotification, ...prev]
                        );
                        if (!isRead) {
                            soundManager.playNotificationChime();
                            soundManager.showSystemNotification(newNotification.title, {
                                body: newNotification.message,
                            });
                        }
                    } else if (payload.eventType === 'UPDATE') {
                        const row = payload.new as Record<string, unknown>;
                        const isRead = Boolean(row.is_read ?? row.read ?? false);
                        setNotifications((prev) =>
                            prev.map((n) => (n.id === row.id ? { ...n, read: isRead } : n))
                        );
                    } else if (payload.eventType === 'DELETE') {
                        const oldRow = payload.old as Record<string, unknown>;
                        setNotifications((prev) => prev.filter((n) => n.id !== oldRow.id));
                    }
                }
            );
        }

        // Live published news listener
        realtimeChannel.on(
            'postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: 'news',
            },
            (payload) => {
                const row = payload.new as Record<string, unknown>;
                if (!row.is_published) return;
                soundManager.playNotificationChime();
                soundManager.showSystemNotification('ข่าวประกาศใหม่ P-BAC', {
                    body: String(row.title || ''),
                });
                void fetchNotifications();
            }
        );

        // Admin: live admission application listener
        if (effectiveRole === 'admin') {
            realtimeChannel.on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'applications',
                },
                (payload) => {
                    if (payload.eventType === 'INSERT') {
                        const row = payload.new as Record<string, unknown>;
                        soundManager.playNotificationChime();
                        soundManager.showSystemNotification('ใบสมัครใหม่รอตรวจสอบ', {
                            body: `${row.prefix || ''}${row.first_name || ''} ${row.last_name || ''} — ${row.course || ''}`,
                        });
                    }
                    void fetchNotifications();
                }
            );
        }

        // Student: live attendance & grades listener
        if (effectiveRole === 'student' && isValidUuid(user.id)) {
            realtimeChannel
                .on(
                    'postgres_changes',
                    {
                        event: '*',
                        schema: 'public',
                        table: 'attendance',
                        filter: `student_id=eq.${user.id}`,
                    },
                    () => {
                        soundManager.playNotificationChime();
                        void fetchNotifications();
                    }
                )
                .on(
                    'postgres_changes',
                    {
                        event: '*',
                        schema: 'public',
                        table: 'grades',
                        filter: `student_id=eq.${user.id}`,
                    },
                    () => {
                        soundManager.playNotificationChime();
                        void fetchNotifications();
                    }
                );
        }

        realtimeChannel.subscribe();

        return () => {
            supabase.removeChannel(realtimeChannel);
        };
    }, [user, role, hasSupabaseAuth, fetchNotifications, resolveEffectiveRole]);

    const unreadCount = notifications.filter(n => !n.read).length;

    const markAsRead = async (id: string) => {
        setNotifications(prev =>
            prev.map(n => n.id === id ? { ...n, read: true } : n)
        );

        if (id.startsWith('feed-') && user) {
            addToStorageSet(`pbac_notif_read_${user.id}`, [id]);
            return;
        }

        if (!isValidUuid(id)) return;

        try {
            const { error } = await supabase
                .from('notifications')
                .update({ read: true })
                .eq('id', id);

            if (error && error.code !== '42P01') {
                console.error('Error marking as read:', error);
            }
        } catch (error) {
            console.error('Error:', error);
        }
    };

    const markAllAsRead = async () => {
        if (!user) return;

        const feedIds = notifications
            .filter((n) => n.id.startsWith('feed-'))
            .map((n) => n.id);
        if (feedIds.length > 0) {
            addToStorageSet(`pbac_notif_read_${user.id}`, feedIds);
        }

        setNotifications(prev => prev.map(n => ({ ...n, read: true })));

        if (!isValidUuid(user.id)) return;

        try {
            const { error } = await supabase
                .from('notifications')
                .update({ read: true })
                .eq('user_id', user.id)
                .eq('read', false);

            if (error && error.code !== '42P01') {
                console.error('Error marking all as read:', error);
            }
        } catch (error) {
            console.error('Error:', error);
        }
    };

    const clearNotification = async (id: string) => {
        setNotifications(prev => prev.filter(n => n.id !== id));

        if (id.startsWith('feed-') && user) {
            addToStorageSet(`pbac_notif_dismissed_${user.id}`, [id]);
            return;
        }

        if (!isValidUuid(id)) return;

        try {
            const { error } = await supabase
                .from('notifications')
                .delete()
                .eq('id', id);

            if (error && error.code !== '42P01') {
                console.error('Error deleting notification:', error);
            }
        } catch (error) {
            console.error('Error:', error);
        }
    };

    const addNotification = async (notification: Omit<Notification, 'id' | 'read' | 'createdAt'>) => {
        if (!user) return;

        if (!isValidUuid(user.id)) {
            const localNotification: Notification = {
                ...notification,
                id: 'local-' + Date.now(),
                read: false,
                createdAt: new Date(),
            };
            setNotifications(prev => [localNotification, ...prev]);
            return;
        }

        try {
            const { error } = await supabase
                .from('notifications')
                .insert({
                    user_id: user.id,
                    title: notification.title,
                    message: notification.message,
                    type: notification.type,
                    link: notification.link || null,
                });

            if (error) {
                if (error.code === '42P01') {
                    const newNotification: Notification = {
                        ...notification,
                        id: Date.now().toString(),
                        read: false,
                        createdAt: new Date(),
                    };
                    setNotifications(prev => [newNotification, ...prev]);
                } else {
                    console.error('Error adding notification:', error);
                }
            }
        } catch (error) {
            console.error('Error:', error);
        }
    };

    const refreshNotifications = async () => {
        await fetchNotifications();
    };

    return (
        <NotificationContext.Provider value={{
            notifications,
            unreadCount,
            loading,
            markAsRead,
            markAllAsRead,
            clearNotification,
            addNotification,
            refreshNotifications,
            soundEnabled,
            toggleSound,
            playTestSound,
            sendTestNotification,
        }}>
            {children}
        </NotificationContext.Provider>
    );
}

export function useNotifications() {
    const context = useContext(NotificationContext);
    if (context === undefined) {
        throw new Error('useNotifications must be used within a NotificationProvider');
    }
    return context;
}
