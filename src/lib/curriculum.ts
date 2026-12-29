import type { Level, TextbookSeries } from "@/types";

/** Chương trình GDPT 2018 – cấp học, lớp, môn học */
export const LEVELS: { value: Level; label: string; grades: number[] }[] = [
  { value: "tieu-hoc", label: "Tiểu học", grades: [1, 2, 3, 4, 5] },
  { value: "thcs", label: "THCS", grades: [6, 7, 8, 9] },
  { value: "thpt", label: "THPT", grades: [10, 11, 12] },
];

export const ALL_GRADES = LEVELS.flatMap((l) => l.grades);

export function levelOfGrade(grade: number): Level | undefined {
  return LEVELS.find((l) => l.grades.includes(grade))?.value;
}

export function levelLabel(level: string): string {
  return LEVELS.find((l) => l.value === level)?.label ?? level;
}

export function gradesForLevel(level?: string): number[] {
  if (!level) return ALL_GRADES;
  return LEVELS.find((l) => l.value === level)?.grades ?? ALL_GRADES;
}

export interface SubjectDef {
  value: string;
  label: string;
  /** Màu chấm tròn hiển thị trên thẻ */
  color: string;
  grades: number[];
}

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export const SUBJECTS: SubjectDef[] = [
  { value: "toan", label: "Toán", color: "#2563eb", grades: range(1, 12) },
  { value: "tieng-viet", label: "Tiếng Việt", color: "#e11d48", grades: range(1, 5) },
  { value: "ngu-van", label: "Ngữ văn", color: "#be123c", grades: range(6, 12) },
  { value: "tieng-anh", label: "Tiếng Anh", color: "#7c3aed", grades: range(1, 12) },
  { value: "dao-duc", label: "Đạo đức", color: "#db2777", grades: range(1, 5) },
  { value: "tu-nhien-xa-hoi", label: "Tự nhiên và Xã hội", color: "#16a34a", grades: range(1, 3) },
  { value: "khoa-hoc", label: "Khoa học", color: "#059669", grades: range(4, 5) },
  { value: "lich-su-dia-li", label: "Lịch sử và Địa lí", color: "#b45309", grades: range(4, 9) },
  { value: "khoa-hoc-tu-nhien", label: "Khoa học tự nhiên", color: "#0d9488", grades: range(6, 9) },
  { value: "vat-li", label: "Vật lí", color: "#0284c7", grades: range(10, 12) },
  { value: "hoa-hoc", label: "Hóa học", color: "#9333ea", grades: range(10, 12) },
  { value: "sinh-hoc", label: "Sinh học", color: "#65a30d", grades: range(10, 12) },
  { value: "lich-su", label: "Lịch sử", color: "#c2410c", grades: range(10, 12) },
  { value: "dia-li", label: "Địa lí", color: "#a16207", grades: range(10, 12) },
  { value: "gdcd", label: "Giáo dục công dân", color: "#e11d48", grades: range(6, 9) },
  { value: "gd-kinh-te-phap-luat", label: "GD Kinh tế và Pháp luật", color: "#be185d", grades: range(10, 12) },
  { value: "tin-hoc", label: "Tin học", color: "#4f46e5", grades: range(3, 12) },
  { value: "cong-nghe", label: "Công nghệ", color: "#ea580c", grades: range(3, 12) },
  { value: "nghe-thuat", label: "Nghệ thuật (Âm nhạc, Mĩ thuật)", color: "#d946ef", grades: range(1, 12) },
  { value: "hoat-dong-trai-nghiem", label: "Hoạt động trải nghiệm", color: "#f59e0b", grades: range(1, 12) },
  { value: "giao-duc-the-chat", label: "Giáo dục thể chất", color: "#22c55e", grades: range(1, 12) },
];

export function subjectDef(value: string): SubjectDef | undefined {
  return SUBJECTS.find((s) => s.value === value);
}

export function subjectLabel(value: string): string {
  return subjectDef(value)?.label ?? value;
}

export function subjectColor(value: string): string {
  return subjectDef(value)?.color ?? "#64748b";
}

/** Môn học hợp lệ theo cấp/lớp đang chọn */
export function subjectsFor(level?: string, grade?: number): SubjectDef[] {
  if (grade) return SUBJECTS.filter((s) => s.grades.includes(grade));
  if (level) {
    const gs = gradesForLevel(level);
    return SUBJECTS.filter((s) => s.grades.some((g) => gs.includes(g)));
  }
  return SUBJECTS;
}

export const TEXTBOOK_SERIES: { value: TextbookSeries; label: string; short: string }[] = [
  { value: "kntt", label: "Kết nối tri thức với cuộc sống", short: "KNTT" },
  { value: "ctst", label: "Chân trời sáng tạo", short: "CTST" },
  { value: "canh-dieu", label: "Cánh Diều", short: "Cánh Diều" },
  { value: "chung", label: "Dùng chung các bộ sách", short: "Chung" },
];

export function seriesLabel(value: string, short = false): string {
  const s = TEXTBOOK_SERIES.find((t) => t.value === value);
  if (!s) return value;
  return short ? s.short : s.label;
}
