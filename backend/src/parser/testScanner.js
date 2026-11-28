
import { scanSQL } from "./scanner.js";

const query = `
SELECT name, age
FROM students
WHERE age > 18
ORDER BY age DESC;
`;

try {
  const tokens = scanSQL(query);

  console.log("SCANNER SUCCESS!");
  console.log(tokens);
} catch (error) {
  console.error("SCANNER ERROR:", error.message);
}
