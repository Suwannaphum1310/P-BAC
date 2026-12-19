/**
 * Official Document Generators for P-BAC Document & Student Handbook Download Center
 * Supports:
 * 1. Printable / Save-as-PDF A4 Official Form (TH Sarabun New font, government/college layout)
 * 2. Word Document Export (.doc) compatible with Microsoft Word & Google Docs
 * 3. In-App Complete Document Interactive Preview
 */

import {
  DOCUMENT_FONT_FAMILY,
  PRINT_ICON_FONT_EXCLUDE_SELECTOR,
  getDocumentFontFaceCss,
  openPrintableHtmlWindow,
} from './documentFont';
import { withBase } from './basePath';

const LOGO_SRC = withBase('/logo.png');

export interface DocumentDefinition {
  id: string;
  titleTh: string;
  titleEn: string;
  category: 'handbook' | 'forms' | 'calendar' | 'curriculum';
  code: string;
  updatedDate: string;
  generateHtml: () => string;
}

/**
 * 1. แบบฟอร์มใบสมัครเรียน ปวช. และ ปวส. (อ้างอิงจากระบบสมัครเรียนจริงของวิทยาลัย P-BAC 100%)
 */
export const getAdmissionFormHtml = (): string => {
  return `
  <div class="doc-page">
    <div class="doc-header">
      <div style="display: flex; justify-content: space-between; align-items: flex-start;">
        <div style="display: flex; gap: 15px; align-items: center;">
          <img src="${LOGO_SRC}" style="width: 75px; height: 75px; object-fit: contain;" alt="P-BAC Logo" onerror="this.style.display='none'" />
          <div>
            <div style="font-size: 16pt; font-weight: bold; color: #8b0000; line-height: 1.2;">วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)</div>
            <div style="font-size: 10pt; color: #444; margin-top: 2px;">PHUWIANG BUNDIT TECHNOLOGICAL COLLEGE</div>
            <div style="font-size: 9pt; color: #666;">อำเภอภูเวียง จังหวัดขอนแก่น 40150 • โทรศัพท์: 043-291-555, 089-420-4315</div>
          </div>
        </div>
        <div style="border: 1px dashed #666; width: 105px; height: 130px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; font-size: 8.5pt; color: #555; background: #fafafa; padding: 4px;">
          <span>ติดรูปถ่ายผู้สมัคร</span>
          <span style="font-size: 7.5pt; color: #888; margin-top: 4px;">ขนาด 1 - 1.5 นิ้ว</span>
          <span style="font-size: 7pt; color: #999;">(ถ่ายไม่เกิน 6 เดือน)</span>
        </div>
      </div>

      <div style="text-align: center; margin-top: 10px; padding: 6px 0; border-top: 2px solid #8b0000; border-bottom: 1px solid #ddd;">
        <div style="font-size: 13pt; font-weight: bold; color: #111;">ใบสมัครเข้าศึกษาต่อ ประจำปีการศึกษา 2569</div>
        <div style="font-size: 9.5pt; color: #555;">ระดับประกาศนียบัตรวิชาชีพ (ปวช.) และ ประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.) • สำหรับพิมพ์ยื่นด้วยตนเอง</div>
      </div>
    </div>

    <div style="font-size: 9pt; text-align: right; margin: 4px 0; color: #666;">
      เลขที่ใบสมัคร: ............................................ วันที่สมัคร: .......... / .................... / 2569
    </div>

    <!-- ส่วนที่ 1: สาขาวิชา -->
    <div class="doc-section">
      <div class="section-title">ส่วนที่ 1: ระดับการศึกษาและสาขาวิชาที่ประสงค์สมัครเข้าศึกษา (ทำเครื่องหมาย ✓ ในช่อง [ ])</div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 6px; font-size: 9.5pt;">
        <div>
          <strong>ระดับการศึกษาที่สมัคร:</strong><br />
          <span class="chk">[ ]</span> ปวช. 1 (รับผู้จบ ม.3 หรือเทียบเท่า)<br />
          <span class="chk">[ ]</span> ปวช. 2 - 3 (เทียบโอนผลการเรียน)<br />
          <span class="chk">[ ]</span> ปวส. 1 (รับผู้จบ ปวช. / ม.6 / กศน.)<br />
          <span class="chk">[ ]</span> ปวส. 2 (เทียบโอนผลการเรียน)
        </div>
        <div>
          <strong>สาขาวิชาที่เลือกสมัคร (เลือก 1 สาขา):</strong><br />
          <span class="chk">[ ]</span> 1. สาขาวิชาช่างยนต์ (Automotive)<br />
          <span class="chk">[ ]</span> 2. สาขาวิชาช่างอิเล็กทรอนิกส์ (Electronics)<br />
          <span class="chk">[ ]</span> 3. สาขาวิชาเทคโนโลยีธุรกิจดิจิทัล (Digital Business)<br />
          <span class="chk">[ ]</span> 4. สาขาวิชาการจัดการงานบริการสถานพยาบาล (Healthcare)
        </div>
      </div>
    </div>

    <!-- ส่วนที่ 2: ข้อมูลส่วนตัว -->
    <div class="doc-section">
      <div class="section-title">ส่วนที่ 2: ประวัติส่วนตัวผู้สมัคร (กรอกข้อมูลด้วยตัวบรรจงให้ชัดเจน)</div>
      <table class="doc-table">
        <tr>
          <td colspan="2">
            คำนำหน้า: <span class="chk">[ ]</span> นาย <span class="chk">[ ]</span> นางสาว &nbsp;&nbsp;
            ชื่อ: ................................................................ นามสกุล: ................................................................
          </td>
        </tr>
        <tr>
          <td colspan="2">
            เลขประจำตัวประชาชน 13 หลัก: 
            <span class="id-box">_</span><span class="id-box">_</span><span class="id-box">_</span><span class="id-box">_</span><span class="id-box">_</span> - 
            <span class="id-box">_</span><span class="id-box">_</span><span class="id-box">_</span><span class="id-box">_</span><span class="id-box">_</span> - 
            <span class="id-box">_</span><span class="id-box">_</span> - 
            <span class="id-box">_</span>
          </td>
        </tr>
        <tr>
          <td>วัน/เดือน/ปีเกิด: .......... / .................... / พ.ศ. ................ อายุ: ............ ปี</td>
          <td>สัญชาติ: .................... เชื้อชาติ: .................... ศาสนา: .................... หมู่เลือด: ........</td>
        </tr>
        <tr>
          <td colspan="2">ที่อยู่ตามทะเบียนบ้าน: บ้านเลขที่ .............. หมู่ที่ .......... ถนน/ซอย .................................... ตำบล ....................................</td>
        </tr>
        <tr>
          <td colspan="2">อำเภอ .................................... จังหวัด .................................... รหัสไปรษณีย์ .................. เบอร์โทรศัพท์มือถือ: ....................................</td>
        </tr>
        <tr>
          <td>อีเมล (Email): ............................................................</td>
          <td>Line ID: .................................... Facebook: ....................................</td>
        </tr>
        <tr>
          <td colspan="2">โรคประจำตัว (ถ้ามี): .................................................... ประวัติการแพ้ยา/อาหาร (ถ้ามี): ....................................................</td>
        </tr>
      </table>
    </div>

    <!-- ส่วนที่ 3: ประวัติการศึกษา -->
    <div class="doc-section">
      <div class="section-title">ส่วนที่ 3: ประวัติการศึกษาเดิม</div>
      <table class="doc-table">
        <tr>
          <td>สำเร็จการศึกษาชั้นสูงสุด: <span class="chk">[ ]</span> ม.3 &nbsp; <span class="chk">[ ]</span> ม.6 &nbsp; <span class="chk">[ ]</span> ปวช. &nbsp; <span class="chk">[ ]</span> กศน. &nbsp; <span class="chk">[ ]</span> อื่นๆ ....................</td>
          <td>เกรดเฉลี่ยสะสม (GPAX): ..........................</td>
        </tr>
        <tr>
          <td colspan="2">จากโรงเรียน / สถานศึกษาเดิม: ................................................................ จังหวัด: .................................... ปี พ.ศ. ที่จบ: ................</td>
        </tr>
      </table>
    </div>

    <!-- ส่วนที่ 4: ข้อมูลผู้ปกครอง -->
    <div class="doc-section">
      <div class="section-title">ส่วนที่ 4: ข้อมูลบิดา มารดา และผู้ปกครอง</div>
      <table class="doc-table">
        <tr>
          <td>ชื่อ-สกุล บิดา: ................................................................</td>
          <td>อาชีพ: .................................... โทร: ....................................</td>
        </tr>
        <tr>
          <td>ชื่อ-สกุล มารดา: ................................................................</td>
          <td>อาชีพ: .................................... โทร: ....................................</td>
        </tr>
        <tr>
          <td>ชื่อผู้ปกครอง (กรณีไม่ใช่บิดามารดา): ....................................</td>
          <td>ความสัมพันธ์: .................... โทรฉุกเฉิน: ....................................</td>
        </tr>
      </table>
    </div>

    <!-- ส่วนที่ 5: สิทธิพิเศษและเอกสารแนบ -->
    <div class="doc-section">
      <div class="section-title">ส่วนที่ 5: ความประสงค์และเอกสารหลักฐานประกอบการสมัคร</div>
      <div style="font-size: 8.5pt; line-height: 1.5;">
        <strong>ความประสงค์ด้านทุนการศึกษา:</strong> 
        <span class="chk">[ ]</span> มีความประสงค์ขอกู้ยืมกองทุน กยศ. &nbsp;&nbsp;
        <span class="chk">[ ]</span> กู้ยืมกองทุน กรอ. &nbsp;&nbsp;
        <span class="chk">[ ]</span> ทุนส่วนตัว<br />
        <strong>เอกสารหลักฐานที่แนบ (นำมายื่นในวันสมัคร):</strong><br />
        <span class="chk">[ ]</span> 1. รูปถ่ายหน้าตรง 1 - 1.5 นิ้ว 2 รูป &nbsp;&nbsp;
        <span class="chk">[ ]</span> 2. สำเนาใบแสดงผลการเรียน (ปพ.1 หรือ รบ.) 2 ฉบับ &nbsp;&nbsp;
        <span class="chk">[ ]</span> 3. สำเนาบัตรประชาชนผู้สมัคร 2 ฉบับ<br />
        <span class="chk">[ ]</span> 4. สำเนาทะเบียนบ้านผู้สมัคร 2 ฉบับ &nbsp;&nbsp;
        <span class="chk">[ ]</span> 5. สำเนาบัตรประชาชนบิดา/มารดา/ผู้ปกครอง อย่างละ 1 ฉบับ
      </div>
    </div>

    <!-- ลายมือชื่อ -->
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-top: 10px; font-size: 8.5pt;">
      <div style="border: 1px solid #ccc; padding: 8px; text-align: center; border-radius: 4px;">
        <div>ข้าพเจ้าขอรับรองว่าข้อความทั้งหมดเป็นความจริงทุกประการ</div>
        <div style="margin-top: 25px;">ลงชื่อ ................................................................. ผู้สมัคร</div>
        <div style="margin-top: 4px;">( ................................................................. )</div>
        <div style="margin-top: 2px;">วันที่ ........ / .................... / 2569</div>
      </div>
      <div style="border: 1px solid #ccc; padding: 8px; text-align: center; border-radius: 4px; background: #fafafa;">
        <div><strong>สำหรับเจ้าหน้าที่รับสมัคร P-BAC</strong></div>
        <div style="text-align: left; margin: 4px 0 15px 10px; font-size: 8pt;">
          ผลการตรวจเอกสาร: <span class="chk">[ ]</span> ครบถ้วนสมบูรณ์ &nbsp; <span class="chk">[ ]</span> ยังค้างเอกสาร ............
        </div>
        <div>ลงชื่อ ................................................................. ผู้รับสมัคร</div>
        <div style="margin-top: 4px;">( ................................................................. ) เจ้าหน้าที่งานรับสมัคร</div>
      </div>
    </div>
  </div>
  `;
};

