import fs from "node:fs";
const packages = JSON.parse(fs.readFileSync("package-lock.json")).packages;
for (const [dir, meta] of Object.entries(packages)) {
  if (!dir.includes("node_modules/") || meta.link || !fs.existsSync(dir))
    continue;
  console.log("\n## " + dir + " " + meta.version + " · " + meta.license + "\n");
  for (const f of fs
    .readdirSync(dir)
    .filter(
      (f) =>
        /^(license|copying|notice)(\.|$)/i.test(f) &&
        fs.statSync(dir + "/" + f).isFile(),
    ))
    console.log(fs.readFileSync(dir + "/" + f, "utf8"));
}
