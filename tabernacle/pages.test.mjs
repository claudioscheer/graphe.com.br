import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";

const pages = JSON.parse(await readFile("dist/pages.json", "utf8"));

// Check the exact tree that upload-pages-artifact publishes.
const home = await readFile("../out/index.html", "utf8");
for (const tag of ["nav", "main"]) {
  const content = home.match(
    new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`),
  )?.[1];
  assert(
    content?.includes(`href="/modelos"`),
    `Missing models link in <${tag}>`,
  );
}
const models = await readFile("../out/modelos.html", "utf8");
const listed = models.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
for (const { routes, title } of pages)
  assert(
    listed.includes(`href="${routes.pt}"`),
    `Missing ${title.en} in the models collection`,
  );
for (const picture of ["tabernaculo", "templo"])
  assert((await stat(`../out/home/${picture}.jpg`)).size > 0);

const localized = pages.flatMap(({ routes, title }) =>
  Object.entries(routes).map(([lang, route]) => [title[lang], route]),
);
for (const [title, route] of localized) {
  const html = await readFile(`../out${route}index.html`, "utf8");
  assert(html.includes(`<title>${title} · Graphe</title>`), route);
  for (const pattern of [
    /<script type="module" src="([^"]+)"/,
    /<link rel="stylesheet" href="([^"]+)"/,
  ]) {
    const path = html.match(pattern)?.[1];
    assert(
      path?.startsWith("/assets/tabernacle/"),
      `Missing asset reference on ${route}`,
    );
    assert((await stat("../out" + path)).size > 0, path);
  }
}

// Include the lazy ceremony bundle, baked geometry and material maps.
const assets = "/assets/tabernacle/";
for (const file of await readdir("dist" + assets)) {
  const path = assets + file;
  const [built, published] = await Promise.all([
    readFile("dist" + path),
    readFile("../out" + path),
  ]);
  assert(
    built.length && built.equals(published),
    `Invalid deployment asset: ${path}`,
  );
}
console.log(
  "Homepage, navigation, models, localized pages and shared assets passed",
);
