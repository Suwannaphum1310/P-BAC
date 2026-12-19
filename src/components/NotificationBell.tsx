import { useState, useRef, useEffect } from 'react';
import { Bell, X, Check, CheckCheck, Volume2, VolumeX, RefreshCw } from 'lucide-react';
import { useNotifications, type Notification as AppNotification } from '@/contexts/NotificationContext';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { th } from 'date-fns/locale';
import {
  IconNotificationClass,
  IconNotificationGrade,
  IconNotificationAnnouncement,
  IconNotificationAttendance,
  IconNotificationSuccess,
  IconNotificationWarning,
  IconNotificationInfo,
} from '@/components/icons/PbacIcons';

export default function NotificationBell() {
    const navigate = useNavigate();
    const {
        notifications,
        unreadCount,
        loading,
        markAsRead,
        markAllAsRead,
        clearNotification,
        refreshNotifications,
        soundEnabled,
        toggleSound,
    } = useNotifications();
    const [isOpen, setIsOpen] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await refreshNotifications();
        } finally {
            setIsRefreshing(false);
        }
    };

    const renderTypeIcon = (type: AppNotification['type']) => {
        switch (type) {
            case 'class': return <IconNotificationClass size={18} className="text-blue-600 dark:text-blue-400" />;
            case 'grade': return <IconNotificationGrade size={18} className="text-purple-600 dark:text-purple-400" />;
            case 'announcement': return <IconNotificationAnnouncement size={18} className="text-amber-600 dark:text-amber-400" />;
            case 'attendance': return <IconNotificationAttendance size={18} className="text-teal-600 dark:text-teal-400" />;
            case 'success': return <IconNotificationSuccess size={18} className="text-emerald-600 dark:text-emerald-400" />;
            case 'warning': return <IconNotificationWarning size={18} className="text-rose-600 dark:text-rose-400" />;
            default: return <IconNotificationInfo size={18} className="text-slate-600 dark:text-slate-400" />;
        }
    };

    const getTypeBg = (type: AppNotification['type']) => {
        switch (type) {
            case 'class': return 'bg-blue-100 dark:bg-blue-900/30';
            case 'grade': return 'bg-purple-100 dark:bg-purple-900/30';
            case 'announcement': return 'bg-amber-100 dark:bg-amber-900/30';
            case 'attendance': return 'bg-teal-100 dark:bg-teal-900/30';
            case 'success': return 'bg-emerald-100 dark:bg-emerald-900/30';
            case 'warning': return 'bg-red-100 dark:bg-red-900/30';
            default: return 'bg-gray-100 dark:bg-gray-900/30';
        }
    };

    return (
        <div className="relative" ref={dropdownRef}>
            {/* Bell Button */}
            <button
                onClick={() => {
                    const nextOpen = !isOpen;
                    setIsOpen(nextOpen);
                    if (nextOpen) {
                        void refreshNotifications();
                    }
                }}
                className="relative p-2 rounded-lg hover:bg-muted transition-colors"
                title="การแจ้งเตือน"
                aria-label="การแจ้งเตือน"
            >
                <Bell size={20} />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {/* Dropdown */}
            {isOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-card/95 backdrop-blur-xl rounded-xl shadow-xl border border-border/50 overflow-hidden z-[100]">
                    {/* Header */}
                    <div className="px-4 py-3 bg-muted/50 border-b border-border/50 flex items-center justify-between gap-2">
                        <h3 className="font-semibold flex items-center gap-2 text-sm">
                            <Bell size={16} />
                            การแจ้งเตือน
                            {unreadCount > 0 && (
                                <span className="text-[11px] bg-red-500 text-white px-2 py-0.5 rounded-full font-bold">
                                    {unreadCount} ใหม่
                                </span>
                            )}
                        </h3>
                        <div className="flex items-center gap-1.5">
                            <button
                                onClick={handleRefresh}
                                disabled={isRefreshing}
                                className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                                title="รีเฟรชการแจ้งเตือน"
                                aria-label="รีเฟรชการแจ้งเตือน"
                            >
                                <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
                            </button>
                            <button
                                onClick={() => toggleSound()}
                                className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                                title={soundEnabled ? 'ปิดเสียงแจ้งเตือน' : 'เปิดเสียงแจ้งเตือน'}
                                aria-label={soundEnabled ? 'ปิดเสียงแจ้งเตือน' : 'เปิดเสียงแจ้งเตือน'}
                            >
                                {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                            </button>
                            {unreadCount > 0 && (
                                <button
                                    onClick={markAllAsRead}
                                    className="text-xs text-primary hover:underline flex items-center gap-1 ml-1"
                                >
                                    <CheckCheck size={14} />
                                    อ่านทั้งหมด
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Notification List */}
                    <div className="max-h-80 overflow-y-auto">
                        {loading && notifications.length === 0 ? (
                            <div className="py-8 text-center text-muted-foreground">
                                <RefreshCw size={24} className="mx-auto mb-2 opacity-40 animate-spin" />
                                <p className="text-sm">กำลังโหลดการแจ้งเตือน...</p>
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="py-8 text-center text-muted-foreground">
                                <Bell size={32} className="mx-auto mb-2 opacity-30" />
                                <p className="text-sm">ไม่มีการแจ้งเตือน</p>
                            </div>
                        ) : (
                            notifications.map((notification) => (
                                <div
                                    key={notification.id}
                                    onClick={() => {
                                        if (!notification.read) {
                                            void markAsRead(notification.id);
                                        }
                                        if (notification.link) {
                                            setIsOpen(false);
                                            navigate(notification.link);
                                        }
                                    }}
                                    className={`relative px-4 py-3 border-b border-border/30 hover:bg-muted/50 transition-colors cursor-pointer ${
                                        !notification.read ? 'bg-primary/5' : ''
                                    }`}
                                >
                                    {/* Unread indicator */}
                                    {!notification.read && (
                                        <div className="absolute left-1.5 top-1/2 -translate-y-1/2 w-2 h-2 bg-primary rounded-full" />
                                    )}

                                    <div className="flex gap-3">
                                        {/* Custom Vector Icon (Zero emojis) */}
                                        <div className={`w-10 h-10 rounded-xl ${getTypeBg(notification.type)} border border-border/40 flex items-center justify-center flex-shrink-0 shadow-xs`}>
                                            {renderTypeIcon(notification.type)}
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium text-sm">{notification.title}</p>
                                            <p className="text-xs text-muted-foreground line-clamp-2">{notification.message}</p>
                                            <p className="text-[10px] text-muted-foreground/60 mt-1">
                                                {formatDistanceToNow(notification.createdAt, { addSuffix: true, locale: th })}
                                            </p>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex flex-col gap-1" onClick={(e) => e.stopPropagation()}>
                                            {!notification.read && (
                                                <button
                                                    onClick={() => markAsRead(notification.id)}
                                                    className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground"
                                                    title="ทำเครื่องหมายว่าอ่านแล้ว"
                                                >
                                                    <Check size={14} />
                                                </button>
                                            )}
                                            <button
                                                onClick={() => clearNotification(notification.id)}
                                                className="p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded text-muted-foreground hover:text-red-500"
                                                title="ลบ"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Footer */}
                    {notifications.length > 0 && (
                        <div className="px-4 py-2.5 bg-muted/30 border-t border-border/50 text-center">
                            <button
                                onClick={() => {
                                    setIsOpen(false);
                                    void markAllAsRead();
                                }}
                                className="text-xs sm:text-sm text-primary hover:underline font-medium"
                            >
                                ปิดและทำเครื่องหมายว่าอ่านทั้งหมด
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
