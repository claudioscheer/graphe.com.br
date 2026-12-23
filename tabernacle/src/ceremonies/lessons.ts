import type { Lang } from "../text.js";
export const tr = (en: string, pt: string, es: string) => ({ en, pt, es });
export type Copy = Record<Lang, string>;
export type Actor =
  | "israelite"
  | "priest"
  | "high-priest"
  | "moses"
  | "attendant";
export type Site =
  | "entrance"
  | "basin"
  | "altar"
  | "camp"
  | "outside"
  | "lamp"
  | "table"
  | "incense"
  | "ark"
  | "gate"
  | "veil";
export type Animal = "bull" | "ram" | "lamb" | "goat" | "calf";
export type Visual =
  | Animal
  | "lay"
  | "wash"
  | "fire"
  | "blood"
  | "bread"
  | "grain"
  | "wine"
  | "meal"
  | "ash"
  | "change"
  | "oil"
  | "smoke"
  | "bless"
  | "cloud"
  | "linen"
  | "lots"
  | "send"
  | "payment"
  | "dedicate"
  | "offer"
  | "cleanse"
  | "household"
  | "goats"
  | "entry"
  | "people"
  | "remove"
  | "rams"
  | "confess"
  | "turn";
// One scene of a lesson. The time and the room default to those of the
// Tabernacle, which follow from the gesture and the place.
export type Beat = {
  id: string;
  site: string;
  passage: string;
  caption: Copy;
  seconds?: number;
  indoor?: boolean;
};
export type Step = Beat & {
  actor: Actor;
  site: Site;
  visual: Visual;
};
export type Lesson<S extends Beat = Step> = {
  id: string;
  title: Copy;
  group: "offerings" | "daily" | "special";
  steps: S[];
  note: Copy;
};
const step = (
  id: string,
  actor: Actor,
  site: Site,
  visual: Visual,
  passage: string,
  en: string,
  pt: string,
  es: string,
): Step => ({ id, actor, site, visual, passage, caption: tr(en, pt, es) });
const person = "israelite",
  priest = "priest",
  aaron = "high-priest",
  moses = "moses";
const wash = (actor: Actor = priest, id = "wash") =>
  step(
    id,
    actor,
    "basin",
    "wash",
    "Ex 30:17–21",
    "Before altar service or entry into the tent, the priest washes his hands and feet at the bronze basin.",
    "Antes de servir no altar ou entrar na tenda, o sacerdote lava as mãos e os pés na bacia de bronze.",
    "Antes de servir en el altar o entrar en la tienda, el sacerdote se lava las manos y los pies en la fuente de bronce.",
  );
