import type { Lang } from "../text.js";

export type { Lang };
export const routes: Record<Lang, string> = {
  en: "/en/solomons-temple/",
  pt: "/pt/templo-de-salomao/",
  es: "/es/templo-de-salomon/",
};
export const t = (en: string, pt: string, es: string) => ({ en, pt, es });
export type Copy = Record<Lang, string>;

const books: Record<string, Copy> = {
  "1Ki": t("1 Kings", "1 Reis", "1 Reyes"),
  "2Ki": t("2 Kings", "2 Reis", "2 Reyes"),
  "1Ch": t("1 Chronicles", "1 Crônicas", "1 Crónicas"),
  "2Ch": t("2 Chronicles", "2 Crônicas", "2 Crónicas"),
  Ex: t("Exodus", "Êxodo", "Éxodo"),
  Nm: t("Numbers", "Números", "Números"),
  Jr: t("Jeremiah", "Jeremias", "Jeremías"),
  Ez: t("Ezekiel", "Ezequiel", "Ezequiel"),
};
export const cite = (ref: string, lang: Lang) =>
  ref.replace(/\b(1Ki|2Ki|1Ch|2Ch|Ex|Nm|Jr|Ez)\b/g, key => books[key][lang]);

export const ui = {
  title: t("Solomon’s Temple", "Templo de Salomão", "Templo de Salomón"),
  subtitle: t(
    "A historical reconstruction",
    "Uma reconstrução histórica",
    "Una reconstrucción histórica",
  ),
  courtyard: t("Courts", "Pátios", "Atrios"),
  "holy-place": t("Holy Place", "Santo Lugar", "Lugar Santo"),
  "most-holy-place": t(
    "Most Holy Place",
    "Santo dos Santos",
    "Lugar Santísimo",
  ),
  // The three kinds of information on every page.
  bible: t("In the Bible", "Na Bíblia", "En la Biblia"),
  history: t(
    "Historical information, not in the Bible",
    "Informação histórica, não está na Bíblia",
    "Información histórica, no está en la Biblia",
  ),
  choice: t("How we imagined it", "Como nós imaginamos", "Cómo lo imaginamos"),
  about: t("What we know", "O que sabemos", "Lo que sabemos"),
  aboutNotice: t(
    "The measures come from the Bible. The rest is how we think it looked.",
    "As medidas vêm da Bíblia. O resto é como achamos que ele era.",
    "Las medidas vienen de la Biblia. Lo demás es cómo creemos que era.",
  ),
  dedication: t("Inauguration", "Inauguração", "Inauguración"),
  study: t("Structure", "Estrutura", "Estructura"),
  plan: t("Floor plan", "Planta baixa", "Planta"),
  longitudinal: t(
    "Lengthwise section",
    "Corte longitudinal",
    "Corte longitudinal",
  ),
  transverse: t("Cross section", "Corte transversal", "Corte transversal"),
  studyLight: t("Study lighting", "Luz de estudo", "Luz de estudio"),
  planNote: t(
    "North is up and the entrance is on the right. The inner sizes are biblical. The thickness of the walls is reconstructed.",
    "O norte fica acima e a entrada, à direita. As medidas internas são bíblicas. A espessura das paredes é uma reconstrução.",
    "El norte está arriba y la entrada, a la derecha. Las medidas interiores son bíblicas. El grosor de los muros es una reconstrucción.",
  ),
  longitudinalNote: t(
    "Seen from the south. The Most Holy Place is a cube of 20 cubits inside a house 30 cubits high.",
    "Vista do sul. O Santo dos Santos é um cubo de 20 côvados dentro de uma casa de 30 côvados de altura.",
    "Vista desde el sur. El Lugar Santísimo es un cubo de 20 codos dentro de una casa de 30 codos de alto.",
  ),
  transverseNote: t(
    "Looking west. The side rooms widen from 5 to 6 to 7 cubits as the wall steps back.",
    "Olhando para o oeste. As câmaras laterais passam de 5 para 6 e 7 côvados conforme a parede recua.",
    "Mirando al oeste. Las cámaras laterales pasan de 5 a 6 y 7 codos a medida que el muro retrocede.",
  ),
  priests: t(
    "Only priests served in this room.",
    "Somente os sacerdotes serviam nesta sala.",
    "Solo los sacerdotes servían en esta sala.",
  ),
  darkness: t(
    "“The Lord said that he would dwell in the thick darkness.” 1 Kings 8:12. We added light so you can see.",
    "“O Senhor disse que habitaria na densa escuridão.” 1 Reis 8:12. Acrescentamos luz para você enxergar.",
    "“El Señor dijo que habitaría en la densa oscuridad.” 1 Reyes 8:12. Añadimos luz para que puedas ver.",
  ),
  enter: t("Go there", "Ir até lá", "Ir allí"),
  objects: t("What to see", "O que ver", "Qué ver"),
  showPins: t("Show markers", "Mostrar marcadores", "Mostrar marcadores"),
  close: t("Close", "Fechar", "Cerrar"),
  prev: t("Previous", "Anterior", "Anterior"),
  next: t("Next", "Próximo", "Siguiente"),
  zoom: t("Zoom", "Zoom", "Zoom"),
  rotate: t("Drag to turn", "Arraste para girar", "Arrastra para girar"),
  reset: t("Overview", "Visão geral", "Vista general"),
  quality: t("Graphics", "Gráficos", "Gráficos"),
  automatic: t("Automatic", "Automático", "Automático"),
  performance: t("Performance", "Desempenho", "Rendimiento"),
  balanced: t("Balanced", "Equilibrado", "Equilibrado"),
  high: t("High", "Alto", "Alto"),
  controls: t("How to move", "Como navegar", "Cómo moverte"),
  lookAround: t("Look around", "Olhar ao redor", "Mirar alrededor"),
  closer: t("Move closer", "Aproximar", "Acercarse"),
  slide: t(
    "Slide across the court",
    "Deslizar pelo pátio",
    "Deslizarse por el atrio",
  ),
  learn: t(
    "Learn about something",
    "Saber mais sobre algo",
    "Saber más sobre algo",
  ),
  goThere: t("Go to a spot", "Ir a um ponto", "Ir a un punto"),
  drag: t("Drag", "Arraste", "Arrastra"),
  scroll: t("Scroll", "Role", "Desplaza"),
  dragRight: t(
    "Right-button drag",
    "Arraste com o botão direito",
    "Arrastra con el botón derecho",
  ),
  click: t("Click", "Clique", "Clic"),
  double: t("Double-click", "Clique duplo", "Doble clic"),
  pinch: t("Pinch", "Pinça", "Pellizca"),
  dragTwo: t(
    "Two-finger drag",
    "Arraste com dois dedos",
    "Arrastra con dos dedos",
  ),
  tap: t("Tap", "Toque", "Toca"),
  doubleTap: t("Double-tap", "Toque duplo", "Doble toque"),
  touchpad: t(
    "On a touchpad, move two fingers up or down to go closer, or sideways to turn.",
    "No touchpad, mova dois dedos para cima ou para baixo para aproximar, ou para os lados para girar.",
    "En el panel táctil, mueve dos dedos arriba o abajo para acercarte, o a los lados para girar.",
  ),
  hint: t(
    "Drag to look · Scroll to get closer · Click to learn",
    "Arraste para olhar · Role para aproximar · Clique para saber mais",
    "Arrastra para mirar · Desplaza para acercarte · Haz clic para saber más",
  ),
  hintTouch: t(
    "Drag to look · Pinch to get closer · Tap to learn",
    "Arraste para olhar · Pince para aproximar · Toque para saber mais",
    "Arrastra para mirar · Pellizca para acercarte · Toca para saber más",
  ),
  day: t("Daylight", "Dia", "Día"),
  night: t("Night", "Noite", "Noche"),
  language: t("Language", "Idioma", "Idioma"),
  full: t("Full screen", "Tela cheia", "Pantalla completa"),
  loading: t(
    "Building the temple…",
    "Construindo o templo…",
    "Construyendo el templo…",
  ),
  figures: t(
    "Gathering the people…",
    "Reunindo o povo…",
    "Reuniendo al pueblo…",
  ),
  gpu: t(
    "This browser can’t show the temple",
    "Este navegador não consegue mostrar o templo",
    "Este navegador no puede mostrar el templo",
  ),
  unsupported: t(
    "The temple needs WebGPU. Try a recent version of Chrome, Edge or Safari on a computer with updated graphics drivers.",
    "O templo precisa de WebGPU. Tente uma versão recente do Chrome, Edge ou Safari em um computador com drivers de vídeo atualizados.",
    "El templo necesita WebGPU. Prueba una versión reciente de Chrome, Edge o Safari en un equipo con controladores gráficos actualizados.",
  ),
  failed: t(
    "The temple could not be loaded",
    "Não foi possível carregar o templo",
    "No se pudo cargar el templo",
  ),
  lost: t(
    "The graphics device stopped",
    "O dispositivo gráfico parou",
    "El dispositivo gráfico se detuvo",
  ),
  recover: t(
    "Reload the page to try again.",
    "Recarregue a página para tentar de novo.",
    "Recarga la página para intentarlo de nuevo.",
  ),
  unknown: t(
    "That item isn’t in this model",
    "Esse item não está neste modelo",
    "Ese elemento no está en este modelo",
  ),
  retry: t("Reload", "Recarregar", "Recargar"),
  cubits: t("cubits", "côvados", "codos"),
  scale: t(
    "At 0.45 m to the cubit. Estimates run from about 0.44 to 0.52 m.",
    "Com 0,45 m por côvado. As estimativas vão de cerca de 0,44 a 0,52 m.",
    "Con 0,45 m por codo. Las estimaciones van de unos 0,44 a 0,52 m.",
  ),
  directions: t(
    "N NE E SE S SW W NW",
    "N NE L SE S SO O NO",
    "N NE E SE S SO O NO",
  ),
  tabernacle: t(
    "See the Tabernacle",
    "Ver o Tabernáculo",
    "Ver el Tabernáculo",
  ),
};
export type Label = keyof typeof ui;

