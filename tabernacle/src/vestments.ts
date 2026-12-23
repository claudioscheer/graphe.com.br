const t = (en: string, pt: string, es: string) => ({ en, pt, es });
export const garmentTitle = t(
  "Priestly garments",
  "Vestes sacerdotais",
  "Vestiduras sacerdotales",
);
export const outfits = ["priest", "high-priest", "linen"] as const;
export type Outfit = (typeof outfits)[number];
export const outfitName = {
  priest: t("Priest", "Sacerdote", "Sacerdote"),
  "high-priest": t("High priest", "Sumo sacerdote", "Sumo sacerdote"),
  linen: t("Day of Atonement", "Dia da Expiação", "Día de la Expiación"),
};
const full = t("Full view", "Corpo inteiro", "Vista completa");
const tailoring = t(
  "The cut of the tunic, the folds and the footwear are artistic choices. The linen undergarments stay covered.",
  "O corte da túnica, as dobras e os calçados são escolhas artísticas. As peças de linho usadas por baixo ficam cobertas.",
  "El corte de la túnica, los pliegues y el calzado son decisiones artísticas. Las prendas interiores de lino quedan cubiertas.",
);
const atonement = {
  title: full,
  ref: "Lv 16:4, 23–24",
  text: t(
    "After bathing, Aaron put on a linen tunic, undergarments, sash and turban to enter the inner sanctuary. He later left these garments in the tent, bathed again and put on his usual garments.",
    "Depois de se banhar, Arão vestiu a túnica, os calções, a faixa e o turbante de linho para entrar no Santo dos Santos. Depois deixou essas vestes na tenda, banhou-se de novo e vestiu as roupas habituais.",
    "Después de bañarse, Aarón se puso la túnica, los calzones, la faja y el turbante de lino para entrar en el Lugar Santísimo. Después dejó estas prendas en la tienda, volvió a bañarse y se puso sus vestiduras habituales.",
  ),
  note: tailoring,
};
export const studies = {
  priest: {
    title: full,
    ref: "Ex 28:40–43 · 39:27–29",
    text: t(
      "Aaron’s sons wore fine linen tunics, caps and embroidered sashes. Linen undergarments covered them from waist to thigh when they entered the tent or approached the altar.",
      "Os filhos de Arão usavam túnicas e gorros de linho fino e faixas bordadas. Ao entrar na tenda ou se aproximar do altar, usavam calções de linho da cintura às coxas.",
      "Los hijos de Aarón llevaban túnicas y gorros de lino fino y fajas bordadas. Al entrar en la tienda o acercarse al altar, llevaban calzones de lino desde la cintura hasta los muslos.",
    ),
    note: tailoring,
  },
  "high-priest": {
    title: full,
    ref: "Ex 28:1–5 · Lv 8:7–9",
    text: t(
      "Moses dressed Aaron in a tunic, sash, robe and ephod. He fastened the breastpiece over Aaron’s heart and placed the gold plate on the front of his turban.",
      "Moisés vestiu Arão com a túnica, a faixa, o manto e o éfode. Prendeu o peitoral sobre o coração de Arão e pôs a lâmina de ouro na frente do turbante.",
      "Moisés vistió a Aarón con la túnica, la faja, el manto y el efod. Sujetó el pectoral sobre el corazón de Aarón y puso la lámina de oro en la parte delantera del turbante.",
    ),
    note: t(
      "The texts name the garments and their materials. We chose the cut, the shades of the yarns and the woven designs.",
      "Os textos indicam as peças e os materiais. Escolhemos o corte, os tons dos fios e os desenhos do tecido.",
      "Los textos indican las prendas y los materiales. Elegimos el corte, los tonos de los hilos y los motivos del tejido.",
    ),
  },
  linen: atonement,
  tunic: {
    title: t("Linen tunic", "Túnica de linho", "Túnica de lino"),
    ref: "Ex 28:39–43 · 39:27–29 · Lv 16:4",
    text: t(
      "Aaron and his sons wore woven linen tunics over linen undergarments. Aaron also wore a linen tunic for the service inside the veil.",
      "Arão e seus filhos vestiam túnicas de linho sobre os calções de linho. Arão também usava uma túnica de linho para o serviço além do véu.",
      "Aarón y sus hijos llevaban túnicas de lino sobre los calzones de lino. Aarón también usaba una túnica de lino para el servicio detrás del velo.",
    ),
    note: tailoring,
  },
  cap: {
    title: t("Linen cap", "Gorro de linho", "Gorro de lino"),
    ref: "Ex 28:40 · 39:28",
    text: t(
      "Exodus distinguishes the fine linen caps of Aaron’s sons from Aaron’s turban.",
      "Êxodo distingue os gorros de linho fino dos filhos de Arão do turbante de Arão.",
      "Éxodo distingue los gorros de lino fino de los hijos de Aarón del turbante de Aarón.",
    ),
    note: t(
      "We gave the cap a rounded crown and a folded edge.",
      "Escolhemos um gorro arredondado com a borda dobrada.",
      "Elegimos un gorro redondeado con el borde doblado.",
    ),
  },
  sash: {
    title: t("Sash", "Faixa", "Faja"),
    ref: "Ex 39:27–29",
    text: t(
      "The priests wore embroidered sashes of fine linen with blue, purple and scarlet yarn.",
      "Os sacerdotes usavam faixas de linho fino bordadas com fios azuis, púrpura e escarlates.",
      "Los sacerdotes llevaban fajas de lino fino bordadas con hilos azules, púrpura y escarlata.",
    ),
    note: t(
      "The diamond pattern, width and knot are illustrative.",
      "O desenho em losangos, a largura e o nó são ilustrativos.",
      "Los rombos, el ancho y el nudo son ilustrativos.",
    ),
  },
  turban: {
    title: t("Linen turban", "Turbante de linho", "Turbante de lino"),
    ref: "Lv 16:4",
    text: t(
      "Aaron wrapped his head in linen for this part of the service. Leviticus lists four linen garments here.",
      "Arão cobria a cabeça com linho nesta parte do serviço. Levítico menciona quatro peças de linho.",
      "Aarón se cubría la cabeza con lino en esta parte del servicio. Levítico menciona cuatro prendas de lino.",
    ),
    note: t(
      "The number and direction of the folds are illustrative.",
      "O número e a direção das voltas são ilustrativos.",
      "El número y la dirección de las vueltas son ilustrativos.",
    ),
  },
  "linen-sash": {
    title: t("Linen sash", "Faixa de linho", "Faja de lino"),
    ref: "Lv 16:4",
    text: t(
      "Aaron tied the linen sash around his tunic after bathing.",
      "Depois do banho, Arão amarrou a faixa de linho sobre a túnica.",
      "Después de bañarse, Aarón se ató la faja de lino sobre la túnica.",
    ),
    note: t(
      "We show undyed cloth and a side knot. Leviticus specifies the material.",
      "Mostramos tecido sem tingimento e um nó lateral. Levítico especifica o material.",
      "Mostramos tela sin teñir y un nudo lateral. Levítico especifica el material.",
    ),
  },
  plate: {
    title: t("Gold plate", "Lâmina de ouro", "Lámina de oro"),
    ref: "Ex 28:36–38 · 39:30–31",
    text: t(
      "A blue cord held a plate of pure gold against Aaron’s forehead. The inscription means “Holy to the LORD”.",
      "Um cordão azul prendia uma lâmina de ouro puro à testa de Arão. A inscrição significa “Santidade ao SENHOR”.",
      "Un cordón azul sujetaba una lámina de oro puro a la frente de Aarón. La inscripción significa «Santidad al SEÑOR».",
    ),
    note: t(
      "We use modern Hebrew lettering for readability. The plate’s outline is illustrative.",
      "Usamos letras hebraicas modernas para facilitar a leitura. O contorno da lâmina é ilustrativo.",
      "Usamos letras hebreas modernas para facilitar la lectura. La forma de la lámina es ilustrativa.",
    ),
  },
  ephod: {
    title: t("Ephod", "Éfode", "Efod"),
    ref: "Ex 28:6–14 · 39:2–7",
    text: t(
      "The ephod combined gold thread, fine linen and blue, purple and scarlet yarn. Each shoulder carried a stone engraved with six names of Israel’s sons, in birth order.",
      "O éfode combinava ouro, linho fino e fios azuis, púrpura e escarlates. Cada ombro levava uma pedra com seis nomes dos filhos de Israel, na ordem de nascimento.",
      "El efod combinaba oro, lino fino e hilos azules, púrpura y escarlata. Cada hombro llevaba una piedra con seis nombres de los hijos de Israel, en orden de nacimiento.",
    ),
    note: t(
      "The panel shape and embroidery are inferred. The model omits the tiny names on the shoulder stones.",
      "O formato das peças e o bordado são estimativas. O modelo omite os nomes gravados nas pedras.",
      "La forma de los paneles y el bordado son estimaciones. El modelo omite los nombres grabados en las piedras.",
    ),
  },
  breastpiece: {
    title: t("Breastpiece", "Peitoral", "Pectoral"),
    ref: "Ex 28:15–30 · 39:8–21",
    text: t(
      "Four rows of three stones bore the names of Israel’s tribes. The folded square measured one span on each side (½ cubit, ≈ 0.225 m). It held the Urim and Thummim.",
      "Quatro fileiras de três pedras traziam os nomes das tribos de Israel. O peitoral dobrado media um palmo de cada lado (½ côvado, ≈ 0,225 m). Guardava o Urim e o Tumim.",
      "Cuatro filas de tres piedras llevaban los nombres de las tribus de Israel. El pectoral doblado medía un palmo por lado (½ codo, ≈ 0,225 m). Contenía el Urim y el Tumim.",
    ),
    note: t(
      "The stones’ colors and cuts are illustrative. We engrave the names in modern Hebrew letters and leave the Urim and Thummim unseen because their form is uncertain.",
      "As cores e a lapidação das pedras são ilustrativas. Gravamos os nomes em letras hebraicas modernas. A forma do Urim e do Tumim é incerta, por isso ficam ocultos.",
      "Los colores y la talla de las piedras son ilustrativos. Grabamos los nombres en letras hebreas modernas. La forma del Urim y el Tumim es incierta, por eso quedan ocultos.",
    ),
  },
  robe: {
    title: t("Robe", "Manto", "Manto"),
    ref: "Ex 28:31–32 · 39:22–23",
    text: t(
      "The robe of the ephod was woven entirely of blue yarn. Its opening for the head had a woven edge so that it would not tear.",
      "O manto do éfode era todo tecido em fio azul. A abertura para a cabeça tinha uma borda tecida para que não se rasgasse.",
      "El manto del efod estaba tejido por completo en hilo azul. La abertura para la cabeza tenía un borde tejido para que no se rasgara.",
    ),
    note: t(
      "Exodus does not mention sleeves or give a length. We show a sleeveless robe that reaches the shins over the linen tunic.",
      "Êxodo não menciona mangas nem indica o comprimento. Mostramos um manto sem mangas, até as canelas, sobre a túnica de linho.",
      "Éxodo no menciona mangas ni indica el largo. Mostramos un manto sin mangas, hasta las espinillas, sobre la túnica de lino.",
    ),
  },
  hem: {
    title: t(
      "Bells and pomegranates",
      "Sinos e romãs",
      "Campanillas y granadas",
    ),
    ref: "Ex 28:33–35 · 39:24–26",
    text: t(
      "Gold bells alternated with woven pomegranates around the hem of the blue robe. The bells sounded when Aaron entered and left the sanctuary.",
      "Sinos de ouro se alternavam com romãs de fios coloridos na barra do manto azul. Os sinos soavam quando Arão entrava e saía do santuário.",
      "Campanillas de oro se alternaban con granadas de hilos de colores en el borde del manto azul. Sonaban cuando Aarón entraba y salía del santuario.",
    ),
    note: t(
      "Exodus gives the sequence. We chose the count, spacing and shape of the ornaments.",
      "Êxodo indica a sequência. Escolhemos a quantidade, o espaçamento e o formato dos enfeites.",
      "Éxodo indica la secuencia. Elegimos la cantidad, la separación y la forma de los adornos.",
    ),
  },
};
export type Detail = keyof typeof studies;
export const topics: Record<Outfit, Detail[]> = {
  priest: ["priest", "cap", "tunic", "sash"],
  "high-priest": [
    "high-priest",
    "plate",
    "breastpiece",
    "ephod",
    "robe",
    "hem",
  ],
  linen: ["linen", "turban", "tunic", "linen-sash"],
};
export function readGarments(params: URLSearchParams) {
  const outfit = outfits.find(o => o === params.get("garments"));
  if (!outfit) return;
  const detail = topics[outfit].find(d => d === params.get("detail")) ?? outfit;
  const stone = Number(params.get("stone"));
  return {
    outfit,
    detail,
    // The address counts the stones from one.
    stone:
      detail === "breastpiece" &&
      Number.isInteger(stone) &&
      stone > 0 &&
      stone <= 12
        ? stone - 1
        : undefined,
  };
}
