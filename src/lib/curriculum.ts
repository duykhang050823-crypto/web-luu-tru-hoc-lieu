import type { Grade, Level, TextbookSeries } from "@/types";

/**
 * Chương trình GDPT 2018 – Cấp Tiểu học (Lớp 1–5)
 * Bộ sách cố định: Kết nối tri thức với cuộc sống (KNTT)
 */
export const FIXED_LEVEL: Level = "Tiểu học";
export const FIXED_TEXTBOOK_SERIES: TextbookSeries = "Kết nối tri thức với cuộc sống";
export const FIXED_TEXTBOOK_SHORT = "KNTT";

export const PRIMARY_GRADES: Grade[] = [1, 2, 3, 4, 5];

export function isValidGrade(n: number): n is Grade {
  return Number.isInteger(n) && n >= 1 && n <= 5;
}

export function clampGrade(n: number): Grade {
  if (n <= 1) return 1;
  if (n >= 5) return 5;
  return Math.round(n) as Grade;
}

export interface SubjectDef {
  value: string;
  label: string;
  /** Màu chấm tròn hiển thị trên thẻ học liệu */
  color: string;
  grades: Grade[];
}

export const SUBJECTS: SubjectDef[] = [
  { value: "toan", label: "Toán", color: "#2563eb", grades: [1, 2, 3, 4, 5] },
  { value: "tieng-viet", label: "Tiếng Việt", color: "#e11d48", grades: [1, 2, 3, 4, 5] },
  { value: "dao-duc", label: "Đạo đức", color: "#db2777", grades: [1, 2, 3, 4, 5] },
  { value: "tu-nhien-xa-hoi", label: "Tự nhiên và Xã hội", color: "#16a34a", grades: [1, 2, 3] },
  { value: "khoa-hoc", label: "Khoa học", color: "#059669", grades: [4, 5] },
  { value: "lich-su-dia-li", label: "Lịch sử và Địa lí", color: "#b45309", grades: [4, 5] },
  { value: "tieng-anh", label: "Tiếng Anh", color: "#7c3aed", grades: [1, 2, 3, 4, 5] },
  { value: "tin-hoc", label: "Tin học", color: "#4f46e5", grades: [3, 4, 5] },
  { value: "cong-nghe", label: "Công nghệ", color: "#ea580c", grades: [3, 4, 5] },
  { value: "hoat-dong-trai-nghiem", label: "Hoạt động trải nghiệm", color: "#f59e0b", grades: [1, 2, 3, 4, 5] },
  { value: "am-nhac", label: "Âm nhạc", color: "#d946ef", grades: [1, 2, 3, 4, 5] },
  { value: "mi-thuat", label: "Mĩ thuật", color: "#ec4899", grades: [1, 2, 3, 4, 5] },
  { value: "giao-duc-the-chat", label: "Giáo dục thể chất", color: "#22c55e", grades: [1, 2, 3, 4, 5] },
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

/** Danh sách môn hợp lệ theo Lớp đang chọn (nếu chưa chọn lớp -> đủ 13 môn Tiểu học) */
export function subjectsForGrade(grade?: Grade): SubjectDef[] {
  if (!grade) return SUBJECTS;
  return SUBJECTS.filter((s) => s.grades.includes(grade));
}

/** Chuẩn hóa mảng Lớp (1–5), loại trùng lặp và sắp xếp tăng dần */
export function normalizeGrades(grades?: readonly number[] | null, fallback?: number): Grade[] {
  const valid = new Set<Grade>();
  if (Array.isArray(grades)) {
    for (const raw of grades) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 1 && n <= 5) {
        valid.add(clampGrade(n));
      }
    }
  }
  if (valid.size === 0) {
    const fb = Number(fallback);
    valid.add(Number.isFinite(fb) && fb >= 1 && fb <= 5 ? clampGrade(fb) : 3);
  }
  return Array.from(valid).sort((a, b) => a - b);
}

/** Chuẩn hóa mảng Môn học, loại bỏ rỗng và trùng lặp */
export function normalizeSubjects(subjects?: readonly string[] | null, fallback?: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  if (Array.isArray(subjects)) {
    for (const raw of subjects) {
      const v = typeof raw === "string" ? raw.trim() : "";
      if (v && !seen.has(v)) {
        seen.add(v);
        out.push(v);
      }
    }
  }
  if (out.length === 0) {
    const fb = typeof fallback === "string" && fallback.trim() ? fallback.trim() : "toan";
    out.push(fb);
  }
  return out;
}

/** Hợp (union) các môn học hợp lệ của tất cả các Lớp đang chọn (giữ thứ tự chuẩn GDPT 2018) */
export function subjectsForGrades(grades: readonly Grade[]): SubjectDef[] {
  if (!grades || grades.length === 0) return SUBJECTS;
  return SUBJECTS.filter((s) => grades.some((g) => s.grades.includes(g)));
}

/** Hiển thị gọn danh sách Lớp trên thẻ học liệu + tooltip đầy đủ */
export function formatGradesCompact(
  grades?: readonly Grade[] | null,
  fallback?: Grade,
): { text: string; fullTitle: string } {
  const norm = normalizeGrades(grades, fallback);
  const fullTitle = norm.map((g) => `Lớp ${g}`).join(", ");
  if (norm.length === 1) {
    return { text: `Lớp ${norm[0]}`, fullTitle };
  }
  const isContiguous = norm.every((g, i) => i === 0 || g === norm[i - 1] + 1);
  if (isContiguous) {
    return { text: `Lớp ${norm[0]}–${norm[norm.length - 1]}`, fullTitle };
  }
  if (norm.length === 2) {
    return { text: `Lớp ${norm[0]}, ${norm[1]}`, fullTitle };
  }
  return { text: `Lớp ${norm[0]}, ${norm[1]} +${norm.length - 2}`, fullTitle };
}

/** Hiển thị gọn danh sách Môn trên thẻ học liệu + tooltip đầy đủ */
export function formatSubjectsCompact(
  subjects?: readonly string[] | null,
  fallback?: string,
): { text: string; fullTitle: string } {
  const norm = normalizeSubjects(subjects, fallback);
  const labels = norm.map(subjectLabel);
  const fullTitle = labels.join(", ");
  if (labels.length === 1) {
    return { text: labels[0], fullTitle };
  }
  if (labels.length === 2) {
    return { text: `${labels[0]} · ${labels[1]}`, fullTitle };
  }
  return { text: `${labels[0]} · ${labels[1]} +${labels.length - 2}`, fullTitle };
}