type Entry = {
  name: Copy;
  ref: string;
  size: number[];
  bible: Copy;
  history: Copy;
  choice: Copy;
};
const entry = (
  name: Copy,
  ref: string,
  size: number[],
  bible: Copy,
  history: Copy,
  choice: Copy,
): Entry => ({ name, ref, size, bible, history, choice });

export const catalog = {
  house: entry(
    t("The temple", "O templo", "El templo"),
    "1Ki 6:1–10, 37–38 · 2Ch 3:1–4",
    [60, 20, 30],
    t(
      "Solomon began the house in the fourth year of his reign and finished it in the eleventh. Inside it measured 60 cubits by 20, and 30 high, with a porch in front. The stones were dressed at the quarry, so no iron tool was heard while it was being built. 2 Chronicles places it on Mount Moriah.",
      "Salomão começou a casa no quarto ano do seu reinado e terminou no décimo primeiro. Por dentro ela media 60 côvados por 20, e 30 de altura, com um pórtico na frente. As pedras vinham prontas da pedreira, e nenhuma ferramenta de ferro foi ouvida durante a obra. 2 Crônicas a situa no monte Moriá.",
      "Salomón comenzó la casa en el cuarto año de su reinado y la terminó en el undécimo. Por dentro medía 60 codos por 20, y 30 de alto, con un pórtico delante. Las piedras venían labradas de la cantera, y no se oyó ninguna herramienta de hierro durante la obra. 2 Crónicas la sitúa en el monte Moriah.",
    ),
    t(
      "No remains of this building have been identified, and the site cannot be excavated. Historians usually date it to about 950 BCE and its destruction by Babylon to 586 BCE. Some scholars think the building described was put up later than Solomon. Its plan of porch, hall and inner room is known from temples in the region, such as Tell Tayinat and ʿAin Dara in the north and Motza near Jerusalem.",
      "Nenhum resto deste edifício foi identificado, e o local não pode ser escavado. Os historiadores costumam datá-lo por volta de 950 a.C. e sua destruição pela Babilônia em 586 a.C. Alguns estudiosos pensam que o edifício descrito foi erguido depois de Salomão. A planta com pórtico, salão e sala interna é conhecida em templos da região, como Tell Tayinat e ʿAin Dara, ao norte, e Motza, perto de Jerusalém.",
      "No se han identificado restos de este edificio, y el lugar no puede excavarse. Los historiadores suelen fecharlo hacia el 950 a. C. y su destrucción por Babilonia en el 586 a. C. Algunos estudiosos piensan que el edificio descrito se levantó después de Salomón. La planta con pórtico, sala y cámara interior se conoce en templos de la región, como Tell Tayinat y ʿAin Dara, en el norte, y Motza, cerca de Jerusalén.",
    ),
    t(
      "The pale stone, the battlements, the raised platform and its six steps are our choices. The Bible does not describe the outside of the walls. 2 Chronicles 3:4 gives the porch a height of 120 cubits, a number many readers take for a copying error. We built it a little higher than the house.",
      "A pedra clara, as ameias, a plataforma elevada e seus seis degraus são escolhas nossas. A Bíblia não descreve o lado de fora das paredes. 2 Crônicas 3:4 dá ao pórtico 120 côvados de altura, número que muitos leitores consideram um erro de cópia. Nós o fizemos um pouco mais alto que a casa.",
      "La piedra clara, las almenas, la plataforma elevada y sus seis escalones son decisiones nuestras. La Biblia no describe el exterior de los muros. 2 Crónicas 3:4 da al pórtico 120 codos de alto, una cifra que muchos lectores consideran un error de copia. Lo hicimos un poco más alto que la casa.",
    ),
  ),
  pillars: entry(
    t("Jachin and Boaz", "Jaquim e Boaz", "Jaquín y Boaz"),
    "1Ki 7:15–22, 41–42 · 2Ch 3:15–17",
    [18, 12],
    t(
      "Hiram of Tyre cast two bronze pillars, 18 cubits high and 12 around, with capitals of 5 cubits. Nets, seven wreaths of chain, two rows of a hundred pomegranates and lily-work covered each capital. The south pillar was named Jachin and the north one Boaz. 2 Chronicles gives 35 cubits instead of 18.",
      "Hirão de Tiro fundiu duas colunas de bronze, com 18 côvados de altura e 12 de circunferência, e capitéis de 5 côvados. Redes, sete grinaldas de correntes, duas fileiras de cem romãs e obra de lírios cobriam cada capitel. A coluna do sul se chamava Jaquim e a do norte, Boaz. 2 Crônicas traz 35 côvados em vez de 18.",
      "Hiram de Tiro fundió dos columnas de bronce, de 18 codos de alto y 12 de contorno, con capiteles de 5 codos. Redes, siete guirnaldas de cadenas, dos hileras de cien granadas y obra de lirios cubrían cada capitel. La columna del sur se llamaba Jaquín y la del norte, Boaz. 2 Crónicas da 35 codos en vez de 18.",
    ),
    t(
      "Most scholars think the pillars stood free in front of the porch and did not hold up its roof. Clay models of shrines from the region show pairs of columns at the door. Jeremiah 52:21 adds that they were hollow, four fingers thick.",
      "A maioria dos estudiosos pensa que as colunas ficavam soltas diante do pórtico e não sustentavam o teto. Modelos de santuários em argila, da mesma região, mostram pares de colunas junto à porta. Jeremias 52:21 acrescenta que eram ocas, com quatro dedos de espessura.",
      "La mayoría de los estudiosos piensa que las columnas estaban sueltas delante del pórtico y no sostenían el techo. Modelos de santuarios en arcilla de la región muestran pares de columnas junto a la puerta. Jeremías 52:21 añade que eran huecas, de cuatro dedos de grosor.",
    ),
    t(
      "The text lists the ornaments but not how they fit together. The bowl, the order of the rows and the open petals on top are our reading of it.",
      "O texto lista os ornamentos, mas não diz como se encaixavam. A forma de taça, a ordem das fileiras e as pétalas abertas no alto são a nossa leitura.",
      "El texto enumera los adornos, pero no dice cómo encajaban. La forma de copa, el orden de las hileras y los pétalos abiertos en lo alto son nuestra lectura.",
    ),
  ),
  "side-rooms": entry(
    t("Side rooms", "Câmaras laterais", "Cámaras laterales"),
    "1Ki 6:5–10",
    [],
    t(
      "Three stories of rooms ran around the house. They were 5, 6 and 7 cubits wide and each story was 5 cubits high. Ledges in the wall carried the beams, so none was driven into it. The entrance was on the south side, and stairs led to the upper floors.",
      "Três andares de câmaras rodeavam a casa. Tinham 5, 6 e 7 côvados de largura, e cada andar media 5 côvados de altura. Recuos na parede apoiavam as vigas, para que nenhuma entrasse nela. A entrada ficava no lado sul, e escadas levavam aos andares de cima.",
      "Tres pisos de cámaras rodeaban la casa. Medían 5, 6 y 7 codos de ancho, y cada piso tenía 5 codos de alto. Unos retranqueos en el muro sostenían las vigas, para que ninguna entrara en él. La entrada estaba en el lado sur, y unas escaleras llevaban a los pisos de arriba.",
    ),
    t(
      "The rooms probably stored the treasures and vessels of the temple. At ʿAin Dara in Syria a corridor of more than one story also wraps around three sides of the building.",
      "As câmaras provavelmente guardavam os tesouros e utensílios do templo. Em ʿAin Dara, na Síria, um corredor de mais de um andar também envolve três lados do edifício.",
      "Las cámaras probablemente guardaban los tesoros y utensilios del templo. En ʿAin Dara, en Siria, un corredor de más de un piso también envuelve tres lados del edificio.",
    ),
    t(
      "The number of rooms on each floor, their small windows and the place of the door are guesses. Open Structure to see the floors inside.",
      "O número de câmaras por andar, as janelas pequenas e o lugar da porta são suposições. Abra Estrutura para ver os andares por dentro.",
      "El número de cámaras por piso, las ventanas pequeñas y el lugar de la puerta son suposiciones. Abre Estructura para ver los pisos por dentro.",
    ),
  ),
  altar: entry(
    t("Bronze altar", "Altar de bronze", "Altar de bronce"),
    "2Ch 4:1 · 1Ki 8:64",
    [20, 20, 10],
    t(
      "Solomon made an altar of bronze, 20 cubits square and 10 high. At the inauguration it was too small for all the offerings, so he consecrated the middle of the court as well. 1 Kings mentions the altar but leaves it out of the list of Hiram’s works.",
      "Salomão fez um altar de bronze com 20 côvados de lado e 10 de altura. Na inauguração ele foi pequeno para tantas ofertas, e o rei consagrou também o meio do pátio. 1 Reis menciona o altar, mas não o inclui na lista das obras de Hirão.",
      "Salomón hizo un altar de bronce de 20 codos de lado y 10 de alto. En la inauguración quedó pequeño para tantas ofrendas, y el rey consagró también el centro del atrio. 1 Reyes menciona el altar, pero no lo incluye en la lista de las obras de Hiram.",
    ),
    t(
      "An altar this high needed steps or a ramp. Horned stone altars have been found at Beersheba and other Israelite sites. Ezekiel 43:13–17 describes a later altar built in stages.",
      "Um altar tão alto precisava de degraus ou de uma rampa. Altares de pedra com chifres foram encontrados em Berseba e em outros lugares de Israel. Ezequiel 43:13–17 descreve outro altar, construído em níveis.",
      "Un altar tan alto necesitaba escalones o una rampa. Se han hallado altares de piedra con cuernos en Berseba y en otros lugares de Israel. Ezequiel 43:13–17 describe otro altar, construido en niveles.",
    ),
    t(
      "The two levels, the horns, the stone ramp on the south and the walkway around the fire are our reconstruction.",
      "Os dois níveis, os chifres, a rampa de pedra ao sul e a passagem ao redor do fogo são reconstrução nossa.",
      "Los dos niveles, los cuernos, la rampa de piedra al sur y el pasillo alrededor del fuego son reconstrucción nuestra.",
    ),
  ),
  sea: entry(
    t("Bronze Sea", "Mar de bronze", "Mar de bronce"),
    "1Ki 7:23–26, 39 · 2Ch 4:2–6, 10",
    [10, 10, 5],
    t(
      "A round basin of cast metal, 10 cubits from brim to brim, 5 high and a handbreadth thick. Its brim was like a lily, with two rows of gourds beneath, ten to a cubit. It stood on twelve oxen, three facing each way, southeast of the house. The priests washed in it. 1 Kings says it held 2,000 baths, 2 Chronicles 3,000.",
      "Uma bacia redonda de metal fundido, com 10 côvados de borda a borda, 5 de altura e um palmo menor de espessura. A borda era como a flor do lírio, com duas fileiras de cabaças embaixo, dez por côvado. Ficava sobre doze bois, três voltados para cada lado, a sudeste da casa. Os sacerdotes se lavavam nela. 1 Reis diz que cabiam 2.000 batos, e 2 Crônicas, 3.000.",
      "Una pila redonda de metal fundido, de 10 codos de borde a borde, 5 de alto y un palmo menor de grosor. Su borde era como la flor del lirio, con dos hileras de calabazas debajo, diez por codo. Descansaba sobre doce bueyes, tres hacia cada lado, al sureste de la casa. Los sacerdotes se lavaban en ella. 1 Reyes dice que cabían 2.000 batos, y 2 Crónicas, 3.000.",
    ),
    t(
      "Large stone basins stood beside temples in Cyprus and Syria, but nothing cast in bronze at this size has survived. Scholars still discuss its curve, because the two figures for its capacity do not fit one simple shape.",
      "Grandes bacias de pedra ficavam junto a templos em Chipre e na Síria, mas nada fundido em bronze desse tamanho chegou até nós. Os estudiosos ainda discutem sua curva, porque os dois números da capacidade não cabem em uma forma simples.",
      "Había grandes pilas de piedra junto a templos en Chipre y Siria, pero no ha llegado nada fundido en bronce de este tamaño. Los estudiosos aún discuten su curva, porque las dos cifras de su capacidad no encajan en una forma sencilla.",
    ),
    t(
      "The profile of the bowl and the size of the oxen are ours.",
      "O perfil da bacia e o tamanho dos bois são nossos.",
      "El perfil de la pila y el tamaño de los bueyes son nuestros.",
    ),
  ),
  stands: entry(
    t("Ten wheeled stands", "Dez suportes com rodas", "Diez basas con ruedas"),
    "1Ki 7:27–39 · 2Ch 4:6",
    [4, 4, 3],
    t(
      "Ten bronze stands, 4 cubits square and 3 high, ran on wheels of a cubit and a half. Lions, oxen and cherubim decorated their panels. Each carried a basin of 40 baths. Five stood on each side of the house. What was used for the burnt offerings was rinsed there.",
      "Dez suportes de bronze, com 4 côvados de lado e 3 de altura, tinham rodas de um côvado e meio. Leões, bois e querubins enfeitavam os painéis. Cada um levava uma pia de 40 batos. Cinco ficavam de cada lado da casa. Ali se lavava o que era usado nos holocaustos.",
      "Diez basas de bronce, de 4 codos de lado y 3 de alto, tenían ruedas de codo y medio. Leones, bueyes y querubines decoraban sus paneles. Cada una llevaba una pila de 40 batos. Había cinco a cada lado de la casa. Allí se lavaba lo que se usaba en los holocaustos.",
    ),
    t(
      "Small bronze stands from Cyprus, from the 12th to 10th centuries BCE, have the same square frame, wheels and figures. They are the closest objects known to this description.",
      "Pequenos suportes de bronze de Chipre, dos séculos XII a X a.C., têm a mesma armação quadrada, rodas e figuras. São os objetos conhecidos mais próximos desta descrição.",
      "Pequeños soportes de bronce de Chipre, de los siglos XII a X a. C., tienen el mismo armazón cuadrado, ruedas y figuras. Son los objetos conocidos más cercanos a esta descripción.",
    ),
    t(
      "The text is hard to follow in places. We simplified the frame and drew the animals ourselves.",
      "O texto é difícil de acompanhar em alguns pontos. Simplificamos a armação e desenhamos os animais.",
      "El texto es difícil de seguir en algunos puntos. Simplificamos el armazón y dibujamos los animales.",
    ),
  ),
  platform: entry(
    t("Solomon’s platform", "Plataforma de Salomão", "Estrado de Salomón"),
    "2Ch 6:12–13",
    [5, 5, 3],
    t(
      "Solomon made a bronze platform, 5 cubits square and 3 high, and set it in the middle of the court. He stood on it, then knelt before all Israel and spread his hands toward heaven. 1 Kings 8 tells of the prayer without mentioning the platform.",
      "Salomão fez uma plataforma de bronze com 5 côvados de lado e 3 de altura e a pôs no meio do pátio. Ficou de pé sobre ela, depois se ajoelhou diante de todo o Israel e estendeu as mãos para o céu. 1 Reis 8 conta a oração sem citar a plataforma.",
      "Salomón hizo un estrado de bronce de 5 codos de lado y 3 de alto y lo puso en medio del atrio. Se puso de pie sobre él, luego se arrodilló ante todo Israel y extendió las manos al cielo. 1 Reyes 8 cuenta la oración sin mencionar el estrado.",
    ),
    t(
      "Rulers in the ancient Near East were often pictured praying on a small platform before a god.",
      "Governantes do antigo Oriente Próximo aparecem muitas vezes em imagens orando sobre um pequeno estrado diante de um deus.",
      "Los gobernantes del antiguo Oriente Próximo aparecen a menudo en imágenes orando sobre un pequeño estrado ante un dios.",
    ),
    t(
      "We placed it east of the altar, facing the house. The steps and flowers are ours.",
      "Nós a colocamos a leste do altar, de frente para a casa. Os degraus e as flores são nossos.",
      "Lo colocamos al este del altar, frente a la casa. Los escalones y las flores son nuestros.",
    ),
  ),
  courts: entry(
    t("The courts", "Os pátios", "Los atrios"),
    "1Ki 6:36; 7:12 · 2Ch 4:9",
    [],
    t(
      "The inner court had a wall of three courses of dressed stone and one course of cedar beams. The great court was built the same way. 2 Chronicles speaks of the court of the priests and a great court, with doors overlaid with bronze.",
      "O pátio interno tinha um muro com três fileiras de pedra lavrada e uma de vigas de cedro. O grande pátio foi feito do mesmo modo. 2 Crônicas fala do pátio dos sacerdotes e do grande pátio, com portas revestidas de bronze.",
      "El atrio interior tenía un muro de tres hileras de piedra labrada y una de vigas de cedro. El gran atrio se hizo del mismo modo. 2 Crónicas habla del atrio de los sacerdotes y del gran atrio, con puertas recubiertas de bronce.",
    ),
    t(
      "Walls of stone with layers of timber were common in the region. The wood helped a wall survive earthquakes.",
      "Muros de pedra com camadas de madeira eram comuns na região. A madeira ajudava o muro a resistir a terremotos.",
      "Los muros de piedra con capas de madera eran comunes en la región. La madera ayudaba al muro a resistir los terremotos.",
    ),
    t(
      "The Bible does not give the size of the courts, or say how many gates they had. The paving, gate towers and extent shown here are our own.",
      "A Bíblia não dá o tamanho dos pátios nem diz quantas portas havia. O piso, as torres das portas e a extensão mostrados aqui são nossos.",
      "La Biblia no da el tamaño de los atrios ni dice cuántas puertas tenían. El pavimento, las torres de las puertas y la extensión que ves aquí son nuestros.",
    ),
  ),
  palace: entry(
    t("Solomon’s palace", "Palácio de Salomão", "Palacio de Salomón"),
    "1Ki 7:1–12",
    [100, 50, 30],
    t(
      "Solomon spent thirteen years on his own buildings. The House of the Forest of Lebanon measured 100 cubits by 50, and 30 high, and rested on rows of cedar pillars. There was also a porch of pillars, a throne hall and houses for the king and for Pharaoh’s daughter.",
      "Salomão levou treze anos em seus próprios edifícios. A Casa da Floresta do Líbano media 100 côvados por 50, e 30 de altura, apoiada em fileiras de colunas de cedro. Havia ainda um pórtico de colunas, uma sala do trono e casas para o rei e para a filha do faraó.",
      "Salomón dedicó trece años a sus propios edificios. La Casa del Bosque del Líbano medía 100 codos por 50, y 30 de alto, apoyada en hileras de columnas de cedro. Había también un pórtico de columnas, una sala del trono y casas para el rey y para la hija del faraón.",
    ),
    t(
      "Temples and palaces of the time often shared one high enclosure. Nothing of this palace has been identified. The town of that period lay on the ridge to the south, known as the City of David.",
      "Templos e palácios da época muitas vezes ficavam no mesmo recinto elevado. Nada deste palácio foi identificado. A cidade daquele período ficava na crista ao sul, conhecida como Cidade de Davi.",
      "Los templos y palacios de la época a menudo compartían un mismo recinto elevado. No se ha identificado nada de este palacio. La ciudad de ese período estaba en la cresta al sur, conocida como Ciudad de David.",
    ),
    t(
      "The place, the outlines and the houses of the town are only background scenery.",
      "O lugar, os contornos e as casas da cidade são apenas cenário de fundo.",
      "El lugar, los contornos y las casas de la ciudad son solo un fondo.",
    ),
  ),
  carvings: entry(
    t("Golden walls", "Paredes de ouro", "Muros de oro"),
    "1Ki 6:15–22, 29–30 · 2Ch 3:5–7",
    [],
    t(
      "Cedar lined the walls from floor to ceiling, so that no stone was seen. It was carved with cherubim, palm trees, gourds and open flowers, and the whole house was overlaid with gold, even the floor. 2 Chronicles adds precious stones.",
      "Cedro cobria as paredes do chão ao teto, e nenhuma pedra ficava à vista. Nele foram entalhados querubins, palmeiras, cabaças e flores abertas, e a casa toda foi revestida de ouro, até o piso. 2 Crônicas acrescenta pedras preciosas.",
      "El cedro cubría los muros del suelo al techo, y no se veía ninguna piedra. En él tallaron querubines, palmeras, calabazas y flores abiertas, y toda la casa se recubrió de oro, incluso el suelo. 2 Crónicas añade piedras preciosas.",
    ),
    t(
      "Carved ivories from Samaria and Phoenicia show the same subjects: winged figures, palms and open flowers. Many still carry traces of gold leaf. Ezekiel 41:18–19 describes palms alternating with cherubim in his vision of a temple.",
      "Marfins entalhados de Samaria e da Fenícia mostram os mesmos temas: figuras aladas, palmeiras e flores abertas. Muitos ainda têm restos de folha de ouro. Ezequiel 41:18–19 descreve palmeiras alternadas com querubins em sua visão de um templo.",
      "Los marfiles tallados de Samaria y Fenicia muestran los mismos temas: figuras aladas, palmeras y flores abiertas. Muchos conservan restos de lámina de oro. Ezequiel 41:18–19 describe palmeras alternadas con querubines en su visión de un templo.",
    ),
    t(
      "We drew the figures and set them out in rows of 10 cubits. The line of inlaid stones is our reading of “precious stones for beauty.”",
      "Desenhamos as figuras e as dispusemos em faixas de 10 côvados. A linha de pedras incrustadas é a nossa leitura de “pedras preciosas para ornamento”.",
      "Dibujamos las figuras y las dispusimos en franjas de 10 codos. La línea de piedras incrustadas es nuestra lectura de “piedras preciosas para ornamento”.",
    ),
  ),
  windows: entry(
    t("High windows", "Janelas altas", "Ventanas altas"),
    "1Ki 6:4",
    [],
    t(
      "Solomon made windows for the house. The Hebrew words are rare. Translations speak of narrow windows, of recessed frames or of lattices.",
      "Salomão fez janelas para a casa. As palavras hebraicas são raras. As traduções falam em janelas estreitas, em molduras recuadas ou em grades.",
      "Salomón hizo ventanas para la casa. Las palabras hebreas son raras. Las traducciones hablan de ventanas estrechas, de marcos rehundidos o de celosías.",
    ),
    t(
      "Frames that step back several times appear on temples, ivories and a stone model of a shrine from Khirbet Qeiyafa, from about the time of David. ʿAin Dara has false windows carved in stone with a lattice.",
      "Molduras que recuam em vários degraus aparecem em templos, em marfins e em um modelo de santuário em pedra de Khirbet Qeiyafa, de cerca da época de Davi. ʿAin Dara tem janelas falsas, talhadas em pedra, com grades.",
      "Los marcos que retroceden en varios escalones aparecen en templos, en marfiles y en un modelo de santuario en piedra de Khirbet Qeiyafa, de hacia la época de David. ʿAin Dara tiene ventanas falsas talladas en piedra con celosía.",
    ),
    t(
      "They had to sit above the side rooms. Their number, size and the beams of light are ours.",
      "Elas precisavam ficar acima das câmaras laterais. O número, o tamanho e os feixes de luz são nossos.",
      "Tenían que estar por encima de las cámaras laterales. El número, el tamaño y los haces de luz son nuestros.",
    ),
  ),
  lampstands: entry(
    t("Ten lampstands", "Dez candelabros", "Diez candelabros"),
    "1Ki 7:49 · 2Ch 4:7",
    [],
    t(
      "Ten lampstands of pure gold stood in the hall, five on the south and five on the north, with flowers, lamps and tongs of gold.",
      "Dez candelabros de ouro puro ficavam no salão, cinco ao sul e cinco ao norte, com flores, lâmpadas e tenazes de ouro.",
      "Diez candelabros de oro puro estaban en la sala, cinco al sur y cinco al norte, con flores, lámparas y tenazas de oro.",
    ),
    t(
      "The Tabernacle had a single lampstand. The books of Kings do not say what happened to it.",
      "O Tabernáculo tinha um só candelabro. Os livros de Reis não dizem o que aconteceu com ele.",
      "El Tabernáculo tenía un solo candelabro. Los libros de Reyes no dicen qué pasó con él.",
    ),
    t(
      "The text does not describe their shape. We gave them seven branches, like the lampstand of Exodus 25, and made them larger to suit the hall.",
      "O texto não descreve sua forma. Demos a eles sete braços, como o candelabro de Êxodo 25, e os fizemos maiores para combinar com o salão.",
      "El texto no describe su forma. Les dimos siete brazos, como el candelabro de Éxodo 25, y los hicimos más grandes para que encajaran en la sala.",
    ),
  ),
  tables: entry(
    t("Tables of the bread", "Mesas dos pães", "Mesas de los panes"),
    "1Ki 7:48 · 2Ch 4:8, 19",
    [],
    t(
      "1 Kings speaks of one golden table for the bread of the Presence. 2 Chronicles counts ten tables, five on each side of the hall.",
      "1 Reis fala de uma mesa de ouro para os pães da Presença. 2 Crônicas conta dez mesas, cinco de cada lado do salão.",
      "1 Reyes habla de una mesa de oro para el pan de la Presencia. 2 Crónicas cuenta diez mesas, cinco a cada lado de la sala.",
    ),
    t(
      "Setting food before a god was common in temples of the region. The twelve loaves of Leviticus 24 were eaten by the priests.",
      "Pôr alimentos diante de um deus era comum nos templos da região. Os doze pães de Levítico 24 eram comidos pelos sacerdotes.",
      "Poner alimentos ante un dios era común en los templos de la región. Los doce panes de Levítico 24 los comían los sacerdotes.",
    ),
    t(
      "We show the ten tables of 2 Chronicles, in the form given in Exodus 25 and on a larger scale.",
      "Mostramos as dez mesas de 2 Crônicas, na forma descrita em Êxodo 25 e em escala maior.",
      "Mostramos las diez mesas de 2 Crónicas, con la forma descrita en Éxodo 25 y a mayor escala.",
    ),
  ),
  "incense-altar": entry(
    t("Altar of incense", "Altar do incenso", "Altar del incienso"),
    "1Ki 6:20–22; 7:48",
    [],
    t(
      "An altar of cedar overlaid with gold belonged to the inner sanctuary and stood in front of it.",
      "Um altar de cedro revestido de ouro pertencia ao santuário interno e ficava diante dele.",
      "Un altar de cedro recubierto de oro pertenecía al santuario interior y estaba delante de él.",
    ),
    t(
      "Two small limestone altars for incense stood before the inner room of the temple at Arad, in southern Judah.",
      "Dois pequenos altares de calcário para incenso ficavam diante da sala interna do templo de Arade, no sul de Judá.",
      "Dos pequeños altares de caliza para incienso estaban ante la cámara interior del templo de Arad, en el sur de Judá.",
    ),
    t(
      "Its size is not given. We used the form of the altar in Exodus 30 and enlarged it.",
      "O tamanho não é informado. Usamos a forma do altar de Êxodo 30 e a ampliamos.",
      "No se indica su tamaño. Usamos la forma del altar de Éxodo 30 y la ampliamos.",
    ),
  ),
  doors: entry(
    t(
      "Doors of the inner sanctuary",
      "Portas do santuário interno",
      "Puertas del santuario interior",
    ),
    "1Ki 6:21, 31–35",
    [],
    t(
      "Two doors of olive wood closed the inner sanctuary. They were carved with cherubim, palms and open flowers and overlaid with gold. Golden chains hung across the front. The outer doors were of another wood, with folding leaves.",
      "Duas portas de madeira de oliveira fechavam o santuário interno. Eram entalhadas com querubins, palmeiras e flores abertas e revestidas de ouro. Correntes de ouro passavam pela frente. As portas externas eram de outra madeira, com folhas dobráveis.",
      "Dos puertas de madera de olivo cerraban el santuario interior. Estaban talladas con querubines, palmeras y flores abiertas y recubiertas de oro. Cadenas de oro cruzaban el frente. Las puertas exteriores eran de otra madera, con hojas plegables.",
    ),
    t(
      "The Hebrew of 1 Kings 6:31 is unclear. Some read a doorway with five sides, others a frame with five recesses, like the stepped frame of the shrine model from Khirbet Qeiyafa.",
      "O hebraico de 1 Reis 6:31 não é claro. Alguns leem uma porta de cinco lados, outros uma moldura com cinco recuos, como a moldura em degraus do modelo de Khirbet Qeiyafa.",
      "El hebreo de 1 Reyes 6:31 no es claro. Algunos leen una puerta de cinco lados, otros un marco con cinco retranqueos, como el marco escalonado del modelo de Khirbet Qeiyafa.",
    ),
    t(
      "We chose a five-sided doorway. Its size and the drape of the chains are ours.",
      "Escolhemos uma porta de cinco lados. O tamanho dela e o desenho das correntes são nossos.",
      "Elegimos una puerta de cinco lados. Su tamaño y la caída de las cadenas son nuestros.",
    ),
  ),
  veil: entry(
    t("The veil", "O véu", "El velo"),
    "2Ch 3:14",
    [],
    t(
      "2 Chronicles says that Solomon made a veil of blue, purple, crimson and fine linen, worked with cherubim. 1 Kings mentions doors but no veil.",
      "2 Crônicas diz que Salomão fez um véu azul, púrpura, carmesim e de linho fino, bordado com querubins. 1 Reis fala de portas, mas não de um véu.",
      "2 Crónicas dice que Salomón hizo un velo azul, púrpura, carmesí y de lino fino, bordado con querubines. 1 Reyes habla de puertas, pero no de un velo.",
    ),
    t(
      "Some scholars think the writer of Chronicles had the Tabernacle in mind. Others think the temple had both doors and a curtain.",
      "Alguns estudiosos pensam que o autor de Crônicas tinha em mente o Tabernáculo. Outros acham que o templo tinha portas e cortina.",
      "Algunos estudiosos piensan que el autor de Crónicas tenía en mente el Tabernáculo. Otros creen que el templo tenía puertas y cortina.",
    ),
    t(
      "We hung it just behind the doors. The pattern is the one on our Tabernacle page.",
      "Nós o penduramos logo atrás das portas. O desenho é o mesmo da nossa página do Tabernáculo.",
      "Lo colgamos justo detrás de las puertas. El dibujo es el de nuestra página del Tabernáculo.",
    ),
  ),
  cherubim: entry(
    t("The great cherubim", "Os grandes querubins", "Los grandes querubines"),
    "1Ki 6:23–28 · 2Ch 3:10–13",
    [10, 10],
    t(
      "Two cherubim of olive wood overlaid with gold stood in the Most Holy Place, each 10 cubits high. Each wing measured 5 cubits. The outer wings touched the walls and the inner wings touched each other. 2 Chronicles says they stood on their feet and faced the hall.",
      "Dois querubins de madeira de oliveira revestida de ouro ficavam no Santo dos Santos, cada um com 10 côvados de altura. Cada asa media 5 côvados. As asas de fora tocavam as paredes e as de dentro se tocavam. 2 Crônicas diz que estavam de pé, voltados para o salão.",
      "Dos querubines de madera de olivo recubierta de oro estaban en el Lugar Santísimo, cada uno de 10 codos de alto. Cada ala medía 5 codos. Las alas exteriores tocaban los muros y las interiores se tocaban entre sí. 2 Crónicas dice que estaban de pie, mirando a la sala.",
    ),
    t(
      "The Bible does not say what they looked like. Many scholars compare them to the winged lions with human heads on ivories and royal thrones. Raanan Eichler argues for upright human figures with wings, because their height equals the span of their wings.",
      "A Bíblia não diz como eram. Muitos estudiosos os comparam aos leões alados com cabeça humana dos marfins e tronos reais. Raanan Eichler defende figuras humanas de pé, com asas, porque a altura é igual à envergadura.",
      "La Biblia no dice cómo eran. Muchos estudiosos los comparan con los leones alados de cabeza humana de los marfiles y tronos reales. Raanan Eichler defiende figuras humanas de pie, con alas, porque su altura es igual a la envergadura.",
    ),
    t(
      "We followed the upright form. The face, the robe and the feathers are ours.",
      "Seguimos a forma de pé. O rosto, a túnica e as penas são nossos.",
      "Seguimos la forma erguida. El rostro, la túnica y las plumas son nuestros.",
    ),
  ),
  ark: entry(
    t("Ark of the covenant", "Arca da aliança", "Arca del pacto"),
    "1Ki 8:1–9 · 2Ch 5:2–10",
    [2.5, 1.5, 1.5],
    t(
      "The priests set the ark under the wings of the cherubim. Its poles were so long that their ends could be seen from the hall. It held only the two stone tablets that Moses had placed there. The measures come from Exodus 25:10.",
      "Os sacerdotes puseram a arca sob as asas dos querubins. As varas eram tão compridas que as pontas podiam ser vistas do salão. Dentro dela havia só as duas tábuas de pedra que Moisés tinha colocado ali. As medidas vêm de Êxodo 25:10.",
      "Los sacerdotes pusieron el arca bajo las alas de los querubines. Las varas eran tan largas que sus puntas se veían desde la sala. Dentro solo estaban las dos tablas de piedra que Moisés había puesto allí. Las medidas vienen de Éxodo 25:10.",
    ),
    t(
      "The Bible does not say what became of the ark after Babylon destroyed the temple in 586 BCE. It is missing from the list of plunder in 2 Kings 25:13–17.",
      "A Bíblia não diz o que aconteceu com a arca depois que a Babilônia destruiu o templo em 586 a.C. Ela não aparece na lista de despojos de 2 Reis 25:13–17.",
      "La Biblia no dice qué fue del arca después de que Babilonia destruyó el templo en el 586 a. C. No aparece en la lista del botín de 2 Reyes 25:13–17.",
    ),
    t(
      "This is the ark of our Tabernacle page. We placed it with its poles pointing toward the hall.",
      "Esta é a arca da nossa página do Tabernáculo. Nós a colocamos com as varas apontando para o salão.",
      "Esta es el arca de nuestra página del Tabernáculo. La colocamos con las varas apuntando hacia la sala.",
    ),
  ),
} satisfies Record<string, Entry>;
export type Id = keyof typeof catalog;
export const ids = Object.keys(catalog) as Id[];

