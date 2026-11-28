
const KEYWORDS = [
  "SELECT",
  "DISTINCT",
  "FROM",
  "WHERE",
  "ORDER",
  "BY",
  "ASC",
  "DESC",
  "LIMIT",
  "OFFSET",
  "GROUP",
  "HAVING",
  "AND",
  "OR",
  "NOT",
  "NULL",
  "IS",
  "LIKE",
  "IN",
  "BETWEEN",
  "AS",
];

const OPERATORS = [
  ">=",
  "<=",
  "<>",
  "!=",
  "=",
  ">",
  "<",
  "+",
  "-",
  "*",
  "/",
];

export function scanSQL(sql) {
  // Validate input
  if (typeof sql !== "string") {
    throw new Error("SQL query must be a string.");
  }

  const tokens = [];
  let position = 0;

  while (position < sql.length) {
    const char = sql[position];

    if (/\s/.test(char)) {
      position++;
      continue;
    }

    // Reject SQL comments
    if (
      sql.startsWith("--", position) ||
      sql.startsWith("/*", position) ||
      sql.startsWith("*/", position) ||
      char === "#"
    ) {
      throw new Error("SQL comments are not supported.");
    }

    // String literals
    if (char === "'") {
      position++;
      let value = "";
      let closed = false;

      while (position < sql.length) {
        if (sql[position] === "'" && sql[position + 1] === "'") {
          value += "'";
          position += 2;
          continue;
        }

        if (sql[position] === "\\") {
  throw new Error(
    "Backslash escaping is not supported. Use doubled single quotes instead."
  );
}

        if (sql[position] === "'") {
          position++;
          closed = true;
          break;
        }

        value += sql[position];
        position++;
      }

      if (!closed) {
        throw new Error("Unclosed string literal.");
      }

      tokens.push({ type: "STRING", value });
      continue;
    }

    // Numbers
    if (/[0-9]/.test(char)) {
      let value = "";

      while (
        position < sql.length &&
        /[0-9.]/.test(sql[position])
      ) {
        value += sql[position];
        position++;
      }

      if ((value.match(/\./g) || []).length > 1) {
        throw new Error(`Invalid number: ${value}`);
      }

      tokens.push({ type: "NUMBER", value });
      continue;
    }

    // Identifiers and keywords
    if (/[a-zA-Z_]/.test(char)) {
      let value = "";

      while (
        position < sql.length &&
        /[a-zA-Z0-9_]/.test(sql[position])
      ) {
        value += sql[position];
        position++;
      }

      const upperValue = value.toUpperCase();

      tokens.push({
        type: KEYWORDS.includes(upperValue)
          ? "KEYWORD"
          : "IDENTIFIER",
        value: KEYWORDS.includes(upperValue)
          ? upperValue
          : value,
      });

      continue;
    }

    // Operators
    const operator = OPERATORS.find((op) =>
      sql.startsWith(op, position)
    );

    if (operator) {
      tokens.push({ type: "OPERATOR", value: operator });
      position += operator.length;
      continue;
    }

    // Punctuation
    if ([",", ";", "(", ")"].includes(char)) {
      tokens.push({ type: "PUNCTUATION", value: char });
      position++;
      continue;
    }

    throw new Error(
      `Unexpected character "${char}" at position ${position}`
    );
  }

  return tokens;
}
