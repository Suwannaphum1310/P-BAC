import { useEffect, useMemo, useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { withBase } from '@/utils/basePath';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Cpu,
  ExternalLink,
  GraduationCap,
  HeartPulse,
  Laptop,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  createProgram,
  deleteProgram,
  listPrograms,
  updateProgram,
  PROGRAM_ICON_OPTIONS,
  PROGRAM_LEVELS,
  PROGRAM_THEME_OPTIONS,
  type ProgramIconKey,
  type ProgramInput,
  type ProgramLevel,
  type ProgramRecord,
  type ProgramTheme,
} from '@/services/programService';

const ICONS: Record<ProgramIconKey, typeof Wrench> = {
  wrench: Wrench,
  cpu: Cpu,
  laptop: Laptop,
  'heart-pulse': HeartPulse,
  'book-open': BookOpen,
  'graduation-cap': GraduationCap,
};

const THEME_BADGE: Record<ProgramTheme, string> = {
  gold: 'bg-[#F29F24]/15 text-[#8b0000] border-[#8b0000]/20 dark:text-[#FFD166]',
  blue: 'bg-blue-500/10 text-blue-700 border-blue-500/20 dark:text-blue-300',
  emerald: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-300',
  purple: 'bg-purple-500/10 text-purple-700 border-purple-500/20 dark:text-purple-300',
};

type LevelFilter = 'all' | ProgramLevel;
type StatusFilter = 'all' | 'published' | 'draft';

interface ProgramFormState {
  slug: string;
  nameTh: string;
  nameEn: string;
  levels: ProgramLevel[];
  taglineTh: string;
  taglineEn: string;
  descTh: string;
  descEn: string;
  skillsTh: string;
  skillsEn: string;
  careersTh: string;
  careersEn: string;
  icon: ProgramIconKey;
  theme: ProgramTheme;
  displayOrder: string;
  isPublished: boolean;
}

const splitLines = (value: string): string[] =>
  value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

const joinLines = (value: string[] | null | undefined): string => (value || []).join('\n');

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

const emptyForm = (displayOrder: number): ProgramFormState => ({
  slug: '',
  nameTh: '',
  nameEn: '',
  levels: ['ปวช.', 'ปวส.'],
  taglineTh: '',
  taglineEn: '',
  descTh: '',
  descEn: '',
  skillsTh: '',
  skillsEn: '',
  careersTh: '',
  careersEn: '',
  icon: 'wrench',
  theme: 'gold',
  displayOrder: String(displayOrder),
  isPublished: true,
});

const toFormState = (program: ProgramRecord): ProgramFormState => ({
  slug: program.slug,
  nameTh: program.name_th,
  nameEn: program.name_en || '',
  levels: program.levels,
  taglineTh: program.tagline_th || '',
  taglineEn: program.tagline_en || '',
  descTh: program.description_th || '',
  descEn: program.description_en || '',
  skillsTh: joinLines(program.skills_th),
  skillsEn: joinLines(program.skills_en),
  careersTh: joinLines(program.careers_th),
  careersEn: joinLines(program.careers_en),
  icon: program.icon,
  theme: program.theme,
  displayOrder: String(program.display_order),
  isPublished: program.is_published,
});

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : typeof error === 'string' ? error : '';

