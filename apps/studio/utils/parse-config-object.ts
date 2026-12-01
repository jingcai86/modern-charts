import { isJsIdentifierPart, isJsIdentifierStart } from './js-identifiers';
import { isUnsafePathKey } from './object-path';

const MAX_PARSE_DEPTH = 64;

/**
 * Pure, linear-time recursive-descent parser for JS config object literals
 * (e.g. `chart.config = { palette: 'shadcn', data: [...] };`).
 * Supports unquoted Unicode identifier keys, single/double-quoted strings, trailing commas,
 * and `//` or `/* *\/` comments — with zero `eval` or `new Function`.
 */
export function parseConfigObjectLiteral(
  source: string,
  readCallbacks?: (source: string, start: number) => ReadonlyMap<number, { value: unknown; end: number }>
): any {
  let pos = 0;
  const len = source.length;
  let callbacks: ReturnType<NonNullable<typeof readCallbacks>> | undefined;

  const isWs = (code: number): boolean =>
    code === 32 || code === 9 || code === 10 || code === 13 || code === 0xfeff;

  const skipWsAndComments = (): void => {
    while (pos < len) {
      const code = source.charCodeAt(pos);
      if (isWs(code)) {
        pos++;
        continue;
      }
      if (code === 47 && pos + 1 < len) {
        const next = source.charCodeAt(pos + 1);
        if (next === 47) {
          // Line comment //
          pos += 2;
          while (pos < len && source.charCodeAt(pos) !== 10 && source.charCodeAt(pos) !== 13) {
            pos++;
          }
          continue;
        }
        if (next === 42) {
          // Block comment /* ... */
          pos += 2;
          let closed = false;
          while (pos + 1 < len) {
            if (source.charCodeAt(pos) === 42 && source.charCodeAt(pos + 1) === 47) {
              pos += 2;
              closed = true;
              break;
            }
            pos++;
          }
          if (!closed) {
            throw new SyntaxError('Unterminated block comment');
          }
          continue;
        }
      }
      break;
    }
  };

  const readIdentifier = (): string => {
    const start = pos;
    const first = source.codePointAt(pos);
    if (!isJsIdentifierStart(first)) {
      return '';
    }
    pos += first! > 0xffff ? 2 : 1;
    while (pos < len) {
      const next = source.codePointAt(pos);
      if (!isJsIdentifierPart(next)) break;
      pos += next! > 0xffff ? 2 : 1;
    }
    return source.slice(start, pos);
  };

  const trySkipAssignmentPrefix = (): void => {
    skipWsAndComments();
    if (pos >= len || source[pos] === '{') return;

    const saved = pos;
    const first = readIdentifier();
    if (!first) {
      pos = saved;
      return;
    }

    // Support `export default { ... }`
    if (first === 'export') {
      skipWsAndComments();
      const second = readIdentifier();
      if (second === 'default') {
        skipWsAndComments();
        return;
      }
      pos = saved;
      return;
    }

    // Support `const config = { ... }`, `let cfg = { ... }`, `var cfg = { ... }`
    if (first === 'const' || first === 'let' || first === 'var') {
      skipWsAndComments();
      const varName = readIdentifier();
      if (!varName) {
        pos = saved;
        return;
      }
    } else {
      // Support `chart.config = { ... }` or `myChart.config = { ... }`
      while (pos < len && source[pos] === '.') {
        pos++;
        if (!readIdentifier()) {
          pos = saved;
          return;
        }
      }
    }

    skipWsAndComments();
    if (pos < len && source[pos] === '=') {
      pos++;
      skipWsAndComments();
      return;
    }

    pos = saved;
  };

  const parseString = (quote: string): string => {
    pos++; // skip opening quote
    let out = '';
    while (pos < len) {
      const ch = source[pos];
      if (ch === quote) {
        pos++;
        return out;
      }
      if (ch === '\n' || ch === '\r') {
        if (quote !== '`') {
          throw new SyntaxError('Unterminated string literal');
        }
        out += ch;
        pos++;
        continue;
      }
      if (ch === '\\') {
        pos++;
        if (pos >= len) {
          throw new SyntaxError('Unterminated escape sequence');
        }
        const esc = source[pos++];
        switch (esc) {
          case 'n':
            out += '\n';
            break;
          case 'r':
            out += '\r';
            break;
          case 't':
            out += '\t';
            break;
          case 'b':
            out += '\b';
            break;
          case 'f':
            out += '\f';
            break;
          case '0':
            out += '\0';
            break;
          case '\\':
            out += '\\';
            break;
          case "'":
            out += "'";
            break;
          case '"':
            out += '"';
            break;
          case '`':
            out += '`';
            break;
          case '/':
            out += '/';
            break;
          case 'u': {
            const hex = source.slice(pos, pos + 4);
            if (hex.length !== 4 || !/^[0-9a-fA-F]{4}$/.test(hex)) {
              throw new SyntaxError('Invalid unicode escape sequence');
            }
            out += String.fromCharCode(Number.parseInt(hex, 16));
            pos += 4;
            break;
          }
          case 'x': {
            const hex = source.slice(pos, pos + 2);
            if (hex.length !== 2 || !/^[0-9a-fA-F]{2}$/.test(hex)) {
              throw new SyntaxError('Invalid hex escape sequence');
            }
            out += String.fromCharCode(Number.parseInt(hex, 16));
            pos += 2;
            break;
          }
          default:
            out += esc;
        }
        continue;
      }
      if (quote === '`' && ch === '$' && source[pos + 1] === '{') {
        throw new SyntaxError('Template interpolations (${...}) are not supported');
      }
      out += ch;
      pos++;
    }
    throw new SyntaxError('Unterminated string literal');
  };

  const parseNumber = (): number => {
    const start = pos;
    if (source[pos] === '-' || source[pos] === '+') pos++;
    let hasDigits = false;
    while (pos < len && source.charCodeAt(pos) >= 48 && source.charCodeAt(pos) <= 57) {
      hasDigits = true;
      pos++;
    }
    if (pos < len && source[pos] === '.') {
      pos++;
      while (pos < len && source.charCodeAt(pos) >= 48 && source.charCodeAt(pos) <= 57) {
        hasDigits = true;
        pos++;
      }
    }
    if (!hasDigits) {
      throw new SyntaxError(`Invalid number at position ${start}`);
    }
    if (pos < len && (source[pos] === 'e' || source[pos] === 'E')) {
      pos++;
      if (pos < len && (source[pos] === '+' || source[pos] === '-')) pos++;
      let expDigits = false;
      while (pos < len && source.charCodeAt(pos) >= 48 && source.charCodeAt(pos) <= 57) {
        expDigits = true;
        pos++;
      }
      if (!expDigits) {
        throw new SyntaxError(`Invalid exponent at position ${start}`);
      }
    }
    const raw = source.slice(start, pos);
    const num = Number(raw);
    if (!Number.isFinite(num)) {
      throw new SyntaxError(`Invalid numeric value "${raw}"`);
    }
    return num;
  };

  const parseArray = (depth: number): any[] => {
    if (depth > MAX_PARSE_DEPTH) {
      throw new SyntaxError('Config nesting depth exceeded');
    }
    pos++; // skip '['
    const arr: any[] = [];
    skipWsAndComments();
    if (pos < len && source[pos] === ']') {
      pos++;
      return arr;
    }
    while (pos < len) {
      skipWsAndComments();
      if (pos < len && source[pos] === ']') {
        // Trailing comma
        pos++;
        return arr;
      }
      arr.push(parseValue(depth + 1));
      skipWsAndComments();
      if (pos < len && source[pos] === ',') {
        pos++;
        continue;
      }
      if (pos < len && source[pos] === ']') {
        pos++;
        return arr;
      }
      throw new SyntaxError(`Expected ',' or ']' at position ${pos}`);
    }
    throw new SyntaxError("Unterminated array (missing ']')");
  };

  const parseObject = (depth: number): Record<string, any> => {
    if (depth > MAX_PARSE_DEPTH) {
      throw new SyntaxError('Config nesting depth exceeded');
    }
    pos++; // skip '{'
    const obj: Record<string, any> = {};
    skipWsAndComments();
    if (pos < len && source[pos] === '}') {
      pos++;
      return obj;
    }
    while (pos < len) {
      skipWsAndComments();
      if (pos < len && source[pos] === '}') {
        // Trailing comma
        pos++;
        return obj;
      }

      let key: string;
      const ch = source[pos];
      if (ch === '"' || ch === "'") {
        key = parseString(ch);
      } else if (isJsIdentifierStart(source.codePointAt(pos))) {
        key = readIdentifier();
      } else if (source.charCodeAt(pos) >= 48 && source.charCodeAt(pos) <= 57) {
        key = String(parseNumber());
      } else {
        throw new SyntaxError(`Expected property name at position ${pos}`);
      }

      skipWsAndComments();
      if (pos >= len || source[pos] !== ':') {
        throw new SyntaxError(`Expected ':' after property "${key}"`);
      }
      pos++; // skip ':'

      skipWsAndComments();
      const val = parseValue(depth + 1);
      if (!isUnsafePathKey(key)) {
        obj[key] = val;
      }

      skipWsAndComments();
      if (pos < len && source[pos] === ',') {
        pos++;
        continue;
      }
      if (pos < len && source[pos] === '}') {
        pos++;
        return obj;
      }
      throw new SyntaxError(`Expected ',' or '}' at position ${pos}`);
    }
    throw new SyntaxError("Unterminated object (missing '}')");
  };

  const parseValue = (depth: number): any => {
    skipWsAndComments();
    if (pos >= len) {
      throw new SyntaxError('Unexpected end of config');
    }
    const callback = callbacks?.get(pos);
    if (callback) {
      pos = callback.end;
      return callback.value;
    }
    const ch = source[pos];
    if (ch === '{') return parseObject(depth);
    if (ch === '[') return parseArray(depth);
    if (ch === '"' || ch === "'" || ch === '`') return parseString(ch);
    if (
      ch === '-' ||
      ch === '+' ||
      ch === '.' ||
      (ch >= '0' && ch <= '9')
    ) {
      return parseNumber();
    }
    if (isJsIdentifierStart(source.codePointAt(pos))) {
      const word = readIdentifier();
      if (word === 'true') return true;
      if (word === 'false') return false;
      if (word === 'null') return null;
      if (word === 'undefined') return undefined;
      throw new SyntaxError(`Unexpected identifier "${word}"`);
    }
    throw new SyntaxError(`Unexpected token "${ch}" at position ${pos}`);
  };

  trySkipAssignmentPrefix();
  skipWsAndComments();
  callbacks = readCallbacks?.(source, pos);
  const result = parseValue(0);
  skipWsAndComments();
  if (pos < len && source[pos] === ';') {
    pos++;
    skipWsAndComments();
  }
  if (pos < len) {
    throw new SyntaxError(`Unexpected trailing token "${source[pos]}" at position ${pos}`);
  }
  return result;
}
