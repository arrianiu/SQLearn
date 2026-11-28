
function formatValue(value) {
  if (value === null) return "NULL";
  if (typeof value === "string") {
  return `'${value.replace(/'/g, "''")}'`;
}
  return String(value);
}

function describeCondition(condition) {
  if (condition.type === "AND" || condition.type === "OR") {
    const operator = condition.type === "AND" ? "and" : "or";

    return `(${condition.conditions
      .map(describeCondition)
      .join(` ${operator} `)})`;
  }

  if (condition.type === "NOT") {
    return `NOT (${describeCondition(condition.condition)})`;
  }

  if (condition.type === "IS NULL") {
    return `${condition.column} ${condition.not ? "is not" : "is"} NULL`;
  }

  if (condition.type === "LIKE") {
    return `${condition.column} ${condition.not ? "does not match" : "matches"} the pattern ${formatValue(condition.pattern)}`;
  }

  if (condition.type === "IN") {
    const values = condition.values.map(formatValue).join(", ");

    return `${condition.column} ${condition.not ? "does not contain" : "contains"} one of these values: ${values}`;
  }

  if (condition.type === "BETWEEN") {
    return `${condition.column} ${condition.not ? "is not between" : "is between"} ${formatValue(condition.lower)} and ${formatValue(condition.upper)}, inclusive`;
  }

  if (condition.type === "COMPARISON") {
    const operators = {
      "=": "is equal to",
      ">": "is greater than",
      "<": "is less than",
      ">=": "is greater than or equal to",
      "<=": "is less than or equal to",
      "<>": "is not equal to",
      "!=": "is not equal to",
    };

    return `${condition.column} ${operators[condition.operator] ?? condition.operator} ${formatValue(condition.value)}`;
  }

  throw new Error("Unsupported condition type.");
}

function describeSelectedColumn(column) {
  const expression = column.expression;

  const match = expression.match(
    /^(COUNT|SUM|AVG|MIN|MAX)\((\*|[A-Z_][A-Z0-9_]*)\)$/i
  );

  let description = expression;

  if (match) {
    const functionName = match[1].toUpperCase();
    const argument = match[2];

    const descriptions = {
      COUNT: argument === "*"
        ? "the total number of rows"
        : `the number of non-NULL ${argument} values`,
      SUM: `the sum of ${argument} values`,
      AVG: `the average of ${argument} values`,
      MIN: `the smallest ${argument} value`,
      MAX: `the largest ${argument} value`,
    };

    description = `${descriptions[functionName]} (${expression})`;
  }

  if (column.alias) {
    description += `, labeled as ${column.alias}`;
  }

  return description;
}

export function explainSQL(ast) {
if (!ast || typeof ast !== "object" || ast.type !== "SELECT") {
  throw new Error("A valid SELECT query is required for explanation.");
}

if (!Array.isArray(ast.columns) || !ast.table) {
  throw new Error("Invalid SELECT query structure.");
}

  const explanations = [];

  const selectedColumns = ast.columns.length === 1 &&
    ast.columns[0].expression === "*"
      ? "all columns"
      : ast.columns.map(describeSelectedColumn).join(", ");

  // SELECT
  explanations.push({
    clause: "SELECT",
    explanation: `${ast.distinct ? "Retrieve only unique values of " : "Retrieve "}${selectedColumns}.`,
  });

  // FROM
  explanations.push({
    clause: "FROM",
    explanation: `Get the data from the ${ast.table} table${ast.tableAlias ? `, using ${ast.tableAlias} as its alias` : ""}.`,
  });

  // WHERE
  if (ast.where) {
    explanations.push({
      clause: "WHERE",
      explanation: `Filter the records where ${describeCondition(ast.where)}.`,
    });
  }

  // GROUP BY
  if (ast.groupBy) {
    explanations.push({
      clause: "GROUP BY",
      explanation: `Group the records based on ${ast.groupBy.join(", ")}.`,
    });
  }

  // HAVING
  if (ast.having) {
    const expression = `${ast.having.functionName}(${ast.having.argument})`;

    const operators = {
      "=": "is equal to",
      ">": "is greater than",
      "<": "is less than",
      ">=": "is greater than or equal to",
      "<=": "is less than or equal to",
      "<>": "is not equal to",
      "!=": "is not equal to",
    };

    explanations.push({
      clause: "HAVING",
      explanation: `Filter the grouped results where ${expression} ${operators[ast.having.operator] ?? ast.having.operator} ${formatValue(ast.having.value)}.`,
    });
  }

  // ORDER BY
  if (ast.orderBy) {
    const sorting = ast.orderBy.map((item) =>
      `${item.column} in ${item.direction === "DESC" ? "descending" : "ascending"} order`
    );

    explanations.push({
      clause: "ORDER BY",
      explanation: `Sort the results by ${sorting.join(", then by ")}.`,
    });
  }

  // LIMIT
  if (ast.limit !== null) {
    explanations.push({
      clause: "LIMIT",
      explanation: `Return at most ${ast.limit} records${ast.offset > 0 ? `, starting after skipping ${ast.offset} records` : ""}.`,
    });
  }

  return {
    summary: explanations.map((item) => item.explanation).join(" "),
    clauses: explanations,
  };
}
