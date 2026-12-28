/** The newest ads of a section, offered where the asked one is gone. */
export const sectionSuggestionKeys = {
  latest: (section: string) => ['section-suggestions', section] as const,
}
