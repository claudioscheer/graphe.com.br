import { bake, bakeTemple } from "./bake.mjs";
import { build } from "esbuild";
import { mkdir, rm, readFile, writeFile, copyFile } from "node:fs/promises";
import * as tabernacle from "./.emit/text.js";
import * as temple from "./.emit/temple/text.js";
const dir = "dist/assets/tabernacle";
await rm("dist", { recursive: true, force: true });
await mkdir(dir, { recursive: true });
const scene = await bake(dir);
// The two pages share their code, their fonts and their people.
const { metafile } = await build({
  entryPoints: {
    main: ".emit/main.js",
    style: "src/style.css",
    "temple-main": ".emit/temple/main.js",
    "temple-style": "src/temple/style.css",
  },
  bundle: true,
  define: {
    __SCENE__: JSON.stringify(scene),
    __TEMPLE__: JSON.stringify(await bakeTemple(dir, scene.figures)),
  },
  format: "esm",
  splitting: true,
  outdir: dir,
  entryNames: "[name]-[hash]",
  chunkNames: "[name]-[hash]",
  assetNames: "[name]-[hash]",
  loader: { ".woff2": "file" },
  minify: true,
  metafile: true,
  target: "es2022",
  legalComments: "linked",
});
for (const font of ["outfit", "fraunces"])
  await copyFile(
    "node_modules/@fontsource-variable/" + font + "/LICENSE",
    dir + "/" + font + "-LICENSE.txt",
  );
for (const lib of ["lucide", "three"])
  await copyFile(
    "node_modules/" + lib + "/LICENSE",
    dir + "/" + lib + "-LICENSE.txt",
  );
const pathFor = entry =>
  Object.keys(metafile.outputs)
    .find(x => metafile.outputs[x].entryPoint === entry)
    .replace(/^dist\//, "/");
const template = await readFile("index.html", "utf8");
const pages = [
  {
    ...tabernacle,
    script: ".emit/main.js",
    style: "src/style.css",
    logo: "M4 44h48M7 40h42M11 40V20h34v20M6 20h44l-7-6H13zM15 23v14m4-14v14m18-14v14m4-14v14M23 40V24h10v16M28 25v15M28 4v6m-8-3 2 3m14-3-2 3M4 25v15m48-15v15",
  },
  {
    ...temple,
    script: ".emit/temple/main.js",
    style: "src/temple/style.css",
    logo: "M4 46h48M8 42h40M12 42V12h32v30M10 12V7h4v3h4V7h4v3h4V7h4v3h4V7h4v3h4V7h4v5zM16 18h24M20 42V24m0-4v4m-2-4h4M36 42V24m0-4v4m-2-4h4M24 42V22h8v20M28 22v20",
  },
];
// The publish step reads where each page goes and what it is called.
await writeFile(
  "dist/pages.json",
  JSON.stringify(pages.map(({ routes, ui }) => ({ routes, title: ui.title }))),
);
for (const { routes, ui, script, style, logo } of pages) {
  const url = l => "https://graphe.com.br" + routes[l];
  for (const [language, route] of Object.entries(routes)) {
    const page = template
      .replaceAll("%lang%", language === "pt" ? "pt-BR" : language)
      .replace("%title%", ui.title[language])
      .replace("%logo%", '<path d="' + logo + '"/>')
      .replace("%css%", pathFor(style))
      .replace("%js%", pathFor(script))
      .replace("%canonical%", url(language))
      .replace(
        "%alternates%",
        Object.keys(routes)
          .map(
            l =>
              '<link rel="alternate" hreflang="' +
              l +
              '" href="' +
              url(l) +
              '">',
          )
          .join("\n"),
      );
    await mkdir("dist" + route, { recursive: true });
    await writeFile("dist" + route + "index.html", page);
  }
}
