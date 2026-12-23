export const routes = {
  en: "/en/tabernacle/",
  pt: "/pt/tabernaculo/",
  es: "/es/tabernaculo/",
};
export type Lang = keyof typeof routes;
const t = (en: string, pt: string, es: string) => ({ en, pt, es });
export const ui = {
  sanctuary: t("Sanctuary", "Santuário", "Santuario"),
  courtyard: t("Courtyard", "Pátio", "Atrio"),
  "holy-place": t("Holy Place", "Santo Lugar", "Lugar Santo"),
  "most-holy-place": t(
    "Most Holy Place",
    "Santo dos Santos",
    "Lugar Santísimo",
  ),
  study: t("Structure", "Estrutura", "Estructura"),
  plan: t("Floor plan", "Planta baixa", "Planta"),
  longitudinal: t(
    "Longitudinal section",
    "Corte longitudinal",
    "Corte longitudinal",
  ),
  transverse: t("Cross section", "Corte transversal", "Corte transversal"),
  layers: t("Roof layers", "Camadas da cobertura", "Capas de la cubierta"),
  studyLight: t("Study lighting", "Luz de estudo", "Luz de estudio"),
  veilAccess: t(
    "Only the high priest entered on the Day of Atonement. Leviticus 16",
    "Somente o sumo sacerdote entrava no Dia da Expiação. Levítico 16",
    "Solo el sumo sacerdote entraba el Día de la Expiación. Levítico 16",
  ),
  priests: t(
    "Priests served here. Numbers 18:5-7",
    "Os sacerdotes serviam aqui. Números 18:5-7",
    "Aquí servían los sacerdotes. Números 18:5-7",
  ),
  beyond: t("Look beyond the veil", "Ver além do véu", "Ver detrás del velo"),
  linen: t("Linen", "Linho", "Lino"),
  goat: t("Goat hair", "Pelos de cabra", "Pelo de cabra"),
  ram: t("Red ram skins", "Peles de carneiro", "Pieles de carnero"),
  skins: t("Outer skins", "Peles externas", "Pieles exteriores"),
  reconstructed: t(
    "Reconstructed spans",
    "Medidas estimadas",
    "Medidas estimadas",
  ),
  tablets: t("Reveal tablets", "Ver tábuas", "Ver tablas"),
  cover: t("Replace cover", "Recolocar tampa", "Volver a tapar"),
  planNote: t(
    "North is up. The entrance is on the right.",
    "Norte acima. A entrada fica à direita.",
    "El norte está arriba. La entrada está a la derecha.",
  ),
  longitudinalNote: t(
    "View from the south. The veil separates the two rooms.",
    "Vista do sul. O véu separa as duas salas.",
    "Vista desde el sur. El velo separa las dos salas.",
  ),
  transverseNote: t(
    "Looking west. The table is on the north side.",
    "Vista para oeste. A mesa fica ao norte.",
    "Vista hacia el oeste. La mesa está al norte.",
  ),
  layersNote: t(
    "Select a material to remove or restore its layer.",
    "Selecione um material para remover ou repor a camada.",
    "Elige un material para quitar o reponer su capa.",
  ),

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
  camps: t("Tribes", "Tribos", "Tribus"),
  numbers: t("Numbers", "Números", "Números"),
  near: t("Near the sanctuary", "Perto do santuário", "Cerca del santuario"),
  campNote: t(
    "Three tribes camped on each side of the sanctuary. The highlighted tents illustrate the group you selected. Their exact positions are unknown.",
    "Três tribos acampavam de cada lado do santuário. As tendas em destaque representam o grupo escolhido. A posição exata de cada tenda é desconhecida.",
    "Tres tribus acampaban a cada lado del santuario. Las tiendas resaltadas representan al grupo elegido. Se desconoce la ubicación exacta de cada tienda.",
  ),
  objects: t("Objects", "Objetos", "Objetos"),
  quality: t("Graphics", "Gráficos", "Gráficos"),
  automatic: t("Automatic", "Automático", "Automático"),
  balanced: t("Balanced", "Equilibrado", "Equilibrado"),
  performance: t("Performance", "Desempenho", "Rendimiento"),
  high: t("High", "Alta qualidade", "Alta calidad"),
  zoom: t("Zoom", "Zoom", "Zoom"),
  showPins: t(
    "Object markers",
    "Marcadores de objetos",
    "Marcadores de objetos",
  ),
  controls: t("How to move", "Como navegar", "Cómo moverse"),
  enter: t("Go inside", "Entrar", "Entrar"),
  reset: t("Whole view", "Vista geral", "Vista general"),
  hint: t(
    "Drag to look around. Scroll to get closer. Click anything to learn about it.",
    "Arraste para olhar em volta. Role para chegar mais perto. Clique em algo para saber mais.",
    "Arrastra para mirar alrededor. Desplázate para acercarte. Haz clic en algo para saber más.",
  ),
  hintTouch: t(
    "Drag to look around. Pinch to get closer. Tap anything to learn about it.",
    "Arraste para olhar em volta. Use a pinça para chegar mais perto. Toque em algo para saber mais.",
    "Arrastra para mirar alrededor. Pellizca para acercarte. Toca algo para saber más.",
  ),
  lookAround: t("Look around", "Olhar em volta", "Mirar alrededor"),
  closer: t(
    "Move closer or away",
    "Aproximar ou afastar",
    "Acercarse o alejarse",
  ),
  slide: t(
    "Slide sideways",
    "Deslizar para os lados",
    "Deslizarse a los lados",
  ),
  goThere: t("Go to a spot", "Ir até um ponto", "Ir a un punto"),
  learn: t("Learn about something", "Saber mais", "Saber más"),
  drag: t("Drag", "Arrastar", "Arrastrar"),
  dragTwo: t(
    "Two-finger drag",
    "Arrastar com dois dedos",
    "Arrastrar con dos dedos",
  ),
  dragRight: t(
    "Right-button drag",
    "Arrastar com o botão direito",
    "Arrastrar con el botón derecho",
  ),
  scroll: t("Scroll or pinch", "Rolar ou pinça", "Desplazar o pellizcar"),
  pinch: t("Pinch", "Pinça", "Pellizcar"),
  click: t("Click", "Clicar", "Clic"),
  tap: t("Tap", "Tocar", "Tocar"),
  double: t("Double-click", "Clicar duas vezes", "Doble clic"),
  doubleTap: t("Double-tap", "Tocar duas vezes", "Tocar dos veces"),
  touchpad: t(
    "On a touchpad, scroll with two fingers. Moving them sideways turns the view.",
    "No touchpad, role com dois dedos. Para os lados, a vista gira.",
    "En el panel táctil, desplaza dos dedos. Hacia los lados, la vista gira.",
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
  figures: t(
    "Preparing the people…",
    "Preparando as pessoas…",
    "Preparando a las personas…",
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
      "Exodus 20:26 forbids steps. Exodus 27 gives the altar’s dimensions but leaves access unspecified. We follow Rashi on Exodus 27:5 for the southern ramp of 10 cubits (≈4.5 m). We chose its width, the packed earth, the shape of the horns and the distance from the gate.",
      "Êxodo 20:26 proíbe degraus. Êxodo 27 dá as medidas do altar, mas deixa em aberto como subir. A rampa ao sul, de 10 côvados (≈4,5 m), segue o comentário de Rashi sobre Êxodo 27:5. Escolhemos a largura, o uso de terra batida, o formato dos chifres e a distância até o portão.",
      "Éxodo 20:26 prohíbe los escalones. Éxodo 27 da las medidas del altar, pero deja abierta la forma de subir. La rampa al sur, de 10 codos (≈4,5 m), sigue el comentario de Rashi sobre Éxodo 27:5. Elegimos el ancho, el uso de tierra apisonada, la forma de los cuernos y la distancia a la puerta.",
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
      "The roof profile and the identity of the outer skins remain uncertain. The entrance opens as you go in.",
      "O formato do teto e a origem das peles externas são incertos. A entrada se abre para a visita.",
      "La forma del techo y el origen de las pieles exteriores son inciertos. La entrada se abre para la visita.",
    ),
  },
  framework: {
    name: t(
      "Gold-covered frames",
      "Armações revestidas de ouro",
      "Armazones revestidos de oro",
    ),
    ref: "26:15-30",
    size: [10, 1.5],
    description: t(
      "Each acacia frame stood on two silver bases. Bars passed through gold rings to hold the frames together. The measurements above are for one frame.",
      "Cada armação de acácia ficava sobre duas bases de prata. Travessas passavam pelas argolas de ouro e uniam as armações. As medidas acima são de uma armação.",
      "Cada armazón de acacia descansaba sobre dos bases de plata. Las barras pasaban por anillas de oro y unían los armazones. Las medidas corresponden a un armazón.",
    ),
    note: t(
      "The thickness and the joints at the western corners are inferred.",
      "Estimamos a espessura e os encaixes dos cantos a oeste.",
      "Estimamos el grosor y las uniones de las esquinas del oeste.",
    ),
  },
  coverings: {
    name: t("Coverings", "Coberturas", "Cubiertas"),
    ref: "26:1-14",
    size: [],
    description: t(
      "Ten linen curtains with cherubim formed the inner layer. Eleven goat hair curtains lay above them, followed by red ram skins and a final covering of skins. Each linen panel measured 28 × 4 cubits (≈ 12.6 × 1.8 m). Each goat hair panel measured 30 × 4 cubits (≈ 13.5 × 1.8 m).",
      "Dez cortinas de linho com querubins formavam a camada interna. Sobre elas ficavam onze cortinas de pelos de cabra, peles de carneiro tingidas de vermelho e uma última cobertura de peles. Cada cortina de linho media 28 × 4 côvados (≈ 12,6 × 1,8 m). Cada cortina de pelos de cabra media 30 × 4 côvados (≈ 13,5 × 1,8 m).",
      "Diez cortinas de lino con querubines formaban la capa interior. Encima había once cortinas de pelo de cabra, pieles de carnero teñidas de rojo y una última cubierta de pieles. Cada cortina de lino medía 28 × 4 codos (≈ 12,6 × 1,8 m). Cada cortina de pelo de cabra medía 30 × 4 codos (≈ 13,5 × 1,8 m).",
    ),
    note: t(
      "The roof slope and the animal used for the outer skins remain uncertain.",
      "A inclinação do teto e a origem das peles externas são incertas.",
      "La inclinación del techo y el origen de las pieles exteriores son inciertos.",
    ),
  },
  lampstand: {
    name: t("Golden lampstand", "Candelabro de ouro", "Candelabro de oro"),
    ref: "25:31-40 · 30:7-8 · 40:24-25",
    size: [],
    description: t(
      "On the south side, three branches on either side of a central shaft supported seven lamps in all. The goldwork included cups shaped like almond blossoms. Aaron tended the lamps in the morning and lit them at twilight.",
      "Ao sul, três braços de cada lado da haste central formavam um conjunto de sete lâmpadas. Havia cálices de ouro em forma de flor de amendoeira. Arão cuidava das lâmpadas pela manhã e as acendia ao anoitecer.",
      "Al sur, tres brazos a cada lado del eje central sostenían con él siete lámparas. Había copas de oro en forma de flor de almendro. Aarón cuidaba las lámparas por la mañana y las encendía al anochecer.",
    ),
    note: t(
      "The text gives the weight of the gold, leaving the height and curvature open. The lamps stay lit during this visit.",
      "O texto informa o peso do ouro. Estimamos a altura e a curvatura. As lâmpadas ficam acesas durante a visita.",
      "El texto da el peso del oro. Estimamos la altura y la curvatura. Las lámparas permanecen encendidas durante la visita.",
    ),
  },
  "bread-table": {
    name: t(
      "Table of the Presence",
      "Mesa dos pães da proposição",
      "Mesa de los panes de la proposición",
    ),
    ref: "25:23-30 · 40:22-23",
    size: [2, 1, 1.5],
    description: t(
      "The table stood north of the lampstand. It was made of acacia wood covered in gold. Four rings held carrying poles. Gold dishes, bowls and vessels belonged to the table.",
      "A mesa ficava ao norte, em frente ao candelabro. Era de madeira de acácia revestida de ouro. Quatro argolas sustentavam os varais. Os pratos, as tigelas e os demais utensílios eram de ouro.",
      "La mesa estaba al norte, frente al candelabro. Era de madera de acacia recubierta de oro. Cuatro anillas sostenían las varas. Los platos, las tazas y los demás utensilios eran de oro.",
    ),
    note: t(
      "We chose the leg profiles and the shapes and placement of the vessels.",
      "Escolhemos o formato das pernas e a forma e a posição dos utensílios.",
      "Elegimos el perfil de las patas, la forma de los utensilios y su ubicación.",
    ),
  },
  "bread-of-the-presence": {
    name: t(
      "Bread of the Presence",
      "Pães da proposição",
      "Pan de la proposición",
    ),
    ref: "25:30",
    size: [],
    description: t(
      "Leviticus 24:5-9 describes twelve loaves in two groups of six with pure frankincense. Fresh bread was set out each Sabbath. Aaron and his sons ate the bread in a holy place.",
      "Levítico 24:5-9 descreve doze pães em dois grupos de seis, com incenso puro. A cada sábado, os pães eram renovados. Arão e seus filhos comiam os pães em lugar santo.",
      "Levítico 24:5-9 describe doce panes en dos grupos de seis con incienso puro. Cada sábado se renovaban los panes. Aarón y sus hijos los comían en un lugar santo.",
    ),
    note: t(
      "The shape of each loaf and the height of each stack are illustrative.",
      "O formato dos pães e a altura das pilhas são ilustrativos.",
      "La forma de los panes y la altura de las pilas son ilustrativas.",
    ),
  },
  "incense-altar": {
    name: t("Altar of incense", "Altar de incenso", "Altar del incienso"),
    ref: "30:1-10 · 40:26-27",
    size: [1, 1, 2],
    description: t(
      "Before the veil stood a square acacia altar overlaid with gold. Aaron burned fragrant incense here morning and evening. Burnt offerings belonged at the bronze altar outside.",
      "Diante do véu ficava um altar quadrado de acácia revestido de ouro. Arão queimava incenso aromático aqui de manhã e à tarde. Os holocaustos eram oferecidos no altar de bronze do pátio.",
      "Delante del velo había un altar cuadrado de acacia recubierto de oro. Aarón quemaba incienso aromático aquí por la mañana y al atardecer. Los holocaustos se ofrecían en el altar de bronce del atrio.",
    ),
    note: t(
      "The exact distance from the veil and the form of the horns are estimates.",
      "Estimamos a distância até o véu e o formato dos chifres.",
      "Estimamos la distancia al velo y la forma de los cuernos.",
    ),
  },
  "inner-veil": {
    name: t("Inner veil", "Véu interior", "Velo interior"),
    ref: "26:31-35 · 40:21",
    size: [],
    description: t(
      "Four gold-covered pillars on silver bases supported a veil woven with cherubim. It screened the ark. Leviticus 16 describes how the high priest entered on the Day of Atonement.",
      "Quatro colunas revestidas de ouro sobre bases de prata sustentavam o véu tecido com querubins. Ele ocultava a arca. Levítico 16 descreve a entrada do sumo sacerdote no Dia da Expiação.",
      "Cuatro columnas recubiertas de oro sobre bases de plata sostenían el velo tejido con querubines. Ocultaba el arca. Levítico 16 describe la entrada del sumo sacerdote en el Día de la Expiación.",
    ),
    note: t(
      "We part the veil as you pass. The pattern and opening mechanism are illustrative.",
      "Abrimos o véu para a visita. O desenho e a forma de abrir são ilustrativos.",
      "Abrimos el velo para la visita. El diseño y la forma de abrirlo son ilustrativos.",
    ),
  },
  "ark-of-the-covenant": {
    name: t("Ark of the Covenant", "Arca da Aliança", "Arca del pacto"),
    ref: "25:10-16 · 40:20-21",
    size: [2.5, 1.5, 1.5],
    description: t(
      "Moses placed the tablets inside this acacia chest, plated with gold inside and out. Its carrying poles remained in four gold rings. The ark stood behind the veil.",
      "Moisés colocou as tábuas nesta arca de acácia, revestida de ouro por dentro e por fora. Os varais permaneciam nas quatro argolas de ouro. A arca ficava atrás do véu.",
      "Moisés puso las tablas en esta arca de acacia, recubierta de oro por dentro y por fuera. Las varas permanecían en las cuatro anillas de oro. El arca estaba detrás del velo.",
    ),
    note: t(
      "The dimensions describe the chest. The cutaway shows the installation in Exodus 40. The shape of the tablets is inferred.",
      "As medidas são da arca. O corte mostra a instalação de Êxodo 40. Estimamos o formato das tábuas.",
      "Las medidas corresponden al arca. El corte muestra la instalación de Éxodo 40. Estimamos la forma de las tablas.",
    ),
  },
  "atonement-cover": {
    name: t("Atonement cover", "Propiciatório", "Propiciatorio"),
    ref: "25:17-22",
    size: [2.5, 1.5],
    description: t(
      "Two golden cherubim faced each other and looked down toward the cover, spreading their wings above it. God told Moses that he would meet him there.",
      "Dois querubins de ouro olhavam um para o outro, com o rosto voltado para o propiciatório e as asas estendidas sobre ele. Deus disse a Moisés que ali se encontraria com ele.",
      "Dos querubines de oro se miraban, con los rostros hacia el propiciatorio y las alas extendidas sobre él. Dios dijo a Moisés que allí se encontraría con él.",
    ),
    note: t(
      "The kneeling figures, faces and feather details are artistic choices. Exodus specifies the direction of their gaze and wings.",
      "A postura ajoelhada, os rostos e as penas são escolhas artísticas. Êxodo indica a direção do olhar e das asas.",
      "La postura arrodillada, los rostros y las plumas son decisiones artísticas. Éxodo indica la dirección de la mirada y las alas.",
    ),
  },
};
export type Id = keyof typeof catalog;
export const ids = Object.keys(catalog) as Id[];

export function meters(dimensions: readonly number[], lang: Lang) {
  const format = new Intl.NumberFormat(lang, { maximumFractionDigits: 3 });
  return "≈ " + dimensions.map(n => format.format(n * 0.45)).join(" × ") + " m";
}
