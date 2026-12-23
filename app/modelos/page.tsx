import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Layout from "@/components/layout";
import { MODELS_URL, TABERNACLE_URL, TEMPLE_URL } from "@/lib/links";
import { generatePageMetadata } from "@/lib/metadata";

export const metadata = generatePageMetadata({
  title: "Modelos bíblicos",
  description:
    "Explore em 3D o Tabernáculo de Moisés e o Templo de Salomão e confira as passagens bíblicas que orientaram cada reconstrução.",
  path: MODELS_URL,
});

const models = [
  {
    title: "O Tabernáculo de Moisés",
    reference: "Êxodo 25–40",
    href: TABERNACLE_URL,
    image: "/home/tabernaculo.jpg",
    alt: "Vista do pátio com o altar de bronze, a bacia e a entrada do Tabernáculo",
    description:
      "Percorra o pátio, entre no Santo Lugar e acompanhe as cerimônias dos sacerdotes. Selecione um objeto para ler o que a Bíblia diz sobre ele e descobrir quais detalhes foram estimados na reconstrução.",
    requirement: "Requer um navegador com suporte a WebGPU.",
  },
  {
    title: "O Templo de Salomão",
    reference: "1 Reis 5–8 · 2 Crônicas 2–7",
    href: TEMPLE_URL,
    image: "/home/templo.jpg",
    alt: "Vista do templo de pedra com as colunas Jaquim e Boaz, o altar de bronze e o Mar de bronze",
    description:
      "Atravesse os pátios, entre no salão revestido de ouro e veja a inauguração, da chegada da arca à festa. Em cada lugar, o texto separa o que está na Bíblia, o que vem da história e da arqueologia e o que nós imaginamos.",
    requirement: "Requer um navegador com suporte a WebGPU.",
  },
];

export default function ModelsPage() {
  return (
    <Layout>
      <header className="border-line-strong border-b pb-8">
        <h1 className="page-title text-ink">Modelos bíblicos</h1>
        <p className="lede mt-5 max-w-2xl">
          Explore em 3D os lugares descritos na Bíblia.
        </p>
      </header>
      {models.map(model => (
        <article key={model.href} className="border-line border-b py-10">
          <a
            href={model.href}
            className="group grid items-center gap-8 lg:grid-cols-12 lg:gap-12"
          >
            <div className="frame image-shadow lg:col-span-7">
              <Image
                src={model.image}
                alt={model.alt}
                width={1400}
                height={900}
                className="h-auto w-full"
              />
            </div>
            <div className="lg:col-span-5">
              <p className="meta text-brass">{model.reference}</p>
              <h2 className="section-title mt-3">{model.title}</h2>
              <p className="lede mt-5">{model.description}</p>
              <span className="btn btn-primary mt-7">
                Abrir modelo 3D
                <ArrowUpRight
                  size={15}
                  aria-hidden="true"
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </span>
              {model.requirement && (
                <p className="text-ink-soft mt-3 text-sm">
                  {model.requirement}
                </p>
              )}
            </div>
          </a>
        </article>
      ))}
    </Layout>
  );
}
