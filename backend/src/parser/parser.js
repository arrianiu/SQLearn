
import { scanSQL } from "./scanner.js";

class SQLParser {
  constructor(tokens) {
    this.tokens = tokens;
    this.position = 0;
  }

  current() {
    return this.tokens[this.position];
  }

  match(type, value = null) {
    const token = this.current();

    return Boolean(
      token &&
      token.type === type &&
      (value === null || token.value === value)
    );
  }

  consume(type, value = null) {
    const token = this.current();

    if (!this.match(type, value)) {
      throw new Error(
        `Expected ${value ?? type}, but found ${token?.value ?? "end of query"}`
      );
    }

    this.position++;
    return token;
  }

  parse() {
    const query = this.parseSelect();

    if (this.match("PUNCTUATION", ";")) {
      this.consume("PUNCTUATION", ";");
    }

    if (this.position < this.tokens.length) {
      throw new Error(`Unexpected token: ${this.current().value}`);
    }

    return query;
  }

  parseSelect() {
    this.consume("KEYWORD", "SELECT");

    let distinct = false;

    if (this.match("KEYWORD", "DISTINCT")) {
      this.consume("KEYWORD", "DISTINCT");
      distinct = true;
    }

    const columns = this.parseColumns();

    this.consume("KEYWORD", "FROM");

    const table = this.consume("IDENTIFIER").value;
    let tableAlias = null;

    if (this.match("KEYWORD", "AS")) {
      this.consume("KEYWORD", "AS");
      tableAlias = this.consume("IDENTIFIER").value;
    }

    let where = null;
    let groupBy = null;
    let having = null;
    let orderBy = null;
    let limit = null;
    let offset = 0;

    if (this.match("KEYWORD", "WHERE")) {
      where = this.parseWhere();
    }

    if (this.match("KEYWORD", "GROUP")) {
      groupBy = this.parseGroupBy();
    }

    if (this.match("KEYWORD", "HAVING")) {
      having = this.parseHaving();
    }

    if (this.match("KEYWORD", "ORDER")) {
      orderBy = this.parseOrderBy();
    }

    if (this.match("KEYWORD", "LIMIT")) {
      const pagination = this.parseLimit();
      limit = pagination.limit;
      offset = pagination.offset;
    }

    return {
      type: "SELECT",
      distinct,
      columns,
      table,
      tableAlias,
      where,
      groupBy,
      having,
      orderBy,
      limit,
      offset,
    };
  }

  parseColumns() {
    const columns = [this.parseColumnExpression()];

    while (this.match("PUNCTUATION", ",")) {
      this.consume("PUNCTUATION", ",");
      columns.push(this.parseColumnExpression());
    }

    return columns;
  }

  parseColumnExpression() {
    let expression;

    if (
      this.match("IDENTIFIER") &&
      ["COUNT", "SUM", "AVG", "MIN", "MAX"].includes(
        this.current().value.toUpperCase()
      )
    ) {
      const functionName = this.consume("IDENTIFIER").value.toUpperCase();

      this.consume("PUNCTUATION", "(");

      let argument;

      if (this.match("OPERATOR", "*")) {
        argument = this.consume("OPERATOR", "*").value;
      } else {
        argument = this.consume("IDENTIFIER").value;
      }

      this.consume("PUNCTUATION", ")");

      expression = `${functionName}(${argument})`;
    } else if (this.match("OPERATOR", "*")) {
      expression = this.consume("OPERATOR", "*").value;
    } else {
      expression = this.consume("IDENTIFIER").value;
    }

    let alias = null;

    if (this.match("KEYWORD", "AS")) {
      this.consume("KEYWORD", "AS");
      alias = this.consume("IDENTIFIER").value;
    }

    return { expression, alias };
  }

  parseWhere() {
    this.consume("KEYWORD", "WHERE");
    return this.parseOr();
  }

  parseOr() {
    const conditions = [this.parseAnd()];

    while (this.match("KEYWORD", "OR")) {
      this.consume("KEYWORD", "OR");
      conditions.push(this.parseAnd());
    }

    return conditions.length === 1
      ? conditions[0]
      : { type: "OR", conditions };
  }

  parseAnd() {
    const conditions = [this.parseCondition()];

    while (this.match("KEYWORD", "AND")) {
      this.consume("KEYWORD", "AND");
      conditions.push(this.parseCondition());
    }

    return conditions.length === 1
      ? conditions[0]
      : { type: "AND", conditions };
  }

