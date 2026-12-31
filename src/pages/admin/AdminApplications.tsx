import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '@/components/AdminLayout';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Eye, Check, X, Download, Search, Printer, UserPlus, KeyRound, Copy, RefreshCw, FileText, Clock, CheckCircle2, XCircle, FileDown, Trash2, RotateCcw, AlertTriangle, Loader2 } from 'lucide-react';
import { studentAuthService, generateStudentPassword } from '@/services/studentAuthService';
import {
    fetchApplicationTrash,
    getApplicationTrashCount,
    moveApplicationToTrash,
    restoreApplicationFromTrash,
    deleteApplicationTrashItemPermanently,
    clearApplicationTrash,
    type ApplicationTrashItem,
    type TrashedApplication,
} from '@/services/applicationTrashService';
import { useAuth } from '@/contexts/AuthContext';
import { resolveApplicationFileUrls } from '@/services/applicationFileService';
import { usePdfExport } from '@/hooks/usePdfExport';
import { useExcelExport } from '@/hooks/useExcelExport';
import { downloadRemoteOrLocalFile, inferFileExtension } from '@/utils/fileDownload';
import { withBase } from '@/utils/basePath';
import { DOCUMENT_FONT_FAMILY, openPrintableHtmlWindow } from '@/utils/documentFont';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

interface Application {
    id: string;
    created_at: string;
    status: string;
    course: string;
    education_level: string | null;
    prefix: string;
    first_name: string;
    last_name: string;
    id_card: string;
    birth_date: string;
    phone: string;
    email: string | null;
    line_id: string | null;
    facebook: string | null;
    address: string;
    parent_name: string;
    parent_relation: string;
    parent_phone: string;
    parent_occupation: string | null;
    chronic_disease: string | null;
    allergies: string | null;
    previous_school: string;
    gpa: number;
    graduation_year: string;
    photo_url: string | null;
    id_card_file_url: string | null;
    // Optional documents
    house_reg_file_url?: string | null;
    transcript_file_url?: string | null;
    medical_cert_file_url?: string | null;
    parent_id_file_url?: string | null;
    student_id_ref?: string | null;
}

const isPdfFile = (url?: string | null) => {
    if (!url) return false;
    return url.toLowerCase().split('?')[0].endsWith('.pdf');
};

/** ดึงข้อความ error จากทั้ง Error, PostgrestError และค่าที่ไม่รู้ชนิด */
const getErrorMessage = (error: unknown, fallback: string) => {
    if (error && typeof error === 'object' && 'message' in error) {
        const message = (error as { message?: unknown }).message;
        if (typeof message === 'string' && message.trim()) return message;
    }
    if (typeof error === 'string' && error.trim()) return error;
    return fallback;
};

const courseLabels: Record<string, string> = {
    'automotive': 'ช่างยนต์',
    'electronics': 'อิเล็กทรอนิกส์',
    'digital-business': 'เทคโนโลยีธุรกิจดิจิทัล',
    'healthcare': 'การจัดการงานบริการสถานพยาบาล',
    'accounting': 'การบัญชี',
};

const educationLevelLabels: Record<string, string> = {
    'ปวช. 1': 'ปวช. 1 (ประกาศนียบัตรวิชาชีพ)',
    'ปวช. 2 (เทียบโอน)': 'ปวช. 2 (เทียบโอน)',
    'ปวช. 3 (เทียบโอน)': 'ปวช. 3 (เทียบโอน)',
    'ปวส. 1': 'ปวส. 1 (ประกาศนียบัตรวิชาชีพชั้นสูง)',
    'ปวส. 2 (เทียบโอน)': 'ปวส. 2 (เทียบโอน)',
};

const relationLabels: Record<string, string> = {
    'father': 'บิดา',
    'mother': 'มารดา',
    'grandparent': 'ปู่/ย่า/ตา/ยาย',
    'uncle-aunt': 'ลุง/ป้า/น้า/อา',
    'other': 'อื่นๆ',
};

const THAI_MONTHS = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