/**
 * 2. คู่มือนักศึกษาใหม่ ประจำปีการศึกษา 2569 (ฉบับสมบูรณ์)
 */
export const getStudentHandbookHtml = (): string => {
  return `
  <div class="doc-page">
    <div style="text-align: center; border-bottom: 2px solid #8b0000; padding-bottom: 12px; margin-bottom: 15px;">
      <img src="${LOGO_SRC}" style="width: 70px; height: 70px; object-fit: contain; margin-bottom: 6px;" alt="P-BAC Logo" onerror="this.style.display='none'" />
      <div style="font-size: 16pt; font-weight: bold; color: #8b0000;">วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)</div>
      <div style="font-size: 13pt; font-weight: bold; color: #111; margin-top: 2px;">คู่มือนักเรียน-นักศึกษาใหม่ ประจำปีการศึกษา 2569</div>
      <div style="font-size: 9.5pt; color: #666;">รหัสคู่มือวิชาการ: PBAC-HB-2569 • งานทะเบียนและวิชาการ</div>
    </div>

    <div class="doc-section">
      <div class="section-title">บทที่ 1: ปรัชญา วิสัยทัศน์ และเอกลักษณ์วิทยาลัย</div>
      <p style="font-size: 9.5pt; line-height: 1.6; color: #333;">
        <strong>ปรัชญา:</strong> "ทักษะเด่น เน้นคุณธรรม นำเทคโนโลยี สู่สังคมมืออาชีพ"<br />
        <strong>วิสัยทัศน์:</strong> มุ่งมั่นเป็นสถาบันการศึกษาวิชาชีพชั้นนำแห่งภาคตะวันออกเฉียงเหนือ ที่ผลิตบุคลากรที่มีความเชี่ยวชาญด้านยานยนต์ อิเล็กทรอนิกส์ ดิจิทัล และการบริการทางการแพทย์ ด้วยมาตรฐานสากลและจิตสำนึกรับผิดชอบต่อสังคม
      </p>
    </div>

    <div class="doc-section">
      <div class="section-title">บทที่ 2: ระเบียบการแต่งกายและเครื่องแบบประจำสาขาวิชา</div>
      <table class="doc-table" style="font-size: 9pt;">
        <thead>
          <tr style="background: #f4f4f4;">
            <th style="width: 25%;">ระดับ / สาขาวิชา</th>
            <th style="width: 35%;">เครื่องแบบนักเรียน/นักศึกษาชาย</th>
            <th style="width: 40%;">เครื่องแบบนักเรียน/นักศึกษาหญิง</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>ปวช. ทุกสาขา</strong></td>
            <td>เสื้อเชิ้ตขาวคอปก กางเกงสแล็กสีกรมท่า/ดำ เข็มขัดวิทยาลัย รองเท้าหนังหรือผ้าใบสุภาพสีดำ</td>
            <td>เสื้อเชิ้ตขาวแขนสั้น ติดเข็มวิทยาลัย กระโปรงทรงเอสีกรมท่า/ดำ ยาวคลุมเข่า รองเท้าคัตชูสีดำ</td>
          </tr>
          <tr>
            <td><strong>ปวส. ทุกสาขา</strong></td>
            <td>เสื้อเชิ้ตขาวผูกเนกไทสถาบัน กางเกงสแล็กสีดำ เข็มขัดตราสัญลักษณ์ P-BAC รองเท้าคัตชูหนังสีดำ</td>
            <td>เสื้อเชิ้ตขาวติดกระดุมตราสถาบัน กระโปรงทรงสุภาพสีกรมท่า/ดำ รองเท้าคัตชูหนังสีดำเรียบร้อย</td>
          </tr>
          <tr>
            <td><strong>ช็อปปฏิบัติการ (ช่างยนต์/อิเล็กฯ)</strong></td>
            <td colspan="2">เสื้อช็อปปฏิบัติการประจำสาขาวิชา กางเกงขายาว รองเท้าหัวเหล็กเพื่อความปลอดภัยในการปฏิบัติงานในโรงประลอง</td>
          </tr>
          <tr>
            <td><strong>สาขาบริการสถานพยาบาล</strong></td>
            <td colspan="2">เสื้อกาวน์ปฏิบัติการสีขาว ปักตราวิทยาลัยและชื่อ-สกุล พร้อมป้ายประจำตัว สำหรับฝึกปฏิบัติการและออกฝึกงานโรงพยาบาล</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="doc-section">
      <div class="section-title">บทที่ 3: เกณฑ์งานทะเบียนและวิชาการ (การวัดผลและการจบการศึกษา)</div>
      <div style="font-size: 9pt; line-height: 1.6; color: #333;">
        1. <strong>เกณฑ์เวลาเรียน:</strong> นักศึกษาต้องมีเวลาเรียนไม่น้อยกว่าร้อยละ 80 (80%) ของเวลาเรียนทั้งหมดในรายวิชานั้นๆ จึงจะมีสิทธิ์เข้าสอบปลายภาค (หากขาดเรียนเกิน 20% จะได้รับเกรด ม.ส. / ไม่มีสิทธิ์สอบ)<br />
        2. <strong>เกณฑ์ระดับคะแนน:</strong> เกรด 4 (80-100 ดีเยี่ยม), เกรด 3.5 (75-79 ดีมาก), เกรด 3 (70-74 ดี), เกรด 2.5 (65-69 ค่อนข้างดี), เกรด 2 (60-64 ปานกลาง), เกรด 1.5 (55-59 พอใช้), เกรด 1 (50-54 ผ่านเกณฑ์ขั้นต่ำ), เกรด 0 (ต่ำกว่า 50 ไม่ผ่าน)<br />
        3. <strong>เกณฑ์การสำเร็จการศึกษา:</strong> ต้องผ่านเกณฑ์ประเมินมาตรฐานวิชาชีพ และมีผลการเรียนเฉลี่ยสะสม (GPAX) ไม่ต่ำกว่า 2.00
      </div>
    </div>

    <div class="doc-section">
      <div class="section-title">บทที่ 4: สวัสดิการนักศึกษา กองทุนเงินกู้ยืมเพื่อการศึกษา (กยศ.)</div>
      <div style="font-size: 9pt; line-height: 1.5; color: #333;">
        • วิทยาลัย P-BAC ให้บริการแนะนำและดำเนินการส่งเรื่องขอกู้ยืมกองทุน กยศ. และ กรอ. สำหรับค่าเล่าเรียนและค่าครองชีพรายเดือน<br />
        • ประกันอุบัติเหตุกลุ่มคุ้มครอง 24 ชั่วโมง ตลอดปีการศึกษา สำหรับนักเรียน-นักศึกษาทุกคน<br />
        • บริการห้องพยาบาล ยาสามัญประจำบ้าน และจุดบริการปฐมพยาบาลเบื้องต้นฟรี
      </div>
    </div>
  </div>
  `;
};

