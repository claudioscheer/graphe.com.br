import type { Access, Reason } from "./access.js";
import { names } from "./camps.js";
import type { Lang } from "./text.js";

const t = (en: string, pt: string, es: string) => ({ en, pt, es });
export const words = {
  accepted: t("Assignment accepted.", "Tarefa aceita.", "Tarea aceptada."),
  roles: t("Choose a role", "Escolha um papel", "Elige un rol"),
  occasion: t("Occasion", "Ocasião", "Ocasión"),
  family: t("Family", "Família", "Familia"),
  observer: t("Observer", "Observador", "Observador"),
  israelite: t("Israelite", "Israelita", "Israelita"),
  levite: t("Levite", "Levita", "Levita"),
  priest: t("Priest", "Sacerdote", "Sacerdote"),
  "high-priest": t("High priest", "Sumo sacerdote", "Sumo sacerdote"),
  moses: t("Moses", "Moisés", "Moisés"),
  ordinary: t("Daily service", "Serviço diário", "Servicio diario"),
  atonement: t("Day of Atonement", "Dia da Expiação", "Día de la Expiación"),
  meeting: t(
    "Meeting with Moses",
    "Encontro com Moisés",
    "Encuentro con Moisés",
  ),
  assembly: t(
    "Setting up the ark",
    "Instalação da arca",
    "Instalación del arca",
  ),
  cloud: t(
    "The cloud fills the tent",
    "A nuvem enche a tenda",
    "La nube llena la tienda",
  ),
  ordination: t(
    "Ordination · seven days",
    "Consagração · sete dias",
    "Consagración · siete días",
  ),
  eighth: t("The eighth day", "O oitavo dia", "El octavo día"),
  wrapping: t(
    "Covering the objects",
    "Proteção dos objetos",
    "Protección de los objetos",
  ),
  loads: t(
    "Assigning the loads",
    "Distribuição das cargas",
    "Asignación de las cargas",
  ),
  wash: t(
    "Wash hands and feet",
    "Lavar mãos e pés",
    "Lavarse las manos y los pies",
  ),
  bathe: t("Bathe", "Tomar banho", "Bañarse"),
  dress: t(
    "Put on linen",
    "Vestir as roupas de linho",
    "Vestir la ropa de lino",
  ),
  incense: t(
    "Begin the incense entry",
    "Iniciar a entrada com incenso",
    "Iniciar la entrada con incienso",
  ),
  present: t(
    "Present the offering",
    "Apresentar a oferta",
    "Presentar la ofrenda",
  ),
  accept: t("Accept assignment", "Aceitar a tarefa", "Aceptar la tarea"),
  basin: t("Go to the basin", "Ir à bacia", "Ir a la fuente"),
  entrance: t("Go to the entrance", "Ir à entrada", "Ir a la entrada"),
  load: t(
    "Go to the handoff",
    "Ir ao ponto de entrega",
    "Ir al punto de entrega",
  ),
  restart: t("Start over", "Recomeçar", "Reiniciar"),
  relocated: t(
    "Moved outside the tent.",
    "Você voltou para fora da tenda.",
    "Has vuelto al exterior de la tienda.",
  ),
  aerial: t("Aerial observation", "Observação aérea", "Observación aérea"),
  walk: t("Resume walking", "Voltar a andar", "Volver a caminar"),
  inspect: t("Study only", "Apenas estudo", "Solo estudio"),
  rule: t(
    "Routes, clothing details and distances are reconstructed. Changing the role or occasion resets preparation.",
    "Trajetos, detalhes das roupas e distâncias são estimativas. Ao trocar de papel ou ocasião, a preparação recomeça.",
    "Las rutas, los detalles de la ropa y las distancias son estimaciones. Al cambiar de rol u ocasión, la preparación se reinicia.",
  ),
  open: t("Open", "Livre", "Libre"),
  restricted: t("Restricted", "Restrito", "Restringido"),
  altar: t("Altar service", "Serviço no altar", "Servicio del altar"),
  continue: t("Continue", "Continuar", "Continuar"),
  roleKey: t("Role", "Papel", "Rol"),
  handoff: t(
    "Follow the priest",
    "Acompanhar o sacerdote",
    "Seguir al sacerdote",
  ),
};
const ex = t("Exodus", "Êxodo", "Éxodo"),
  lev = t("Leviticus", "Levítico", "Levítico"),
  num = t("Numbers", "Números", "Números");
