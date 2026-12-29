import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import MessengerButton from '@/components/MessengerButton';
import { useLanguage } from '@/hooks/useLanguage';
import { useSEO } from '@/hooks/useSEO';
import {
  FileText, Download, Eye, CheckCircle2,
  Search, AlertCircle, Printer, ArrowRight, Sparkles,
  Check, Info
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { withBase } from '@/utils/basePath';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  printOrSavePdf,
  exportAsWordDoc,
  exportAsTextDoc,
  getDocumentBundle,
  getDocumentCss
} from '@/utils/documentGenerators';
import { downloadRemoteOrLocalFile } from '@/utils/fileDownload';
import {
  documentService,
  DocumentItem,
  CATEGORY_DEFINITIONS
} from '@/services/documentService';

export type { DocumentItem };

export const DownloadsPage: React.FC = () => {
  const { lang } = useLanguage();
  const [documents, setDocuments] = useState<DocumentItem[]>(() => documentService.getDocuments());
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [previewTab, setPreviewTab] = useState<'document' | 'toc'>('document');

  useEffect(() => {
    const handleUpdate = () => {
      setDocuments(documentService.getDocuments());
    };
    window.addEventListener('pbac-documents-updated', handleUpdate);
    void documentService.loadDocuments().catch((error) => {
      console.warn('Could not refresh documents from Supabase:', error);
    });
    return () => window.removeEventListener('pbac-documents-updated', handleUpdate);
  }, []);

  useSEO({
    title: lang === 'th' ? 'ศูนย์ดาวน์โหลดเอกสารและคู่มือนักศึกษา | P-BAC' : 'Document Download & Student Handbook | P-BAC',
    description: lang === 'th'
      ? 'ดาวน์โหลดคู่มือนักศึกษาใหม่ แบบฟอร์มใบสมัครเรียน ปวช./ปวส. ปฏิทินการศึกษา และเอกสารทางการของวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต รองรับ PDF, Word และสั่งพิมพ์ A4'
      : 'Download student handbook, official admission forms, academic calendar, and curriculum brochures of P-BAC in PDF & Word.'
  });

  const categories = CATEGORY_DEFINITIONS;

  const filteredDocs = documents
    .filter((doc) => doc.isPublished !== false)
    .filter((doc) => {
      const matchCategory = selectedCategory === 'all' || doc.category === selectedCategory;
      const term = searchTerm.trim().toLowerCase();
      const matchSearch =
        term === '' ||
        doc.titleTh.toLowerCase().includes(term) ||
        (doc.titleEn && doc.titleEn.toLowerCase().includes(term)) ||
        (doc.descTh && doc.descTh.toLowerCase().includes(term)) ||
        (doc.fileName && doc.fileName.toLowerCase().includes(term));
      return matchCategory && matchSearch;
    });

  // Action: Download uploaded physical file (reliable Blob fetch for cross-origin URLs)
  const handleDownloadFile = async (doc: DocumentItem) => {
    if (!doc.fileUrl) return;
    documentService.incrementDownloadCount(doc.id, 'file');
    const result = await downloadRemoteOrLocalFile(doc.fileUrl, doc.fileName || doc.titleTh);
    if (!result.ok) {
      toast.error(
        lang === 'th'
          ? result.error || 'ไม่สามารถดาวน์โหลดไฟล์ได้ กรุณาลองใหม่อีกครั้ง'
          : result.error || 'Failed to download file'
      );
      return;
    }
    toast.success(
      lang === 'th'
        ? `เริ่มดาวน์โหลดไฟล์ "${result.fileName || doc.fileName || doc.titleTh}" เรียบร้อยแล้ว`
        : `Started downloading "${result.fileName || doc.fileName || doc.titleEn}"`
    );
  };

  // Action: Print or Save as PDF
  const handlePrintPdf = (doc: DocumentItem) => {
    documentService.incrementDownloadCount(doc.id, 'pdf_print');
    printOrSavePdf(doc.id, doc);
    toast.success(
      lang === 'th'
        ? `กำลังเปิดหน้าต่างพิมพ์ / บันทึก PDF (A4) สำหรับ "${doc.titleTh}"`
        : `Opening print & Save-as-PDF dialog for "${doc.titleEn}"`
    );
  };

  // Action: Export as Word Document (.doc)
  const handleDownloadWord = (doc: DocumentItem) => {
    documentService.incrementDownloadCount(doc.id, 'word');
    exportAsWordDoc(doc.id, doc);
    toast.success(
      lang === 'th'
        ? `ดาวน์โหลดไฟล์ Microsoft Word (.doc) "${doc.titleTh}" เรียบร้อยแล้ว`
        : `Downloaded Word document for "${doc.titleEn}" successfully`
    );
  };

  // Action: Export as Plain Text (.txt)
  const handleDownloadTxt = (doc: DocumentItem) => {
    documentService.incrementDownloadCount(doc.id, 'txt');
    exportAsTextDoc(doc);
    toast.success(
      lang === 'th'
        ? `ดาวน์โหลดไฟล์ข้อความ (.txt) เรียบร้อยแล้ว`
        : `Downloaded plain text document successfully`
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-300">
      <Header />

      <main className="flex-grow pt-0 pb-16 relative z-10">
        {/* HERO BANNER */}
        <div className="relative overflow-hidden bg-gradient-to-b from-[#F29F24]/10 via-transparent to-transparent dark:from-[#F29F24]/10 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 md:pt-10 pb-12 md:pb-16 text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F29F24]/10 dark:bg-[#F29F24]/10 text-[#8b0000] dark:text-[#FFD166] text-xs sm:text-sm font-bold mb-4 border border-[#8b0000]/30 shadow-xs">
              <FileText size={16} />
              <span>{lang === 'th' ? 'ดาวน์โหลดเอกสาร' : 'Documents'}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight font-display mb-4">
              {lang === 'th' ? 'ดาวน์โหลดเอกสารและคู่มือนักศึกษา' : 'Downloads & Student Handbook'}
            </h1>
            <p className="max-w-3xl mx-auto text-sm sm:text-base md:text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
              {lang === 'th'
                ? 'บริการดาวน์โหลดแบบฟอร์มใบสมัครเรียน ปวช./ปวส. คู่มือนักศึกษา ปฏิทินการศึกษา และเอกสารคำร้องวิชาการ ทุกไฟล์จัดเตรียมในรูปแบบพร้อมสั่งพิมพ์ A4, บันทึกเป็น PDF หรือดาวน์โหลดเป็นไฟล์ Microsoft Word (.doc)'
                : 'Access and download official student handbooks, application forms, academic schedules, and institutional guides ready to print, save as PDF, or export to Word (.doc).'}
            </p>

            {/* Quick format capabilities badge list */}
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mt-6 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-xs">
                <Printer size={14} className="text-[#8b0000] dark:text-[#FFD166]" />
                <span>{lang === 'th' ? 'พิมพ์ตรงลงกระดาษ A4 มาตรฐาน' : 'Standard A4 Printing'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-xs">
                <FileText size={14} className="text-[#8b0000] dark:text-[#FFD166]" />
                <span>PDF</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-xs">
                <Download size={14} className="text-[#8b0000] dark:text-[#FFD166]" />
                <span>Word</span>
              </span>
            </div>

            {/* SEARCH BAR */}
            <div className="max-w-2xl mx-auto mt-8 relative">
              <div className="relative flex items-center">
                <Search className="absolute left-4 text-muted-foreground" size={18} />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={lang === 'th' ? 'ค้นหาชื่อเอกสาร เช่น ใบสมัครเรียน, คู่มือนักศึกษา, ปฏิทิน, คำร้อง...' : 'Search documents by title...'}
                  className="w-full pl-11 pr-4 py-3.5 bg-white/75 dark:bg-slate-900/75 backdrop-blur-xl border border-slate-300 dark:border-slate-700 rounded-2xl shadow-sm text-sm text-slate-800 dark:text-slate-100 placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#F29F24]/40 transition-all "
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-3 text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded-md"
                  >
                    ล้าง
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* CATEGORY TABS & DOCUMENT GRID */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          {/* CATEGORY TABS */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${selectedCategory === cat.id
                    ? 'bg-[#8b0000] text-white shadow-md'
                    : 'bg-white/75 dark:bg-slate-900/75 backdrop-blur-md text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-[#8b0000]'
                  }`}
              >
                {lang === 'th' ? cat.labelTh : cat.labelEn}
              </button>
            ))}
          </div>

          {/* DOCUMENT CARDS GRID */}
          {filteredDocs.length === 0 ? (
            <div className="bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center max-w-md mx-auto space-y-3">
              <AlertCircle size={36} className="mx-auto text-muted-foreground" />
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                {lang === 'th' ? 'ไม่พบเอกสารที่ค้นหา' : 'No documents found'}
              </h3>
              <p className="text-xs text-muted-foreground">
                {lang === 'th' ? 'กรุณาลองเปลี่ยนคำค้นหา หรือเลือกหมวดหมู่อื่น' : 'Try adjusting your search query or category filters.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col justify-between text-left relative overflow-hidden"
                >
                  <div className="space-y-3">
                    {/* Badge bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded bg-[#F29F24]/10 dark:bg-[#F29F24]/10 text-[#8b0000] dark:text-[#FFD166] border border-[#8b0000]/30 dark:border-[#8b0000]/30">
                          {doc.format}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        {lang === 'th' ? `อัปเดต: ${doc.updatedDate}` : `Updated: ${doc.updatedDate}`}
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                      {lang === 'th' ? doc.titleTh : doc.titleEn}
                    </h3>

                    {/* Description */}
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {lang === 'th' ? doc.descTh : doc.descEn}
                    </p>

                    {/* Content preview highlights */}
                    {doc.contentTh && doc.contentTh.length > 0 && (
                      <div className="pt-2 pb-1 space-y-1">
                        <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                          {lang === 'th' ? 'สารบัญสำคัญในฉบับ:' : 'Key Content Sections:'}
                        </div>
                        <div className="space-y-1">
                          {doc.contentTh.slice(0, 2).map((item, idx) => (
                            <div key={idx} className="text-xs text-slate-600 dark:text-slate-400 flex items-start gap-1.5 line-clamp-1">
                              <Check size={13} className="text-[#8b0000] dark:text-[#FFD166] shrink-0 mt-0.5" />
                              <span className="truncate">{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons Row */}
                  <div className="pt-5 mt-5 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2.5">
                    {/* Left: Preview full document */}
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewDoc(doc);
                        setPreviewTab('document');
                      }}
                      className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-[#8b0000] dark:hover:text-[#FFD166] flex items-center gap-1.5 transition-colors cursor-pointer py-1"
                    >
                      <Eye size={16} />
                      <span>{lang === 'th' ? 'พรีวิวฉบับเต็ม' : 'Full Preview'}</span>
                    </button>

                    {/* Right: Multi-format download buttons */}
                    <div className="flex items-center gap-2">
                      {doc.fileUrl ? (
                        <Button
                          type="button"
                          onClick={() => handleDownloadFile(doc)}
                          title="ดาวน์โหลดไฟล์เอกสารที่อาจารย์อัปโหลดไว้"
                          className="bg-[#8b0000] hover:bg-[#F29F24] text-white hover:text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded-xl shadow-xs flex items-center gap-1.5 h-8.5 cursor-pointer"
                        >
                          <Download size={14} />
                          <span>{lang === 'th' ? `ดาวน์โหลด (${doc.size || 'ไฟล์'})` : `Download (${doc.size || 'File'})`}</span>
                        </Button>
                      ) : (
                        <>
                          {/* Word download button */}
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleDownloadWord(doc)}
                            title="ดาวน์โหลดไฟล์ Microsoft Word (.doc) เพื่อเปิดแก้ไข"
                            className="font-bold text-xs px-3 py-1.5 rounded-xl text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 h-8.5 cursor-pointer"
                          >
                            <Download size={14} />
                            <span>{lang === 'th' ? 'Word (.doc)' : 'Word'}</span>
                          </Button>

                          {/* Print / Save as PDF primary button */}
                          <Button
                            type="button"
                            onClick={() => handlePrintPdf(doc)}
                            title="สั่งพิมพ์ลงกระดาษ A4 หรือบันทึกเป็นไฟล์ PDF"
                            className="bg-[#8b0000] hover:bg-[#F29F24] text-white hover:text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded-xl shadow-xs flex items-center gap-1.5 h-8.5 cursor-pointer"
                          >
                            <Printer size={14} />
                            <span>{lang === 'th' ? 'พิมพ์ / บันทึก PDF' : 'Print / PDF'}</span>
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ONLINE ADMISSION NOTICE CALLOUT */}
          <div className="mt-12 bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-md text-left flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2">
              <span className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles size={14} />
                <span>{lang === 'th' ? 'ช่องทางสมัครเรียนออนไลน์ สะดวก รวดเร็ว' : 'Admissions & Enrollment Notice'}</span>
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                {lang === 'th' ? 'ต้องการสมัครเรียนออนไลน์โดยไม่ต้องเดินทาง?' : 'Want to Apply Online Instantly?'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
                {lang === 'th'
                  ? 'หากไม่สะดวกเดินทางมายื่นแบบฟอร์มด้วยตนเอง ท่านสามารถกรอกข้อมูลสมัครเรียนผ่านระบบออนไลน์ได้ทันที แนบไฟล์เอกสาร และรับรหัสนักศึกษาพร้อมตรวจสอบสถานะใบสมัครได้แบบ Real-time'
                  : 'Submit online applications directly, upload documents, and track admission status in real-time without paper forms.'}
              </p>
            </div>

            <Link to="/register" className="shrink-0 w-full sm:w-auto">
              <Button className="w-full sm:w-auto bg-[#8b0000] hover:bg-[#F29F24] text-white hover:text-slate-950 font-bold px-6 py-2.5 rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer">
                <span>{lang === 'th' ? 'สมัครเรียนออนไลน์ทันที' : 'Online Admission Form'}</span>
                <ArrowRight size={16} />
              </Button>
            </Link>
          </div>
        </div>
      </main>

      {/* FULL DOCUMENT INTERACTIVE PREVIEW MODAL */}
      <Dialog open={previewDoc !== null} onOpenChange={(open) => !open && setPreviewDoc(null)}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden font-sans border-slate-200 dark:border-slate-800">
          {previewDoc && (
            <>
              {/* Modal Top Header Bar */}
              <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#8b0000] dark:text-[#FFD166]">
                    <span className="px-2 py-0.5 rounded bg-[#F29F24]/10 dark:bg-[#F29F24]/10 border border-[#8b0000]/30 dark:border-[#8b0000]/30">
                      {previewDoc.format}
                    </span>
                    <span>•</span>
                    <span className="text-muted-foreground">{previewDoc.size}</span>
                    <span>•</span>
                    <span className="text-muted-foreground">{previewDoc.updatedDate}</span>
                  </div>

                  {/* Header Fast Actions */}
                  <div className="flex items-center gap-2">
                    {previewDoc.fileUrl ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleDownloadFile(previewDoc)}
                        className="bg-[#8b0000] hover:bg-[#F29F24] text-white hover:text-slate-950 text-xs font-bold gap-1.5 h-8 cursor-pointer shadow-xs"
                      >
                        <Download size={13} />
                        <span>{lang === 'th' ? 'ดาวน์โหลดไฟล์' : 'Download File'}</span>
                      </Button>
                    ) : (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleDownloadWord(previewDoc)}
                          className="text-xs font-bold gap-1.5 h-8 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Download size={13} />
                          <span>{lang === 'th' ? 'Word (.doc)' : 'Word'}</span>
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handlePrintPdf(previewDoc)}
                          className="bg-[#8b0000] hover:bg-[#F29F24] text-white hover:text-slate-950 text-xs font-bold gap-1.5 h-8 cursor-pointer"
                        >
                          <Printer size={13} />
                          <span>{lang === 'th' ? 'สั่งพิมพ์ / บันทึก PDF' : 'Print / PDF'}</span>
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                <DialogTitle className="text-base sm:text-xl font-bold leading-snug text-slate-900 dark:text-white text-left">
                  {lang === 'th' ? previewDoc.titleTh : previewDoc.titleEn}
                </DialogTitle>

                {/* Tab Switcher */}
                <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pt-1">
                  <button
                    type="button"
                    onClick={() => setPreviewTab('document')}
                    className={`pb-2 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer ${previewTab === 'document'
                        ? 'border-[#8b0000] text-[#8b0000] dark:text-[#FFD166]'
                        : 'border-transparent text-muted-foreground hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                  >
                    {lang === 'th' ? 'ตัวอย่างเอกสารทางการ (A4 Standard)' : 'Official A4 Document View'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('toc')}
                    className={`pb-2 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer ${previewTab === 'toc'
                        ? 'border-[#8b0000] text-[#8b0000] dark:text-[#FFD166]'
                        : 'border-transparent text-muted-foreground hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                  >
                    {lang === 'th' ? 'สารบัญและหัวข้อสำคัญ' : 'Table of Contents'}
                  </button>
                </div>
              </div>

              {/* Modal Scrollable Body */}
              <div className="flex-grow overflow-y-auto p-4 sm:p-6 bg-slate-100 dark:bg-slate-950/60">
                {previewTab === 'document' ? (
                  <div className="space-y-4">
                    {/* Notice bar */}
                    <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-xl p-3 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3 text-left">
                      <div className="flex items-center gap-2">
                        <Info size={16} className="text-amber-600 shrink-0" />
                        <span>
                          {lang === 'th'
                            ? 'ตัวอย่างเอกสารทางการตามมาตรฐาน A4 วิทยาลัย P-BAC: ท่านสามารถคลิก "สั่งพิมพ์ / บันทึก PDF" หรือ "Word (.doc)" เพื่อนำไปกรอกหรือยื่นใช้งานจริง'
                            : 'Official P-BAC A4 preview. Click "Print / PDF" to print or save, or "Word (.doc)" to edit in Microsoft Word.'}
                        </span>
                      </div>
                    </div>

                    {/* Rendered Document Sheet Container */}
                    {previewDoc.fileUrl ? (
                      previewDoc.format.toLowerCase().includes('pdf') || previewDoc.fileUrl.toLowerCase().endsWith('.pdf') ? (
                        <div className="w-full max-w-4xl mx-auto rounded-xl overflow-hidden shadow-md border border-slate-300 dark:border-slate-800 bg-white">
                          <iframe
                            src={withBase(previewDoc.fileUrl)}
                            className="w-full h-[650px]"
                            title={previewDoc.titleTh}
                          />
                        </div>
                      ) : (
                        <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 max-w-lg mx-auto text-center space-y-4 border border-slate-200 dark:border-slate-800 shadow-md">
                          <div className="w-16 h-16 rounded-2xl bg-[#F29F24]/10 dark:bg-[#F29F24]/10 text-[#8b0000] dark:text-[#FFD166] flex items-center justify-center mx-auto text-2xl">
                            <FileText size={32} />
                          </div>
                          <div>
                            <h3 className="font-bold text-base text-slate-900 dark:text-white">{previewDoc.fileName || previewDoc.titleTh}</h3>
                            <p className="text-xs text-muted-foreground font-mono mt-1">{previewDoc.format} • {previewDoc.size}</p>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400">{previewDoc.descTh}</p>
                          <Button
                            type="button"
                            onClick={() => handleDownloadFile(previewDoc)}
                            className="bg-[#8b0000] hover:bg-[#F29F24] text-white hover:text-slate-950 font-bold text-xs px-6 py-2.5 rounded-xl shadow-md cursor-pointer"
                          >
                            <Download size={14} className="mr-1.5" />
                            <span>{lang === 'th' ? 'ดาวน์โหลดไฟล์เอกสารนี้' : 'Download Document File'}</span>
                          </Button>
                        </div>
                      )
                    ) : (
                      <div className="bg-white text-slate-900 rounded-xl shadow-md border border-slate-200 p-6 sm:p-10 max-w-[820px] mx-auto text-left overflow-x-auto">
                        <style dangerouslySetInnerHTML={{ __html: getDocumentCss() }} />
                        <div
                          dangerouslySetInnerHTML={{
                            __html: getDocumentBundle(previewDoc.id, previewDoc).html,
                          }}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  /* TOC / Summary View */
                  <div className="space-y-4 text-left max-w-2xl mx-auto">
                    <div className="p-4 rounded-xl bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                        {lang === 'th' ? 'คำอธิบายเอกสาร' : 'Document Overview'}
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {lang === 'th' ? previewDoc.descTh : previewDoc.descEn}
                      </p>
                    </div>

                    {previewDoc.contentTh && (
                      <div className="space-y-2.5">
                        <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                          {lang === 'th' ? 'สารบัญหัวข้อเนื้อหาภายในเอกสาร' : 'Table of Contents & Key Sections'}
                        </div>
                        <div className="space-y-2">
                          {previewDoc.contentTh.map((item, idx) => (
                            <div
                              key={idx}
                              className="p-3.5 rounded-xl bg-white/75 dark:bg-slate-900/70 backdrop-blur-[8px]  border border-slate-200 dark:border-slate-800 text-xs sm:text-sm flex items-start gap-3 shadow-xs"
                            >
                              <CheckCircle2 size={16} className="text-green-600 shrink-0 mt-0.5" />
                              <span className="text-slate-800 dark:text-slate-200">{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Bottom Footer Bar */}
              <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <button
                    type="button"
                    onClick={() => handleDownloadTxt(previewDoc)}
                    className="hover:text-[#8b0000] dark:hover:text-[#FFD166] underline cursor-pointer"
                  >
                    {lang === 'th' ? 'ดาวน์โหลดไฟล์ข้อความ (.txt)' : 'Download plain text (.txt)'}
                  </button>
                </div>

                <div className="flex items-center gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPreviewDoc(null)}
                    className="text-xs font-bold text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {lang === 'th' ? 'ปิดหน้าต่าง' : 'Close'}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleDownloadWord(previewDoc)}
                    className="text-xs font-bold gap-1.5 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Download size={14} />
                    <span>{lang === 'th' ? 'ดาวน์โหลด Word (.doc)' : 'Download Word'}</span>
                  </Button>

                  <Button
                    type="button"
                    onClick={() => handlePrintPdf(previewDoc)}
                    className="bg-[#8b0000] hover:bg-[#F29F24] text-white hover:text-slate-950 text-xs font-bold gap-1.5 shadow-xs cursor-pointer"
                  >
                    <Printer size={14} />
                    <span>{lang === 'th' ? 'สั่งพิมพ์ / บันทึก PDF (A4)' : 'Print / Save as PDF'}</span>
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Footer />
      <BackToTop />
      <MessengerButton />
    </div>
  );
};

export default DownloadsPage;
