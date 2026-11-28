
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import fs from "node:fs";

dotenv.config();

const requiredEnv = [
  "TIDB_HOST",
  "TIDB_PORT",
  "TIDB_PRACTICE_USER",
  "TIDB_PRACTICE_PASSWORD",
];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

const port = Number(process.env.TIDB_PORT);

if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  throw new Error("TIDB_PORT must be a valid port number.");
}

// Support both local certificate files and Vercel environment variables.
let caCert;

if (process.env.TIDB_CA_CERT_BASE64) {
  caCert = Buffer.from(process.env.TIDB_CA_CERT_BASE64, "base64");
} else if (process.env.TIDB_CA_PATH && fs.existsSync(process.env.TIDB_CA_PATH)) {
  caCert = fs.readFileSync(process.env.TIDB_CA_PATH);
} else {
  throw new Error("TiDB CA certificate is missing.");
}

const practicePool = mysql.createPool({
  host: process.env.TIDB_HOST,
  port,
  user: process.env.TIDB_PRACTICE_USER,
  password: process.env.TIDB_PRACTICE_PASSWORD,
  database: "sqlearn_practice",

  ssl: {
    minVersion: "TLSv1.2",
    ca: caCert,
  },

  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
  multipleStatements: false,
});

export default practicePool;
