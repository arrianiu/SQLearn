
import { parseSQL } from "./parser.js";
import { explainSQL } from "./explanation.js";

const testQueries = [
  {
    name: "AND condition",
    query: "SELECT name, age FROM students WHERE age > 18 AND age < 25;",
  },
  {
    name: "OR condition",
    query: "SELECT name, city FROM students WHERE city = 'Manila' OR city = 'Cebu';",
  },
  {
    name: "LIKE condition",
    query: "SELECT name FROM students WHERE name LIKE 'A%';",
  },
  {
    name: "IN condition",
    query: "SELECT name, age FROM students WHERE age IN (18, 19, 20);",
  },
  {
    name: "BETWEEN condition",
    query: "SELECT name, age FROM students WHERE age BETWEEN 18 AND 25;",
  },
  {
    name: "Combined conditions",
    query: "SELECT name, age FROM students WHERE age > 18 AND city = 'Manila' OR age < 16;",
  },
  {
    name: "Parenthesized conditions",
    query: "SELECT name, age FROM students WHERE (age > 18 OR age < 15) AND city = 'Manila';",
  },
];

for (const test of testQueries) {
  console.log("\n==================================");
  console.log(`TEST: ${test.name}`);
  console.log(`QUERY: ${test.query}`);

  try {
    const ast = parseSQL(test.query);
    const explanation = explainSQL(ast);

    console.log("STATUS: SUCCESS");
    console.log("AST:");
    console.log(JSON.stringify(ast, null, 2));

    console.log("EXPLANATION:");
    console.log(JSON.stringify(explanation, null, 2));
  } catch (error) {
    console.log("STATUS: FAILED");
    console.log(error.message);
  }
}
