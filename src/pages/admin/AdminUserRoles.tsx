import { AccountHistory, PersonnelAccounts } from '@/components/admin/PersonnelAccounts';
import { StaffDuties, type Assignment } from "@/components/admin/StaffDuties";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect } from "react";
import { useStaff } from "@/components/StaffBoundary";
import { RosterImport } from '@/components/admin/RosterImport';
import AdminLayout from "@/components/AdminLayout";
import { withBase } from "@/utils/basePath";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import {
  teacherAuthService,
  TeacherDirectoryRecord,
  StaffRole,
} from "@/services/teacherAuthService";
import {
  UserPlus,
  Trash2,
  Shield,
  Search,
  KeyRound,
  RefreshCw,
  Copy,
  Users,
  UserCheck,
  Clock,
  CheckCircle2,
  Loader2,
  ShieldPlus,
  Ban,
  PlayCircle,
} from "lucide-react";

type AppRole = 'admin' | 'teacher' | 'student';

interface UserWithRole {
  id: string;
  user_id: string;
  role: AppRole;
  email: string | null;
  full_name: string | null;
  status: 'active' | 'inactive';
  must_change_password: boolean;
  created_at: string;
}

interface DepartmentOption {
  id: string;
  name: string;
}

const AdminUserRoles = () => {
  const access = useStaff();
  return access.level === 'super_admin' ? <OwnerAccounts /> : <PersonnelAccounts />;
};

