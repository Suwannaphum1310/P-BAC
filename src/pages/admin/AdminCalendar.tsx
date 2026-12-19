import { useState, useEffect } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { 
  Plus, Search, Edit, Trash2, Loader2, 
  Clock, BookOpen, GraduationCap, 
  CalendarDays, ExternalLink, FileDown, MapPin
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { calendarService, CalendarEvent } from '@/services/calendarService';
import { Link } from 'react-router-dom';
import { usePdfExport } from '@/hooks/usePdfExport';
import { useExcelExport } from '@/hooks/useExcelExport';

const CATEGORY_MAP: Record<string, { label: string; color: string; bg: string }> = {
  registration: { label: 'การลงทะเบียน', color: 'text-orange-700 dark:text-orange-300', bg: 'bg-orange-50 dark:bg-orange-950/30 border-orange-200 dark:border-orange-800' },
  classes: { label: 'การเรียนการสอน', color: 'text-green-700 dark:text-green-300', bg: 'bg-green-50 dark:bg-green-950/40 border-green-200 dark:border-green-800' },
  exam: { label: 'การสอบวัดผล', color: 'text-amber-700 dark:text-amber-300', bg: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800' },
  activity: { label: 'กิจกรรมวิทยาลัย', color: 'text-blue-700 dark:text-blue-300', bg: 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800' },
  holiday: { label: 'วันหยุดนักขัตฤกษ์', color: 'text-purple-700 dark:text-purple-300', bg: 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800' },
  general: { label: 'ทั่วไป', color: 'text-slate-700 dark:text-slate-300', bg: 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800' }
};

const AdminCalendar = () => {
  const { exportTableToPdf } = usePdfExport();
  const { exportTableToExcel } = useExcelExport();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    academic_year: '2569',
    semester: 'ภาคเรียนที่ 1',
    category: 'registration' as CalendarEvent['category'],
    start_date: '',
    end_date: '',
    date_display: '',
    time: '',
    location: '',
    description: '',
    color: '#8b0000',
    display_order: '1',
    is_published: true
  });

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const data = await calendarService.getEvents();
      setEvents(data);
    } catch (error) {
      console.error('Error fetching calendar events:', error);
      toast.error('ไม่สามารถโหลดข้อมูลปฏิทินการศึกษาได้');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (event?: CalendarEvent) => {
    if (event) {
      setSelectedEvent(event);
      setFormData({
        title: event.title,
        academic_year: String(event.academic_year || 2569),
        semester: event.semester || 'ภาคเรียนที่ 1',
        category: event.category || 'general',
        start_date: event.start_date || '',
        end_date: event.end_date || '',
        date_display: event.date_display || '',
        time: event.time || '',
        location: event.location || '',
        description: event.description || '',
        color: event.color || '#8b0000',
        display_order: String(event.display_order ?? 1),
        is_published: event.is_published !== false
      });
    } else {
      setSelectedEvent(null);
      setFormData({
        title: '',
        academic_year: '2569',
        semester: selectedSemester !== 'all' ? selectedSemester : 'ภาคเรียนที่ 1',
        category: 'registration',
        start_date: '',
        end_date: '',
        date_display: '',
        time: '',
        location: '',
        description: '',
        color: '#8b0000',
        display_order: String((events.length || 0) + 1),
        is_published: true
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.title.trim() || !formData.date_display.trim()) {
      toast.error('กรุณากรอกชื่อกำหนดการและช่วงวันที่แสดงผล');
      return;
    }

    setSaving(true);
    try {
      const payload: Partial<CalendarEvent> = {
        id: selectedEvent?.id,
        title: formData.title.trim(),
        academic_year: parseInt(formData.academic_year) || 2569,
        semester: formData.semester,
        category: formData.category,
        start_date: formData.start_date,
        end_date: formData.end_date,
        date_display: formData.date_display.trim(),
        time: formData.time.trim(),
        location: formData.location.trim(),
        description: formData.description.trim(),
        color: formData.color,
        display_order: parseInt(formData.display_order) || 0,
        is_published: formData.is_published
      };

      const res = await calendarService.saveEvent(payload);
      if (res.success) {
        toast.success(selectedEvent ? 'แก้ไขกำหนดการสำเร็จ' : 'เพิ่มกำหนดการใหม่เรียบร้อยแล้ว');
        setIsModalOpen(false);
        fetchEvents();
      } else {
        toast.error(res.error || 'บันทึกไม่สำเร็จ');
      }
    } catch (err: any) {
      toast.error(err.message || 'เกิดข้อผิดพลาดในการบันทึก');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedEvent) return;
    setSaving(true);
    try {
      const res = await calendarService.deleteEvent(selectedEvent.id);
      if (res.success) {
        toast.success('ลบกำหนดการเรียบร้อยแล้ว');
        setIsDeleteDialogOpen(false);
        setSelectedEvent(null);
        fetchEvents();
      } else {
        toast.error(res.error || 'ลบไม่สำเร็จ');
      }
    } catch (err: any) {
      toast.error(err.message || 'เกิดข้อผิดพลาด');
    } finally {
      setSaving(false);
    }
  };

  // Filter events
  const filteredEvents = events.filter(e => {
    const matchesSemester = selectedSemester === 'all' || e.semester === selectedSemester;
    const matchesSearch = 
      e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.date_display.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.description && e.description.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesSemester && matchesSearch;
  });

  const sem1Count = events.filter(e => e.semester === 'ภาคเรียนที่ 1').length;
  const sem2Count = events.filter(e => e.semester === 'ภาคเรียนที่ 2').length;

  return (
    <AdminLayout>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <CalendarDays size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">จัดการปฏิทินกิจกรรมและการศึกษา</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              กำหนดการเปิด-ปิดภาคเรียน การลงทะเบียน กิจกรรมวิทยาลัย และการสอบ (ซิงค์อัตโนมัติกับปฏิทินกิจกรรมหน้าเว็บ)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Link
            to="/activities-calendar"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm"
          >
            <ExternalLink size={14} />
            <span>ดูหน้าปฏิทินกิจกรรมสาธารณะ</span>
          </Link>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={filteredEvents.length === 0}
            onClick={async () => {
              await exportTableToPdf(
                filteredEvents.map((ev, i) => ({
                  no: i + 1,
                  semester: ev.semester,
                  date: ev.date_display,
                  title: ev.title,
                  category: CATEGORY_MAP[ev.category]?.label || ev.category,
                  description: ev.description || '-',
                })),
                [
                  { header: 'ลำดับ', key: 'no' },
                  { header: 'ภาคเรียน', key: 'semester' },
                  { header: 'วันที่', key: 'date' },
                  { header: 'กิจกรรม / กำหนดการ', key: 'title' },
                  { header: 'หมวดหมู่', key: 'category' },
                  { header: 'รายละเอียด', key: 'description' },
                ],
                {
                  title: 'ปฏิทินการศึกษา (P-BAC)',
                  subtitle: `จำนวน ${filteredEvents.length} รายการ`,
                  filename: 'academic_calendar_export',
                }
              );
              toast.success('ดาวน์โหลดไฟล์ PDF ปฏิทินการศึกษาเรียบร้อยแล้ว');
            }}
            className="gap-1.5 text-xs"
          >
            <FileDown size={14} />
            PDF
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={filteredEvents.length === 0}
            onClick={() => {
              exportTableToExcel(
                filteredEvents.map((ev, i) => ({
                  no: i + 1,
                  semester: ev.semester,
                  date: ev.date_display,
                  title: ev.title,
                  category: CATEGORY_MAP[ev.category]?.label || ev.category,
                  description: ev.description || '-',
                })),
                [
                  { header: 'ลำดับ', key: 'no' },
                  { header: 'ภาคเรียน', key: 'semester' },
                  { header: 'วันที่', key: 'date' },
                  { header: 'กิจกรรม / กำหนดการ', key: 'title' },
                  { header: 'หมวดหมู่', key: 'category' },
                  { header: 'รายละเอียด', key: 'description' },
                ],
                { filename: 'academic_calendar_export', sheetName: 'Calendar' }
              );
              toast.success('ดาวน์โหลดไฟล์ Excel ปฏิทินการศึกษาเรียบร้อยแล้ว');
            }}
            className="gap-1.5 text-xs"
          >
            <FileDown size={14} />
            Excel
          </Button>
          <Link
            to="/calendar"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            <span>ดูหน้าเว็บจริง</span>
            <ExternalLink size={13} />
          </Link>

          <Button onClick={() => handleOpenModal()} className="gap-2 text-xs sm:text-sm">
            <Plus size={16} />
            เพิ่มกำหนดการ
          </Button>
        </div>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-card rounded-xl p-4 border border-border flex items-center justify-between shadow-sm ">
          <div>
            <p className="text-xs text-muted-foreground">กำหนดการทั้งหมด</p>
            <p className="text-2xl font-black text-foreground mt-1">{events.length}</p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center">
            <CalendarDays size={18} />
          </div>
        </div>

        <div className="bg-card rounded-xl p-4 border border-border flex items-center justify-between shadow-sm ">
          <div>
            <p className="text-xs text-muted-foreground">ภาคเรียนที่ 1</p>
            <p className="text-2xl font-black text-primary mt-1">{sem1Count}</p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-primary flex items-center justify-center">
            <BookOpen size={18} />
          </div>
        </div>

        <div className="bg-card rounded-xl p-4 border border-border flex items-center justify-between shadow-sm ">
          <div>
            <p className="text-xs text-muted-foreground">ภาคเรียนที่ 2</p>
            <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{sem2Count}</p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center">
            <GraduationCap size={18} />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6 bg-card p-3 rounded-xl border border-border ">
        {/* Semester Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `ทั้งหมด (${events.length})` },
            { id: 'ภาคเรียนที่ 1', label: `ภาคเรียนที่ 1 (${sem1Count})` },
            { id: 'ภาคเรียนที่ 2', label: `ภาคเรียนที่ 2 (${sem2Count})` },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setSelectedSemester(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedSemester === tab.id
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative max-w-xs w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
          <Input
            placeholder="ค้นหากำหนดการ..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 text-xs h-9 "
          />
        </div>
      </div>

      {/* Events List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 bg-card rounded-2xl border border-border ">
          <Loader2 className="w-8 h-8 animate-spin text-primary mb-3" />
          <p className="text-sm text-muted-foreground">กำลังโหลดข้อมูลปฏิทินการศึกษา...</p>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-2xl border border-dashed border-border ">
          <CalendarDays className="mx-auto text-muted-foreground/40 mb-3" size={40} />
          <h3 className="text-base font-semibold text-foreground">ไม่พบกำหนดการ</h3>
          <p className="text-xs text-muted-foreground mt-1 mb-4">ยังไม่มีข้อมูลกำหนดการตามเงื่อนไขที่เลือก</p>
          <Button onClick={() => handleOpenModal()} size="sm" className="gap-1.5">
            <Plus size={14} /> เพิ่มกำหนดการแรก
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEvents.map((event, idx) => {
            const cat = CATEGORY_MAP[event.category] || CATEGORY_MAP.general;
            return (
              <div
                key={event.id}
                className="bg-card rounded-xl border border-border p-4 hover:border-primary/40 transition-all duration-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 "
              >
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  {/* Order & Color indicator */}
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm text-white flex-shrink-0 shadow-sm"
                    style={{ backgroundColor: event.color || '#8b0000' }}
                  >
                    {idx + 1}
                  </div>

                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${cat.bg} ${cat.color}`}>
                        {cat.label}
                      </span>
                      <span className="text-xs font-semibold text-primary">
                        {event.semester} / ปีการศึกษา {event.academic_year}
                      </span>
                      {!event.is_published && (
                        <span className="text-[10px] px-1.5 py-0.2 bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 rounded font-semibold">
                          ฉบับร่าง
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-foreground truncate">
                      {event.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <Clock size={13} className="text-primary flex-shrink-0" />
                        <span>{event.date_display}</span>
                        {event.time && <span className="font-bold text-amber-600 dark:text-amber-400">({event.time})</span>}
                      </div>
                      {event.location && (
                        <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                          <MapPin size={12} className="flex-shrink-0 text-amber-600" />
                          <span>{event.location}</span>
                        </div>
                      )}
                    </div>

                    {event.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2 pt-0.5">
                        {event.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 border-t md:border-t-0 pt-3 md:pt-0 border-border/60 self-end md:self-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenModal(event)}
                    className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-xs gap-1"
                  >
                    <Edit size={14} />
                    <span>แก้ไข</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => { setSelectedEvent(event); setIsDeleteDialogOpen(true); }}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs gap-1"
                  >
                    <Trash2 size={14} />
                    <span>ลบ</span>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE / EDIT DIALOG */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <CalendarDays className="text-primary" size={20} />
              <span>{selectedEvent ? 'แก้ไขกำหนดการ' : 'เพิ่มกำหนดการใหม่'}</span>
            </DialogTitle>
          </DialogHeader>

          <div className="grid gap-4 py-3">
            <div className="space-y-1.5">
              <Label htmlFor="title">ชื่อกำหนดการ / กิจกรรม *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="เช่น วันเปิดภาคเรียนที่ 1/2569, สอบกลางภาค"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="academic_year">ปีการศึกษา *</Label>
                <Input
                  id="academic_year"
                  type="number"
                  value={formData.academic_year}
                  onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
                  placeholder="2569"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="semester">ภาคเรียน *</Label>
                <Select
                  value={formData.semester}
                  onValueChange={(val) => setFormData({ ...formData, semester: val })}
                >
                  <SelectTrigger id="semester">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ภาคเรียนที่ 1">ภาคเรียนที่ 1</SelectItem>
                    <SelectItem value="ภาคเรียนที่ 2">ภาคเรียนที่ 2</SelectItem>
                    <SelectItem value="ภาคฤดูร้อน">ภาคฤดูร้อน</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="date_display">ข้อความช่วงเวลาที่แสดงผล *</Label>
              <Input
                id="date_display"
                value={formData.date_display}
                onChange={(e) => setFormData({ ...formData, date_display: e.target.value })}
                placeholder="เช่น 1 - 15 พฤษภาคม 2569 หรือ 18 พฤษภาคม 2569"
              />
              <p className="text-[11px] text-muted-foreground">ข้อความนี้จะแสดงบนปฏิทินของนักศึกษาและผู้เยี่ยมชม</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="start_date">วันที่เริ่มต้น (YYYY-MM-DD)</Label>
                <Input
                  id="start_date"
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="end_date">วันที่สิ้นสุด (ไม่จำเป็น)</Label>
                <Input
                  id="end_date"
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="time">เวลาจัดกิจกรรม (เช่น 12:30pm หรือ 09:00 - 15:00)</Label>
                <Input
                  id="time"
                  value={formData.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                  placeholder="เช่น 12:30pm หรือ 09:00 - 15:00"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="location">สถานที่จัดกิจกรรม</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="เช่น หอประชุมใหญ่ P-BAC"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="category">หมวดหมู่กำหนดการ</Label>
                <Select
                  value={formData.category}
                  onValueChange={(val: any) => setFormData({ ...formData, category: val })}
                >
                  <SelectTrigger id="category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="registration">การลงทะเบียน</SelectItem>
                    <SelectItem value="classes">การเรียนการสอน</SelectItem>
                    <SelectItem value="exam">การสอบวัดผล</SelectItem>
                    <SelectItem value="activity">กิจกรรมวิทยาลัย</SelectItem>
                    <SelectItem value="holiday">วันหยุดนักขัตฤกษ์</SelectItem>
                    <SelectItem value="general">ทั่วไป</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="color">สีธีมประจำกำหนดการ</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="color"
                    type="color"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="w-12 h-9 p-1 cursor-pointer "
                  />
                  <Input
                    type="text"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="font-mono text-xs flex-1 "
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">รายละเอียดเพิ่มเติม</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="ระบุคำอธิบาย ข้อแนะนำ หรือสถานที่..."
                className="min-h-[80px] text-xs "
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_published"
                  checked={formData.is_published}
                  onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
                  className="w-4 h-4 rounded text-primary focus:ring-primary "
                />
                <Label htmlFor="is_published" className="cursor-pointer text-xs">
                  เผยแพร่กำหนดการนี้ทันที
                </Label>
              </div>

              <div className="flex items-center gap-2">
                <Label htmlFor="display_order" className="text-xs">ลำดับ:</Label>
                <Input
                  id="display_order"
                  type="number"
                  value={formData.display_order}
                  onChange={(e) => setFormData({ ...formData, display_order: e.target.value })}
                  className="w-16 h-8 text-xs text-center "
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {selectedEvent ? 'บันทึกการแก้ไข' : 'เพิ่มกำหนดการ'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DELETE DIALOG */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>ยืนยันการลบกำหนดการ</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            คุณต้องการลบกำหนดการ "{selectedEvent?.title}" ใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>ยกเลิก</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              ลบกำหนดการ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminCalendar;

