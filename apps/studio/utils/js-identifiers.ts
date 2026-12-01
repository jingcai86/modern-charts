const JS_IDENTIFIER_START = /^[$_\p{ID_Start}]$/u;
const JS_IDENTIFIER_PART = /^[$_\u200c\u200d\p{ID_Continue}]$/u;

export function isJsIdentifierStart(code: number | undefined): boolean {
  return code !== undefined && JS_IDENTIFIER_START.test(String.fromCodePoint(code));
}

export function isJsIdentifierPart(code: number | undefined): boolean {
  return code !== undefined && JS_IDENTIFIER_PART.test(String.fromCodePoint(code));
}

export function isValidJsIdentifier(key: string): boolean {
  let first = true;
  for (const char of key) {
    const code = char.codePointAt(0);
    if (first ? !isJsIdentifierStart(code) : !isJsIdentifierPart(code)) {
      return false;
    }
    first = false;
  }
  return !first;
}