/**
 * 3. ปฏิทินการศึกษาฉบับทางการ ประจำปีการศึกษา 2569
 */
export const getAcademicCalendarHtml = (): string => {
  return `
  <div class="doc-page">
    <div style="text-align: center; border-bottom: 2px solid #8b0000; padding-bottom: 10px; margin-bottom: 12px;">
      <img src="${LOGO_SRC}" style="width: 65px; height: 65px; object-fit: contain;" alt="P-BAC Logo" onerror="this.style.display='none'" />
      <div style="font-size: 15pt; font-weight: bold; color: #8b0000;">วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)</div>
      <div style="font-size: 12pt; font-weight: bold; color: #111;">ปฏิทินการศึกษาอย่างเป็นทางการ ประจำปีการศึกษา 2569</div>
      <div style="font-size: 9pt; color: #666;">กำหนดการสำคัญสำหรับนักเรียน นักศึกษา คณาจารย์ และผู้ปกครอง</div>
    </div>

    <div class="doc-section">
      <div class="section-title" style="background: #8b0000; color: #fff; padding: 4px 8px;">ภาคเรียนที่ 1 ประจำปีการศึกษา 2569 (1/2569)</div>
      <table class="doc-table" style="font-size: 9pt;">
        <thead>
          <tr style="background: #f9f9f9;">
            <th style="width: 25%;">ช่วงเวลา</th>
            <th style="width: 45%;">กิจกรรม / กำหนดการ</th>
            <th style="width: 30%;">กลุ่มเป้าหมาย</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>1 - 15 พฤษภาคม 2569</td>
            <td>ลงทะเบียนเรียนและชำระค่าธรรมเนียมการศึกษา ภาคเรียนที่ 1/2569</td>
            <td>นักเรียน ปวช. และ นักศึกษา ปวส. ทุกชั้นปี</td>
          </tr>
          <tr>
            <td><strong>18 พฤษภาคม 2569</strong></td>
            <td><strong>เปิดภาคเรียนที่ 1/2569 (วันเปิดเรียนวันแรก)</strong></td>
            <td>นักเรียน-นักศึกษาทุกคน</td>
          </tr>
          <tr>
            <td>18 มิถุนายน 2569</td>
            <td>พิธีไหว้ครู น้อมจิตวันทาบูชาครู ประจำปีการศึกษา 2569</td>
            <td>นักเรียน นักศึกษา และคณาจารย์</td>
          </tr>
          <tr>
            <td>13 - 17 กรกฎาคม 2569</td>
            <td>การสอบประเมินผลกลางภาคเรียนที่ 1/2569</td>
            <td>ทุกแผนกวิชา</td>
          </tr>
          <tr>
            <td>15 - 20 กันยายน 2569</td>
            <td>การสอบประเมินผลปลายภาคเรียนที่ 1/2569</td>
            <td>ทุกแผนกวิชา</td>
          </tr>
          <tr>
            <td>21 กันยายน - 2 พฤศจิกายน 2569</td>
            <td>ปิดภาคเรียนที่ 1/2569 (ช่วงปิดเทอมภาคต้น)</td>
            <td>นักเรียน-นักศึกษา</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="doc-section">
      <div class="section-title" style="background: #8b0000; color: #fff; padding: 4px 8px;">ภาคเรียนที่ 2 ประจำปีการศึกษา 2569 (2/2569)</div>
      <table class="doc-table" style="font-size: 9pt;">
        <thead>
          <tr style="background: #f9f9f9;">
            <th style="width: 25%;">ช่วงเวลา</th>
            <th style="width: 45%;">กิจกรรม / กำหนดการ</th>
            <th style="width: 30%;">กลุ่มเป้าหมาย</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>20 - 30 ตุลาคม 2569</td>
            <td>ลงทะเบียนเรียนและชำระค่าธรรมเนียม ภาคเรียนที่ 2/2569</td>
            <td>นักศึกษาทุกระดับชั้น</td>
          </tr>
          <tr>
            <td><strong>3 พฤศจิกายน 2569</strong></td>
            <td><strong>เปิดภาคเรียนที่ 2/2569 (วันเปิดเรียนวันแรก)</strong></td>
            <td>นักเรียน-นักศึกษาทุกคน</td>
          </tr>
          <tr>
            <td>22 - 26 ธันวาคม 2569</td>
            <td>การแข่งขันกีฬาภายใน "พิกุลเกมส์" ประจำปีการศึกษา 2569</td>
            <td>ทั้งวิทยาลัย</td>
          </tr>
          <tr>
            <td>5 - 9 มกราคม 2570</td>
            <td>การสอบประเมินผลกลางภาคเรียนที่ 2/2569</td>
            <td>ทุกแผนกวิชา</td>
          </tr>
          <tr>
            <td>22 - 27 กุมภาพันธ์ 2570</td>
            <td>การสอบประเมินผลปลายภาคเรียนที่ 2/2569</td>
            <td>ทุกแผนกวิชา</td>
          </tr>
          <tr>
            <td>12 มีนาคม 2570</td>
            <td>พิธีมอบประกาศนียบัตรแก่ผู้สำเร็จการศึกษา ปวช. 3 และ ปวส. 2</td>
            <td>ผู้สำเร็จการศึกษาและผู้ปกครอง</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div style="font-size: 8.5pt; color: #666; margin-top: 15px; border-top: 1px solid #ddd; padding-top: 6px; text-align: center;">
      * หมายเหตุ: กำหนดการอาจมีการปรับเปลี่ยนตามประกาศของกระทรวงศึกษาธิการ หรือประกาศวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต
    </div>
  </div>
  `;
};