  parseCondition() {
    if (this.match("KEYWORD", "NOT")) {
      this.consume("KEYWORD", "NOT");

      return {
        type: "NOT",
        condition: this.parseCondition(),
      };
    }

    if (this.match("PUNCTUATION", "(")) {
      this.consume("PUNCTUATION", "(");
      const condition = this.parseOr();
      this.consume("PUNCTUATION", ")");
      return condition;
    }

    const column = this.consume("IDENTIFIER").value;

    if (this.match("KEYWORD", "IS")) {
      this.consume("KEYWORD", "IS");

      let not = false;

      if (this.match("KEYWORD", "NOT")) {
        this.consume("KEYWORD", "NOT");
        not = true;
      }

      this.consume("KEYWORD", "NULL");

      return { type: "IS NULL", column, not };
    }

    let not = false;

    if (this.match("KEYWORD", "NOT")) {
      this.consume("KEYWORD", "NOT");
      not = true;
    }

    if (this.match("KEYWORD", "LIKE")) {
      this.consume("KEYWORD", "LIKE");

      return {
        type: "LIKE",
        column,
        pattern: this.consume("STRING").value,
        not,
      };
    }

    if (this.match("KEYWORD", "IN")) {
      this.consume("KEYWORD", "IN");
      this.consume("PUNCTUATION", "(");

      const values = [this.parseValue()];

      while (this.match("PUNCTUATION", ",")) {
        this.consume("PUNCTUATION", ",");
        values.push(this.parseValue());
      }

      this.consume("PUNCTUATION", ")");

      return { type: "IN", column, values, not };
    }

    if (this.match("KEYWORD", "BETWEEN")) {
      this.consume("KEYWORD", "BETWEEN");

      const lower = this.parseValue();
      this.consume("KEYWORD", "AND");
      const upper = this.parseValue();

      return { type: "BETWEEN", column, lower, upper, not };
    }

    if (not) {
      throw new Error("Expected LIKE, IN, or BETWEEN after NOT.");
    }

const operator = this.consume("OPERATOR").value;

const validOperators = [
  "=",
  "!=",
  "<>",
  ">",
  "<",
  ">=",
  "<=",
];

if (!validOperators.includes(operator)) {
  throw new Error(`Invalid comparison operator: ${operator}`);
}

const value = this.parseValue();

return { type: "COMPARISON", column, operator, value };
  }

  parseValue() {
    const token = this.current();

    if (!token) {
      throw new Error("Expected a value.");
    }

    if (token.type === "NUMBER") {
      this.position++;
      return Number(token.value);
    }

    if (token.type === "STRING") {
      this.position++;
      return token.value;
    }

    if (token.type === "KEYWORD" && token.value === "NULL") {
      this.position++;
      return null;
    }

    throw new Error(`Invalid value: ${token.value}`);
  }

  parseGroupBy() {
    this.consume("KEYWORD", "GROUP");
    this.consume("KEYWORD", "BY");

    const columns = [this.consume("IDENTIFIER").value];

    while (this.match("PUNCTUATION", ",")) {
      this.consume("PUNCTUATION", ",");
      columns.push(this.consume("IDENTIFIER").value);
    }

    return columns;
  }

  parseHaving() {
    this.consume("KEYWORD", "HAVING");

    const functionName = this.consume("IDENTIFIER").value.toUpperCase();

    if (!["COUNT", "SUM", "AVG", "MIN", "MAX"].includes(functionName)) {
      throw new Error("Unsupported HAVING aggregate function.");
    }

    this.consume("PUNCTUATION", "(");

    const argument = this.match("OPERATOR", "*")
      ? this.consume("OPERATOR", "*").value
      : this.consume("IDENTIFIER").value;

    this.consume("PUNCTUATION", ")");

    const operator = this.consume("OPERATOR").value;

const validOperators = [
  "=",
  "!=",
  "<>",
  ">",
  "<",
  ">=",
  "<=",
];

if (!validOperators.includes(operator)) {
  throw new Error(`Invalid HAVING comparison operator: ${operator}`);
}

const value = this.parseValue();

    return { functionName, argument, operator, value };
  }

  parseOrderBy() {
    this.consume("KEYWORD", "ORDER");
    this.consume("KEYWORD", "BY");

    const columns = [];

    do {
      const column = this.consume("IDENTIFIER").value;
      let direction = "ASC";

      if (this.match("KEYWORD", "ASC")) {
        this.consume("KEYWORD", "ASC");
      } else if (this.match("KEYWORD", "DESC")) {
        this.consume("KEYWORD", "DESC");
        direction = "DESC";
      }

      columns.push({ column, direction });

      if (!this.match("PUNCTUATION", ",")) {
        break;
      }

      this.consume("PUNCTUATION", ",");
    } while (true);

    return columns;
  }

  parseLimit() {
    this.consume("KEYWORD", "LIMIT");

    const first = Number(this.consume("NUMBER").value);

    if (!Number.isSafeInteger(first) || first < 0) {
      throw new Error("LIMIT must be a non-negative integer.");
    }

    // MySQL syntax: LIMIT offset, count
    if (this.match("PUNCTUATION", ",")) {
      this.consume("PUNCTUATION", ",");

      const count = Number(this.consume("NUMBER").value);

      if (!Number.isSafeInteger(count) || count < 0) {
        throw new Error("LIMIT must be a non-negative integer.");
      }

      return { limit: count, offset: first };
    }

    let offset = 0;

    if (this.match("KEYWORD", "OFFSET")) {
      this.consume("KEYWORD", "OFFSET");
      offset = Number(this.consume("NUMBER").value);

      if (!Number.isSafeInteger(offset) || offset < 0) {
        throw new Error("OFFSET must be a non-negative integer.");
      }
    }

    return { limit: first, offset };
  }
}

export function parseSQL(sql) {
  if (typeof sql !== "string" || !sql.trim()) {
    throw new Error("SQL query cannot be empty.");
  }

  const tokens = scanSQL(sql);
  const parser = new SQLParser(tokens);

  return parser.parse();
}