export const routes = {
  en: "/en/tabernacle/",
  pt: "/pt/tabernaculo/",
  es: "/es/tabernaculo/",
};
export type Lang = keyof typeof routes;
const t = (en: string, pt: string, es: string) => ({ en, pt, es });
export const ui = {
  directions: t(
    "N NE E SE S SW W NW",
    "N NE L SE S SO O NO",
    "N NE E SE S SO O NO",
  ),
  title: t("The Tabernacle", "O Tabernáculo", "El Tabernáculo"),
  ex: t("Exodus", "Êxodo", "Éxodo"),
  day: t("Day", "Dia", "Día"),
  night: t("Night", "Noite", "Noche"),
  language: t("Language", "Idioma", "Idioma"),
  full: t("Full screen", "Tela cheia", "Pantalla completa"),
  close: t("Close", "Fechar", "Cerrar"),
  reset: t("Reset view", "Restaurar vista", "Restablecer vista"),
  controls: t("Controls", "Controles", "Controles"),
  camps: t("Tribes", "Tribos", "Tribus"),
  numbers: t("Numbers", "Números", "Números"),
  near: t("Near the sanctuary", "Perto do santuário", "Cerca del santuario"),
  campNote: t(
    "Three tribes camped on each side of the sanctuary. The highlighted tents illustrate the group you selected. Their exact positions are unknown.",
    "Três tribos acampavam de cada lado do santuário. As tendas em destaque representam o grupo escolhido. A posição exata de cada tenda é desconhecida.",
    "Tres tribus acampaban a cada lado del santuario. Las tiendas resaltadas representan al grupo elegido. Se desconoce la ubicación exacta de cada tienda.",
  ),
  objects: t("Objects", "Objetos", "Objetos"),
  first: t("First person", "Primeira pessoa", "Primera persona"),
  third: t("Third person", "Terceira pessoa", "Tercera persona"),
  fly: t("Aerial view", "Vista aérea", "Vista aérea"),
  move: t("Move", "Mover", "Mover"),
  run: t("Walk faster", "Andar mais rápido", "Caminar más rápido"),
  flyUp: t("Descend / ascend", "Descer / subir", "Bajar / subir"),
  look: t("Look around", "Olhar ao redor", "Mirar alrededor"),
  drag: t("Drag", "Arrastar", "Arrastrar"),
  wheel: t("Scroll", "Rolar", "Desplazar"),
  zoom: t("Zoom", "Zoom", "Zoom"),
  switch: t("Change camera", "Mudar câmera", "Cambiar cámara"),
  inspect: t("Inspect", "Examinar", "Examinar"),
  hide: t("Hide interface", "Ocultar interface", "Ocultar interfaz"),
  showPins: t(
    "Object markers",
    "Marcadores de objetos",
    "Marcadores de objetos",
  ),
  help: t(
    "Click the ground to walk. Drag to look around. Select an object to study it or a tent to identify its camp.",
    "Clique no chão para andar. Arraste para olhar ao redor. Selecione um objeto para estudá-lo ou uma tenda para identificar o acampamento.",
    "Haz clic en el suelo para caminar. Arrastra para mirar alrededor. Selecciona un objeto para estudiarlo o una tienda para identificar el campamento.",
  ),
  orientation: t("The courtyard", "O pátio", "El atrio"),
  rotate: t("Drag to rotate", "Arraste para girar", "Arrastra para girar"),
  cubits: t("cubits", "côvados", "codos"),
  scale: t("1 cubit ≈ 0.45 m", "1 côvado ≈ 0,45 m", "1 codo ≈ 0,45 m"),
  reconstruction: t("Reconstruction", "Reconstrução", "Reconstrucción"),
  loading: t(
    "Preparing the courtyard…",
    "Preparando o pátio…",
    "Preparando el atrio…",
  ),
  retry: t("Try again", "Tentar novamente", "Reintentar"),
  unknown: t(
    "Object unavailable in this courtyard",
    "Objeto indisponível neste pátio",
    "Objeto no disponible en este atrio",
  ),
  gpu: t("WebGPU required", "WebGPU necessário", "Se necesita WebGPU"),
  failed: t(
    "Could not open the courtyard",
    "Não foi possível abrir o pátio",
    "No se pudo abrir el atrio",
  ),
  lost: t(
    "GPU connection lost",
    "Conexão com a GPU perdida",
    "Se perdió la conexión con la GPU",
  ),
  unsupported: t(
    "Open this page over HTTPS or localhost in a browser with WebGPU and hardware acceleration enabled.",
    "Abra esta página por HTTPS ou localhost em um navegador com WebGPU e aceleração de hardware ativa.",
    "Abre esta página con HTTPS o localhost en un navegador con WebGPU y aceleración por hardware activada.",
  ),
  recover: t(
    "Check your graphics settings and try again.",
    "Confira suas configurações gráficas e tente novamente.",
    "Revisa la configuración gráfica e inténtalo de nuevo.",
  ),
  stats: t("Performance", "Desempenho", "Rendimiento"),
  next: t("Next object", "Próximo objeto", "Objeto siguiente"),
  prev: t("Previous object", "Objeto anterior", "Objeto anterior"),
};
export type Label = keyof typeof ui;
export const catalog = {
  "east-gate": {
    name: t("Eastern gate", "Portão oriental", "Puerta oriental"),
    ref: "27:13-16 · 38:18-19",
    size: [20, 5],
    description: t(
      "The entrance faced east. Four pillars carried a screen woven from fine linen with blue, purple and scarlet yarn. Fifteen cubits (about 6.75 m) of linen flanked it on either side.",
      "A entrada ficava a leste. Quatro colunas sustentavam uma cortina de linho fino com fios azuis, púrpura e escarlates. De cada lado havia quinze côvados (cerca de 6,75 m) de linho.",
      "La entrada miraba al este. Cuatro columnas sostenían una cortina de lino fino con hilos azules, púrpura y escarlata. A cada lado había quince codos (unos 6,75 m) de lino.",
    ),
    note: t(
      "We chose the embroidery pattern and how the screen opens.",
      "Escolhemos o desenho do bordado e a forma de abrir a cortina.",
      "Elegimos el diseño del bordado y la forma de abrir la cortina.",
    ),
  },
  court: {
    name: t("Courtyard", "Pátio", "Atrio"),
    ref: "27:9-19",
    size: [100, 50, 5],
    description: t(
      "Fine linen surrounded the courtyard. Its posts stood on bronze bases and had silver hooks and bands. The long sides ran east to west.",
      "Cortinas de linho fino cercavam o pátio. As colunas tinham bases de bronze, ganchos e faixas de prata. Os lados mais longos seguiam de leste a oeste.",
      "Cortinas de lino fino rodeaban el atrio. Las columnas tenían bases de bronce, ganchos y bandas de plata. Los lados más largos iban de este a oeste.",
    ),
    note: t(
      "The spacing of posts at the corners and the angle of the ropes are estimates.",
      "Estimamos o espaçamento das colunas nos cantos e a inclinação das cordas.",
      "Estimamos la separación de las columnas en las esquinas y la inclinación de las cuerdas.",
    ),
  },
  "bronze-altar": {
    name: t("Bronze altar", "Altar de bronze", "Altar de bronce"),
    ref: "27:1-8 · 40:29",
    size: [5, 5, 3],
    description: t(
      "The priests presented burnt offerings here. The square altar had a hollow acacia frame covered in bronze. A horn rose from each corner. Rings held the carrying poles.",
      "Os sacerdotes ofereciam holocaustos aqui. A estrutura quadrada e oca era de madeira de acácia revestida de bronze. Havia um chifre em cada canto e argolas para os varais de transporte.",
      "Aquí los sacerdotes ofrecían holocaustos. La estructura cuadrada y hueca era de madera de acacia revestida de bronce. Tenía un cuerno en cada esquina y anillas para las varas de transporte.",
    ),
    note: t(
      "Exodus gives the dimensions. We chose the horn profile and the exact distance from the gate.",
      "Êxodo dá as medidas. Escolhemos o formato dos chifres e a distância exata até o portão.",
      "Éxodo da las medidas. Elegimos la forma de los cuernos y la distancia exacta hasta la puerta.",
    ),
  },
  "bronze-basin": {
    name: t("Bronze basin", "Bacia de bronze", "Fuente de bronce"),
    ref: "30:17-21 · 38:8",
    size: [],
    description: t(
      "The basin stood between the tent and the altar. Aaron and his sons washed their hands and feet before entering the tent or approaching the altar to serve.",
      "A bacia ficava entre a tenda e o altar. Arão e seus filhos lavavam as mãos e os pés antes de entrar na tenda ou de se aproximar do altar para servir.",
      "La fuente estaba entre la tienda y el altar. Aarón y sus hijos se lavaban las manos y los pies antes de entrar en la tienda o de acercarse al altar para servir.",
    ),
    note: t(
      "Exodus describes the bronze stand and location. It gives no dimensions or precise shape. We chose both for this model.",
      "Êxodo descreve o suporte de bronze e a posição da bacia. Nós escolhemos o formato e as medidas que aparecem aqui.",
      "Éxodo describe la base de bronce y la ubicación de la fuente. Elegimos la forma y las medidas que se ven aquí.",
    ),
  },
  "tent-screen": {
    name: t(
      "Tent of Meeting",
      "Tenda da Congregação",
      "Tabernáculo de reunión",
    ),
    ref: "26:1-14, 31-37",
    size: [],
    description: t(
      "A woven screen hung from five pillars at the entrance. Layers of linen, goat hair and skins covered the sanctuary. The veil inside separated the Holy Place from the Most Holy Place.",
      "Uma cortina pendia de cinco colunas na entrada. Camadas de linho, pelos de cabra e peles cobriam o santuário. Lá dentro, o véu separava o Santo Lugar do Santo dos Santos.",
      "Una cortina colgaba de cinco columnas en la entrada. Capas de lino, pelo de cabra y pieles cubrían el santuario. En el interior, el velo separaba el Lugar Santo del Lugar Santísimo.",
    ),
    note: t(
      "The roof profile and the identity of the outer skins remain uncertain. This visit covers the exterior.",
      "O formato do teto e a origem das peles externas são incertos. Esta visita mostra o exterior.",
      "La forma del techo y el origen de las pieles exteriores son inciertos. Esta visita muestra el exterior.",
    ),
  },
};
export type Id = keyof typeof catalog;
export const ids = Object.keys(catalog) as Id[];

export function meters(dimensions: readonly number[], lang: Lang) {
  const format = new Intl.NumberFormat(lang, { maximumFractionDigits: 3 });
  return "≈ " + dimensions.map(n => format.format(n * 0.45)).join(" × ") + " m";
}
