import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, HelpCircle } from 'lucide-react';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { withBase } from '@/utils/basePath';

// Helper component for document info - uses Popover for mobile tap support
const InfoButton = ({ text, imagePath }: { text: string, imagePath?: string }) => (
  <Popover>
    <PopoverTrigger asChild>
      <button type="button" className="ml-1 text-muted-foreground hover:text-[#8b0000] dark:text-[#FFD166] transition-colors">
        <HelpCircle size={14} />
      </button>
    </PopoverTrigger>
    <PopoverContent className="max-w-xs text-sm p-3 " side="top">
      <div className="space-y-3">
        {imagePath && (
          <div className="rounded-lg overflow-hidden border border-border">
            <img
              src={withBase(imagePath)}
              alt="ตัวอย่าง"
              decoding="async"
              className="w-full h-auto object-cover"
            />
          </div>
        )}
        <p>{text}</p>
      </div>
    </PopoverContent>
  </Popover>
);

// รายชื่อเดือนภาษาไทย
const THAI_MONTHS = [
  { value: '01', label: 'มกราคม' },
  { value: '02', label: 'กุมภาพันธ์' },
  { value: '03', label: 'มีนาคม' },
  { value: '04', label: 'เมษายน' },
  { value: '05', label: 'พฤษภาคม' },
  { value: '06', label: 'มิถุนายน' },
  { value: '07', label: 'กรกฎาคม' },
  { value: '08', label: 'สิงหาคม' },
  { value: '09', label: 'กันยายน' },
  { value: '10', label: 'ตุลาคม' },
  { value: '11', label: 'พฤศจิกายน' },
  { value: '12', label: 'ธันวาคม' },
];

