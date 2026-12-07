export interface AttributeDisabledReason {
  readonly message: string;
  readonly values?: readonly string[];
}

export function overriddenBy(path: string): AttributeDisabledReason {
  return { message: 'Overridden by {{0}}', values: [path] };
}
