import { useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import { Link } from 'react-router-dom';
import aboutImg from '@/assets/about-college.jpg';
import logo from '@/assets/logo.png';
import { useSEO } from '@/hooks/useSEO';
import { useLanguage } from '@/hooks/useLanguage';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  ChevronRight
} from 'lucide-react';

type AboutTab = 'profile' | 'director' | 'philosophy' | 'history' | 'community' | 'structure' | 'data' | 'curriculum';

type MissionEntry = {
  no: string;
  title: string;
  strategies: string[];
  note?: string;
};

type OrgUnit = {
  title: string;
  units: string[];
};

type CommunitySection = {
  title: string;
  intro?: string;
  paragraphs: string[];
  highlights?: { value: string; label: string }[];
};

type ProgramTableRow =
  | { kind: 'group'; label: string }
  | { kind: 'row'; label: string; values: string[] };

type DataTableHeader = {
  label: string;
  colSpan?: number;
  rowSpan?: number;
};

const AboutPage = () => {
  const { lang } = useLanguage();

  // Active section tracking for table of contents
  const [activeTab, setActiveTab] = useState<AboutTab>('profile');

  useSEO({
    title: lang === 'th' ? 'ข้อมูลทั่วไปและประวัติวิทยาลัย | วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)' : 'About Us & College Profile | Phuwiang Bundit Technological College (P-BAC)',
    description: lang === 'th'
      ? 'ข้อมูลพื้นฐาน ประวัติความเป็นมา ปรัชญา วิสัยทัศน์ พันธกิจ คณะผู้บริหาร คณะกรรมการบริหารสถานศึกษา และสภาพชุมชน ของวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC) จังหวัดขอนแก่น'
      : 'Institutional background, history, philosophy, vision, missions, leadership, board, and community context of Phuwiang Bundit Technological College (P-BAC), Khon Kaen.',
  });

  // Official institutional facts from the supplied Basic Information Document (pages 5–11)
  const profileFacts = lang === 'th' ? [
    { label: 'สังกัด', value: 'สำนักงานคณะกรรมการการอาชีวศึกษา กระทรวงศึกษาธิการ' },
    { label: 'ประเภทสถานศึกษา', value: 'โรงเรียนเอกชนในระบบ ประเภทอาชีวศึกษา' },
    { label: 'ระดับที่เปิดสอน', value: 'ประกาศนียบัตรวิชาชีพ (ปวช.) และประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.)' },
    { label: 'ที่ตั้ง', value: 'ตำบลภูเวียง อำเภอภูเวียง จังหวัดขอนแก่น' },
    { label: 'ปีการศึกษาแรก', value: 'ปีการศึกษา 2567' },
    { label: 'กฎหมายจัดตั้ง', value: 'พระราชบัญญัติโรงเรียนเอกชน พ.ศ. 2550 แก้ไขเพิ่มเติม (ฉบับที่ 2) พ.ศ. 2554' },
  ] : [
    { label: 'Affiliation', value: 'Office of the Vocational Education Commission, Ministry of Education' },
    { label: 'Institution Type', value: 'Private in-system vocational school' },
    { label: 'Levels Offered', value: 'Vocational Certificate (Voc. Cert.) and High Vocational Certificate (Dip.)' },
    { label: 'Location', value: 'Tambon Phu Wiang, Phu Wiang District, Khon Kaen Province' },
    { label: 'First Academic Year', value: 'Academic Year B.E. 2567' },
    { label: 'Establishment Law', value: 'Private School Act B.E. 2550, as amended (No. 2) B.E. 2554' },
  ];

  const keyFacts = lang === 'th' ? [
    {
      value: '2 ระดับ',
      label: 'ระดับการศึกษาที่เปิดสอน',
      sublabel: 'ประกาศนียบัตรวิชาชีพ (ปวช.) และประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.)'
    },
    {
      value: '2567',
      label: 'ปีการศึกษาแรกที่เปิดทำการเรียนการสอน',
      sublabel: 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต เปิดทำการเรียนการสอนในปีการศึกษา 2567'
    },
    {
      value: '7 ท่าน',
      label: 'คณะกรรมการบริหารสถานศึกษา',
      sublabel: 'ชุดปัจจุบันตามที่ตราสารจัดตั้งของสถานศึกษากำหนด'
    },
    {
      value: '1 พ.ค. 2567',
      label: 'เริ่มดำรงตำแหน่งของคณะผู้บริหาร',
      sublabel: 'ผู้รับใบอนุญาต ผู้อำนวยการ และผู้จัดการ'
    },
  ] : [
    {
      value: '2 Levels',
      label: 'Vocational Education Levels',
      sublabel: 'Vocational Certificate (Voc. Cert.) and High Vocational Certificate (Dip.)'
    },
    {
      value: '2567',
      label: 'First Academic Year of Operation',
      sublabel: 'The college opened for instruction in academic year B.E. 2567.'
    },
    {
      value: '7 Members',
      label: 'Institutional Board of Directors',
      sublabel: 'Current board as specified in the college establishment charter.'
    },
    {
      value: '1 May 2567',
      label: 'Leadership Term Began',
      sublabel: 'License holder, director, and manager.'
    },
  ];

  // Missions shown in the supplied document (pages 5–6; Mission 3 is cropped at the top of page 6)
  const missions: MissionEntry[] = lang === 'th' ? [
    {
      no: '01',
      title: 'พันธกิจที่ 1 ด้านคุณภาพของผลผลิต',
      strategies: [
        'พัฒนาผู้สำเร็จการศึกษามีความรู้เชิงวิชาการ มีทักษะในวิชาชีพ และทักษะในวิชาการ และทักษะชีวิต อันส่งผลต่อการประกอบอาชีพอย่างมีประสิทธิภาพ',
        'ผู้เรียนได้รับการพัฒนาความรู้ในทักษะพื้นฐาน ทักษะในการปฏิบัติงาน และพัฒนาตนเองในวิชาชีพได้อย่างเหมาะสม',
        'พัฒนาผู้เรียนให้มีคุณธรรม จริยธรรม ค่านิยม มีความรักในอาชีพ และเป็นสมาชิกที่ดีของสังคม',
      ]
    },
    {
      no: '02',
      title: 'พันธกิจที่ 2 ด้านพัฒนาคุณภาพการเรียนรู้ในสถานศึกษา',
      strategies: [
        'สถานศึกษามีการส่งเสริมการทำงานวิจัย นวัตกรรมและสิ่งประดิษฐ์ที่มีคุณภาพเผยแพร่สู่สาธารณชนและนำไปพัฒนาชุมชน ท้องถิ่นและประเทศ',
        'พัฒนาผู้สอนและบุคลากรของสถานศึกษา ให้มีความสามารถ และประสบการณ์ในวิชาที่สอนปฏิบัติหน้าที่ และพัฒนาตนเองให้ทันต่อเทคโนโลยี',
        'สถานศึกษามีการพัฒนาหลักสูตรให้เหมาะสมกับผู้เรียน สอดคล้องกับเทคโนโลยีอาชีพ และสภาพท้องถิ่น',
      ]
    },
    {
      no: '03',
      title: 'พันธกิจที่ 3 (ข้อความต้นเรื่องไม่ปรากฏในเอกสารที่ได้รับ)',
      strategies: [],
      note: 'ส่วนต้นของพันธกิจที่ 3 ถูกตัดขาดที่ด้านบนของภาพถ่ายหน้า 6 ปรากฏเพียงข้อความต่อเนื่องบางส่วน “เพื่อให้สังคมไทยเป็นสังคมแห่งภูมิปัญญา และมีการเรียนรู้…” จึงไม่สามารถเรียบเรียงพันธกิจที่ 3 ได้ครบถ้วน'
    },
    {
      no: '04',
      title: 'พันธกิจที่ 4 ด้านการจัดการภายในสถานศึกษา',
      strategies: [
        'ส่งเสริมให้มีการจัดการเรียนรู้ที่หลากหลายเน้นการฝึกปฏิบัติจริง และมีการประเมินผลตามสภาพจริง',
        'ส่งเสริมให้มีการจัดสภาพแวดล้อม และสิ่งอำนวยความสะดวกที่เอื้อต่อการเรียนรู้และการฝึกปฏิบัติรวมถึงความปลอดภัยของผู้เรียน',
        'ส่งเสริมให้มีการจัดระบบการประกันคุณภาพภายใน โดยเป็นส่วนหนึ่งของกระบวนการบริหารสถานศึกษา และสามารถรับการประเมินคุณภาพภายนอก เพื่อการนำไปสู่การพัฒนาคุณภาพและมาตรการอาชีวศึกษา',
      ]
    },
  ] : [
    {
      no: '01',
      title: 'Mission 1: Quality of Graduates',
      strategies: [
        'Develop graduates with academic knowledge, vocational skills, academic skills, and life skills that contribute to effective professional practice.',
        'Enable learners to develop foundational knowledge and skills, work performance skills, and appropriate self-development in their careers.',
        'Develop learners with morality, ethics, values, love of their profession, and good citizenship.',
      ]
    },
    {
      no: '02',
      title: 'Mission 2: Improving Learning Quality within the Institution',
      strategies: [
        'The institution promotes quality research, innovation, and inventions for public dissemination and application in community, local, and national development.',
        'Develop instructors and institutional personnel to have competence and experience in the subjects they teach and duties they perform, and to keep pace with technology.',
        'The institution develops curricula suited to learners and aligned with vocational technology and local conditions.',
      ]
    },
    {
      no: '03',
      title: 'Mission 3 (opening text not visible in the supplied page)',
      strategies: [],
      note: 'The beginning of Mission 3 is cropped off at the top of page 6. Only a partial trailing line is visible: “เพื่อให้สังคมไทยเป็นสังคมแห่งภูมิปัญญา และมีการเรียนรู้…” It has not been reconstructed.'
    },
    {
      no: '04',
      title: 'Mission 4: Internal Management of the Institution',
      strategies: [
        'Promote diverse learning management that emphasizes real practice and authentic assessment.',
        'Promote learning environments and facilities conducive to learning and practice, including learner safety.',
        'Promote an internal quality assurance system as part of the institutional administration process, able to receive external quality assessment, leading to quality improvement and vocational education measures.',
      ]
    },
  ];

  // Institutional Board of Directors (page 9)
  const boardMembers = lang === 'th' ? [
    {
      no: '๑',
      name: 'นางสาวนันทวรรณ คุ้มบัว',
      role: 'ประธานกรรมการ',
      position: 'ผู้รับใบอนุญาตและผู้อำนวยการ',
      qualification: 'ดำรงตำแหน่งตั้งแต่ 1 พฤษภาคม 2567 · วุฒิการศึกษาสูงสุด ปริญญาโท สาขาการบริหารการศึกษา'
    },
    {
      no: '๒',
      name: 'ดร. ณภาภัช ก้องสิริบวรกุล',
      role: 'กรรมการ',
      position: 'ผู้จัดการ',
      qualification: 'ดำรงตำแหน่งตั้งแต่ 1 พฤษภาคม 2567 · วุฒิการศึกษาสูงสุด ปริญญาเอก สาขาการบริหารการศึกษา'
    },
    {
      no: '๓',
      name: 'ดร. วิไลวรรณ คุ้มบัว',
      role: 'กรรมการ',
      position: 'ผู้ทรงคุณวุฒิ',
      qualification: ''
    },
    {
      no: '๔',
      name: 'ดร. สุขสันต์ คุ้มบัว',
      role: 'กรรมการ',
      position: 'ผู้ทรงคุณวุฒิ',
      qualification: ''
    },
    {
      no: '๕',
      name: 'นายดนัย บุญผง',
      role: 'กรรมการ',
      position: 'ผู้ทรงคุณวุฒิ',
      qualification: ''
    },
    {
      no: '๖',
      name: 'นางสมัย สิงห์สำราญ',
      role: 'กรรมการ',
      position: 'ผู้แทนผู้ปกครอง',
      qualification: ''
    },
    {
      no: '๗',
      name: 'นายยงยุทธ ชูยลา',
      role: 'กรรมการและเลขานุการ',
      position: 'ผู้แทนครู',
      qualification: ''
    },
  ] : [
    {
      no: '1',
      name: 'นางสาวนันทวรรณ คุ้มบัว',
      role: 'Chairperson',
      position: 'License Holder and Director',
      qualification: 'Serving since 1 May B.E. 2567 · Master’s degree in Educational Administration'
    },
    {
      no: '2',
      name: 'ดร. ณภาภัช ก้องสิริบวรกุล',
      role: 'Board Member',
      position: 'Manager',
      qualification: 'Serving since 1 May B.E. 2567 · Doctorate in Educational Administration'
    },
    {
      no: '3',
      name: 'ดร. วิไลวรรณ คุ้มบัว',
      role: 'Board Member',
      position: 'Expert Member',
      qualification: ''
    },
    {
      no: '4',
      name: 'ดร. สุขสันต์ คุ้มบัว',
      role: 'Board Member',
      position: 'Expert Member',
      qualification: ''
    },
    {
      no: '5',
      name: 'นายดนัย บุญผง',
      role: 'Board Member',
      position: 'Expert Member',
      qualification: ''
    },
    {
      no: '6',
      name: 'นางสมัย สิงห์สำราญ',
      role: 'Board Member',
      position: 'Parent Representative',
      qualification: ''
    },
    {
      no: '7',
      name: 'นายยงยุทธ ชูยลา',
      role: 'Board Member and Secretary',
      position: 'Teacher Representative',
      qualification: ''
    },
  ];

  // Community context (page 7, complete section 2.2)
  const communitySections: CommunitySection[] = lang === 'th' ? [
    {
      title: '1. สภาพสังคมของชุมชน',
      intro: 'เช่น สังคม อุตสาหกรรม เกษตรกรรม ศิลปะ วัฒนธรรม ของชุมชน ฯลฯ',
      paragraphs: [
        'สภาพสังคมของชุมชนรอบบริเวณวิทยาลัย ตั้งอยู่ในเขตเทศบาลตำบลภูเวียง มีการแบ่งแยกออกเป็นหมู่บ้านต่าง ๆ แต่ละหมู่บ้านมีตัวแทนหมู่บ้าน คือ ผู้ใหญ่บ้าน ประเพณี/วัฒนธรรมท้องถิ่นที่เป็นที่รู้จักและสืบทอดกันมาคือ ประเพณีสงกรานต์ ประเพณีบุญบั้งไฟ ฯลฯ มีประชากรประมาณ 71,000 คน บริเวณใกล้เคียงโดยรอบโรงเรียน ได้แก่ เทศบาลตำบลภูเวียง โรงเรียนอนุบาลศิริเนตร การไฟฟ้าส่วนภูมิภาคสาขาอำเภอภูเวียง บ้านเรือนที่อยู่อาศัย และร้านค้า ส่วนใหญ่นับถือศาสนาพุทธ ประเพณี/ศิลปวัฒนธรรมท้องถิ่นที่เป็นที่รู้จักโดยทั่วไป คือ บุญบั้งไฟ'
      ],
      highlights: [
        { value: '71,000 คน', label: 'ประชากรประมาณ' },
        { value: 'พุทธ', label: 'ศาสนาที่ประชาชนส่วนใหญ่นับถือ' },
        { value: 'บุญบั้งไฟ', label: 'ประเพณี/ศิลปวัฒนธรรมท้องถิ่นที่รู้จักโดยทั่วไป' },
      ]
    },
    {
      title: '2. สภาพเศรษฐกิจของชุมชน',
      intro: 'เช่น ฐานะทางเศรษฐกิจ อาชีพ รายได้ ฯลฯ',
      paragraphs: [
        'อาชีพหลักของคนในชุมชน คือ เกษตรกรรม ได้แก่ ทำนา ปลูกอ้อย สวนยางพารา ข้าวโพด ฯลฯ รายได้ขึ้นอยู่กับการทำเกษตรของแต่ละครอบครัว บางครอบครัวมีพื้นที่ทำการเกษตรมาก รายได้แต่ละปีก็มาก บางครอบครัวมีพื้นที่น้อย มีทุนในการทำน้อย รายได้ต่อปีก็น้อย อีกทั้งยังขึ้นอยู่กับผลผลิตการเกษตรในแต่ละปีด้วย'
      ],
      highlights: [
        { value: 'เกษตรกรรม', label: 'อาชีพหลักของคนในชุมชน' },
        { value: 'ทำนา · ปลูกอ้อย · สวนยางพารา · ข้าวโพด', label: 'การเกษตรที่ปรากฏในเอกสาร' },
      ]
    },
    {
      title: '3. ข้อมูลของผู้ปกครอง',
      intro: 'เช่น วุฒิการศึกษา อาชีพ เศรษฐกิจ รายได้เฉลี่ยต่อปี ฯลฯ',
      paragraphs: [
        'ผู้ปกครองส่วนใหญ่จบการศึกษาระดับประถมศึกษา อาชีพหลัก คือ เกษตรกรรม ส่วนใหญ่นับถือศาสนาพุทธ ฐานะทางเศรษฐกิจ/รายได้โดยเฉลี่ยต่อครอบครัว ต่อปี 40,000 บาท จำนวนคนเฉลี่ยต่อครอบครัว 4 คน'
      ],
      highlights: [
        { value: 'ประถมศึกษา', label: 'วุฒิการศึกษาส่วนใหญ่ของผู้ปกครอง' },
        { value: '40,000 บาท/ปี', label: 'รายได้เฉลี่ยต่อครอบครัว' },
        { value: '4 คน', label: 'จำนวนคนเฉลี่ยต่อครอบครัว' },
      ]
    },
  ] : [
    {
      title: '1. Social Context of the Community',
      intro: 'e.g., social, industrial, agricultural, artistic, and cultural aspects of the community, etc.',
      paragraphs: [
        'The community around the college lies within Thesaban Tambon Phu Wiang and is divided into villages, each represented by a village headman (phu yai ban). Local traditions and culture known and passed down in the area include Songkran and Bun Bang Fai, among others. The population is approximately 71,000 people. Nearby places around the school include Thesaban Tambon Phu Wiang, Anuban Sirinet School, the Provincial Electricity Authority Phu Wiang District Branch, residential housing, and shops. Most residents are Buddhist; Bun Bang Fai is the local tradition and cultural practice widely known in the area.'
      ],
      highlights: [
        { value: '71,000', label: 'Approximate population' },
        { value: 'Buddhist', label: 'Religion of most residents' },
        { value: 'Bun Bang Fai', label: 'Widely known local tradition and culture' },
      ]
    },
    {
      title: '2. Economic Context of the Community',
      intro: 'e.g., economic status, occupation, income, etc.',
      paragraphs: [
        'The main occupation of people in the community is agriculture, including rice farming, sugarcane, rubber plantations, corn, etc. Income depends on each family’s farming: some families have larger agricultural land and earn more each year, while some have less land and limited capital and earn less each year. Annual income also depends on each year’s agricultural output.'
      ],
      highlights: [
        { value: 'Agriculture', label: 'Main occupation in the community' },
        { value: 'Rice · Sugarcane · Rubber · Corn', label: 'Farming named in the document' },
      ]
    },
    {
      title: '3. Information about Guardians',
      intro: 'e.g., educational qualification, occupation, economic status, average annual income, etc.',
      paragraphs: [
        'Most guardians completed primary education, work mainly in agriculture, and are Buddhist. Average household economic status/income is 40,000 baht per year, and the average household size is 4 people.'
      ],
      highlights: [
        { value: 'Primary education', label: 'Most common guardian education level' },
        { value: '40,000 baht/year', label: 'Average household income' },
        { value: '4 people', label: 'Average household size' },
      ]
    },
  ];

  // 3.1 Organization structure (page 8) — four deputy directors and their work units
  const orgUnits: OrgUnit[] = lang === 'th' ? [
    {
      title: 'รองผู้อำนวยการฝ่ายบริหารทรัพยากร',
      units: ['งานบริหารงานทั่วไป', 'งานบุคลากร', 'งานการเงิน', 'งานการบัญชี', 'งานพัสดุ', 'งานอาคารสถานที่', 'งานทะเบียน', 'งานประชาสัมพันธ์']
    },
    {
      title: 'รองผู้อำนวยการฝ่ายแผนงานและความร่วมมือ',
      units: ['งานวางแผนและงบประมาณ', 'งานศูนย์ข้อมูลสารสนเทศ', 'งานความร่วมมือ', 'งานวิจัยพัฒนานวัตกรรมและสิ่งประดิษฐ์', 'งานประกันคุณภาพและมาตรฐานการศึกษา', 'งานส่งเสริมผลิตภัณฑ์การค้า และประกอบธุรกิจ']
    },
    {
      title: 'รองผู้อำนวยการฝ่ายพัฒนากิจการนักเรียนนักศึกษา',
      units: ['งานกิจการนักเรียนนักศึกษา', 'งานครูที่ปรึกษา', 'งานปกครอง', 'งานแนะแนวและสวัสดิการ', 'งานสวัสดิการนักเรียนนักศึกษา', 'งานโครงการพิเศษและการบริการ']
    },
    {
      title: 'รองผู้อำนวยการฝ่ายวิชาการ และงานทะเบียน',
      units: ['งานพัฒนาหลักสูตรการเรียนการสอน', 'งานวัดและประเมินผล', 'งานวิทยบริการและห้องสมุด', 'งานอาชีวศึกษาระบบทวิภาคี', 'งานสื่อการเรียนการสอน', 'หัวหน้าสาขาคอมพิวเตอร์', 'หัวหน้าสาขาวิชาการบัญชี', 'หัวหน้าสาขาวิชาช่างยนต์', 'หัวหน้าสาขาวิชา ช่างอิเล็กทรอนิกส์']
    },
  ] : [
    {
      title: 'Deputy Director for Resource Administration',
      units: ['General Administration', 'Personnel', 'Finance', 'Accounting', 'Supplies and Procurement', 'Buildings and Grounds', 'Registration', 'Public Relations']
    },
    {
      title: 'Deputy Director for Planning and Cooperation',
      units: ['Planning and Budgeting', 'Information Center', 'Cooperation', 'Research, Innovation, and Invention Development', 'Quality Assurance and Educational Standards', 'Product Promotion, Trade, and Enterprise']
    },
    {
      title: 'Deputy Director for Student Affairs Development',
      units: ['Student Affairs', 'Advisor Teachers', 'Discipline', 'Guidance and Welfare', 'Student Welfare', 'Special Projects and Services']
    },
    {
      title: 'Deputy Director for Academic Affairs and Registration',
      units: ['Curriculum and Instruction Development', 'Measurement and Evaluation', 'Academic Resources and Library', 'Dual Vocational Education', 'Instructional Media', 'Head of Computer Department', 'Head of Accounting Department', 'Head of Automotive Department', 'Head of Electronics Department']
    },
  ];

  // 3.3 Staff summary (page 10, as of 10 June B.E. 2568)
  const staffHeaderTop: DataTableHeader[] = lang === 'th' ? [
    { label: 'ประเภทบุคลากร', rowSpan: 2 },
    { label: 'จำนวน (คน)', rowSpan: 2 },
    { label: 'สถานภาพ', colSpan: 2 },
    { label: 'ใบประกอบวิชาชีพ', colSpan: 2 },
    { label: 'วุฒิการศึกษา', colSpan: 4 },
  ] : [
    { label: 'Personnel Type', rowSpan: 2 },
    { label: 'Number (people)', rowSpan: 2 },
    { label: 'Employment Status', colSpan: 2 },
    { label: 'Professional Licence', colSpan: 2 },
    { label: 'Educational Qualification', colSpan: 4 },
  ];
  const staffHeaderSub: string[] = lang === 'th'
    ? ['ครูประจำ', 'ครูพิเศษ', 'มี', 'ไม่มี', 'ปริญญาเอก', 'ปริญญาโท', 'ปริญญาตรี', 'ต่ำกว่าปริญญาตรี']
    : ['Regular teachers', 'Special teachers', 'Holds', 'Does not hold', 'Doctorate', "Master's degree", "Bachelor's degree", "Below bachelor's degree"];
  const staffRows: { label: string; values: string[]; isTotal?: boolean }[] = lang === 'th' ? [
    { label: 'ผู้รับใบอนุญาต / ผู้อำนวยการ', values: ['1', '1', '-', '1', '-', '-', '1', '-', '-'] },
    { label: 'ผู้จัดการ', values: ['1', '1', '-', '1', '-', '1', '-', '-', '-'] },
    { label: 'ครู', values: ['11', '11', '-', '5', '6', '-', '-', '11', '-'] },
    { label: 'บุคลากรทางการศึกษา', values: ['-', '-', '-', '-', '-', '-', '-', '-', '-'] },
    { label: 'บุคลากรสนับสนุน', values: ['-', '-', '-', '-', '-', '-', '-', '-', '-'] },
    { label: 'รวม', values: ['13', '13', '-', '7', '6', '1', '1', '11', '-'], isTotal: true },
  ] : [
    { label: 'Licence Holder / Director', values: ['1', '1', '-', '1', '-', '-', '1', '-', '-'] },
    { label: 'Manager', values: ['1', '1', '-', '1', '-', '1', '-', '-', '-'] },
    { label: 'Teachers', values: ['11', '11', '-', '5', '6', '-', '-', '11', '-'] },
    { label: 'Educational Personnel', values: ['-', '-', '-', '-', '-', '-', '-', '-', '-'] },
    { label: 'Support Personnel', values: ['-', '-', '-', '-', '-', '-', '-', '-', '-'] },
    { label: 'Total', values: ['13', '13', '-', '7', '6', '1', '1', '11', '-'], isTotal: true },
  ];
  const staffDefinitions: string[] = lang === 'th' ? [
    'ครู หมายถึง ผู้ที่ได้รับการบรรจุให้เป็นครูในสถานศึกษา',
    'ครูพิเศษ หมายถึง ครูที่มีสัญญาจ้างต่อเนื่องไม่น้อยกว่า 9 เดือน',
    'บุคลากรทางการศึกษา หมายถึง ผู้ปฏิบัติหน้าที่บรรณารักษ์ งานแนะแนว งานเทคโนโลยีการศึกษา งานทะเบียน วัดผล และงานบริหารงานทั่วไป',
    'บุคลากรสนับสนุน หมายถึง บุคลากรที่ปฏิบัติหน้าที่ในสถานศึกษา นอกเหนือจากครูและบุคลากรทางการศึกษา',
  ] : [
    'Teacher means a person appointed as a teacher at the educational institution.',
    'Special teacher means a teacher with a continuous employment contract of not less than 9 months.',
    'Educational personnel means persons performing duties in library services, guidance, educational technology, registration, evaluation, and general administration.',
    'Support personnel means personnel performing duties at the educational institution other than teachers and educational personnel.',
  ];

  // 3.4 Teachers by program (pages 10–11)
  const teacherHeaderTop: DataTableHeader[] = staffHeaderTop.map((header, idx) =>
    idx === 0
      ? { ...header, label: lang === 'th' ? 'สาขาวิชา/สาขางาน' : 'Program / Field of Study' }
      : header
  );
  const teacherProgramRows: ProgramTableRow[] = lang === 'th' ? [
    { kind: 'group', label: 'อุตสาหกรรมสุขภาพและความงาม' },
    { kind: 'row', label: '- สาขาวิชา การจัดการงานบริการสถานพยาบาล', values: ['3', '3', '-', '-', '3', '-', '-', '3', '-'] },
    { kind: 'group', label: 'อุตสาหกรรมดิจิทัลและเทคโนโลยีสารสนเทศ' },
    { kind: 'row', label: '- สาขาวิชา เทคโนโลยีธุรกิจดิจิทัล', values: ['2', '2', '-', '-', '2', '-', '-', '2', '-'] },
    { kind: 'group', label: 'อุตสาหกรรม' },
    { kind: 'row', label: '- สาขาวิชา อิเล็กทรอนิกส์', values: ['2', '2', '-', '1', '1', '-', '-', '2', '-'] },
    { kind: 'row', label: '- สาขาวิชา ช่างยนต์', values: ['3', '3', '-', '3', '-', '-', '-', '3', '-'] },
  ] : [
    { kind: 'group', label: 'Health and Beauty Industry' },
    { kind: 'row', label: '- Program: Hospital Service Management', values: ['3', '3', '-', '-', '3', '-', '-', '3', '-'] },
    { kind: 'group', label: 'Digital Industry and Information Technology' },
    { kind: 'row', label: '- Program: Digital Business Technology', values: ['2', '2', '-', '-', '2', '-', '-', '2', '-'] },
    { kind: 'group', label: 'Industry' },
    { kind: 'row', label: '- Program: Electronics', values: ['2', '2', '-', '1', '1', '-', '-', '2', '-'] },
    { kind: 'row', label: '- Program: Automotive', values: ['3', '3', '-', '3', '-', '-', '-', '3', '-'] },
  ];

  // 3.5 Enrollment plan for academic year B.E. 2568 (page 11)
  const enrollmentHeaders: string[] = lang === 'th'
    ? ['ประเภท/สาขาวิชา', 'แผน ปวช.1', 'แผน ปวช.2', 'แผน ปวส.1', 'แผน ปวส.2', 'รวม']
    : ['Category / Program', 'Plan Voc. Cert. 1', 'Plan Voc. Cert. 2', 'Plan Dip. 1', 'Plan Dip. 2', 'Total'];
  const enrollmentRows: { label: string; values: string[]; isTotal?: boolean }[] = lang === 'th' ? [
    { label: 'อุตสาหกรรมสุขภาพและความงาม/ การจัดการงานบริการสถานพยาบาล', values: ['45', '34', '45', '2', '126'] },
    { label: 'อุตสาหกรรมดิจิทัลและเทคโนโลยีสารสนเทศ/ เทคโนโลยีธุรกิจดิจิทัล', values: ['45', '40', '-', '', '85'] },
    { label: 'อุตสาหกรรม/ อิเล็กทรอนิกส์', values: ['45', '35', '-', '', '80'] },
    { label: 'อุตสาหกรรม/ช่างยนต์', values: ['90', '73', '-', '', '163'] },
    { label: 'รวม', values: ['225', '182', '45', '2', '454'], isTotal: true },
  ] : [
    { label: 'Health and Beauty Industry / Hospital Service Management', values: ['45', '34', '45', '2', '126'] },
    { label: 'Digital Industry and Information Technology / Digital Business Technology', values: ['45', '40', '-', '', '85'] },
    { label: 'Industry / Electronics', values: ['45', '35', '-', '', '80'] },
    { label: 'Industry / Automotive', values: ['90', '73', '-', '', '163'] },
    { label: 'Total', values: ['225', '182', '45', '2', '454'], isTotal: true },
  ];

  // History excerpt (pages 6–7, section 2.1)
  const historyExcerpt = lang === 'th'
    ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต โดยนางสาวนันทวรรณ คุ้มบัว เป็นผู้ขอรับใบอนุญาตจัดตั้ง และเป็นผู้อำนวยการสถานศึกษา และมี ดร.ณภาภัช ก้องสิริบวรกุล เป็นผู้จัดการโรงเรียน ซึ่งเปิดทำการเรียนการสอน ปีการศึกษา 2567 โรงเรียนจัดตั้งขึ้นตามพระราชบัญญัติโรงเรียนเอกชน พ.ศ. 2550 แก้ไขเพิ่มเติม (ฉบับที่ 2) พ.ศ. 2554 วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต เป็นโรงเรียนเอกชนในระบบ ประเภทอาชีวศึกษา สังกัดสำนักงานคณะกรรมการการอาชีวศึกษา กระทรวงศึกษาธิการ โดยมุ่งมั่นในความต้องการ ให้บริการประชาชนในชุมชนแถบบริเวณตำบลภูเวียง อำเภอภูเวียง จังหวัดขอนแก่น และบริเวณใกล้เคียง เป็นโรงเรียนที่จัดการศึกษาด้านวิชาชีพโดยเฉพาะ เพื่อให้ผู้สำเร็จการศึกษาสามารถประกอบวิชาชีพ และศึกษาต่อในระดับสูงได้ เปิดสอนระดับประกาศนียบัตรวิชาชีพ (ปวช.) และระดับประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.)'
    : 'Phuwiang Bundit Technological College was applied for establishment by Ms. Nanthawan Khumbua, who also serves as Director of the educational institution, with Dr. Naphaphat Kongsiriborvonkul as School Manager. It opened for instruction in academic year B.E. 2567. The school was established under the Private School Act B.E. 2550, as amended (No. 2) B.E. 2554. Phuwiang Bundit Technological College is a private in-system vocational school under the Office of the Vocational Education Commission, Ministry of Education. It is committed to serving people in the community around Tambon Phu Wiang, Phu Wiang District, Khon Kaen Province and nearby areas as a school providing vocational education specifically, so that graduates can practice their professions and pursue further study at higher levels. It offers the Vocational Certificate (Voc. Cert.) and High Vocational Certificate (Dip.) levels.';

  // Timeline milestones documented in the supplied pages
  const timelineMilestones = lang === 'th' ? [
    {
      year: 'พ.ศ. 2550 · 2554',
      title: 'กรอบกฎหมายการจัดตั้งสถานศึกษา',
      desc: 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต เป็นโรงเรียนเอกชนในระบบ ประเภทอาชีวศึกษา จัดตั้งขึ้นตามพระราชบัญญัติโรงเรียนเอกชน พ.ศ. 2550 แก้ไขเพิ่มเติม (ฉบับที่ 2) พ.ศ. 2554 สังกัดสำนักงานคณะกรรมการการอาชีวศึกษา กระทรวงศึกษาธิการ'
    },
    {
      year: '1 พฤษภาคม 2567',
      title: 'คณะผู้บริหารเริ่มดำรงตำแหน่ง',
      desc: 'นางสาวนันทวรรณ คุ้มบัว เป็นผู้รับใบอนุญาตและผู้อำนวยการสถานศึกษา และ ดร. ณภาภัช ก้องสิริบวรกุล เป็นผู้จัดการโรงเรียน (เอกสารหน้า 9 ระบุวาระการดำรงตำแหน่ง 1 พฤษภาคม 2567–ปัจจุบัน)'
    },
    {
      year: 'ปีการศึกษา 2567',
      title: 'เปิดทำการเรียนการสอน',
      desc: 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต เปิดทำการเรียนการสอนในปีการศึกษา 2567 มุ่งมั่นให้บริการประชาชนในชุมชนแถบบริเวณตำบลภูเวียง อำเภอภูเวียง จังหวัดขอนแก่น และบริเวณใกล้เคียง เป็นโรงเรียนที่จัดการศึกษาด้านวิชาชีพโดยเฉพาะ เพื่อให้ผู้สำเร็จการศึกษาสามารถประกอบวิชาชีพ และศึกษาต่อในระดับสูงได้ เปิดสอนระดับประกาศนียบัตรวิชาชีพ (ปวช.) และระดับประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.)'
    }
  ] : [
    {
      year: 'B.E. 2550 · 2554',
      title: 'Legal Framework for Establishment',
      desc: 'The college is a private in-system vocational school established under the Private School Act B.E. 2550, as amended (No. 2) B.E. 2554, under the Office of the Vocational Education Commission, Ministry of Education.'
    },
    {
      year: '1 May B.E. 2567',
      title: 'College Leadership Took Office',
      desc: 'นางสาวนันทวรรณ คุ้มบัว serves as license holder and director of the educational institution, and ดร. ณภาภัช ก้องสิริบวรกุล as school manager (page 9 gives the term 1 May B.E. 2567–present).'
    },
    {
      year: 'Academic Year B.E. 2567',
      title: 'Instruction Commenced',
      desc: 'The college opened for instruction in academic year B.E. 2567, committed to serving people in the community around Tambon Phu Wiang, Phu Wiang District, Khon Kaen Province and nearby areas as a school providing vocational education specifically, enabling graduates to practice their professions and pursue further study at higher levels. It offers Vocational Certificate (Voc. Cert.) and High Vocational Certificate (Dip.) levels.'
    }
  ];

  return (
    <div className="min-h-screen font-sans bg-slate-50 dark:bg-[#0b132b] text-slate-800 dark:text-slate-100 transition-colors">
      <Header />

      {/* ═════════════════════════════════════════════════════════════════
          OFFICIAL INSTITUTIONAL HERO HEADER
          ═════════════════════════════════════════════════════════════════ */}
      <section className="relative pt-10 sm:pt-14 md:pt-16 pb-14 md:pb-16 overflow-hidden bg-gradient-to-b from-[#2A070B] via-[#160812] to-[#0b132b] text-white border-b border-white/10">
        <div className="container mx-auto px-4 max-w-6xl relative z-10">
          {/* Formal Breadcrumbs — Left aligned */}
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-8">
            <Link to="/" className="hover:text-white transition-colors">{lang === 'th' ? 'หน้าหลัก' : 'Home'}</Link>
            <ChevronRight size={13} className="text-slate-500" />
            <span className="text-amber-400 font-medium">{lang === 'th' ? 'ข้อมูลทั่วไปและประวัติวิทยาลัย' : 'College Profile'}</span>
          </div>

          {/* Official Emblem & Institution Names — Asymmetric Institutional Masthead */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-10">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 text-left">
              <img
                src={logo}
                alt="ตราสัญลักษณ์วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต"
                className="w-20 h-20 sm:w-24 sm:h-24 object-contain drop-shadow-md shrink-0"
              />
              <div className="space-y-1.5">
                <p className="text-xs sm:text-sm font-medium text-amber-300/90 tracking-wide">
                  {lang === 'th'
                    ? 'สังกัดสำนักงานคณะกรรมการการอาชีวศึกษา (สอศ.)'
                    : 'Office of the Vocational Education Commission'}
                </p>
                <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white font-display leading-tight">
                  {lang === 'th' ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต' : 'Phuwiang Bundit Technological College'}
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl pt-0.5 leading-relaxed">
                  {lang === 'th'
                    ? 'PHUWIANG BUNDIT TECHNOLOGICAL COLLEGE (P-BAC) • อำเภอภูเวียง จังหวัดขอนแก่น'
                    : 'PHUWIANG BUNDIT TECHNOLOGICAL COLLEGE (P-BAC) • Phu Wiang, Khon Kaen'}
                </p>
              </div>
            </div>
          </div>

          {/* Quick Jump Underline Navigation */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-5 border-t border-white/10 text-xs sm:text-sm">
            {[
              { id: 'profile', labelTh: 'ข้อมูลทั่วไป', labelEn: 'Overview' },
              { id: 'director', labelTh: 'คณะผู้บริหาร', labelEn: 'Leadership' },
              { id: 'philosophy', labelTh: 'ปรัชญา & วิสัยทัศน์', labelEn: 'Philosophy & Vision' },
              { id: 'history', labelTh: 'ประวัติความเป็นมา', labelEn: 'History' },
              { id: 'community', labelTh: 'บริบทชุมชน', labelEn: 'Community' },
              { id: 'structure', labelTh: 'คณะกรรมการบริหาร', labelEn: 'Board of Directors' },
              { id: 'data', labelTh: 'บุคลากรและแผนรับนักเรียน', labelEn: 'Staff & Enrollment' },
              { id: 'curriculum', labelTh: 'หลักสูตรที่เปิดสอน', labelEn: 'Curriculum' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id as any);
                  const el = document.getElementById(tab.id);
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={`pb-2 border-b-2 font-medium transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-amber-400 text-amber-300 font-bold'
                    : 'border-transparent text-slate-300 hover:text-white'
                }`}
              >
                {lang === 'th' ? tab.labelTh : tab.labelEn}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 1: OVERVIEW & GENERAL INFORMATION (ข้อมูลทั่วไป)
          ═════════════════════════════════════════════════════════════════ */}
      <section id="profile" className="py-16 md:py-24 scroll-mt-24 bg-slate-50 dark:bg-[#0b132b]">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* College Campus Photo */}
            <div className="lg:col-span-5 relative group">
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                <img
                  src={aboutImg}
                  alt="อาคารและบรรยากาศวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต"
                  className="w-full h-80 sm:h-96 object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
                <div className="absolute bottom-5 left-5 right-5 text-white text-left">
                  <p className="text-xs font-semibold text-amber-300">
                    วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต
                  </p>
                  <p className="text-xs text-slate-200 font-light mt-0.5">
                    ตำบลภูเวียง อำเภอภูเวียง จังหวัดขอนแก่น
                  </p>
                </div>
              </div>
            </div>

            {/* Institutional Information & Facts — Open Editorial Layout */}
            <div className="lg:col-span-7 text-left space-y-6">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white leading-tight font-display">
                {lang === 'th'
                  ? 'โรงเรียนเอกชนในระบบ ประเภทอาชีวศึกษา สังกัดสำนักงานคณะกรรมการการอาชีวศึกษา'
                  : 'A Private In-System Vocational School under the Office of the Vocational Education Commission'}
              </h2>

              <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-sm sm:text-base max-w-2xl">
                {lang === 'th'
                  ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต เป็นโรงเรียนเอกชนในระบบ ประเภทอาชีวศึกษา สังกัดสำนักงานคณะกรรมการการอาชีวศึกษา กระทรวงศึกษาธิการ จัดตั้งขึ้นตามพระราชบัญญัติโรงเรียนเอกชน พ.ศ. 2550 แก้ไขเพิ่มเติม (ฉบับที่ 2) พ.ศ. 2554 โดยมุ่งให้บริการประชาชนในชุมชนแถบตำบลภูเวียง อำเภอภูเวียง จังหวัดขอนแก่น และบริเวณใกล้เคียงได้รับการศึกษาวิชาชีพเฉพาะ เพื่อให้ผู้สำเร็จการศึกษาสามารถประกอบวิชาชีพและศึกษาต่อในระดับที่สูงขึ้นได้ เปิดสอนระดับประกาศนียบัตรวิชาชีพ (ปวช.) และประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.)'
                  : 'Phuwiang Bundit Technological College is a private in-system vocational school under the Office of the Vocational Education Commission, Ministry of Education. It was established under the Private School Act B.E. 2550, as amended (No. 2) B.E. 2554, to provide vocational education to residents of Tambon Phu Wiang, Phu Wiang District, Khon Kaen Province and nearby areas so that graduates can practice their professions and pursue further study. It offers Vocational Certificate (Voc. Cert.) and High Vocational Certificate (Dip.) levels.'}
              </p>

              {/* Official Credentials — Hairline-separated rows (No card boxes) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 pt-4">
                {profileFacts.map((fact, idx) => (
                  <div key={idx} className="py-4 border-t border-slate-200 dark:border-white/10">
                    <h4 className="text-xs font-bold text-slate-500 dark:text-amber-400/90 uppercase tracking-wide">
                      {fact.label}
                    </h4>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1">
                      {fact.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 2: DIRECTOR'S OFFICIAL ADDRESS — Deep Maroon Rhythm Band
          ═════════════════════════════════════════════════════════════════ */}
      <section id="director" className="py-20 bg-[#23060A] text-white border-y border-white/10 scroll-mt-24 relative overflow-hidden">
        <div className="absolute right-0 bottom-0 translate-x-16 translate-y-16 w-96 h-96 opacity-[0.06] pointer-events-none">
          <img src={logo} alt="ตราสัญลักษณ์" className="w-full h-full object-contain" />
        </div>

        <div className="container mx-auto px-4 max-w-5xl relative z-10 text-left">
          <div className="border-l-2 border-amber-400/80 pl-6 sm:pl-10 space-y-8">
            <p className="text-xs font-semibold tracking-widest uppercase text-amber-300">
              {lang === 'th' ? 'คณะผู้บริหารวิทยาลัย' : 'COLLEGE LEADERSHIP'}
            </p>

            <div className="space-y-2">
              <h3 className="text-xl sm:text-3xl md:text-4xl font-bold text-white leading-snug font-display">
                นางสาวนันทวรรณ คุ้มบัว
              </h3>
              <p className="text-sm sm:text-base font-medium text-amber-300">
                {lang === 'th' ? 'ผู้รับใบอนุญาตและผู้อำนวยการวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต' : 'License Holder and Director, Phuwiang Bundit Technological College'}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 max-w-3xl text-sm">
              <div className="border-t border-white/15 pt-3">
                <p className="text-[11px] uppercase tracking-wider text-amber-300/80">
                  {lang === 'th' ? 'วุฒิการศึกษาสูงสุด' : 'Highest Qualification'}
                </p>
                <p className="text-slate-200 mt-1">
                  {lang === 'th' ? 'ปริญญาโท สาขาการบริหารการศึกษา' : "Master's Degree in Educational Administration"}
                </p>
              </div>
              <div className="border-t border-white/15 pt-3">
                <p className="text-[11px] uppercase tracking-wider text-amber-300/80">
                  {lang === 'th' ? 'ดำรงตำแหน่งตั้งแต่' : 'Serving Since'}
                </p>
                <p className="text-slate-200 mt-1">
                  {lang === 'th' ? '1 พฤษภาคม 2567' : '1 May B.E. 2567'}
                </p>
              </div>
            </div>

            <div className="max-w-3xl border-t border-white/15 pt-5 space-y-2">
              <p className="text-[11px] uppercase tracking-wider text-amber-300/80">
                {lang === 'th' ? 'ผู้จัดการ' : 'MANAGER'}
              </p>
              <h4 className="text-base sm:text-lg font-bold text-white">
                ดร. ณภาภัช ก้องสิริบวรกุล
              </h4>
              <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
                {lang === 'th'
                  ? 'วุฒิการศึกษาสูงสุด ปริญญาเอก สาขาการบริหารการศึกษา · ดำรงตำแหน่งตั้งแต่ 1 พฤษภาคม 2567'
                  : 'Highest qualification: Doctorate in Educational Administration · Serving since 1 May 2567'}
              </p>
            </div>

            <p className="text-xs text-slate-300/70 leading-relaxed max-w-3xl">
              {lang === 'th'
                ? 'ข้อมูลคณะผู้บริหารตามเอกสารข้อมูลพื้นฐาน วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (หน้า 9) · วาระการดำรงตำแหน่ง 1 พฤษภาคม 2567–ปัจจุบัน'
                : 'Leadership information from the Basic Information Document of Phuwiang Bundit Technological College (page 9) · Term 1 May B.E. 2567–present.'}
            </p>

            <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h4 className="text-base font-bold text-white">{lang === 'th' ? 'คณะกรรมการบริหารสถานศึกษา' : 'Institutional Board of Directors'}</h4>
                <p className="text-xs text-amber-300 font-medium mt-0.5">{lang === 'th' ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)' : 'Phuwiang Bundit Technological College (P-BAC)'}</p>
              </div>

              <Link
                to="/teachers"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
              >
                <span>{lang === 'th' ? 'ดูทำเนียบคณะกรรมการบริหารและคณาจารย์' : 'Board & Faculty Directory'}</span>
                <ChevronRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 3: PHILOSOPHY, VISION, IDENTITY, MISSION (De-cardified)
          ═════════════════════════════════════════════════════════════════ */}
      <section id="philosophy" className="py-20 md:py-24 scroll-mt-24 bg-slate-50 dark:bg-[#0b132b]">
        <div className="container mx-auto px-4 max-w-6xl text-left space-y-16">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white font-display">
              {lang === 'th' ? 'ปรัชญา วิสัยทัศน์ และอัตลักษณ์' : 'Philosophy, Vision & Identity'}
            </h2>
            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
              {lang === 'th' ? 'หลักการพื้นฐานที่ยึดถือในการจัดการศึกษาของวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต' : 'Guiding principles of Phuwiang Bundit Technological College'}
            </p>
          </div>

          {/* 3-Column Open Editorial Layout (No cards, no icon squares) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 md:divide-x divide-slate-200 dark:divide-white/10 border-t border-slate-200 dark:border-white/10 pt-8">
            <div className="md:pr-8 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#8b0000] dark:text-amber-400">
                {lang === 'th' ? 'ปรัชญาของวิทยาลัย' : 'PHILOSOPHY'}
              </p>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                {lang === 'th'
                  ? 'เพิ่มพูนความรู้ คู่คุณธรรม นำเทคโนโลยี สู่ชุมชน'
                  : 'Enhance knowledge and morality; bring technology to the community.'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {lang === 'th'
                  ? 'ปรัชญาวิทยาลัย ตามเอกสารข้อมูลพื้นฐาน (หน้า 5)'
                  : 'College philosophy as stated in the Basic Information Document (page 5).'}
              </p>
            </div>

            <div className="md:px-8 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#8b0000] dark:text-amber-400">
                {lang === 'th' ? 'วิสัยทัศน์' : 'VISION'}
              </p>
              <p className="text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                {lang === 'th'
                  ? 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต มุ่งจัดการศึกษาด้านวิชาชีพให้ผู้เรียนมีคุณภาพควบคู่คุณธรรม สถานประกอบการและชุมชนมีส่วนร่วมในการจัดการศึกษา พัฒนาบุคลากรอย่างต่อเนื่องและก้าวทันเทคโนโลยี มุ่งสู่ความมั่นคง มั่งคั่ง และยั่งยืน'
                  : 'Phuwiang Bundit Technological College aims to provide vocational education that develops quality learners with morality, involves enterprises and the community in education management, continuously develops personnel to keep pace with technology, and moves toward stability, prosperity, and sustainability.'}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {lang === 'th'
                  ? 'วิสัยทัศน์ ตามเอกสารข้อมูลพื้นฐาน (หน้า 5)'
                  : 'Vision as stated in the Basic Information Document (page 5).'}
              </p>
            </div>

            <div className="md:pl-8 space-y-4">
              <p className="text-xs font-bold uppercase tracking-widest text-[#8b0000] dark:text-amber-400">
                {lang === 'th' ? 'อัตลักษณ์และเอกลักษณ์' : 'IDENTITY & UNIQUENESS'}
              </p>
              <div>
                <h4 className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {lang === 'th' ? 'อัตลักษณ์' : 'Identity'}
                </h4>
                <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                  {lang === 'th' ? 'ทักษะดี มีงานทำ' : 'Skilled and Employed'}
                </p>
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-white/10">
                <h4 className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {lang === 'th' ? 'เอกลักษณ์' : 'Uniqueness'}
                </h4>
                <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                  {lang === 'th' ? 'สถานศึกษาอาชีวศึกษาแห่งความสุข' : 'A Happy Vocational Education Institution'}
                </p>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {lang === 'th'
                  ? 'อัตลักษณ์และเอกลักษณ์ ตามเอกสารข้อมูลพื้นฐาน (หน้า 6)'
                  : 'Identity and uniqueness as stated in the Basic Information Document (page 6).'}
              </p>
            </div>
          </div>

          {/* Missions — documented entries only (pages 5–6; Mission 3 is cropped) */}
          <div className="pt-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-300 dark:border-white/15">
              <div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white font-display">
                  {lang === 'th' ? 'พันธกิจของวิทยาลัย' : 'Institutional Missions'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  {lang === 'th' ? 'พันธกิจที่ปรากฏในเอกสารข้อมูลพื้นฐาน (หน้า 5–6)' : 'Missions shown in the Basic Information Document (pages 5–6)'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12">
              {missions.map((m) => (
                <div
                  key={m.no}
                  className="py-6 border-b border-slate-200 dark:border-white/10 flex items-start gap-5 text-left"
                >
                  <span className="text-2xl sm:text-3xl font-extrabold text-[#8b0000] dark:text-amber-400/90 font-mono leading-none shrink-0 pt-0.5">
                    {m.no}
                  </span>
                  <div className="space-y-3">
                    <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {m.title}
                    </h4>
                    {m.strategies.length > 0 && (
                      <ul className="space-y-2">
                        {m.strategies.map((strategy, i) => (
                          <li key={i} className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed flex flex-col gap-0.5">
                            <span className="text-[11px] font-bold uppercase tracking-wide text-[#8b0000]/80 dark:text-amber-400/80">
                              {lang === 'th' ? `กลยุทธ์ที่ ${i + 1}` : `Strategy ${i + 1}`}
                            </span>
                            <span>{strategy}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {m.note && (
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed border-l-2 border-amber-400/70 pl-3">
                        {m.note}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 4: KEY INSTITUTIONAL FACTS — Verified from pages 5–11
          ═════════════════════════════════════════════════════════════════ */}
      <section className="py-16 md:py-20 bg-gradient-to-r from-[#26070B] via-[#3A0A11] to-[#26070B] text-white border-y border-white/10">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 mb-12 text-left">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
              {lang === 'th' ? 'ข้อเท็จจริงสำคัญของวิทยาลัย' : 'Key Institutional Facts'}
            </h2>
            <p className="text-xs sm:text-sm text-amber-200/80">
              {lang === 'th' ? 'ตามเอกสารข้อมูลพื้นฐาน วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (หน้า 5–11)' : 'From the Basic Information Document (pages 5–11)'}
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
            {keyFacts.map((fact, i) => (
              <div
                key={i}
                className="py-6 lg:py-2 lg:px-8 first:lg:pl-0 last:lg:pr-0 text-left space-y-1.5"
              >
                <div className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white font-mono tracking-tight leading-tight">
                  {fact.value}
                </div>
                <div className="text-sm font-bold text-amber-300">
                  {fact.label}
                </div>
                <div className="text-xs text-slate-300/80 font-light leading-relaxed">
                  {fact.sublabel}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 5: HISTORY & MILESTONES (ประวัติความเป็นมา)
          ═════════════════════════════════════════════════════════════════ */}
      <section id="history" className="py-20 md:py-24 scroll-mt-24 bg-slate-50 dark:bg-[#0b132b]">
        <div className="container mx-auto px-4 max-w-5xl text-left space-y-10">
          <div className="max-w-2xl space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-display">
              {lang === 'th' ? 'ประวัติความเป็นมา' : 'College History'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {lang === 'th' ? 'ประวัติความเป็นมาและข้อมูลการเปิดทำการเรียนการสอนตามเอกสารข้อมูลพื้นฐาน' : 'Documented history and commencement details from the Basic Information Document'}
            </p>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-white/10 border-t border-b border-slate-200 dark:border-white/10">
            {timelineMilestones.map((item, idx) => (
              <div key={idx} className="py-6 sm:py-7 grid sm:grid-cols-12 gap-3 sm:gap-6 items-baseline">
                <span className="sm:col-span-3 text-sm sm:text-base font-bold text-[#8b0000] dark:text-amber-400 font-mono tracking-wide">
                  {item.year}
                </span>
                <div className="sm:col-span-9 space-y-1.5">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="border-l-2 border-amber-400/70 pl-4 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-[#8b0000] dark:text-amber-400">
              {lang === 'th' ? 'ข้อความประวัติความเป็นมา (เอกสารหน้า 6–7)' : 'History text (document pages 6–7)'}
            </p>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {historyExcerpt}
            </p>
          </div>

          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed border-l-2 border-amber-400/70 pl-4">
            {lang === 'th'
              ? 'หมายเหตุ: เอกสารหน้า 6–7 กล่าวถึงประวัติความเป็นมาโดยไม่ปรากฏวันที่ออกใบอนุญาตจัดตั้ง จึงไม่ระบุวันที่ดังกล่าว'
              : 'Note: The history on pages 6–7 does not state the date the establishment licence was issued, so no such date is given.'}
          </p>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 5B: COMMUNITY CONTEXT (สภาพชุมชน สภาพเศรษฐกิจ สภาพสังคม)
          ═════════════════════════════════════════════════════════════════ */}
      <section id="community" className="py-20 md:py-24 scroll-mt-24 bg-white dark:bg-[#0b132b] border-y border-slate-200 dark:border-white/10">
        <div className="container mx-auto px-4 max-w-6xl text-left space-y-10">
          <div className="max-w-3xl space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-display">
              {lang === 'th' ? 'สภาพชุมชน สภาพเศรษฐกิจ และสภาพสังคม' : 'Community, Economic, and Social Context'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {lang === 'th' ? 'ข้อมูลจากเอกสารข้อมูลพื้นฐาน วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (หน้า 7)' : 'From the Basic Information Document, page 7'}
            </p>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-white/10 border-t border-b border-slate-200 dark:border-white/10">
            {communitySections.map((section, idx) => (
              <div key={idx} className="py-6 space-y-3">
                <h3 className="text-sm sm:text-base font-bold text-[#8b0000] dark:text-amber-400">
                  {section.title}
                </h3>
                {section.intro && (
                  <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed">
                    {section.intro}
                  </p>
                )}
                {section.paragraphs.map((paragraph, pIdx) => (
                  <p key={pIdx} className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {paragraph}
                  </p>
                ))}
                {section.highlights && (
                  <div className="flex flex-wrap gap-x-8 gap-y-3 pt-1.5">
                    {section.highlights.map((highlight, hIdx) => (
                      <div key={hIdx} className="border-l-2 border-amber-400/70 pl-3">
                        <div className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                          {highlight.value}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {highlight.label}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed border-l-2 border-amber-400/70 pl-4">
            {lang === 'th'
              ? 'ข้อมูลสภาพสังคม สภาพเศรษฐกิจ และข้อมูลของผู้ปกครอง จากเอกสารข้อมูลพื้นฐาน หน้า 7 (หัวข้อ 2.2)'
              : 'Social, economic, and guardian information from the Basic Information Document, page 7 (section 2.2).'}
          </p>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 6: EMBLEMS & COLLEGE COLORS (ตราสัญลักษณ์และสีประจำ)
          ═════════════════════════════════════════════════════════════════ */}
      <section className="py-16 md:py-20 bg-slate-100/70 dark:bg-[#0f1936] border-y border-slate-200 dark:border-white/10">
        <div className="container mx-auto px-4 max-w-6xl text-left space-y-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-display">
            {lang === 'th' ? 'ตราสัญลักษณ์และสีประจำวิทยาลัย' : 'College Seal & Official Colors'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-14 items-start pt-2 border-t border-slate-200 dark:border-white/10">
            {/* College Seal Details — Open layout */}
            <div className="pt-6 flex flex-col sm:flex-row items-start gap-6">
              <img
                src={logo}
                alt="ตราสัญลักษณ์ P-BAC"
                className="w-24 h-24 sm:w-28 sm:h-28 object-contain shrink-0 drop-shadow-md"
              />
              <div className="space-y-2 text-left">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {lang === 'th' ? 'ตราสัญลักษณ์วิทยาลัย' : 'Official College Seal'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {lang === 'th'
                    ? 'ตราสัญลักษณ์รูปดอกบัวโผล่พ้นน้ำ บ่งบอกถึงปัญญาอันบริสุทธิ์ การเบ่งบานแห่งความรู้ ล้อมรอบด้วยวงล้อเทคโนโลยี แสดงถึงความก้าวหน้าและการพัฒนางานอาชีวศึกษาอย่างไม่หยุดยั้ง'
                    : 'The lotus emblem symbolizes pure wisdom and enlightenment, encapsulated within a technological gear representing progressive vocational excellence.'}
                </p>
              </div>
            </div>

            {/* Official Colors — Clean swatch rows */}
            <div className="pt-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {lang === 'th' ? 'สีประจำวิทยาลัย' : 'Official Colors'}
              </h3>

              <div className="divide-y divide-slate-200 dark:divide-white/10 border-t border-b border-slate-200 dark:border-white/10">
                <div className="flex items-center gap-4 py-4">
                  <div className="w-10 h-10 rounded-full bg-[#8b0000] shrink-0 ring-1 ring-white/20" />
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {lang === 'th' ? 'สีแดงเลือดหมู (Crimson)' : 'Crimson Red'}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {lang === 'th' ? 'ความเสียสละ ความเข้มแข็ง และความมุ่งมั่นในสายวิชาชีพ' : 'Symbolizes sacrifice, courage, and professional determination.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 py-4">
                  <div className="w-10 h-10 rounded-full bg-gold-500 shrink-0 ring-1 ring-white/20" />
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {lang === 'th' ? 'สีทอง (Gold)' : 'Golden Yellow'}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {lang === 'th' ? 'ความเจริญรุ่งเรือง ปัญญาอันล้ำค่า และความสำเร็จอันทรงเกียรติ' : 'Represents prosperity, valuable intellect, and dignified achievement.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed border-l-2 border-amber-400/70 pl-4">
            {lang === 'th'
              ? 'หมายเหตุ: รายละเอียดตราสัญลักษณ์และสีประจำวิทยาลัยเป็นข้อมูลเดิมของเว็บไซต์ ยังไม่พบข้อความยืนยันในเอกสารข้อมูลพื้นฐานหน้า 5–11 ที่ได้รับในครั้งนี้ จึงคงข้อความเดิมไว้และรอการยืนยันจากวิทยาลัย'
              : 'Note: The seal and official color descriptions are existing website content. No confirming text appears in the supplied Basic Information Document pages 5–11, so they are retained pending confirmation from the college.'}
          </p>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 7: INSTITUTIONAL BOARD OF DIRECTORS — Formal Horizontal Rows
          ═════════════════════════════════════════════════════════════════ */}
      <section id="structure" className="py-20 md:py-24 scroll-mt-24 bg-slate-50 dark:bg-[#0b132b]">
        <div className="container mx-auto px-4 max-w-6xl text-left space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-display">
                {lang === 'th' ? 'คณะกรรมการบริหารสถานศึกษา' : 'Institutional Board of Directors'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {lang === 'th'
                  ? 'คณะกรรมการบริหารสถานศึกษาชุดปัจจุบัน ตามที่ตราสารจัดตั้งของสถานศึกษากำหนด (เอกสารหน้า 9 · วาระการดำรงตำแหน่ง 1 พฤษภาคม 2567–ปัจจุบัน)'
                  : 'Current institutional board as specified in the college establishment charter (document page 9 · term 1 May B.E. 2567–present).'}
              </p>
            </div>
            <Link
              to="/teachers"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#8b0000] dark:text-amber-400 hover:underline shrink-0"
            >
              <span>{lang === 'th' ? 'ดูทำเนียบคณะกรรมการบริหารและคณาจารย์' : 'View Board & Faculty Directory'}</span>
              <ChevronRight size={15} />
            </Link>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-white/10 border-t border-b border-slate-200 dark:border-white/10">
            {boardMembers.map((member, idx) => (
              <div
                key={idx}
                className="py-6 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-baseline hover:bg-slate-100/60 dark:hover:bg-white/[0.02] px-2 -mx-2 rounded-lg transition-colors"
              >
                <div className="md:col-span-4 flex items-baseline gap-3">
                  <span className="text-xs font-mono font-bold text-slate-400 dark:text-slate-500">
                    {member.no}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {member.name}
                  </h3>
                </div>
                <p className="md:col-span-3 text-xs sm:text-sm font-semibold text-[#8b0000] dark:text-amber-400">
                  {member.role}
                </p>
                <div className="md:col-span-5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed space-y-1">
                  <p className="font-medium text-slate-700 dark:text-slate-300">
                    {member.position}
                  </p>
                  {member.qualification && (
                    <p>{member.qualification}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 7B: CURRENT INSTITUTIONAL DATA — pages 8, 10–11
          ═════════════════════════════════════════════════════════════════ */}
      <section id="data" className="py-20 md:py-24 scroll-mt-24 bg-white dark:bg-[#0b132b] border-t border-slate-200 dark:border-white/10">
        <div className="container mx-auto px-4 max-w-6xl text-left space-y-16">
          <div className="max-w-3xl space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-widest text-[#8b0000] dark:text-amber-400">
              {lang === 'th' ? 'ส่วนที่ 3 ข้อมูลปัจจุบันของสถานศึกษา' : 'Part 3: Current Institutional Data'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-display">
              {lang === 'th' ? 'โครงสร้างการบริหาร จำนวนบุคลากร และแผนการรับนักเรียน นักศึกษา' : 'Governance, Staffing, and Enrollment Plan'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {lang === 'th'
                ? 'ข้อมูลจากเอกสารข้อมูลพื้นฐาน วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (หน้า 8, 10 และ 11)'
                : 'From the Basic Information Document of Phuwiang Bundit Technological College (pages 8, 10, and 11)'}
            </p>
          </div>

          {/* 3.1 Organization structure */}
          <div className="space-y-6">
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white font-display">
                3.1 {lang === 'th' ? 'แผนภูมิการบริหารของสถานศึกษา' : 'Institutional Administration Chart'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'th'
                  ? 'ตามเอกสารข้อมูลพื้นฐาน หน้า 8 (แสดงเฉพาะตำแหน่งและหน่วยงาน ไม่มีรายชื่อบุคคลในส่วนนี้)'
                  : 'Basic Information Document, page 8 (positions and work units only; no individual names appear in this chart)'}
              </p>
            </div>

            <div className="border-t border-slate-200 dark:border-white/10 pt-5 space-y-3">
              <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                {lang === 'th' ? 'ผู้รับใบอนุญาต → ผู้จัดการ → ผู้อำนวยการ' : 'Licence Holder → Manager → Director'}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'th'
                  ? 'คณะกรรมการบริหารสถานศึกษาเชื่อมโยงกับผู้อำนวยการ และภายใต้ผู้อำนวยการมีรองผู้อำนวยการ 4 ฝ่าย ดังนี้'
                  : 'The Institutional Board of Directors is linked to the Director. Four deputy directors report under the Director, as follows.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
              {orgUnits.map((unit, idx) => (
                <div key={idx} className="border-t border-slate-200 dark:border-white/10 pt-4 space-y-3">
                  <h4 className="text-sm font-bold text-[#8b0000] dark:text-amber-400 leading-snug">
                    {unit.title}
                  </h4>
                  <ul className="space-y-1.5">
                    {unit.units.map((item, itemIdx) => (
                      <li key={itemIdx} className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed flex gap-2">
                        <span className="text-amber-500 shrink-0 select-none">–</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* 3.3 Staff summary */}
          <div className="space-y-5">
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white font-display leading-snug">
                3.3 {lang === 'th' ? 'จำนวนครู / บุคลากรทางการศึกษา / บุคลากรอื่น ๆ' : 'Teachers / Educational Personnel / Other Personnel'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'th'
                  ? '(ปีที่จัดทำรายงานสำรวจ ณ วันที่ 10 มิถุนายน 2568) — เอกสารหน้า 10'
                  : '(Survey report as of 10 June B.E. 2568) — document page 10'}
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-white/10">
              <table className="w-full min-w-[860px] border-collapse text-xs sm:text-sm">
                <thead className="bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200">
                  <tr>
                    {staffHeaderTop.map((header, idx) => (
                      <th key={idx} rowSpan={header.rowSpan} colSpan={header.colSpan} className="border border-slate-200 dark:border-white/10 px-3 py-2.5 font-bold text-center align-middle">
                        {header.label}
                      </th>
                    ))}
                  </tr>
                  <tr>
                    {staffHeaderSub.map((label, idx) => (
                      <th key={idx} className="border border-slate-200 dark:border-white/10 px-2.5 py-2 font-semibold text-center align-middle">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {staffRows.map((row, idx) => (
                    <tr key={idx} className={row.isTotal ? 'bg-slate-100/80 dark:bg-white/5 font-bold' : 'bg-white dark:bg-transparent'}>
                      <td className="border border-slate-200 dark:border-white/10 px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                        {row.label}
                      </td>
                      {row.values.map((value, vIdx) => (
                        <td key={vIdx} className="border border-slate-200 dark:border-white/10 px-2.5 py-2.5 text-center font-mono text-slate-700 dark:text-slate-200">
                          {value === '-' ? '–' : value}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-l-2 border-amber-400/70 pl-4 space-y-1.5">
              {staffDefinitions.map((definition, idx) => (
                <p key={idx} className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  {definition}
                </p>
              ))}
            </div>
          </div>

          {/* 3.4 Teachers by program */}
          <div className="space-y-5">
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white font-display">
                3.4 {lang === 'th' ? 'จำแนกครูตามสาขาวิชา/สาขางาน' : 'Teachers by Program / Field of Study'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'th' ? 'เอกสารข้อมูลพื้นฐาน หน้า 10–11' : 'Basic Information Document, pages 10–11'}
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-white/10">
              <table className="w-full min-w-[860px] border-collapse text-xs sm:text-sm">
                <thead className="bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200">
                  <tr>
                    {teacherHeaderTop.map((header, idx) => (
                      <th key={idx} rowSpan={header.rowSpan} colSpan={header.colSpan} className="border border-slate-200 dark:border-white/10 px-3 py-2.5 font-bold text-center align-middle">
                        {header.label}
                      </th>
                    ))}
                  </tr>
                  <tr>
                    {staffHeaderSub.map((label, idx) => (
                      <th key={idx} className="border border-slate-200 dark:border-white/10 px-2.5 py-2 font-semibold text-center align-middle">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {teacherProgramRows.map((row, idx) => (
                    row.kind === 'group' ? (
                      <tr key={idx} className="bg-slate-100/80 dark:bg-white/5">
                        <td colSpan={10} className="border border-slate-200 dark:border-white/10 px-3 py-2.5 font-bold text-slate-800 dark:text-slate-200">
                          {row.label}
                        </td>
                      </tr>
                    ) : (
                      <tr key={idx} className="bg-white dark:bg-transparent">
                        <td className="border border-slate-200 dark:border-white/10 px-3 py-2.5 text-slate-800 dark:text-slate-200">
                          {row.label}
                        </td>
                        {row.values.map((value, vIdx) => (
                          <td key={vIdx} className="border border-slate-200 dark:border-white/10 px-2.5 py-2.5 text-center font-mono text-slate-700 dark:text-slate-200">
                            {value === '-' ? '–' : value}
                          </td>
                        ))}
                      </tr>
                    )
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed border-l-2 border-amber-400/70 pl-4">
              {lang === 'th'
                ? 'หมายเหตุ: เมื่อรวมตัวเลขในตาราง 3.4 ทั้ง 4 สาขาวิชาได้ 10 คน ขณะที่ตาราง 3.3 ระบุครู 11 คน โดยเอกสารไม่แสดงคำอธิบายส่วนต่างดังกล่าว และแผนภูมิหน้า 8 ปรากฏตำแหน่งหัวหน้าสาขาคอมพิวเตอร์และหัวหน้าสาขาวิชาการบัญชี แต่ไม่มีข้อมูลจำนวนครูหรือแผนรับนักเรียนของทั้งสองสาขาในตาราง 3.4–3.5 ที่ได้รับ'
                : 'Note: The four programs in Table 3.4 total 10 teachers as printed, while Table 3.3 lists 11 teachers; the supplied pages give no explanation for the difference. The page 8 chart also lists heads of the Computer and Accounting departments, but no teacher counts or enrollment plans for those units appear in the supplied Tables 3.4–3.5.'}
            </p>
          </div>

          {/* 3.5 Enrollment plan AY 2568 */}
          <div className="space-y-5">
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white font-display">
                3.5 {lang === 'th' ? 'แผนการรับนักเรียน นักศึกษา ประจำปีการศึกษา 2568' : 'Student Enrollment Plan for Academic Year B.E. 2568'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'th' ? 'เอกสารข้อมูลพื้นฐาน หน้า 11' : 'Basic Information Document, page 11'}
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-white/10">
              <table className="w-full min-w-[720px] border-collapse text-xs sm:text-sm">
                <thead className="bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200">
                  <tr>
                    {enrollmentHeaders.map((header, idx) => (
                      <th key={idx} className="border border-slate-200 dark:border-white/10 px-3 py-2.5 font-bold text-center align-middle">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {enrollmentRows.map((row, idx) => (
                    <tr key={idx} className={row.isTotal ? 'bg-slate-100/80 dark:bg-white/5 font-bold' : 'bg-white dark:bg-transparent'}>
                      <td className="border border-slate-200 dark:border-white/10 px-3 py-2.5 text-slate-800 dark:text-slate-200">
                        {row.label}
                      </td>
                      {row.values.map((value, vIdx) => (
                        <td key={vIdx} className="border border-slate-200 dark:border-white/10 px-2.5 py-2.5 text-center font-mono text-slate-700 dark:text-slate-200">
                          {value === '-' ? '–' : value}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed border-l-2 border-amber-400/70 pl-4">
              {lang === 'th'
                ? 'ส่วนที่ยังไม่ครบถ้วน: เอกสารหน้า 11 ปรากฏหัวข้อ 3.6 “จำนวนผู้เรียนจำแนกตามหลักสูตร ประเภทวิชา/สาขาวิชา/สาขางาน และชั้นปี (ตามตารางสำรวจ ข้อมูล อน.2 ณ วันที่ 10 มิถุนายน 2568 ด้านล่าง)” แต่ตารางจำนวนผู้เรียนไม่ได้อยู่ในภาพถ่ายที่ได้รับ จึงยังไม่นำเสนอตัวเลขในส่วนนี้'
                : 'Still incomplete: page 11 shows the heading 3.6 “Number of learners by curriculum, vocational category/program/field and year level (per survey form อน.2 as of 10 June B.E. 2568 below),” but the learner-count table is not included in the supplied photos, so no figures for this section are presented.'}
            </p>
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 8: PROGRAMS OFFERED — Deep Maroon-Tinted List Band
          ═════════════════════════════════════════════════════════════════ */}
      <section id="curriculum" className="py-20 bg-[#1B070B] text-white border-t border-white/10 scroll-mt-24">
        <div className="container mx-auto px-4 max-w-6xl text-left space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
                {lang === 'th' ? 'สาขาวิชาที่เปิดสอน' : 'Programs Offered'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                {lang === 'th' ? 'เปิดสอนระดับประกาศนียบัตรวิชาชีพ (ปวช.) และประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.)' : 'Vocational Certificate (Voc. Cert.) and High Vocational Certificate (Dip.) levels'}
              </p>
            </div>
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-amber-300 hover:text-amber-200 transition-colors shrink-0"
            >
              <span>{lang === 'th' ? 'ดูรายละเอียดแผนการเรียน' : 'Explore Detailed Courses'}</span>
              <ChevronRight size={15} />
            </Link>
          </div>

          <div className="divide-y divide-white/10 border-t border-b border-white/10">
            {[
              { code: 'HOSP', nameTh: 'สาขาวิชาการจัดการงานบริการสถานพยาบาล', nameEn: 'Hospital Service Management', levels: 'ปวช.1–2 · ปวส.1–2' },
              { code: 'DBIZ', nameTh: 'สาขาวิชาเทคโนโลยีธุรกิจดิจิทัล', nameEn: 'Digital Business Technology', levels: 'ปวช.1–2' },
              { code: 'ELEC', nameTh: 'สาขาวิชาอิเล็กทรอนิกส์', nameEn: 'Electronics Technology', levels: 'ปวช.1–2' },
              { code: 'AUTO', nameTh: 'สาขาวิชาช่างยนต์', nameEn: 'Automotive Technology', levels: 'ปวช.1–2' },
            ].map((course, idx) => (
              <div
                key={idx}
                className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-6 items-baseline"
              >
                <span className="sm:col-span-2 text-xs font-mono font-bold tracking-widest text-amber-300">
                  {course.code}
                </span>
                <h4 className="sm:col-span-4 text-sm sm:text-base font-bold text-white">
                  {course.nameTh}
                </h4>
                <p className="sm:col-span-4 text-xs sm:text-sm text-slate-300 font-light">
                  {course.nameEn}
                </p>
                <span className="sm:col-span-2 sm:text-right text-xs font-medium text-amber-200">
                  {course.levels}
                </span>
              </div>
            ))}
          </div>

          <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed border-l-2 border-amber-400/70 pl-4">
            {lang === 'th'
              ? 'หมายเหตุ: รายการข้างต้นเป็น 4 สาขาวิชาที่ปรากฏในตาราง 3.4–3.5 (หน้า 10–11) โดยคอลัมน์ขวาแสดงชั้นปีที่มีแผนรับในปีการศึกษา 2568 ตามตาราง 3.5 เท่านั้น แผนภูมิหน้า 8 ปรากฏตำแหน่งหัวหน้าสาขาคอมพิวเตอร์และหัวหน้าสาขาวิชาการบัญชี แต่เอกสารที่ได้รับยังไม่มีข้อมูลจำนวนครู แผนรับนักเรียน หรือการยืนยันระดับที่เปิดสอนของสองสาขาดังกล่าว'
              : 'Note: The list above covers the four programs shown in Tables 3.4–3.5 (pages 10–11); the right-hand column shows only the year levels with an enrollment plan for academic year B.E. 2568 in Table 3.5. The page 8 chart lists heads of the Computer and Accounting departments, but the supplied pages provide no teacher counts, enrollment plan, or confirmation of levels offered for those two units.'}
          </p>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 9: OFFICIAL CONTACT & OFFICE HOURS
          ═════════════════════════════════════════════════════════════════ */}
      <section className="py-16 md:py-20 bg-slate-50 dark:bg-[#0b132b] border-t border-slate-200 dark:border-white/10">
        <div className="container mx-auto px-4 max-w-6xl text-left">
          <div className="grid md:grid-cols-12 gap-8 items-end">
            <div className="md:col-span-7 space-y-4">
              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white font-display">
                {lang === 'th' ? 'ติดต่อวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)' : 'Contact Phuwiang Bundit Technological College'}
              </h3>
              <div className="space-y-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                <div className="flex items-start gap-2.5">
                  <MapPin size={16} className="text-[#8b0000] dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>บ้านหนองหญ้าปล้อง ตำบลหนองกุงธนสาร อำเภอภูเวียง จังหวัดขอนแก่น 40150</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone size={16} className="text-[#8b0000] dark:text-amber-400 shrink-0" />
                  <span>โทรศัพท์: 089-552-6658</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail size={16} className="text-[#8b0000] dark:text-amber-400 shrink-0" />
                  <span>อีเมลทางการ: pbac.college@gmail.com</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Clock size={16} className="text-[#8b0000] dark:text-amber-400 shrink-0" />
                  <span>เวลาทำการ: จันทร์ - ศุกร์ 08:30 - 16:30 น. (เว้นวันหยุดราชการ)</span>
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed border-l-2 border-amber-400/70 pl-3">
                {lang === 'th'
                  ? 'หมายเหตุ: ที่อยู่ ช่องทางติดต่อ และเวลาทำการข้างต้นเป็นข้อมูลเดิมของเว็บไซต์ ยังอยู่ระหว่างการยืนยันจากวิทยาลัย และไม่ได้ใช้ข้อมูลติดต่อส่วนบุคคลจากเอกสารหน้า 9'
                  : 'Note: The address, contact channels, and office hours above are existing website information still pending confirmation from the college; personal contact details on page 9 are not used.'}
              </p>
            </div>

            <div className="md:col-span-5 flex flex-col sm:flex-row gap-3 md:justify-end">
              <Link
                to="/register"
                className="px-6 py-3 rounded-full bg-[#8b0000] hover:bg-[#6b0000] text-white font-bold text-xs sm:text-sm transition-all text-center shadow-md cursor-pointer"
              >
                {lang === 'th' ? 'สมัครเรียนออนไลน์ (ปวช./ปวส.)' : 'Apply for Admission'}
              </Link>
              <Link
                to="/downloads"
                className="px-6 py-3 rounded-full border border-slate-300 dark:border-white/20 hover:bg-slate-200/60 dark:hover:bg-white/10 text-slate-800 dark:text-white font-bold text-xs sm:text-sm transition-all text-center cursor-pointer"
              >
                {lang === 'th' ? 'ดาวน์โหลดเอกสารทางการ' : 'Official Documents'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
      <BackToTop />
    </div>
  );
};

export default AboutPage;
