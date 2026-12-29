import React, { useState, useEffect, useRef } from 'react';
import { useLocation, Link } from 'react-router-dom';
import TeacherLayout from '@/components/TeacherLayout';
import AdminLayout from '@/components/AdminLayout';
import { useAuth } from '@/contexts/AuthContext';
import { 
  documentService, 
  DocumentItem, 
  DocumentCategory, 
  DownloadLogEntry,
  CATEGORY_DEFINITIONS,
  getFormatColor
} from '@/services/documentService';
import {
  FileText, Plus, Search, Trash2, Edit3, Eye, Download, Printer,
  ExternalLink, UploadCloud, Clock, Check, X,
  AlertCircle, RefreshCw, Layers, Copy, Sparkles, BookOpen, FileCheck,
  Calendar, GraduationCap, Briefcase, Award
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { downloadRemoteOrLocalFile } from '@/utils/fileDownload';
import { siteUrl, withBase } from '@/utils/basePath';
import { printOrSavePdf, exportAsWordDoc, exportAsTextDoc } from '@/utils/documentGenerators';

const getCategoryIcon = (categoryId: string) => {
  switch (categoryId) {
    case 'all': return Layers;
    case 'forms': return FileCheck;
    case 'handbook': return BookOpen;
    case 'calendar': return Calendar;
    case 'curriculum': return GraduationCap;
    case 'teaching': return FileText;
    case 'internship': return Briefcase;
    case 'specialized': return Award;
    default: return FileText;
  }
};

export const TeacherDocuments: React.FC = () => {
  const location = useLocation();
  const { profile } = useAuth();
  const isAdminRoute = location.pathname.toLowerCase().startsWith('/dashboard');

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<DocumentCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DocumentItem | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);
  const [downloadLogs, setDownloadLogs] = useState<DownloadLogEntry[]>([]);

  // Upload state inside modal
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Form states
  const [formData, setFormData] = useState<Partial<DocumentItem>>({
    titleTh: '',
    titleEn: '',
    category: 'specialized',
    format: 'PDF (A4)',
    size: '',
    descTh: '',
    descEn: '',
    contentTh: [],
    fileUrl: '',
    fileName: '',
    fileType: '',
    isPublished: true,
  });
  const [contentInput, setContentInput] = useState('');

  // Load documents from Supabase (with local cache for first paint)
  const loadDocs = async () => {
    const list = await documentService.loadDocuments(true);
    setDocuments([...list]);
    try {
      const logs = await documentService.loadDownloadLogs();
      setDownloadLogs(logs);
    } catch (error) {
      console.warn('Could not load download logs:', error);
    }
  };

  useEffect(() => {
    void loadDocs();
    const handleUpdate = () => void loadDocs();
    window.addEventListener('pbac-documents-updated', handleUpdate);
    return () => window.removeEventListener('pbac-documents-updated', handleUpdate);
  }, []);

  // Filtered documents
  const filteredDocs = documents.filter((doc) => {
    const matchCategory = selectedCategory === 'all' || doc.category === selectedCategory;
    const matchStatus = 
      statusFilter === 'all' ||
      (statusFilter === 'published' && doc.isPublished) ||
      (statusFilter === 'draft' && !doc.isPublished);

    const term = searchTerm.toLowerCase().trim();
    const matchSearch =
      !term ||
      doc.titleTh.toLowerCase().includes(term) ||
      (doc.titleEn && doc.titleEn.toLowerCase().includes(term)) ||
      (doc.descTh && doc.descTh.toLowerCase().includes(term)) ||
      (doc.fileName && doc.fileName.toLowerCase().includes(term)) ||
      (doc.format && doc.format.toLowerCase().includes(term));

    return matchCategory && matchStatus && matchSearch;
  });

  // Stats calculation
  const totalDocs = documents.length;
  const publishedDocs = documents.filter(d => d.isPublished).length;
  const draftDocs = documents.filter(d => !d.isPublished).length;
  const totalDownloads = documents.reduce((sum, d) => sum + (d.downloadCount || 0), 0);

  // Open Add/Edit Modal
  const handleOpenModal = (doc?: DocumentItem) => {
    if (doc) {
      setEditingDoc(doc);
      setFormData({
        id: doc.id,
        titleTh: doc.titleTh,
        titleEn: doc.titleEn || '',
        category: doc.category,
        format: doc.format,
        size: doc.size,
        updatedDate: doc.updatedDate,
        descTh: doc.descTh,
        descEn: doc.descEn || '',
        contentTh: doc.contentTh ? [...doc.contentTh] : [],
        fileUrl: doc.fileUrl || '',
        fileName: doc.fileName || '',
        fileType: doc.fileType || '',
        isPublished: doc.isPublished,
      });
    } else {
      setEditingDoc(null);
      const todayThai = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());
      setFormData({
        titleTh: '',
        titleEn: '',
        category: 'specialized',
        format: 'PDF (A4)',
        size: '',
        updatedDate: todayThai,
        descTh: '',
        descEn: '',
        contentTh: [],
        fileUrl: '',
        fileName: '',
        fileType: '',
        isPublished: true,
      });
    }
    setContentInput('');
    setIsUploading(false);
    setUploadProgress(0);
    setIsModalOpen(true);
  };

  // Handle Physical File Upload to Supabase Storage
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit: 100MB
    const MAX_SIZE = 100 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      toast.error('ไฟล์มีขนาดใหญ่เกิน 100 MB กรุณาเลือกไฟล์ที่ขนาดเล็กลง');
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(30);

      const result = await documentService.uploadFile(file);
      setUploadProgress(100);

      // Auto-populate form fields from uploaded file
      const rawTitle = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const cleanTitle = rawTitle.replace(/[-_]/g, ' ');

      setFormData(prev => ({
        ...prev,
        fileUrl: result.publicUrl,
        fileName: result.fileName,
        fileType: result.fileType,
        size: result.sizeFormatted,
        format: result.formatDetected,
        titleTh: prev.titleTh?.trim() ? prev.titleTh : cleanTitle,
      }));

      toast.success(`อัปโหลดไฟล์ "${file.name}" ขึ้นเซิร์ฟเวอร์วิทยาลัยเรียบร้อยแล้ว (${result.sizeFormatted})`);
    } catch (err: any) {
      console.error('File upload error:', err);
      toast.error(err.message || 'การอัปโหลดไฟล์ล้มเหลว กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Add bullet point to contentTh
  const handleAddContentPoint = () => {
    const trimmed = contentInput.trim();
    if (!trimmed) return;
    setFormData(prev => ({
      ...prev,
      contentTh: [...(prev.contentTh || []), trimmed]
    }));
    setContentInput('');
  };

  // Remove bullet point
  const handleRemoveContentPoint = (index: number) => {
    setFormData(prev => ({
      ...prev,
      contentTh: (prev.contentTh || []).filter((_, i) => i !== index)
    }));
  };

  // Save Document
  const handleSave = async () => {
    if (!formData.titleTh?.trim()) {
      toast.error('กรุณาระบุชื่อเอกสาร (ภาษาไทย)');
      return;
    }

    const todayThai = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());

    const payload: Partial<DocumentItem> = {
      ...formData,
      titleTh: formData.titleTh.trim(),
      titleEn: formData.titleEn?.trim() || '',
      category: formData.category || 'specialized',
      format: formData.format?.trim() || 'PDF (A4)',
      size: formData.size?.trim() || '1.0 MB',
      updatedDate: formData.updatedDate || todayThai,
      descTh: formData.descTh?.trim() || '',
      descEn: formData.descEn?.trim() || '',
      contentTh: formData.contentTh || [],
      uploadedBy: profile?.full_name || 'อาจารย์ P-BAC',
      isPublished: formData.isPublished ?? true,
    };

    if (editingDoc) {
      payload.id = editingDoc.id;
    }

    const res = await documentService.saveDocument(payload);
    if (res.success) {
      toast.success(editingDoc ? 'แก้ไขข้อมูลเอกสารเรียบร้อยแล้ว' : 'เพิ่มเอกสารใหม่เข้าสู่ระบบเรียบร้อย');
      setIsModalOpen(false);
      void loadDocs();
    } else {
      toast.error(res.error || 'เกิดข้อผิดพลาดในการบันทึก');
    }
  };

  // Delete Document
  const handleDelete = async (id: string) => {
    const res = await documentService.deleteDocument(id);
    if (res.success) {
      toast.success('ลบเอกสารเรียบร้อยแล้ว');
      setDeleteConfirmId(null);
      void loadDocs();
    } else {
      toast.error(res.error || 'ไม่สามารถลบเอกสารได้');
    }
  };

  // Toggle publish
  const handleTogglePublish = async (id: string) => {
    const res = await documentService.togglePublish(id);
    if (!res.success) {
      toast.error(res.error || 'ไม่สามารถเปลี่ยนสถานะเผยแพร่ได้');
      return;
    }
    toast.success(res.isPublished ? 'เปิดเผยแพร่เอกสารแล้ว' : 'เปลี่ยนสถานะเป็นฉบับร่างแล้ว');
    void loadDocs();
  };

  // Copy link
  const handleCopyLink = (url: string) => {
    const isAbsolute = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url);
    navigator.clipboard.writeText(isAbsolute ? url : siteUrl(url));
    toast.success('คัดลอกลิงก์ดาวน์โหลดเรียบร้อย');
  };

  // Download uploaded physical file or trigger template download
  const handleDownloadDocFile = async (doc: DocumentItem) => {
    if (!doc.fileUrl) {
      documentService.incrementDownloadCount(doc.id, 'pdf_print');
      printOrSavePdf(doc.id, doc);
      toast.success(`กำลังเปิดหน้าต่างพิมพ์ / บันทึก PDF สำหรับ "${doc.titleTh}"`);
      return;
    }
    documentService.incrementDownloadCount(doc.id, 'file');
    const result = await downloadRemoteOrLocalFile(doc.fileUrl, doc.fileName || doc.titleTh);
    if (!result.ok) {
      toast.error(result.error || 'ไม่สามารถดาวน์โหลดไฟล์ได้');
      return;
    }
    toast.success(`เริ่มดาวน์โหลดไฟล์ "${result.fileName || doc.fileName || doc.titleTh}" เรียบร้อยแล้ว`);
  };

  // Reset to default
  const handleResetDefaults = async () => {
    if (window.confirm('คุณต้องการรีเซ็ตรายการเอกสารกลับเป็นค่าเริ่มต้นทางการของวิทยาลัยใช่หรือไม่? เอกสารที่เพิ่มเองอาจถูกแทนที่')) {
      try {
        await documentService.resetToDefaults();
        toast.success('รีเซ็ตเอกสารเป็นค่ามาตรฐานวิทยาลัยแล้ว');
        void loadDocs();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'ไม่สามารถรีเซ็ตเอกสารได้');
      }
    }
  };

  // Reset download counts to 0
  const handleResetDownloadCounts = async () => {
    if (window.confirm('คุณต้องการรีเซ็ตยอดดาวน์โหลดสะสมทั้งหมดเป็น 0 ครั้ง และล้างประวัติการดาวน์โหลดใช่หรือไม่?')) {
      try {
        await documentService.clearDownloadLogs();
        toast.success('รีเซ็ตยอดดาวน์โหลดสะสมเป็น 0 เรียบร้อยแล้ว');
        void loadDocs();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'ไม่สามารถรีเซ็ตยอดดาวน์โหลดได้');
      }
    }
  };

  const ContentBody = (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      {/* TOP HERO BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 p-6 sm:p-8 text-white border border-emerald-500/20 shadow-xl ">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30">
              <BookOpen size={14} />
              <span>ศูนย์จัดการเอกสารและคู่มือนักศึกษา (PBAC Document Center)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              จัดการเอกสารและคู่มือนักศึกษา
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              สำหรับอาจารย์และบุคลากร: อัปโหลด แก้ไข และจัดการแบบฟอร์ม คู่มือนักศึกษา แผนการสอน และไฟล์เฉพาะทางของวิทยาลัย รองรับทุกประเภทไฟล์ (.pdf, .docx, .xlsx, .pptx, .zip ฯลฯ) ข้อมูลจะซิงค์กับหน้าดาวน์โหลดสาธารณะทันที
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              type="button"
              onClick={() => setIsLogsModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 text-xs sm:text-sm font-semibold border border-blue-500/30 transition-all hover:scale-105 cursor-pointer"
            >
              <Clock size={15} />
              <span>ประวัติการดาวน์โหลด ({downloadLogs.length})</span>
            </Button>

            <Link
              to="/downloads"
              target="_blank"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold border border-white/20 transition-all hover:scale-105"
            >
              <ExternalLink size={15} />
              <span>ดูหน้าดาวน์โหลด</span>
            </Link>

            <Button
              type="button"
              onClick={() => handleOpenModal()}
              className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-500/20 flex items-center gap-2 transition-all hover:scale-105 cursor-pointer"
            >
              <Plus size={16} className="stroke-[3]" />
              <span>เพิ่มเอกสาร / อัปโหลดไฟล์</span>
            </Button>
          </div>
        </div>

        {/* METRICS ROW */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10">
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 ">
            <div className="text-xs text-slate-400 font-medium">เอกสารทั้งหมด</div>
            <div className="text-2xl font-black text-white mt-1 font-mono">{totalDocs} <span className="text-xs font-normal text-slate-400">รายการ</span></div>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 ">
            <div className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> เผยแพร่อยู่
            </div>
            <div className="text-2xl font-black text-emerald-300 mt-1 font-mono">{publishedDocs} <span className="text-xs font-normal text-slate-400">รายการ</span></div>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 ">
            <div className="text-xs text-amber-400 font-medium">ฉบับร่าง (ซ่อนอยู่)</div>
            <div className="text-2xl font-black text-amber-300 mt-1 font-mono">{draftDocs} <span className="text-xs font-normal text-slate-400">รายการ</span></div>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 ">
            <div className="text-xs text-blue-400 font-medium">ยอดดาวน์โหลดสะสม</div>
            <div className="text-2xl font-black text-blue-300 mt-1 font-mono flex items-baseline justify-between">
              <span>{totalDownloads.toLocaleString()} <span className="text-xs font-normal text-slate-400">ครั้ง</span></span>
              {totalDownloads > 0 && (
                <button
                  type="button"
                  onClick={handleResetDownloadCounts}
                  title="รีเซ็ตยอดเป็น 0"
                  className="text-[10px] text-slate-400 hover:text-red-400 underline font-sans cursor-pointer ml-2"
                >
                  รีเซ็ตเป็น 0
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="bg-card border border-border rounded-2xl p-4 shadow-sm space-y-4 ">
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* Search input */}
          <div className="relative flex-1 w-full">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ค้นหาชื่อเอกสาร, ชื่อไฟล์, รายละเอียด..."
              className="pl-10 pr-9 h-10 rounded-xl bg-background border-border text-sm focus-visible:ring-1 "
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-xs text-muted-foreground hover:text-foreground rounded-md transition-colors"
                title="ล้างคำค้นหา"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Status selector */}
          <div className="flex items-center gap-1.5 bg-muted/60 p-1 rounded-xl shrink-0 text-xs font-medium ">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-all ${statusFilter === 'all' ? 'bg-card text-foreground shadow-xs font-bold' : 'text-muted-foreground hover:text-foreground'}`}
            >
              ทั้งหมด ({totalDocs})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('published')}
              className={`px-3 py-1.5 rounded-lg transition-all ${statusFilter === 'published' ? 'bg-emerald-500 text-slate-950 font-bold shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
            >
              เผยแพร่ ({publishedDocs})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('draft')}
              className={`px-3 py-1.5 rounded-lg transition-all ${statusFilter === 'draft' ? 'bg-amber-500 text-slate-950 font-bold shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
            >
              ฉบับร่าง ({draftDocs})
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetDefaults}
            title="รีเซ็ตเป็นค่าเริ่มต้นของวิทยาลัย"
            className="text-xs text-muted-foreground hover:text-foreground shrink-0 h-10 rounded-xl"
          >
            <RefreshCw size={13} className="mr-1.5" />
            รีเซ็ตมาตรฐาน
          </Button>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
          {CATEGORY_DEFINITIONS.map((cat) => {
            const count = cat.id === 'all' 
              ? documents.length 
              : documents.filter(d => d.category === cat.id).length;
            const active = selectedCategory === cat.id;
            const CategoryIcon = getCategoryIcon(cat.id);

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40 font-bold shadow-xs'
                    : 'bg-muted/40 text-muted-foreground border border-transparent hover:bg-muted hover:text-foreground'
                }`}
              >
                <CategoryIcon size={13} className="shrink-0" />
                <span>{cat.labelTh}</span>
                <span className="text-[10px] opacity-70">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* DOCUMENT CARDS GRID */}
      {filteredDocs.length === 0 ? (
        <div className="p-12 text-center bg-card border border-border rounded-2xl space-y-3 ">
          <AlertCircle size={36} className="mx-auto text-muted-foreground" />
          <h3 className="text-base font-bold text-foreground">ไม่พบเอกสารตามเงื่อนไขที่เลือก</h3>
          <p className="text-xs text-muted-foreground">ลองล้างการค้นหาหรือกดปุ่ม &quot;เพิ่มเอกสารใหม่&quot; ด้านบน</p>
          <Button
            type="button"
            onClick={() => handleOpenModal()}
            className="mt-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs rounded-xl"
          >
            <Plus size={14} className="mr-1" /> เพิ่มเอกสารใหม่
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDocs.map((doc) => {
            const style = getFormatColor(doc.format);
            const catDef = CATEGORY_DEFINITIONS.find(c => c.id === doc.category);

            return (
              <div
                key={doc.id}
                className={`bg-card border rounded-2xl p-5 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between text-left relative group ${
                  doc.isPublished ? 'border-border' : 'border-amber-400/40 bg-amber-50/10 dark:bg-amber-950/10'
                } `}
              >
                <div>
                  {/* Top Bar: Badges & Publish Toggle */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2 py-0.5 rounded-lg border ${style.bg} ${style.text} ${style.border}`}>
                        <FileText size={12} className="shrink-0" />
                        <span>{doc.format}</span>
                      </span>

                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-lg bg-muted text-muted-foreground">
                        {catDef?.labelTh || doc.category}
                      </span>
                    </div>

                    {/* Quick Publish Toggle */}
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(doc.id)}
                      title={doc.isPublished ? 'คลิกเพื่อซ่อนเป็นฉบับร่าง' : 'คลิกเพื่อเผยแพร่'}
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 transition-all ${
                        doc.isPublished
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${doc.isPublished ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                      <span>{doc.isPublished ? 'เผยแพร่' : 'ฉบับร่าง'}</span>
                    </button>
                  </div>

                  {/* Title */}
                  <h3 className="font-bold text-foreground text-sm sm:text-base leading-snug line-clamp-2 mb-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    {doc.titleTh}
                  </h3>
                  {doc.titleEn && (
                    <div className="text-xs text-muted-foreground line-clamp-1 mb-2 font-mono">
                      {doc.titleEn}
                    </div>
                  )}

                  {/* Description */}
                  <p className="text-xs text-muted-foreground line-clamp-2 mb-3 leading-relaxed">
                    {doc.descTh || 'ไม่มีคำอธิบายเพิ่มเติม'}
                  </p>

                  {/* Content Highlights */}
                  {doc.contentTh && doc.contentTh.length > 0 && (
                    <div className="space-y-1 mb-4 p-2.5 rounded-xl bg-muted/40 border border-border/40 text-[11px] ">
                      <div className="font-bold text-muted-foreground text-[10px] uppercase tracking-wider">
                        สารบัญ / รายละเอียดสำคัญ:
                      </div>
                      {doc.contentTh.slice(0, 2).map((item, idx) => (
                        <div key={idx} className="flex items-start gap-1.5 text-muted-foreground line-clamp-1">
                          <Check size={12} className="text-emerald-500 shrink-0 mt-0.5" />
                          <span className="truncate">{item}</span>
                        </div>
                      ))}
                      {doc.contentTh.length > 2 && (
                        <div className="text-[10px] text-muted-foreground/70 italic">
                          +{doc.contentTh.length - 2} หัวข้อเพิ่มเติม
                        </div>
                      )}
                    </div>
                  )}

                  {/* File Metadata Pill */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground mb-4 font-mono">
                    <span className="flex items-center gap-1">
                      <Layers size={12} /> {doc.size}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock size={12} /> {doc.updatedDate}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-blue-500">
                      <Download size={12} /> {doc.downloadCount || 0}
                    </span>
                  </div>
                </div>

                {/* BOTTOM ACTIONS BAR */}
                <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {/* Direct download or open preview/export */}
                    {doc.fileUrl ? (
                      <button
                        type="button"
                        onClick={() => handleDownloadDocFile(doc)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 transition-colors cursor-pointer"
                      >
                        <Download size={13} />
                        <span>ดาวน์โหลด</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:text-primary/80 px-2.5 py-1.5 rounded-lg bg-primary/10 border border-primary/20 transition-colors cursor-pointer"
                        >
                          <Eye size={13} />
                          <span>พรีวิว</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            documentService.incrementDownloadCount(doc.id, 'word');
                            exportAsWordDoc(doc.id, doc);
                            toast.success(`ดาวน์โหลด Word (.doc) "${doc.titleTh}" เรียบร้อย`);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 px-2 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 transition-colors cursor-pointer"
                          title="ดาวน์โหลด Microsoft Word (.doc)"
                        >
                          <Download size={12} />
                          <span>Word</span>
                        </button>
                      </>
                    )}

                    {doc.fileUrl && (
                      <button
                        type="button"
                        onClick={() => handleCopyLink(doc.fileUrl!)}
                        title="คัดลอกลิงก์ไฟล์ตรง"
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                      >
                        <Copy size={13} />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenModal(doc)}
                      title="แก้ไขข้อมูลเอกสาร"
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmId(doc.id)}
                      title="ลบเอกสาร"
                      className="p-1.5 rounded-lg text-red-500/70 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[92vh] overflow-y-auto text-left bg-card text-card-foreground border border-border shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl font-bold flex items-center gap-2">
              <UploadCloud className="text-emerald-500" size={22} />
              <span>{editingDoc ? 'แก้ไขข้อมูลเอกสารและคู่มือ' : 'เพิ่มเอกสาร / อัปโหลดไฟล์เฉพาะทางวิทยาลัย'}</span>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-5 py-3">
            {/* FILE UPLOAD DROPZONE */}
            <div className="p-4 rounded-2xl border-2 border-dashed border-emerald-500/40 bg-emerald-50/20 dark:bg-emerald-950/20 space-y-3 ">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="space-y-1 text-center sm:text-left">
                  <div className="text-sm font-bold text-foreground flex items-center justify-center sm:justify-start gap-1.5">
                    <Sparkles size={16} className="text-emerald-500" />
                    <span>อัปโหลดไฟล์ขึ้นเซิร์ฟเวอร์วิทยาลัย</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    รองรับทุกประเภทไฟล์: PDF, Word (.docx/.doc), Excel (.xlsx/.xls), PowerPoint (.pptx), ZIP, RAR, CAD, รูปภาพ และเอกสารเฉพาะทางทุกชนิด (สูงสุด 100 MB)
                  </p>
                </div>

                <label className="shrink-0 cursor-pointer">
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    disabled={isUploading}
                    onChange={handleFileUpload}
                  />
                  <div className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-sm ${
                    isUploading
                      ? 'bg-muted text-muted-foreground cursor-not-allowed'
                      : 'bg-emerald-500 hover:bg-emerald-600 text-slate-950 hover:scale-105'
                  } `}>
                    {isUploading ? <RefreshCw size={14} className="animate-spin" /> : <UploadCloud size={14} />}
                    <span>{isUploading ? 'กำลังอัปโหลด...' : 'เลือกไฟล์จากเครื่อง'}</span>
                  </div>
                </label>
              </div>

              {/* Upload Progress Bar */}
              {isUploading && (
                <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                  <div 
                    className="bg-emerald-500 h-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}

              {/* Uploaded File Chip Preview */}
              {formData.fileUrl && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-card border border-emerald-500/30 text-xs ">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileCheck size={18} className="text-emerald-500 shrink-0" />
                    <div className="truncate">
                      <span className="font-bold text-foreground block truncate">{formData.fileName || 'ไฟล์เอกสาร'}</span>
                      <span className="text-[11px] text-muted-foreground font-mono">{formData.size} • {formData.format}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await downloadRemoteOrLocalFile(formData.fileUrl, formData.fileName || formData.titleTh || 'document');
                        if (!res.ok) toast.error('ไม่สามารถดาวน์โหลดไฟล์ได้');
                        else toast.success(`ดาวน์โหลด "${res.fileName}" สำเร็จ`);
                      }}
                      className="text-emerald-600 dark:text-emerald-400 hover:underline font-bold text-xs cursor-pointer"
                    >
                      ดาวน์โหลดตรวจสอบไฟล์
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, fileUrl: '', fileName: '', size: '' }))}
                      className="text-red-500 hover:text-red-600 p-1"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* EXTERNAL LINK OPTION (ALTERNATIVE) */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                หรือใส่ลิงก์ไฟล์ตรง / Google Drive / OneDrive (กรณีไม่ได้อัปโหลดไฟล์ตรง)
              </Label>
              <Input
                type="url"
                value={formData.fileUrl || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, fileUrl: e.target.value }))}
                placeholder="https://... หรือปล่อยว่างถ้าใช้เทมเพลตมาตรฐาน"
                className="h-9 text-xs font-mono "
              />
            </div>

            {/* DOCUMENT DETAILS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="titleTh" className="text-xs font-bold text-foreground">
                  ชื่อเอกสาร (ภาษาไทย) *
                </Label>
                <Input
                  id="titleTh"
                  value={formData.titleTh || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, titleTh: e.target.value }))}
                  placeholder="เช่น คู่มือนักศึกษาใหม่ ประจำปีการศึกษา 2569"
                  className="h-10 text-sm "
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="titleEn" className="text-xs font-medium text-muted-foreground">
                  ชื่อเอกสาร (ภาษาอังกฤษ)
                </Label>
                <Input
                  id="titleEn"
                  value={formData.titleEn || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, titleEn: e.target.value }))}
                  placeholder="เช่น New Student Handbook 2026"
                  className="h-10 text-sm font-mono "
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">หมวดหมู่เอกสาร</Label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value as DocumentCategory }))}
                  className="w-full h-10 px-3 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/40 "
                >
                  {CATEGORY_DEFINITIONS.filter(c => c.id !== 'all').map((c) => (
                    <option key={c.id} value={c.id}>{c.labelTh}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">รูปแบบไฟล์ (Format)</Label>
                <Input
                  value={formData.format || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, format: e.target.value }))}
                  placeholder="เช่น PDF & Word (A4), Excel (.xlsx)"
                  className="h-10 text-xs "
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">ขนาดไฟล์ (Size)</Label>
                <Input
                  value={formData.size || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, size: e.target.value }))}
                  placeholder="เช่น 2.4 MB"
                  className="h-10 text-xs font-mono "
                />
              </div>
            </div>

            {/* DESCRIPTION */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">คำอธิบายเอกสาร (ภาษาไทย)</Label>
              <Textarea
                rows={2}
                value={formData.descTh || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, descTh: e.target.value }))}
                placeholder="ระบุวัตถุประสงค์ คำชี้แจง หรือกลุ่มเป้าหมายของเอกสารฉบับนี้..."
                className="text-xs "
              />
            </div>

            {/* BULLET POINTS (CONTENT SECTIONS) */}
            <div className="space-y-2 p-3 rounded-xl bg-muted/40 border border-border ">
              <Label className="text-xs font-bold text-foreground block">
                สารบัญหรือหัวข้อสำคัญในเอกสาร (Content Highlights)
              </Label>
              <div className="flex gap-2">
                <Input
                  value={contentInput}
                  onChange={(e) => setContentInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddContentPoint();
                    }
                  }}
                  placeholder="พิมพ์หัวข้อหรือส่วนสำคัญ เช่น ส่วนที่ 1: ประวัติส่วนตัว..."
                  className="h-9 text-xs "
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddContentPoint}
                  className="text-xs font-bold shrink-0 h-9"
                >
                  <Plus size={14} className="mr-1" /> เพิ่มหัวข้อ
                </Button>
              </div>

              {/* Points list */}
              {formData.contentTh && formData.contentTh.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  {formData.contentTh.map((point, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-card border border-border text-xs">
                      <div className="flex items-start gap-1.5 truncate">
                        <Check size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                        <span className="truncate">{point}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveContentPoint(idx)}
                        className="text-muted-foreground hover:text-red-500 p-1"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* PUBLISH TOGGLE */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-muted/30 border border-border ">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-foreground">สถานะการแสดงผลบนหน้าเว็บ</div>
                <div className="text-[11px] text-muted-foreground">
                  เปิดเพื่อให้ผู้เยี่ยมชมและนักศึกษาดาวน์โหลดได้จากหน้า /downloads ทันที
                </div>
              </div>
              <Switch
                checked={formData.isPublished ?? true}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isPublished: checked }))}
              />
            </div>
          </div>

          <DialogFooter className="flex sm:justify-between items-center gap-2 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsModalOpen(false)}
              className="text-xs"
            >
              ยกเลิก
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-6"
            >
              บันทึกข้อมูลเอกสาร
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DELETE CONFIRMATION DIALOG */}
      <Dialog open={deleteConfirmId !== null} onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
        <DialogContent className="sm:max-w-md text-left bg-card text-card-foreground border border-border shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-red-600 flex items-center gap-2">
              <Trash2 size={18} />
              ยืนยันการลบเอกสาร
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground py-2">
            คุณแน่ใจหรือไม่ว่าต้องการลบเอกสารฉบับนี้ออกจากระบบ? เมื่อลบแล้วเอกสารจะไม่แสดงในหน้าดาวน์โหลดสาธารณะอีกต่อไป
          </p>
          <DialogFooter className="flex sm:justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeleteConfirmId(null)}
              className="text-xs"
            >
              ยกเลิก
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}
              className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs"
            >
              ยืนยันการลบ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DOCUMENT PREVIEW MODAL */}
      <Dialog open={previewDoc !== null} onOpenChange={(open) => !open && setPreviewDoc(null)}>
        <DialogContent className="sm:max-w-2xl text-left bg-card text-card-foreground border border-border shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Eye size={18} className="text-emerald-500" />
              <span>พรีวิวข้อมูลเอกสาร: {previewDoc?.titleTh}</span>
            </DialogTitle>
          </DialogHeader>

          {previewDoc && (
            <div className="space-y-4 py-3 text-xs">
              <div className="p-3 rounded-xl bg-muted space-y-1 ">
                <div className="font-bold text-sm text-foreground">{previewDoc.titleTh}</div>
                {previewDoc.titleEn && <div className="text-muted-foreground font-mono">{previewDoc.titleEn}</div>}
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-card border border-border ">
                <div><span className="text-muted-foreground">หมวดหมู่:</span> <span className="font-bold">{previewDoc.category}</span></div>
                <div><span className="text-muted-foreground">รูปแบบ:</span> <span className="font-bold">{previewDoc.format}</span></div>
                <div><span className="text-muted-foreground">ขนาด:</span> <span className="font-mono">{previewDoc.size}</span></div>
                <div><span className="text-muted-foreground">อัปเดต:</span> <span>{previewDoc.updatedDate}</span></div>
                <div><span className="text-muted-foreground">ยอดดาวน์โหลด:</span> <span className="font-bold text-blue-500">{previewDoc.downloadCount || 0} ครั้ง</span></div>
                <div><span className="text-muted-foreground">สถานะ:</span> <span className="font-bold text-emerald-500">{previewDoc.isPublished ? 'เผยแพร่' : 'ฉบับร่าง'}</span></div>
              </div>

              {previewDoc.descTh && (
                <div className="space-y-1">
                  <div className="font-bold text-muted-foreground">คำอธิบาย:</div>
                  <p className="leading-relaxed text-foreground">{previewDoc.descTh}</p>
                </div>
              )}

              {previewDoc.contentTh && previewDoc.contentTh.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-bold text-muted-foreground">สารบัญและหัวข้อสำคัญ:</div>
                  <ul className="space-y-1 bg-muted/40 p-3 rounded-xl ">
                    {previewDoc.contentTh.map((item, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <Check size={12} className="text-emerald-500 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-2">
                {previewDoc.fileUrl && (
                  <button
                    type="button"
                    onClick={() => handleDownloadDocFile(previewDoc)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    <Download size={14} />
                    <span>ดาวน์โหลดไฟล์ที่อัปโหลดไว้</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    documentService.incrementDownloadCount(previewDoc.id, 'word');
                    exportAsWordDoc(previewDoc.id, previewDoc);
                    toast.success(`ดาวน์โหลด Word (.doc) "${previewDoc.titleTh}" เรียบร้อย`);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 text-blue-400 border border-blue-500/30 font-bold text-xs cursor-pointer"
                >
                  <Download size={14} />
                  <span>Word (.doc)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    documentService.incrementDownloadCount(previewDoc.id, 'pdf_print');
                    printOrSavePdf(previewDoc.id, previewDoc);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary/15 hover:bg-primary/25 text-primary border border-primary/30 font-bold text-xs cursor-pointer"
                >
                  <Printer size={14} />
                  <span>พิมพ์ / บันทึก PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    documentService.incrementDownloadCount(previewDoc.id, 'txt');
                    exportAsTextDoc(previewDoc);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground border border-border font-semibold text-xs cursor-pointer"
                >
                  <span>ข้อความ (.txt)</span>
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* REAL DOWNLOAD AUDIT LOGS MODAL */}
      <Dialog open={isLogsModalOpen} onOpenChange={setIsLogsModalOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col p-0 overflow-hidden text-left bg-card text-card-foreground border border-border shadow-2xl">
          <DialogHeader className="p-5 pb-3 border-b border-border bg-muted/20">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
                <Clock className="text-blue-500" size={20} />
                <span>ประวัติการดาวน์โหลดเอกสาร (Download Logs)</span>
              </DialogTitle>
              {totalDownloads > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetDownloadCounts}
                  className="text-xs text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 border-red-200 dark:border-red-900/40 h-8 cursor-pointer"
                >
                  <RefreshCw size={13} className="mr-1" />
                  รีเซ็ตยอดเป็น 0
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              ระบบบันทึกประวัติเมื่อผู้ใช้งานคลิกดาวน์โหลดไฟล์ สั่งพิมพ์ PDF หรือส่งออกเป็น Word จากหน้าเว็บไซต์
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-500 font-mono font-bold">
                ยอดดาวน์โหลดสะสม: {totalDownloads.toLocaleString()} ครั้ง
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-muted text-muted-foreground font-mono">
                บันทึกล่าสุด: {downloadLogs.length} รายการ
              </span>
            </div>
          </DialogHeader>

          <div className="flex-grow overflow-y-auto p-5 space-y-2.5">
            {downloadLogs.length === 0 ? (
              <div className="py-12 text-center space-y-3 ">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-500 flex items-center justify-center mx-auto text-xl">
                  <Download size={26} />
                </div>
                <h4 className="text-sm font-bold text-foreground">ยังไม่มีประวัติการดาวน์โหลด</h4>
                <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                  ยอดดาวน์โหลดสะสมเริ่มต้นที่ 0 ครั้ง เมื่อมีผู้เข้าชมคลิกดาวน์โหลดไฟล์ สั่งพิมพ์ A4 บันทึก PDF หรือ Word จากหน้าเว็บไซต์ รายการจะบันทึกและแสดงที่นี่ทันที
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {downloadLogs.map((log) => {
                  const typeBadge = {
                    file: { label: 'ดาวน์โหลดไฟล์', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800' },
                    pdf_print: { label: 'สั่งพิมพ์ / บันทึก PDF', color: 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400 border-red-200 dark:border-red-800' },
                    word: { label: 'Microsoft Word (.doc)', color: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400 border-blue-200 dark:border-blue-800' },
                    txt: { label: 'ข้อความ (.txt)', color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700' },
                  }[log.downloadType] || { label: 'ดาวน์โหลด', color: 'bg-muted text-muted-foreground border-border' };

                  return (
                    <div
                      key={log.id}
                      className="p-3 rounded-xl bg-card border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs hover:border-blue-400/50 transition-colors "
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-xs font-bold text-foreground truncate">
                          {log.documentTitle}
                        </div>
                        <div className="text-[11px] text-muted-foreground font-mono flex items-center gap-1.5">
                          <Clock size={11} />
                          <span>{log.dateDisplay}</span>
                          <span>•</span>
                          <span>{log.format}</span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${typeBadge.color}`}>
                          {typeBadge.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <DialogFooter className="p-3 border-t border-border bg-muted/10">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsLogsModalOpen(false)}
              className="text-xs cursor-pointer"
            >
              ปิดหน้าต่าง
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

  return isAdminRoute ? (
    <AdminLayout title="จัดการเอกสารและคู่มือนักศึกษา">
      {ContentBody}
    </AdminLayout>
  ) : (
    <TeacherLayout title="จัดการเอกสารและคู่มือนักศึกษา">
      {ContentBody}
    </TeacherLayout>
  );
};

export default TeacherDocuments;
