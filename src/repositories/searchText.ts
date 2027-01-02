import type { Grade, ResourceInput } from "@/types";
import {
  FIXED_LEVEL,
  FIXED_TEXTBOOK_SERIES,
  FIXED_TEXTBOOK_SHORT,
  normalizeGrades,
  normalizeSubjects,
  subjectLabel,
} from "@/lib/curriculum";
import { typeDef } from "@/lib/resource-types";
import { normalizeSearch } from "@/lib/vietnamese";

export function buildSearchText(
  input: Pick<
    ResourceInput,
    | "title"
    | "description"
    | "pedagogical_notes"
    | "subject"
    | "chapter"
    | "lesson"
    | "tags"
    | "grade"
    | "resource_type"
  > & {
    grades?: readonly Grade[] | null;
    subjects?: readonly string[] | null;
  },
  authorName = "",
): string {
  const grades = normalizeGrades(input.grades, input.grade);
  const subjects = normalizeSubjects(input.subjects, input.subject);

  const parts = [
    input.title,
    input.description,
    input.pedagogical_notes,
    ...subjects.flatMap((s) => [subjectLabel(s), s]),
    FIXED_LEVEL,
    ...grades.map((g) => `lop ${g}`),
    FIXED_TEXTBOOK_SERIES,
    FIXED_TEXTBOOK_SHORT,
    typeDef(input.resource_type).label,
    typeDef(input.resource_type).badge,
    input.chapter,
    input.lesson,
    ...input.tags,
    authorName,
  ];
  return normalizeSearch(parts.filter(Boolean).join(" "));
}