/**
 * 4. เอกสารแนะแนวหลักสูตรและโครงสร้างสาขาวิชา P-BAC
 */
export const getCurriculumGuideHtml = (): string => {
  return `
  <div class="doc-page">
    <div style="text-align: center; border-bottom: 2px solid #8b0000; padding-bottom: 10px; margin-bottom: 12px;">
      <img src="${LOGO_SRC}" style="width: 65px; height: 65px; object-fit: contain;" alt="P-BAC Logo" onerror="this.style.display='none'" />
      <div style="font-size: 15pt; font-weight: bold; color: #8b0000;">วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)</div>
      <div style="font-size: 12pt; font-weight: bold; color: #111;">โครงสร้างหลักสูตรและสาขาวิชาที่เปิดสอน ระดับ ปวช. และ ปวส.</div>
      <div style="font-size: 9pt; color: #666;">หลักสูตรประกาศนียบัตรวิชาชีพ พ.ศ. 2567 และ 2569 (ปรับปรุงใหม่ตามมาตรฐานอาเซียน)</div>
    </div>

    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
      <!-- สาขา 1 -->
      <div class="doc-section" style="margin-bottom: 0;">
        <div class="section-title">1. สาขาวิชาช่างยนต์ (Automotive Tech)</div>
        <div style="font-size: 8.5pt; line-height: 1.5; color: #333;">
          <strong>ระดับที่เปิดสอน:</strong> ปวช. (3 ปี) และ ปวส. (2 ปี)<br />
          <strong>สมรรถนะเด่น:</strong> งานตรวจเช็กระบบเครื่องยนต์ดีเซล-เบนซิน, ระบบส่งกำลัง, ระบบช่วงล่าง, เครื่องปรับอากาศรถยนต์ และระบบวิเคราะห์ข้อบกพร่องคอมพิวเตอร์ OBD-II รองรับยานยนต์ไฟฟ้า (EV)<br />
          <strong>แนวทางประกอบอาชีพ:</strong> ช่างเทคนิคศูนย์บริการรถยนต์ชั้นนำ, ผู้ประกอบการอู่ซ่อมรถยนต์, ช่างเทคนิคตรวจสอบสภาพรถยนต์ (ตรอ.)
        </div>
      </div>

      <!-- สาขา 2 -->
      <div class="doc-section" style="margin-bottom: 0;">
        <div class="section-title">2. สาขาวิชาช่างอิเล็กทรอนิกส์ (Electronics)</div>
        <div style="font-size: 8.5pt; line-height: 1.5; color: #333;">
          <strong>ระดับที่เปิดสอน:</strong> ปวช. (3 ปี) และ ปวส. (2 ปี)<br />
          <strong>สมรรถนะเด่น:</strong> งานออกแบบและติดตั้งวงจรอิเล็กทรอนิกส์, อุปกรณ์ Internet of Things (IoT), ระบบสมาร์ตโฮม, วงจรควบคุมอัตโนมัติในโรงงานอุตสาหกรรม และการซ่อมบำรุงเครื่องใช้ไฟฟ้าดิจิทัล<br />
          <strong>แนวทางประกอบอาชีพ:</strong> ช่างอิเล็กทรอนิกส์อุตสาหกรรม, เจ้าหน้าที่ควบคุมระบบอัตโนมัติ, ช่างซ่อมบำรุงระบบสื่อสารโทรคมนาคม
        </div>
      </div>

      <!-- สาขา 3 -->
      <div class="doc-section" style="margin-bottom: 0;">
        <div class="section-title">3. เทคโนโลยีธุรกิจดิจิทัล (Digital Business)</div>
        <div style="font-size: 8.5pt; line-height: 1.5; color: #333;">
          <strong>ระดับที่เปิดสอน:</strong> ปวช. (3 ปี) และ ปวส. (2 ปี)<br />
          <strong>สมรรถนะเด่น:</strong> การสร้างสื่อคอนเทนต์และกราฟิกดีไซน์, การบริหารจัดการการค้าออนไลน์ (E-Commerce), การจัดการข้อมูลธุรกิจด้วยคอมพิวเตอร์, การทำตลาดดิจิทัล (Digital Marketing) และการพัฒนาเว็บไซต์<br />
          <strong>แนวทางประกอบอาชีพ:</strong> นักการตลาดออนไลน์, กราฟิกดีไซเนอร์, แอดมินและผู้ดูแลข้อมูลธุรกิจดิจิทัล, เจ้าของธุรกิจส่วนตัว
        </div>
      </div>

      <!-- สาขา 4 -->
      <div class="doc-section" style="margin-bottom: 0;">
        <div class="section-title">4. การจัดการงานบริการสถานพยาบาล (Healthcare)</div>
        <div style="font-size: 8.5pt; line-height: 1.5; color: #333;">
          <strong>ระดับที่เปิดสอน:</strong> ปวช. (3 ปี) และ ปวส. (2 ปี)<br />
          <strong>สมรรถนะเด่น:</strong> ระบบเวชระเบียนและข้อมูลผู้ป่วย, การประสานงานสิทธิการรักษาพยาบาล (สปสช., ประกันสังคม, ประกันชีวิต), การให้บริการลูกค้าสัมพันธ์ทางการแพทย์ และการปฐมพยาบาลเบื้องต้น<br />
          <strong>แนวทางประกอบอาชีพ:</strong> เจ้าหน้าที่เวชระเบียนโรงพยาบาลรัฐและเอกชน, เจ้าหน้าที่ลูกค้าสัมพันธ์สถานพยาบาล, คลินิกความงาม
        </div>
      </div>
    </div>

    <div class="doc-section" style="margin-top: 12px;">
      <div class="section-title">สิทธิประโยชน์และการรับรองคุณวุฒิ</div>
      <p style="font-size: 8.5pt; line-height: 1.5; color: #444; margin: 0;">
        หลักสูตรทุกสาขาวิชาได้รับการรับรองมาตรฐานจากสำนักงานคณะกรรมการการอาชีวศึกษา (สอศ.) กระทรวงศึกษาธิการ ผู้สำเร็จการศึกษาสามารถนำวุฒิการศึกษาไปสมัครงาน บรรจุเข้ารับราชการ หรือศึกษาต่อในระดับปริญญาตรีในมหาวิทยาลัยทั่วประเทศได้ทันที
      </p>
    </div>
  </div>
  `;
};