const calculateAge = (birthDateStr?: string | null): number | null => {
    if (!birthDateStr) return null;
    const parts = birthDateStr.split('-');
    if (parts.length !== 3) return null;
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const birth = new Date(year, month, day);
    if (isNaN(birth.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        age--;
    }
    return age >= 0 ? age : null;
};

const formatThaiBirthDate = (dateStr?: string | null): string => {
    if (!dateStr) return '-';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const yearCE = parseInt(parts[0], 10);
    const monthIdx = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const monthName = THAI_MONTHS[monthIdx];
    if (!monthName || isNaN(yearCE) || isNaN(day)) return dateStr;
    const age = calculateAge(dateStr);
    const base = `${day} ${monthName} พ.ศ. ${yearCE + 543}`;
    return age !== null ? `${base} (อายุ ${age} ปี)` : base;
};

const getApplicationAddress = (rawAddress?: string | null): string => {
    const extracted = studentAuthService.extractAddressText(rawAddress);
    if (extracted.trim()) return extracted.trim();
    if (rawAddress && rawAddress.trim().startsWith('{')) {
        return 'ไม่พบข้อความที่อยู่ (ข้อมูลเดิมถูกเขียนทับก่อนปรับปรุงระบบ)';
    }
    return '-';
};

const formatGpa = (gpa?: number | null): string => {
    if (gpa === null || gpa === undefined || Number.isNaN(Number(gpa))) return '-';
    return Number(gpa).toFixed(2);
};

const escapeHtml = (value?: string | number | null): string => {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
};

// Map course to department code prefix
const courseToDeptPrefix: Record<string, string> = {
    'automotive': 'AUTO',
    'electronics': 'ELEC',
    'digital-business': 'DBT',
    'healthcare': 'HSM',
    'accounting': 'ACCT',
};

// Robust department resolver
const resolveDepartmentId = async (course: string): Promise<string | null> => {
    const codeMap: Record<string, string> = {
        'automotive': 'AUTO',
        'electronics': 'ELEC',
        'digital-business': 'DBT',
        'healthcare': 'HSM',
        'accounting': 'ACCT',
    };
    const targetCode = codeMap[course] || course.toUpperCase();

    // 1. Try code match in DB
    const { data: deptByCode } = await supabase
        .from('departments')
        .select('id')
        .eq('code', targetCode)
        .maybeSingle();

    if (deptByCode) return deptByCode.id;

    // 2. Try name match in DB
    const targetName = courseLabels[course];
    if (targetName) {
        const { data: deptByName } = await supabase
            .from('departments')
            .select('id')
            .ilike('name', `%${targetName}%`)
            .maybeSingle();

        if (deptByName) return deptByName.id;
    }

    // 3. Static fallback map to exact database UUIDs
    const staticMap: Record<string, string> = {
        'automotive': '143dff07-a427-400f-b223-ecf6ffd2bd0d',
        'electronics': '35d72ebc-12a2-4788-8765-5d394a937c85',
        'digital-business': 'f7ee4cdb-2162-435c-af2a-2336d36d6dd9',
        'healthcare': 'f52ce2e4-0214-4e6a-8787-444a94a06fdc',
        'accounting': '08112e4b-653e-43d0-bf16-d124cd2bb672',
    };

    return staticMap[course] || null;
};

const statusLabels: Record<string, { label: string; color: string; dot: string }> = {
    'pending': {
        label: 'รอตรวจสอบ',
        color: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25',
        dot: 'bg-amber-500',
    },
    'approved': {
        label: 'อนุมัติ',
        color: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25',
        dot: 'bg-emerald-500',
    },
    'rejected': {
        label: 'ไม่อนุมัติ',
        color: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/25',
        dot: 'bg-rose-500',
    },
    'student_created': {
        label: 'สร้างบัญชีแล้ว',
        color: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/25',
        dot: 'bg-sky-500',
    },
};

const AdminApplications = () => {
    const { profile, user } = useAuth();
    const { exportTableToPdf } = usePdfExport();
    const { exportTableToExcel } = useExcelExport();
    const [applications, setApplications] = useState<Application[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedApp, setSelectedApp] = useState<Application | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [approvalDialog, setApprovalDialog] = useState<{
        isOpen: boolean;
        app: Application | null;
        studentId: string;
        initialPassword: string;
        isSubmitting: boolean;
    }>({
        isOpen: false,
        app: null,
        studentId: '',
        initialPassword: '',
        isSubmitting: false,
    });
    const [createdAccountModal, setCreatedAccountModal] = useState<{
        studentId: string;
        studentName: string;
        initialPassword: string;
    } | null>(null);

    // ถังขยะใบสมัคร
    const [trashOpen, setTrashOpen] = useState(false);
    const [trashItems, setTrashItems] = useState<ApplicationTrashItem[]>([]);
    const [trashLoading, setTrashLoading] = useState(false);
    const [trashError, setTrashError] = useState<string | null>(null);
    const [trashCount, setTrashCount] = useState(0);
    const [trashSearch, setTrashSearch] = useState('');
    const [trashActionId, setTrashActionId] = useState<string | null>(null);
    const [deleteDialog, setDeleteDialog] = useState<{
        isOpen: boolean;
        app: Application | null;
        reason: string;
        isSubmitting: boolean;
        error: string | null;
    }>({
        isOpen: false,
        app: null,
        reason: '',
        isSubmitting: false,
        error: null,
    });

    const deletedBy = profile?.full_name || user?.email || 'ผู้ดูแลระบบ';

    useEffect(() => {
        fetchApplications();
        refreshTrashCount();
    }, []);

    const fetchApplications = async () => {
        try {
            const [appsRes, studentsRes] = await Promise.all([
                supabase
                    .from('applications')
                    .select('*')
                    .order('created_at', { ascending: false }),
                supabase
                    .from('students')
                    .select('id, student_id, first_name, last_name'),
            ]);

            if (appsRes.error) throw appsRes.error;

            const studentsList = studentsRes.data || [];
            const enrichedApps = (appsRes.data || []).map((app) => {
                if (app.status === 'student_created' || app.status === 'approved') {
                    const matched = studentsList.find(
                        (s) =>
                            s.first_name?.trim() === app.first_name?.trim() &&
                            s.last_name?.trim() === app.last_name?.trim()
                    );
                    if (matched?.student_id) {
                        return { ...app, student_id_ref: matched.student_id };
                    }
                }
                return app;
            });

            // เอกสาร PII เก็บใน bucket ส่วนตัว — สร้าง signed URL ชั่วคราวก่อนแสดงผล
            const signedApps = await Promise.all(
                enrichedApps.map((app) => resolveApplicationFileUrls(app))
            );

            setApplications(signedApps);
        } catch (error) {
            console.error('Error fetching applications:', error);
            toast.error('ไม่สามารถโหลดข้อมูลใบสมัครได้');
        } finally {
            setLoading(false);
        }
    };

    const refreshTrashCount = async () => {
        try {
            setTrashCount(await getApplicationTrashCount());
        } catch {
            // ถังขยะยังไม่พร้อมใช้งาน ไม่ควรกระทบหน้าหลัก
        }
    };

    const loadTrash = async () => {
        setTrashLoading(true);
        setTrashError(null);
        try {
            const items = await fetchApplicationTrash();
            setTrashItems(items);
            setTrashCount(items.length);
        } catch (error) {
            const message = getErrorMessage(error, 'ไม่สามารถโหลดถังขยะใบสมัครได้');
            setTrashError(message);
            toast.error(message);
        } finally {
            setTrashLoading(false);
        }
    };

    const handleOpenTrash = () => {
        setTrashSearch('');
        setTrashOpen(true);
        loadTrash();
    };

    const handleOpenDeleteDialog = (app: Application) => {
        setSelectedApp(null);
        setDeleteDialog({
            isOpen: true,
            app,
            reason: '',
            isSubmitting: false,
            error: null,
        });
    };

    const handleConfirmDelete = async () => {
        if (!deleteDialog.app) return;

        setDeleteDialog(prev => ({ ...prev, isSubmitting: true, error: null }));
        try {
            await moveApplicationToTrash(
                deleteDialog.app as unknown as TrashedApplication,
                deletedBy,
                deleteDialog.reason
            );
            toast.success('ย้ายใบสมัครไปถังขยะแล้ว สามารถกู้คืนได้ภายหลัง');
            setDeleteDialog({ isOpen: false, app: null, reason: '', isSubmitting: false, error: null });
            await fetchApplications();
            await refreshTrashCount();
        } catch (error) {
            const message = getErrorMessage(error, 'ไม่สามารถลบใบสมัครได้');
            setDeleteDialog(prev => ({ ...prev, error: message }));
            toast.error(message);
        } finally {
            setDeleteDialog(prev => ({ ...prev, isSubmitting: false }));
        }
    };

    const handleRestoreTrash = async (item: ApplicationTrashItem) => {
        setTrashActionId(item.id);
        try {
            await restoreApplicationFromTrash(item.id);
            toast.success(`กู้คืนใบสมัครของ ${item.data.first_name} ${item.data.last_name} แล้ว`);
            await fetchApplications();
            await loadTrash();
        } catch (error) {
            toast.error(getErrorMessage(error, 'ไม่สามารถกู้คืนใบสมัครได้'));
        } finally {
            setTrashActionId(null);
        }
    };

    const handlePermanentDelete = async (item: ApplicationTrashItem) => {
        const fullName = `${item.data.prefix || ''}${item.data.first_name} ${item.data.last_name}`;
        const confirmed = window.confirm(
            `ต้องการลบใบสมัครของ "${fullName}" ออกจากถังขยะอย่างถาวรหรือไม่?\n\n` +
            'การดำเนินการนี้ไม่สามารถกู้คืนได้ (ไฟล์แนบใน Storage จะยังคงอยู่)'
        );
        if (!confirmed) return;

        setTrashActionId(item.id);
        try {
            await deleteApplicationTrashItemPermanently(item.id);
            toast.success('ลบใบสมัครออกจากถังขยะอย่างถาวรแล้ว');
            await loadTrash();
        } catch (error) {
            toast.error(getErrorMessage(error, 'ไม่สามารถลบใบสมัครอย่างถาวรได้'));
        } finally {
            setTrashActionId(null);
        }
    };

    const handleClearTrash = async () => {
        if (trashItems.length === 0) return;
        const confirmed = window.confirm(
            `ต้องการล้างถังขยะทั้งหมด ${trashItems.length} รายการหรือไม่?\n\n` +
            'การดำเนินการนี้ไม่สามารถกู้คืนได้ (ไฟล์แนบใน Storage จะยังคงอยู่)'
        );
        if (!confirmed) return;

        setTrashLoading(true);
        try {
            await clearApplicationTrash();
            toast.success('ล้างถังขยะใบสมัครทั้งหมดแล้ว');
            await loadTrash();
        } catch (error) {
            toast.error(getErrorMessage(error, 'ไม่สามารถล้างถังขยะได้'));
        } finally {
            setTrashLoading(false);
        }
    };

    const handleOpenApprovalDialog = (app: Application) => {
        setApprovalDialog({
            isOpen: true,
            app,
            studentId: generateStudentId(app.course),
            initialPassword: generateStudentPassword(),
            isSubmitting: false,
        });
    };

    const handleConfirmApproval = async () => {
        if (!approvalDialog.app) return;
        const cleanId = approvalDialog.studentId.trim();
        if (!cleanId) {
            toast.error('กรุณาระบุรหัสนักศึกษา');
            return;
        }
        const initial = approvalDialog.initialPassword.trim();
        if (initial && (Array.from(initial).length < 8 || new TextEncoder().encode(initial).length > 72)) {
            toast.error('รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร และไม่เกิน 72 ไบต์');
            return;
        }
        setApprovalDialog(prev => ({ ...prev, isSubmitting: true }));
        try {
            await autoCreateStudent(approvalDialog.app, cleanId, approvalDialog.initialPassword.trim());
            setApprovalDialog(prev => ({ ...prev, isOpen: false }));
            fetchApplications();
            setSelectedApp(null);
        } catch (err) {
            toast.error(getErrorMessage(err, 'เกิดข้อผิดพลาดในการอนุมัติ'));
        } finally {
            setApprovalDialog(prev => ({ ...prev, isSubmitting: false }));
        }
    };

    const updateStatus = async (id: string, status: string, app?: Application) => {
        try {
            const { error } = await supabase
                .from('applications')
                .update({ status })
                .eq('id', id);

            if (error) throw error;

            toast.success(`อัปเดตสถานะเป็น "${statusLabels[status].label}" แล้ว`);

            // Auto-create student when approved
            if (status === 'approved' && app) {
                await autoCreateStudent(app);
            }

            fetchApplications();
            setSelectedApp(null);
        } catch (error) {
            console.error('Error updating status:', error);
            toast.error('ไม่สามารถอัปเดตสถานะได้');
        }
    };

    const buildStudentPayloadFromApplication = (
        app: Application,
        studentId: string,
        departmentId: string | null
    ) => {
        const cleanAddress = studentAuthService.extractAddressText(app.address);
        const resolvedYear = app.education_level?.includes('3')
            ? 3
            : app.education_level?.includes('2')
                ? 2
                : 1;

        return {
            student_id: studentId,
            first_name: app.first_name,
            last_name: app.last_name,
            email: app.email || null,
            phone: app.phone || null,
            department_id: departmentId,
            // New students start with a college GPA of 0.00 — never copy the applicant's previous-school GPA
            gpa: 0,
            birth_date: app.birth_date || null,
            // ไม่คัดลอกรูปจากใบสมัครมาเป็น avatar สาธารณะ (รูปเป็นข้อมูลส่วนบุคคล)
            avatar_url: null,
            address: cleanAddress || null,
            year: resolvedYear,
            status: 'active',
        };
    };

    // Auto-create student when application is approved
    const autoCreateStudent = async (app: Application, customId?: string, customPass?: string) => {
        try {
            console.log('Auto-creating student for:', app.first_name, app.last_name);

            // Generate or use custom student ID
            const studentId = customId?.trim() || generateStudentId(app.course);
            console.log('Generated student ID:', studentId);

            // Get department ID based on course
            const departmentId = await resolveDepartmentId(app.course);
            console.log('Resolved Department ID:', departmentId, 'for course:', app.course);
            console.log('Department ID:', departmentId);

            // Create student record populated from submitted application fields
            const { data: newStudent, error: studentError } = await supabase
                .from('students')
                .insert(buildStudentPayloadFromApplication(app, studentId, departmentId))
                .select()
                .single();

            if (studentError) {
                console.error('Error creating student:', studentError);
                toast.error(`อนุมัติแล้ว แต่ไม่สามารถสร้างบัญชีนักศึกษาได้: ${studentError.message}`);
                return;
            }

            console.log('Student created:', newStudent);

            // Generate initial password & persist education_level metadata for student login
            const { initialPassword } = await studentAuthService.setupInitialStudentCredentials(
                newStudent.id,
                customPass || undefined,
                app.id,
                app.education_level || undefined
            );

            // Update application status
            await supabase
                .from('applications')
                .update({ status: 'student_created' })
                .eq('id', app.id);

            setCreatedAccountModal({
                studentId,
                studentName: `${app.first_name} ${app.last_name}`,
                initialPassword,
            });

            toast.success(`สร้างบัญชีนักศึกษาสำเร็จ! รหัส: ${studentId}`);
        } catch (error) {
            console.error('Auto create student error:', error);
            toast.error(`เกิดข้อผิดพลาด: ${getErrorMessage(error, 'ไม่ทราบสาเหตุ')}`);
        }
    };

    const generateStudentId = (course: string) => {
        const year = new Date().getFullYear().toString().slice(-2);
        const prefix = courseToDeptPrefix[course] || 'STU';
        const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        return `${prefix}${year}${random}`;
    };

    const filteredApplications = applications.filter(app => {
        const matchesSearch =
            `${app.first_name} ${app.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
            app.id_card.includes(searchTerm) ||
            app.phone.includes(searchTerm);

        const matchesStatus = statusFilter === 'all' || app.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const filteredTrash = trashItems.filter(item => {
        const app = item.data;
        const term = trashSearch.trim().toLowerCase();
        if (!term) return true;

        return (
            `${app.prefix || ''}${app.first_name} ${app.last_name}`.toLowerCase().includes(term) ||
            (app.id_card || '').includes(term) ||
            (app.phone || '').includes(term)
        );
    });

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('th-TH', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const printApplication = (app: Application) => {
        const courseText = courseLabels[app.course] || app.course;
        const levelText = app.education_level ? (educationLevelLabels[app.education_level] || app.education_level) : '-';
        const relationText = relationLabels[app.parent_relation] || app.parent_relation || '-';
        const addressText = getApplicationAddress(app.address);
        const birthText = formatThaiBirthDate(app.birth_date);

        openPrintableHtmlWindow({
            title: `ใบสมัครเรียน - ${app.prefix}${app.first_name} ${app.last_name}`,
            styles: `
                body { font-family: ${DOCUMENT_FONT_FAMILY}; font-size: 16pt; line-height: 1.45; padding: 36px; max-width: 800px; margin: 0 auto; color: #111; }
                h1 { text-align: center; color: #7c2d12; margin-bottom: 16px; font-size: 22pt; }
                .section { margin-bottom: 16px; padding: 14px; border: 1px solid #ddd; border-radius: 8px; }
                .section-title { font-weight: bold; color: #7c2d12; margin-bottom: 8px; font-size: 17pt; }
                .row { display: flex; margin-bottom: 6px; }
                .label { width: 170px; color: #555; flex-shrink: 0; }
                .value { flex: 1; font-weight: 500; white-space: pre-wrap; word-break: break-word; }
                .photos { display: flex; flex-wrap: wrap; gap: 20px; margin-top: 10px; }
                .photos img { width: 150px; height: auto; border-radius: 8px; }
                .status { display: inline-block; padding: 2px 12px; border-radius: 20px; font-size: 14pt; }
                .status.pending { background: #fef3c7; color: #92400e; }
                .status.approved { background: #d1fae5; color: #065f46; }
                .status.rejected { background: #fee2e2; color: #991b1b; }
                .status.student_created { background: #dbeafe; color: #1e40af; }
                @media print { body { padding: 16px; } }
            `,
            bodyHtml: `
                <h1>ใบสมัครเรียน วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต</h1>
                <p style="text-align: center;">สมัครเมื่อ: ${escapeHtml(formatDate(app.created_at))} | สถานะ: <span class="status ${escapeHtml(app.status)}">${escapeHtml(statusLabels[app.status]?.label || app.status)}</span></p>
                
                <div class="section">
                    <div class="section-title">สาขาวิชาที่สมัคร</div>
                    <div class="row"><span class="label">สาขาวิชา:</span><span class="value">${escapeHtml(courseText)}</span></div>
                    <div class="row"><span class="label">ระดับการศึกษา:</span><span class="value">${escapeHtml(levelText)}</span></div>
                    ${app.student_id_ref ? `<div class="row"><span class="label">รหัสนักศึกษาที่ออกให้:</span><span class="value">${escapeHtml(app.student_id_ref)}</span></div>` : ''}
                </div>
                
                <div class="section">
                    <div class="section-title">ข้อมูลส่วนตัว</div>
                    <div class="row"><span class="label">ชื่อ-นามสกุล:</span><span class="value">${escapeHtml(app.prefix)}${escapeHtml(app.first_name)} ${escapeHtml(app.last_name)}</span></div>
                    <div class="row"><span class="label">เลขบัตรประชาชน:</span><span class="value">${escapeHtml(app.id_card)}</span></div>
                    <div class="row"><span class="label">วัน/เดือน/ปีเกิด:</span><span class="value">${escapeHtml(birthText)}</span></div>
                    <div class="row"><span class="label">เบอร์โทร:</span><span class="value">${escapeHtml(app.phone)}</span></div>
                    <div class="row"><span class="label">อีเมล:</span><span class="value">${escapeHtml(app.email || '-')}</span></div>
                    <div class="row"><span class="label">Line ID:</span><span class="value">${escapeHtml(app.line_id || '-')}</span></div>
                    <div class="row"><span class="label">Facebook:</span><span class="value">${escapeHtml(app.facebook || '-')}</span></div>
                    <div class="row"><span class="label">ที่อยู่ปัจจุบัน:</span><span class="value">${escapeHtml(addressText)}</span></div>
                </div>
                
                <div class="section">
                    <div class="section-title">ข้อมูลผู้ปกครอง</div>
                    <div class="row"><span class="label">ชื่อผู้ปกครอง:</span><span class="value">${escapeHtml(app.parent_name)}</span></div>
                    <div class="row"><span class="label">ความสัมพันธ์:</span><span class="value">${escapeHtml(relationText)}</span></div>
                    <div class="row"><span class="label">เบอร์โทรผู้ปกครอง:</span><span class="value">${escapeHtml(app.parent_phone)}</span></div>
                    <div class="row"><span class="label">อาชีพผู้ปกครอง:</span><span class="value">${escapeHtml(app.parent_occupation || '-')}</span></div>
                </div>
                
                <div class="section">
                    <div class="section-title">ประวัติการศึกษา</div>
                    <div class="row"><span class="label">โรงเรียนเดิม:</span><span class="value">${escapeHtml(app.previous_school)}</span></div>
                    <div class="row"><span class="label">GPA:</span><span class="value">${escapeHtml(formatGpa(app.gpa))}</span></div>
                    <div class="row"><span class="label">ปีที่จบการศึกษา:</span><span class="value">${escapeHtml(app.graduation_year)}</span></div>
                </div>
                
                <div class="section">
                    <div class="section-title">ข้อมูลสุขภาพ</div>
                    <div class="row"><span class="label">โรคประจำตัว:</span><span class="value">${escapeHtml(app.chronic_disease || 'ไม่มี')}</span></div>
                    <div class="row"><span class="label">ประวัติแพ้ยา/อาหาร:</span><span class="value">${escapeHtml(app.allergies || 'ไม่มี')}</span></div>
                </div>
                
                <div class="section">
                    <div class="section-title">เอกสารแนบ</div>
                    <div class="photos">
                        ${app.photo_url ? `<div><p>รูปถ่ายผู้สมัคร</p><img src="${escapeHtml(app.photo_url)}" /></div>` : ''}
                        ${app.id_card_file_url ? `<div><p>สำเนาบัตรประชาชน</p>${isPdfFile(app.id_card_file_url) ? `<a href="${escapeHtml(app.id_card_file_url)}" target="_blank">เปิดไฟล์ PDF</a>` : `<img src="${escapeHtml(app.id_card_file_url)}" />`}</div>` : ''}
                        ${app.house_reg_file_url ? `<div><p>สำเนาทะเบียนบ้าน</p>${isPdfFile(app.house_reg_file_url) ? `<a href="${escapeHtml(app.house_reg_file_url)}" target="_blank">เปิดไฟล์ PDF</a>` : `<img src="${escapeHtml(app.house_reg_file_url)}" />`}</div>` : ''}
                        ${app.transcript_file_url ? `<div><p>ใบ ปพ.1 / ผลการเรียน</p>${isPdfFile(app.transcript_file_url) ? `<a href="${escapeHtml(app.transcript_file_url)}" target="_blank">เปิดไฟล์ PDF</a>` : `<img src="${escapeHtml(app.transcript_file_url)}" />`}</div>` : ''}
                        ${app.parent_id_file_url ? `<div><p>สำเนาบัตรประชาชนผู้ปกครอง</p>${isPdfFile(app.parent_id_file_url) ? `<a href="${escapeHtml(app.parent_id_file_url)}" target="_blank">เปิดไฟล์ PDF</a>` : `<img src="${escapeHtml(app.parent_id_file_url)}" />`}</div>` : ''}
                        ${app.medical_cert_file_url ? `<div><p>ใบรับรองแพทย์</p>${isPdfFile(app.medical_cert_file_url) ? `<a href="${escapeHtml(app.medical_cert_file_url)}" target="_blank">เปิดไฟล์ PDF</a>` : `<img src="${escapeHtml(app.medical_cert_file_url)}" />`}</div>` : ''}
                    </div>
                </div>
            `,
            onPopupBlocked: () => toast.error('โปรดอนุญาตให้เปิดหน้าต่าง Pop-up เพื่อพิมพ์ใบสมัคร'),
        });
    };

    return (
        <AdminLayout title="จัดการใบสมัคร">
            <div className="space-y-6">
                {/* Stats Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                        {
                            label: 'ทั้งหมด',
                            value: applications.length,
                            sub: 'ใบสมัครในระบบ',
                            icon: FileText,
                            dot: 'bg-slate-400',
                        },
                        {
                            label: 'รอตรวจสอบ',
                            value: applications.filter(a => a.status === 'pending').length,
                            sub: 'รอดำเนินการ',
                            icon: Clock,
                            dot: 'bg-amber-500',
                        },
                        {
                            label: 'อนุมัติแล้ว',
                            value: applications.filter(a => a.status === 'approved').length,
                            sub: 'ผ่านการพิจารณา',
                            icon: CheckCircle2,
                            dot: 'bg-emerald-500',
                        },
                        {
                            label: 'ไม่อนุมัติ',
                            value: applications.filter(a => a.status === 'rejected').length,
                            sub: 'ไม่ผ่านเกณฑ์',
                            icon: XCircle,
                            dot: 'bg-rose-500',
                        },
                    ].map((stat) => (
                        <div
                            key={stat.label}
                            className="bg-white/85 dark:bg-slate-900/70 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-xl p-4 sm:p-5 shadow-sm hover:border-primary/30 transition-colors "
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                        <span className={`w-1.5 h-1.5 rounded-full ${stat.dot}`} />
                                        <p className="text-xs font-medium text-muted-foreground truncate">{stat.label}</p>
                                    </div>
                                    <p className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight tabular-nums mt-1.5">
                                        {stat.value}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground/80 mt-1">{stat.sub}</p>
                                </div>
                                <div className="w-10 h-10 rounded-lg bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200/70 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                                    <stat.icon className="w-5 h-5" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Search and Filter */}
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                        <input
                            type="text"
                            placeholder="ค้นหาชื่อ, เลขบัตร, เบอร์โทร..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200/80 dark:border-white/10 rounded-lg bg-white/85 dark:bg-slate-900/70 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/25 "
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-4 py-2 text-sm border border-slate-200/80 dark:border-white/10 rounded-lg bg-white/85 dark:bg-slate-900/70 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/25 "
                    >
                        <option value="all" className="bg-background text-foreground">ทุกสถานะ</option>
                        <option value="pending" className="bg-background text-foreground">รอตรวจสอบ</option>
                        <option value="approved" className="bg-background text-foreground">อนุมัติแล้ว</option>
                        <option value="rejected" className="bg-background text-foreground">ไม่อนุมัติ</option>
                    </select>
                    <button
                        type="button"
                        onClick={handleOpenTrash}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium border border-rose-200/80 dark:border-rose-500/20 rounded-lg bg-rose-50/70 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300 hover:bg-rose-100/80 dark:hover:bg-rose-950/35 transition-colors cursor-pointer"
                        title="ดูประวัติใบสมัครที่ถูกลบและกู้คืน"
                    >
                        <Trash2 size={16} />
                        <span>ถังขยะ</span>
                        {trashCount > 0 && (
                            <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-bold inline-flex items-center justify-center">
                                {trashCount}
                            </span>
                        )}
                    </button>
                    <button
                        type="button"
                        disabled={filteredApplications.length === 0}
                        onClick={async () => {
                            await exportTableToPdf(
                                filteredApplications.map((app, i) => ({
                                    no: i + 1,
                                    date: formatDate(app.created_at),
                                    fullname: `${app.prefix}${app.first_name} ${app.last_name}`,
                                    course: courseLabels[app.course] || app.course,
                                    level: app.education_level ? (educationLevelLabels[app.education_level] || app.education_level) : '-',
                                    phone: app.phone,
                                    status: app.status === 'pending' ? 'รอตรวจสอบ' : app.status === 'approved' ? 'อนุมัติแล้ว' : app.status === 'student_created' ? 'สร้างบัญชีแล้ว' : 'ไม่อนุมัติ',
                                })),
                                [
                                    { header: 'ลำดับ', key: 'no' },
                                    { header: 'วันที่สมัคร', key: 'date' },
                                    { header: 'ชื่อ-นามสกุล', key: 'fullname' },
                                    { header: 'สาขาวิชา', key: 'course' },
                                    { header: 'ระดับ', key: 'level' },
                                    { header: 'เบอร์โทร', key: 'phone' },
                                    { header: 'สถานะ', key: 'status' },
                                ],
                                {
                                    title: 'รายงานรายชื่อผู้สมัครเรียน P-BAC',
                                    subtitle: `จำนวนทั้งหมด ${filteredApplications.length} รายการ`,
                                    filename: 'applications_list',
                                }
                            );
                            toast.success('ดาวน์โหลดไฟล์ PDF เรียบร้อยแล้ว');
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium border border-slate-200/80 dark:border-white/10 rounded-lg bg-white/85 dark:bg-slate-900/70 text-foreground hover:bg-muted/60 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                        <FileDown size={16} />
                        <span>PDF</span>
                    </button>
                    <button
                        type="button"
                        disabled={filteredApplications.length === 0}
                        onClick={() => {
                            exportTableToExcel(
                                filteredApplications.map((app, i) => ({
                                    no: i + 1,
                                    date: formatDate(app.created_at),
                                    fullname: `${app.prefix}${app.first_name} ${app.last_name}`,
                                    id_card: app.id_card,
                                    course: courseLabels[app.course] || app.course,
                                    level: app.education_level ? (educationLevelLabels[app.education_level] || app.education_level) : '-',
                                    phone: app.phone,
                                    email: app.email || '-',
                                    status: app.status === 'pending' ? 'รอตรวจสอบ' : app.status === 'approved' ? 'อนุมัติแล้ว' : app.status === 'student_created' ? 'สร้างบัญชีแล้ว' : 'ไม่อนุมัติ',
                                })),
                                [
                                    { header: 'ลำดับ', key: 'no' },
                                    { header: 'วันที่สมัคร', key: 'date' },
                                    { header: 'ชื่อ-นามสกุล', key: 'fullname' },
                                    { header: 'เลขบัตรประชาชน', key: 'id_card' },
                                    { header: 'สาขาวิชา', key: 'course' },
                                    { header: 'ระดับ', key: 'level' },
                                    { header: 'เบอร์โทร', key: 'phone' },
                                    { header: 'อีเมล', key: 'email' },
                                    { header: 'สถานะ', key: 'status' },
                                ],
                                { filename: 'applications_list', sheetName: 'Applications' }
                            );
                            toast.success('ดาวน์โหลดไฟล์ Excel เรียบร้อยแล้ว');
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium border border-slate-200/80 dark:border-white/10 rounded-lg bg-white/85 dark:bg-slate-900/70 text-foreground hover:bg-muted/60 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                        <FileDown size={16} />
                        <span>Excel</span>
                    </button>
                </div>

                {/* Applications Table */}
                <div className="bg-white/85 dark:bg-slate-900/70 backdrop-blur-xl rounded-xl shadow-sm border border-slate-200/80 dark:border-white/10 overflow-hidden ">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-slate-50/90 dark:bg-white/[0.03] border-b border-slate-200/80 dark:border-white/10">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">วันที่สมัคร</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">ชื่อ-นามสกุล</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">สาขา</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">เบอร์โทร</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">สถานะ</th>
                                    <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">จัดการ</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
                                {loading ? (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                                            กำลังโหลด...
                                        </td>
                                    </tr>
                                ) : filteredApplications.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                                            ไม่พบข้อมูลใบสมัคร
                                        </td>
                                    </tr>
                                ) : (
                                    filteredApplications.map((app) => (
                                        <tr key={app.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="px-4 py-3 text-sm">
                                                {formatDate(app.created_at)}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    {app.photo_url && (
                                                        <img
                                                            src={app.photo_url}
                                                            alt=""
                                                            className="w-10 h-10 rounded-full object-cover"
                                                        />
                                                    )}
                                                    <div>
                                                        <p className="font-medium">{app.prefix}{app.first_name} {app.last_name}</p>
                                                        <p className="text-sm text-muted-foreground md:hidden">
                                                            {courseLabels[app.course] || app.course}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-sm hidden md:table-cell">
                                                <div>{courseLabels[app.course] || app.course}</div>
                                                {app.education_level && (
                                                    <div className="text-xs text-muted-foreground">{app.education_level}</div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-sm hidden md:table-cell">{app.phone}</td>
                                            <td className="px-4 py-3">
                                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${statusLabels[app.status]?.color || 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border border-slate-500/25'}`}>
                                                    <span className={`w-1.5 h-1.5 rounded-full ${statusLabels[app.status]?.dot || 'bg-slate-400'}`} />
                                                    {statusLabels[app.status]?.label || app.status}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <div className="flex items-center justify-center gap-1">
                                                    <button
                                                        onClick={() => setSelectedApp(app)}
                                                        className="p-2 hover:bg-muted rounded-lg transition-colors"
                                                        title="ดูรายละเอียด"
                                                    >
                                                        <Eye size={18} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleOpenDeleteDialog(app)}
                                                        className="p-2 hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-lg transition-colors"
                                                        title="ลบใบสมัคร (เก็บประวัติในถังขยะ)"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Application Detail Modal */}
            <Dialog open={!!selectedApp} onOpenChange={() => setSelectedApp(null)}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>รายละเอียดใบสมัคร</DialogTitle>
                    </DialogHeader>

                    {selectedApp && (
                        <div className="space-y-6">
                            {/* Photo and Basic Info */}
                            <div className="flex items-start gap-4">
                                {selectedApp.photo_url && (
                                    <img
                                        src={selectedApp.photo_url}
                                        alt=""
                                        className="w-24 h-24 rounded-lg object-cover border border-border/50 shrink-0"
                                    />
                                )}
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-xl font-semibold">
                                        {selectedApp.prefix}{selectedApp.first_name} {selectedApp.last_name}
                                    </h3>
                                    <p className="text-muted-foreground">
                                        สมัครสาขา: {courseLabels[selectedApp.course] || selectedApp.course}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        ระดับการศึกษา: {selectedApp.education_level ? (educationLevelLabels[selectedApp.education_level] || selectedApp.education_level) : '-'}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        สมัครเมื่อ: {formatDate(selectedApp.created_at)}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2 mt-2">
                                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${statusLabels[selectedApp.status]?.color || 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border border-slate-500/25'}`}>
                                            <span className={`w-1.5 h-1.5 rounded-full ${statusLabels[selectedApp.status]?.dot || 'bg-slate-400'}`} />
                                            {statusLabels[selectedApp.status]?.label || selectedApp.status}
                                        </span>
                                        {selectedApp.student_id_ref && (
                                            <span className="inline-block px-3 py-1 rounded-full text-xs font-mono font-semibold bg-primary/10 text-primary dark:text-amber-300 border border-primary/25 dark:border-amber-500/30">
                                                รหัส: {selectedApp.student_id_ref}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Course & Education Level */}
                            <div className="p-4 bg-muted/30 rounded-lg">
                                <h4 className="font-semibold mb-3">สาขาวิชาที่สมัคร</h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-sm text-muted-foreground">สาขาวิชาที่ต้องการสมัคร</p>
                                        <p className="font-medium">{courseLabels[selectedApp.course] || selectedApp.course}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">ระดับการศึกษา</p>
                                        <p className="font-medium">
                                            {selectedApp.education_level
                                                ? (educationLevelLabels[selectedApp.education_level] || selectedApp.education_level)
                                                : '-'}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Personal Info */}
                            <div className="p-4 bg-muted/30 rounded-lg">
                                <h4 className="font-semibold mb-3">ข้อมูลส่วนตัว</h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-sm text-muted-foreground">คำนำหน้า</p>
                                        <p className="font-medium">{selectedApp.prefix || '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">ชื่อ - นามสกุล</p>
                                        <p className="font-medium">{selectedApp.first_name} {selectedApp.last_name}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">เลขบัตรประจำตัวประชาชน</p>
                                        <p className="font-medium font-mono">{selectedApp.id_card}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">วัน/เดือน/ปีเกิด</p>
                                        <p className="font-medium">{formatThaiBirthDate(selectedApp.birth_date)}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">เบอร์โทรศัพท์</p>
                                        <p className="font-medium font-mono">{selectedApp.phone}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">อีเมล</p>
                                        <p className="font-medium break-all">{selectedApp.email || '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">Line ID</p>
                                        <p className="font-medium">{selectedApp.line_id || '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">Facebook</p>
                                        <p className="font-medium break-words">{selectedApp.facebook || '-'}</p>
                                    </div>
                                    <div className="sm:col-span-2">
                                        <p className="text-sm text-muted-foreground">ที่อยู่ปัจจุบัน</p>
                                        <p className="font-medium whitespace-pre-wrap break-words">
                                            {getApplicationAddress(selectedApp.address)}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Parent Info */}
                            <div className="p-4 bg-muted/30 rounded-lg">
                                <h4 className="font-semibold mb-3">ข้อมูลผู้ปกครอง</h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-sm text-muted-foreground">ชื่อ-นามสกุล ผู้ปกครอง</p>
                                        <p className="font-medium">{selectedApp.parent_name}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">ความสัมพันธ์</p>
                                        <p className="font-medium">
                                            {relationLabels[selectedApp.parent_relation] || selectedApp.parent_relation || '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">เบอร์โทรศัพท์ผู้ปกครอง</p>
                                        <p className="font-medium font-mono">{selectedApp.parent_phone}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">อาชีพผู้ปกครอง</p>
                                        <p className="font-medium">{selectedApp.parent_occupation || '-'}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Education */}
                            <div className="p-4 bg-muted/30 rounded-lg">
                                <h4 className="font-semibold mb-3">ประวัติการศึกษา</h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="sm:col-span-2">
                                        <p className="text-sm text-muted-foreground">โรงเรียนเดิม</p>
                                        <p className="font-medium">{selectedApp.previous_school}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">เกรดเฉลี่ยสะสม (GPA)</p>
                                        <p className="font-medium font-mono">{formatGpa(selectedApp.gpa)}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">ปีที่จบการศึกษา (พ.ศ.)</p>
                                        <p className="font-medium font-mono">{selectedApp.graduation_year}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Health Info */}
                            <div className="p-4 bg-muted/30 rounded-lg">
                                <h4 className="font-semibold mb-3">ข้อมูลสุขภาพ</h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-sm text-muted-foreground">โรคประจำตัว</p>
                                        <p className="font-medium">{selectedApp.chronic_disease || 'ไม่มี'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">ประวัติการแพ้ยา/อาหาร</p>
                                        <p className="font-medium">{selectedApp.allergies || 'ไม่มี'}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Documents */}
                            <div className="p-4 bg-muted/30 rounded-lg">
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                    <h4 className="font-semibold">เอกสารประกอบการสมัคร</h4>
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            const filesToDownload = [
                                                { prefix: 'photo', url: selectedApp.photo_url },
                                                { prefix: 'idcard', url: selectedApp.id_card_file_url },
                                                { prefix: 'housereg', url: selectedApp.house_reg_file_url },
                                                { prefix: 'transcript', url: selectedApp.transcript_file_url },
                                                { prefix: 'parent_id', url: selectedApp.parent_id_file_url },
                                                { prefix: 'medical', url: selectedApp.medical_cert_file_url },
                                            ].filter(f => Boolean(f.url));

                                            if (filesToDownload.length === 0) {
                                                toast.error('ผู้สมัครยังไม่มีไฟล์เอกสารแนบในระบบ');
                                                return;
                                            }
                                            toast.success(`กำลังดาวน์โหลดเอกสารแนบ ${filesToDownload.length} รายการ...`);
                                            for (const f of filesToDownload) {
                                                const ext = inferFileExtension(f.url, isPdfFile(f.url) ? 'pdf' : 'jpg');
                                                await downloadRemoteOrLocalFile(f.url, `${f.prefix}_${selectedApp.first_name}_${selectedApp.last_name}.${ext}`);
                                            }
                                        }}
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-primary/15 text-primary hover:bg-primary/25 transition-colors cursor-pointer"
                                    >
                                        <Download size={13} />
                                        <span>ดาวน์โหลดเอกสารทั้งหมด</span>
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {[
                                        {
                                            label: 'รูปถ่ายผู้สมัคร',
                                            url: selectedApp.photo_url,
                                            filePrefix: 'photo',
                                            downloadLabel: 'ดาวน์โหลดรูป',
                                            emptyLabel: 'ไม่มีรูปถ่าย',
                                        },
                                        {
                                            label: 'สำเนาบัตรประชาชน',
                                            url: selectedApp.id_card_file_url,
                                            filePrefix: 'idcard',
                                            downloadLabel: 'ดาวน์โหลดสำเนาบัตร',
                                            emptyLabel: 'ไม่มีเอกสารแนบ',
                                        },
                                        {
                                            label: 'สำเนาทะเบียนบ้าน',
                                            url: selectedApp.house_reg_file_url,
                                            filePrefix: 'housereg',
                                            downloadLabel: 'ดาวน์โหลดสำเนาทะเบียนบ้าน',
                                            emptyLabel: 'ไม่มีเอกสารแนบ',
                                        },
                                        {
                                            label: 'ใบ ปพ.1 / ใบรับรองผลการเรียน',
                                            url: selectedApp.transcript_file_url,
                                            filePrefix: 'transcript',
                                            downloadLabel: 'ดาวน์โหลดใบ ปพ.1',
                                            emptyLabel: 'ไม่มีเอกสารแนบ',
                                        },
                                        {
                                            label: 'สำเนาบัตรประชาชนผู้ปกครอง',
                                            url: selectedApp.parent_id_file_url,
                                            filePrefix: 'parent_id',
                                            downloadLabel: 'ดาวน์โหลดสำเนาบัตรผู้ปกครอง',
                                            emptyLabel: 'ไม่มีเอกสารแนบ',
                                        },
                                        {
                                            label: 'ใบรับรองแพทย์',
                                            url: selectedApp.medical_cert_file_url,
                                            filePrefix: 'medical',
                                            downloadLabel: 'ดาวน์โหลดใบรับรองแพทย์',
                                            emptyLabel:
                                                selectedApp.chronic_disease && selectedApp.chronic_disease.trim() !== 'ไม่มี'
                                                    ? 'ไม่ได้แนบเอกสาร'
                                                    : 'ไม่ได้แนบ (ไม่มีโรคประจำตัว)',
                                        },
                                    ].map((doc) => {
                                        const isPdf = isPdfFile(doc.url);
                                        const ext = inferFileExtension(doc.url, isPdf ? 'pdf' : 'jpg');
                                        const suggestedName = `${doc.filePrefix}_${selectedApp.first_name}_${selectedApp.last_name}.${ext}`;
                                        return (
                                            <div key={doc.filePrefix}>
                                                <p className="text-sm text-muted-foreground mb-2">{doc.label}</p>
                                                {doc.url ? (
                                                    <div className="space-y-2">
                                                        <a href={doc.url} target="_blank" rel="noopener noreferrer" className="block">
                                                            {isPdf ? (
                                                                <div className="w-full max-w-[200px] h-32 bg-red-500/10 dark:bg-red-950/30 flex flex-col items-center justify-center gap-1.5 p-3 rounded-lg border border-red-200 dark:border-red-900/40 text-center hover:bg-red-500/20 transition-colors">
                                                                    <i className="fa-solid fa-file-pdf text-3xl text-red-500" />
                                                                    <span className="text-xs font-medium text-red-600 dark:text-red-400">คลิกเพื่อดูไฟล์ PDF</span>
                                                                </div>
                                                            ) : (
                                                                <img
                                                                    src={doc.url}
                                                                    alt={doc.label}
                                                                    className="w-full max-w-[200px] h-auto rounded-lg border shadow-sm hover:opacity-80 transition-opacity cursor-pointer"
                                                                />
                                                            )}
                                                        </a>
                                                        <button
                                                            type="button"
                                                            onClick={async () => {
                                                                const res = await downloadRemoteOrLocalFile(doc.url, suggestedName);
                                                                if (res.ok) {
                                                                    toast.success(`เริ่มดาวน์โหลด "${res.fileName || suggestedName}" แล้ว`);
                                                                } else {
                                                                    toast.error(res.error || 'ไม่สามารถดาวน์โหลดไฟล์ได้');
                                                                }
                                                            }}
                                                            className="inline-flex items-center gap-1 text-sm text-primary hover:underline cursor-pointer"
                                                        >
                                                            <Download size={14} />
                                                            {doc.downloadLabel}
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <p className="text-sm text-muted-foreground/80 italic">{doc.emptyLabel}</p>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex flex-wrap justify-between gap-3 pt-4 border-t">
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        onClick={() => printApplication(selectedApp)}
                                        className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors"
                                    >
                                        <Printer size={18} />
                                        พิมพ์ใบสมัคร
                                    </button>
                                    <button
                                        onClick={() => handleOpenDeleteDialog(selectedApp)}
                                        className="flex items-center gap-2 px-4 py-2 bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/25 rounded-lg hover:bg-rose-500/20 transition-colors"
                                        title="ลบใบสมัคร (เก็บประวัติในถังขยะ)"
                                    >
                                        <Trash2 size={18} />
                                        ลบใบสมัคร
                                    </button>
                                </div>
                                <div className="flex flex-wrap gap-3">
                                    {selectedApp.status === 'pending' && (
                                        <>
                                            <button
                                                onClick={() => updateStatus(selectedApp.id, 'rejected')}
                                                className="flex items-center gap-2 px-4 py-2 bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/25 rounded-lg hover:bg-rose-500/20 transition-colors"
                                            >
                                                <X size={18} />
                                                ไม่อนุมัติ
                                            </button>
                                            <button
                                                onClick={() => handleOpenApprovalDialog(selectedApp)}
                                                className="flex items-center gap-2 px-4 py-2 bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors font-medium shadow-sm"
                                            >
                                                <Check size={18} />
                                                อนุมัติ & กำหนดรหัสนักศึกษา
                                            </button>
                                        </>
                                    )}
                                    {selectedApp.status === 'approved' && (
                                        <>
                                            <button
                                                onClick={() => handleOpenApprovalDialog(selectedApp)}
                                                disabled={approvalDialog.isSubmitting}
                                                className="flex items-center gap-2 px-4 py-2 bg-sky-700 text-white rounded-lg hover:bg-sky-800 transition-colors disabled:opacity-50 font-medium"
                                            >
                                                <UserPlus size={18} />
                                                กำหนดรหัส & สร้างบัญชีนักศึกษา
                                            </button>
                                            <button
                                                onClick={() => updateStatus(selectedApp.id, 'pending')}
                                                className="flex items-center gap-2 px-4 py-2 bg-muted text-foreground border border-border rounded-lg hover:bg-muted/80 transition-colors"
                                            >
                                                <i className="fa-solid fa-rotate-left" />
                                                รีเซ็ตสถานะ
                                            </button>
                                        </>
                                    )}
                                    {selectedApp.status === 'student_created' && (
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <div className="flex items-center gap-2 px-3.5 py-2 bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/25 rounded-lg text-xs font-semibold">
                                                <Check size={16} />
                                                สร้างบัญชีแล้ว {selectedApp.student_id_ref && `(${selectedApp.student_id_ref})`}
                                            </div>
                                            <Link
                                                to="/dashboard/students"
                                                className="flex items-center gap-1.5 px-3 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 rounded-lg text-xs font-medium border border-amber-500/25 transition-colors"
                                            >
                                                <KeyRound size={14} />
                                                จัดการ / เปลี่ยนรหัสนักศึกษา
                                            </Link>
                                        </div>
                                    )}
                                    {selectedApp.status === 'rejected' && (
                                        <button
                                            onClick={() => updateStatus(selectedApp.id, 'pending')}
                                            className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25 rounded-lg hover:bg-amber-500/20 transition-colors"
                                        >
                                            รีเซ็ตสถานะ
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
            {/* Approval & Student ID Assignment Dialog */}
            <Dialog open={approvalDialog.isOpen} onOpenChange={(open) => !open && setApprovalDialog(prev => ({ ...prev, isOpen: false }))}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-xl text-emerald-700 dark:text-emerald-400">
                            <Check className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                            อนุมัติใบสมัครและกำหนดรหัสนักศึกษา
                        </DialogTitle>
                    </DialogHeader>
                    {approvalDialog.app && (
                        <div className="space-y-4 pt-2">
                            <div className="bg-muted/40 border border-border rounded-xl p-3.5 space-y-1.5 ">
                                <div className="text-sm font-semibold text-foreground">
                                    {approvalDialog.app.first_name} {approvalDialog.app.last_name}
                                </div>
                                <div className="text-xs text-muted-foreground flex items-center justify-between gap-2">
                                    <span>สาขาวิชา: <strong className="text-foreground">{courseLabels[approvalDialog.app.course] || approvalDialog.app.course}</strong></span>
                                    <span>เลขบัตร ปชช.: <strong className="text-foreground font-mono">{approvalDialog.app.id_card}</strong></span>
                                </div>
                            </div>

                            {/* Student ID input with custom/edit support */}
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-foreground">
                                    รหัสนักศึกษา (Student ID) *
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={approvalDialog.studentId}
                                        onChange={(e) => setApprovalDialog(p => ({ ...p, studentId: e.target.value }))}
                                        placeholder="เช่น 680001 หรือ DIGB26xxxx"
                                        className="flex-1 px-3 py-2 border border-border bg-background rounded-lg font-mono font-bold text-sm text-primary dark:text-amber-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 "
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setApprovalDialog(p => ({ ...p, studentId: generateStudentId(approvalDialog.app!.course) }))}
                                        title="สุ่มรหัสใหม่ตามสาขา"
                                        className="px-3 py-1.5 text-xs bg-muted hover:bg-muted/80 text-foreground border border-border rounded-lg flex items-center gap-1 shrink-0 transition-colors"
                                    >
                                        <RefreshCw size={13} />
                                        สุ่มใหม่
                                    </button>
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    สามารถแก้ไขเปลี่ยนเป็นรหัสนักศึกษาจริงตามระเบียบของวิทยาลัยได้ทันที
                                </p>
                            </div>

                            {/* Initial Password */}
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-foreground">
                                    รหัสผ่านเริ่มต้น (Initial Password) *
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={approvalDialog.initialPassword}
                                        onChange={(e) => setApprovalDialog(p => ({ ...p, initialPassword: e.target.value }))}
                                        placeholder="อย่างน้อย 8 ตัวอักษร"
                                        className="flex-1 px-3 py-2 border border-border bg-background rounded-lg font-mono font-semibold text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/25 "
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setApprovalDialog(p => ({ ...p, initialPassword: generateStudentPassword() }))}
                                        title="สุ่มรหัสผ่านเริ่มต้น"
                                        className="px-3 py-1.5 text-xs bg-muted hover:bg-muted/80 text-foreground border border-border rounded-lg flex items-center gap-1 shrink-0 transition-colors"
                                    >
                                        <RefreshCw size={13} />
                                        สุ่มรหัส
                                    </button>
                                </div>
                            </div>

                            <div className="flex gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setApprovalDialog(p => ({ ...p, isOpen: false }))}
                                    className="flex-1 py-2.5 bg-muted hover:bg-muted/80 text-foreground border border-border rounded-lg font-medium text-sm transition-colors"
                                >
                                    ยกเลิก
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmApproval}
                                    disabled={approvalDialog.isSubmitting}
                                    className="flex-1 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2"
                                >
                                    {approvalDialog.isSubmitting ? 'กำลังบันทึก...' : 'ยืนยันอนุมัติและสร้างบัญชี'}
                                </button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Account Created Success Dialog */}
            <Dialog open={!!createdAccountModal} onOpenChange={(open) => !open && setCreatedAccountModal(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-xl text-emerald-700 dark:text-emerald-400">
                            <KeyRound className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                            สร้างบัญชีนักศึกษาสำเร็จ!
                        </DialogTitle>
                    </DialogHeader>
                    {createdAccountModal && (
                        <div className="space-y-4 pt-2">
                            <p className="text-sm text-muted-foreground">
                                บัญชีของ <span className="font-semibold text-foreground">{createdAccountModal.studentName}</span> ถูกสร้างเรียบร้อยแล้ว นักศึกษาสามารถใช้ข้อมูลด้านล่างเข้าสู่ระบบได้ทันที:
                            </p>
                            <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-4 space-y-3">
                                <div>
                                    <div className="text-xs text-muted-foreground">รหัสนักศึกษา (Username)</div>
                                    <div className="text-2xl font-mono font-bold text-emerald-700 dark:text-emerald-300 tracking-wider">
                                        {createdAccountModal.studentId}
                                    </div>
                                </div>
                                <div className="border-t border-emerald-500/20 pt-2">
                                    <div className="text-xs text-muted-foreground">รหัสผ่านเข้าสู่ระบบเริ่มต้น (Initial Password)</div>
                                    <div className="text-2xl font-mono font-bold text-sky-700 dark:text-sky-300 tracking-wider">
                                        {createdAccountModal.initialPassword}
                                    </div>
                                    <div className="text-xs text-muted-foreground mt-1">
                                        * นักศึกษาสามารถเข้าสู่ระบบแล้วเปลี่ยนรหัสผ่านเองได้ในภายหลัง
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col gap-2 pt-2">
                                <button
                                    onClick={() => {
                                        const textToCopy = `ข้อมูลเข้าสู่ระบบ P-BAC สำหรับนักศึกษาใหม่\nชื่อ-นามสกุล: ${createdAccountModal.studentName}\nรหัสนักศึกษา (Username): ${createdAccountModal.studentId}\nรหัสผ่านเริ่มต้น (Password): ${createdAccountModal.initialPassword}\nเข้าสู่ระบบได้ที่: ${window.location.origin}${withBase('/student-login')}`;
                                        navigator.clipboard.writeText(textToCopy);
                                        toast.success('คัดลอกข้อมูลเข้าสู่ระบบไปยังคลิปบอร์ดแล้ว');
                                    }}
                                    className="w-full flex items-center justify-center gap-2 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-medium rounded-lg transition-colors"
                                >
                                    <Copy size={16} />
                                    คัดลอกข้อมูลส่งให้นักศึกษา
                                </button>
                                <button
                                    onClick={() => setCreatedAccountModal(null)}
                                    className="w-full py-2 bg-muted hover:bg-muted/80 text-foreground border border-border font-medium rounded-lg transition-colors"
                                >
                                    ปิดหน้าต่าง
                                </button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Delete Application Dialog (move to trash) */}
            <Dialog
                open={deleteDialog.isOpen}
                onOpenChange={(open) => {
                    if (!open && !deleteDialog.isSubmitting) {
                        setDeleteDialog({ isOpen: false, app: null, reason: '', isSubmitting: false, error: null });
                    }
                }}
            >
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-xl text-rose-700 dark:text-rose-300">
                            <Trash2 className="w-6 h-6" />
                            ย้ายใบสมัครไปถังขยะ
                        </DialogTitle>
                    </DialogHeader>

                    {deleteDialog.app && (
                        <div className="space-y-4 pt-2">
                            <div className="bg-muted/40 border border-border rounded-xl p-3.5 space-y-1.5">
                                <div className="text-sm font-semibold text-foreground">
                                    {deleteDialog.app.prefix}{deleteDialog.app.first_name} {deleteDialog.app.last_name}
                                </div>
                                <div className="text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2">
                                    <span>
                                        สาขาวิชา:{' '}
                                        <strong className="text-foreground">
                                            {courseLabels[deleteDialog.app.course] || deleteDialog.app.course}
                                        </strong>
                                    </span>
                                    <span>
                                        สถานะ:{' '}
                                        <strong className="text-foreground">
                                            {statusLabels[deleteDialog.app.status]?.label || deleteDialog.app.status}
                                        </strong>
                                    </span>
                                </div>
                            </div>

                            <p className="text-sm text-muted-foreground">
                                ใบสมัครจะถูกย้ายไปเก็บไว้ใน <strong className="text-foreground">ถังขยะใบสมัคร</strong>{' '}
                                และสามารถกู้คืนกลับมาได้ภายหลัง
                            </p>

                            {deleteDialog.app.status === 'student_created' && (
                                <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                                    <span>
                                        ใบสมัครนี้สร้างบัญชีนักศึกษาแล้ว การลบจะไม่ลบบัญชีนักศึกษา
                                        หรือผลการเรียนที่เกี่ยวข้อง
                                    </span>
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-foreground">
                                    เหตุผลการลบ (ไม่บังคับ)
                                </label>
                                <textarea
                                    value={deleteDialog.reason}
                                    onChange={(e) => setDeleteDialog(prev => ({ ...prev, reason: e.target.value }))}
                                    rows={3}
                                    placeholder="เช่น ผู้สมัครขอถอนใบสมัคร / ข้อมูลซ้ำ / กรอกข้อมูลผิด"
                                    className="w-full px-3 py-2 border border-border bg-background rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/25 resize-none"
                                />
                            </div>

                            {deleteDialog.error && (
                                <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-800 dark:text-rose-200">
                                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                                    <span className="break-words">{deleteDialog.error}</span>
                                </div>
                            )}

                            <div className="flex gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setDeleteDialog({ isOpen: false, app: null, reason: '', isSubmitting: false, error: null })}
                                    disabled={deleteDialog.isSubmitting}
                                    className="flex-1 py-2.5 bg-muted hover:bg-muted/80 text-foreground border border-border rounded-lg font-medium text-sm transition-colors disabled:opacity-50"
                                >
                                    ยกเลิก
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmDelete}
                                    disabled={deleteDialog.isSubmitting}
                                    className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                                >
                                    {deleteDialog.isSubmitting ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" />
                                            กำลังย้าย...
                                        </>
                                    ) : (
                                        <>
                                            <Trash2 size={16} />
                                            ยืนยันลบ
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Application Trash Bin Dialog */}
            <Dialog open={trashOpen} onOpenChange={(open) => { setTrashOpen(open); if (!open) setTrashSearch(''); }}>
                <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex flex-wrap items-center gap-2 text-xl">
                            <Trash2 className="w-6 h-6 text-rose-600 dark:text-rose-400" />
                            ถังขยะใบสมัคร
                            {trashItems.length > 0 && (
                                <span className="inline-flex items-center rounded-full bg-rose-500/10 border border-rose-500/25 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                                    {trashItems.length} รายการ
                                </span>
                            )}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4 pt-1">
                        <div className="flex flex-col sm:flex-row gap-2">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                                <input
                                    type="text"
                                    placeholder="ค้นหาชื่อ, เลขบัตร, เบอร์โทรในถังขยะ..."
                                    value={trashSearch}
                                    onChange={(e) => setTrashSearch(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200/80 dark:border-white/10 rounded-lg bg-white/85 dark:bg-slate-900/70 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/25"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={handleClearTrash}
                                disabled={trashItems.length === 0 || trashLoading}
                                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium border border-rose-200/80 dark:border-rose-500/20 rounded-lg bg-rose-50/70 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300 hover:bg-rose-100/80 dark:hover:bg-rose-950/35 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <Trash2 size={16} />
                                ล้างถังขยะทั้งหมด
                            </button>
                        </div>

                        {trashError && (
                            <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                                <span>{trashError}</span>
                            </div>
                        )}

                        <div className="bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10 rounded-xl overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[900px]">
                                    <thead className="bg-slate-50/90 dark:bg-white/[0.03] border-b border-slate-200/80 dark:border-white/10">
                                        <tr>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">วันที่ลบ</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">ผู้สมัคร</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">สาขา</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">สถานะเดิม</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">ลบโดย / เหตุผล</th>
                                            <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">จัดการ</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
                                        {trashLoading ? (
                                            <tr>
                                                <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                                                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
                                                    กำลังโหลดถังขยะ...
                                                </td>
                                            </tr>
                                        ) : filteredTrash.length === 0 ? (
                                            <tr>
                                                <td colSpan={6} className="px-4 py-12 text-center">
                                                    <Trash2 className="w-9 h-9 mx-auto mb-2 text-muted-foreground/40" />
                                                    <p className="text-sm font-medium text-foreground">
                                                        {trashItems.length === 0 ? 'ยังไม่มีใบสมัครในถังขยะ' : 'ไม่พบรายการที่ค้นหา'}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground mt-1">
                                                        {trashItems.length === 0
                                                            ? 'เมื่อลบใบสมัคร ระบบจะเก็บประวัติไว้ที่นี่เพื่อให้กู้คืนได้'
                                                            : 'ลองเปลี่ยนคำค้นหา หรือล้างคำค้นหาเพื่อดูรายการทั้งหมด'}
                                                    </p>
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredTrash.map((item) => {
                                                const app = item.data;
                                                const status = statusLabels[app.status];
                                                return (
                                                    <tr key={item.id} className="hover:bg-muted/30 transition-colors align-top">
                                                        <td className="px-4 py-3 text-sm whitespace-nowrap">
                                                            {formatDate(item.deleted_at)}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <div className="flex items-center gap-3">
                                                                {app.photo_url && (
                                                                    <img
                                                                        src={app.photo_url}
                                                                        alt=""
                                                                        className="w-9 h-9 rounded-full object-cover grayscale"
                                                                    />
                                                                )}
                                                                <div>
                                                                    <p className="font-medium">{app.prefix}{app.first_name} {app.last_name}</p>
                                                                    <p className="text-xs text-muted-foreground">
                                                                        สมัครเมื่อ {formatDate(app.created_at)}
                                                                    </p>
                                                                    <p className="text-xs text-muted-foreground font-mono">{app.phone}</p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3 text-sm">
                                                            <div>{courseLabels[app.course] || app.course}</div>
                                                            {app.education_level && (
                                                                <div className="text-xs text-muted-foreground">{app.education_level}</div>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${status?.color || 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border border-slate-500/25'}`}>
                                                                <span className={`w-1.5 h-1.5 rounded-full ${status?.dot || 'bg-slate-400'}`} />
                                                                {status?.label || app.status}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3 text-xs max-w-[220px]">
                                                            <p className="font-medium text-foreground">{item.deleted_by || '-'}</p>
                                                            <p className="text-muted-foreground break-words">
                                                                {item.deletion_reason || 'ไม่ระบุเหตุผล'}
                                                            </p>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <div className="flex items-center justify-center gap-1.5">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRestoreTrash(item)}
                                                                    disabled={trashActionId !== null}
                                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 hover:bg-emerald-500/20 text-xs font-medium transition-colors disabled:opacity-50"
                                                                    title="กู้คืนใบสมัคร"
                                                                >
                                                                    {trashActionId === item.id ? (
                                                                        <Loader2 size={14} className="animate-spin" />
                                                                    ) : (
                                                                        <RotateCcw size={14} />
                                                                    )}
                                                                    กู้คืน
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handlePermanentDelete(item)}
                                                                    disabled={trashActionId !== null}
                                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/25 hover:bg-rose-500/20 text-xs font-medium transition-colors disabled:opacity-50"
                                                                    title="ลบอย่างถาวร"
                                                                >
                                                                    <Trash2 size={14} />
                                                                    ลบถาวร
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <p className="text-xs text-muted-foreground">
                            รายการในถังขยะจะถูกเก็บไว้จนกว่าจะกู้คืนหรือลบถาวร • ไฟล์แนบใน Supabase Storage
                            จะไม่ถูกลบอัตโนมัติเมื่อลบถาวร
                        </p>
                    </div>
                </DialogContent>
            </Dialog>
        </AdminLayout>
    );
};

export default AdminApplications;
