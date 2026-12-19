import { exportStructuredTableToPDF } from '@/utils/exportPDF';

interface ExportOptions {
  title: string;
  subtitle?: string;
  filename: string;
  orientation?: 'portrait' | 'landscape';
}

interface TableColumn {
  header: string;
  key: string;
}

export const usePdfExport = () => {
  const exportTableToPdf = async (
    data: Record<string, any>[],
    columns: TableColumn[],
    options: ExportOptions
  ) => {
    const headers = columns.map((col) => col.header);
    const rows = data.map((item) =>
      columns.map((col) => {
        const value = item[col.key];
        if (value === null || value === undefined || value === '') return '-';
        if (typeof value === 'number') return value.toString();
        return String(value);
      })
    );

    await exportStructuredTableToPDF({
      title: options.title,
      subtitle: options.subtitle,
      headers,
      rows,
      filename: options.filename,
      orientation: options.orientation || (columns.length > 6 ? 'landscape' : 'portrait'),
    });
  };

  const exportScheduleToPdf = async (
    scheduleData: Record<string, (any | null)[]>,
    departmentName: string,
    days: string[],
    timeSlots: { period: number | string; time: string }[]
  ) => {
    const numericTimeSlots = timeSlots.filter((slot) => typeof slot.period === 'number');
    const headers = ['วัน / คาบ', ...numericTimeSlots.map((slot) => `คาบ ${slot.period}\n(${slot.time})`)];

    const rows = days.map((day) => {
      const daySchedule = scheduleData[day] || [];
      const row: string[] = [day];

      numericTimeSlots.forEach((slot) => {
        const arrayIndex =
          typeof slot.period === 'number'
            ? slot.period <= 5
              ? slot.period - 1
              : slot.period - 2
            : -1;

        if (arrayIndex >= 0 && daySchedule[arrayIndex]) {
          const item = daySchedule[arrayIndex];
          const details = [item.subject, item.room ? `ห้อง ${item.room}` : '', item.teacher || '']
            .filter(Boolean)
            .join(' • ');
          row.push(details || '-');
        } else {
          row.push('-');
        }
      });

      return row;
    });

    await exportStructuredTableToPDF({
      title: `ตารางเรียน - ${departmentName}`,
      subtitle: 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)',
      headers,
      rows,
      filename: `schedule_${departmentName.replace(/\s+/g, '_')}`,
      orientation: 'landscape',
    });
  };

  const exportAttendanceToPdf = async (
    students: any[],
    attendance: Map<string, any>,
    subject: string,
    date: string,
    departmentName: string
  ) => {
    const stats = {
      total: students.length,
      present: students.filter((s) => attendance.get(s.id)?.status === 'present').length,
      late: students.filter((s) => attendance.get(s.id)?.status === 'late').length,
      absent: students.filter((s) => attendance.get(s.id)?.status === 'absent').length,
      excused: students.filter((s) => attendance.get(s.id)?.status === 'excused').length,
    };

    const headers = ['ลำดับ', 'รหัสนักศึกษา', 'ชื่อ-นามสกุล', 'สถานะ', 'หมายเหตุ'];
    const rows = students.map((student, index) => {
      const record = attendance.get(student.id);
      let status = 'ยังไม่ได้เช็ค';
      switch (record?.status) {
        case 'present':
          status = 'มาเรียน';
          break;
        case 'late':
          status = 'มาสาย';
          break;
        case 'absent':
          status = 'ขาดเรียน';
          break;
        case 'excused':
          status = 'ลา';
          break;
      }
      return [
        (index + 1).toString(),
        student.student_id || '-',
        `${student.first_name || ''} ${student.last_name || ''}`.trim() || '-',
        status,
        record?.note || '-',
      ];
    });

    await exportStructuredTableToPDF({
      title: 'รายงานการเข้าเรียน',
      subtitle: `วิชา: ${subject} | สาขา: ${departmentName} | วันที่: ${new Date(date).toLocaleDateString('th-TH')}`,
      summaryText: `ทั้งหมด: ${stats.total} คน | มาเรียน: ${stats.present} | มาสาย: ${stats.late} | ขาดเรียน: ${stats.absent} | ลา: ${stats.excused}`,
      headers,
      rows,
      filename: `attendance_${date}`,
      orientation: 'portrait',
    });
  };

  return {
    exportTableToPdf,
    exportScheduleToPdf,
    exportAttendanceToPdf,
  };
};
