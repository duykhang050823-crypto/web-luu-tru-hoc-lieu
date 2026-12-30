import type { ResourceInput } from "@/types";
import { FIXED_LEVEL, FIXED_TEXTBOOK_SERIES, FIXED_TEXTBOOK_SHORT, subjectLabel } from "@/lib/curriculum";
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
  >,
  authorName = "",
): string {
  const parts = [
    input.title,
    input.description,
    input.pedagogical_notes,
    subjectLabel(input.subject),
    FIXED_LEVEL,
    `lop ${input.grade}`,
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