function note(
  book: typeof ex,
  verses: string,
  en: string,
  pt: string,
  es: string,
) {
  return { book, verses, body: t(en, pt, es) };
}
const lessons = {
  wash: note(
    ex,
    "30:17–21",
    "Wash at the bronze basin before serving at the altar or entering the tent.",
    "Lave as mãos e os pés na bacia de bronze antes de servir no altar ou entrar na tenda.",
    "Lávate las manos y los pies en la fuente de bronce antes de servir en el altar o entrar en la tienda.",
  ),
  offering: note(
    lev,
    "1:3–9",
    "Bring the offering to the entrance. The priests take over at the altar.",
    "Leve a oferta à entrada. Os sacerdotes assumem o serviço no altar.",
    "Lleva la ofrenda a la entrada. Los sacerdotes se encargan del servicio en el altar.",
  ),
  offered: note(
    lev,
    "1:5–9",
    "You presented the offering. A priest now takes responsibility for the altar.",
    "Você apresentou a oferta. Agora um sacerdote assume o serviço no altar.",
    "Presentaste la ofrenda. Ahora un sacerdote se encarga del altar.",
  ),
  priestOnly: note(
    num,
    "18:5–7",
    "This service area is reserved for Aaron and his sons.",
    "Esta área de serviço é reservada a Arão e seus filhos.",
    "Esta zona de servicio está reservada a Aarón y sus hijos.",
  ),
  leviteLimit: note(
    num,
    "18:2–4",
    "Assist in the courtyard. Leave the altar and sacred utensils to the priests.",
    "Ajude no pátio. Deixe o altar e os utensílios sagrados aos sacerdotes.",
    "Ayuda en el atrio. Deja el altar y los utensilios sagrados a los sacerdotes.",
  ),
  veil: note(
    lev,
    "16:2–4",
    "The veil stays closed during daily service. Explore Aaron's entry on the Day of Atonement.",
    "O véu fica fechado no serviço diário. Veja como Arão entrava no Dia da Expiação.",
    "El velo permanece cerrado durante el servicio diario. Explora la entrada de Aarón en el Día de la Expiación.",
  ),
  exclusive: note(
    lev,
    "16:17",
    "Everyone else must leave the tent during Aaron's inner service.",
    "Todos os demais devem sair da tenda durante o serviço de Arão além do véu.",
    "Los demás deben salir de la tienda durante el servicio de Aarón detrás del velo.",
  ),
  prepare: note(
    lev,
    "16:4–13",
    "Aaron bathes and puts on linen. This lesson then skips ahead to his entry with incense.",
    "Arão toma banho e veste linho. A lição então avança até a entrada com incenso.",
    "Aarón se baña y se viste de lino. La lección avanza hasta su entrada con incienso.",
  ),
  inner: note(
    lev,
    "16:11–13",
    "The incense entry is now active. Aaron may pass behind the veil in linen.",
    "Na entrada com incenso, Arão pode passar pelo véu vestido de linho.",
    "En la entrada con incienso, Aarón puede pasar detrás del velo vestido de lino.",
  ),
  mosesLimit: note(
    num,
    "7:89",
    "Choose the meeting to follow Moses into the tent. His access depends on the account.",
    "Escolha o encontro para entrar na tenda com Moisés. O acesso varia conforme o relato.",
    "Elige el encuentro para entrar en la tienda con Moisés. El acceso depende del relato.",
  ),
  meetingLimit: note(
    num,
    "7:89",
    "Moses heard the voice in the tent. This account leaves his position relative to the veil uncertain.",
    "Moisés ouviu a voz na tenda. O relato não especifica de que lado do véu ele estava.",
    "Moisés oyó la voz en la tienda. El relato no precisa en qué lado del velo estaba.",
  ),
  assemblyLimit: note(
    ex,
    "40:18–21",
    "This scene follows Moses as he places the ark and hangs the veil.",
    "Nesta cena Moisés coloca a arca e pendura o véu.",
    "En esta escena Moisés coloca el arca y cuelga el velo.",
  ),
  cloudLimit: note(
    ex,
    "40:34–35",
    "Even Moses could not enter when the cloud covered the tent. Service pauses here.",
    "Nem Moisés pôde entrar quando a nuvem cobriu a tenda. O serviço fica em pausa.",
    "Ni Moisés pudo entrar cuando la nube cubrió la tienda. El servicio queda en pausa.",
  ),
  ordinationLimit: note(
    lev,
    "8:33–36",
    "Moses conducts the ordination. Aaron and his sons stay at the entrance for seven days.",
    "Moisés conduz a consagração. Arão e seus filhos ficam à entrada por sete dias.",
    "Moisés dirige la consagración. Aarón y sus hijos permanecen a la entrada siete días.",
  ),
  eighthLimit: note(
    lev,
    "9:22–23",
    "This entry follows Moses and Aaron. The other priests stay outside in this scene.",
    "Moisés e Arão entram. Nesta cena os outros sacerdotes ficam do lado de fora.",
    "Entran Moisés y Aarón. En esta escena los demás sacerdotes se quedan fuera.",
  ),
  eighth: note(
    lev,
    "9:22–23",
    "Moses and Aaron enter the tent together in this account.",
    "Neste relato, Moisés e Arão entram juntos na tenda.",
    "En este relato, Moisés y Aarón entran juntos en la tienda.",
  ),
  wait: note(
    num,
    "4:15–20",
    "Kohathites wait outside while the priests cover the objects. They may neither watch nor touch them.",
    "Os coatitas aguardam fora enquanto os sacerdotes cobrem os objetos. Não podem olhar nem tocar neles.",
    "Los coatitas esperan fuera mientras los sacerdotes cubren los objetos. No pueden mirar ni tocarlos.",
  ),
  campLimit: note(
    num,
    "4:4–20",
    "Only the assigned priests wrap the sacred objects. Loads are handed over outside in this model.",
    "Os sacerdotes designados cobrem os objetos sagrados. Neste modelo as cargas são entregues do lado de fora.",
    "Los sacerdotes designados cubren los objetos sagrados. En este modelo las cargas se entregan fuera.",
  ),
  wrapping: note(
    num,
    "4:5–15",
    "Aaron and his sons take down the veil and cover the sacred objects for transport.",
    "Arão e seus filhos retiram o véu e cobrem os objetos sagrados para o transporte.",
    "Aarón y sus hijos quitan el velo y cubren los objetos sagrados para el transporte.",
  ),
  kohath: note(
    num,
    "4:15–20",
    "Carry only the assigned covered load by its poles. Never touch the sacred objects.",
    "Leve a carga coberta pelas varas. Nunca toque nos objetos sagrados.",
    "Lleva la carga cubierta por las varas. Nunca toques los objetos sagrados.",
  ),
  gershon: note(
    num,
    "4:24–28",
    "Your assignment includes the curtains, coverings and entrance screens.",
    "Sua tarefa inclui as cortinas, as coberturas e as cortinas das entradas.",
    "Tu tarea incluye las cortinas, las cubiertas y las cortinas de las entradas.",
  ),
  merari: note(
    num,
    "4:31–33",
    "Your assignment includes the frames, bars, posts and bases.",
    "Sua tarefa inclui as armações, travessas, colunas e bases.",
    "Tu tarea incluye los armazones, travesaños, columnas y bases.",
  ),
  priest: note(
    lev,
    "24:5–9",
    "You have washed. Follow the priest's route to the table of the Presence.",
    "Você já se lavou. Siga o caminho do sacerdote até a mesa dos pães da proposição.",
    "Ya te has lavado. Sigue el recorrido del sacerdote hasta la mesa de los panes de la proposición.",
  ),
  aaron: note(
    ex,
    "30:6–8",
    "You have washed. Aaron tends the lamps and burns incense before the veil.",
    "Você já se lavou. Arão cuida das lâmpadas e queima incenso diante do véu.",
    "Ya te has lavado. Aarón cuida las lámparas y quema incienso delante del velo.",
  ),
  observer: note(
    ex,
    "40:18–33",
    "Explore every room and inspect the objects. Choose a participant to try a duty.",
    "Explore cada sala e examine os objetos. Escolha um participante para realizar uma tarefa.",
    "Explora cada sala y examina los objetos. Elige un participante para realizar una tarea.",
  ),
};
export type Lesson = keyof typeof lessons;
export function lesson(access: Access): Lesson {
  const { role, occasion, family } = access.choice;
  if (role === "observer") return "observer";
  if (occasion === "cloud") return "cloudLimit";
  if (occasion === "assembly") return "assemblyLimit";
  if (occasion === "ordination") return "ordinationLimit";
  if (occasion === "wrapping")
    return access.priest
      ? "wrapping"
      : role === "levite" && family === "kohath"
        ? "wait"
        : "campLimit";
  if (occasion === "loads") return role === "levite" ? family : "campLimit";
  if (occasion === "atonement")
    return access.annual
      ? access.innerService
        ? "inner"
        : "prepare"
      : "exclusive";
  if (occasion === "eighth" && role === "moses") return "eighth";
  if (role === "moses")
    return occasion === "meeting" ? "meetingLimit" : "mosesLimit";
  if (role === "israelite") return access.presented ? "offered" : "offering";
  if (role === "levite") return "leviteLimit";
  if (!access.washed) return "wash";
  if (occasion === "eighth")
    return role === "priest" ? "eighthLimit" : "eighth";
  return role === "priest" ? "priest" : "aaron";
}
export function guidance(key: Lesson | Reason, lang: Lang) {
  const entry = lessons[key];
  return {
    text: entry.body[lang],
    reference: entry.book[lang] + " " + entry.verses,
  };
}
export function roleName(access: Access, lang: Lang) {
  const { role, family } = access.choice;
  return (
    words[role][lang] +
    (role === "levite"
      ? " · " + names[family][lang]
      : role === "high-priest"
        ? " · " + t("Aaron", "Arão", "Aarón")[lang]
        : "")
  );
}