const OwnerAccounts = () => {
  const { legacy } = useStaff();
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<Map<string, Assignment> | null>(null);
  const dutiesButton = (account: UserWithRole | null) => account?.role === 'teacher' && assignments &&
    <StaffDuties id={account.id} name={account.full_name || account.email || 'บุคลากร'}
      value={assignments.get(account.id)} refresh={fetchAllData} />;
  const [userRoles, setUserRoles] = useState<UserWithRole[]>([]);
  const [teachers, setTeachers] = useState<TeacherDirectoryRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [accountFilter, setAccountFilter] = useState<"all" | "with_account" | "no_account">("all");

  // Assign Role (existing Auth user) dialog
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState<AppRole>("teacher");
  const [availableProfiles, setAvailableProfiles] = useState<
    { user_id: string; full_name: string | null; email: string | null }[]
  >([]);

  // Create Teacher Account dialog
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [selectedExistingTeacherId, setSelectedExistingTeacherId] = useState<string>("new");
  const [accountForm, setAccountForm] = useState({
    fullName: "",
    position: "อาจารย์ผู้สอน",
    phone: "",
    departmentId: "",
    employeeCode: "",
    email: "",
    password: teacherAuthService.generateTeacherPassword(),
  });

  // Created Success modal
  const [createdResult, setCreatedResult] = useState<{
    fullName: string;
    email: string;
    password: string;
    role: StaffRole;
  } | null>(null);

  // Password reset modal
  const [passwordDialog, setPasswordDialog] = useState<{
    isOpen: boolean;
    teacher: TeacherDirectoryRecord | null;
    newPassword: string;
    saving: boolean;
  }>({
    isOpen: false,
    teacher: null,
    newPassword: "",
    saving: false,
  });

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [rolesRes, teachersRes, deptsRes, dutiesRes] = await Promise.all([
        supabase.from("user_roles").select("*"),
        (supabase.from("teachers") as any)
          .select("*")
          .order("display_order", { ascending: true })
          .order("name", { ascending: true }),
        supabase.from("departments").select("id, name").order("name"),
        legacy ? null : supabase.from("staff_assignments").select("role_id,level,duties"),
      ]);

      setAssignments(!dutiesRes || dutiesRes.error ? null : new Map(dutiesRes.data.map(row => [row.role_id, row])));
      if (deptsRes.data) {
        setDepartments(deptsRes.data);
      }

      if (teachersRes.data) {
        setTeachers(teachersRes.data);
      }

      if (!rolesRes.error) {
        const rolesData = rolesRes.data || [];
        const userIds = rolesData.map((r) => r.user_id);
        if (userIds.length > 0) {
          const { data: profilesData } = await supabase
            .from("profiles")
            .select("user_id, full_name, email, status, must_change_password")
            .in("user_id", userIds);

          const profileMap = new Map(profilesData?.map((p) => [p.user_id, p]) || []);
          setUserRoles(
            rolesData.map((r) => ({
              id: r.id,
              user_id: r.user_id,
              role: r.role as AppRole,
              email: profileMap.get(r.user_id)?.email || null,
              full_name: profileMap.get(r.user_id)?.full_name || null,
              status:
                profileMap.get(r.user_id)?.status === "inactive" ? "inactive" : "active",
              must_change_password: Boolean(profileMap.get(r.user_id)?.must_change_password),
              created_at: r.created_at,
            }))
          );
        } else {
          setUserRoles([]);
        }
      }
    } catch {
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถโหลดข้อมูลบัญชีและสิทธิ์ได้",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAvailableProfiles = async () => {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("user_id, full_name, email");
    const { data: existingRoles } = await supabase.from("user_roles").select("user_id");
    const existingUserIds = new Set(existingRoles?.map((r) => r.user_id) || []);
    setAvailableProfiles((profiles || []).filter((p) => !existingUserIds.has(p.user_id)));
  };

  const getDepartmentName = (deptId?: string | null) => {
    if (!deptId) return "-";
    return departments.find((d) => d.id === deptId)?.name || "-";
  };

  const openCreateModal = (prefillTeacher?: TeacherDirectoryRecord) => {
    if (prefillTeacher) {
      setSelectedExistingTeacherId(prefillTeacher.id);
      setAccountForm({
        fullName: prefillTeacher.name || "",
        position: prefillTeacher.position || "อาจารย์ผู้สอน",
        phone: prefillTeacher.phone || "",
        departmentId: prefillTeacher.department_id || "",
        employeeCode: prefillTeacher.employee_code || "",
        email: prefillTeacher.email || "",
        password: teacherAuthService.generateTeacherPassword(),
      });
    } else {
      setSelectedExistingTeacherId("new");
      setAccountForm({
        fullName: "",
        position: "อาจารย์ผู้สอน",
        phone: "",
        departmentId: "",
        employeeCode: "",
        email: "",
        password: teacherAuthService.generateTeacherPassword(),
      });
    }
    setCreateModalOpen(true);
  };

  const handleSelectExistingTeacher = (value: string) => {
    setSelectedExistingTeacherId(value);
    if (value === "new") {
      setAccountForm((prev) => ({
        ...prev,
        fullName: "",
        position: "อาจารย์ผู้สอน",
        phone: "",
        departmentId: "",
        employeeCode: "",
        email: "",
      }));
      return;
    }
    const found = teachers.find((t) => t.id === value);
    if (found) {
      setAccountForm((prev) => ({
        ...prev,
        fullName: found.name || "",
        position: found.position || "อาจารย์ผู้สอน",
        phone: found.phone || "",
        departmentId: found.department_id || "",
        employeeCode: found.employee_code || "",
        email: found.email || "",
      }));
    }
  };

  const handleCreateTeacherAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountForm.fullName.trim() || !accountForm.email.trim() || !accountForm.password.trim()) {
      toast({
        title: "ข้อมูลไม่ครบถ้วน",
        description: "กรุณากรอกชื่อ-นามสกุล อีเมล/ชื่อผู้ใช้ และรหัสผ่าน",
        variant: "destructive",
      });
      return;
    }

    setCreatingAccount(true);
    try {
      const res = await teacherAuthService.createOrAssignAccount({
        teacherId: selectedExistingTeacherId !== "new" ? selectedExistingTeacherId : undefined,
        fullName: accountForm.fullName,
        email: accountForm.email,
        password: accountForm.password,
        position: accountForm.position,
        phone: accountForm.phone,
        departmentId: accountForm.departmentId || null,
        employeeCode: accountForm.employeeCode || null,
      });

      setCreateModalOpen(false);
      setCreatedResult({
        fullName: res.teacher.name,
        email: res.email,
        password: res.password,
        role: res.role,
      });

      toast({
        title: "เพิ่มอาจารย์สำเร็จ",
        description: `สร้างบัญชี ${res.email} เรียบร้อยแล้ว (ต้องเปลี่ยนรหัสผ่านเมื่อเข้าสู่ระบบครั้งแรก)`,
      });
      fetchAllData();
    } catch (err: any) {
      toast({
        title: "ไม่สามารถสร้างบัญชีได้",
        description: err?.message || "กรุณาตรวจสอบข้อมูลและลองใหม่อีกครั้ง",
        variant: "destructive",
      });
    } finally {
      setCreatingAccount(false);
    }
  };

  const handleTeacherRoleChange = async (teacher: TeacherDirectoryRecord, newRole: StaffRole) => {
    if (!confirm(newRole === "admin" ? "ให้สิทธิ์ Super Admin จัดการบัญชีและสิทธิ์ทั้งหมดในเว็บไซต์หรือไม่?" : "เปลี่ยนประเภทบัญชีและล้างหน้าที่เดิมหรือไม่?")) return;
    try {
      await teacherAuthService.updateAccountRole(teacher.id, newRole);
      toast({
        title: "อัปเดตบทบาทสำเร็จ",
        description: `ปรับสิทธิ์ของ ${teacher.name} เป็น ${newRole === "admin" ? "Super Admin" : "อาจารย์"} แล้ว`,
      });
      fetchAllData();
    } catch (err: any) {
      toast({
        title: "เกิดข้อผิดพลาด",
        description: err?.message || "ไม่สามารถเปลี่ยนบทบาทได้",
        variant: "destructive",
      });
    }
  };

  const handleSetAccountStatus = async (
    teacher: TeacherDirectoryRecord,
    nextStatus: "active" | "inactive"
  ) => {
    const confirmMessage =
      nextStatus === "inactive"
        ? `ต้องการระงับการใช้งานบัญชีของ "${teacher.name}" หรือไม่?\nระบบจะไม่ลบข้อมูลและสามารถเปิดใช้งานบัญชีอีกครั้งได้ภายหลัง`
        : `ต้องการเปิดใช้งานบัญชีของ "${teacher.name}" อีกครั้งหรือไม่?`;
    if (!confirm(confirmMessage)) {
      return;
    }
    try {
      await teacherAuthService.setAccountStatus(teacher.id, nextStatus);
      toast({
        title: nextStatus === "inactive" ? "ระงับการใช้งานบัญชีแล้ว" : "เปิดใช้งานบัญชีแล้ว",
        description:
          nextStatus === "inactive"
            ? `บัญชีของ ${teacher.name} ถูกระงับและไม่สามารถเข้าสู่ระบบได้ ข้อมูลยังคงอยู่ครบถ้วน`
            : `บัญชีของ ${teacher.name} เปิดใช้งานได้ตามปกติแล้ว`,
      });
      fetchAllData();
    } catch (err: any) {
      toast({
        title: "เกิดข้อผิดพลาด",
        description: err?.message || "ไม่สามารถเปลี่ยนสถานะบัญชีได้",
        variant: "destructive",
      });
    }
  };

  const openPasswordModal = (teacher: TeacherDirectoryRecord) => {
    setPasswordDialog({
      isOpen: true,
      teacher,
      newPassword: "",
      saving: false,
    });
  };

  const handleResetTeacherPassword = async () => {
    if (!passwordDialog.teacher) return;
    if (!passwordDialog.newPassword.trim() || passwordDialog.newPassword.trim().length < 6) {
      toast({
        title: "รหัสผ่านสั้นเกินไป",
        description: "รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร",
        variant: "destructive",
      });
      return;
    }

    setPasswordDialog((prev) => ({ ...prev, saving: true }));
    try {
      const { teacher } = await teacherAuthService.resetPassword(
        passwordDialog.teacher.id,
        passwordDialog.newPassword
      );
      setPasswordDialog((prev) => ({
        ...prev,
        teacher,
        newPassword: "",
        saving: false,
      }));
      toast({
        title: "อัปเดตรหัสผ่านสำเร็จ",
        description: `บันทึกรหัสผ่านใหม่ของ ${teacher.name} เรียบร้อยแล้ว`,
      });
      fetchAllData();
    } catch (err: any) {
      toast({
        title: "เกิดข้อผิดพลาด",
        description: err?.message || "ไม่สามารถเปลี่ยนรหัสผ่านได้",
        variant: "destructive",
      });
      setPasswordDialog((prev) => ({ ...prev, saving: false }));
    }
  };

  const handleAddRole = async () => {
    if (!selectedUserId || !selectedRole) {
      toast({
        title: "กรุณากรอกข้อมูล",
        description: "กรุณาเลือกผู้ใช้และ Role",
        variant: "destructive",
      });
      return;
    }

    if (selectedRole === "admin" && !confirm("ให้สิทธิ์ Super Admin จัดการบัญชีและสิทธิ์ทั้งหมดในเว็บไซต์หรือไม่?")) return;
    const { error } = await supabase.from("user_roles").insert({
      user_id: selectedUserId,
      role: selectedRole,
    });

    if (error) {
      toast({
        title: "เกิดข้อผิดพลาด",
        description: error.message,
        variant: "destructive",
      });
      return;
    }

    toast({ title: "สำเร็จ", description: "เพิ่ม Role ให้ผู้ใช้เรียบร้อยแล้ว" });
    setRoleDialogOpen(false);
    setSelectedUserId("");
    setSelectedRole("teacher");
    fetchAllData();
  };

  const handleUpdateRole = async (id: string, newRole: AppRole) => {
    if (!confirm(newRole === "admin" ? "ให้สิทธิ์ Super Admin จัดการบัญชีและสิทธิ์ทั้งหมดในเว็บไซต์หรือไม่?" : "เปลี่ยนประเภทบัญชีและล้างหน้าที่เดิมหรือไม่?")) return;
    const { error } = await supabase.from("user_roles").update({ role: newRole }).eq("id", id);
    if (error) {
      toast({ title: "เกิดข้อผิดพลาด", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "สำเร็จ", description: "อัปเดต Role เรียบร้อยแล้ว" });
    fetchAllData();
  };

  const handleDeleteRole = async (id: string) => {
    if (!confirm("ต้องการลบ Role นี้หรือไม่?")) return;
    const { error } = await supabase.from("user_roles").delete().eq("id", id);
    if (error) {
      toast({ title: "เกิดข้อผิดพลาด", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "สำเร็จ", description: "ลบ Role เรียบร้อยแล้ว" });
    fetchAllData();
  };

  const copyTeacherCredentials = (name: string, email: string, password: string) => {
    const text = [
      `ข้อมูลเข้าสู่ระบบอาจารย์ P-BAC`,
      `ชื่อ-นามสกุล: ${name}`,
      `อีเมล / ชื่อผู้ใช้: ${email}`,
      `รหัสผ่าน: ${password}`,
      `ลิงก์เข้าสู่ระบบ: ${window.location.origin}${withBase('/login')}`,
    ].join("\n");
    navigator.clipboard.writeText(text);
    toast({ title: "คัดลอกข้อมูลแล้ว", description: "สามารถนำไปส่งให้อาจารย์ทางแชทหรืออีเมลได้ทันที" });
  };

  const accountByUserId = new Map(userRoles.map((ur) => [ur.user_id, ur]));
  const accountByEmail = new Map<string, UserWithRole>();
  userRoles.forEach((ur) => {
    if (ur.email) {
      accountByEmail.set(ur.email.trim().toLowerCase(), ur);
    }
  });

  const getAccountForTeacher = (teacher: TeacherDirectoryRecord): UserWithRole | null => {
    if (teacher.user_id) {
      const byId = accountByUserId.get(teacher.user_id);
      if (byId) return byId;
    }
    if (teacher.email) {
      return accountByEmail.get(teacher.email.trim().toLowerCase()) || null;
    }
    return null;
  };

  const teachersWithoutAccount = teachers.filter(
    (t) => !getAccountForTeacher(t)
  );
  const teachersWithAccount = teachers.filter(
    (t) => Boolean(getAccountForTeacher(t))
  );
  const activeTeacherAccounts = teachersWithAccount.filter(
    (t) => getAccountForTeacher(t)?.status === "active"
  ).length;

  const filteredTeachers = teachers.filter((t) => {
    const hasCreds = Boolean(getAccountForTeacher(t));
    if (accountFilter === "with_account" && !hasCreds) return false;
    if (accountFilter === "no_account" && hasCreds) return false;
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      (t.email && t.email.toLowerCase().includes(q)) ||
      (t.employee_code && t.employee_code.toLowerCase().includes(q)) ||
      (t.position && t.position.toLowerCase().includes(q)) ||
      getDepartmentName(t.department_id).toLowerCase().includes(q)
    );
  });

  const filteredUserRoles = userRoles.filter(
    (ur) =>
      ur.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ur.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRoleBadgeColor = (role: AppRole) => {
    switch (role) {
      case "admin":
        return "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25";
      case "teacher":
        return "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25";
      case "student":
        return "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <p className="rounded-xl border bg-card p-4 text-sm">
          {legacy ? 'กำลังใช้ระบบบัญชีเดิม เมนูจัดหน้าที่จะพร้อมเมื่อเปิดใช้ระบบสิทธิ์ใหม่' : assignments ? 'เลือกบัญชีบุคลากร แล้วกด “จัดหน้าที่” เพื่อเลือกระดับ Teacher หรือ Admin และมอบหมายงานได้หลายอย่างในบัญชีเดียว'
            : 'ยังโหลดหน้าที่ไม่ได้ โปรดตรวจสอบการติดตั้ง Staff Portal ก่อนมอบหมายงาน'}
        </p>
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <Shield size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight">
                จัดการบัญชีและสิทธิ์ผู้ใช้
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                สร้างบัญชีเข้าสู่ระบบสำหรับอาจารย์ จัดการรหัสผ่าน และกำหนด Role ของผู้ใช้ในระบบ
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!legacy && <AccountHistory />}
            <RosterImport kind="teacher" refresh={fetchAllData} />
            <Button
              variant="outline"
              onClick={() => {
                setRoleDialogOpen(true);
                fetchAvailableProfiles();
              }}
              className="gap-2"
            >
              <ShieldPlus className="h-4 w-4" />
              เพิ่ม Role ผู้ใช้เดิม
            </Button>
            <Button onClick={() => openCreateModal()} className="gap-2">
              <UserPlus className="h-4 w-4" />
              เพิ่มอาจารย์
            </Button>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              label: "บัญชีอาจารย์ที่เปิดใช้งาน",
              value: activeTeacherAccounts,
              sub: `มีบัญชีทั้งหมด ${teachersWithAccount.length} บัญชี · รายชื่ออาจารย์ ${teachers.length} ท่าน`,
              icon: UserCheck,
              dot: "bg-emerald-500",
            },
            {
              label: "รอสร้างบัญชีเข้าสู่ระบบ",
              value: teachersWithoutAccount.length,
              sub: "อาจารย์ในทำเนียบที่ยังไม่มีรหัสผ่าน",
              icon: Clock,
              dot: "bg-amber-500",
            },
            {
              label: "สิทธิ์ระดับระบบ (User Roles)",
              value: userRoles.length,
              sub: "บัญชีที่ผูกกับ Supabase Auth",
              icon: Users,
              dot: "bg-sky-500",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white/85 dark:bg-slate-900/70 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-xl p-4 sm:p-5 shadow-sm "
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

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="ค้นหาชื่ออาจารย์, อีเมล, สาขา..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-white/85 dark:bg-slate-900/70 border-slate-200/80 dark:border-white/10 "
            />
          </div>
          <div className="flex items-center gap-1.5 bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10 rounded-lg p-1">
            {[
              { id: "all", label: "ทั้งหมด" },
              { id: "with_account", label: "มีบัญชีแล้ว" },
              { id: "no_account", label: "ยังไม่มีบัญชี" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setAccountFilter(tab.id as any)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  accountFilter === tab.id
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Teacher Accounts Table */}
        <div className="bg-white/85 dark:bg-slate-900/70 backdrop-blur-xl rounded-xl border border-slate-200/80 dark:border-white/10 shadow-sm overflow-hidden ">
          <div className="px-5 py-4 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-primary" />
              <div>
                <h2 className="text-base font-semibold text-foreground">บัญชีอาจารย์และบุคลากร</h2>
                <p className="text-xs text-muted-foreground">
                  อาจารย์ที่มีบัญชีแล้วสามารถเข้าสู่ระบบได้ที่หน้า{" "}
                  <span className="font-mono text-foreground">/login</span> ทันที
                </p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="w-7 h-7 animate-spin text-primary" />
            </div>
          ) : filteredTeachers.length === 0 ? (
            <div className="text-center py-10 text-sm text-muted-foreground">
              ไม่พบข้อมูลอาจารย์ที่ตรงกับเงื่อนไข
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50/90 dark:bg-white/[0.03]">
                  <TableRow className="border-slate-200/80 dark:border-white/10">
                    <TableHead className="text-xs uppercase tracking-wider">ชื่อ-นามสกุล</TableHead>
                    <TableHead className="text-xs uppercase tracking-wider hidden md:table-cell">สาขาวิชา</TableHead>
                    <TableHead className="text-xs uppercase tracking-wider">อีเมลเข้าสู่ระบบ</TableHead>
                    <TableHead className="text-xs uppercase tracking-wider">สถานะบัญชี</TableHead>
                    <TableHead className="text-xs uppercase tracking-wider">Role</TableHead>
                    <TableHead className="text-xs uppercase tracking-wider text-right">การจัดการ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTeachers.map((teacher) => {
                    const account = getAccountForTeacher(teacher);
                    const accountRole = account?.role || null;
                    const accountStatus =
                      account?.status || (teacher.status === "inactive" ? "inactive" : "active");
                    return (
                      <TableRow
                        key={teacher.id}
                        className="border-slate-200/70 dark:border-white/[0.06] hover:bg-slate-50/80 dark:hover:bg-white/[0.03]"
                      >
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-white/[0.08] border border-slate-200/70 dark:border-white/10 flex items-center justify-center text-xs font-semibold text-foreground shrink-0 overflow-hidden">
                              {teacher.avatar_url ? (
                                <img
                                  src={withBase(teacher.avatar_url)}
                                  alt={teacher.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                teacher.name.slice(0, 2)
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-sm text-foreground truncate">
                                {teacher.name}
                              </p>
                              <p className="text-xs text-muted-foreground truncate">
                                {teacher.position || "อาจารย์ผู้สอน"}
                              </p>
                              {teacher.employee_code && (
                                <p className="text-[11px] font-mono text-muted-foreground truncate">
                                  รหัสพนักงาน: {teacher.employee_code}
                                </p>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground hidden md:table-cell">
                          {getDepartmentName(teacher.department_id)}
                        </TableCell>
                        <TableCell className="font-mono text-xs sm:text-sm text-foreground">
                          <div>
                            {teacher.email || <span className="text-muted-foreground">-</span>}
                          </div>
                          {account?.must_change_password && (
                            <div className="text-[10px] font-sans text-amber-600 dark:text-amber-400 mt-0.5">
                              รอเปลี่ยนรหัสผ่านครั้งแรก
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          {account ? (
                            accountStatus === "active" ? (
                              <Badge
                                variant="outline"
                                className="gap-1.5 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25 font-medium"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                ใช้งานอยู่
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="gap-1.5 bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25 font-medium"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                ถูกระงับ
                              </Badge>
                            )
                          ) : (
                            <Badge
                              variant="outline"
                              className="gap-1.5 bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/25 font-medium"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                              ยังไม่มีบัญชี
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {dutiesButton(account)}
                          {accountRole ? (
                            <Select
                              disabled={account?.user_id === user?.id}
                              value={accountRole}
                              onValueChange={(v) =>
                                handleTeacherRoleChange(teacher, v as StaffRole)
                              }
                            >
                              <SelectTrigger
                                className={`w-32 h-8 text-xs border ${getRoleBadgeColor(accountRole)} `}
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="teacher">บุคลากร</SelectItem>
                                <SelectItem value="admin">Super Admin</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {account ? (
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openPasswordModal(teacher)}
                                title="รีเซ็ตรหัสผ่านชั่วคราว"
                                className="text-slate-500 dark:text-slate-400 hover:text-foreground hover:bg-slate-100 dark:hover:bg-white/10"
                              >
                                <KeyRound className="h-4 w-4" />
                              </Button>
                              {accountStatus === "active" ? (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={account?.user_id === user?.id}
                                  onClick={() => handleSetAccountStatus(teacher, "inactive")}
                                  title="ระงับการใช้งานบัญชี (ไม่ลบข้อมูล)"
                                  className="text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10"
                                >
                                  <Ban className="h-4 w-4" />
                                </Button>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleSetAccountStatus(teacher, "active")}
                                  title="เปิดใช้งานบัญชีอีกครั้ง"
                                  className="text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-500/10"
                                >
                                  <PlayCircle className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openCreateModal(teacher)}
                              className="gap-1.5 h-8 text-xs"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              สร้างบัญชี
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        {/* Supabase User Roles Section */}
        <div className="bg-white/85 dark:bg-slate-900/70 backdrop-blur-xl rounded-xl border border-slate-200/80 dark:border-white/10 shadow-sm overflow-hidden ">
          <div className="px-5 py-4 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Shield className="h-5 w-5 text-muted-foreground" />
              <div>
                <h2 className="text-base font-semibold text-foreground">สิทธิ์ผู้ใช้ระดับระบบ (Supabase Auth Roles)</h2>
                <p className="text-xs text-muted-foreground">
                  รายการผู้ใช้ที่ผูกสิทธิ์ Role ในตาราง user_roles (บัญชีที่ถูกระงับจะไม่สามารถใช้งานระบบได้)
                </p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : filteredUserRoles.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground ">
              ยังไม่มีการกำหนด Role ให้ผู้ใช้
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-slate-50/90 dark:bg-white/[0.03]">
                <TableRow className="border-slate-200/80 dark:border-white/10">
                  <TableHead className="text-xs uppercase tracking-wider">ชื่อผู้ใช้</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider">อีเมล</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider">Role</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider text-right">การจัดการ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUserRoles.map((userRole) => (
                  <TableRow
                    key={userRole.id}
                    className="border-slate-200/70 dark:border-white/[0.06]"
                  >
                    <TableCell className="font-medium text-sm">
                      {userRole.full_name || "-"}
                    </TableCell>
                    <TableCell className="font-mono text-xs sm:text-sm">
                      {userRole.email || "-"}
                    </TableCell>
                    <TableCell>
                      <Select
                        disabled={userRole.user_id === user?.id}
                        value={userRole.role}
                        onValueChange={(v) => handleUpdateRole(userRole.id, v as AppRole)}
                      >
                        <SelectTrigger
                          className={`w-36 h-8 text-xs border ${getRoleBadgeColor(userRole.role)} `}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Super Admin</SelectItem>
                          <SelectItem value="teacher">บุคลากร</SelectItem>
                          <SelectItem value="student">นักศึกษา</SelectItem>
                        </SelectContent>
                      </Select>
                      {dutiesButton(userRole)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={userRole.user_id === user?.id}
                        onClick={() => handleDeleteRole(userRole.id)}
                        className="text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>

      {/* Create Teacher Account Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <UserPlus className="h-5 w-5 text-primary" />
              เพิ่มอาจารย์ (สร้างบัญชีเข้าสู่ระบบ)
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateTeacherAccount} className="space-y-4 pt-2">
            {teachersWithoutAccount.length > 0 && (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">
                  ดึงข้อมูลจากรายชื่ออาจารย์ที่ยังไม่มีบัญชี (ถ้ามี)
                </Label>
                <Select
                  value={selectedExistingTeacherId}
                  onValueChange={handleSelectExistingTeacher}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="เลือกอาจารย์ หรือสร้างใหม่ทั้งหมด" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">+ กรอกข้อมูลอาจารย์ใหม่</SelectItem>
                    {teachersWithoutAccount.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name} {t.email ? `(${t.email})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="teacher-fullname">ชื่อ - นามสกุล *</Label>
                <Input
                  id="teacher-fullname"
                  placeholder="เช่น อ.สมชาย ใจดี"
                  value={accountForm.fullName}
                  onChange={(e) => setAccountForm((p) => ({ ...p, fullName: e.target.value }))}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="teacher-position">ตำแหน่ง</Label>
                <Input
                  id="teacher-position"
                  placeholder="เช่น อาจารย์ผู้สอน"
                  value={accountForm.position}
                  onChange={(e) => setAccountForm((p) => ({ ...p, position: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label>สาขาวิชา</Label>
                <Select
                  value={accountForm.departmentId || "none"}
                  onValueChange={(v) =>
                    setAccountForm((p) => ({ ...p, departmentId: v === "none" ? "" : v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="เลือกสาขาวิชา" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">ไม่ระบุสาขา</SelectItem>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="teacher-email">อีเมล หรือ ชื่อผู้ใช้สำหรับเข้าสู่ระบบ *</Label>
                <Input
                  id="teacher-email"
                  placeholder="เช่น somchai@pbac.ac.th (หากไม่ใส่ @ ระบบจะเติม @pbac.ac.th ให้อัตโนมัติ)"
                  value={accountForm.email}
                  onChange={(e) => setAccountForm((p) => ({ ...p, email: e.target.value }))}
                  className="font-mono text-sm "
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="teacher-password">รหัสผ่านชั่วคราว (อย่างน้อย 6 ตัวอักษร) *</Label>
                <div className="flex gap-2">
                  <Input
                    id="teacher-password"
                    type="text"
                    placeholder="กรอกรหัสผ่านชั่วคราว"
                    value={accountForm.password}
                    onChange={(e) => setAccountForm((p) => ({ ...p, password: e.target.value }))}
                    className="font-mono font-semibold "
                    required
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setAccountForm((p) => ({
                        ...p,
                        password: teacherAuthService.generateTeacherPassword(),
                      }))
                    }
                    className="gap-1.5 shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    สุ่มรหัส
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="teacher-phone">เบอร์โทรศัพท์</Label>
                <Input
                  id="teacher-phone"
                  placeholder="08x-xxx-xxxx"
                  value={accountForm.phone}
                  onChange={(e) => setAccountForm((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="teacher-employee-code">รหัสพนักงาน / รหัสอาจารย์</Label>
                <Input
                  id="teacher-employee-code"
                  placeholder="เช่น T001"
                  value={accountForm.employeeCode}
                  onChange={(e) => setAccountForm((p) => ({ ...p, employeeCode: e.target.value }))}
                  className="font-mono text-sm"
                />
              </div>
            </div>

            <div className="rounded-lg border border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-200">
              บัญชีอาจารย์จะถูกสร้างด้วยสิทธิ์ Teacher และระบบจะบังคับให้ตั้งรหัสผ่านใหม่เมื่อเข้าสู่ระบบครั้งแรก
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)}>
                ยกเลิก
              </Button>
              <Button type="submit" disabled={creatingAccount} className="gap-2">
                {creatingAccount ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    กำลังสร้างบัญชี...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    สร้างบัญชีอาจารย์
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Account Created Success Modal */}
      <Dialog open={!!createdResult} onOpenChange={(open) => !open && setCreatedResult(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
              สร้างบัญชีอาจารย์สำเร็จ!
            </DialogTitle>
          </DialogHeader>
          {createdResult && (
            <div className="space-y-4 pt-2">
              <p className="text-sm text-muted-foreground">
                บัญชีของ <span className="font-semibold text-foreground">{createdResult.fullName}</span>{" "}
                ถูกสร้างเรียบร้อยแล้ว ผู้ใช้ต้องเข้าสู่ระบบที่หน้า{" "}
                <span className="font-mono text-foreground">/login</span>{" "}
                และจะถูกบังคับให้ตั้งรหัสผ่านใหม่ทันที
              </p>
              <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-4 space-y-3">
                <div>
                  <div className="text-xs text-muted-foreground">อีเมล / ชื่อผู้ใช้เข้าสู่ระบบ</div>
                  <div className="text-base font-mono font-bold text-emerald-700 dark:text-emerald-300 break-all">
                    {createdResult.email}
                  </div>
                </div>
                <div className="border-t border-emerald-500/20 pt-2">
                  <div className="text-xs text-muted-foreground">รหัสผ่านชั่วคราว (ใช้สำหรับเข้าสู่ระบบครั้งแรก)</div>
                  <div className="text-2xl font-mono font-bold text-sky-700 dark:text-sky-300 tracking-wider">
                    {createdResult.password}
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Button
                  onClick={() =>
                    copyTeacherCredentials(
                      createdResult.fullName,
                      createdResult.email,
                      createdResult.password
                    )
                  }
                  className="w-full gap-2 bg-emerald-700 hover:bg-emerald-800 text-white"
                >
                  <Copy className="h-4 w-4" />
                  คัดลอกข้อมูลส่งให้อาจารย์
                </Button>
                <Button variant="outline" onClick={() => setCreatedResult(null)} className="w-full">
                  ปิดหน้าต่าง
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Teacher Password Reset & History Modal */}
      <Dialog
        open={passwordDialog.isOpen}
        onOpenChange={(open) => !open && setPasswordDialog((p) => ({ ...p, isOpen: false }))}
      >
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <KeyRound className="h-5 w-5 text-primary" />
              จัดการรหัสผ่านอาจารย์
            </DialogTitle>
          </DialogHeader>
          {passwordDialog.teacher && (
            <div className="space-y-4 pt-1">
              <div className="bg-muted/40 border border-border rounded-xl p-3.5 space-y-1 ">
                <p className="font-semibold text-sm text-foreground">{passwordDialog.teacher.name}</p>
                <p className="text-xs font-mono text-muted-foreground">
                  {passwordDialog.teacher.email}
                </p>
              </div>

              <div className="rounded-lg border border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-200">
                ระบบไม่แสดงรหัสผ่านเดิมเพื่อความปลอดภัย เมื่อกำหนดรหัสผ่านชั่วคราวใหม่แล้ว
                ผู้ใช้จะถูกบังคับให้ตั้งรหัสผ่านส่วนตัวเมื่อเข้าสู่ระบบครั้งถัดไป
              </div>

              <div className="space-y-2">
                <Label>กำหนดรหัสผ่านชั่วคราวใหม่</Label>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="กรอกรหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)"
                    value={passwordDialog.newPassword}
                    onChange={(e) =>
                      setPasswordDialog((p) => ({ ...p, newPassword: e.target.value }))
                    }
                    className="font-mono "
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setPasswordDialog((p) => ({
                        ...p,
                        newPassword: teacherAuthService.generateTeacherPassword(),
                      }))
                    }
                    className="gap-1.5 shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    สุ่ม
                  </Button>
                </div>
                <Button
                  type="button"
                  onClick={handleResetTeacherPassword}
                  disabled={passwordDialog.saving}
                  className="w-full"
                >
                  {passwordDialog.saving ? "กำลังบันทึก..." : "บันทึกรหัสผ่านใหม่"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Assign Role to Existing Auth Profile Modal */}
      <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>เพิ่ม Role ให้ผู้ใช้เดิม</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>เลือกผู้ใช้</Label>
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="เลือกผู้ใช้" />
                </SelectTrigger>
                <SelectContent>
                  {availableProfiles.length === 0 ? (
                    <SelectItem value="empty" disabled>
                      ไม่มีผู้ใช้ที่ยังไม่ได้กำหนด Role (ใช้ปุ่มเพิ่มอาจารย์แทน)
                    </SelectItem>
                  ) : (
                    availableProfiles.map((profile) => (
                      <SelectItem key={profile.user_id} value={profile.user_id}>
                        {profile.full_name || profile.email || profile.user_id}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>เลือก Role</Label>
              <Select value={selectedRole} onValueChange={(v) => setSelectedRole(v as AppRole)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Super Admin</SelectItem>
                  <SelectItem value="teacher">บุคลากร (Teacher)</SelectItem>
                  <SelectItem value="student">นักศึกษา (Student)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleAddRole} className="w-full" disabled={!selectedUserId}>
              บันทึก
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminUserRoles;
