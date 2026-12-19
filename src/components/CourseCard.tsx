import { useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { withBase } from '@/utils/basePath';

interface CourseCardProps {
  icon: string;
  title: string;
  description: string;
  index?: number;
}

const courseDetails: Record<string, { fullDescription: string; highlights: string[]; careers: string[] }> = {
  'ช่างยนต์': {
    fullDescription: 'หลักสูตรช่างยนต์ มุ่งเน้นการผลิตช่างเทคนิคที่มีความรู้ความสามารถในด้านเครื่องยนต์ ระบบส่งกำลัง ระบบเบรก ระบบไฟฟ้ารถยนต์ และเทคโนโลยียานยนต์สมัยใหม่ รวมถึงรถยนต์ไฟฟ้า (EV)',
    highlights: ['ฝึกปฏิบัติกับเครื่องยนต์และรถยนต์จริง', 'เรียนรู้ระบบไฟฟ้ารถยนต์และอิเล็กทรอนิกส์', 'เทคโนโลยีรถยนต์ไฟฟ้า (EV) และไฮบริด', 'ฝึกงานกับศูนย์บริการยานยนต์ชั้นนำ'],
    careers: ['ช่างซ่อมรถยนต์', 'ช่างเทคนิคศูนย์บริการ', 'พนักงานอะไหล่', 'เปิดอู่ซ่อมรถส่วนตัว'],
  },
  'อิเล็กทรอนิกส์': {
    fullDescription: 'หลักสูตรอิเล็กทรอนิกส์ เน้นการเรียนรู้วงจรอิเล็กทรอนิกส์ ระบบสื่อสาร ระบบควบคุมอัตโนมัติ และเทคโนโลยี IoT พร้อมทักษะการซ่อมบำรุงอุปกรณ์อิเล็กทรอนิกส์',
    highlights: ['วงจรอิเล็กทรอนิกส์และไมโครคอนโทรลเลอร์', 'ระบบสื่อสารและโทรคมนาคม', 'Internet of Things (IoT)', 'ระบบควบคุมอัตโนมัติในอุตสาหกรรม'],
    careers: ['ช่างอิเล็กทรอนิกส์', 'ช่างซ่อมอุปกรณ์ไฟฟ้า', 'ช่างเทคนิคโรงงาน', 'ช่างติดตั้งระบบ'],
  },
  'เทคโนโลยีธุรกิจดิจิทัล': {
    fullDescription: 'หลักสูตรเทคโนโลยีธุรกิจดิจิทัล เตรียมความพร้อมสู่โลกธุรกิจยุคดิจิทัล ครอบคลุมการตลาดออนไลน์ E-commerce การออกแบบเว็บไซต์ และการจัดการข้อมูลธุรกิจ',
    highlights: ['การตลาดดิจิทัลและ Social Media', 'การสร้างและจัดการร้านค้าออนไลน์', 'การออกแบบกราฟิกและเว็บไซต์', 'การวิเคราะห์ข้อมูลธุรกิจ'],
    careers: ['นักการตลาดดิจิทัล', 'ผู้ดูแลร้านค้าออนไลน์', 'นักออกแบบกราฟิก', 'เจ้าหน้าที่ IT'],
  },
  'การจัดการงานบริการสถานพยาบาล': {
    fullDescription: 'หลักสูตรการจัดการงานบริการสถานพยาบาล มุ่งผลิตบุคลากรที่มีความรู้ด้านการบริหารจัดการสถานพยาบาล การดูแลผู้ป่วย และการบริการด้านสุขภาพอย่างมืออาชีพ',
    highlights: ['การบริหารจัดการสถานพยาบาล', 'การดูแลและบริการผู้ป่วย', 'ความรู้พื้นฐานทางการแพทย์', 'ฝึกงานในโรงพยาบาลและคลินิก'],
    careers: ['เจ้าหน้าที่บริหารงานโรงพยาบาล', 'ผู้ช่วยพยาบาล', 'เจ้าหน้าที่ประสานงาน', 'พนักงานต้อนรับสถานพยาบาล'],
  },
};

const cardStyles = [
  {
    border: 'border-primary/20 hover:border-primary/40 hover:shadow-primary/5',
    iconBg: 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-foreground',
    numColor: 'text-primary/40 group-hover:text-primary/80',
  },
  {
    border: 'border-secondary/20 hover:border-secondary/40 hover:shadow-secondary/5',
    iconBg: 'bg-secondary/15 text-secondary-dark dark:bg-secondary/25 dark:text-secondary',
    numColor: 'text-secondary/50 group-hover:text-secondary/90',
  },
  {
    border: 'border-blue-500/20 hover:border-blue-500/40 hover:shadow-blue-500/5',
    iconBg: 'bg-blue-500/10 text-blue-500 dark:bg-blue-500/20',
    numColor: 'text-blue-500/40 group-hover:text-blue-500/80',
  },
  {
    border: 'border-emerald-500/20 hover:border-emerald-500/40 hover:shadow-emerald-500/5',
    iconBg: 'bg-emerald-500/10 text-emerald-500 dark:bg-emerald-500/20',
    numColor: 'text-emerald-500/40 group-hover:text-emerald-500/80',
  },
];

const CourseCard = ({ icon, title, description, index = 0 }: CourseCardProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const details = courseDetails[title] || { fullDescription: description, highlights: [], careers: [] };
  const num = String(index + 1).padStart(2, '0');
  const styles = cardStyles[index % cardStyles.length];

  return (
    <>
      <div
        ref={cardRef}
        onClick={() => setIsOpen(true)}
        className={`group cursor-pointer p-6 md:p-8 rounded-2xl bg-card border transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lg ${styles.border}`}
      >
        <div className="flex items-center justify-between mb-5">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg ${styles.iconBg} group-hover:scale-110 transition-transform duration-300 shadow-inner`}>
            <i className={icon} />
          </div>
          <span className={`text-4xl font-black font-mono select-none transition-colors duration-300 ${styles.numColor}`}>
            {num}
          </span>
        </div>
        <h3 className="text-lg font-bold mb-2 text-foreground group-hover:text-primary transition-colors duration-300">{title}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed mb-5 line-clamp-2">{description}</p>
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary group-hover:gap-2.5 transition-all">
          รายละเอียด <ArrowUpRight size={15} className="group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-transform" />
        </span>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-xl">
              <div className="w-10 h-10 bg-primary/10 text-primary rounded-lg flex items-center justify-center text-lg">
                <i className={icon} />
              </div>
              สาขาวิชา{title}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6 pt-2">
            <div>
              <h4 className="font-semibold mb-2">เกี่ยวกับหลักสูตร</h4>
              <p className="text-muted-foreground text-sm leading-relaxed">{details.fullDescription}</p>
            </div>
            {details.highlights.length > 0 && (
              <div>
                <h4 className="font-semibold mb-3">สิ่งที่จะได้เรียนรู้</h4>
                <ul className="space-y-2">
                  {details.highlights.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-secondary mt-2 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {details.careers.length > 0 && (
              <div>
                <h4 className="font-semibold mb-3">อาชีพที่สามารถทำได้</h4>
                <div className="flex flex-wrap gap-2">
                  {details.careers.map((career, i) => (
                    <span key={i} className="bg-muted text-foreground px-3 py-1 rounded-md text-sm">{career}</span>
                  ))}
                </div>
              </div>
            )}
            <div className="pt-4 border-t border-border">
              <a href={withBase('/register')} className="inline-block bg-primary text-primary-foreground px-6 py-2.5 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity">
                สมัครเรียนสาขานี้
              </a>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CourseCard;