/**
 * 5. แบบฟอร์มคำร้องทั่วไปสำหรับนักศึกษา (ค.ร. 01)
 */
export const getStudentRequestFormHtml = (): string => {
  return `
  <div class="doc-page">
    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1.5px solid #8b0000; padding-bottom: 8px;">
      <div style="display: flex; gap: 10px; align-items: center;">
        <img src="${LOGO_SRC}" style="width: 55px; height: 55px; object-fit: contain;" alt="P-BAC Logo" onerror="this.style.display='none'" />
        <div>
          <div style="font-size: 14pt; font-weight: bold; color: #8b0000;">วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)</div>
          <div style="font-size: 9pt; color: #666;">งานทะเบียนและประมวลผล ฝ่ายวิชาการ</div>
        </div>
      </div>
      <div style="text-align: right; font-size: 9pt; color: #555;">
        <div><strong>แบบฟอร์ม ค.ร. 01</strong></div>
        <div>คำร้องทั่วไปสำหรับนักเรียน-นักศึกษา</div>
      </div>
    </div>

    <div style="text-align: right; font-size: 9pt; margin: 10px 0;">
      เขียนที่ วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต<br />
      วันที่ .......... เดือน .............................. พ.ศ. ................
    </div>

    <div style="font-size: 9.5pt; line-height: 1.8; color: #222;">
      <strong>เรื่อง:</strong> .............................................................................................................................................................................<br />
      <strong>เรียน:</strong> ผู้อำนวยการวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต<br /><br />
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;ข้าพเจ้า (นาย / นางสาว) ....................................................................................... รหัสนักศึกษา ................................................<br />
      ระดับชั้น: <span class="chk">[ ]</span> ปวช. &nbsp; <span class="chk">[ ]</span> ปวส. &nbsp; ปีที่: .......... แผนกวิชา: ................................................................. กลุ่ม: ....................<br />
      เบอร์โทรศัพท์ที่ติดต่อได้สะดวก: ................................................................ อีเมล: ................................................................<br /><br />
      <strong>มีความประสงค์ขอให้ทางวิทยาลัยดำเนินการ ดังนี้:</strong><br />
      <span class="chk">[ ]</span> 1. ขอหนังสือรับรองสภาพการเป็นนักเรียน / นักศึกษา จำนวน .......... ฉบับ<br />
      <span class="chk">[ ]</span> 2. ขอใบแสดงผลการเรียน (Transcript / รบ.) จำนวน .......... ฉบับ<br />
      <span class="chk">[ ]</span> 3. ขอหนังสือรับรองความประพฤติ เพื่อใช้ประกอบการสมัครงาน / ศึกษาต่อ จำนวน .......... ฉบับ<br />
      <span class="chk">[ ]</span> 4. ขอลาพักการเรียน ในภาคเรียนที่ .......... / ................ เนื่องจาก ............................................................................<br />
      <span class="chk">[ ]</span> 5. ขอแก้ไขข้อมูลประวัตินักศึกษา (แนบสำเนาหลักฐานการเปลี่ยนชื่อ-สกุล หรือเอกสารทางราชการ)<br />
      <span class="chk">[ ]</span> 6. อื่นๆ (ระบุ): ....................................................................................................................................................................<br /><br />
      <strong>เหตุผลความจำเป็น:</strong> ..............................................................................................................................................................<br />
      ........................................................................................................................................................................................................<br /><br />
      จึงเรียนมาเพื่อโปรดพิจารณาและดำเนินการต่อไป
    </div>

    <div style="text-align: right; margin-top: 15px; font-size: 9pt;">
      ลงชื่อ ........................................................................ ผู้ยื่นคำร้อง<br />
      ( ........................................................................ )
    </div>

    <!-- ส่วนความเห็นของอาจารย์และฝ่ายงาน -->
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 15px; font-size: 8.5pt;">
      <div style="border: 1px solid #ddd; padding: 8px; border-radius: 4px;">
        <strong>1. ความเห็นของอาจารย์ที่ปรึกษา:</strong><br />
        <span class="chk">[ ]</span> เห็นควรอนุญาต &nbsp; <span class="chk">[ ]</span> ไม่เห็นควรอนุญาต<br />
        ความเห็นเพิ่มเติม: ..............................................................<br />
        ลงชื่อ .................................................... อาจารย์ที่ปรึกษา<br />
        วันที่ ........ / .................... / ................
      </div>
      <div style="border: 1px solid #ddd; padding: 8px; border-radius: 4px;">
        <strong>2. คำสั่งผู้อำนวยการ / รองผู้อำนวยการ:</strong><br />
        <span class="chk">[ ]</span> อนุมัติ &nbsp; <span class="chk">[ ]</span> ไม่อนุมัติ<br />
        ความเห็นเพิ่มเติม: ..............................................................<br />
        ลงชื่อ .................................................... ผู้อำนวยการ<br />
        วันที่ ........ / .................... / ................
      </div>
    </div>
  </div>
  `;
};

