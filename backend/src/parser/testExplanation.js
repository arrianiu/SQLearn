
import { parseSQL } from "./parser.js";
import { explainSQL } from "./explanation.js";

const query = `
SELECT name, age
FROM students
WHERE age > 18
ORDER BY age DESC;
`;

try {
  const ast = parseSQL(query);

  const explanation = explainSQL(ast);

  console.log("EXPLANATION SUCCESS!");
  console.log(
    JSON.stringify(explanation, null, 2)
  );
} catch (error) {
  console.error(
    "EXPLANATION ERROR:",
    error.message
  );
}