export default function AdminPrograms() {
  const [programs, setPrograms] = useState<ProgramRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProgramRecord | null>(null);
  const [form, setForm] = useState<ProgramFormState>(emptyForm(1));
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ProgramRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  const loadPrograms = async () => {
    setLoading(true);
    try {
      setPrograms(await listPrograms(false));
    } catch (error) {
      console.error('Error loading programs:', error);
      toast.error('ไม่สามารถโหลดข้อมูลหลักสูตรได้', { description: errorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrograms();
  }, []);

  const nextOrder = useMemo(
    () => (programs.length > 0 ? Math.max(...programs.map((item) => item.display_order)) + 1 : 1),
    [programs]
  );

  const filteredPrograms = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return programs.filter((program) => {
      const matchesLevel = levelFilter === 'all' || program.levels.includes(levelFilter);
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'published' ? program.is_published : !program.is_published);
      const matchesSearch =
        !query ||
        [program.name_th, program.name_en, program.slug, program.tagline_th, program.tagline_en].some(
          (value) => (value || '').toLowerCase().includes(query)
        );
      return matchesLevel && matchesStatus && matchesSearch;
    });
  }, [programs, searchTerm, levelFilter, statusFilter]);

  const publishedCount = programs.filter((program) => program.is_published).length;
  const pvchCount = programs.filter((program) => program.levels.includes('ปวช.')).length;
  const pvsoCount = programs.filter((program) => program.levels.includes('ปวส.')).length;

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm(nextOrder));
    setModalOpen(true);
  };

  const openEdit = (program: ProgramRecord) => {
    setEditing(program);
    setForm(toFormState(program));
    setModalOpen(true);
  };

  const validateForm = (): string | null => {
    if (!form.nameTh.trim()) return 'กรุณากรอกชื่อหลักสูตรภาษาไทย';
    if (!form.slug.trim()) return 'กรุณากรอก slug สำหรับใช้เป็นลิงก์';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())) {
      return 'slug ใช้ได้เฉพาะตัวพิมพ์เล็ก ตัวเลข และเครื่องหมายขีด (-) เท่านั้น';
    }
    if (form.levels.length === 0) return 'กรุณาเลือกอย่างน้อย 1 ระดับ (ปวช. หรือ ปวส.)';
    return null;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      toast.error('ข้อมูลไม่ครบถ้วน', { description: validationError });
      return;
    }

    const payload: ProgramInput = {
      slug: form.slug.trim(),
      name_th: form.nameTh.trim(),
      name_en: form.nameEn.trim() || null,
      levels: form.levels,
      tagline_th: form.taglineTh.trim() || null,
      tagline_en: form.taglineEn.trim() || null,
      description_th: form.descTh.trim() || null,
      description_en: form.descEn.trim() || null,
      skills_th: splitLines(form.skillsTh),
      skills_en: splitLines(form.skillsEn),
      careers_th: splitLines(form.careersTh),
      careers_en: splitLines(form.careersEn),
      icon: form.icon,
      theme: form.theme,
      display_order: Math.max(0, Math.floor(Number(form.displayOrder) || 0)),
      is_published: form.isPublished,
    };

    setSaving(true);
    try {
      if (editing) {
        await updateProgram(editing.id, payload);
        toast.success('อัปเดตหลักสูตรสำเร็จ', { description: payload.name_th });
      } else {
        await createProgram(payload);
        toast.success('เพิ่มหลักสูตรใหม่สำเร็จ', { description: payload.name_th });
      }
      setModalOpen(false);
      await loadPrograms();
    } catch (error) {
      console.error('Error saving program:', error);
      const message = errorMessage(error);
      const duplicateSlug =
        message.includes('duplicate key') || message.includes('programs_slug_key') || message.includes('23505');
      toast.error('บันทึกหลักสูตรไม่สำเร็จ', {
        description: duplicateSlug ? 'slug นี้ถูกใช้งานแล้ว กรุณาใช้ slug อื่น' : message || 'เกิดข้อผิดพลาด',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (program: ProgramRecord) => {
    const nextValue = !program.is_published;
    setPrograms((prev) =>
      prev.map((item) => (item.id === program.id ? { ...item, is_published: nextValue } : item))
    );
    try {
      await updateProgram(program.id, { is_published: nextValue });
      toast.success(nextValue ? 'เผยแพร่หลักสูตรแล้ว' : 'ย้ายหลักสูตรไปเป็นฉบับร่างแล้ว');
    } catch (error) {
      setPrograms((prev) =>
        prev.map((item) => (item.id === program.id ? { ...item, is_published: program.is_published } : item))
      );
      console.error('Error toggling program:', error);
      toast.error('ไม่สามารถเปลี่ยนสถานะได้', { description: errorMessage(error) });
    }
  };

  const handleMove = async (program: ProgramRecord, direction: 'up' | 'down') => {
    const ordered = [...programs].sort(
      (a, b) => a.display_order - b.display_order || a.created_at.localeCompare(b.created_at)
    );
    const currentIndex = ordered.findIndex((item) => item.id === program.id);
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= ordered.length) return;

    [ordered[currentIndex], ordered[targetIndex]] = [ordered[targetIndex], ordered[currentIndex]];
    const previous = programs;
    setPrograms(ordered.map((item, index) => ({ ...item, display_order: index + 1 })));
    setReorderingId(program.id);
    try {
      await Promise.all(
        ordered.map((item, index) => updateProgram(item.id, { display_order: index + 1 }))
      );
      toast.success('จัดลำดับหลักสูตรแล้ว');
    } catch (error) {
      setPrograms(previous);
      console.error('Error reordering programs:', error);
      toast.error('ไม่สามารถจัดลำดับได้', { description: errorMessage(error) });
    } finally {
      setReorderingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProgram(deleteTarget.id);
      toast.success('ลบหลักสูตรสำเร็จ', { description: deleteTarget.name_th });
      setDeleteTarget(null);
      await loadPrograms();
    } catch (error) {
      console.error('Error deleting program:', error);
      toast.error('ลบหลักสูตรไม่สำเร็จ', { description: errorMessage(error) });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout title="จัดการหลักสูตรที่เปิดสอน">
      <div className="space-y-6 text-left">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
                Programs &amp; Curriculum
              </span>
              <span className="text-xs text-muted-foreground">• หน้า /courses</span>
            </div>
            <div className="flex items-center gap-2">
              <GraduationCap className="text-[#8b0000]" size={26} />
              <h1 className="text-2xl font-bold text-foreground tracking-tight">จัดการหลักสูตรที่เปิดสอน</h1>
            </div>
            <p className="text-xs text-muted-foreground">
              เพิ่ม แก้ไข จัดลำดับ และกำหนดการเผยแพร่หลักสูตร ปวช. / ปวส. ที่แสดงบนหน้าเว็บไซต์
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" asChild className="text-xs rounded-xl gap-1.5">
              <a href={withBase('/courses')} target="_blank" rel="noreferrer">
                <ExternalLink size={15} /> ดูหน้าหลักสูตร
              </a>
            </Button>
            <Button
              onClick={openCreate}
              className="gap-2 bg-[#8b0000] hover:bg-[#700000] text-white text-xs font-bold rounded-xl shadow-md"
            >
              <Plus size={16} /> เพิ่มหลักสูตร
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'หลักสูตรทั้งหมด', value: programs.length, icon: BookOpen },
            { label: 'เผยแพร่แล้ว', value: publishedCount, icon: Check },
            { label: 'เปิดรับระดับ ปวช.', value: pvchCount, icon: GraduationCap },
            { label: 'เปิดรับระดับ ปวส.', value: pvsoCount, icon: GraduationCap },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                <stat.icon size={16} className="text-[#8b0000]" />
              </div>
              <p className="mt-1 text-2xl font-bold text-foreground">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card/60 p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { key: 'all', label: 'ทุกระดับ' },
              { key: 'ปวช.', label: 'ปวช.' },
              { key: 'ปวส.', label: 'ปวส.' },
            ] as { key: LevelFilter; label: string }[]).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setLevelFilter(tab.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  levelFilter === tab.key
                    ? 'bg-[#8b0000] text-white shadow-sm'
                    : 'bg-background hover:bg-muted text-foreground border border-border/60'
                }`}
              >
                {tab.label}
              </button>
            ))}
            <span className="mx-1 h-5 w-px bg-border" />
            {([
              { key: 'all', label: 'ทุกสถานะ' },
              { key: 'published', label: 'เผยแพร่' },
              { key: 'draft', label: 'ฉบับร่าง' },
            ] as { key: StatusFilter; label: string }[]).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  statusFilter === tab.key
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                    : 'bg-background hover:bg-muted text-foreground border border-border/60'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="relative w-full lg:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={17} />
            <Input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="ค้นหาชื่อหลักสูตร, slug หรือคำโปรย..."
              className="pl-10 h-9 text-xs rounded-xl bg-background"
            />
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-20 text-muted-foreground">
            <Loader2 className="animate-spin text-[#8b0000]" size={28} />
            <span className="text-xs font-semibold">กำลังโหลดข้อมูลหลักสูตร...</span>
          </div>
        ) : filteredPrograms.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-20 rounded-2xl border border-dashed border-border bg-card/40 text-muted-foreground">
            <BookOpen size={32} className="opacity-50" />
            <p className="text-sm font-semibold">
              {searchTerm || levelFilter !== 'all' || statusFilter !== 'all'
                ? 'ไม่พบหลักสูตรที่ตรงกับเงื่อนไข'
                : 'ยังไม่มีหลักสูตรในระบบ'}
            </p>
            <p className="text-xs">กดปุ่ม “เพิ่มหลักสูตร” เพื่อเริ่มสร้างหลักสูตรใหม่</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">ลำดับ</th>
                    <th className="px-4 py-3 text-left font-semibold">หลักสูตร</th>
                    <th className="px-4 py-3 text-left font-semibold">ระดับ</th>
                    <th className="px-4 py-3 text-center font-semibold">สถานะ</th>
                    <th className="px-4 py-3 text-right font-semibold">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredPrograms.map((program) => {
                    const Icon = ICONS[program.icon] || BookOpen;
                    const ordered = [...programs].sort(
                      (a, b) => a.display_order - b.display_order || a.created_at.localeCompare(b.created_at)
                    );
                    const index = ordered.findIndex((item) => item.id === program.id);
                    const isFirst = index <= 0;
                    const isLast = index === ordered.length - 1;
                    const isReordering = reorderingId === program.id;

                    return (
                      <tr key={program.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs text-muted-foreground w-4 text-right">
                              {program.display_order}
                            </span>
                            <div className="flex flex-col gap-0.5">
                              <button
                                type="button"
                                disabled={isFirst || isReordering}
                                onClick={() => handleMove(program, 'up')}
                                className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                                title="ขยับขึ้น"
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                disabled={isLast || isReordering}
                                onClick={() => handleMove(program, 'down')}
                                className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                                title="ขยับลง"
                              >
                                <ArrowDown size={12} />
                              </button>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-start gap-3 min-w-[260px]">
                            <div
                              className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${THEME_BADGE[program.theme]}`}
                            >
                              <Icon size={20} />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-foreground truncate max-w-[420px]">
                                {program.name_th}
                              </p>
                              <p className="text-xs text-muted-foreground truncate max-w-[420px]">
                                {program.name_en || program.slug}
                              </p>
                              {program.tagline_th && (
                                <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1 max-w-[420px]">
                                  {program.tagline_th}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {program.levels.map((level) => (
                              <span
                                key={level}
                                className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white dark:bg-white dark:text-slate-900"
                              >
                                {level}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleTogglePublish(program)}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold cursor-pointer transition-colors ${
                              program.is_published
                                ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-950/40 dark:text-amber-300'
                            }`}
                            title={program.is_published ? 'คลิกเพื่อย้ายไปฉบับร่าง' : 'คลิกเพื่อเผยแพร่'}
                          >
                            {program.is_published ? <Check size={11} /> : <X size={11} />}
                            {program.is_published ? 'เผยแพร่' : 'ฉบับร่าง'}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              asChild
                              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                              title="ดูหน้าหลักสูตร"
                            >
                              <a href={withBase(`/courses#${program.slug}`)} target="_blank" rel="noreferrer">
                                <ExternalLink size={14} />
                              </a>
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => openEdit(program)}
                              className="h-8 w-8 rounded-lg text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                              title="แก้ไขหลักสูตร"
                            >
                              <Pencil size={14} />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteTarget(program)}
                              className="h-8 w-8 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                              title="ลบหลักสูตร"
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Create / edit program */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-4xl max-h-[92vh] overflow-y-auto text-left">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              {editing ? 'แก้ไขหลักสูตร' : 'เพิ่มหลักสูตรใหม่'}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              ข้อมูลนี้จะแสดงบนหน้า “หลักสูตรที่เปิดสอน (ปวช./ปวส.)” ทันทีเมื่อเปิดเผยแพร่
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="program-name-th" className="text-xs font-bold">
                  ชื่อหลักสูตร (ภาษาไทย) *
                </Label>
                <Input
                  id="program-name-th"
                  value={form.nameTh}
                  onChange={(event) => setForm((prev) => ({ ...prev, nameTh: event.target.value }))}
                  placeholder="เช่น สาขาวิชาช่างยนต์ (ยานยนต์และเครื่องกล)"
                  className="text-xs rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="program-name-en" className="text-xs font-bold">
                  ชื่อหลักสูตร (ภาษาอังกฤษ)
                </Label>
                <Input
                  id="program-name-en"
                  value={form.nameEn}
                  onChange={(event) => {
                    const value = event.target.value;
                    setForm((prev) => ({
                      ...prev,
                      nameEn: value,
                      slug: prev.slug || slugify(value),
                    }));
                  }}
                  placeholder="Automotive & Mechanical Technology"
                  className="text-xs rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="program-slug" className="text-xs font-bold">
                  Slug (ลิงก์) *
                </Label>
                <Input
                  id="program-slug"
                  value={form.slug}
                  onChange={(event) => setForm((prev) => ({ ...prev, slug: event.target.value }))}
                  placeholder="automotive"
                  className="text-xs rounded-xl font-mono"
                />
                <p className="text-[10px] text-muted-foreground">
                  ใช้เป็นแฮชของหน้าเว็บ เช่น /courses#{form.slug || 'automotive'}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="program-icon" className="text-xs font-bold">
                  ไอคอน
                </Label>
                <select
                  id="program-icon"
                  value={form.icon}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, icon: event.target.value as ProgramIconKey }))
                  }
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                >
                  {PROGRAM_ICON_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="program-theme" className="text-xs font-bold">
                  ชุดสี
                </Label>
                <select
                  id="program-theme"
                  value={form.theme}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, theme: event.target.value as ProgramTheme }))
                  }
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                >
                  {PROGRAM_THEME_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">ระดับที่เปิดสอน *</Label>
                <div className="flex items-center gap-4 h-10">
                  {PROGRAM_LEVELS.map((level) => (
                    <label key={level} className="flex items-center gap-2 text-sm cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.levels.includes(level)}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            levels: event.target.checked
                              ? [...prev.levels, level]
                              : prev.levels.filter((item) => item !== level),
                          }))
                        }
                        className="h-4 w-4 rounded border-border accent-[#8b0000]"
                      />
                      {level}
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5 sm:w-40">
                <Label htmlFor="program-order" className="text-xs font-bold">
                  ลำดับการแสดง
                </Label>
                <Input
                  id="program-order"
                  type="number"
                  min={0}
                  value={form.displayOrder}
                  onChange={(event) => setForm((prev) => ({ ...prev, displayOrder: event.target.value }))}
                  className="text-xs rounded-xl"
                />
              </div>
              <label className="flex items-center gap-2 rounded-xl border border-border px-3 h-10 text-xs font-semibold cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(event) => setForm((prev) => ({ ...prev, isPublished: event.target.checked }))}
                  className="h-4 w-4 rounded border-border accent-[#8b0000]"
                />
                เผยแพร่บนหน้าเว็บ
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="program-tagline-th" className="text-xs font-bold">
                  คำโปรย (ภาษาไทย)
                </Label>
                <Input
                  id="program-tagline-th"
                  value={form.taglineTh}
                  onChange={(event) => setForm((prev) => ({ ...prev, taglineTh: event.target.value }))}
                  placeholder="จุดเด่นของหลักสูตร 1 บรรทัด"
                  className="text-xs rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="program-tagline-en" className="text-xs font-bold">
                  คำโปรย (ภาษาอังกฤษ)
                </Label>
                <Input
                  id="program-tagline-en"
                  value={form.taglineEn}
                  onChange={(event) => setForm((prev) => ({ ...prev, taglineEn: event.target.value }))}
                  placeholder="One-line program highlight"
                  className="text-xs rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="program-desc-th" className="text-xs font-bold">
                  รายละเอียดหลักสูตร (ภาษาไทย)
                </Label>
                <Textarea
                  id="program-desc-th"
                  rows={3}
                  value={form.descTh}
                  onChange={(event) => setForm((prev) => ({ ...prev, descTh: event.target.value }))}
                  placeholder="อธิบายภาพรวมของหลักสูตร"
                  className="text-xs rounded-xl resize-y"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="program-desc-en" className="text-xs font-bold">
                  รายละเอียดหลักสูตร (ภาษาอังกฤษ)
                </Label>
                <Textarea
                  id="program-desc-en"
                  rows={3}
                  value={form.descEn}
                  onChange={(event) => setForm((prev) => ({ ...prev, descEn: event.target.value }))}
                  placeholder="Program overview in English"
                  className="text-xs rounded-xl resize-y"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="program-skills-th" className="text-xs font-bold">
                  ทักษะเด่น (ภาษาไทย)
                </Label>
                <Textarea
                  id="program-skills-th"
                  rows={5}
                  value={form.skillsTh}
                  onChange={(event) => setForm((prev) => ({ ...prev, skillsTh: event.target.value }))}
                  placeholder={'บรรทัดละ 1 รายการ\nเช่น การตรวจวิเคราะห์เครื่องยนต์ด้วย OBD-II'}
                  className="text-xs rounded-xl resize-y"
                />
                <p className="text-[10px] text-muted-foreground">บรรทัดละ 1 รายการ</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="program-skills-en" className="text-xs font-bold">
                  ทักษะเด่น (ภาษาอังกฤษ)
                </Label>
                <Textarea
                  id="program-skills-en"
                  rows={5}
                  value={form.skillsEn}
                  onChange={(event) => setForm((prev) => ({ ...prev, skillsEn: event.target.value }))}
                  placeholder={'One item per line\ne.g. Engine diagnostics with OBD-II'}
                  className="text-xs rounded-xl resize-y"
                />
                <p className="text-[10px] text-muted-foreground">บรรทัดละ 1 รายการ</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="program-careers-th" className="text-xs font-bold">
                  เส้นทางอาชีพ (ภาษาไทย)
                </Label>
                <Textarea
                  id="program-careers-th"
                  rows={5}
                  value={form.careersTh}
                  onChange={(event) => setForm((prev) => ({ ...prev, careersTh: event.target.value }))}
                  placeholder={'บรรทัดละ 1 รายการ\nเช่น ช่างเทคนิคศูนย์บริการรถยนต์'}
                  className="text-xs rounded-xl resize-y"
                />
                <p className="text-[10px] text-muted-foreground">บรรทัดละ 1 รายการ</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="program-careers-en" className="text-xs font-bold">
                  เส้นทางอาชีพ (ภาษาอังกฤษ)
                </Label>
                <Textarea
                  id="program-careers-en"
                  rows={5}
                  value={form.careersEn}
                  onChange={(event) => setForm((prev) => ({ ...prev, careersEn: event.target.value }))}
                  placeholder={'One item per line\ne.g. Dealership Automotive Technician'}
                  className="text-xs rounded-xl resize-y"
                />
                <p className="text-[10px] text-muted-foreground">บรรทัดละ 1 รายการ</p>
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                ยกเลิก
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="gap-2 bg-[#8b0000] hover:bg-[#700000] text-white font-bold"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                {saving ? 'กำลังบันทึก...' : 'บันทึกหลักสูตร'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md text-left">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-rose-600">ยืนยันการลบหลักสูตร</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              การลบจะนำหลักสูตรออกจากหน้าเว็บทันทีและไม่สามารถย้อนกลับได้
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-sm dark:border-rose-900/50 dark:bg-rose-950/30">
            <p className="font-semibold text-foreground">{deleteTarget?.name_th}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{deleteTarget?.name_en || deleteTarget?.slug}</p>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              ยกเลิก
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={handleDelete}
              className="gap-2"
            >
              {deleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
              {deleting ? 'กำลังลบ...' : 'ลบหลักสูตร'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