/**
 * 6. ระเบียบการแต่งกายและเครื่องแบบนักเรียน-นักศึกษา P-BAC
 */
export const getUniformGuideHtml = (): string => {
  return `
  <div class="doc-page">
    <div style="text-align: center; border-bottom: 2px solid #8b0000; padding-bottom: 10px; margin-bottom: 12px;">
      <img src="${LOGO_SRC}" style="width: 65px; height: 65px; object-fit: contain;" alt="P-BAC Logo" onerror="this.style.display='none'" />
      <div style="font-size: 15pt; font-weight: bold; color: #8b0000;">วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)</div>
      <div style="font-size: 12pt; font-weight: bold; color: #111;">ระเบียบการแต่งกายและเครื่องแบบนักเรียน-นักศึกษา</div>
      <div style="font-size: 9pt; color: #666;">ข้อกำหนดเพื่อความเป็นระเบียบเรียบร้อย สุภาพ ถูกกาลเทศะ และปลอดภัยในการปฏิบัติงาน</div>
    </div>

    <div class="doc-section">
      <div class="section-title">1. เครื่องแบบนักเรียน ปวช. (ประกาศนียบัตรวิชาชีพ)</div>
      <div style="font-size: 9pt; line-height: 1.6; color: #333;">
        <strong>นักเรียนชาย:</strong> เสื้อเชิ้ตสีขาวคอตั้ง แขนสั้น ไม่มีลวดลาย ปักชื่อ-นามสกุล และอักษรย่อวิทยาลัย อกเสื้อด้านขวา ปักตราวิทยาลัยอกด้านซ้าย กางเกงสแล็กสีกรมท่าทรงกระบอกสุภาพ เข็มขัดหนังสีดำหัวเข็มขัดตรา P-BAC ถุงเท้าสีดำ รองเท้าหนังหรือผ้าใบสีดำล้วน<br />
        <strong>นักเรียนหญิง:</strong> เสื้อเชิ้ตสีขาวคอเชิ้ต ติดเข็มตราวิทยาลัยที่ปกเสื้อด้านซ้าย กระโปรงทรงเอสีกรมท่า ความยาวคลุมกึ่งกลางหัวเข่า เข็มขัดหนังสีดำหัวเข็มขัดตรา P-BAC รองเท้าคัตชูหนังสีดำเรียบร้อย
      </div>
    </div>

    <div class="doc-section">
      <div class="section-title">2. เครื่องแบบนักศึกษา ปวส. (ประกาศนียบัตรวิชาชีพชั้นสูง)</div>
      <div style="font-size: 9pt; line-height: 1.6; color: #333;">
        <strong>นักศึกษาชาย:</strong> เสื้อเชิ้ตสีขาวแขนยาวหรือแขนสั้น ผูกเนกไทสีกรมท่าตราวิทยาลัย กางเกงสแล็กขายาวสีดำทรงสุภาพ เข็มขัดวิทยาลัย รองเท้าหนังคัตชูสีดำ<br />
        <strong>นักศึกษาหญิง:</strong> เสื้อเชิ้ตสีขาวแขนสั้น ติดกระดุมโลหะตราสถาบัน กระโปรงสีกรมท่าหรือสีดำสุภาพ รองเท้าคัตชูหนังสีดำส้นสูงไม่เกิน 1.5 - 2 นิ้ว
      </div>
    </div>

    <div class="doc-section">
      <div class="section-title">3. เสื้อช็อปและชุดปฏิบัติการประจำสาขาวิชา</div>
      <div style="font-size: 9pt; line-height: 1.6; color: #333;">
        • <strong>สาขาช่างยนต์ และ ช่างอิเล็กทรอนิกส์:</strong> สวมเสื้อช็อปปฏิบัติการสีประจำสาขาวิชา สวมทับเสื้อยืดสีขาว กางเกงยีนส์ขายาวทรงสุภาพหรือกางเกงปฏิบัติการ รองเท้าเซฟตี้ (Safety Shoes) หัวเหล็กตามมาตรฐานความปลอดภัยในโรงฝึกงาน<br />
        • <strong>สาขาบริการสถานพยาบาล:</strong> สวมชุดกาวน์ขาวหรือชุดปฏิบัติการพยาบาล ปักชื่อและสัญลักษณ์วิทยาลัย เก็บผมเรียบร้อย สวมถุงเท้าขาวและรองเท้าคัตชูสีขาวหรือสุภาพ
      </div>
    </div>

    <div class="doc-section">
      <div class="section-title">4. ข้อกำหนดทรงผมและการปฏิบัติตน</div>
      <div style="font-size: 9pt; line-height: 1.6; color: #333;">
        • <strong>นักเรียน/นักศึกษาชาย:</strong> ทรงผมสั้นสุภาพ รองทรงสูงหรือทรงสุภาพ ไม่ทำสีผมฉูดฉาด โกนหนวดเคราเรียบร้อย<br />
        • <strong>นักเรียน/นักศึกษาหญิง:</strong> ทรงผมสุภาพ หากผมยาวประบ่าต้องรวบให้เรียบร้อยด้วยโบว์หรือกิ๊บสีดำ ไม่ย้อมสีผมฉูดฉาด
      </div>
    </div>
  </div>
  `;
};

