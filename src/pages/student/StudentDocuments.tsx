import { useState, useEffect } from 'react';
import StudentLayout from '@/components/StudentLayout';
import {
  documentService,
  DocumentItem,
  CATEGORY_DEFINITIONS,
  getFormatColor,
} from '@/services/documentService';
import { downloadRemoteOrLocalFile } from '@/utils/fileDownload';
import { withBase } from '@/utils/basePath';
import {
  printOrSavePdf,
  exportAsWordDoc,
  exportAsTextDoc,
  getDocumentBundle,
  getDocumentCss,
} from '@/utils/documentGenerators';
import {
  FileText,
  Download,
  Eye,
  Search,
  Printer,
  Check,
  CheckCircle2,
  BookOpen,
  Info,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

const StudentDocuments = () => {
  const [documents, setDocuments] = useState<DocumentItem[]>(() => documentService.getDocuments());
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [previewTab, setPreviewTab] = useState<'document' | 'toc'>('document');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    const handleUpdate = () => {
      setDocuments(documentService.getDocuments());
    };
    window.addEventListener('pbac-documents-updated', handleUpdate);
    return () => window.removeEventListener('pbac-documents-updated', handleUpdate);
  }, []);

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

  const handleDownloadFile = async (doc: DocumentItem) => {
    if (!doc.fileUrl) return;
    setDownloadingId(doc.id);
    documentService.incrementDownloadCount(doc.id, 'file');
    try {
      const result = await downloadRemoteOrLocalFile(doc.fileUrl, doc.fileName || doc.titleTh);
      if (!result.ok) {
        toast.error(result.error || 'ไม่สามารถดาวน์โหลดไฟล์ได้');
        return;
      }
      toast.success(`เริ่มดาวน์โหลด "${result.fileName || doc.fileName || doc.titleTh}" เรียบร้อยแล้ว`);
    } finally {
      setDownloadingId(null);
    }
  };

  const handlePrintPdf = (doc: DocumentItem) => {
    documentService.incrementDownloadCount(doc.id, 'pdf_print');
    printOrSavePdf(doc.id, doc);
    toast.success(`กำลังเปิดหน้าต่างพิมพ์ / บันทึก PDF สำหรับ "${doc.titleTh}"`);
  };

  const handleDownloadWord = (doc: DocumentItem) => {
    documentService.incrementDownloadCount(doc.id, 'word');
    exportAsWordDoc(doc.id, doc);
    toast.success(`ดาวน์โหลดไฟล์ Word (.doc) "${doc.titleTh}" เรียบร้อยแล้ว`);
  };

  const handleDownloadTxt = (doc: DocumentItem) => {
    documentService.incrementDownloadCount(doc.id, 'txt');
    exportAsTextDoc(doc);
    toast.success('ดาวน์โหลดไฟล์ข้อความ (.txt) เรียบร้อยแล้ว');
  };

  return (
    <StudentLayout title="เอกสารและคู่มือ">
      <div className="space-y-6">
        {/* Header Banner — Glassmorphism Style (Same as Teacher/Admin) */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-white/10 shadow-lg shadow-slate-200/50 dark:shadow-none ">
          <div className="absolute inset-0 bg-gradient-to-br from-white/85 via-white/75 to-white/90 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 backdrop-blur-2xl" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(139,21,56,0.12),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(139,21,56,0.25),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(59,130,246,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_bottom_left,rgba(59,130,246,0.1),transparent_60%)]" />

          <div className="relative z-10 p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 dark:bg-white/[0.06] border border-primary/25 dark:border-white/[0.08] text-primary dark:text-white/75 text-xs font-semibold mb-3">
                <BookOpen size={14} />
                <span>ศูนย์เอกสารและไฟล์ประกอบการเรียน (P-BAC)</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-white tracking-tight">เอกสาร คู่มือ และแบบฟอร์มนักศึกษา</h1>
              <p className="text-sm text-slate-600 dark:text-white/45 mt-1">
                ดาวน์โหลดไฟล์จากอาจารย์ แบบฟอร์มคำร้อง คู่มือนักศึกษา ปฏิทินการศึกษา และเอกสารทุกรูปแบบได้ทันที
              </p>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-white/45" size={16} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ค้นหาชื่อเอกสารหรือชื่อไฟล์..."
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-2xl bg-white/90 dark:bg-white/[0.06] border border-slate-300/80 dark:border-white/[0.1] text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-white/45 focus:outline-none focus:ring-2 focus:ring-primary/40 "
              />
            </div>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {CATEGORY_DEFINITIONS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                  : 'bg-card text-muted-foreground border-border hover:text-foreground hover:border-primary/40'
              }`}
            >
              {cat.labelTh}
            </button>
          ))}
        </div>

        {/* Documents Grid */}
        {filteredDocs.length === 0 ? (
          <div className="bg-card border border-border rounded-2xl p-12 text-center text-muted-foreground ">
            <FileText size={40} className="mx-auto mb-3 opacity-40" />
            <p className="font-medium">ไม่พบเอกสารที่ตรงกับการค้นหา</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDocs.map((doc) => {
              const fmtStyle = getFormatColor(doc.format);
              const isBusy = downloadingId === doc.id;
              return (
                <div
                  key={doc.id}
                  className="bg-card border border-border rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm hover:border-primary/40 transition-colors "
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${fmtStyle.bg} ${fmtStyle.text} ${fmtStyle.border}`}
                      >
                        <FileText size={12} />
                        <span>{doc.format}</span>
                      </span>
                      <span className="text-[11px] text-muted-foreground font-mono">
                        {doc.size} • {doc.updatedDate}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-foreground leading-snug">{doc.titleTh}</h3>
                    {doc.descTh && (
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {doc.descTh}
                      </p>
                    )}

                    {doc.contentTh && doc.contentTh.length > 0 && (
                      <div className="space-y-1 pt-1">
                        {doc.contentTh.slice(0, 2).map((item, idx) => (
                          <div key={idx} className="text-xs text-muted-foreground flex items-start gap-1.5">
                            <Check size={13} className="text-primary shrink-0 mt-0.5" />
                            <span className="truncate">{item}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewDoc(doc);
                        setPreviewTab('document');
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                    >
                      <Eye size={15} />
                      <span>พรีวิว / ตัวเลือกอื่น</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {doc.fileUrl ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleDownloadFile(doc)}
                          className="gap-1.5 text-xs font-bold h-8"
                        >
                          {isBusy ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                          <span>ดาวน์โหลดไฟล์</span>
                        </Button>
                      ) : (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleDownloadWord(doc)}
                            className="gap-1.5 text-xs font-bold h-8"
                          >
                            <Download size={13} />
                            <span>Word</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handlePrintPdf(doc)}
                            className="gap-1.5 text-xs font-bold h-8"
                          >
                            <Printer size={13} />
                            <span>พิมพ์ / PDF</span>
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Preview Dialog */}
      <Dialog open={previewDoc !== null} onOpenChange={(open) => !open && setPreviewDoc(null)}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
          {previewDoc && (
            <>
              <div className="p-4 sm:p-5 border-b border-border bg-muted/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono text-muted-foreground">
                    {previewDoc.format} • {previewDoc.size} • {previewDoc.updatedDate}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {previewDoc.fileUrl && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleDownloadFile(previewDoc)}
                        className="gap-1.5 text-xs font-bold h-8"
                      >
                        <Download size={13} />
                        <span>ดาวน์โหลดไฟล์</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleDownloadWord(previewDoc)}
                      className="gap-1.5 text-xs font-bold h-8"
                    >
                      <Download size={13} />
                      <span>Word (.doc)</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={previewDoc.fileUrl ? 'outline' : 'default'}
                      onClick={() => handlePrintPdf(previewDoc)}
                      className="gap-1.5 text-xs font-bold h-8"
                    >
                      <Printer size={13} />
                      <span>พิมพ์ / PDF</span>
                    </Button>
                  </div>
                </div>

                <DialogTitle className="text-base sm:text-lg font-bold text-left">
                  {previewDoc.titleTh}
                </DialogTitle>

                <div className="flex items-center gap-3 border-b border-border pt-1">
                  <button
                    type="button"
                    onClick={() => setPreviewTab('document')}
                    className={`pb-2 px-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                      previewTab === 'document'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    ตัวอย่างเอกสาร
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('toc')}
                    className={`pb-2 px-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                      previewTab === 'toc'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    รายละเอียดและสารบัญ
                  </button>
                </div>
              </div>

              <div className="flex-grow overflow-y-auto p-4 sm:p-6 bg-muted/20">
                {previewTab === 'document' ? (
                  previewDoc.fileUrl ? (
                    previewDoc.format.toLowerCase().includes('pdf') ||
                    previewDoc.fileUrl.toLowerCase().endsWith('.pdf') ? (
                      <div className="w-full max-w-4xl mx-auto rounded-xl overflow-hidden border border-border bg-white ">
                        <iframe
                          src={withBase(previewDoc.fileUrl)}
                          className="w-full h-[600px]"
                          title={previewDoc.titleTh}
                        />
                      </div>
                    ) : (
                      <div className="bg-card border border-border rounded-2xl p-8 max-w-lg mx-auto text-center space-y-4 ">
                        <FileText size={36} className="mx-auto text-primary" />
                        <div>
                          <h3 className="font-bold text-base">{previewDoc.fileName || previewDoc.titleTh}</h3>
                          <p className="text-xs text-muted-foreground font-mono mt-1">
                            {previewDoc.format} • {previewDoc.size}
                          </p>
                        </div>
                        <p className="text-xs text-muted-foreground">{previewDoc.descTh}</p>
                        <Button onClick={() => handleDownloadFile(previewDoc)} className="gap-2">
                          <Download size={14} />
                          <span>ดาวน์โหลดไฟล์เอกสารนี้</span>
                        </Button>
                      </div>
                    )
                  ) : (
                    <div className="bg-white text-slate-900 rounded-xl shadow-md border border-slate-200 p-6 sm:p-10 max-w-[820px] mx-auto text-left overflow-x-auto ">
                      <style dangerouslySetInnerHTML={{ __html: getDocumentCss() }} />
                      <div
                        dangerouslySetInnerHTML={{
                          __html: getDocumentBundle(previewDoc.id, previewDoc).html,
                        }}
                      />
                    </div>
                  )
                ) : (
                  <div className="space-y-4 max-w-2xl mx-auto text-left">
                    <div className="p-4 rounded-xl bg-card border border-border space-y-2 ">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                        <Info size={14} />
                        <span>คำอธิบายเอกสาร</span>
                      </div>
                      <p className="text-sm leading-relaxed">{previewDoc.descTh || '-'}</p>
                    </div>
                    {previewDoc.contentTh && previewDoc.contentTh.length > 0 && (
                      <div className="space-y-2">
                        {previewDoc.contentTh.map((item, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-card border border-border text-xs sm:text-sm flex items-start gap-2.5 "
                          >
                            <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-border bg-card flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadTxt(previewDoc)}
                  className="text-xs text-muted-foreground hover:text-primary underline cursor-pointer"
                >
                  ดาวน์โหลดไฟล์ข้อความ (.txt)
                </button>
                <Button variant="outline" size="sm" onClick={() => setPreviewDoc(null)}>
                  ปิดหน้าต่าง
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </StudentLayout>
  );
};

export default StudentDocuments;