// The background a visitor needs in order to judge the reconstruction.
export const background: { title: Copy; text: Copy }[] = [
  {
    title: t(
      "What the Bible gives",
      "O que a Bíblia informa",
      "Lo que da la Biblia",
    ),
    text: t(
      "1 Kings 5–8 and 2 Chronicles 2–7 give the inner measures, the materials, the main furnishings and the story of the inauguration. They do not give wall thickness, the size of the courts, or what most of it looked like.",
      "1 Reis 5–8 e 2 Crônicas 2–7 trazem as medidas internas, os materiais, os principais móveis e a história da inauguração. Não informam a espessura das paredes, o tamanho dos pátios nem a aparência da maior parte.",
      "1 Reyes 5–8 y 2 Crónicas 2–7 dan las medidas interiores, los materiales, los muebles principales y la historia de la inauguración. No dan el grosor de los muros, el tamaño de los atrios ni el aspecto de la mayor parte.",
    ),
  },
  {
    title: t(
      "Where the two books differ",
      "Onde os dois livros diferem",
      "Dónde difieren los dos libros",
    ),
    text: t(
      "The pillars are 18 cubits high in 1 Kings 7:15 and 35 in 2 Chronicles 3:15. The Sea holds 2,000 or 3,000 baths. There is one table or ten. Only 2 Chronicles mentions a veil, the measures of the altar, the bronze platform, a porch of 120 cubits and fire from heaven at the inauguration.",
      "As colunas têm 18 côvados em 1 Reis 7:15 e 35 em 2 Crônicas 3:15. No Mar cabem 2.000 ou 3.000 batos. Há uma mesa ou dez. Só 2 Crônicas fala do véu, das medidas do altar, da plataforma de bronze, de um pórtico de 120 côvados e do fogo do céu na inauguração.",
      "Las columnas miden 18 codos en 1 Reyes 7:15 y 35 en 2 Crónicas 3:15. En el Mar caben 2.000 o 3.000 batos. Hay una mesa o diez. Solo 2 Crónicas menciona el velo, las medidas del altar, el estrado de bronce, un pórtico de 120 codos y el fuego del cielo en la inauguración.",
    ),
  },
  {
    title: t(
      "What archaeology can say",
      "O que a arqueologia pode dizer",
      "Lo que puede decir la arqueología",
    ),
    text: t(
      "Nothing from the building has been identified. The Temple Mount is a living holy place and has not been excavated in modern times. Our knowledge comes from the biblical text and from comparison with other temples, models, ivories and bronzes of the region.",
      "Nada do edifício foi identificado. O monte do Templo é um lugar sagrado em uso e não foi escavado em tempos modernos. O que sabemos vem do texto bíblico e da comparação com outros templos, modelos, marfins e bronzes da região.",
      "No se ha identificado nada del edificio. El monte del Templo es un lugar sagrado en uso y no se ha excavado en tiempos modernos. Lo que sabemos viene del texto bíblico y de la comparación con otros templos, modelos, marfiles y bronces de la región.",
    ),
  },
  {
    title: t("The date", "A data", "La fecha"),
    text: t(
      "1 Kings 6 places the work in years 4 to 11 of Solomon’s reign, about 960 to 950 BCE by the usual reckoning. Scholars disagree about how much of the building described goes back to his time. Babylon burned it in 586 BCE.",
      "1 Reis 6 situa a obra entre os anos 4 e 11 do reinado de Salomão, por volta de 960 a 950 a.C. pelo cálculo mais comum. Os estudiosos discordam sobre quanto do edifício descrito vem da época dele. A Babilônia o queimou em 586 a.C.",
      "1 Reyes 6 sitúa la obra entre los años 4 y 11 del reinado de Salomón, hacia el 960 al 950 a. C. según el cálculo habitual. Los estudiosos discrepan sobre cuánto del edificio descrito viene de su época. Babilonia lo quemó en el 586 a. C.",
    ),
  },
  {
    title: t("How we chose", "Como escolhemos", "Cómo elegimos"),
    text: t(
      "We started from the biblical measures. Where the text is silent, we looked at buildings and objects of the region from about 1300 to 700 BCE. What neither could settle we imagined, and each page here says so.",
      "Partimos das medidas bíblicas. Onde o texto se cala, olhamos para edifícios e objetos da região entre cerca de 1300 e 700 a.C. O que nenhum deles resolve, nós imaginamos, e cada página aqui avisa isso.",
      "Partimos de las medidas bíblicas. Donde el texto calla, miramos edificios y objetos de la región de entre unos 1300 y 700 a. C. Lo que ninguno resuelve lo imaginamos, y cada página aquí lo indica.",
    ),
  },
];
export const sourcesTitle = t("Sources", "Fontes", "Fuentes");
export const sources = [
  "John Monson, “The New ʿAin Dara Temple: Closest Solomonic Parallel,” Biblical Archaeology Review, May/June 2000.",
  "Victor Hurowitz, “Solomon’s Temple in Context,” Biblical Archaeology Review, March/April 2011.",
  "Yosef Garfinkel and Madeleine Mumcuoglu, “Triglyphs and Recessed Doorframes on a Building Model from Khirbet Qeiyafa,” Israel Exploration Journal 63 (2013), 135–163.",
  "Shua Kisilevitz and Oded Lipschits, “Another Temple in Judah!,” Biblical Archaeology Review, January/February 2020.",
  "Raanan Eichler, “What Kind of Creatures Are the Cherubim?,” TheTorah.com, 2016.",
];

export function meters(dimensions: readonly number[], lang: Lang) {
  return (
    "≈ " +
    dimensions
      .map(n => (n * 0.45).toLocaleString(lang, { maximumFractionDigits: 2 }))
      .join(" × ") +
    " m"
  );
}