export interface CustomDocInput {
  id: string;
  titleTh?: string;
  titleEn?: string;
  category?: string;
  format?: string;
  size?: string;
  updatedDate?: string;
  descTh?: string;
  descEn?: string;
  contentTh?: string[];
  uploadedBy?: string;
  fileUrl?: string;
  fileName?: string;
}

const escapeDocHtml = (val?: string): string =>
  (val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

export const getCustomDocumentHtml = (doc: CustomDocInput): string => {
  const sectionsHtml =
    doc.contentTh && doc.contentTh.length > 0
      ? `
    <div class="doc-section">
      <div class="section-title">สารบัญและหัวข้อสำคัญภายในเอกสาร</div>
      <ul style="margin: 6px 0; padding-left: 18px; font-size: 9.5pt; line-height: 1.65; color: #222;">
        ${doc.contentTh.map((item) => `<li>${escapeDocHtml(item)}</li>`).join('')}
      </ul>
    </div>`
      : '';

  return `
  <div class="doc-page">
    <div style="text-align: center; border-bottom: 2px solid #8b0000; padding-bottom: 10px; margin-bottom: 14px;">
      <img src="${LOGO_SRC}" style="width: 65px; height: 65px; object-fit: contain;" alt="P-BAC Logo" onerror="this.style.display='none'" />
      <div style="font-size: 15pt; font-weight: bold; color: #8b0000;">วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)</div>
      <div style="font-size: 12pt; font-weight: bold; color: #111; margin-top: 4px;">${escapeDocHtml(doc.titleTh || 'เอกสารทางการ')}</div>
      ${doc.titleEn ? `<div style="font-size: 9.5pt; color: #555; margin-top: 2px;">${escapeDocHtml(doc.titleEn)}</div>` : ''}
    </div>

    <div class="doc-section">
      <div class="section-title">ข้อมูลทั่วไปของเอกสาร</div>
      <table class="doc-table">
        <tr>
          <td style="width: 28%; font-weight: bold; background: #f8fafc;">หมวดหมู่เอกสาร</td>
          <td>${escapeDocHtml(doc.category || '-')}</td>
          <td style="width: 22%; font-weight: bold; background: #f8fafc;">วันที่ปรับปรุง</td>
          <td>${escapeDocHtml(doc.updatedDate || '-')}</td>
        </tr>
        <tr>
          <td style="font-weight: bold; background: #f8fafc;">รูปแบบไฟล์</td>
          <td>${escapeDocHtml(doc.format || 'เอกสารทางการ')}</td>
          <td style="font-weight: bold; background: #f8fafc;">ขนาดไฟล์</td>
          <td>${escapeDocHtml(doc.size || '-')}</td>
        </tr>
        ${doc.uploadedBy ? `<tr><td style="font-weight: bold; background: #f8fafc;">ผู้จัดทำ / อัปโหลด</td><td colspan="3">${escapeDocHtml(doc.uploadedBy)}</td></tr>` : ''}
      </table>
    </div>

    <div class="doc-section">
      <div class="section-title">รายละเอียดและคำอธิบาย</div>
      <div style="font-size: 9.5pt; line-height: 1.7; color: #222;">
        ${escapeDocHtml(doc.descTh || doc.descEn || 'เอกสารประชาสัมพันธ์และคู่มือประกอบการเรียนการสอน วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)')}
      </div>
    </div>

    ${sectionsHtml}

    <div style="margin-top: 16px; padding-top: 10px; border-top: 1px solid #ddd; font-size: 8.5pt; color: #555; text-align: center;">
      วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC) • งานทะเบียนและวิชาการ • โทร. 043-291-555, 089-420-4315
    </div>
  </div>
  `;
};

/**
 * Returns document HTML, filename, and title by document ID
 */
export const getDocumentBundle = (docId: string, customDoc?: CustomDocInput) => {
  switch (docId) {
    case 'admission-form':
      return {
        id: docId,
        title: 'แบบฟอร์มใบสมัครเรียน ปวช. และ ปวส. วิทยาลัย P-BAC',
        filename: 'PBAC_Admission_Form_2026',
        html: getAdmissionFormHtml(),
      };
    case 'student-handbook-2026':
      return {
        id: docId,
        title: 'คู่มือนักศึกษาใหม่ ประจำปีการศึกษา 2569 (ฉบับสมบูรณ์) P-BAC',
        filename: 'PBAC_Student_Handbook_2026',
        html: getStudentHandbookHtml(),
      };
    case 'academic-calendar-doc':
      return {
        id: docId,
        title: 'ปฏิทินการศึกษาฉบับทางการ ประจำปีการศึกษา 2569 P-BAC',
        filename: 'PBAC_Academic_Calendar_2026',
        html: getAcademicCalendarHtml(),
      };
    case 'curriculum-guide':
      return {
        id: docId,
        title: 'เอกสารแนะแนวหลักสูตรและโครงสร้างสาขาวิชา P-BAC',
        filename: 'PBAC_Curriculum_Guide_2026',
        html: getCurriculumGuideHtml(),
      };
    case 'student-request-form':
      return {
        id: docId,
        title: 'แบบฟอร์มคำร้องทั่วไปสำหรับนักศึกษา (ค.ร. 01) P-BAC',
        filename: 'PBAC_Student_Request_Form_01',
        html: getStudentRequestFormHtml(),
      };
    case 'student-uniform-guide':
      return {
        id: docId,
        title: 'ระเบียบการแต่งกายและเครื่องแบบนักเรียน-นักศึกษา P-BAC',
        filename: 'PBAC_Student_Uniform_Standard',
        html: getUniformGuideHtml(),
      };
    default: {
      const safeDoc: CustomDocInput = customDoc || { id: docId };
      const title = safeDoc.titleTh || 'เอกสารทางการ วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)';
      // eslint-disable-next-line no-control-regex
      const baseFilename = (safeDoc.titleTh || `PBAC_Document_${docId}`).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
      return {
        id: docId,
        title,
        filename: baseFilename || `PBAC_Document_${docId}`,
        html: getCustomDocumentHtml(safeDoc),
      };
    }
  }
};

/**
 * Generates official CSS styles for documents
 */
export const getDocumentCss = () => `
  ${getDocumentFontFaceCss(true)}
  @page {
    size: A4 portrait;
    margin: 12mm 15mm;
  }
  * {
    box-sizing: border-box;
  }
  .doc-page,
  .doc-page *${PRINT_ICON_FONT_EXCLUDE_SELECTOR} {
    font-family: ${DOCUMENT_FONT_FAMILY};
  }
  body {
    font-family: ${DOCUMENT_FONT_FAMILY};
    color: #111;
    background: #fff;
    margin: 0;
    padding: 0;
    line-height: 1.4;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .doc-page {
    width: 100%;
    max-width: 800px;
    margin: 0 auto;
    padding: 15px;
    background: #fff;
  }
  .doc-header {
    margin-bottom: 12px;
  }
  .doc-section {
    margin-bottom: 12px;
    border: 1px solid #ddd;
    border-radius: 6px;
    padding: 10px 12px;
    background: #fff;
  }
  .section-title {
    font-size: 10.5pt;
    font-weight: bold;
    color: #8b0000;
    margin-bottom: 6px;
    border-bottom: 1px solid #eee;
    padding-bottom: 4px;
  }
  .doc-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 9.5pt;
  }
  .doc-table th, .doc-table td {
    padding: 5px 8px;
    border: 1px solid #e2e8f0;
    vertical-align: top;
  }
  .chk {
    font-family: inherit;
    font-weight: bold;
    color: #333;
  }
  .id-box {
    display: inline-block;
    width: 18px;
    height: 20px;
    border: 1px solid #666;
    text-align: center;
    line-height: 20px;
    font-size: 9pt;
    margin: 0 1.5px;
  }
  @media print {
    body {
      padding: 0;
      background: #fff !important;
    }
    .doc-page {
      max-width: 100%;
      padding: 0;
    }
    .no-print {
      display: none !important;
    }
  }
`;

/**
 * Method 1: Print / Save as PDF (Direct A4 Print Dialog)
 */
export const printOrSavePdf = (docId: string, customDoc?: CustomDocInput) => {
  const bundle = getDocumentBundle(docId, customDoc);
  openPrintableHtmlWindow({
    title: bundle.title,
    styles: getDocumentCss(),
    bodyHtml: `
      <div style="background: #f1f5f9; padding: 10px; border-bottom: 1px solid #cbd5e1; text-align: center;" class="no-print">
        <button onclick="window.print()" style="background: #8b0000; color: #fff; border: none; padding: 8px 18px; border-radius: 8px; font-family: ${DOCUMENT_FONT_FAMILY}; font-weight: bold; font-size: 16px; cursor: pointer;">
          สั่งพิมพ์เอกสาร / บันทึกเป็น PDF (Save as PDF)
        </button>
        <span style="font-size: 14px; color: #64748b; margin-left: 12px;">(ในหน้าต่างพิมพ์ของเบราว์เซอร์ เลือกปลายทางเป็น "Save as PDF" ได้)</span>
      </div>
      ${bundle.html}
    `,
  });
};

/**
 * Method 2: Export as Microsoft Word (.doc) Document
 */
export const exportAsWordDoc = (docId: string, customDoc?: CustomDocInput) => {
  const bundle = getDocumentBundle(docId, customDoc);

  const wordHeader = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset="utf-8">
      <title>${escapeDocHtml(bundle.title)}</title>
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->
      <style>
        body, p, div, span, td, th, li, strong, h1, h2, h3 {
          font-family: 'TH Sarabun New', 'THSarabunNew', sans-serif;
          mso-ascii-font-family: 'TH Sarabun New';
          mso-fareast-font-family: 'TH Sarabun New';
          mso-hansi-font-family: 'TH Sarabun New';
          mso-bidi-font-family: 'TH Sarabun New';
        }
        body { font-size: 16pt; color: #000; }
        .doc-section { margin-bottom: 15px; border: 1px solid #bbb; padding: 10px; }
        .section-title { font-weight: bold; color: #8b0000; font-size: 16pt; border-bottom: 1px solid #ccc; margin-bottom: 8px; }
        table { border-collapse: collapse; width: 100%; font-size: 14pt; }
        td, th { border: 1px solid #bbb; padding: 6px; vertical-align: top; }
        .chk { font-family: 'TH Sarabun New', 'THSarabunNew', sans-serif; font-weight: bold; }
        .id-box { border: 1px solid #000; padding: 2px 4px; margin: 0 1px; }
      </style>
    </head>
    <body>
  `;
  const wordFooter = `</body></html>`;
  const fullContent = `\uFEFF${wordHeader}${bundle.html}${wordFooter}`;

  const blob = new Blob([fullContent], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${bundle.filename}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};

/**
 * Method 3: Export as Plain Text (.txt)
 */
export const exportAsTextDoc = (doc: { id: string; titleTh: string; titleEn?: string; category: string; updatedDate: string; size: string; format: string; descTh: string; contentTh?: string[] }) => {
  const content = `\uFEFF=====================================================
${doc.titleTh}
${doc.titleEn || ''}
วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)
=====================================================
หมวดหมู่: ${doc.category}
วันที่ปรับปรุงล่าสุด: ${doc.updatedDate}
ขนาดไฟล์: ${doc.size} (รูปแบบ ${doc.format})

รายละเอียด:
${doc.descTh}

สารบัญเนื้อหาเอกสาร:
${doc.contentTh ? doc.contentTh.map((c, i) => `[${i + 1}] ${c}`).join('\n') : '-'}

-----------------------------------------------------
ติดต่อสอบถามงานทะเบียนและวิชาการ P-BAC
โทรศัพท์: 043-291-555, 089-420-4315
Facebook: วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต P-BAC
=====================================================`;

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  // eslint-disable-next-line no-control-regex
  const safeName = (doc.titleTh || doc.id).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
  link.download = `${safeName}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};
