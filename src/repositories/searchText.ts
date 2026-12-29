import type { ResourceInput } from "@/types";
import { levelLabel, seriesLabel, subjectLabel } from "@/lib/curriculum";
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
    | "level"
    | "textbook_series"
    | "resource_type"
  >,
  authorName = "",
): string {
  const parts = [
    input.title,
    input.description,
    input.pedagogical_notes,
    subjectLabel(input.subject),
    levelLabel(input.level),
    `lop ${input.grade}`,
    seriesLabel(input.textbook_series, false),
    seriesLabel(input.textbook_series, true),
    typeDef(input.resource_type).label,
    typeDef(input.resource_type).badge,
    input.chapter,
    input.lesson,
    ...input.tags,
    authorName,
  ];
  return normalizeSearch(parts.filter(Boolean).join(" "));
}
