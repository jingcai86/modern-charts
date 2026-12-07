export type GuideInstruction = readonly [kind: 'Way' | 'Step', number: number];

/** Keeps the ordinal and title as independent Studio translation messages. */
export function guideInstructionPrefix([kind, number]: GuideInstruction): string {
  return `<span data-studio-message>${kind} <bdi translate="no">${number}</bdi></span><span aria-hidden="true"> · </span>`;
}

/** Use with trusted guide markup that may include inline code. */
export function guideInstructionTitle(
  instruction: GuideInstruction,
  titleMarkup: string
): string {
  return `${guideInstructionPrefix(instruction)}<span data-studio-message>${titleMarkup}</span>`;
}