// ฟังก์ชันจัดรูปแบบเลขบัตรประชาชนไทย: X-XXXX-XXXXX-XX-X (13 หลัก)
const formatThaiIdCard = (value: string): string => {
  const digits = value.replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 1) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 1)}-${digits.slice(1)}`;
  if (digits.length <= 10) return `${digits.slice(0, 1)}-${digits.slice(1, 5)}-${digits.slice(5)}`;
  if (digits.length <= 12) return `${digits.slice(0, 1)}-${digits.slice(1, 5)}-${digits.slice(5, 10)}-${digits.slice(10)}`;
  return `${digits.slice(0, 1)}-${digits.slice(1, 5)}-${digits.slice(5, 10)}-${digits.slice(10, 12)}-${digits.slice(12, 13)}`;
};

// ฟังก์ชันจัดรูปแบบเบอร์โทรศัพท์ไทย: 0XX-XXX-XXXX (10 หลัก)
const formatPhoneNumber = (value: string): string => {
  const digits = value.replace(/\D/g, '').slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
};

// ฟังก์ชันจัดรูปแบบปีที่จบการศึกษา: บังคับตัวเลข 4 หลัก
const formatGraduationYear = (value: string): string => {
  return value.replace(/\D/g, '').slice(0, 4);
};

// คำนวณอายุจากวันเกิด (YYYY-MM-DD)
const calculateAge = (birthDateStr: string): number | null => {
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

// แปลงรูปแบบวันที่เป็นภาษาไทยแบบเป็นทางการ
const formatThaiDateString = (dateStr: string): string => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const yearCE = parseInt(parts[0], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  const monthName = THAI_MONTHS[monthIdx]?.label || '';
  const yearBE = yearCE + 543;
  return `${day} ${monthName} พ.ศ. ${yearBE}`;
};

// สร้างรายการปีเกิด (พ.ศ.) ย้อนหลังจากปัจจุบันเพื่อความสะดวกของผู้สมัคร
const CURRENT_YEAR_CE = new Date().getFullYear();
const CURRENT_YEAR_BE = CURRENT_YEAR_CE + 543;
const BIRTH_YEARS = Array.from({ length: 45 }, (_, i) => {
  const be = CURRENT_YEAR_BE - 12 - i;
  const ce = be - 543;
  return { be, ce: String(ce) };
});

const Register = () => {
  const [formData, setFormData] = useState({
    // สาขาวิชา
    course: '',
    educationLevel: '', // ระดับการศึกษา
    // ข้อมูลส่วนตัว
    prefix: '',
    firstName: '',
    lastName: '',
    idCard: '',
    birthDate: '',
    phone: '',
    email: '',
    lineId: '',
    facebook: '',
    address: '',
    // ข้อมูลผู้ปกครอง
    parentName: '',
    parentRelation: '',
    parentPhone: '',
    parentOccupation: '',
    // ข้อมูลสุขภาพ
    chronicDisease: '',
    allergies: '',
    // ประวัติการศึกษา
    previousSchool: '',
    gpa: '',
    graduationYear: '',
    // ยินยอม
    acceptPolicy: false,
  });

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [idCardFile, setIdCardFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [idCardPreview, setIdCardPreview] = useState<string>('');

  // Required documents
  const [houseRegFile, setHouseRegFile] = useState<File | null>(null);
  const [houseRegPreview, setHouseRegPreview] = useState<string>('');
  const [transcriptFile, setTranscriptFile] = useState<File | null>(null);
  const [transcriptPreview, setTranscriptPreview] = useState<string>('');
  const [medicalCertFile, setMedicalCertFile] = useState<File | null>(null);
  const [medicalCertPreview, setMedicalCertPreview] = useState<string>('');
  const [parentIdFile, setParentIdFile] = useState<File | null>(null);
  const [parentIdPreview, setParentIdPreview] = useState<string>('');

  const [isLoading, setIsLoading] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  // วัน/เดือน/ปีเกิด แยกเป็น Dropdown เพื่อให้เลือกง่ายและไม่ผิดพลาด
  const [birthDay, setBirthDay] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthYearCE, setBirthYearCE] = useState('');

  // Refs สำหรับเลื่อนหน้าจอไปยังตำแหน่งที่มีข้อผิดพลาดในการกรอกข้อมูล
  const courseRef = useRef<HTMLSelectElement>(null);
  const educationLevelRef = useRef<HTMLSelectElement>(null);
  const prefixRef = useRef<HTMLSelectElement>(null);
  const firstNameRef = useRef<HTMLInputElement>(null);
  const lastNameRef = useRef<HTMLInputElement>(null);
  const idCardRef = useRef<HTMLInputElement>(null);
  const birthDateSectionRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLTextAreaElement>(null);
  const parentNameRef = useRef<HTMLInputElement>(null);
  const parentRelationRef = useRef<HTMLSelectElement>(null);
  const parentPhoneRef = useRef<HTMLInputElement>(null);
  const previousSchoolRef = useRef<HTMLInputElement>(null);
  const gpaRef = useRef<HTMLInputElement>(null);
  const graduationYearRef = useRef<HTMLInputElement>(null);

  // File upload refs
  const photoInputRef = useRef<HTMLInputElement>(null);
  const idCardInputRef = useRef<HTMLInputElement>(null);
  const houseRegInputRef = useRef<HTMLInputElement>(null);
  const transcriptInputRef = useRef<HTMLInputElement>(null);
  const medicalCertInputRef = useRef<HTMLInputElement>(null);
  const parentIdInputRef = useRef<HTMLInputElement>(null);

  // Document container section refs
  const photoSectionRef = useRef<HTMLDivElement>(null);
  const idCardDocSectionRef = useRef<HTMLDivElement>(null);
  const houseRegSectionRef = useRef<HTMLDivElement>(null);
  const transcriptSectionRef = useRef<HTMLDivElement>(null);
  const medicalCertSectionRef = useRef<HTMLDivElement>(null);
  const parentIdDocSectionRef = useRef<HTMLDivElement>(null);
  const policySectionRef = useRef<HTMLDivElement>(null);

  // ฟังก์ชันเลื่อนหน้าจอไปยัง Element ที่มีปัญหา พร้อม Focus
  const scrollToElement = (element: HTMLElement | null) => {
    if (!element) return;
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if ('focus' in element && typeof (element as HTMLElement).focus === 'function') {
      (element as HTMLElement).focus();
    }
  };

  // อัปเดตวัน/เดือน/ปีเกิด เมื่อผู้สมัครเลือก Dropdown
  const handleBirthDateChange = (day: string, month: string, yearCE: string) => {
    setBirthDay(day);
    setBirthMonth(month);
    setBirthYearCE(yearCE);

    if (day && month && yearCE) {
      // ตรวจสอบจำนวนวันในเดือนนั้นๆ เช่น กุมภาพันธ์
      const daysInMonth = new Date(parseInt(yearCE, 10), parseInt(month, 10), 0).getDate();
      let validDay = day;
      if (parseInt(day, 10) > daysInMonth) {
        validDay = String(daysInMonth).padStart(2, '0');
        setBirthDay(validDay);
      }
      const isoDate = `${yearCE}-${month}-${validDay}`;
      setFormData(prev => ({ ...prev, birthDate: isoDate }));
    } else {
      setFormData(prev => ({ ...prev, birthDate: '' }));
    }
  };

  // อัปเดตเมื่อเลือกจากปฏิทิน Popover
  const handleCalendarDateSelect = (date: Date | undefined) => {
    if (!date) return;
    const y = format(date, 'yyyy');
    const m = format(date, 'MM');
    const d = format(date, 'dd');
    handleBirthDateChange(d, m, y);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      setFormData(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
      return;
    }

    // 1. เลขบัตรประจำตัวประชาชน: บังคับเฉพาะตัวเลข 13 หลัก และจัดรูปแบบ X-XXXX-XXXXX-XX-X อัตโนมัติ
    if (name === 'idCard') {
      const formatted = formatThaiIdCard(value);
      setFormData(prev => ({ ...prev, idCard: formatted }));
      return;
    }

    // 2. เบอร์โทรศัพท์: บังคับเฉพาะตัวเลข 10 หลัก และจัดรูปแบบ 0XX-XXX-XXXX อัตโนมัติ
    if (name === 'phone') {
      const formatted = formatPhoneNumber(value);
      setFormData(prev => ({ ...prev, phone: formatted }));
      return;
    }

    // 3. เบอร์โทรศัพท์ผู้ปกครอง: บังคับเฉพาะตัวเลข 10 หลัก และจัดรูปแบบ 0XX-XXX-XXXX อัตโนมัติ
    if (name === 'parentPhone') {
      const formatted = formatPhoneNumber(value);
      setFormData(prev => ({ ...prev, parentPhone: formatted }));
      return;
    }

    // 4. ปีที่จบการศึกษา: บังคับตัวเลขเท่านั้น สูงสุด 4 หลัก
    if (name === 'graduationYear') {
      const formatted = formatGraduationYear(value);
      setFormData(prev => ({ ...prev, graduationYear: formatted }));
      return;
    }

    // 5. เกรดเฉลี่ยสะสม (GPA): บังคับตัวเลขและจุดทศนิยม ไม่เกิน 4.00
    if (name === 'gpa') {
      const sanitized = value.replace(/[^0-9.]/g, '');
      const parts = sanitized.split('.');
      const formattedGpa = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : sanitized;
      const gpaValue = parseFloat(formattedGpa);
      if (!isNaN(gpaValue) && gpaValue > 4) {
        setFormData(prev => ({ ...prev, gpa: '4.00' }));
        return;
      }
      setFormData(prev => ({ ...prev, gpa: formattedGpa }));
      return;
    }

    // 6. กรองเฉพาะตัวอักษรสำหรับชื่อและนามสกุล (ป้องกันตัวเลขและอักขระพิเศษ)
    if (name === 'firstName' || name === 'lastName') {
      const sanitized = value.replace(/[0-9!@#$%^&*()_+=\[\]{};':"\\|,.<>\/?~`]/g, '');
      setFormData(prev => ({ ...prev, [name]: sanitized }));
      return;
    }

    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'photo' | 'idCard' | 'houseReg' | 'transcript' | 'medicalCert' | 'parentId') => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('ไฟล์มีขนาดใหญ่เกินไป (สูงสุด 2MB)');
      return;
    }

    // Validate file type
    const validTypes = type === 'photo'
      ? ['image/jpeg', 'image/png']
      : ['image/jpeg', 'image/png', 'application/pdf'];

    if (!validTypes.includes(file.type)) {
      toast.error(`รูปแบบไฟล์ไม่ถูกต้อง (${type === 'photo' ? 'JPG, PNG' : 'JPG, PNG, PDF'})`);
      return;
    }

    const isPdf = file.type === 'application/pdf';
    const preview = isPdf ? 'pdf' : URL.createObjectURL(file);

    if (type === 'photo') {
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    } else if (type === 'idCard') {
      setIdCardFile(file);
      setIdCardPreview(preview);
    } else if (type === 'houseReg') {
      setHouseRegFile(file);
      setHouseRegPreview(preview);
    } else if (type === 'transcript') {
      setTranscriptFile(file);
      setTranscriptPreview(preview);
    } else if (type === 'medicalCert') {
      setMedicalCertFile(file);
      setMedicalCertPreview(preview);
    } else if (type === 'parentId') {
      setParentIdFile(file);
      setParentIdPreview(preview);
    }
  };

  const uploadFile = async (file: File, folder: string): Promise<string | null> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${folder}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

    // อัปโหลดเข้า bucket ส่วนตัว (PII) — เก็บเฉพาะ object path ลงฐานข้อมูล
    // หน้าแอดมินจะสร้าง signed URL ชั่วคราวเมื่อเปิดดู
    const { error } = await supabase.storage
      .from('application-documents')
      .upload(fileName, file);

    if (error) {
      console.error('Upload error:', error);
      return null;
    }

    return fileName;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. ตรวจสอบสาขาวิชาและระดับการศึกษา
    if (!formData.course) {
      toast.error('กรุณาเลือกสาขาวิชาที่ต้องการสมัคร');
      scrollToElement(courseRef.current);
      return;
    }
    if (!formData.educationLevel) {
      toast.error('กรุณาเลือกระดับการศึกษา');
      scrollToElement(educationLevelRef.current);
      return;
    }

    // 2. ตรวจสอบข้อมูลส่วนตัว
    if (!formData.prefix) {
      toast.error('กรุณาเลือกคำนำหน้าชื่อ');
      scrollToElement(prefixRef.current);
      return;
    }
    if (!formData.firstName.trim()) {
      toast.error('กรุณากรอกชื่อจริงของผู้สมัคร');
      scrollToElement(firstNameRef.current);
      return;
    }
    if (!formData.lastName.trim()) {
      toast.error('กรุณากรอกนามสกุลของผู้สมัคร');
      scrollToElement(lastNameRef.current);
      return;
    }

    // 3. ตรวจสอบเลขบัตรประจำตัวประชาชน (บังคับตัวเลข 13 หลัก)
    const rawIdCard = formData.idCard.replace(/\D/g, '');
    if (!rawIdCard) {
      toast.error('กรุณากรอกเลขบัตรประจำตัวประชาชน');
      scrollToElement(idCardRef.current);
      return;
    }
    if (rawIdCard.length !== 13) {
      toast.error(`เลขบัตรประจำตัวประชาชนต้องครบ 13 หลัก (ปัจจุบันกรอก ${rawIdCard.length} หลัก)`);
      scrollToElement(idCardRef.current);
      return;
    }

    // 4. ตรวจสอบวัน/เดือน/ปีเกิด (ป้องกันข้อผิดพลาด Postgres invalid input syntax for type date: "")
    if (!formData.birthDate || formData.birthDate.trim() === '') {
      toast.error('กรุณาระบุวัน/เดือน/ปีเกิดของผู้สมัครให้ครบถ้วน');
      scrollToElement(birthDateSectionRef.current);
      return;
    }
    const birthDateObj = new Date(formData.birthDate);
    if (isNaN(birthDateObj.getTime())) {
      toast.error('รูปแบบวัน/เดือน/ปีเกิดไม่ถูกต้อง กรุณาเลือกใหม่');
      scrollToElement(birthDateSectionRef.current);
      return;
    }

    // 5. ตรวจสอบเบอร์โทรศัพท์ (บังคับ 10 หลักขึ้นต้นด้วย 0)
    const rawPhone = formData.phone.replace(/\D/g, '');
    if (!rawPhone) {
      toast.error('กรุณากรอกเบอร์โทรศัพท์ของผู้สมัคร');
      scrollToElement(phoneRef.current);
      return;
    }
    if (rawPhone.length !== 10 || !rawPhone.startsWith('0')) {
      toast.error('เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลักขึ้นต้นด้วย 0 (เช่น 081-234-5678)');
      scrollToElement(phoneRef.current);
      return;
    }

    // 6. ตรวจสอบอีเมล (ถ้ามีการกรอก)
    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      toast.error('รูปแบบอีเมลไม่ถูกต้อง');
      scrollToElement(emailRef.current);
      return;
    }

    // 7. ตรวจสอบที่อยู่ปัจจุบัน
    if (!formData.address.trim()) {
      toast.error('กรุณากรอกที่อยู่ปัจจุบันให้ชัดเจน');
      scrollToElement(addressRef.current);
      return;
    }

    // 8. ตรวจสอบข้อมูลผู้ปกครอง
    if (!formData.parentName.trim()) {
      toast.error('กรุณากรอกชื่อ-นามสกุลของผู้ปกครอง');
      scrollToElement(parentNameRef.current);
      return;
    }
    if (!formData.parentRelation) {
      toast.error('กรุณาเลือกความสัมพันธ์ของผู้ปกครอง');
      scrollToElement(parentRelationRef.current);
      return;
    }
    const rawParentPhone = formData.parentPhone.replace(/\D/g, '');
    if (!rawParentPhone) {
      toast.error('กรุณากรอกเบอร์โทรศัพท์ของผู้ปกครอง');
      scrollToElement(parentPhoneRef.current);
      return;
    }
    if (rawParentPhone.length !== 10 || !rawParentPhone.startsWith('0')) {
      toast.error('เบอร์โทรศัพท์ผู้ปกครองต้องเป็นตัวเลข 10 หลักขึ้นต้นด้วย 0');
      scrollToElement(parentPhoneRef.current);
      return;
    }

    // 9. ตรวจสอบประวัติการศึกษา
    if (!formData.previousSchool.trim()) {
      toast.error('กรุณากรอกชื่อโรงเรียนเดิมที่จบการศึกษา');
      scrollToElement(previousSchoolRef.current);
      return;
    }
    const gpaNum = parseFloat(formData.gpa);
    if (!formData.gpa || isNaN(gpaNum) || gpaNum < 0 || gpaNum > 4) {
      toast.error('กรุณากรอกเกรดเฉลี่ยสะสม (GPA) ให้ถูกต้องระหว่าง 0.00 ถึง 4.00');
      scrollToElement(gpaRef.current);
      return;
    }
    const rawGradYear = formData.graduationYear.replace(/\D/g, '');
    if (!rawGradYear || rawGradYear.length !== 4) {
      toast.error('กรุณากรอกปีที่จบการศึกษาเป็นตัวเลข 4 หลัก (เช่น 2567)');
      scrollToElement(graduationYearRef.current);
      return;
    }

    // 10. ตรวจสอบเอกสารประกอบการสมัคร
    if (!photoFile) {
      toast.error('กรุณาอัปโหลดรูปถ่ายผู้สมัคร');
      scrollToElement(photoSectionRef.current);
      return;
    }
    if (!idCardFile) {
      toast.error('กรุณาอัปโหลดสำเนาบัตรประชาชนผู้สมัคร');
      scrollToElement(idCardDocSectionRef.current);
      return;
    }
    if (!houseRegFile) {
      toast.error('กรุณาอัปโหลดสำเนาทะเบียนบ้าน');
      scrollToElement(houseRegSectionRef.current);
      return;
    }
    if (!transcriptFile) {
      toast.error('กรุณาอัปโหลดใบ ปพ.1 / ใบรับรองผลการเรียน');
      scrollToElement(transcriptSectionRef.current);
      return;
    }
    if (!parentIdFile) {
      toast.error('กรุณาอัปโหลดสำเนาบัตรประชาชนผู้ปกครอง');
      scrollToElement(parentIdDocSectionRef.current);
      return;
    }

    const hasChronicDisease = formData.chronicDisease.trim() !== '' && formData.chronicDisease.trim() !== 'ไม่มี';
    if (hasChronicDisease && !medicalCertFile) {
      toast.error('กรุณาอัปโหลดใบรับรองแพทย์เนื่องจากท่านระบุว่ามีโรคประจำตัว');
      scrollToElement(medicalCertSectionRef.current);
      return;
    }

    // 11. ตรวจสอบการยอมรับนโยบาย
    if (!formData.acceptPolicy) {
      toast.error('กรุณายินยอมรับนโยบายความเป็นส่วนตัวก่อนส่งใบสมัคร');
      scrollToElement(policySectionRef.current);
      return;
    }

    setIsLoading(true);

    try {
      // Upload required files
      const photoUrl = await uploadFile(photoFile, 'photos');
      const idCardFileUrl = await uploadFile(idCardFile, 'id_cards');

      if (!photoUrl || !idCardFileUrl) {
        toast.error('เกิดข้อผิดพลาดในการอัปโหลดไฟล์รูปหรือบัตรประชาชน');
        setIsLoading(false);
        return;
      }

      // Upload required document files
      const houseRegFileUrl = await uploadFile(houseRegFile, 'house_regs');
      const transcriptFileUrl = await uploadFile(transcriptFile, 'transcripts');
      const parentIdFileUrl = await uploadFile(parentIdFile, 'parent_ids');

      if (!houseRegFileUrl || !transcriptFileUrl || !parentIdFileUrl) {
        toast.error('เกิดข้อผิดพลาดในการอัปโหลดเอกสารเพิ่มเติม');
        setIsLoading(false);
        return;
      }

      let medicalCertFileUrl = '';
      if (medicalCertFile) {
        const uploadedMedicalUrl = await uploadFile(medicalCertFile, 'medical_certs');
        if (!uploadedMedicalUrl) {
           toast.error('เกิดข้อผิดพลาดในการอัปโหลดใบรับรองแพทย์');
           setIsLoading(false);
           return;
        }
        medicalCertFileUrl = uploadedMedicalUrl;
      }

      // Submit through a server-side RPC so anon never needs table access.
      const { data: submitData, error } = await supabase.rpc('submit_application', {
        _payload: {
          course: formData.course,
          education_level: formData.educationLevel,
          prefix: formData.prefix,
          first_name: formData.firstName.trim(),
          last_name: formData.lastName.trim(),
          id_card: formData.idCard, // จัดรูปแบบ X-XXXX-XXXXX-XX-X เรียบร้อย
          birth_date: formData.birthDate, // YYYY-MM-DD ถูกต้องตาม PostgreSQL Date
          phone: formData.phone, // จัดรูปแบบ 0XX-XXX-XXXX เรียบร้อย
          email: formData.email.trim() || null,
          line_id: formData.lineId.trim() || null,
          facebook: formData.facebook.trim() || null,
          address: formData.address.trim(),
          parent_name: formData.parentName.trim(),
          parent_relation: formData.parentRelation,
          parent_phone: formData.parentPhone,
          parent_occupation: formData.parentOccupation.trim() || null,
          chronic_disease: formData.chronicDisease.trim() || null,
          allergies: formData.allergies.trim() || null,
          previous_school: formData.previousSchool.trim(),
          gpa: formData.gpa,
          graduation_year: rawGradYear,
          photo_url: photoUrl,
          id_card_file_url: idCardFileUrl,
          house_reg_file_url: houseRegFileUrl,
          transcript_file_url: transcriptFileUrl,
          medical_cert_file_url: medicalCertFileUrl,
          parent_id_file_url: parentIdFileUrl,
        },
      });

      const submitResult = (submitData || {}) as { ok?: boolean; error?: string };

      if (error || !submitResult.ok) {
        console.error('Insert error:', error || submitResult.error);
        toast.error('เกิดข้อผิดพลาดในการส่งใบสมัคร: ' + (error?.message || submitResult.error || 'โปรดลองใหม่อีกครั้ง'));
        setIsLoading(false);
        return;
      }

      toast.success('ส่งใบสมัครเรียบร้อยแล้ว! ทางวิทยาลัยจะติดต่อกลับเร็วๆ นี้');

      // Reset form
      setFormData({
        course: '', educationLevel: '', prefix: '', firstName: '', lastName: '', idCard: '',
        birthDate: '', phone: '', email: '', lineId: '', facebook: '', address: '',
        parentName: '', parentRelation: '', parentPhone: '', parentOccupation: '',
        chronicDisease: '', allergies: '', previousSchool: '', gpa: '',
        graduationYear: '', acceptPolicy: false,
      });
      setBirthDay('');
      setBirthMonth('');
      setBirthYearCE('');
      setPhotoFile(null);
      setIdCardFile(null);
      setPhotoPreview('');
      setIdCardPreview('');
      // Reset optional documents
      setHouseRegFile(null);
      setHouseRegPreview('');
      setTranscriptFile(null);
      setTranscriptPreview('');
      setMedicalCertFile(null);
      setMedicalCertPreview('');
      setParentIdFile(null);
      setParentIdPreview('');

    } catch (error) {
      console.error('Submit error:', error);
      toast.error('เกิดข้อผิดพลาดในการส่งใบสมัคร');
    } finally {
      setIsLoading(false);
    }
  };

  const courses = [
    { value: 'automotive', label: 'ช่างยนต์' },
    { value: 'electronics', label: 'อิเล็กทรอนิกส์' },
    { value: 'digital-business', label: 'เทคโนโลยีธุรกิจดิจิทัล' },
    { value: 'healthcare', label: 'การจัดการงานบริการสถานพยาบาล' },
  ];

  const relations = [
    { value: 'father', label: 'บิดา' },
    { value: 'mother', label: 'มารดา' },
    { value: 'grandparent', label: 'ปู่/ย่า/ตา/ยาย' },
    { value: 'uncle-aunt', label: 'ลุง/ป้า/น้า/อา' },
    { value: 'other', label: 'อื่นๆ' },
  ];

  const inputClass = "w-full px-4 py-3 border border-border rounded-lg bg-background focus:outline-none focus:border-[#8b0000] focus:ring-2 focus:ring-[#F29F24]/10 transition-all";
  const labelClass = "block text-sm font-medium mb-2 text-foreground";

  return (
    <div className="min-h-screen bg-muted">
      <Header />

      {/* Page Header */}
      <section className="pt-8 sm:pt-12 md:pt-14 pb-14 bg-gradient-to-br from-slate-900 via-slate-900/95 to-slate-950 backdrop-blur-sm text-white text-center relative z-10">
        <div className="container">
          <h1 className="text-3xl md:text-4xl font-bold mb-3">สมัครเรียนออนไลน์</h1>
          <p className="opacity-90">กรอกข้อมูลเพื่อสมัครเข้าศึกษาต่อที่ P-BAC</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link
              to="/check-status"
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs sm:text-sm font-medium backdrop-blur-sm border border-white/30 transition-all shadow-sm"
            >
              <i className="fa-solid fa-magnifying-glass text-xs" />
              สมัครเรียนแล้ว? ตรวจสอบสถานะและรับรหัสนักศึกษาที่นี่
            </Link>
          </div>
        </div>
      </section>

      <main className="section relative z-10">
        <div className="container max-w-4xl">
          <div className="bg-card/85 backdrop-blur-xl  p-6 md:p-10 rounded-2xl shadow-lg border border-border/60">
            <form onSubmit={handleSubmit} className="space-y-10">

              {/* เลือกสาขาวิชา */}
              <div className="pb-8 border-b border-border">
                <h3 className="text-xl font-semibold mb-6 flex items-center gap-3 text-[#8b0000] dark:text-[#FFD166]">
                  <i className="fa-solid fa-graduation-cap" />
                  เลือกสาขาวิชา
                </h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>สาขาวิชาที่ต้องการสมัคร <span className="text-destructive">*</span></label>
                    <select
                      ref={courseRef}
                      name="course"
                      value={formData.course}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    >
                      <option value="">-- กรุณาเลือกสาขาวิชา --</option>
                      {courses.map((course) => (
                        <option key={course.value} value={course.value}>
                          {course.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>ระดับการศึกษา <span className="text-destructive">*</span></label>
                    <select
                      ref={educationLevelRef}
                      name="educationLevel"
                      value={formData.educationLevel}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    >
                      <option value="">-- กรุณาเลือกระดับ --</option>
                      <option value="ปวช. 1">ปวช. 1 (ประกาศนียบัตรวิชาชีพ)</option>
                      <option value="ปวช. 2 (เทียบโอน)">ปวช. 2 (เทียบโอน)</option>
                      <option value="ปวช. 3 (เทียบโอน)">ปวช. 3 (เทียบโอน)</option>
                      <option value="ปวส. 1">ปวส. 1 (ประกาศนียบัตรวิชาชีพชั้นสูง)</option>
                      <option value="ปวส. 2 (เทียบโอน)">ปวส. 2 (เทียบโอน)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* ข้อมูลส่วนตัว */}
              <div className="pb-8 border-b border-border">
                <h3 className="text-xl font-semibold mb-6 flex items-center gap-3 text-[#8b0000] dark:text-[#FFD166]">
                  <i className="fa-solid fa-user" />
                  ข้อมูลส่วนตัว
                </h3>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>คำนำหน้า <span className="text-destructive">*</span></label>
                    <select
                      ref={prefixRef}
                      name="prefix"
                      value={formData.prefix}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    >
                      <option value="">เลือกคำนำหน้า</option>
                      <option value="นาย">นาย</option>
                      <option value="นางสาว">นางสาว</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>ชื่อ <span className="text-destructive">*</span></label>
                    <input
                      ref={firstNameRef}
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      required
                      placeholder="กรอกชื่อจริง (เฉพาะตัวอักษร)"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className={labelClass}>นามสกุล <span className="text-destructive">*</span></label>
                    <input
                      ref={lastNameRef}
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      required
                      placeholder="กรอกนามสกุล (เฉพาะตัวอักษร)"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium text-foreground">
                        เลขบัตรประจำตัวประชาชน <span className="text-destructive">*</span>
                      </label>
                      <span className={cn(
                        "text-xs font-mono font-medium px-2 py-0.5 rounded transition-colors",
                        formData.idCard.replace(/\D/g, '').length === 13
                          ? "text-emerald-700 bg-emerald-100 dark:text-emerald-300 dark:bg-emerald-950/60"
                          : "text-muted-foreground bg-muted"
                      )}>
                        {formData.idCard.replace(/\D/g, '').length === 13
                          ? "✓ ครบ 13 หลัก"
                          : `${formData.idCard.replace(/\D/g, '').length}/13 หลัก`}
                      </span>
                    </div>
                    <input
                      ref={idCardRef}
                      type="text"
                      inputMode="numeric"
                      name="idCard"
                      value={formData.idCard}
                      onChange={handleChange}
                      maxLength={17}
                      required
                      placeholder="X-XXXX-XXXXX-XX-X"
                      className={cn(inputClass, "font-mono tracking-widest text-base font-medium")}
                    />
                    <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5">
                      <i className="fa-solid fa-id-card text-[#8b0000] dark:text-[#FFD166] text-[11px]" />
                      <span>บังคับตัวเลข 13 หลัก ระบบจะจัดวรรคแบบ X-XXXX-XXXXX-XX-X อัตโนมัติ</span>
                    </p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4 mt-4">
                  {/* วัน/เดือน/ปีเกิด */}
                  <div ref={birthDateSectionRef} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-foreground">
                        วัน/เดือน/ปีเกิด <span className="text-destructive">*</span>
                      </label>
                      {formData.birthDate && calculateAge(formData.birthDate) !== null && (
                        <span className="text-xs font-medium text-emerald-700 bg-emerald-100 dark:text-emerald-300 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <i className="fa-solid fa-cake-candles text-[11px]" />
                          อายุ {calculateAge(formData.birthDate)} ปี
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {/* วัน */}
                      <div>
                        <select
                          value={birthDay}
                          onChange={(e) => handleBirthDateChange(e.target.value, birthMonth, birthYearCE)}
                          className={cn(inputClass, "px-2 text-sm text-center")}
                        >
                          <option value="">วัน</option>
                          {Array.from({ length: 31 }, (_, i) => {
                            const d = String(i + 1).padStart(2, '0');
                            return <option key={d} value={d}>{i + 1}</option>;
                          })}
                        </select>
                      </div>

                      {/* เดือน */}
                      <div>
                        <select
                          value={birthMonth}
                          onChange={(e) => handleBirthDateChange(birthDay, e.target.value, birthYearCE)}
                          className={cn(inputClass, "px-2 text-sm")}
                        >
                          <option value="">เดือน</option>
                          {THAI_MONTHS.map((m) => (
                            <option key={m.value} value={m.value}>{m.label}</option>
                          ))}
                        </select>
                      </div>

                      {/* ปี พ.ศ. */}
                      <div>
                        <select
                          value={birthYearCE}
                          onChange={(e) => handleBirthDateChange(birthDay, birthMonth, e.target.value)}
                          className={cn(inputClass, "px-2 text-sm")}
                        >
                          <option value="">ปี (พ.ศ.)</option>
                          {BIRTH_YEARS.map((y) => (
                            <option key={y.ce} value={y.ce}>{y.be}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <Popover>
                        <PopoverTrigger asChild>
                          <button
                            type="button"
                            className="text-xs text-[#8b0000] dark:text-[#FFD166] hover:underline inline-flex items-center gap-1.5 font-medium transition-colors"
                          >
                            <CalendarIcon className="h-3.5 w-3.5" />
                            {formData.birthDate ? 'เปลี่ยนวันผ่านปฏิทิน' : 'หรือเลือกจากปฏิทิน'}
                          </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 border-0 bg-transparent shadow-none " align="start">
                          <Calendar
                            mode="single"
                            selected={formData.birthDate ? new Date(formData.birthDate) : undefined}
                            onSelect={handleCalendarDateSelect}
                            captionLayout="dropdown-buttons"
                            fromYear={1970}
                            toYear={new Date().getFullYear()}
                            locale={th}
                          />
                        </PopoverContent>
                      </Popover>

                      {formData.birthDate ? (
                        <span className="text-xs text-muted-foreground font-medium">
                          เลือก: <strong className="text-foreground">{formatThaiDateString(formData.birthDate)}</strong>
                        </span>
                      ) : (
                        <span className="text-xs text-destructive flex items-center gap-1 font-medium">
                          <i className="fa-solid fa-circle-exclamation text-[10px]" />
                          กรุณาเลือก วัน เดือน ปีเกิด
                        </span>
                      )}
                    </div>
                  </div>

                  {/* เบอร์โทรศัพท์ */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium text-foreground">
                        เบอร์โทรศัพท์ <span className="text-destructive">*</span>
                      </label>
                      <span className={cn(
                        "text-xs font-mono font-medium px-2 py-0.5 rounded transition-colors",
                        formData.phone.replace(/\D/g, '').length === 10
                          ? "text-emerald-700 bg-emerald-100 dark:text-emerald-300 dark:bg-emerald-950/60"
                          : "text-muted-foreground bg-muted"
                      )}>
                        {formData.phone.replace(/\D/g, '').length === 10
                          ? "✓ ครบ 10 หลัก"
                          : `${formData.phone.replace(/\D/g, '').length}/10 หลัก`}
                      </span>
                    </div>
                    <input
                      ref={phoneRef}
                      type="tel"
                      inputMode="numeric"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      maxLength={12}
                      required
                      placeholder="0XX-XXX-XXXX"
                      className={cn(inputClass, "font-mono tracking-wider")}
                    />
                    <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5">
                      <i className="fa-solid fa-phone text-[#8b0000] dark:text-[#FFD166] text-[11px]" />
                      <span>บังคับตัวเลข 10 หลักขึ้นต้นด้วย 0 ระบบจะจัดรูปแบบให้อัตโนมัติ</span>
                    </p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className={labelClass}>อีเมล</label>
                    <input
                      ref={emailRef}
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="example@email.com"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Line ID (ไม่บังคับ)</label>
                    <input
                      type="text"
                      name="lineId"
                      value={formData.lineId}
                      onChange={handleChange}
                      placeholder="ไอดีไลน์สำหรับติดต่อ"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className={labelClass}>Facebook (ไม่บังคับ)</label>
                  <input
                    type="text"
                    name="facebook"
                    value={formData.facebook}
                    onChange={handleChange}
                    placeholder="ชื่อ Facebook หรือ Link"
                    className={inputClass}
                  />
                </div>

                <div className="mt-4">
                  <label className={labelClass}>ที่อยู่ปัจจุบัน <span className="text-destructive">*</span></label>
                  <textarea
                    ref={addressRef}
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    rows={3}
                    required
                    placeholder="บ้านเลขที่ หมู่ ซอย ถนน ตำบล อำเภอ จังหวัด รหัสไปรษณีย์"
                    className={`${inputClass} resize-none `}
                  />
                </div>
              </div>

              {/* ข้อมูลผู้ปกครอง */}
              <div className="pb-8 border-b border-border">
                <h3 className="text-xl font-semibold mb-6 flex items-center gap-3 text-[#8b0000] dark:text-[#FFD166]">
                  <i className="fa-solid fa-users" />
                  ข้อมูลผู้ปกครอง
                </h3>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>ชื่อ-นามสกุล ผู้ปกครอง <span className="text-destructive">*</span></label>
                    <input
                      ref={parentNameRef}
                      type="text"
                      name="parentName"
                      value={formData.parentName}
                      onChange={handleChange}
                      required
                      placeholder="กรอกชื่อและนามสกุลผู้ปกครอง"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>ความสัมพันธ์ <span className="text-destructive">*</span></label>
                    <select
                      ref={parentRelationRef}
                      name="parentRelation"
                      value={formData.parentRelation}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    >
                      <option value="">-- เลือกความสัมพันธ์ --</option>
                      {relations.map((rel) => (
                        <option key={rel.value} value={rel.value}>
                          {rel.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4 mt-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium text-foreground">
                        เบอร์โทรศัพท์ผู้ปกครอง <span className="text-destructive">*</span>
                      </label>
                      <span className={cn(
                        "text-xs font-mono font-medium px-2 py-0.5 rounded transition-colors",
                        formData.parentPhone.replace(/\D/g, '').length === 10
                          ? "text-emerald-700 bg-emerald-100 dark:text-emerald-300 dark:bg-emerald-950/60"
                          : "text-muted-foreground bg-muted"
                      )}>
                        {formData.parentPhone.replace(/\D/g, '').length === 10
                          ? "✓ ครบ 10 หลัก"
                          : `${formData.parentPhone.replace(/\D/g, '').length}/10 หลัก`}
                      </span>
                    </div>
                    <input
                      ref={parentPhoneRef}
                      type="tel"
                      inputMode="numeric"
                      name="parentPhone"
                      value={formData.parentPhone}
                      onChange={handleChange}
                      maxLength={12}
                      required
                      placeholder="0XX-XXX-XXXX"
                      className={cn(inputClass, "font-mono tracking-wider")}
                    />
                    <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5">
                      <i className="fa-solid fa-phone text-[#8b0000] dark:text-[#FFD166] text-[11px]" />
                      <span>บังคับตัวเลข 10 หลักขึ้นต้นด้วย 0 ระบบจะจัดรูปแบบให้อัตโนมัติ</span>
                    </p>
                  </div>
                  <div>
                    <label className={labelClass}>อาชีพผู้ปกครอง</label>
                    <input
                      type="text"
                      name="parentOccupation"
                      value={formData.parentOccupation}
                      onChange={handleChange}
                      placeholder="เช่น เกษตรกรรม ค้าขาย ข้าราชการ"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              {/* ข้อมูลสุขภาพ */}
              <div className="pb-8 border-b border-border">
                <h3 className="text-xl font-semibold mb-6 flex items-center gap-3 text-[#8b0000] dark:text-[#FFD166]">
                  <i className="fa-solid fa-heart-pulse" />
                  ข้อมูลสุขภาพ
                </h3>

                <div>
                  <label className={labelClass}>โรคประจำตัว (ถ้ามี)</label>
                  <input
                    type="text"
                    name="chronicDisease"
                    value={formData.chronicDisease}
                    onChange={handleChange}
                    placeholder="ระบุโรคประจำตัว หรือ พิมพ์ ไม่มี"
                    className={inputClass}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    * หากมีโรคประจำตัว จะต้องแนบเอกสารใบรับรองแพทย์ในขั้นตอนถัดไป
                  </p>
                </div>

                <div className="mt-4">
                  <label className={labelClass}>ประวัติการแพ้ยา/อาหาร (ถ้ามี)</label>
                  <input
                    type="text"
                    name="allergies"
                    value={formData.allergies}
                    onChange={handleChange}
                    placeholder="ระบุสิ่งที่แพ้ หรือ พิมพ์ ไม่มี"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* ประวัติการศึกษา */}
              <div className="pb-8 border-b border-border">
                <h3 className="text-xl font-semibold mb-6 flex items-center gap-3 text-[#8b0000] dark:text-[#FFD166]">
                  <i className="fa-solid fa-school" />
                  ประวัติการศึกษา
                </h3>

                <div>
                  <label className={labelClass}>โรงเรียนเดิม <span className="text-destructive">*</span></label>
                  <input
                    ref={previousSchoolRef}
                    type="text"
                    name="previousSchool"
                    value={formData.previousSchool}
                    onChange={handleChange}
                    required
                    placeholder="ชื่อโรงเรียนที่จบการศึกษาล่าสุด"
                    className={inputClass}
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4 mt-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium text-foreground">
                        เกรดเฉลี่ยสะสม (GPA) <span className="text-destructive">*</span>
                      </label>
                      <span className="text-xs text-muted-foreground font-mono">0.00 - 4.00</span>
                    </div>
                    <input
                      ref={gpaRef}
                      type="text"
                      inputMode="decimal"
                      name="gpa"
                      value={formData.gpa}
                      onChange={handleChange}
                      required
                      placeholder="0.00"
                      className={cn(inputClass, "font-mono font-medium")}
                    />
                    <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5">
                      <i className="fa-solid fa-chart-line text-[#8b0000] dark:text-[#FFD166] text-[11px]" />
                      <span>เกรดเฉลี่ยสะสมจากใบ รบ. หรือ ปพ.1 (สูงสุด 4.00)</span>
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium text-foreground">
                        ปีที่จบการศึกษา <span className="text-destructive">*</span>
                      </label>
                      <span className={cn(
                        "text-xs font-mono font-medium px-2 py-0.5 rounded transition-colors",
                        formData.graduationYear.replace(/\D/g, '').length === 4
                          ? "text-emerald-700 bg-emerald-100 dark:text-emerald-300 dark:bg-emerald-950/60"
                          : "text-muted-foreground bg-muted"
                      )}>
                        {formData.graduationYear.replace(/\D/g, '').length === 4
                          ? "✓ 4 หลัก"
                          : `${formData.graduationYear.replace(/\D/g, '').length}/4 หลัก`}
                      </span>
                    </div>
                    <input
                      ref={graduationYearRef}
                      type="text"
                      inputMode="numeric"
                      name="graduationYear"
                      value={formData.graduationYear}
                      onChange={handleChange}
                      maxLength={4}
                      required
                      placeholder="เช่น 2567"
                      className={cn(inputClass, "font-mono tracking-wider font-medium")}
                    />
                    <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5">
                      <i className="fa-solid fa-calendar-check text-[#8b0000] dark:text-[#FFD166] text-[11px]" />
                      <span>บังคับเฉพาะตัวเลข 4 หลัก (ระบุปี พ.ศ. เช่น 2567 หรือ 2568)</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* เอกสารประกอบการสมัคร */}
              <div className="pb-8 border-b border-border">
                <h3 className="text-xl font-semibold mb-6 flex items-center gap-3 text-[#8b0000] dark:text-[#FFD166]">
                  <i className="fa-solid fa-file-arrow-up" />
                  เอกสารประกอบการสมัคร
                </h3>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* รูปถ่ายผู้สมัคร */}
                  <div ref={photoSectionRef}>
                    <label className={labelClass}>รูปถ่ายผู้สมัคร <span className="text-destructive">*</span><InfoButton text="รูปถ่ายหน้าตรง ขนาด 1 นิ้ว หรือ 1.5 นิ้ว พื้นหลังสีขาวหรือสีฟ้า แต่งกายสุภาพ" imagePath="/examples/example_photo_1767889070728.webp" /></label>
                    <div
                      onClick={() => photoInputRef.current?.click()}
                      className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-[#8b0000] hover:bg-[#8b0000]/5 transition-all"
                    >
                      {photoPreview ? (
                        <div className="space-y-2">
                          <img src={photoPreview} alt="Preview" className="w-24 h-24 object-cover rounded-lg mx-auto" />
                          <p className="text-sm text-muted-foreground">{photoFile?.name}</p>
                        </div>
                      ) : (
                        <>
                          <i className="fa-solid fa-cloud-arrow-up text-3xl text-[#8b0000] dark:text-[#FFD166] mb-2" />
                          <p className="font-medium">เลือกไฟล์รูปถ่าย</p>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      รองรับไฟล์ JPG, PNG <span className="text-destructive">ขนาดไม่เกิน 2MB</span>
                    </p>
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/jpeg,image/png"
                      onChange={(e) => handleFileChange(e, 'photo')}
                      className="hidden"
                    />
                  </div>

                  {/* สำเนาบัตรประชาชน */}
                  <div ref={idCardDocSectionRef}>
                    <label className={labelClass}>สำเนาบัตรประชาชน <span className="text-destructive">*</span><InfoButton text="ถ่ายสำเนาบัตรประชาชนด้านหน้าให้ชัดเจน เซ็นรับรองสำเนาถูกต้อง" imagePath="/examples/example_idcard_1767889088017.webp" /></label>
                    <div
                      onClick={() => idCardInputRef.current?.click()}
                      className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-[#8b0000] hover:bg-[#8b0000]/5 transition-all"
                    >
                      {idCardPreview ? (
                        <div className="space-y-2">
                          {idCardPreview === 'pdf' ? (
                            <i className="fa-solid fa-file-pdf text-4xl text-red-500" />
                          ) : (
                            <img src={idCardPreview} alt="Preview" className="w-24 h-24 object-cover rounded-lg mx-auto" />
                          )}
                          <p className="text-sm text-muted-foreground">{idCardFile?.name}</p>
                        </div>
                      ) : (
                        <>
                          <i className="fa-solid fa-cloud-arrow-up text-3xl text-[#8b0000] dark:text-[#FFD166] mb-2" />
                          <p className="font-medium">เลือกไฟล์สำเนาบัตร</p>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      รองรับไฟล์ JPG, PNG, PDF <span className="text-destructive">ขนาดไม่เกิน 2MB</span>
                    </p>
                    <input
                      ref={idCardInputRef}
                      type="file"
                      accept="image/jpeg,image/png,application/pdf"
                      onChange={(e) => handleFileChange(e, 'idCard')}
                      className="hidden"
                    />
                  </div>
                </div>

                {/* เอกสารเพิ่มเติม */}
                <div className="mt-6 pt-6 border-t border-border/50">
                  <p className="text-sm font-medium text-muted-foreground mb-4 flex items-center gap-2">
                    <i className="fa-solid fa-circle-info text-blue-500" />
                    เอกสารเพิ่มเติม
                  </p>
                  <div className="grid md:grid-cols-2 gap-6">
                    {/* สำเนาทะเบียนบ้าน */}
                    <div ref={houseRegSectionRef}>
                      <label className={labelClass}>สำเนาทะเบียนบ้าน <span className="text-destructive">*</span><InfoButton text="ถ่ายสำเนาทะเบียนบ้านหน้าที่มีชื่อนักเรียน เซ็นรับรองสำเนาถูกต้อง" imagePath="/examples/example_house_reg_1767889110289.webp" /></label>
                      <div
                        onClick={() => houseRegInputRef.current?.click()}
                        className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-[#8b0000] hover:bg-[#8b0000]/5 transition-all"
                      >
                        {houseRegPreview ? (
                          <div className="space-y-2">
                            {houseRegPreview === 'pdf' ? (
                              <i className="fa-solid fa-file-pdf text-4xl text-red-500" />
                            ) : (
                              <img src={houseRegPreview} alt="Preview" className="w-24 h-24 object-cover rounded-lg mx-auto" />
                            )}
                            <p className="text-sm text-muted-foreground">{houseRegFile?.name}</p>
                          </div>
                        ) : (
                          <>
                            <i className="fa-solid fa-cloud-arrow-up text-3xl text-muted-foreground mb-2" />
                            <p className="font-medium text-muted-foreground">เลือกไฟล์ทะเบียนบ้าน</p>
                          </>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        รองรับไฟล์ JPG, PNG, PDF <span className="text-destructive">ขนาดไม่เกิน 2MB</span>
                      </p>
                      <input
                        ref={houseRegInputRef}
                        type="file"
                        accept="image/jpeg,image/png,application/pdf"
                        onChange={(e) => handleFileChange(e, 'houseReg')}
                        className="hidden"
                      />
                    </div>

                    {/* ใบ ปพ.1 / ใบรับรองผลการเรียน */}
                    <div ref={transcriptSectionRef}>
                      <label className={labelClass}>ใบ ปพ.1 / ใบรับรองผลการเรียน <span className="text-destructive">*</span><InfoButton text="ใบ ปพ.1 คือใบแสดงผลการเรียน (Transcript) ขอได้จากโรงเรียนเดิม แสดงเกรดเฉลี่ยสะสม" imagePath="/examples/example_transcript_1767889150278.webp" /></label>
                      <div
                        onClick={() => transcriptInputRef.current?.click()}
                        className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-[#8b0000] hover:bg-[#8b0000]/5 transition-all"
                      >
                        {transcriptPreview ? (
                          <div className="space-y-2">
                            {transcriptPreview === 'pdf' ? (
                              <i className="fa-solid fa-file-pdf text-4xl text-red-500" />
                            ) : (
                              <img src={transcriptPreview} alt="Preview" className="w-24 h-24 object-cover rounded-lg mx-auto" />
                            )}
                            <p className="text-sm text-muted-foreground">{transcriptFile?.name}</p>
                          </div>
                        ) : (
                          <>
                            <i className="fa-solid fa-cloud-arrow-up text-3xl text-muted-foreground mb-2" />
                            <p className="font-medium text-muted-foreground">เลือกไฟล์ ปพ.1</p>
                          </>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        รองรับไฟล์ JPG, PNG, PDF <span className="text-destructive">ขนาดไม่เกิน 2MB</span>
                      </p>
                      <input
                        ref={transcriptInputRef}
                        type="file"
                        accept="image/jpeg,image/png,application/pdf"
                        onChange={(e) => handleFileChange(e, 'transcript')}
                        className="hidden"
                      />
                    </div>

                    {/* ใบรับรองแพทย์ */}
                    <div ref={medicalCertSectionRef}>
                      <label className={labelClass}>
                        ใบรับรองแพทย์ 
                        {formData.chronicDisease.trim() !== '' && formData.chronicDisease.trim() !== 'ไม่มี' ? (
                          <span className="text-destructive"> *</span>
                        ) : (
                          <span className="text-muted-foreground text-xs font-normal ml-2">(เฉพาะผู้มีโรคประจำตัว)</span>
                        )}
                        <InfoButton text="ใบรับรองแพทย์ขอได้จากโรงพยาบาลหรือคลินิก รับรองว่าสุขภาพแข็งแรง ไม่มีโรคติดต่อ" imagePath="/examples/example_medical_1767889169244.webp" />
                      </label>
                      <div
                        onClick={() => medicalCertInputRef.current?.click()}
                        className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-[#8b0000] hover:bg-[#8b0000]/5 transition-all"
                      >
                        {medicalCertPreview ? (
                          <div className="space-y-2">
                            {medicalCertPreview === 'pdf' ? (
                              <i className="fa-solid fa-file-pdf text-4xl text-red-500" />
                            ) : (
                              <img src={medicalCertPreview} alt="Preview" className="w-24 h-24 object-cover rounded-lg mx-auto" />
                            )}
                            <p className="text-sm text-muted-foreground">{medicalCertFile?.name}</p>
                          </div>
                        ) : (
                          <>
                            <i className="fa-solid fa-cloud-arrow-up text-3xl text-muted-foreground mb-2" />
                            <p className="font-medium text-muted-foreground">เลือกไฟล์ใบรับรองแพทย์</p>
                          </>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        รองรับไฟล์ JPG, PNG, PDF <span className="text-destructive">ขนาดไม่เกิน 2MB</span>
                      </p>
                      <input
                        ref={medicalCertInputRef}
                        type="file"
                        accept="image/jpeg,image/png,application/pdf"
                        onChange={(e) => handleFileChange(e, 'medicalCert')}
                        className="hidden"
                      />
                    </div>

                    {/* สำเนาบัตรประชาชนผู้ปกครอง */}
                    <div ref={parentIdDocSectionRef}>
                      <label className={labelClass}>สำเนาบัตรประชาชนผู้ปกครอง <span className="text-destructive">*</span><InfoButton text="สำเนาบัตรประชาชนของผู้ปกครอง (บิดา/มารดา) เซ็นรับรองสำเนาถูกต้อง" imagePath="/examples/example_parent_id_1767889187886.webp" /></label>
                      <div
                        onClick={() => parentIdInputRef.current?.click()}
                        className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-[#8b0000] hover:bg-[#8b0000]/5 transition-all"
                      >
                        {parentIdPreview ? (
                          <div className="space-y-2">
                            {parentIdPreview === 'pdf' ? (
                              <i className="fa-solid fa-file-pdf text-4xl text-red-500" />
                            ) : (
                              <img src={parentIdPreview} alt="Preview" className="w-24 h-24 object-cover rounded-lg mx-auto" />
                            )}
                            <p className="text-sm text-muted-foreground">{parentIdFile?.name}</p>
                          </div>
                        ) : (
                          <>
                            <i className="fa-solid fa-cloud-arrow-up text-3xl text-muted-foreground mb-2" />
                            <p className="font-medium text-muted-foreground">เลือกไฟล์บัตรผู้ปกครอง</p>
                          </>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        รองรับไฟล์ JPG, PNG, PDF <span className="text-destructive">ขนาดไม่เกิน 2MB</span>
                      </p>
                      <input
                        ref={parentIdInputRef}
                        type="file"
                        accept="image/jpeg,image/png,application/pdf"
                        onChange={(e) => handleFileChange(e, 'parentId')}
                        className="hidden"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* ยินยอมนโยบายความเป็นส่วนตัว */}
              <div ref={policySectionRef} className="bg-accent/50 p-4 rounded-lg ">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="acceptPolicy"
                    checked={formData.acceptPolicy}
                    onChange={handleChange}
                    className="mt-1 w-4 h-4 rounded border-border text-[#8b0000] dark:text-[#FFD166] focus:ring-[#F29F24]"
                  />
                  <span className="text-sm">
                    ข้าพเจ้ายอมรับ
                    <button
                      type="button"
                      onClick={(e) => { e.preventDefault(); setShowPrivacyModal(true); }}
                      className="text-[#8b0000] dark:text-[#FFD166] underline hover:no-underline mx-1"
                    >
                      นโยบายความเป็นส่วนตัว
                    </button>
                    และยินยอมให้วิทยาลัยเก็บรวบรวมข้อมูลเพื่อการศึกษา <span className="text-destructive">*</span>
                  </span>
                </label>
              </div>

              {/* Privacy Policy Modal */}
              <Dialog open={showPrivacyModal} onOpenChange={setShowPrivacyModal}>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-[#8b0000] dark:text-[#FFD166] flex items-center gap-2">
                      <i className="fa-solid fa-shield-halved" />
                      นโยบายความเป็นส่วนตัว
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 text-sm">
                    <div className="p-4 bg-muted/50 rounded-lg ">
                      <h4 className="font-semibold mb-2 flex items-center gap-2"><i className="fa-solid fa-database text-[#8b0000] dark:text-[#FFD166]" /> การเก็บรวบรวมข้อมูล</h4>
                      <p className="text-muted-foreground">
                        วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต เก็บรวบรวมข้อมูลส่วนบุคคลของผู้สมัครเรียน ได้แก่ ชื่อ-นามสกุล ที่อยู่
                        เบอร์โทรศัพท์ อีเมล รูปถ่าย สำเนาบัตรประชาชน และเอกสารอื่นๆ ที่จำเป็นต่อการสมัครเรียน
                      </p>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg ">
                      <h4 className="font-semibold mb-2 flex items-center gap-2"><i className="fa-solid fa-clipboard-list text-[#8b0000] dark:text-[#FFD166]" /> วัตถุประสงค์ในการใช้ข้อมูล</h4>
                      <ul className="text-muted-foreground list-disc list-inside space-y-1">
                        <li>ดำเนินการรับสมัครและพิจารณาคุณสมบัติผู้สมัคร</li>
                        <li>ติดต่อสื่อสารเกี่ยวกับการสมัครเรียน</li>
                        <li>จัดทำทะเบียนนักศึกษา</li>
                        <li>ปฏิบัติตามกฎระเบียบของสถานศึกษา</li>
                      </ul>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg ">
                      <h4 className="font-semibold mb-2 flex items-center gap-2"><i className="fa-solid fa-lock text-[#8b0000] dark:text-[#FFD166]" /> การรักษาความปลอดภัยข้อมูล</h4>
                      <p className="text-muted-foreground">
                        วิทยาลัยมีมาตรการรักษาความปลอดภัยข้อมูลส่วนบุคคลอย่างเหมาะสม ข้อมูลจะถูกเก็บรักษาในระบบที่มีการป้องกัน
                        และจะไม่เปิดเผยต่อบุคคลภายนอก ยกเว้นกรณีที่กฎหมายกำหนด
                      </p>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg ">
                      <h4 className="font-semibold mb-2 flex items-center gap-2"><i className="fa-solid fa-calendar-days text-[#8b0000] dark:text-[#FFD166]" /> ระยะเวลาในการเก็บข้อมูล</h4>
                      <p className="text-muted-foreground">
                        ข้อมูลจะถูกเก็บรักษาตลอดระยะเวลาที่ศึกษาอยู่ และอีก 5 ปีหลังจากจบการศึกษา
                        ตามระเบียบของกระทรวงศึกษาธิการ
                      </p>
                    </div>
                    <div className="p-4 bg-[#8b0000]/10 rounded-lg border border-[#8b0000]/30 ">
                      <h4 className="font-semibold mb-2 text-[#8b0000] dark:text-[#FFD166] flex items-center gap-2"><i className="fa-solid fa-phone" /> ติดต่อสอบถาม</h4>
                      <p className="text-muted-foreground">
                        หากมีข้อสงสัยเกี่ยวกับนโยบายความเป็นส่วนตัว สามารถติดต่อได้ที่<br />
                        อีเมล: p.bac.2024@gmail.com<br />
                        โทร: 089-4204315
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-end pt-4 border-t">
                    <button
                      type="button"
                      onClick={() => setShowPrivacyModal(false)}
                      className="px-6 py-2 bg-[#8b0000] text-slate-950 rounded-lg hover:bg-[#8b0000]/90 transition-colors"
                    >
                      เข้าใจแล้ว
                    </button>
                  </div>
                </DialogContent>
              </Dialog>

              {/* Submit */}
              <div className="text-center pt-4">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="bg-[#8b0000] text-slate-950 px-12 py-4 rounded-full font-medium text-lg shadow-lg hover:bg-[#8b0000]/90 hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <>
                      <i className="fa-solid fa-spinner fa-spin mr-2" />
                      กำลังส่งข้อมูล...
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-paper-plane mr-2" />
                      ส่งใบสมัคร
                    </>
                  )}
                </button>
                <p className="mt-4 text-sm text-muted-foreground">
                  หมายเหตุ: ทางวิทยาลัยจะติดต่อกลับภายใน 3 วันทำการ
                </p>
              </div>
            </form>
          </div>
        </div>
      </main>

      <Footer />
      <BackToTop />
    </div>
  );
};

export default Register;