const blood = step(
  "blood",
  priest,
  "altar",
  "blood",
  "Lv 1:5",
  "The worshipper slaughters the bull. The scene cuts to the priests, who apply its blood around the bronze altar.",
  "O israelita sacrifica o novilho. A cena passa aos sacerdotes, que aspergem o sangue ao redor do altar de bronze.",
  "El israelita sacrifica el novillo. La escena pasa a los sacerdotes, que rocían la sangre alrededor del altar de bronce.",
);
const lamp = step(
  "lamps",
  aaron,
  "lamp",
  "oil",
  "Ex 30:7–8",
  "In the morning Aaron tends the seven lamps on the south side of the Holy Place.",
  "Pela manhã, Arão cuida das sete lâmpadas no lado sul do Santo Lugar.",
  "Por la mañana, Aarón cuida las siete lámparas del lado sur del Lugar Santo.",
);
const incense = step(
  "incense",
  aaron,
  "incense",
  "smoke",
  "Ex 30:6–9",
  "Aaron burns fragrant incense on the gold altar before the veil. Animal sacrifices belong at the bronze altar outside.",
  "Arão queima incenso aromático no altar de ouro diante do véu. Os sacrifícios de animais são oferecidos no altar de bronze do lado de fora.",
  "Aarón quema incienso aromático en el altar de oro ante el velo. Los sacrificios de animales se ofrecen en el altar de bronce del exterior.",
);
const dailyGrain = step(
  "flour",
  priest,
  "altar",
  "grain",
  "Nm 28:5–8",
  "The lamb is offered with a tenth of an ephah of fine flour mixed with a quarter of a hin of oil.",
  "Com o cordeiro, oferece-se um décimo de efa de farinha fina misturada com um quarto de him de azeite.",
  "Con el cordero se ofrece la décima parte de un efa de harina fina mezclada con un cuarto de hin de aceite.",
);
const drink = step(
  "drink",
  priest,
  "altar",
  "wine",
  "Nm 28:7–8",
  "The priest pours a quarter of a hin as a drink offering to the Lord for this lamb.",
  "O sacerdote derrama um quarto de him de bebida como libação ao Senhor por esse cordeiro.",
  "El sacerdote derrama un cuarto de hin de bebida como libación al Señor por este cordero.",
);
const rhythm = tr(
  "Numbers 28:3–8 pairs the two daily lambs. The order of the cuts between the court and the tent is illustrative.",
  "Números 28:3–8 reúne os dois cordeiros diários. A ordem das cenas entre o pátio e a tenda é ilustrativa.",
  "Números 28:3–8 reúne los dos corderos diarios. El orden de las escenas entre el atrio y la tienda es ilustrativo.",
);
const offerings: Lesson[] = [
  {
    id: "burnt",
    group: "offerings",
    title: tr("Burnt offering", "Holocausto", "Holocausto"),
    note: tr(
      "Leviticus 1:10–17 places the flock offering north of the altar and gives the priest a different task for a bird. The bull scene follows the ESV reading of verse 5.",
      "Levítico 1:10–17 situa a oferta do rebanho ao norte do altar e dá outra tarefa ao sacerdote no caso das aves. A cena do novilho segue a leitura da ESV no versículo 5.",
      "Levítico 1:10–17 sitúa la ofrenda del rebaño al norte del altar y asigna otra tarea al sacerdote en el caso de las aves. La escena del novillo sigue la lectura de la ESV en el versículo 5.",
    ),
    steps: [
      step(
        "present",
        person,
        "entrance",
        "bull",
        "Lv 1:3",
        "The worshipper brings an unblemished bull to the entrance of the Tent of Meeting to seek acceptance before the Lord.",
        "O israelita traz um novilho sem defeito à entrada da Tenda da Congregação para buscar a aceitação do Senhor.",
        "El israelita lleva un novillo sin defecto a la entrada de la Tienda de reunión para buscar la aceptación del Señor.",
      ),
      step(
        "hand",
        person,
        "entrance",
        "lay",
        "Lv 1:4",
        "He rests a hand on the bull’s head. The offering is accepted on his behalf to make atonement.",
        "Ele põe a mão sobre a cabeça do novilho. A oferta é aceita em seu favor para fazer expiação.",
        "Pone la mano sobre la cabeza del novillo. La ofrenda es aceptada a su favor para hacer expiación.",
      ),
      wash(),
      blood,
      step(
        "burn",
        priest,
        "altar",
        "fire",
        "Lv 1:6–9",
        "The priests arrange the wood and portions on the fire. After the prescribed washing, the entire offering goes up in smoke.",
        "Os sacerdotes dispõem a lenha e as partes sobre o fogo. Depois da lavagem prescrita, toda a oferta sobe em fumaça.",
        "Los sacerdotes disponen la leña y las partes sobre el fuego. Tras el lavado prescrito, toda la ofrenda sube en humo.",
      ),
    ],
  },
  {
    id: "grain",
    group: "offerings",
    title: tr("Grain offering", "Oferta de cereal", "Ofrenda de cereal"),
    note: tr(
      "Compare baked offerings and firstfruits in Leviticus 2:4–16. A priest’s own grain offering was burned in full (6:22–23, ESV).",
      "Compare as ofertas assadas e as primícias em Levítico 2:4–16. A oferta de cereal do próprio sacerdote era queimada por inteiro (6:22–23, ESV).",
      "Compara las ofrendas cocidas y las primicias en Levítico 2:4–16. La ofrenda de cereal del propio sacerdote se quemaba entera (6:22–23, ESV).",
    ),
    steps: [
      step(
        "present",
        person,
        "entrance",
        "grain",
        "Lv 2:1–2, 13",
        "The worshipper brings fine flour with oil and frankincense. Salt accompanies the offering.",
        "O israelita traz farinha fina com azeite e incenso puro. O sal acompanha a oferta.",
        "El israelita trae harina fina con aceite e incienso puro. La sal acompaña la ofrenda.",
      ),
      wash(),
      step(
        "memorial",
        priest,
        "altar",
        "grain",
        "Lv 2:2",
        "The priest burns a handful of flour and oil with all the frankincense as the memorial portion.",
        "O sacerdote queima um punhado de farinha e azeite com todo o incenso como porção memorial.",
        "El sacerdote quema un puñado de harina y aceite con todo el incienso como porción memorial.",
      ),
      step(
        "remainder",
        priest,
        "entrance",
        "bread",
        "Lv 2:3 · 6:14–18 ESV",
        "The rest belongs to Aaron and his sons. They eat their portion unleavened in a holy place.",
        "O restante pertence a Arão e seus filhos. Eles comem sua porção sem fermento em lugar santo.",
        "El resto pertenece a Aarón y a sus hijos. Comen su porción sin levadura en un lugar santo.",
      ),
    ],
  },
  {
    id: "peace",
    group: "offerings",
    title: tr("Peace offering", "Oferta pacífica", "Ofrenda de paz"),
    note: tr(
      "This example is thanksgiving. For vows and freewill offerings some meat could remain for the next day (Leviticus 7:15–18).",
      "Aqui a oferta é de gratidão. Nas ofertas por voto ou voluntárias, parte da carne podia ficar para o dia seguinte (Levítico 7:15–18).",
      "Aquí la ofrenda es de gratitud. En las ofrendas por voto o voluntarias podía quedar carne para el día siguiente (Levítico 7:15–18).",
    ),
    steps: [
      step(
        "present",
        person,
        "entrance",
        "lamb",
        "Lv 3:6–8",
        "In thanksgiving, the worshipper presents a sheep without defect and lays a hand on its head.",
        "Em gratidão, o israelita apresenta um animal do rebanho sem defeito e põe a mão sobre sua cabeça.",
        "En agradecimiento, el israelita presenta una oveja sin defecto y pone la mano sobre su cabeza.",
      ),
      step(
        "loaves",
        person,
        "entrance",
        "bread",
        "Lv 7:11–14",
        "Both unleavened cakes and leavened bread accompany the thanksgiving offering. The priest receives one of each kind.",
        "Bolos sem fermento e pão fermentado acompanham a oferta de gratidão. O sacerdote recebe um de cada tipo.",
        "Tortas sin levadura y pan con levadura acompañan la ofrenda de gratitud. El sacerdote recibe uno de cada tipo.",
      ),
      wash(),
      step(
        "altar",
        priest,
        "altar",
        "blood",
        "Lv 3:8–11",
        "After the sheep is slaughtered, the priests apply the blood around the altar and burn the designated fat.",
        "Depois do sacrifício, os sacerdotes aspergem o sangue ao redor do altar e queimam a gordura indicada.",
        "Después del sacrificio, los sacerdotes rocían la sangre alrededor del altar y queman la grasa indicada.",
      ),
      step(
        "portions",
        priest,
        "altar",
        "offer",
        "Lv 7:28–34",
        "The breast and right thigh are set apart for the priests. The worshipper can share the remaining meat.",
        "O peito e a coxa direita são separados para os sacerdotes. O israelita pode repartir a carne restante.",
        "El pecho y el muslo derecho se reservan para los sacerdotes. El israelita puede compartir la carne restante.",
      ),
      step(
        "meal",
        person,
        "camp",
        "meal",
        "Lv 7:15, 19",
        "Those who are ritually clean share the meal that day. None of this thanksgiving meat may remain until morning.",
        "Os que estão ritualmente puros compartilham a refeição naquele dia. Nada dessa carne pode ficar até a manhã seguinte.",
        "Quienes están ritualmente puros comparten la comida ese día. No debe quedar carne de esta ofrenda hasta la mañana siguiente.",
      ),
    ],
  },
  {
    id: "sin",
    group: "offerings",
    title: tr("Sin offering", "Oferta pelo pecado", "Ofrenda por el pecado"),
    note: tr(
      "For the anointed priest or congregation, blood enters the tent (Leviticus 4:3–21). In the cases of 5:1–13, those of limited means may bring birds or flour.",
      "No caso do sacerdote ungido ou da comunidade, o sangue entra na tenda (Levítico 4:3–21). Nos casos de 5:1–13, quem tem poucos recursos pode trazer aves ou farinha.",
      "Para el sacerdote ungido o la comunidad, la sangre entra en la tienda (Levítico 4:3–21). En los casos de 5:1–13, quienes tienen pocos recursos pueden traer aves o harina.",
    ),
    steps: [
      step(
        "present",
        person,
        "entrance",
        "goat",
        "Lv 4:27–29",
        "An Israelite learns of an unintentional sin, brings a female goat without defect and lays a hand on its head.",
        "Ao reconhecer um pecado involuntário, o israelita traz uma cabra sem defeito e põe a mão sobre sua cabeça.",
        "Al reconocer un pecado involuntario, el israelita trae una cabra sin defecto y pone la mano sobre su cabeza.",
      ),
      wash(),
      step(
        "horns",
        priest,
        "altar",
        "blood",
        "Lv 4:29–30",
        "After the goat is slaughtered, the priest puts blood on the horns of the bronze altar and pours the rest at its base.",
        "Depois do sacrifício da cabra, o sacerdote põe sangue nos chifres do altar de bronze e derrama o restante na base.",
        "Después del sacrificio de la cabra, el sacerdote pone sangre en los cuernos del altar de bronce y vierte el resto en la base.",
      ),
      step(
        "forgiven",
        priest,
        "altar",
        "fire",
        "Lv 4:31",
        "The priest burns the fat and makes atonement. The passage promises forgiveness to the worshipper.",
        "O sacerdote queima a gordura e faz expiação. A passagem promete perdão ao israelita.",
        "El sacerdote quema la grasa y hace expiación. El pasaje promete perdón al israelita.",
      ),
    ],
  },
  {
    id: "guilt",
    group: "offerings",
    title: tr("Guilt offering", "Oferta pela culpa", "Ofrenda por la culpa"),
    note: tr(
      "The example concerns sacred property. Leviticus 6:1–7 (ESV) also addresses wrongdoing against a neighbor.",
      "O exemplo trata de bens sagrados. Levítico 6:1–7 (ESV) também trata de danos ao próximo.",
      "El ejemplo trata de bienes sagrados. Levítico 6:1–7 (ESV) también trata de daños al prójimo.",
    ),
    steps: [
      step(
        "ram",
        person,
        "entrance",
        "ram",
        "Lv 5:14–15",
        "Someone who has unintentionally misused sacred property brings an unblemished ram of the required value.",
        "Quem usou indevidamente algo sagrado sem intenção traz um carneiro sem defeito do valor exigido.",
        "Quien ha usado indebidamente algo sagrado sin intención trae un carnero sin defecto del valor requerido.",
      ),
      step(
        "restore",
        person,
        "entrance",
        "payment",
        "Lv 5:16",
        "The worshipper repays the loss and adds one fifth. The payment goes to the priest.",
        "O israelita restitui o valor do prejuízo e acrescenta um quinto. O sacerdote recebe o pagamento.",
        "El israelita restituye el valor de la pérdida y añade una quinta parte. El sacerdote recibe el pago.",
      ),
      wash(),
      step(
        "blood",
        priest,
        "altar",
        "blood",
        "Lv 7:1–5",
        "After the ram is slaughtered, the priest applies the blood around the altar and burns the specified fat.",
        "Depois do sacrifício do carneiro, o sacerdote asperge o sangue ao redor do altar e queima a gordura indicada.",
        "Tras el sacrificio del carnero, el sacerdote rocía la sangre alrededor del altar y quema la grasa indicada.",
      ),
      step(
        "atonement",
        priest,
        "entrance",
        "meal",
        "Lv 5:16 · 7:6–7",
        "The priest makes atonement and the worshipper is forgiven. The priests eat their portion in a holy place.",
        "O sacerdote faz expiação e o israelita recebe perdão. Os sacerdotes comem sua porção em lugar santo.",
        "El sacerdote hace expiación y el israelita recibe perdón. Los sacerdotes comen su porción en un lugar santo.",
      ),
    ],
  },
];
const daily: Lesson[] = [
  {
    id: "morning",
    group: "daily",
    title: tr("Morning offering", "Oferta da manhã", "Ofrenda de la mañana"),
    note: rhythm,
    steps: [
      wash(),
      step(
        "ashes",
        priest,
        "altar",
        "ash",
        "Lv 6:8–10 ESV",
        "Dressed in linen, the priest gathers the ashes beside the altar. The fire keeps burning.",
        "Vestido de linho, o sacerdote recolhe as cinzas ao lado do altar. O fogo continua aceso.",
        "Vestido de lino, el sacerdote recoge las cenizas junto al altar. El fuego sigue encendido.",
      ),
      step(
        "remove",
        priest,
        "outside",
        "remove",
        "Lv 6:11–13 ESV",
        "He changes clothes to take the ashes to a clean place outside the camp.",
        "Ele troca de roupa para levar as cinzas a um lugar puro fora do acampamento.",
        "Se cambia de ropa para llevar las cenizas a un lugar limpio fuera del campamento.",
      ),
      wash(priest, "return"),
      step(
        "lamb",
        priest,
        "altar",
        "lamb",
        "Nm 28:3–4",
        "The first of two year-old lambs without defect is presented for the morning burnt offering.",
        "O primeiro de dois cordeiros de um ano sem defeito é apresentado para o holocausto da manhã.",
        "El primero de dos corderos de un año sin defecto se presenta para el holocausto de la mañana.",
      ),
      dailyGrain,
      drink,
      wash(aaron, "aaron"),
      lamp,
      incense,
    ],
  },
  {
    id: "evening",
    group: "daily",
    title: tr("Evening offering", "Oferta da tarde", "Ofrenda de la tarde"),
    note: rhythm,
    steps: [
      wash(),
      step(
        "lamb",
        priest,
        "altar",
        "lamb",
        "Nm 28:4, 8",
        "At twilight the priest presents the second lamb for the daily burnt offering.",
        "Ao entardecer o sacerdote apresenta o segundo cordeiro para o holocausto diário.",
        "Al atardecer el sacerdote presenta el segundo cordero para el holocausto diario.",
      ),
      dailyGrain,
      drink,
      wash(aaron, "aaron"),
      step(
        "light",
        aaron,
        "lamp",
        "oil",
        "Ex 30:8 · Lv 24:1–4",
        "Aaron lights the lamps. The priests keep them burning before the Lord through the night.",
        "Arão acende as lâmpadas. Os sacerdotes as mantêm acesas diante do Senhor durante a noite.",
        "Aarón enciende las lámparas. Los sacerdotes las mantienen encendidas ante el Señor durante la noche.",
      ),
      incense,
    ],
  },
  {
    id: "incense",
    group: "daily",
    title: tr("Daily incense", "Incenso diário", "Incienso diario"),
    note: tr(
      "Exodus 30:10 separately prescribes annual purification of the gold altar’s horns. The daily incense stays outside the veil.",
      "Êxodo 30:10 também prescreve a purificação anual dos chifres do altar de ouro. O incenso diário fica diante do véu.",
      "Éxodo 30:10 también prescribe la purificación anual de los cuernos del altar de oro. El incienso diario queda ante el velo.",
    ),
    steps: [wash(aaron), lamp, incense],
  },
  {
    id: "bread",
    group: "daily",
    title: tr("Sabbath bread", "Pães do sábado", "Panes del sábado"),
    note: tr(
      "Leviticus 24:5–9 gives the count and arrangement. The loaf shape and the vessels for frankincense are reconstructed.",
      "Levítico 24:5–9 dá o número e a disposição dos pães. O formato e os recipientes do incenso são estimativas.",
      "Levítico 24:5–9 da el número y la disposición de los panes. La forma y los recipientes del incienso son estimaciones.",
    ),
    steps: [
      wash(),
      step(
        "replace",
        priest,
        "table",
        "bread",
        "Lv 24:5–8",
        "Each Sabbath the priests replace the twelve loaves in two groups of six on the pure gold table.",
        "A cada sábado os sacerdotes renovam os doze pães em dois grupos de seis na mesa de ouro puro.",
        "Cada sábado los sacerdotes renuevan los doce panes en dos grupos de seis sobre la mesa de oro puro.",
      ),
      step(
        "resin",
        priest,
        "table",
        "offer",
        "Lv 24:7",
        "Pure frankincense accompanies each group. It serves as a memorial portion for the bread.",
        "O incenso puro acompanha cada grupo. Ele serve de porção memorial pelos pães.",
        "El incienso puro acompaña cada grupo. Sirve de porción memorial por los panes.",
      ),
      step(
        "meal",
        priest,
        "entrance",
        "meal",
        "Lv 24:9",
        "Aaron and his sons eat the previous loaves in a holy place.",
        "Arão e seus filhos comem os pães anteriores em lugar santo.",
        "Aarón y sus hijos comen los panes anteriores en un lugar santo.",
      ),
    ],
  },
];
const special: Lesson[] = [
  {
    id: "atonement",
    group: "special",
    title: tr("Day of Atonement", "Dia da Expiação", "Día de la Expiación"),
    note: tr(
      "The outdoor altar in Leviticus 16:18–19 follows the NABRE note. Exodus 30:10 also describes annual purification of the gold altar. The incense cloud is distinct from the cloud over the tent.",
      "O altar externo em Levítico 16:18–19 segue a nota da NABRE. Êxodo 30:10 também descreve a purificação anual do altar de ouro. A nuvem de incenso é diferente da nuvem sobre a tenda.",
      "El altar exterior en Levítico 16:18–19 sigue la nota de la NABRE. Éxodo 30:10 también describe la purificación anual del altar de oro. La nube de incienso es distinta de la nube sobre la tienda.",
    ),
    steps: [
      step(
        "prepare",
        aaron,
        "entrance",
        "linen",
        "Lv 16:1–5, 29–34",
        "On the tenth day of the seventh month Israel rests. Aaron bathes and puts on the sacred linen garments.",
        "No décimo dia do sétimo mês, Israel descansa. Arão toma banho e veste as roupas sagradas de linho.",
        "El décimo día del séptimo mes, Israel descansa. Aarón se baña y se viste con las prendas sagradas de lino.",
      ),
      step(
        "bull",
        aaron,
        "entrance",
        "bull",
        "Lv 16:3–6",
        "Aaron brings a bull for himself and his household. The community supplies two male goats and a ram.",
        "Arão traz um novilho por si e por sua casa. A comunidade fornece dois bodes e um carneiro.",
        "Aarón trae un novillo por él y por su casa. La comunidad aporta dos machos cabríos y un carnero.",
      ),
      step(
        "lots",
        aaron,
        "entrance",
        "lots",
        "Lv 16:7–10",
        "Aaron casts lots. One goat is for the Lord. The other stays alive to be sent into the wilderness.",
        "Arão lança sortes. Um bode é para o Senhor. O outro fica vivo para ser enviado ao deserto.",
        "Aarón echa suertes. Un macho cabrío es para el Señor. El otro queda vivo para ser enviado al desierto.",
      ),
      step(
        "coals",
        aaron,
        "altar",
        "smoke",
        "Lv 16:11–12, 17",
        "After sacrificing the bull, Aaron takes coals and incense. Everyone else stays out of the tent until he comes out.",
        "Depois de sacrificar o novilho, Arão leva brasas e incenso. Todos os demais ficam fora da tenda até que ele saia.",
        "Después de sacrificar el novillo, Aarón lleva brasas e incienso. Los demás quedan fuera de la tienda hasta que salga.",
      ),
      step(
        "incense",
        aaron,
        "ark",
        "entry",
        "Lv 16:12–13",
        "Behind the veil, Aaron puts incense on the coals. Its cloud covers the atonement cover above the ark.",
        "Além do véu, Arão põe incenso sobre as brasas. A nuvem cobre o propiciatório sobre a arca.",
        "Tras el velo, Aarón pone incienso sobre las brasas. La nube cubre el propiciatorio sobre el arca.",
      ),
      step(
        "household",
        aaron,
        "ark",
        "household",
        "Lv 16:14",
        "Aaron applies the bull’s blood to the east side of the cover and sprinkles it seven times in front.",
        "Arão aplica o sangue do novilho ao lado oriental do propiciatório e o asperge sete vezes diante dele.",
        "Aarón aplica la sangre del novillo al lado oriental del propiciatorio y la rocía siete veces delante de él.",
      ),
      step(
        "goat",
        aaron,
        "altar",
        "goats",
        "Lv 16:15",
        "Outside again, Aaron sacrifices the goat designated for the people. The living goat waits.",
        "De volta ao pátio, Arão sacrifica o bode destinado ao povo. O bode vivo aguarda.",
        "De vuelta en el atrio, Aarón sacrifica el macho cabrío destinado al pueblo. El otro espera vivo.",
      ),
      step(
        "return",
        aaron,
        "ark",
        "people",
        "Lv 16:15–17",
        "Aaron returns behind the veil with the goat’s blood. He purifies the sanctuary and the tent for Israel.",
        "Arão volta para além do véu com o sangue do bode. Ele purifica o santuário e a tenda por Israel.",
        "Aarón vuelve detrás del velo con la sangre del macho cabrío. Purifica el santuario y la tienda por Israel.",
      ),
      step(
        "altar",
        aaron,
        "altar",
        "cleanse",
        "Lv 16:18–19",
        "Aaron goes out to purify the altar. He applies blood from both offerings to its horns and sprinkles it seven times.",
        "Arão sai para purificar o altar. Ele aplica o sangue das duas ofertas nos chifres e o asperge sete vezes.",
        "Aarón sale a purificar el altar. Aplica la sangre de ambas ofrendas en sus cuernos y la rocía siete veces.",
      ),
      step(
        "confess",
        aaron,
        "entrance",
        "confess",
        "Lv 16:20–21",
        "Aaron puts both hands on the live goat’s head and confesses Israel’s sins.",
        "Arão põe as duas mãos na cabeça do bode vivo e confessa os pecados de Israel.",
        "Aarón pone ambas manos sobre la cabeza del macho cabrío vivo y confiesa los pecados de Israel.",
      ),
      step(
        "send",
        "attendant",
        "outside",
        "send",
        "Lv 16:21–22",
        "An appointed attendant leads the live goat into the wilderness, bearing away the people’s wrongs.",
        "Um homem designado conduz ao deserto o bode vivo que leva as culpas do povo.",
        "Un hombre designado conduce al desierto al macho cabrío vivo que lleva las culpas del pueblo.",
      ),
      step(
        "change",
        aaron,
        "veil",
        "change",
        "Lv 16:23–24",
        "Aaron leaves the linen garments in the tent. He bathes in a holy place and puts on his usual garments.",
        "Arão deixa as roupas de linho na tenda. Toma banho em lugar santo e veste as roupas habituais.",
        "Aarón deja las prendas de lino en la tienda. Se baña en un lugar santo y se pone su ropa habitual.",
      ),
      step(
        "rams",
        aaron,
        "altar",
        "rams",
        "Lv 16:3–5, 24–25",
        "Aaron offers the burnt offerings for himself and for the people. He burns the fat of the sin offerings.",
        "Arão oferece os holocaustos por si e pelo povo. Queima a gordura das ofertas pelo pecado.",
        "Aarón ofrece los holocaustos por sí mismo y por el pueblo. Quema la grasa de las ofrendas por el pecado.",
      ),
      step(
        "outside",
        "attendant",
        "outside",
        "remove",
        "Lv 16:26–28",
        "The remains are burned outside the camp. Both the person who burns them and the goat’s attendant wash their clothes and bathe before returning.",
        "Os restos são queimados fora do acampamento. Quem os queima e quem conduz o bode lavam as roupas e tomam banho antes de voltar.",
        "Los restos se queman fuera del campamento. Quien los quema y quien conduce el macho cabrío lavan su ropa y se bañan antes de volver.",
      ),
    ],
  },
  {
    id: "inauguration",
    group: "special",
    title: tr("Inauguration", "Inauguração", "Inauguración"),
    note: tr(
      "These scenes follow Exodus 40. The furnishings show their completed arrangement.",
      "As cenas seguem Êxodo 40. Os móveis aparecem em sua disposição final.",
      "Las escenas siguen Éxodo 40. Los muebles aparecen en su disposición final.",
    ),
    steps: [
      step(
        "ark",
        moses,
        "ark",
        "dedicate",
        "Ex 40:16–21",
        "Moses sets up the dwelling, brings the ark inside and hangs the veil to screen it.",
        "Moisés ergue a habitação, leva a arca para dentro e pendura o véu para ocultá-la.",
        "Moisés levanta la morada, lleva el arca al interior y cuelga el velo para ocultarla.",
      ),
      step(
        "table",
        moses,
        "table",
        "bread",
        "Ex 40:22–25",
        "Moses arranges the bread on the north side and sets up the lampstand opposite it.",
        "Moisés dispõe os pães ao norte e coloca o candelabro no lado oposto.",
        "Moisés dispone los panes al norte y coloca el candelabro enfrente.",
      ),
      step(
        "incense",
        moses,
        "incense",
        "smoke",
        "Ex 40:26–28",
        "Moses burns incense at the gold altar and hangs the entrance screen.",
        "Moisés queima incenso no altar de ouro e pendura a cortina da entrada.",
        "Moisés quema incienso en el altar de oro y cuelga la cortina de la entrada.",
      ),
      step(
        "altar",
        moses,
        "altar",
        "grain",
        "Ex 40:29–33",
        "Moses offers the burnt and grain offerings. He sets the basin between altar and tent and finishes the court.",
        "Moisés apresenta o holocausto e a oferta de cereal. Coloca a bacia entre o altar e a tenda e termina o pátio.",
        "Moisés presenta el holocausto y la ofrenda de cereal. Coloca la fuente entre el altar y la tienda y termina el atrio.",
      ),
      step(
        "cloud",
        moses,
        "gate",
        "cloud",
        "Ex 40:34–35",
        "The cloud covers the tent and the glory of the Lord fills the dwelling. Even Moses cannot enter.",
        "A nuvem cobre a tenda e a glória do Senhor enche a habitação. Nem Moisés pode entrar.",
        "La nube cubre la tienda y la gloria del Señor llena la morada. Ni Moisés puede entrar.",
      ),
    ],
  },
  {
    id: "ordination",
    group: "special",
    title: tr("Ordination", "Consagração", "Consagración"),
    note: tr(
      "Leviticus 8 describes the seven days at the entrance. The public service of Leviticus 9 begins on the eighth day.",
      "Levítico 8 descreve os sete dias à entrada. O serviço público de Levítico 9 começa no oitavo dia.",
      "Levítico 8 describe los siete días a la entrada. El servicio público de Levítico 9 empieza al octavo día.",
    ),
    steps: [
      step(
        "clothe",
        moses,
        "entrance",
        "dedicate",
        "Lv 8:1–13",
        "Before the community, Moses washes Aaron and his sons, clothes them and anoints the dwelling and Aaron.",
        "Diante da comunidade, Moisés lava Arão e seus filhos, veste os sacerdotes e unge a habitação e Arão.",
        "Ante la comunidad, Moisés lava a Aarón y a sus hijos, viste a los sacerdotes y unge la morada y a Aarón.",
      ),
      step(
        "bull",
        moses,
        "altar",
        "bull",
        "Lv 8:14–17",
        "Aaron and his sons lay hands on the bull. Moses offers it for sin and purifies the altar.",
        "Arão e seus filhos põem as mãos no novilho. Moisés o oferece pelo pecado e purifica o altar.",
        "Aarón y sus hijos ponen las manos sobre el novillo. Moisés lo ofrece por el pecado y purifica el altar.",
      ),
      step(
        "burnt",
        moses,
        "altar",
        "ram",
        "Lv 8:18–21",
        "Moses presents the first ram as a burnt offering.",
        "Moisés apresenta o primeiro carneiro como holocausto.",
        "Moisés presenta el primer carnero como holocausto.",
      ),
      step(
        "consecrate",
        moses,
        "altar",
        "blood",
        "Lv 8:22–30",
        "The second ram marks ordination. Moses applies blood to the priests’ right ears, thumbs and big toes.",
        "O segundo carneiro marca a consagração. Moisés aplica sangue nas orelhas, nos polegares e nos dedões dos pés do lado direito dos sacerdotes.",
        "El segundo carnero marca la consagración. Moisés aplica sangre en las orejas, los pulgares y los dedos gordos del pie derecho de los sacerdotes.",
      ),
      step(
        "meal",
        aaron,
        "entrance",
        "meal",
        "Lv 8:31–36",
        "Aaron and his sons eat the ordination meal and remain at the entrance for seven days.",
        "Arão e seus filhos comem a refeição da consagração e permanecem à entrada por sete dias.",
        "Aarón y sus hijos comen la comida de consagración y permanecen a la entrada siete días.",
      ),
    ],
  },
  {
    id: "eighth",
    group: "special",
    title: tr("The eighth day", "O oitavo dia", "El octavo día"),
    note: tr(
      "Read the public blessing and response in Leviticus 9:22–24 alongside the instructions in chapter 8.",
      "Leia a bênção pública e a resposta em Levítico 9:22–24 junto com as instruções do capítulo 8.",
      "Lee la bendición pública y la respuesta en Levítico 9:22–24 junto con las instrucciones del capítulo 8.",
    ),
    steps: [
      wash(aaron),
      step(
        "calf",
        aaron,
        "altar",
        "calf",
        "Lv 9:1–14",
        "Aaron serves first for himself with a calf as a sin offering and a ram as a burnt offering.",
        "Arão serve primeiro por si, com um bezerro pelo pecado e um carneiro como holocausto.",
        "Aarón sirve primero por sí mismo, con un becerro por el pecado y un carnero como holocausto.",
      ),
      step(
        "people",
        aaron,
        "altar",
        "goat",
        "Lv 9:15–21",
        "Aaron then presents the people’s sin, burnt, grain and peace offerings.",
        "Depois Arão apresenta pelo povo as ofertas pelo pecado, de holocausto, de cereal e pacíficas.",
        "Después Aarón presenta por el pueblo las ofrendas por el pecado, el holocausto, los cereales y la paz.",
      ),
      step(
        "bless",
        aaron,
        "altar",
        "bless",
        "Lv 9:22",
        "Aaron raises his hands and blesses the people.",
        "Arão levanta as mãos e abençoa o povo.",
        "Aarón levanta las manos y bendice al pueblo.",
      ),
      step(
        "meeting",
        moses,
        "veil",
        "turn",
        "Lv 9:23",
        "Moses and Aaron enter the tent. When they come out they bless the people together.",
        "Moisés e Arão entram na tenda. Ao sair, abençoam juntos o povo.",
        "Moisés y Aarón entran en la tienda. Al salir, bendicen juntos al pueblo.",
      ),
      step(
        "glory",
        aaron,
        "altar",
        "fire",
        "Lv 9:23–24",
        "The glory of the Lord appears. Fire consumes the burnt offering and fat on the altar. The people fall facedown.",
        "A glória do Senhor aparece. O fogo consome o holocausto e a gordura sobre o altar. O povo se prostra.",
        "La gloria del Señor aparece. El fuego consume el holocausto y la grasa sobre el altar. El pueblo se postra.",
      ),
    ],
  },
];
export const lessons = [...offerings, ...daily, ...special];
