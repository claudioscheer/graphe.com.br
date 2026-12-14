import { bake } from "./bake.mjs";
import { build } from "esbuild";
import { mkdir, rm, readFile, writeFile, copyFile } from "node:fs/promises";
import { routes, ui } from "./.emit/text.js";
const dir = "dist/assets/tabernacle";
await rm("dist", { recursive: true, force: true });
await mkdir(dir, { recursive: true });
const { metafile } = await build({
  entryPoints: [".emit/main.js", "src/style.css"],
  bundle: true,
  define: { __SCENE__: JSON.stringify(await bake(dir)) },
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
const pathFor = ext =>
  Object.keys(metafile.outputs)
    .find(x => x.endsWith(ext) && metafile.outputs[x].entryPoint)
    .replace(/^dist\//, "/");
const template = await readFile("index.html", "utf8");
const url = l => "https://graphe.com.br" + routes[l];
for (const [language, route] of Object.entries(routes)) {
  const page = template
    .replaceAll("%lang%", language === "pt" ? "pt-BR" : language)
    .replace("%title%", ui.title[language])
    .replace("%css%", pathFor(".css"))
    .replace("%js%", pathFor(".js"))
    .replace("%canonical%", url(language))
    .replace(
      "%alternates%",
      Object.keys(routes)
        .map(
          l =>
            '<link rel="alternate" hreflang="' + l + '" href="' + url(l) + '">',
        )
        .join("\n"),
    );
  await mkdir("dist" + route, { recursive: true });
  await writeFile("dist" + route + "index.html", page);
}
