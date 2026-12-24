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

type AboutTab = 'profile' | 'director' | 'philosophy' | 'history' | 'community' | 'structure' | 'curriculum';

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

  // Official institutional facts from the supplied Basic Information Document (pages 6–9)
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

  // Missions shown in the supplied document (page 8, partial)
  const missions = lang === 'th' ? [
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

  // Community context (page 7, partial)
  const communityFacts = lang === 'th' ? [
    {
      label: 'ที่ตั้งชุมชน',
      value: 'วิทยาลัยตั้งอยู่ในเขตเทศบาลตำบลภูเวียง อำเภอภูเวียง จังหวัดขอนแก่น มีการแบ่งออกเป็นหมู่บ้านต่าง ๆ แต่ละหมู่บ้านมีผู้ใหญ่บ้านเป็นตัวแทนหมู่บ้าน'
    },
    {
      label: 'ประชากร',
      value: 'ประมาณ 71,000 คน'
    },
    {
      label: 'ประเพณีและวัฒนธรรมท้องถิ่น',
      value: 'ประเพณีสงกรานต์ ประเพณีบุญบั้งไฟ และประเพณี/ศิลปวัฒนธรรมท้องถิ่นที่เป็นที่รู้จักโดยทั่วไป คือ บุญบั้งไฟ'
    },
    {
      label: 'สถานที่สำคัญใกล้เคียง',
      value: 'เทศบาลตำบลภูเวียง โรงเรียนอนุบาลศิริเนตร การไฟฟ้าส่วนภูมิภาคสาขาอำเภอภูเวียง บ้านเรือนที่อยู่อาศัย และร้านค้า'
    },
    {
      label: 'ศาสนา',
      value: 'ประชาชนส่วนใหญ่นับถือศาสนาพุทธ'
    },
    {
      label: 'สภาพสังคมของชุมชน',
      value: 'ครอบคลุมสังคม อุตสาหกรรม เกษตรกรรม ศิลปะ และวัฒนธรรมของชุมชน ฯลฯ'
    },
  ] : [
    {
      label: 'Community Setting',
      value: 'The college is located within the Thesaban Tambon Phu Wiang area, Phu Wiang District, Khon Kaen Province. The community is divided into villages, each represented by a village headman (phu yai ban).'
    },
    {
      label: 'Population',
      value: 'Approximately 71,000 people'
    },
    {
      label: 'Local Traditions and Culture',
      value: 'Songkran and Bun Bang Fai traditions; Bun Bang Fai is the local tradition and cultural practice widely known in the area.'
    },
    {
      label: 'Nearby Landmarks',
      value: 'Thesaban Tambon Phu Wiang, Anuban Sirinet School, the Provincial Electricity Authority Phu Wiang District Branch, residential housing, and shops.'
    },
    {
      label: 'Religion',
      value: 'Most residents are Buddhist.'
    },
    {
      label: 'Community Society',
      value: 'Includes social, industrial, agricultural, artistic, and cultural aspects of the community, among others.'
    },
  ];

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
      desc: 'นางสาวนันทวรรณ คุ้มบัว เป็นผู้รับใบอนุญาตและผู้อำนวยการสถานศึกษา และ ดร. ณภาภัช ก้องสิริบวรกุล เป็นผู้จัดการโรงเรียน'
    },
    {
      year: 'ปีการศึกษา 2567',
      title: 'เปิดทำการเรียนการสอน',
      desc: 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต เปิดทำการเรียนการสอนในปีการศึกษา 2567 มุ่งให้บริการประชาชนในชุมชนแถบตำบลภูเวียง อำเภอภูเวียง จังหวัดขอนแก่น และบริเวณใกล้เคียงได้รับการศึกษาวิชาชีพเฉพาะ เพื่อให้ผู้สำเร็จการศึกษาสามารถประกอบวิชาชีพและศึกษาต่อในระดับที่สูงขึ้นได้ เปิดสอนระดับประกาศนียบัตรวิชาชีพ (ปวช.) และประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.)'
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
      desc: 'นางสาวนันทวรรณ คุ้มบัว serves as license holder and director, and ดร. ณภาภัช ก้องสิริบวรกุล as manager.'
    },
    {
      year: 'Academic Year B.E. 2567',
      title: 'Instruction Commenced',
      desc: 'The college opened for instruction in academic year B.E. 2567 to serve residents of Tambon Phu Wiang, Phu Wiang District, Khon Kaen Province and nearby areas through vocational education, enabling graduates to practice their professions and pursue further study. It offers Vocational Certificate (Voc. Cert.) and High Vocational Certificate (Dip.) levels.'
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
                ? 'ข้อมูลคณะผู้บริหารตามเอกสารข้อมูลพื้นฐาน วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (หน้า 9)'
                : 'Leadership information from the Basic Information Document of Phuwiang Bundit Technological College (page 9).'}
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
                  ? 'ปรัชญาวิทยาลัย ตามเอกสารข้อมูลพื้นฐาน (หน้า 8)'
                  : 'College philosophy as stated in the Basic Information Document (page 8).'}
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
                  ? 'วิสัยทัศน์ ตามเอกสารข้อมูลพื้นฐาน (หน้า 8)'
                  : 'Vision as stated in the Basic Information Document (page 8).'}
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
            </div>
          </div>

          {/* Missions — documented entries only (page 8 is partial) */}
          <div className="pt-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-300 dark:border-white/15">
              <div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white font-display">
                  {lang === 'th' ? 'พันธกิจของวิทยาลัย' : 'Institutional Missions'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  {lang === 'th' ? 'พันธกิจที่ปรากฏในเอกสารข้อมูลพื้นฐาน (หน้า 8)' : 'Missions shown in the Basic Information Document (page 8)'}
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
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed border-l-2 border-amber-400/70 pl-4">
              {lang === 'th'
                ? 'เอกสารหน้าที่ 8 ที่ได้รับแสดงเฉพาะพันธกิจที่ 1–2 และกลยุทธ์บางส่วน โดยส่วนท้ายของหน้าเอกสารถูกตัดออก จึงยังไม่ครบถ้วนทั้งหมดของพันธกิจวิทยาลัย'
                : 'The supplied page 8 shows only Missions 1–2 and part of their strategies; the bottom of the page is cut off, so this is not the complete set of institutional missions.'}
            </p>
          </div>
        </div>
      </section>

      {/* ═════════════════════════════════════════════════════════════════
          SECTION 4: KEY INSTITUTIONAL FACTS — Verified from pages 6–9
          ═════════════════════════════════════════════════════════════════ */}
      <section className="py-16 md:py-20 bg-gradient-to-r from-[#26070B] via-[#3A0A11] to-[#26070B] text-white border-y border-white/10">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 mb-12 text-left">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
              {lang === 'th' ? 'ข้อเท็จจริงสำคัญของวิทยาลัย' : 'Key Institutional Facts'}
            </h2>
            <p className="text-xs sm:text-sm text-amber-200/80">
              {lang === 'th' ? 'ตามเอกสารข้อมูลพื้นฐาน วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (หน้า 6–9)' : 'From the Basic Information Document (pages 6–9)'}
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

          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed border-l-2 border-amber-400/70 pl-4">
            {lang === 'th'
              ? 'หมายเหตุ: เอกสารหน้าที่ 6 ที่ได้รับไม่ปรากฏวันที่ออกใบอนุญาตจัดตั้งโดยตรง จึงแสดงเฉพาะข้อมูลที่ปรากฏในเอกสาร'
              : 'Note: The supplied page 6 does not show the date the establishment licence was issued; only details visible in the document are presented.'}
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 border-t border-slate-200 dark:border-white/10">
            {communityFacts.map((item, idx) => (
              <div key={idx} className="py-5 border-b border-slate-200 dark:border-white/10 space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#8b0000] dark:text-amber-400">
                  {item.label}
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed border-l-2 border-amber-400/70 pl-4">
            {lang === 'th'
              ? 'เอกสารหน้า 7 ที่ได้รับปรากฏเฉพาะส่วนต้นของหัวข้อ "สภาพชุมชน สภาพเศรษฐกิจ สภาพสังคม" โดยรายละเอียดด้านสภาพเศรษฐกิจและส่วนที่เหลือของหน้าถูกตัดออก จึงแสดงเฉพาะข้อมูลที่มองเห็นในเอกสารเท่านั้น'
              : 'The supplied page 7 shows only the beginning of the section “Community, Economic, and Social Context.” The economic details and the remainder of the page are cut off, so only details visible in the document are presented.'}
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
                  ? 'คณะกรรมการบริหารสถานศึกษาชุดปัจจุบัน ตามที่ตราสารจัดตั้งของสถานศึกษากำหนด (เอกสารหน้า 9)'
                  : 'Current institutional board as specified in the college establishment charter (document page 9).'}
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
              { code: 'AUTO', nameTh: 'สาขาวิชาช่างยนต์', nameEn: 'Automotive Technology', levels: 'ปวช. และ ปวส.' },
              { code: 'ELEC', nameTh: 'สาขาวิชาช่างอิเล็กทรอนิกส์', nameEn: 'Electronics Technology', levels: 'ปวช. และ ปวส.' },
              { code: 'DBIZ', nameTh: 'สาขาวิชาเทคโนโลยีธุรกิจดิจิทัล', nameEn: 'Digital Business Technology', levels: 'ปวช. และ ปวส.' },
              { code: 'ACCT', nameTh: 'สาขาวิชาการบัญชี', nameEn: 'Accounting', levels: 'ปวช. และ ปวส.' },
              { code: 'HOSP', nameTh: 'สาขาวิชาการจัดการงานบริการสถานพยาบาล', nameEn: 'Hospital Services Management', levels: 'ปวช. และ ปวส.' },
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
