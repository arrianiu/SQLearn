
import { parseSQL } from "./parser.js";

const query = `
SELECT name, age
FROM students
WHERE age > 18
ORDER BY age DESC;
`;

try {
  const result = parseSQL(query);

  console.log("PARSER SUCCESS!");
  console.log(
    JSON.stringify(result, null, 2)
  );
} catch (error) {
  console.error("PARSER ERROR:", error.message);
}
