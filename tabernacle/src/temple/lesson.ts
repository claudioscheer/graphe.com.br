import type { Beat, Copy, Lesson } from "../ceremonies/lessons.js";
import { t } from "./text.js";

// A step of the inauguration, with the places named in its heading.
export type Moment = Beat & { heading: Copy };
const moment = (
  id: string,
  site: string,
  passage: string,
  seconds: number,
  heading: Copy,
  caption: Copy,
): Moment => ({
  id,
  site,
  passage,
  seconds,
  heading,
  caption,
  indoor: site === "shrine",
});

export const dedication: Lesson<Moment> = {
  id: "inauguration",
  group: "special",
  title: t(
    "The inauguration",
    "A inauguração",
    "La inauguración",
  ),
  note: t(
    "The events and their order come from 1 Kings 8 and 2 Chronicles 5–7. Only 2 Chronicles tells of the trumpeters, the bronze platform and the fire from heaven. Clothes, faces, gestures, places in the court, the size of the crowds and the look of the cloud and the fire are our reconstruction.",
    "Os acontecimentos e a ordem vêm de 1 Reis 8 e 2 Crônicas 5–7. Só 2 Crônicas fala dos trombeteiros, da plataforma de bronze e do fogo do céu. Roupas, rostos, gestos, lugares no pátio, tamanho das multidões e o aspecto da nuvem e do fogo são reconstrução nossa.",
    "Los acontecimientos y su orden vienen de 1 Reyes 8 y 2 Crónicas 5–7. Solo 2 Crónicas habla de los trompetistas, del estrado de bronce y del fuego del cielo. La ropa, los rostros, los gestos, los lugares en el atrio, el tamaño de las multitudes y el aspecto de la nube y del fuego son reconstrucción nuestra.",
  ),
  steps: [
    moment(
      "procession",
      "gate",
      "1Ki 8:1–4",
      14,
      t("The ark arrives", "A arca chega", "Llega el arca"),
      t(
        "Solomon gathers the elders of Israel in the seventh month. The priests carry the ark up from the City of David. We show it under a blue cloth, as Numbers 4:5–6 prescribed for journeys.",
        "Salomão reúne os anciãos de Israel no sétimo mês. Os sacerdotes trazem a arca da Cidade de Davi. Nós a mostramos sob um pano azul, como Números 4:5–6 mandava nas viagens.",
        "Salomón reúne a los ancianos de Israel en el séptimo mes. Los sacerdotes suben el arca desde la Ciudad de David. La mostramos bajo un paño azul, como Números 4:5–6 mandaba en los viajes.",
      ),
    ),
    moment(
      "offerings",
      "court",
      "1Ki 8:5",
      12,
      t("Before the ark", "Diante da arca", "Delante del arca"),
      t(
        "The king and all Israel bring sheep and oxen before the ark, too many to count. We leave out the slaughter itself.",
        "O rei e todo Israel trazem ovelhas e bois diante da arca, em número que não se podia contar. O abate não aparece.",
        "El rey y todo Israel traen ovejas y bueyes delante del arca, tantos que no se podían contar. El degüello no se muestra.",
      ),
    ),
    moment(
      "enter",
      "shrine",
      "1Ki 8:6",
      14,
      t(
        "Into the Most Holy Place",
        "Para o Santo dos Santos",
        "Hacia el Lugar Santísimo",
      ),
      t(
        "The priests bring the ark through the great hall into the inner room, to its place under the wings of the cherubim.",
        "Os sacerdotes levam a arca pelo salão até a sala interior, para o seu lugar sob as asas dos querubins.",
        "Los sacerdotes llevan el arca por la gran sala hasta la sala interior, a su lugar bajo las alas de los querubines.",
      ),
    ),
    moment(
      "rest",
      "shrine",
      "1Ki 8:7–9",
      13,
      t("The ark at rest", "A arca em repouso", "El arca en reposo"),
      t(
        "The wings spread over the ark and its poles. Inside are only the two stone tablets that Moses placed there at Horeb.",
        "As asas se estendem sobre a arca e suas varas. Dentro dela há só as duas tábuas de pedra que Moisés pôs ali em Horebe.",
        "Las alas se extienden sobre el arca y sus varas. Dentro solo están las dos tablas de piedra que Moisés puso allí en Horeb.",
      ),
    ),
    moment(
      "music",
      "altar",
      "2Ch 5:11–13",
      13,
      t("Trumpets and song", "Trombetas e canto", "Trompetas y canto"),
      t(
        "East of the altar stand the Levite singers in fine linen, with cymbals, harps and lyres, and 120 priests with trumpets. They praise the Lord with one voice: “For he is good, his love endures forever.”",
        "A leste do altar estão os cantores levitas vestidos de linho fino, com címbalos, harpas e liras, e 120 sacerdotes com trombetas. Louvam ao Senhor a uma só voz: “Porque ele é bom, o seu amor dura para sempre.”",
        "Al este del altar están los cantores levitas vestidos de lino fino, con címbalos, arpas y liras, y 120 sacerdotes con trompetas. Alaban al Señor a una sola voz: “Porque él es bueno, su amor es para siempre.”",
      ),
    ),
    moment(
      "cloud",
      "porch",
      "1Ki 8:10–11",
      13,
      t("The cloud", "A nuvem", "La nube"),
      t(
        "When the priests come out, the cloud fills the house. They cannot stay to minister, because the glory of the Lord fills it.",
        "Quando os sacerdotes saem, a nuvem enche a casa. Eles não conseguem ficar para servir, porque a glória do Senhor a enche.",
        "Cuando salen los sacerdotes, la nube llena la casa. No pueden quedarse a ministrar, porque la gloria del Señor la llena.",
      ),
    ),
    moment(
      "bless",
      "platform",
      "1Ki 8:12–21",
      12,
      t("The king’s blessing", "A bênção do rei", "La bendición del rey"),
      t(
        "Solomon turns to the assembly, which stands, and blesses it. He thanks the Lord, who kept the promise made to David his father.",
        "Salomão se volta para a assembleia, que está de pé, e a abençoa. Ele agradece ao Senhor, que cumpriu a promessa feita a Davi, seu pai.",
        "Salomón se vuelve hacia la asamblea, que está de pie, y la bendice. Da gracias al Señor, que cumplió la promesa hecha a David, su padre.",
      ),
    ),
    moment(
      "prayer",
      "platform",
      "2Ch 6:12–42",
      14,
      t("Solomon’s prayer", "A oração de Salomão", "La oración de Salomón"),
      t(
        "On a bronze platform before the altar, Solomon kneels and spreads his hands toward heaven. He asks: will God really live on earth? Even the highest heaven cannot contain you, much less this house.",
        "Sobre uma plataforma de bronze diante do altar, Salomão se ajoelha e estende as mãos para o céu. Ele pergunta: Deus habitaria mesmo na terra? Nem o mais alto céu pode te conter, muito menos esta casa.",
        "Sobre un estrado de bronce ante el altar, Salomón se arrodilla y extiende las manos hacia el cielo. Pregunta: ¿habitará Dios de verdad en la tierra? Ni el cielo más alto puede contenerte, mucho menos esta casa.",
      ),
    ),
    moment(
      "fire",
      "platform",
      "2Ch 7:1–3",
      14,
      t("Fire from heaven", "Fogo do céu", "Fuego del cielo"),
      t(
        "As the prayer ends, fire comes down from heaven and consumes the offerings. The people bow with their faces to the pavement and give thanks. Only 2 Chronicles tells this.",
        "Ao terminar a oração, desce fogo do céu e consome as ofertas. O povo se inclina com o rosto no pavimento e dá graças. Só 2 Crônicas conta isso.",
        "Al terminar la oración, baja fuego del cielo y consume las ofrendas. El pueblo se inclina con el rostro en el pavimento y da gracias. Solo 2 Crónicas lo cuenta.",
      ),
    ),
    moment(
      "sacrifice",
      "middle",
      "1Ki 8:62–64",
      13,
      t(
        "The court is consecrated",
        "O pátio é consagrado",
        "Se consagra el atrio",
      ),
      t(
        "The offerings number 22,000 oxen and 120,000 sheep. The bronze altar is too small for them, so the king consecrates the middle of the court. The stone hearths are our guess.",
        "As ofertas somam 22.000 bois e 120.000 ovelhas. O altar de bronze é pequeno demais para elas, e o rei consagra o meio do pátio. Os fogões de pedra são suposição nossa.",
        "Las ofrendas suman 22.000 bueyes y 120.000 ovejas. El altar de bronce es demasiado pequeño para ellas, y el rey consagra el centro del atrio. Los hogares de piedra son suposición nuestra.",
      ),
    ),
    moment(
      "feast",
      "gate",
      "1Ki 8:65–66",
      13,
      t("The feast", "A festa", "La fiesta"),
      t(
        "Israel keeps the feast, from Lebo-hamath to the Brook of Egypt. Then the people bless the king and go home joyful and glad of heart.",
        "Israel celebra a festa, desde Lebo-Hamate até o ribeiro do Egito. Depois o povo abençoa o rei e volta para casa alegre e de coração contente.",
        "Israel celebra la fiesta, desde Lebo-hamat hasta el arroyo de Egipto. Después el pueblo bendice al rey y vuelve a casa alegre y con el corazón contento.",
      ),
    ),
  ],
};
