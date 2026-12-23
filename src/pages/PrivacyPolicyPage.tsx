import React from 'react';
import { useSEO } from '@/hooks/useSEO';
import { useLanguage } from '@/hooks/useLanguage';
import LegalDraftLayout, {
  LegalChecklist,
  LegalList,
  LegalParagraph,
  LegalSection,
  LegalSubHeading,
  PendingFlag,
} from '@/components/LegalDraftLayout';

const codeClass =
  'rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[12px] font-mono text-slate-800 dark:text-slate-200 break-all';

const tableWrapClass =
  'overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800';
const tableClass = 'w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm';
const thClass =
  'bg-slate-50 dark:bg-slate-800/70 px-3 py-2.5 font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800';
const tdClass = 'px-3 py-2.5 align-top border-b border-slate-100 dark:border-slate-800/70 leading-6';

const PrivacyPolicyPage: React.FC = () => {
  const { lang } = useLanguage();

  useSEO({
    title: lang === 'th' ? 'นโยบายความเป็นส่วนตัว (PDPA) ฉบับร่าง | P-BAC' : 'Privacy Policy (PDPA) Draft | P-BAC',
    description:
      lang === 'th'
        ? 'นโยบายความเป็นส่วนตัว (PDPA) ฉบับร่างของวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC) เพื่อการพิจารณาและอนุมัติ ยังไม่ประกาศใช้อย่างเป็นทางการ'
        : 'Draft Privacy Policy (PDPA) of Phuwiang Bundit Technological College (P-BAC), published as a preview pending official approval.',
  });

  const meta = [
    {
      label: lang === 'th' ? 'ชื่อเอกสาร' : 'Document',
      value: lang === 'th'
        ? 'นโยบายความเป็นส่วนตัว วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)'
        : 'Privacy Policy, Phuwiang Bundit Technological College (P-BAC)',
    },
    {
      label: lang === 'th' ? 'ฉบับร่าง' : 'Draft version',
      value: lang === 'th' ? '0.1 (23 ธันวาคม 2569)' : '0.1 (23 December 2026)',
    },
    {
      label: lang === 'th' ? 'ผู้ควบคุมข้อมูลส่วนบุคคล' : 'Data Controller',
      value: lang === 'th' ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต' : 'Phuwiang Bundit Technological College',
    },
    {
      label: lang === 'th' ? 'วันที่ประกาศใช้' : 'Effective date',
      value: <PendingFlag>{lang === 'th' ? 'ต้องยืนยัน' : 'To be confirmed'}</PendingFlag>,
    },
  ];

  return (
    <LegalDraftLayout
      active="privacy"
      badge={lang === 'th' ? 'ฉบับร่าง 0.1 • ตัวอย่างเพื่อรอการอนุมัติ' : 'Draft 0.1 • Preview pending approval'}
      title="นโยบายความเป็นส่วนตัว (Privacy Policy / PDPA)"
      titleEn="Privacy Policy (PDPA)"
      subtitle={
        lang === 'th'
          ? 'เอกสารตัวอย่างเพื่อให้วิทยาลัยและผู้เกี่ยวข้องตรวจสอบ ปรับแก้ และอนุมัติก่อนประกาศใช้อย่างเป็นทางการ'
          : 'A draft preview for college review and approval before official publication.'
      }
      meta={meta}
      notice={
        <>
          <p className="font-extrabold">
            {lang === 'th'
              ? 'สถานะ: ฉบับร่างเพื่อพิจารณาและอนุมัติ — ยังไม่ประกาศใช้อย่างเป็นทางการ'
              : 'Status: Draft for review and approval — not yet officially in effect.'}
          </p>
          <p>
            {lang === 'th'
              ? 'หน้านี้เผยแพร่เป็นตัวอย่างฉบับร่าง (Draft Preview) จากเนื้อหาที่ร่างขึ้นตามข้อมูลและฟังก์ชันจริงของระบบ ณ วันที่ 23 ธันวาคม 2569 เพื่อให้วิทยาลัยตรวจสอบก่อนประกาศใช้ ไม่ถือเป็นคำแนะนำทางกฎหมาย และไม่ใช่ประกาศทางการของวิทยาลัย'
              : 'This page is a Draft Preview based on actual system functions as of 23 December 2026, published for college review before adoption. It is not legal advice and is not an official college notice.'}
          </p>
          {lang === 'en' && (
            <p className="text-[11px] sm:text-xs text-amber-800 dark:text-amber-200">
              The draft text below is provided in Thai, the working language of the college, pending official review.
            </p>
          )}
        </>
      }
    >
      <div className="mb-8 rounded-xl border-l-4 border-[#8b0000] dark:border-[#F29F24] bg-slate-50 dark:bg-slate-950/40 px-4 py-3.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        เอกสารนี้ร่างขึ้นจากข้อมูลในแบบฟอร์มรับสมัคร ระบบ Student Portal ระบบจัดการสำหรับอาจารย์/ผู้ดูแลระบบ
        ฐานข้อมูล Supabase และบริการภายนอกที่เว็บไซต์เรียกใช้งานจริง ณ วันที่ 23 ธันวาคม 2569
        โดยปรับปรุงจากเนื้อหาเดิมในหน้าต่าง PDPA ของหน้า <code className={codeClass}>/register</code>{' '}
        เพื่อให้วิทยาลัยตรวจสอบ ปรับแก้ และอนุมัติก่อนเผยแพร่ ไม่ถือเป็นคำแนะนำทางกฎหมาย
      </div>

      <div className="space-y-9">
        <LegalSection number="1" title="บททั่วไป">
          <LegalParagraph>
            1.1 นโยบายความเป็นส่วนตัวฉบับนี้ (“นโยบาย”) อธิบายวิธีที่วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (“วิทยาลัย”)
            เก็บรวบรวม ใช้ เปิดเผย โอน เก็บรักษา และคุ้มครองข้อมูลส่วนบุคคลของผู้ใช้เว็บไซต์และระบบสารสนเทศ P-BAC
            (“ระบบ”) ตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (“PDPA”) และกฎหมายที่เกี่ยวข้อง
          </LegalParagraph>
          <LegalParagraph>1.2 นโยบายนี้ใช้กับบุคคลต่อไปนี้:</LegalParagraph>
          <LegalList
            items={[
              'ผู้เยี่ยมชมเว็บไซต์ทั่วไป',
              'ผู้สมัครเรียนและผู้ปกครอง/ผู้ติดต่อที่เกี่ยวข้อง',
              'นักศึกษาและผู้ใช้งาน Student Portal',
              'อาจารย์ บุคลากร และผู้ดูแลระบบของวิทยาลัย',
            ]}
          />
          <LegalParagraph>
            1.3 วิทยาลัยเผยแพร่นโยบายนี้บนเว็บไซต์เพื่อให้ผู้ใช้ทราบถึงการเก็บรวบรวม ใช้
            และเปิดเผยข้อมูลส่วนบุคคล และในกรณีที่กฎหมายกำหนดให้ขอความยินยอม
            วิทยาลัยจะขอความยินยอมโดยชัดแจ้งแยกต่างหากตามความเหมาะสม{' '}
            <PendingFlag>ต้องยืนยันถ้อยคำกับฝ่ายกฎหมาย</PendingFlag>
          </LegalParagraph>
        </LegalSection>

        <LegalSection number="2" title="ข้อมูลส่วนบุคคลที่วิทยาลัยเก็บรวบรวม">
          <LegalSubHeading>2.1 ข้อมูลจากผู้สมัครเรียน (แบบฟอร์มสมัครเรียนออนไลน์)</LegalSubHeading>
          <LegalParagraph>
            วิทยาลัยเก็บรวบรวมข้อมูลดังต่อไปนี้ตามที่ผู้สมัครกรอกหรือแนบในระบบ:
          </LegalParagraph>
          <LegalList
            items={[
              <><strong>ข้อมูลส่วนตัว:</strong> คำนำหน้า ชื่อ นามสกุล วันเกิด เลขบัตรประชาชน 13 หลัก ที่อยู่ปัจจุบัน เบอร์โทรศัพท์ อีเมล ไอดีไลน์ และชื่อ/ลิงก์ Facebook (ถ้ามี)</>,
              <><strong>ข้อมูลการศึกษา:</strong> สาขาวิชาที่สมัคร ระดับการศึกษา โรงเรียนเดิม เกรดเฉลี่ยสะสม (GPA) ปีที่จบการศึกษา</>,
              <><strong>ข้อมูลผู้ปกครอง:</strong> ชื่อ-นามสกุล ความสัมพันธ์ เบอร์โทรศัพท์ อาชีพ และสำเนาบัตรประชาชนผู้ปกครอง</>,
              <><strong>ข้อมูลสุขภาพ:</strong> โรคประจำตัว ประวัติการแพ้ยา/อาหาร และใบรับรองแพทย์ (ถ้ามี) ซึ่งเป็นข้อมูลส่วนบุคคลที่มีความอ่อนไหวตามกฎหมาย</>,
              <><strong>เอกสารประกอบการสมัคร:</strong> รูปถ่าย สำเนาบัตรประชาชน สำเนาทะเบียนบ้าน ใบ ปพ.1/ใบรับรองผลการเรียน ใบรับรองแพทย์ และเอกสารอื่นที่วิทยาลัยกำหนด</>,
            ]}
          />

          <LegalSubHeading>2.2 ข้อมูลจากนักศึกษาและ Student Portal</LegalSubHeading>
          <LegalList
            items={[
              'ข้อมูลทะเบียนนักศึกษา รหัสนักศึกษา ชั้นปี/สาขาวิชา สถานะนักศึกษา',
              'ข้อมูลบัญชีผู้ใช้ รหัสผ่านที่จัดเก็บในรูปแบบแฮช ข้อมูลการเข้าสู่ระบบและเซสชันการใช้งาน',
              'ข้อมูลทางการศึกษา เช่น ตารางเรียน เวลาเรียน/การเช็คชื่อ ผลการเรียน และเอกสารประกอบการศึกษา',
              'ข้อมูลโปรไฟล์และรูปโปรไฟล์ที่นักศึกษาอัปโหลดหรือแก้ไขผ่านระบบ (ถ้ามี)',
            ]}
          />

          <LegalSubHeading>2.3 ข้อมูลจากอาจารย์ บุคลากร และผู้ดูแลระบบ</LegalSubHeading>
          <LegalList
            items={[
              'ข้อมูลบัญชีผู้ใช้และข้อมูลยืนยันตัวตนสำหรับเข้าสู่ระบบ',
              'ข้อมูลโปรไฟล์ เช่น ชื่อ ตำแหน่ง หน่วยงาน รูปถ่าย และข้อมูลการติดต่อ',
              'ข้อมูลที่เกิดจากการใช้งานระบบจัดการ เช่น การบันทึกข่าวสาร ข้อมูลการเช็คชื่อ การจัดการผลการเรียน ตารางเรียน กิจกรรม เอกสาร และบันทึกการใช้งานที่เกี่ยวข้อง',
            ]}
          />

          <LegalSubHeading>2.4 ข้อมูลที่เก็บรวบรวมโดยอัตโนมัติเมื่อใช้งานเว็บไซต์</LegalSubHeading>
          <LegalList
            items={[
              'ข้อมูลทางเทคนิคที่อุปกรณ์หรือเบราว์เซอร์ส่งมายังเซิร์ฟเวอร์ เช่น ที่อยู่ไอพี ประเภทอุปกรณ์/เบราว์เซอร์ เวลาที่เข้าใช้งาน และข้อมูลความปลอดภัยของระบบ ตามที่ผู้ให้บริการ hosting และฐานข้อมูลบันทึกไว้',
              'ข้อมูลที่เก็บไว้ในหน่วยความจำของเบราว์เซอร์ (Local Storage) เพื่อการทำงานของเว็บไซต์ ตามข้อ 6',
            ]}
          />
        </LegalSection>

        <LegalSection number="3" title="แหล่งที่มาของข้อมูลส่วนบุคคล">
          <LegalParagraph>
            3.1 ข้อมูลที่เจ้าของข้อมูลให้โดยตรงผ่านแบบฟอร์ม การสมัครเรียน การเข้าสู่ระบบ หรือการติดต่อวิทยาลัย
          </LegalParagraph>
          <LegalParagraph>
            3.2 ข้อมูลที่ผู้ปกครองหรือผู้แทนโดยชอบธรรมให้แทนผู้สมัครที่ยังไม่บรรลุนิติภาวะ{' '}
            <PendingFlag>ต้องยืนยันแนวปฏิบัติ</PendingFlag>
          </LegalParagraph>
          <LegalParagraph>
            3.3 ข้อมูลที่วิทยาลัยออกหรือจัดทำขึ้นระหว่างการศึกษา เช่น รหัสนักศึกษา ผลการเรียน และข้อมูลการเข้าเรียน
          </LegalParagraph>
          <LegalParagraph>
            3.4 ข้อมูลที่ได้รับจากบริการของบุคคลที่สามเมื่อผู้ใช้เปิดใช้งานฟีเจอร์ฝังตัว เช่น Facebook, YouTube,
            Google Maps และ Google Fonts (เฉพาะข้อมูลทางเทคนิคที่เกิดจากการเรียกใช้บริการนั้น)
          </LegalParagraph>
          <LegalParagraph>
            3.5 ข้อมูลที่วิทยาลัยอาจได้รับจากหน่วยงานหรือสถานศึกษาอื่นตามความจำเป็นในการตรวจสอบคุณสมบัติผู้สมัคร{' '}
            <PendingFlag>ต้องยืนยัน</PendingFlag>
          </LegalParagraph>
        </LegalSection>

        <LegalSection number="4" title="วัตถุประสงค์และฐานทางกฎหมายในการใช้ข้อมูล">
          <div className={tableWrapClass}>
            <table className={tableClass}>
              <thead>
                <tr>
                  <th className={thClass}>วัตถุประสงค์</th>
                  <th className={thClass}>ตัวอย่างข้อมูลที่ใช้</th>
                  <th className={thClass}>ฐานทางกฎหมายตาม PDPA (ร่าง)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={tdClass}>รับสมัคร ตรวจสอบคุณสมบัติ และพิจารณารับเข้าเรียน</td>
                  <td className={tdClass}>ข้อมูลส่วนตัว ข้อมูลการศึกษา เอกสารประกอบ ข้อมูลผู้ปกครอง</td>
                  <td className={tdClass}>
                    ความยินยอม / การดำเนินการตามคำขอของผู้สมัครก่อนเข้าทำสัญญา{' '}
                    <PendingFlag>ฝ่ายกฎหมายยืนยัน</PendingFlag>
                  </td>
                </tr>
                <tr>
                  <td className={tdClass}>ติดต่อสื่อสารเกี่ยวกับการสมัครเรียนและการศึกษา</td>
                  <td className={tdClass}>ชื่อ เบอร์โทร อีเมล ไอดีไลน์/ Facebook (ถ้ามี)</td>
                  <td className={tdClass}>ความยินยอม / ความจำเป็นเพื่อการดำเนินการตามสัญญาหรือคำขอ</td>
                </tr>
                <tr>
                  <td className={tdClass}>จัดทำทะเบียนนักศึกษาและบริหารการศึกษา</td>
                  <td className={tdClass}>ข้อมูลทะเบียน รหัสนักศึกษา ผลการเรียน ตารางเรียน เวลาเรียน เอกสาร</td>
                  <td className={tdClass}>
                    การปฏิบัติตามกฎหมาย/ระเบียบการศึกษา และความจำเป็นตามวัตถุประสงค์ของวิทยาลัย{' '}
                    <PendingFlag>ฝ่ายกฎหมายยืนยัน</PendingFlag>
                  </td>
                </tr>
                <tr>
                  <td className={tdClass}>ดูแลข้อมูลสุขภาพและสวัสดิภาพนักศึกษา</td>
                  <td className={tdClass}>โรคประจำตัว ประวัติการแพ้ ใบรับรองแพทย์</td>
                  <td className={tdClass}>
                    <strong>ความยินยอมโดยชัดแจ้ง</strong> สำหรับข้อมูลอ่อนไหว
                    หรือฐานทางกฎหมายอื่นตามที่กฎหมายกำหนด
                  </td>
                </tr>
                <tr>
                  <td className={tdClass}>บริหารจัดการบัญชีผู้ใช้และความปลอดภัยของระบบ</td>
                  <td className={tdClass}>ข้อมูลบัญชี รหัสผ่านแบบแฮช บันทึกการเข้าสู่ระบบ</td>
                  <td className={tdClass}>ความจำเป็นเพื่อความมั่นคงปลอดภัยของระบบและป้องกันการทุจริต</td>
                </tr>
                <tr>
                  <td className={tdClass}>เผยแพร่ข่าวสาร ประชาสัมพันธ์ และข้อมูลวิทยาลัย</td>
                  <td className={tdClass}>เนื้อหา ข่าว ภาพกิจกรรม ข้อมูลบุคลากร (ไม่ใช่ข้อมูลส่วนบุคคลของผู้สมัคร)</td>
                  <td className={tdClass}>ภารกิจของวิทยาลัย / ความยินยอม (กรณีมีข้อมูลบุคคลภายนอก)</td>
                </tr>
                <tr>
                  <td className={tdClass}>ปฏิบัติตามกฎหมาย ระเบียบ หรือคำสั่งของหน่วยงานที่เกี่ยวข้อง</td>
                  <td className={tdClass}>ข้อมูลที่กฎหมายกำหนด</td>
                  <td className={tdClass}>การปฏิบัติตามกฎหมาย</td>
                </tr>
                <tr>
                  <td className={tdClass}>จัดทำสถิติ/รายงานภายในโดยไม่ระบุตัวตน (ถ้ามี)</td>
                  <td className={tdClass}>ข้อมูลรวม/ข้อมูลนิรนาม</td>
                  <td className={tdClass}>
                    อยู่ระหว่างตรวจสอบว่ามีการดำเนินการจริงหรือไม่{' '}
                    <PendingFlag>ต้องยืนยัน</PendingFlag>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </LegalSection>

        <LegalSection number="5" title="การเปิดเผยและโอนข้อมูลส่วนบุคคล">
          <LegalParagraph>
            5.1 วิทยาลัยเปิดเผยหรือให้เข้าถึงข้อมูลส่วนบุคคลเท่าที่จำเป็นแก่:
          </LegalParagraph>
          <LegalList
            items={[
              'ผู้บริหาร อาจารย์ บุคลากร และเจ้าหน้าที่วิทยาลัยที่เกี่ยวข้องกับการรับสมัคร การทะเบียน และการจัดการศึกษา ตามสิทธิ์และหน้าที่ของตน',
              <>
                ผู้ให้บริการระบบสารสนเทศและโครงสร้างพื้นฐานที่วิทยาลัยใช้ ได้แก่{' '}
                <strong>Supabase</strong> (ฐานข้อมูล การยืนยันตัวตน และพื้นที่จัดเก็บไฟล์),{' '}
                <strong>GitHub Pages</strong> (โฮสติ้งเว็บไซต์),{' '}
                <strong>Google Fonts / cdnjs (Cloudflare)</strong> และบริการของ{' '}
                <strong>Meta/Facebook, YouTube, Google Maps, Google Drive/Calendar</strong>{' '}
                ในส่วนที่ผู้ใช้เปิดใช้งานหรือเว็บไซต์เรียกใช้
              </>,
              'หน่วยงานราชการ ศาล หรือบุคคลอื่นตามที่กฎหมายกำหนด หรือเมื่อได้รับความยินยอมจากเจ้าของข้อมูล',
            ]}
          />
          <LegalParagraph>
            5.2 วิทยาลัยไม่มีนโยบายขายข้อมูลส่วนบุคคลให้แก่บุคคลหรือบริษัทอื่นเพื่อการตลาด{' '}
            <PendingFlag>ต้องยืนยัน</PendingFlag>
          </LegalParagraph>
          <LegalParagraph>
            5.3 การใช้บริการของผู้ให้บริการภายนอกอาจมีการโอนหรือประมวลผลข้อมูลไปยังต่างประเทศ
            ตามนโยบายและภูมิภาคเซิร์ฟเวอร์ของผู้ให้บริการแต่ละราย
            ซึ่งวิทยาลัยต้องตรวจสอบฐานการโอนข้อมูลและมาตรการคุ้มครองตาม PDPA ก่อนประกาศนโยบาย{' '}
            <PendingFlag>ต้องยืนยัน</PendingFlag>
          </LegalParagraph>
        </LegalSection>

        <LegalSection number="6" title="คุกกี้และเทคโนโลยีในเบราว์เซอร์ (Local Storage)">
          <LegalParagraph>
            6.1 เว็บไซต์ใช้ Local Storage ของเบราว์เซอร์เพื่อการทำงานของระบบและจดจำการตั้งค่าของผู้ใช้
            โดยไม่ใช้เพื่อการโฆษณาของวิทยาลัยเอง ณ วันที่จัดทำร่างนี้ ตัวอย่างข้อมูลที่เก็บ ได้แก่:
          </LegalParagraph>
          <LegalList
            items={[
              <><strong>การตั้งค่าและประสบการณ์ใช้งาน:</strong> ธีม (โหมดมืด/สว่าง) ภาษา การปิดประกาศต้อนรับ การย่อ/ขยายเมนูด้านข้าง และสถานะแบนเนอร์แจ้งเตือน</>,
              <><strong>การยืนยันตัวตนและเซสชัน:</strong> โทเค็นเซสชันการเข้าสู่ระบบนักศึกษา/อาจารย์ (<code className={codeClass}>pbac_student_session</code>, <code className={codeClass}>pbac_teacher_session</code>) และข้อมูลโปรไฟล์ที่แคชไว้ (<code className={codeClass}>pbac_student_profile_*</code>, <code className={codeClass}>pbac_teacher_profile_*</code>) โดยระบบกำหนดอายุเซสชันนักศึกษาประมาณ 30 วัน</>,
              <><strong>ข้อมูลเนื้อหาเว็บที่แคชไว้เพื่อลดการโหลดซ้ำ:</strong> ปฏิทินการศึกษา กิจกรรม เอกสาร กำหนดการเรียน ข้อมูลคณะกรรมการ/อาจารย์ตัวอย่าง และสไลด์หน้าแรก</>,
              <><strong>สถานะการทำงานของระบบ:</strong> สถานะการเชื่อมต่อ Supabase และการปิดแจ้งเตือนชั่วคราว</>,
            ]}
          />
          <LegalParagraph>
            6.2 ผู้ใช้สามารถล้างข้อมูลเว็บไซต์ (Clear site data / Local Storage) ผ่านเบราว์เซอร์ได้
            แต่การล้างข้อมูลอาจทำให้ต้องเข้าสู่ระบบใหม่หรือการตั้งค่าบางอย่างรีเซ็ต
          </LegalParagraph>
          <LegalParagraph>
            6.3 สื่อฝังตัวและบริการภายนอก (Facebook Page/โพสต์, YouTube, Google Maps, Google Drive/Calendar,
            Messenger) อาจมีการตั้งคุกกี้หรือเก็บข้อมูลการใช้งานตามนโยบายของบุคคลที่สามนั้น ๆ
            วิทยาลัยไม่สามารถควบคุมคุกกี้ของบุคคลที่สามได้ ผู้ใช้ควรศึกษานโยบายความเป็นส่วนตัวของผู้ให้บริการนั้น ๆ
          </LegalParagraph>
          <LegalParagraph>
            6.4 ณ วันที่จัดทำร่างนี้ จากการตรวจสอบซอร์สโค้ดไม่พบเครื่องมือวิเคราะห์การใช้งาน (Analytics)
            หรือโฆษณาของบุคคลที่สามที่วิทยาลัยติดตั้งเพิ่มเอง แต่หากมีการเพิ่มในอนาคต
            วิทยาลัยจะปรับปรุงนโยบายและขอความยินยอมตามที่กฎหมายกำหนด{' '}
            <PendingFlag>ต้องยืนยัน</PendingFlag>
          </LegalParagraph>
        </LegalSection>

        <LegalSection number="7" title="ระยะเวลาการเก็บรักษาข้อมูล">
          <div className={tableWrapClass}>
            <table className={tableClass}>
              <thead>
                <tr>
                  <th className={thClass}>ประเภทข้อมูล</th>
                  <th className={thClass}>ระยะเวลาเก็บรักษา (ร่าง)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={tdClass}>ใบสมัครและเอกสารประกอบของผู้สมัคร</td>
                  <td className={tdClass}>
                    ตลอดระยะเวลาการพิจารณารับสมัคร และตามระยะเวลาที่วิทยาลัยกำหนดสำหรับผู้ไม่ได้รับการคัดเลือก{' '}
                    <PendingFlag>ต้องยืนยัน</PendingFlag>
                  </td>
                </tr>
                <tr>
                  <td className={tdClass}>ข้อมูลทะเบียนนักศึกษา ผลการเรียน เวลาเรียน และเอกสารการศึกษา</td>
                  <td className={tdClass}>
                    ตลอดระยะเวลาที่ศึกษาอยู่ และอีก <strong>5 ปี</strong> หลังจบการศึกษา
                    ตามที่ระบุในประกาศเดิมของวิทยาลัย (อ้างอิงระเบียบของกระทรวงศึกษาธิการ){' '}
                    <PendingFlag>ต้องยืนยันกับระเบียบฉบับจริง</PendingFlag>
                  </td>
                </tr>
                <tr>
                  <td className={tdClass}>ข้อมูลบัญชีอาจารย์/บุคลากร</td>
                  <td className={tdClass}>
                    ตลอดระยะเวลาการปฏิบัติงาน และตามระยะเวลาที่วิทยาลัยหรือกฎหมายกำหนด{' '}
                    <PendingFlag>ต้องยืนยัน</PendingFlag>
                  </td>
                </tr>
                <tr>
                  <td className={tdClass}>ข้อมูลเซสชันการเข้าสู่ระบบ</td>
                  <td className={tdClass}>
                    จนถึงวันหมดอายุเซสชัน (ประมาณ 30 วันสำหรับนักศึกษา) หรือจนกว่าจะออกจากระบบ/ถูกเพิกถอน{' '}
                    <PendingFlag>ต้องยืนยัน</PendingFlag>
                  </td>
                </tr>
                <tr>
                  <td className={tdClass}>ข้อมูลใน Local Storage</td>
                  <td className={tdClass}>จนกว่าผู้ใช้ล้างข้อมูลในเบราว์เซอร์ หรือระบบลบออกเมื่อไม่จำเป็น</td>
                </tr>
                <tr>
                  <td className={tdClass}>ข้อมูลในบันทึกระบบ/ความปลอดภัย</td>
                  <td className={tdClass}>
                    ตามระยะเวลาที่วิทยาลัยและผู้ให้บริการกำหนด <PendingFlag>ต้องยืนยัน</PendingFlag>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <LegalParagraph>
            เมื่อครบกำหนด วิทยาลัยจะลบ ทำลาย หรือทำให้ข้อมูลไม่สามารถระบุตัวบุคคลได้ตามสมควร
            เว้นแต่มีเหตุให้เก็บรักษาต่อตามกฎหมาย
          </LegalParagraph>
        </LegalSection>

        <LegalSection number="8" title="มาตรการรักษาความมั่นคงปลอดภัย">
          <LegalParagraph>8.1 วิทยาลัยใช้มาตรการทางเทคนิคและเชิงองค์กรตามสมควร เช่น:</LegalParagraph>
          <LegalList
            items={[
              'กำหนดสิทธิ์การเข้าถึงตามบทบาท (Role-based Access Control) สำหรับนักศึกษา อาจารย์ และผู้ดูแลระบบ',
              'จำกัดการเข้าถึงข้อมูลใบสมัครและข้อมูลนักศึกษาไม่ให้ผู้ใช้ทั่วไปเข้าถึงผ่านฐานข้อมูลโดยตรง',
              <>จัดเก็บเอกสารการสมัครเรียนในพื้นที่จัดเก็บแบบไม่เปิดสาธารณะ (<code className={codeClass}>application-documents</code>) และให้เจ้าหน้าที่เข้าถึงตามสิทธิ์ผ่าน signed URL ชั่วคราว</>,
              'จัดเก็บรหัสผ่านในรูปแบบแฮช (bcrypt สำหรับรหัสผ่านที่ตั้งใหม่) แยกข้อมูลยืนยันตัวตนออกจากข้อมูลทั่วไป และบังคับเปลี่ยนรหัสผ่านสำหรับบัญชีที่วิทยาลัยสร้างให้',
              'มีมาตรการระงับบัญชีและการออกจากระบบเมื่อพบความเสี่ยงด้านความปลอดภัย',
            ]}
          />
          <LegalParagraph>
            8.2 แม้วิทยาลัยจะใช้มาตรการที่เหมาะสม แต่ไม่มีระบบใดปลอดภัยได้ 100%
            ผู้ใช้มีหน้าที่รักษาความลับของรหัสผ่านและแจ้งวิทยาลัยทันทีหากพบการใช้งานผิดปกติ
          </LegalParagraph>
          <div className="rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs sm:text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
            <p className="font-extrabold mb-1">
              8.3 ประเด็นที่ต้องตรวจสอบทางเทคนิคก่อนประกาศนโยบาย
            </p>
            <p>
              ระบบมีการอัปโหลดรูปโปรไฟล์ของนักศึกษาไปยัง bucket{' '}
              <code className={codeClass}>applications</code> ซึ่งเป็น bucket สาธารณะ
              (ต่างจากเอกสารการสมัครที่อยู่ใน <code className={codeClass}>application-documents</code>)
              และมีการเก็บโทเค็นเซสชันไว้ใน Local Storage วิทยาลัยควรพิจารณาจำกัดสิทธิ์รูปโปรไฟล์และประเมินความเสี่ยงของโทเค็นก่อนประกาศ{' '}
              <PendingFlag>ต้องยืนยัน/แก้ไข</PendingFlag>
            </p>
          </div>
        </LegalSection>

        <LegalSection number="9" title="สิทธิของเจ้าของข้อมูลส่วนบุคคล">
          <LegalParagraph>
            ภายใต้ PDPA เจ้าของข้อมูลมีสิทธิ์ดังต่อไปนี้ (ภายใต้เงื่อนไขและข้อยกเว้นตามกฎหมาย):
          </LegalParagraph>
          <LegalList
            items={[
              'ขอเข้าถึงและขอรับสำเนาข้อมูลส่วนบุคคลของตน',
              'ขอให้แก้ไขข้อมูลให้ถูกต้อง เป็นปัจจุบัน และไม่ทำให้เข้าใจผิด',
              'ขอให้ลบหรือทำลายข้อมูล หรือทำให้ข้อมูลไม่สามารถระบุตัวบุคคลได้',
              'ขอให้ระงับการใช้ข้อมูล',
              'คัดค้านการเก็บรวบรวม ใช้ หรือเปิดเผยข้อมูล',
              'ถอนความยินยอมเมื่อใดก็ได้ (โดยไม่กระทบถึงการประมวลผลก่อนถอน)',
              'ร้องเรียนต่อสำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) หากเห็นว่าการดำเนินการไม่เป็นไปตามกฎหมาย',
            ]}
          />
          <LegalParagraph>
            9.1 การใช้สิทธิ์สามารถทำได้โดยติดต่อวิทยาลัยตามข้อ 12 วิทยาลัยอาจขอให้ยืนยันตัวตนก่อนดำเนินการ
            และจะดำเนินการภายในระยะเวลาที่กฎหมายกำหนด
          </LegalParagraph>
          <LegalParagraph>
            9.2 ในกรณีผู้เยาว์ ผู้ปกครองหรือผู้แทนโดยชอบธรรมอาจใช้สิทธิ์แทนได้ตามที่กฎหมายกำหนด{' '}
            <PendingFlag>ต้องยืนยัน</PendingFlag>
          </LegalParagraph>
        </LegalSection>

        <LegalSection number="10" title="การตัดสินใจโดยอัตโนมัติ">
          <LegalParagraph>
            10.1 ณ วันที่จัดทำร่างนี้ ระบบไม่ได้ใช้การตัดสินใจโดยอัตโนมัติที่มีผลทางกฎหมายหรือผลกระทบสำคัญต่อเจ้าของข้อมูลโดยไม่มีการตรวจสอบจากเจ้าหน้าที่
            ข้อมูลการสมัครจะได้รับการตรวจสอบโดยเจ้าหน้าที่ของวิทยาลัย{' '}
            <PendingFlag>ต้องยืนยัน</PendingFlag>
          </LegalParagraph>
        </LegalSection>

        <LegalSection number="11" title="การแก้ไขนโยบาย">
          <LegalParagraph>
            11.1 วิทยาลัยอาจปรับปรุงนโยบายนี้เป็นครั้งคราว โดยจะเผยแพร่ฉบับปรับปรุงบนเว็บไซต์และระบุวันที่มีผลบังคับใช้
          </LegalParagraph>
          <LegalParagraph>
            11.2 หากการแก้ไขกระทบสิทธิ์ของผู้ใช้อย่างมีนัยสำคัญ วิทยาลัยจะแจ้งให้ทราบผ่านช่องทางที่เหมาะสมตามกฎหมาย
          </LegalParagraph>
        </LegalSection>

        <LegalSection number="12" title="ช่องทางติดต่อ">
          <LegalParagraph>
            หากมีข้อสงสัย ต้องการใช้สิทธิ์ หรือต้องการร้องเรียนเกี่ยวกับข้อมูลส่วนบุคคล ติดต่อ:
          </LegalParagraph>
          <LegalList
            items={[
              'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต',
              'ที่อยู่: บ้านหนองหญ้าปล้อง อำเภอภูเวียง จังหวัดขอนแก่น 40150',
              <>โทรศัพท์: <PendingFlag>ต้องยืนยัน: 089-552-6658 (Footer) หรือ 089-4204315 (หน้าต่าง PDPA เดิม)</PendingFlag></>,
              <>อีเมล: <PendingFlag>ต้องยืนยัน: pbac.college@gmail.com (Footer) หรือ p.bac.2024@gmail.com (หน้าต่าง PDPA เดิม)</PendingFlag></>,
              <>เจ้าหน้าที่คุ้มครองข้อมูลส่วนบุคคล (DPO) / ผู้รับผิดชอบเรื่องข้อมูลส่วนบุคคล: <PendingFlag>ต้องยืนยันชื่อและช่องทางติดต่อ</PendingFlag></>,
            ]}
          />
        </LegalSection>

        <LegalSection number="13" title="รายการที่ต้องตรวจสอบและอนุมัติก่อนเผยแพร่">
          <LegalChecklist
            items={[
              'ยืนยันชื่อผู้ควบคุมข้อมูลส่วนบุคคล ที่อยู่ และช่องทางติดต่อทางการ (ให้ตรงกันทั้ง Footer และหน้าต่าง PDPA)',
              'แต่งตั้ง/ยืนยันเจ้าหน้าที่คุ้มครองข้อมูลส่วนบุคคล (DPO) หรือผู้รับผิดชอบ และช่องทางติดต่อ',
              'ตรวจสอบฐานทางกฎหมายในตารางข้อ 4 กับฝ่ายกฎหมาย โดยเฉพาะข้อมูลสุขภาพและข้อมูลผู้เยาว์',
              'ยืนยันระยะเวลาเก็บรักษาข้อมูลผู้สมัครที่ไม่ผ่านการคัดเลือก และข้อมูลบุคลากร',
              'ยืนยันว่ามีการขอความยินยอมโดยชัดแจ้งสำหรับข้อมูลอ่อนไหวและผู้เยาว์หรือไม่',
              'ตรวจสอบการโอนข้อมูลไปยังผู้ให้บริการต่างประเทศ (Supabase, GitHub, Google, Meta) และมาตรการคุ้มครอง',
              'ตรวจสอบ/แก้ไขพื้นที่เก็บรูปโปรไฟล์นักศึกษาและความเสี่ยงของโทเค็นเซสชันใน Local Storage',
              'ตรวจสอบว่ามี Analytics/คุกกี้เพิ่มเติมในอนาคตหรือไม่',
              'กำหนดขั้นตอนรับคำขอใช้สิทธิ์ การยืนยันตัวตน และกรอบเวลาตอบกลับ',
              <>ประสานงานให้เนื้อหาในหน้าต่าง PDPA ของหน้า <code className={codeClass}>/register</code> ตรงกับนโยบายฉบับทางการ</>,
              'อนุมัติจากผู้บริหารวิทยาลัยก่อนเผยแพร่บนหน้าเว็บไซต์จริง',
            ]}
          />
        </LegalSection>
      </div>
    </LegalDraftLayout>
  );
};

export default PrivacyPolicyPage;
