// Optional publish step. The standalone build doesn't import the parent site.
import { cp, stat } from "node:fs/promises";
import { routes } from "./.emit/text.js";
await stat("../out/index.html");
const targets = ["/assets/tabernacle/", ...Object.values(routes)];
for (const target of targets) {
  const dest = "../out" + target.slice(0, -1);
  const existing = await stat(dest).catch(err => {
    if (err.code !== "ENOENT") throw err;
  });
  if (existing) throw new Error("Existing Graphe path " + dest);
}
for (const target of targets)
  await cp("dist" + target, "../out" + target, {
    recursive: true,
    force: false,
    errorOnExist: true,
  });
