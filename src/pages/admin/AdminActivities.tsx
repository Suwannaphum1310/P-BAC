import { useState, useEffect } from 'react';
import AdminLayout from '@/components/AdminLayout';
import {
  Sparkles,
  Plus,
  Search,
  Edit3,
  Trash2,
  ExternalLink,
  Eye,
  EyeOff,
  Calendar,
  MapPin,
  CheckCircle2,
  RotateCcw,
  Tag,
  ImageIcon,
  ArrowUpDown,
  Heart,
  Trophy,
  Compass,
  BookOpen,
  Flag
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import {
  CampusActivity,
  getActivities,
  addActivity,
  updateActivity,
  deleteActivity,
  resetActivitiesToDefault,
  onActivitiesChanged,
} from '@/services/activityService';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { withBase } from '@/utils/basePath';

const PRESET_TAGS = [
  'ประเพณีสำคัญ',
  'กีฬาและสุขภาพ',
  'สายสัมพันธ์',
  'พัฒนาทักษะชีวิต',
  'จิตอาสา',
  'วิชาการและนวัตกรรม',
  'กิจกรรมนักศึกษา',
];

export default function AdminActivities() {
  const [activities, setActivities] = useState<CampusActivity[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTag, setSelectedTag] = useState('all');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    titleTh: '',
    titleEn: '',
    descTh: '',
    descEn: '',
    tag: 'ประเพณีสำคัญ',
    customTag: '',
    date: '',
    location: '',
    imageUrl: '',
    isPublished: true,
  });

  useEffect(() => {
    setActivities(getActivities());
    const unsub = onActivitiesChanged(list => setActivities(list));
    return unsub;
  }, []);

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormData({
      titleTh: '',
      titleEn: '',
      descTh: '',
      descEn: '',
      tag: 'ประเพณีสำคัญ',
      customTag: '',
      date: 'ตลอดปีการศึกษา',
      location: 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต',
      imageUrl: '',
      isPublished: true,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (act: CampusActivity) => {
    setEditingId(act.id);
    const isCustom = !PRESET_TAGS.includes(act.tag);
    setFormData({
      titleTh: act.titleTh,
      titleEn: act.titleEn || '',
      descTh: act.descTh,
      descEn: act.descEn || '',
      tag: isCustom ? 'custom' : act.tag,
      customTag: isCustom ? act.tag : '',
      date: act.date || '',
      location: act.location || '',
      imageUrl: act.imageUrl || '',
      isPublished: act.isPublished !== false,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.titleTh.trim() || !formData.descTh.trim()) {
      toast.error('กรุณากรอกชื่อกิจกรรมและรายละเอียดภาษาไทย');
      return;
    }

    const resolvedTag = formData.tag === 'custom' ? (formData.customTag.trim() || 'กิจกรรมทั่วไป') : formData.tag;

    if (editingId) {
      updateActivity(editingId, {
        titleTh: formData.titleTh.trim(),
        titleEn: formData.titleEn.trim() || formData.titleTh.trim(),
        descTh: formData.descTh.trim(),
        descEn: formData.descEn.trim() || formData.descTh.trim(),
        tag: resolvedTag,
        date: formData.date.trim() || undefined,
        location: formData.location.trim() || undefined,
        imageUrl: formData.imageUrl.trim() || undefined,
        isPublished: formData.isPublished,
      });
      toast.success('บันทึกการแก้ไขข้อมูลกิจกรรมเรียบร้อยแล้ว');
    } else {
      addActivity({
        titleTh: formData.titleTh.trim(),
        titleEn: formData.titleEn.trim() || formData.titleTh.trim(),
        descTh: formData.descTh.trim(),
        descEn: formData.descEn.trim() || formData.descTh.trim(),
        tag: resolvedTag,
        date: formData.date.trim() || undefined,
        location: formData.location.trim() || undefined,
        imageUrl: formData.imageUrl.trim() || undefined,
        isPublished: formData.isPublished,
      });
      toast.success('เพิ่มกิจกรรมใหม่เรียบร้อยแล้ว');
    }

    setModalOpen(false);
  };

  const handleDelete = (id: string, title: string) => {
    if (confirm(`ต้องการลบกิจกรรม "${title}" หรือไม่?`)) {
      deleteActivity(id);
      toast.info('ลบกิจกรรมเรียบร้อยแล้ว');
    }
  };

  const handleTogglePublish = (act: CampusActivity) => {
    const nextStatus = !act.isPublished;
    updateActivity(act.id, { isPublished: nextStatus });
    toast.success(nextStatus ? 'เปิดแสดงกิจกรรมแล้ว' : 'ซ่อนกิจกรรมเป็นฉบับร่างแล้ว');
  };

  const handleResetDefaults = () => {
    if (confirm('ต้องการคืนค่ากิจกรรมทั้งหมดเป็นค่าเริ่มต้นของวิทยาลัยหรือไม่? ข้อมูลที่แก้ไขเองจะถูกรีเซ็ต')) {
      resetActivitiesToDefault();
      toast.info('คืนค่ากิจกรรมเป็นค่าเริ่มต้นเรียบร้อยแล้ว');
    }
  };

  // Filter activities
  const filteredActivities = activities.filter(act => {
    const matchSearch =
      act.titleTh.toLowerCase().includes(searchTerm.toLowerCase()) ||
      act.titleEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      act.descTh.toLowerCase().includes(searchTerm.toLowerCase()) ||
      act.tag.toLowerCase().includes(searchTerm.toLowerCase());
    const matchTag = selectedTag === 'all' || act.tag === selectedTag;
    return matchSearch && matchTag;
  });

  return (
    <AdminLayout title="จัดการกิจกรรมและประเพณีวิทยาลัย">
      <div className="space-y-6 text-left">
        {/* Header & Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
                Campus Activities & Traditions
              </span>
              <span className="text-xs text-muted-foreground">• ซิงค์ตรงกับหน้าชีวิตในวิทยาลัย</span>
            </div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight">
              จัดการข้อมูลกิจกรรมและประเพณีวิทยาลัย
            </h1>
            <p className="text-xs text-muted-foreground">
              เพิ่ม ลบ แก้ไข รายละเอียดกิจกรรม รูปภาพ วันที่จัด และสถานะเผยแพร่ในหน้าชีวิตในวิทยาลัย (Campus Life)
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              onClick={handleOpenAdd}
              className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold rounded-xl gap-1.5 shadow-md"
            >
              <Plus size={15} /> เพิ่มกิจกรรมใหม่
            </Button>
            <Button
              asChild
              variant="outline"
              className="text-xs rounded-xl gap-1.5"
            >
              <Link to="/activities-calendar" target="_blank" rel="noopener noreferrer">
                <ExternalLink size={14} /> เปิดดูหน้ากิจกรรม
              </Link>
            </Button>
            <Button
              variant="ghost"
              onClick={handleResetDefaults}
              className="text-xs text-muted-foreground hover:text-foreground gap-1"
              title="คืนค่ากิจกรรมเป็น 6 กิจกรรมหลักเริ่มต้น"
            >
              <RotateCcw size={13} /> รีเซ็ตเริ่มต้น
            </Button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card/60 dark:bg-slate-900/40 p-3 rounded-2xl border border-border/80 ">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="ค้นหากิจกรรมตามชื่อ รายละเอียด หรือแท็ก..."
              className="pl-9 h-9 text-xs rounded-xl bg-background "
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => setSelectedTag('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                selectedTag === 'all'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'bg-background hover:bg-muted text-foreground border border-border/60'
              }`}
            >
              ทั้งหมด ({activities.length})
            </button>
            {PRESET_TAGS.map(tag => {
              const count = activities.filter(a => a.tag === tag).length;
              if (count === 0) return null;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    selectedTag === tag
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'bg-background hover:bg-muted text-foreground border border-border/60'
                  }`}
                >
                  {tag} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Activities Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredActivities.map(act => (
            <div
              key={act.id}
              className={`rounded-2xl border transition-all flex flex-col justify-between overflow-hidden shadow-xs hover:shadow-md ${
                act.isPublished
                  ? 'bg-card border-border/80 hover:border-primary/40'
                  : 'bg-muted/40 border-dashed border-border opacity-75'
              } `}
            >
              {/* Image Banner */}
              {act.imageUrl && (
                <div className="relative h-44 w-full overflow-hidden bg-slate-900/10">
                  <img
                    src={withBase(act.imageUrl)}
                    alt={act.titleTh}
                    className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                    onError={e => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                  <div className="absolute top-2.5 left-2.5">
                    <Badge className="bg-[#8b0000] text-white text-[10px] font-bold shadow-sm">
                      {act.tag}
                    </Badge>
                  </div>
                  <div className="absolute top-2.5 right-2.5">
                    <Badge
                      variant={act.isPublished ? 'default' : 'secondary'}
                      className={`text-[10px] font-semibold ${
                        act.isPublished ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-white'
                      }`}
                    >
                      {act.isPublished ? 'เผยแพร่แล้ว' : 'ฉบับร่าง'}
                    </Badge>
                  </div>
                </div>
              )}

              {/* Content Body */}
              <div className="p-4 space-y-2.5 flex-1">
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-foreground line-clamp-1">
                    {act.titleTh}
                  </h3>
                  {act.titleEn && (
                    <p className="text-xs text-muted-foreground line-clamp-1 italic">
                      {act.titleEn}
                    </p>
                  )}
                </div>

                <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                  {act.descTh}
                </p>

                <div className="pt-2 border-t border-border/40 space-y-1 text-[11px] text-muted-foreground">
                  {act.date && (
                    <div className="flex items-center gap-1.5">
                      <Calendar size={12} className="text-primary shrink-0" />
                      <span>{act.date}</span>
                    </div>
                  )}
                  {act.location && (
                    <div className="flex items-center gap-1.5">
                      <MapPin size={12} className="text-amber-500 shrink-0" />
                      <span className="truncate">{act.location}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="px-4 py-2.5 bg-muted/30 border-t border-border/40 flex items-center justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleTogglePublish(act)}
                  className="h-8 text-xs text-muted-foreground hover:text-foreground gap-1 px-2"
                >
                  {act.isPublished ? (
                    <>
                      <EyeOff size={13} /> ซ่อนกิจกรรม
                    </>
                  ) : (
                    <>
                      <Eye size={13} /> แสดงกิจกรรม
                    </>
                  )}
                </Button>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEdit(act)}
                    className="h-8 text-xs rounded-xl gap-1 text-primary hover:text-primary"
                  >
                    <Edit3 size={12} /> แก้ไขข้อมูล
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(act.id, act.titleTh)}
                    className="h-8 w-8 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    title="ลบกิจกรรม"
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CREATE / EDIT ACTIVITY MODAL */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-xl bg-card/95 dark:bg-slate-950/95 backdrop-blur-2xl border border-border/80 dark:border-white/10 rounded-3xl shadow-2xl p-6 max-h-[85vh] flex flex-col">
          <DialogHeader className="pb-3 border-b border-border/40 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 dark:bg-primary/20 border border-primary/25 flex items-center justify-center text-primary">
                <Sparkles size={20} />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold text-foreground">
                  {editingId ? 'แก้ไขข้อมูลกิจกรรมวิทยาลัย' : 'เพิ่มกิจกรรมใหม่ (Add Campus Activity)'}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  ระบุรายละเอียดกิจกรรมเพื่อแสดงผลในหน้าชีวิตในวิทยาลัยและข่าวสารกิจกรรม
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="py-4 space-y-4 overflow-y-auto flex-1 pr-1 text-left">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">
                ชื่อกิจกรรม (ภาษาไทย) *
              </Label>
              <Input
                value={formData.titleTh}
                onChange={e => setFormData(prev => ({ ...prev, titleTh: e.target.value }))}
                placeholder="เช่น การแข่งขันกีฬาภายใน พิกุลเกมส์ 2569"
                required
                className="h-10 text-xs font-semibold rounded-xl "
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">
                ชื่อกิจกรรม (ภาษาอังกฤษ)
              </Label>
              <Input
                value={formData.titleEn}
                onChange={e => setFormData(prev => ({ ...prev, titleEn: e.target.value }))}
                placeholder="เช่น Annual Pikul Games Sports Festival"
                className="h-10 text-xs rounded-xl "
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">หมวดหมู่ / แท็กกิจกรรม</Label>
                <select
                  value={formData.tag}
                  onChange={e => setFormData(prev => ({ ...prev, tag: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary "
                >
                  {PRESET_TAGS.map(t => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                  <option value="custom">+ กำหนดหมวดหมู่เอง...</option>
                </select>
                {formData.tag === 'custom' && (
                  <Input
                    value={formData.customTag}
                    onChange={e => setFormData(prev => ({ ...prev, customTag: e.target.value }))}
                    placeholder="พิมพ์ชื่อหมวดหมู่ที่ต้องการ..."
                    className="h-9 text-xs rounded-xl mt-1.5 "
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">ช่วงเวลาจัดกิจกรรม</Label>
                <Input
                  value={formData.date}
                  onChange={e => setFormData(prev => ({ ...prev, date: e.target.value }))}
                  placeholder="เช่น ธันวาคม 2569, ตลอดปีการศึกษา"
                  className="h-10 text-xs rounded-xl "
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">สถานที่จัดกิจกรรม</Label>
              <Input
                value={formData.location}
                onChange={e => setFormData(prev => ({ ...prev, location: e.target.value }))}
                placeholder="เช่น หอประชุมใหญ่ P-BAC หรือ ลานอเนกประสงค์"
                className="h-10 text-xs rounded-xl "
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">
                ลิงก์รูปภาพกิจกรรม (Image URL)
              </Label>
              <Input
                value={formData.imageUrl}
                onChange={e => setFormData(prev => ({ ...prev, imageUrl: e.target.value }))}
                placeholder="https://... หรือลิงก์ภาพประกอบกิจกรรม"
                className="h-10 text-xs font-mono rounded-xl "
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">
                รายละเอียดกิจกรรม (ภาษาไทย) *
              </Label>
              <Textarea
                rows={3}
                value={formData.descTh}
                onChange={e => setFormData(prev => ({ ...prev, descTh: e.target.value }))}
                placeholder="อธิบายกิจกรรม วัตถุประสงค์ และสิ่งที่นักศึกษาจะได้รับ..."
                required
                className="text-xs rounded-xl resize-none "
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">
                รายละเอียดกิจกรรม (ภาษาอังกฤษ)
              </Label>
              <Textarea
                rows={2}
                value={formData.descEn}
                onChange={e => setFormData(prev => ({ ...prev, descEn: e.target.value }))}
                placeholder="English description of the event..."
                className="text-xs rounded-xl resize-none "
              />
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-border/40">
              <input
                type="checkbox"
                id="is-published-cb"
                checked={formData.isPublished}
                onChange={e => setFormData(prev => ({ ...prev, isPublished: e.target.checked }))}
                className="rounded text-primary focus:ring-primary w-4 h-4 cursor-pointer "
              />
              <Label htmlFor="is-published-cb" className="text-xs font-medium text-foreground cursor-pointer">
                เผยแพร่ทันที (แสดงบนหน้าเว็บไซต์ Campus Life)
              </Label>
            </div>

            <DialogFooter className="pt-3 border-t border-border/40 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                className="text-xs rounded-xl"
              >
                ยกเลิก
              </Button>
              <Button
                type="submit"
                className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold rounded-xl gap-1.5 shadow-md"
              >
                <CheckCircle2 size={14} />
                {editingId ? 'บันทึกการแก้ไข' : 'ยืนยันเพิ่มกิจกรรม'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
