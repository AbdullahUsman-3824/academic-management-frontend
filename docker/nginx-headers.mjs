// Prints the security headers of vercel.json as nginx directives, so both hosts
// always send the same ones.
import { readFileSync } from "node:fs";

const { headers } = JSON.parse(readFileSync("vercel.json", "utf8"));
for (const { key, value } of headers.find((rule) => rule.source === "/(.*)").headers) {
  if (/["\\$]/.test(value)) throw new Error(`Cannot write ${key} for nginx`);
  console.log(`add_header ${key} "${value}" always;`);
}
