
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import fs from "node:fs";

dotenv.config();

const requiredEnv = [
  "TIDB_HOST",
  "TIDB_PORT",
  "TIDB_USER",
  "TIDB_PASSWORD",
  "TIDB_DATABASE",
  "TIDB_CA_PATH",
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

const caPath = process.env.TIDB_CA_PATH;

if (!fs.existsSync(caPath)) {
  throw new Error("TiDB CA certificate file was not found.");
}

const caCert = fs.readFileSync(caPath);

const pool = mysql.createPool({
  host: process.env.TIDB_HOST,
  port,
  user: process.env.TIDB_USER,
  password: process.env.TIDB_PASSWORD,
  database: process.env.TIDB_DATABASE,

  ssl: {
    ca: caCert,
    minVersion: "TLSv1.2",
  },

  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
});

export default pool;
