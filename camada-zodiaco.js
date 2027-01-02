/* Pacote Zodíaco — camada separada (etapa 1, 2027-01-01).
   Não mexe no núcleo do Atlas: injeta painel no modo Zodíaco e um grupo SVG
   próprio dentro de #skyGroup. Atlas centrado/intocado, sem textos no mapa
   (só arte esquemática, glifos, destaques e ligações).
   Projeto: atlas-phi/projeto-zodiaco.md */
(function () {
  "use strict";
  if (window.AtlasZodiaco) return;
  var NS = "http://www.w3.org/2000/svg";
  var $ = function (id) { return document.getElementById(id); };

  var SIGNS = ["Áries", "Touro", "Gêmeos", "Câncer", "Leão", "Virgem", "Libra",
    "Escorpião", "Sagitário", "Capricórnio", "Aquário", "Peixes"];
  var SIGN_GLYPH = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
  var DECANS = ["Arueris","Anúbis","Hórus","Serapis","Helitomenos","Apófis","Tautus","Cyclops","Titan","Sopdet·Sirius","Sit","Chnoumis","Tifão","Epe","Phouphe","Tom","Ouestebkot","Aphoso","Souchoe","Ptechout","Chontare","Stochnene","Sesme","Sisieme","Rheouo","Sesme","Komme","Smat","Sro","Isro","Ptiau","Aeu","Ptebuou","Biou","Chontare","Ptibiou"]; var THEMES = ["iniciativa / impulsividade", "estabilidade / rigidez",
    "comunicação / dispersão", "cuidado / apego", "expressão / orgulho",
    "organização / crítica", "equilíbrio / indecisão", "transformação / controle",
    "exploração / excesso", "disciplina / rigidez", "inovação / distanciamento",
    "imaginação / evasão"];
  /* Estrelas nomeadas de cada constelação zodiacal (mesmas cadeias do núcleo). */
  var CHAINS = [
    ["Hamal", "Sheratan", "Mesarthim"],
    ["Alcyone", "Aldebaran", "Elnath"],
    ["Castor", "Pollux", "Alhena"],
    ["Asellus Borealis", "Asellus Australis", "Acubens"],
    ["Regulus", "Algieba", "Zosma", "Denebola"],
    ["Vindemiatrix", "Porrima", "Spica"],
    ["Zubenelgenubi", "Zubeneschamali"],
    ["Dschubba", "Antares", "Sargas", "Shaula"],
    ["Kaus Australis", "Kaus Media", "Kaus Borealis", "Nunki"],
    ["Algedi", "Dabih", "Deneb Algedi"],
    ["Sadalsuud", "Sadalmelik", "Skat"],
    ["Fumalsamakah", "Alrescha", "Eta Piscium"]
  ];
  /* Arte esquemática do bicho (caixa 100×100), ancorada nas estrelas reais.
     Etapa seguinte: arte detalhada no estilo Atlas. */
  var ART = [
    "M22 78 Q8 40 34 24 Q58 10 66 34 Q72 54 52 56 Q38 57 40 42 M66 34 Q84 44 80 78 M40 42 L46 82 L58 82 L52 56",
    "M14 22 Q34 44 50 44 Q66 44 86 22 M34 44 Q30 76 50 84 Q70 76 66 44 M42 62 h16",
    "M34 18 a8 8 0 1 1 .1 0 M66 18 a8 8 0 1 1 .1 0 M34 34 V74 M22 52 H46 M26 88 L34 74 L42 88 M66 34 V74 M54 52 H78 M58 88 L66 74 L74 88",
    "M50 46 a20 15 0 1 1 .1 0 M30 40 Q10 34 12 18 Q26 22 32 34 M70 40 Q90 34 88 18 Q74 22 68 34 M34 66 L20 82 M50 70 L46 88 M66 66 L80 82",
    "M38 44 a20 20 0 1 1 .1 0 M38 44 a11 11 0 1 1 .1 0 M54 58 Q82 66 84 40 Q85 24 72 22 M72 22 l4 -10 M72 22 l10 2",
    "M50 16 a8 8 0 1 1 .1 0 M50 32 V62 M34 46 Q50 56 66 46 M38 88 L50 62 L62 88 M74 30 q6 14 0 28 M74 30 q-8 6 -6 16 M74 44 q-9 2 -10 12",
    "M50 18 V66 M22 30 H78 M22 30 L12 52 M22 30 L32 52 M12 52 a10 6 0 0 0 20 0 M78 30 L68 52 M78 30 L88 52 M68 52 a10 6 0 0 0 20 0 M34 82 H66 M50 66 V82",
    "M24 82 Q20 52 44 46 Q66 41 72 58 M72 58 Q84 44 78 26 M78 26 l-12 -4 M78 26 l-2 -13 M30 82 l-8 8 M44 62 l-4 16 M58 58 l2 16",
    "M22 84 L78 22 M78 22 H58 M78 22 V42 M30 60 L46 76 M62 30 L76 44",
    "M30 24 Q16 40 28 52 Q40 62 52 54 L62 66 Q78 78 86 62 Q90 46 74 44 M62 66 Q70 84 56 90 M38 40 h.1",
    "M12 36 q10 -12 19 0 q10 12 19 0 q10 -12 19 0 q10 12 19 0 M12 58 q10 -12 19 0 q10 12 19 0 q10 -12 19 0 q10 12 19 0 M12 80 q10 -12 19 0 q10 12 19 0 q10 -12 19 0 q10 12 19 0",
    "M28 30 Q14 50 28 70 Q40 54 40 50 Q40 46 28 30 M28 50 H72 M72 30 Q86 50 72 70 Q60 54 60 50 Q60 46 72 30 M34 42 h.1 M66 58 h.1"
  ];
  /* Fios complementares (asterismo) onde faltava ligação própria.
     Só desenha com estrelas que existirem no céu desenhado (catálogo ou
     embutidas); cadeia parcial desenha só o trecho com pontos reais. */
  var EXTRA_CHAINS = [
    /* Homem Velho (Tupi-Guarani): cabeça Plêiades, joelho Alnilam. */
    ["Alcyone", "Aldebaran", "Betelgeuse", "Bellatrix", "Mintaka",
     "Alnilam", "Alnitak", "Saiph", "Rigel"],
    ["Betelgeuse", "Alnitak"], ["Bellatrix", "Mintaka"],
    /* Plêiades (aglomerado, sem fio próprio antes). */
    ["Electra", "Maia", "Alcyone", "Merope", "Taygeta", "Pleione", "Atlas"],
    /* V das Híades. */
    ["Ain", "Aldebaran", "Hyadum I", "Hyadum II"],
    /* Cruzeiro do Sul e Ursa Maior (referências do céu austral/boreal). */
    ["Gacrux", "Acrux"], ["Mimosa", "Imai"],
    ["Dubhe", "Merak", "Phecda", "Megrez", "Alioth", "Mizar", "Alkaid"],
    ["Megrez", "Dubhe"]
  ];
  /* Busca com brilhinho (2027-01-01 16:57): termos populares de estrela/
     constelação/asterismo pesquisáveis na barra existente, sem acento,
     PT/EN. Recorte distinto por termo/tradição, sem misturar: "Três
     Marias" acende só o cinturão; "Órion" só Órion (outra cor, linkado
     às Três Marias mas recorte maior); "Homem Velho" acende a
     constelação indígena inteira (outra cor). Só desenha estrela que
     existir no céu desenhado; cadeia parcial desenha o trecho real. */
  var SEARCH_SKY = [
    { id: "tres-marias", label: "Três Marias",
      type: "Asterismo · cinturão de Órion (Mintaka, Alnilam, Alnitak)",
      color: "#6ecbff",
      aliases: ["tres marias", "as tres marias", "cinturao de orion",
        "cinto de orion", "orion belt", "orions belt", "belt of orion"],
      chains: [["Mintaka", "Alnilam", "Alnitak"]] },
    { id: "orion", label: "Órion",
      type: "Constelação · o Caçador (inclui as Três Marias)",
      color: "#ffd166",
      aliases: ["orion", "o cacador", "cacador", "hunter"],
      chains: [["Betelgeuse", "Bellatrix", "Mintaka", "Alnilam", "Alnitak",
        "Saiph", "Rigel", "Betelgeuse"],
        ["Bellatrix", "Alnitak"], ["Betelgeuse", "Mintaka"]] },
    { id: "homem-velho", label: "Homem Velho",
      type: "Constelação Tupi-Guarani · inteira (Plêiades à perna em Rigel)",
      color: "#7cfc9a",
      aliases: ["homem velho", "tuya", "constelacao do homem velho"],
      chains: [["Alcyone", "Aldebaran", "Betelgeuse", "Bellatrix", "Mintaka",
        "Alnilam", "Alnitak", "Saiph", "Rigel"],
        ["Betelgeuse", "Alnitak"], ["Bellatrix", "Mintaka"]] },
    { id: "pleiades", label: "Plêiades",
      type: "Aglomerado · Sete Irmãs (cabeça do Homem Velho)",
      color: "#6ecbff",
      aliases: ["pleiades", "sete irmas", "as sete irmas", "seven sisters",
        "m45", "eichu", "eixu"],
      chains: [["Electra", "Maia", "Alcyone", "Merope", "Taygeta",
        "Pleione", "Atlas"]] },
    { id: "hiades", label: "Híades",
      type: "Aglomerado · V de Touro",
      color: "#6ecbff",
      aliases: ["hiades", "hyades", "v de touro"],
      chains: [["Ain", "Aldebaran", "Hyadum I", "Hyadum II"]] },
    { id: "cruzeiro-do-sul", label: "Cruzeiro do Sul",
      type: "Constelação · Crux",
      color: "#6ecbff",
      aliases: ["cruzeiro do sul", "crux", "southern cross", "cruz del sur",
        "curuxu"],
      chains: [["Gacrux", "Acrux"], ["Mimosa", "Imai"]] },
    { id: "ursa-maior", label: "Ursa Maior",
      type: "Constelação · Carroça / Big Dipper",
      color: "#6ecbff",
      aliases: ["ursa maior", "carroca", "big dipper", "great bear",
        "osa mayor", "ursa major"],
      chains: [["Dubhe", "Merak", "Phecda", "Megrez", "Alioth", "Mizar",
        "Alkaid"], ["Megrez", "Dubhe"]] },
    { id: "ursa-menor", label: "Ursa Menor",
      type: "Constelação · Little Dipper",
      color: "#6ecbff",
      aliases: ["ursa menor", "little dipper", "little bear", "osa menor",
        "ursa minor"],
      chains: [["Polaris", "Yildun", "Epsilon Ursae Minoris",
        "Zeta Ursae Minoris", "Beta Ursae Minoris", "Gamma Ursae Minoris",
        "Kochab"]] },
    { id: "triangulo-verao", label: "Triângulo de Verão",
      type: "Asterismo · Vega, Deneb e Altair",
      color: "#6ecbff",
      aliases: ["triangulo de verao", "summer triangle"],
      chains: [["Vega", "Deneb", "Altair", "Vega"]] },
    { id: "triangulo-inverno", label: "Triângulo de Inverno",
      type: "Asterismo · Betelgeuse, Sirius e Procyon",
      color: "#6ecbff",
      aliases: ["triangulo de inverno", "winter triangle"],
      chains: [["Betelgeuse", "Sirius", "Procyon", "Betelgeuse"]] },
    { id: "quadrado-pegaso", label: "Quadrado de Pégaso",
      type: "Asterismo · Great Square of Pegasus",
      color: "#6ecbff",
      aliases: ["quadrado de pegaso", "great square", "pegasus square"],
      chains: [["Markab", "Scheat", "Alpheratz", "Algenib", "Markab"]] },
    { id: "draco", label: "Draco",
      type: "Constelação · o Dragão do céu do norte (diferente do Dragão chinês)",
      color: "#6ecbff",
      aliases: ["draco", "dragao", "dragon", "constelacao do dragao"],
      chains: [["Thuban", "Edasich", "Aldhibah", "Altais", "Rastaban",
        "Eltanin", "Grumium", "Kuma"]] },
    { id: "estrela-polar", label: "Estrela Polar",
      type: "Estrela · Polaris",
      color: "#6ecbff",
      aliases: ["estrela polar", "polaris", "north star", "estrela do norte"],
      chains: [["Polaris"]] }
  ];
  var BODIES = [
    ["Sun", "Sol", "☉"], ["Moon", "Lua", "☽"], ["Mercury", "Mercúrio", "☿"],
    ["Venus", "Vênus", "♀"], ["Mars", "Marte", "♂"], ["Jupiter", "Júpiter", "♃"],
    ["Saturn", "Saturno", "♄"], ["Uranus", "Urano", "♅"],
    ["Neptune", "Netuno", "♆"], ["Pluto", "Plutão", "♇"]
  ];
  /* Maia: mesmos 20 nomes do painel Lunar do núcleo (rcExtras), mesma
     contagem GMT 584283. Tzolk'in não é zodíaco: é engrenagem de ciclos. */
  var MAYA_DAYS = ["Imix", "Ik’", "Ak’bal", "K’an", "Chikchan", "Kimi",
    "Manik’", "Lamat", "Muluk", "Ok", "Chuwen", "Eb’", "B’en", "Ix", "Men",
    "Kib’", "Kab’an", "Etz’nab’", "Kawak", "Ajaw"];
  var MAYA_MONTHS = ["Pop", "Wo", "Sip", "Sotz’", "Sek", "Xul", "Yaxk’in",
    "Mol", "Ch’en", "Yax", "Sak", "Keh", "Mak", "K’ank’in", "Muwan", "Pax",
    "K’ayab", "Kumk’u", "Wayeb’"];

  /* Arquétipos dos 20 nahuais: frases próprias (não copiar tzolkin.io),
     a partir das características tradicionais, na linguagem do Protocolo
     Violeta: fato separado de leitura, luz e sombra lado a lado.
     Leitura tradicional simbólica, não fato nem previsão. */
  var MAYA_ARCH = [
    ["Crocodilo · água primordial", "Quem abre o ciclo: nutre, protege e faz nascer. Como a água que gera vida em várias culturas, pode acolher e dar começo ao que importa.", "Quando vira pântano parado: apego, ciúme e medo de sair do lugar; a proteção vira prisão."],
    ["Vento · sopro", "Quem traz a palavra e move o ar parado: comunica, inspira e limpa o ambiente. O sopro que anima aparece em muitas tradições.", "Quando vira ventania: fala sem escutar, dispersa, promete e some; a palavra perde peso."],
    ["Noite · casa escura", "Quem guarda o silêncio e o sonho: introspecção, intuição e descanso que reorganiza por dentro.", "Quando a noite não acaba: isolamento, medo do escuro próprio e desgosto com a vida; fecha a porta para tudo."],
    ["Semente · milho", "Quem planta: potencial, paciência e colheita. Sabe que transcender é processo contadinho, dia após dia.", "Quando a semente não germina: preguiça, desperdício e espera eterna pelo momento perfeito."],
    ["Serpente", "Quem troca de pele: instinto, energia e renovação. Como a serpente de outras culturas, liga terra e céu pelo corpo.", "Quando morde a própria cauda: obsessão, veneno na palavra e desejo que comanda a pessoa."],
    ["Morte · passagem", "Quem fecha ciclos sem drama: desapego, perdão e recomeço. Entende que fim também é engrenagem.", "Quando só vê fim: frieza, luto preso e vontade de apagar tudo, inclusive o que ainda vive."],
    ["Cervo · mão que faz", "Quem realiza com as mãos e anda leve na mata: habilidade, cura prática e generosidade.", "Quando a mão aperta demais: controle, teimosia e ajuda que cobra preço escondido."],
    ["Estrela · Vênus", "Quem brilha e orienta: harmonia, arte e abundância. A estrela da manhã guiou povos em vários céus.", "Quando o brilho cega: vaidade, comparação e busca de aprovação; a luz vira vitrine."],
    ["Água · oferta", "Quem sente fundo e oferece: emoção, memória e purificação. Como a Lua, move marés por dentro.", "Quando transborda: drama, mágoa guardada e cobrança emocional; afoga quem está perto."],
    ["Cão", "Quem é leal e guarda a trilha: amizade, justiça e coração que acompanha até o fim.", "Quando a lealdade vira coleira: ciúme, submissão e briga por território pequeno."],
    ["Macaco · artesão", "Quem cria brincando: arte, humor e invenção. O artesão que ri do erro e faz de novo, melhor.", "Quando a brincadeira domina: deboche, fuga da responsabilidade e talento jogado fora."],
    ["Caminho · erva", "Quem anda e abre estrada: destino, serviço e passo firme. Sabe que caminho se faz andando.", "Quando anda em círculo: rotina sem sentido, cansaço e medo de mudar de rota."],
    ["Junco · pé de milho", "Quem sustenta a casa e a comunidade: firmeza, autoridade serena e crescimento reto.", "Quando endurece: autoritarismo, orgulho e rigidez; o pilar vira parede."],
    ["Jaguar", "Quem enxerga no escuro: coragem, mistério e força da terra. O jaguar é guardião em culturas das Américas.", "Quando caça sem fome: agressividade, segredo que isola e poder usado para assustar."],
    ["Águia", "Quem vê de cima o mapa inteiro: visão, estratégia e liberdade. Enxerga a engrenagem completa.", "Quando voa alto demais: distanciamento, frieza e desprezo por quem está no chão."],
    ["Coruja · cera da abelha", "Quem guarda sabedoria antiga: memória, conselho e luz pequena na noite. A coruja aparece como sábia em vários povos.", "Quando só guarda: ressentimento, culpa e medo de perdoar; a memória vira peso."],
    ["Terra · tremor", "Quem sente o chão mexer: intuição corporal, mudança e verdade que sacode para acordar.", "Quando tudo treme sem parar: ansiedade, instabilidade e destruição por impulso."],
    ["Sílex · espelho de pedra", "Quem corta o falso e mostra a verdade: clareza, precisão e palavra que cura porque é exata.", "Quando a lâmina vira arma: crueldade, crítica que fere e verdade usada para humilhar."],
    ["Tempestade", "Quem limpa o céu com chuva forte: renovação, energia coletiva e recomeço depois do trovão.", "Quando a tempestade não passa: caos, explosão emocional e desgosto que inunda tudo."],
    ["Sol · senhor", "Quem ilumina e fecha o ciclo com honra: liderança, clareza e exemplo. O Sol como centro aparece em quase todas as culturas.", "Quando o sol queima: ego, autoritarismo e necessidade de ser o centro; a luz vira sombra dos outros."]
  ];
  /* Glifo do número em notação vigesimal maia: ponto = 1, barra = 5. */
  function vigesimal(n) {
    var wrap = document.createElement("div");
    wrap.className = "zp-vigesimal";
    wrap.setAttribute("role", "img");
    wrap.setAttribute("aria-label", "Número " + n + " em pontos e barras: " +
      (n % 5) + " ponto(s) e " + Math.floor(n / 5) + " barra(s)");
    var dots = document.createElement("div");
    dots.className = "zp-dots";
    for (var i = 0; i < n % 5; i++) {
      var d = document.createElement("span"); d.className = "zp-dot";
      dots.appendChild(d);
    }
    wrap.appendChild(dots);
    for (var b = 0; b < Math.floor(n / 5); b++) {
      var bar = document.createElement("div"); bar.className = "zp-bar";
      wrap.appendChild(bar);
    }
    return wrap;
  }
  var TUPI = [
    ["Homem Velho", 12, 16, true], ["Potim (o Camarão)", 1, 16, false],
    ["Canoa", 2, 16, false], ["Veado", 3, 16, true],
    ["Beija-flor (Mainamy)", 4, 16, false], ["Jabuti", 5, 16, false],
    ["Ema", 6, 16, true], ["Siriema (Azim)", 7, 16, false],
    ["Colibri (Maino'i)", 8, 16, false], ["Anta do Norte", 9, 16, true],
    ["Arapuca", 10, 16, false], ["Queixada da Anta e Eixu", 11, 16, false]
  ];

  /* Referências antigas que Yank não conhecia (2027-01-01 17:16):
     só fato documentado, reconstrução/aproximação rotulada no painel.
     Mesopotâmia: céu em três caminhos — Enlil ao norte (declinação
     > +17°), Anu na faixa do Equador (±17°) e Ea/Enki ao sul
     (< −17°), nos catálogos Three Stars Each e MUL.APIN, que listam
     dezenas de estrelas/constelações fora dos 12 signos. Egito: 36
     decanos, grupos de estrelas dos períodos de 10 dias e das horas
     da noite (tabelas diagonais em tampas de sarcófago, c. 2100 a.C.);
     qual estrela é qual decano é proposta de estudiosos, não fato
     fechado — por isso o anel aqui é esquemático (36 × 10°), sem
     constelação inventada. Lugares de observação bem documentados
     entram como pontos lat/lon na projeção do próprio Atlas. */
  var MESO_ITEMS = [
    ["caminhos", "Três caminhos do céu", "Enlil norte · Anu Equador ±17° · Ea/Enki sul", null],
    ["pleiades", "MUL.MUL · Plêiades", "aglomerado no caminho de Anu", [["Electra", "Maia", "Alcyone", "Merope", "Taygeta", "Pleione", "Atlas"]]],
    ["orion", "SIPA.AN.NA · Órion", "o Pastor Verdadeiro de Anu", [["Betelgeuse", "Bellatrix", "Mintaka", "Alnilam", "Alnitak", "Saiph", "Rigel", "Betelgeuse"]]],
    ["sirius", "KAK.SI.SA · Sirius", "a Flecha", [["Sirius"]]],
    ["aguia", "Águia · Altair", "constelação fora do zodíaco", [["Tarazed", "Altair", "Alshain"]]],
    ["corvo", "Corvo", "constelação fora do zodíaco", [["Alchiba", "Gienah", "Algorab", "Kraz"]]],
    ["iku", "IKU · Quadrado de Pégaso", "o Campo", [["Markab", "Scheat", "Alpheratz", "Algenib", "Markab"]]]
  ];
  var PLACES = [
    ["eridu", "Eridu", "Mesopotâmia · templo E-Abzu de Enki/Ea", 30.815, 46.003, "#2dd4bf", "𒀭"],
    ["babilonia", "Babilônia", "Mesopotâmia · catálogos MUL.APIN e zodíaco de 12", 32.536, 44.420, "#2dd4bf", "𒀭"],
    ["nabta", "Nabta Playa", "Egito pré-dinástico · círculo e linhas megalíticas (alinhamentos propostos)", 22.510, 30.730, "#f2c14e", "☥"],
    ["dendera", "Dendera", "Egito · teto com zodíaco e decanos (c. 50 a.C.)", 26.142, 32.670, "#f2c14e", "☥"],
    ["copan", "Copán", "Maia clássico · calendário solar e estelas datadas", 14.838, -89.142, "#ffe58a", "▲"],
    ["chichen", "Chichén Itzá", "Maia · El Caracol e os extremos de Vênus", 20.683, -88.568, "#ffe58a", "▲"],
    ["stonehenge", "Stonehenge", "Britânia neolítica · eixo do solstício", 51.179, -1.826, "#c4a1f0", "◎"]
  ];

  var state = {
    trad: "ocidental",
    /* Hierarquia (Yank 17:08): topo Mapas Astrais -> sub-abas Zodíaco,
       Ocidental, Hindu, Chinês, Tupi-Guarani. Maia/Tzolk'in fica no
       Lunar (tudo lunar lá). Chinês é lunissolar: aparece nos dois,
       mesmo estado — selecionar num lugar acende azul no outro. */
    mapTrad: "ocidental",   /* tradição ativa em Mapas Astrais */
    lunarTrad: "maia",      /* sub-aba ativa no Lunar: maia | chines */
    view: "ocidental", /* "zodiaco" = opções gerais; senão a tradição em foco */
    /* Comparação/sobreposição (Yank 17:10): clicar numa tradição puxa
       ela; clicar em outra sobrepõe na cor dela sem apagar a primeira;
       clicar de novo tira só aquela. Começa vazio: nada aparece no
       mapa até selecionar. Chinês é o mesmo id em Mapas e no Lunar. */
    compare: new Set(),
    /* Camadas sanfona (Yank 17:23): abrir/fechar é gesto separado de
       selecionar/desselecionar. Abrir mostra as opções sem selecionar
       nada no céu; fechar recolhe sem desselecionar o que está aceso.
       Chaves: tradição em Mapas Astrais; "lunar:<trad>" no Lunar
       (abrir o Chinês num painel não abre no outro; a seleção, sim,
       continua sincronizada). Começa com Ocidental e Maia abertos,
       nenhum selecionado. */
    openLayers: new Set(["ocidental", "lunar:maia"]),
    /* Itens individuais persistentes (Yank 17:11): subpasta dentro de
       cada tradição. Selecionar só o Dragão no Chinês, voltar e somar
       uma constelação Tupi ou um signo do Zodíaco não apaga o Dragão.
       Ids: item:chines:<animal>, item:tupi:<i>; signos reusam sign:<i>.
       Clicável = desclicável, azulzinho, sobreposto na cor da tradição. */
    items: new Set(),
    /* Três camadas separadas por item/tradição (Yank 17:25): nome
       (skin/rótulo), símbolo/glifo e desenho/arte do bicho, cada uma
       liga/desliga sozinha. Brilho (Yank 17:36): não é círculo em
       volta — é o desenho inteiro na cor da tradição/seleção,
       preenchido e contornado luminoso seguindo arte/asterismo/
       símbolo. Onde só há ponto/corpo sem desenho, fica marcador
       discreto (limite rotulado no painel). */
    nomes: false,
    arte: false,
    glifos: false,
    selected: new Set(),
    searchGlow: null, /* termo da busca aceso no mapa, ou null */
    bodies: [],       /* {id,name,glyph,lon,house} */
    asc: null,
    signPts: []       /* centroide de cada constelação no mapa, ou null */
  };

  function norm(v) { return ((v % 360) + 360) % 360; }
  function fmt(v) { return v.toFixed(1).replace(".", ","); }

  function simulatedDate() {
    if (window.__atlasSimDate) return new Date(window.__atlasSimDate);
    /* A data completa da Máquina do Tempo manda: trocar 01/01 para
       02/01 tem que trocar o animal maia junto (falha testada v10). */
    var ymd = [($("inputYear") || {}).value, ($("inputMonth") || {}).value, ($("inputDay") || {}).value];
    if (ymd.every(function(v){return v !== undefined && v !== ""; })) {
      var baseYmd = new Date(0);
      baseYmd.setFullYear(+ymd[0], +ymd[1] - 1, +ymd[2]);
      var hYmd = parseFloat(($("timeSlider") || {}).value) || 0;
      var sYmd = Math.round(hYmd * 3600);
      baseYmd.setHours(Math.floor(sYmd / 3600), Math.floor(sYmd / 60) % 60, sYmd % 60, 0);
      return baseYmd;
    }
    var full = ($("inputFullDate") || {}).value;
    var mFull = /^(-?\d+)-(\d{1,2})-(\d{1,2})/.exec(full || "");
    if (mFull) {
      var hFull = parseFloat(($("timeSlider") || {}).value) || 0;
      var dFull = new Date(0);
      dFull.setFullYear(+mFull[1], +mFull[2] - 1, +mFull[3]);
      var sFull = Math.round(hFull * 3600);
      dFull.setHours(Math.floor(sFull / 3600),
        Math.floor(sFull / 60) % 60, sFull % 60, 0);
      return dFull;
    }
    var y = parseInt(($("inputYear") || {}).value, 10);
    if (!Number.isFinite(y)) y = new Date().getFullYear();
    var m = (parseInt(($("inputMonth") || {}).value, 10) || 1) - 1;
    var d = parseInt(($("inputDay") || {}).value, 10) || 1;
    var h = parseFloat(($("timeSlider") || {}).value) || 0;
    var base = new Date(0);
    base.setFullYear(y, m, d);
    base.setHours(0, 0, 0, 0);
    var s = Math.round(h * 3600);
    base.setHours(Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60, 0);
    return base;
  }

  function starPoint(name) {
    var el = document.querySelector('#stars circle[data-atlas-name="' + name + '"]');
    if (!el) return null;
    return { x: +el.getAttribute("cx"), y: +el.getAttribute("cy") };
  }
  function bodyPoint(name) {
    var el = name === "Sol" ? $("sun") : name === "Lua" ? $("moon")
      : document.querySelector('#planetLayer circle[data-atlas-name="' + name + '"]');
    if (!el || el.getAttribute("cx") === null) return null;
    return { x: +el.getAttribute("cx"), y: +el.getAttribute("cy") };
  }
  function ascPoint() {
    /* Interpola no arco da eclíptica já desenhado pelo núcleo (#revbSigns). */
    if (state.asc === null) return null;
    var arcs = document.querySelectorAll("#revbSigns polyline");
    var i = Math.floor(norm(state.asc) / 30);
    if (arcs.length === 12) {
      var pts = arcs[i].getAttribute("points").trim().split(/\s+/)
        .map(function (p) { var a = p.split(","); return { x: +a[0], y: +a[1] }; });
      var f = (norm(state.asc) % 30) / 30 * (pts.length - 1);
      var a = pts[Math.floor(f)], b = pts[Math.min(pts.length - 1, Math.ceil(f))];
      if (a && b) return { x: a.x + (b.x - a.x) * (f % 1), y: a.y + (b.y - a.y) * (f % 1) };
    }
    return state.signPts[i];
  }

  function compute(date) {
    var A = window.Astronomy;
    state.bodies = []; state.asc = null;
    if (!A) return;
    try {
      var lat = +($("observerLat") || {}).value || 0;
      var lon = +($("observerLon") || {}).value || 0;
      var time = A.MakeTime(date), rot = A.Rotation_ECT_EQD(time);
      var obs = new A.Observer(lat, lon, 0);
      var alt = function (l) {
        var e = A.EquatorFromVector(A.RotateVector(rot,
          A.VectorFromSphere(new A.Spherical(0, norm(l), 1), time)));
        return A.Horizon(date, obs, e.ra, e.dec);
      };
      for (var l = 0; l < 360; l++) {
        if (alt(l).altitude * alt(l + 1).altitude > 0) continue;
        var a = l, b = l + 1;
        for (var j = 0; j < 20; j++) {
          var m = (a + b) / 2;
          if (alt(a).altitude * alt(m).altitude <= 0) b = m; else a = m;
        }
        var v = (a + b) / 2;
        if (alt(v).azimuth < 180) { state.asc = v; break; }
      }
      BODIES.forEach(function (bd) {
        try {
          var elon = norm(A.Ecliptic(A.GeoVector(bd[0], date, true)).elon);
          state.bodies.push({
            id: "body:" + bd[0], name: bd[1], glyph: bd[2], lon: elon,
            house: state.asc === null ? null
              : Math.floor(norm(elon - state.asc) / 30) + 1
          });
        } catch (e) { /* corpo indisponível nesta data */ }
      });
    } catch (e) { /* motor indisponível: painel avisa */ }
  }

  /* ---------- SVG da camada ---------- */
  var gFios, gCompare, gItems, gArt, gNames, gGlyph, gLink, gHi;
  var TRAD_COLORS = { zodiaco: "#c4a1f0", ocidental: "#6ecbff", hindu: "#ffb86b",
    chines: "#ff8a8a", tupi: "#7cfc9a", maia: "#ffe58a",
    mesopotamia: "#2dd4bf", egito: "#f2c14e", lugares: "#e3adff" };
  function svgEl(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  /* Relógio antigo (#revbSigns / rbSigns): os símbolos e raios dele
     duplicavam os glifos novos e ficavam desalinhados das constelações.
     Mantemos só os arcos como risquinho — o círculo entre os signos —
     e ocultamos textos/linhas do núcleo sem apagar nada dele. O
     controle nativo duplicado também some do painel; quem manda é o
     toggle "Eclíptica" da camada nova, sincronizado com ele. */
  function ensureDedupStyle() {
    if ($("zodiacoDedupStyle")) return;
    var style = document.createElement("style");
    style.id = "zodiacoDedupStyle";
    style.textContent =
      "#revbSigns text,#revbSigns line{display:none!important}" +
      "#revbSigns polyline{stroke-width:1.15px;opacity:.58;" +
      "stroke-linecap:round}" +
      "label:has(> #rbSigns),label:has(> #rbHouses),label:has(> #rbAspects){display:none!important}" +
      "#reZodiac .layergrid{display:none!important}";
    document.head.appendChild(style);
  }
  function pruneOldClock() {
    ensureDedupStyle();
    /* Quadradinhos antigos duplicados (falha testada v10): clones do
       shell de Casas iguais/Aspectos/Relógio acima das abas somem;
       os controles nativos seguem no DOM, sincronizados por baixo.
       Os toggles novos da camada (dentro do painel) ficam. */
    document.querySelectorAll("#reZodiac label").forEach(function (label) {
      if (label.closest("#zodiacoPacotePanel")) return;
      var txt = label.textContent.trim();
      if (/^(Casas iguais|Aspectos|Relógio e símbolos)/.test(txt))
        label.style.display = "none";
    });
    var g = $("revbSigns");
    if (!g) return;
    Array.from(g.children).forEach(function (el) {
      var tag = el.tagName.toLowerCase();
      if (tag === "text" || tag === "line") el.remove();
      else if (tag === "polyline") {
        el.setAttribute("stroke-width", "1.15");
        el.setAttribute("opacity", ".58");
        el.setAttribute("stroke-linecap", "round");
      }
    });
  }

  function ensureSvg() {
    if (gArt) return true;
    var sky = $("skyGroup");
    if (!sky) return false;
    var g = svgEl("g", { id: "zodiacoPacote" });
    gFios = svgEl("g", { id: "zodiacoFios", "pointer-events": "none" });
    gCompare = svgEl("g", { id: "zodiacoComparacao", "pointer-events": "none" });
    gItems = svgEl("g", { id: "zodiacoItens", "pointer-events": "none" });
    gArt = svgEl("g", { id: "zodiacoArte" });
    gNames = svgEl("g", { id: "zodiacoNomes", "pointer-events": "none" });
    gGlyph = svgEl("g", { id: "zodiacoGlifos", "pointer-events": "none" });
    gLink = svgEl("g", { id: "zodiacoLigacoes", "pointer-events": "none" });
    gHi = svgEl("g", { id: "zodiacoDestaque", "pointer-events": "none" });
    g.append(gFios, gCompare, gItems, gArt, gNames, gGlyph, gLink, gHi);
    sky.appendChild(g);
    return true;
  }

  function selectedPoints() {
    var pts = [];
    state.selected.forEach(function (id) {
      var p = null;
      if (id === "axis:ASC") p = ascPoint();
      else if (id.indexOf("sign:") === 0) p = state.signPts[+id.slice(5)];
      else if (id.indexOf("body:") === 0) {
        var b = state.bodies.filter(function (x) { return x.id === id; })[0];
        if (b) p = bodyPoint(b.name);
      }
      if (p) pts.push({ id: id, x: p.x, y: p.y });
    });
    return pts;
  }

  /* Sobreposição por tradição, cada uma na sua cor, sem texto interno
     no mapa (só glifos/anéis/fios). Âncoras reais: centroides das
     constelações zodiacais, Sol/Lua/planetas desenhados e, no Tupi,
     a cadeia conferida do Homem Velho. Chinês/Maia não ganham posição
     inventada: marcam os corpos dos ciclos deles (Sol-Lua lunissolar;
     Sol-Lua-Vênus-Marte da engrenagem maia). */
  /* Brilho contornando o desenho (Yank 17:36): nada de anel circular
     genérico onde há desenho. O desenho inteiro entra na cor da
     tradição/seleção — preenchimento translúcido da mesma cor +
     contorno luminoso seguindo o traço (underlay grosso apagado por
     baixo, traço vivo por cima). compareRing virou só marcador
     discreto para ponto/corpo sem desenho (Sol, Lua, planeta, lugar,
     estrela solta): pontinho preenchido, sem voltinha. */
  function compareRing(p, r, color) {
    /* Marcador de ponto/corpo sem desenho: losanguinho na cor, não
       bolinha genérica (Yank 17:39 — Ocidental cheio de bolinha). */
    if (!p) return;
    var d = Math.max(3.4, Math.min(5.4, r * .3));
    gCompare.appendChild(svgEl("path", {
      d: "M" + p.x + " " + (p.y - d) + " L" + (p.x + d) + " " + p.y +
        " L" + p.x + " " + (p.y + d) + " L" + (p.x - d) + " " + p.y + " Z",
      fill: color, opacity: .95,
      style: "filter:drop-shadow(0 0 6px " + color + ")"
    }));
  }
  function glowPath(target, d, transform, color, width) {
    /* Contorno luminoso + desenho inteiro colorido. */
    var under = {
      d: d, fill: color, "fill-opacity": .30, stroke: color,
      "stroke-width": (width || 1.5) * 3.2, "stroke-linecap": "round",
      "stroke-linejoin": "round", opacity: .38,
      style: "pointer-events:none;filter:drop-shadow(0 0 7px " + color + ")"
    };
    var mainAttrs = {
      d: d, fill: color, "fill-opacity": .34, stroke: color,
      "stroke-width": width || 1.5, "stroke-linecap": "round",
      "stroke-linejoin": "round", opacity: 1,
      style: "filter:drop-shadow(0 0 8px " + color + ")"
    };
    if (transform) { under.transform = transform; mainAttrs.transform = transform; }
    target.appendChild(svgEl("path", under));
    var main = svgEl("path", mainAttrs);
    target.appendChild(main);
    return main;
  }
  function glowChain(target, pts, color, width) {
    if (!pts || pts.length < 2) return;
    var points = pts.map(function (p) { return p.x + "," + p.y; }).join(" ");
    target.appendChild(svgEl("polyline", {
      points: points, fill: "none", stroke: color,
      "stroke-width": (width || 1.3) * 3, "stroke-linejoin": "round",
      "stroke-linecap": "round", opacity: .30,
      style: "filter:drop-shadow(0 0 6px " + color + ")"
    }));
    target.appendChild(svgEl("polyline", {
      points: points, fill: "none", stroke: color,
      "stroke-width": width || 1.3, "stroke-linejoin": "round",
      "stroke-linecap": "round", opacity: 1,
      style: "filter:drop-shadow(0 0 5px " + color + ")"
    }));
    /* Sem bolinha em cada estrela (Yank 17:39): quem aparece é a
       forma/fios da constelação inteiros na cor. */
  }
  /* Camada Símbolos: com o toggle Símbolos ligado, ou forçado quando
     o item/tradição está selecionado — aí o símbolo inteiro entra na
     cor, contornado luminoso, sem círculo em volta. */
  function compareGlyph(p, glyph, color, dy, force) {
    if (!p || (!state.glifos && !force)) return;
    var t = svgEl("text", {
      x: p.x, y: p.y + dy, "text-anchor": "middle", "font-size": 19,
      fill: color, stroke: color, "stroke-width": force ? 1.1 : .4,
      style: "paint-order:stroke;font-family:Georgia,serif;" +
        "filter:drop-shadow(0 0 " + (force ? 9 : 5) + "px " + color + ")"
    });
    t.textContent = glyph;
    gCompare.appendChild(t);
  }
  /* Camada Nomes (skin/rótulo): só com o toggle Nomes ligado.
     Nome sempre claro com contorno escuro grosso (Yank 17:28):
     contrastante e nítido sobre qualquer fundo do chão — ex.:
     "China" não some no vermelho opaco; a cor da tradição fica
     só no brilho ao redor, sem pintar a letra. */
  function drawName(p, text, color, dy, size) {
    if (!p || !state.nomes || !gNames) return;
    var t = svgEl("text", {
      x: p.x, y: p.y + (dy || 0), "text-anchor": "middle",
      "font-size": size || 13, "font-weight": 800, fill: "#ffffff",
      stroke: "rgba(4,6,16,.96)", "stroke-width": 4.5,
      style: "paint-order:stroke;font-family:Georgia,serif;" +
        "filter:drop-shadow(0 0 6px " + color + ")"
    });
    t.textContent = text;
    gNames.appendChild(t);
  }
  /* Camada Desenho: arte esquemática própria (caixa 100×100) onde
     ainda não há arte final — rotulado como esquemático no painel,
     sem inventar constelação nem posição: ancora em corpo/estrela/
     ponto já desenhado. Só com o toggle Arte do bicho ligado. */
  var SCHEMATIC_ART = {
    animal: "M18 66 Q14 42 38 38 L64 38 Q78 38 84 26 L92 34 Q86 48 74 50 L72 78 L62 78 L60 58 L34 58 L32 78 L22 78 Z M84 26 l6 -10 M18 66 Q6 58 10 44",
    dragao: "M14 78 C34 70 30 44 52 40 C70 37 76 54 88 44 M88 44 q10 -8 8 -20 M92 30 l8 -8 M86 26 l-2 -12 M34 62 l-6 16 M62 52 l4 18 M52 40 q-6 -14 6 -22",
    folha: "M50 88 V44 M50 44 Q22 40 18 12 Q46 16 50 44 Q54 16 82 12 Q78 40 50 44 M50 62 Q32 60 26 44 M50 62 Q68 60 74 44",
    piramide: "M14 84 H86 M24 84 V68 H76 V84 M34 68 V52 H66 V68 M44 52 V36 H56 V52 M50 18 L62 34 H38 Z",
    zigurate: "M16 86 H84 M26 86 V70 H74 V86 M36 70 V54 H64 V70 M44 54 V38 H56 V54 M50 38 V22 M42 28 H58",
    marco: "M24 86 V44 M40 86 V34 M56 86 V40 M72 86 V50 M18 44 H78 M50 16 a10 10 0 1 1 .1 0"
  };

  /* Arte Tupi fiel ao pôster aprovado por Yank (2027-01-01 21:59):
     formas douradas próprias, redesenhadas, estrela intensa ao selecionar. */
  var TUPI_ART=[
   "M35 18 L28 8 M42 16 L38 6 M48 18 L48 7 M38 24 a8 8 0 1 0 .1 0 M34 34 L28 58 L18 82 M40 36 L52 54 L64 82 M36 44 L58 40 L70 18 M70 18 V86 M28 58 L48 66 L64 82 M22 86 H78",
   "M18 34 Q48 12 78 30 Q88 48 70 62 Q44 78 24 62 Q38 66 52 56 M78 30 L92 18 M78 38 L94 34 M30 62 L22 78 M44 68 L40 84 M58 64 L58 82 M24 48 Q44 34 68 42",
   "M10 62 Q50 82 92 54 L84 70 Q50 88 18 72 Z M28 62 L38 42 L48 62 M68 58 L76 34 a6 6 0 1 0 .1 0 M76 42 L64 58 M84 54 L94 42",
   "M30 22 L22 8 M34 20 L34 6 M30 22 Q44 28 50 42 L72 48 Q86 54 84 68 L76 68 L72 86 M58 58 L54 86 M38 54 L34 86 M50 42 L44 60 M72 48 Q88 42 90 30",
   "M18 58 Q42 34 66 38 L92 30 L68 48 Q58 68 34 72 L18 84 L30 64 M46 40 Q54 18 78 12 Q66 34 52 46 M38 58 a3 3 0 1 0 .1 0",
   "M18 64 Q24 38 54 34 Q82 38 86 62 L78 70 H28 Z M86 58 a8 8 0 1 0 .1 0 M34 70 L30 84 M70 70 L74 84 M34 48 Q52 40 70 48 M42 36 Q44 56 36 68 M62 36 Q60 56 68 68",
   "M28 78 L36 52 Q34 30 52 24 L72 14 L62 30 Q74 44 64 58 L58 86 M36 52 L24 86 M52 24 a7 7 0 1 0 .1 0 M40 42 Q54 36 62 46",
   "M34 84 L40 56 Q36 34 54 26 L78 18 L64 34 Q76 50 62 60 L56 84 M40 56 L28 84 M54 26 a7 7 0 1 0 .1 0 M44 42 Q58 38 64 48 M62 60 L78 72",
   "M14 62 Q40 36 64 40 L94 28 L68 50 Q60 72 34 76 L16 88 L28 66 M48 42 Q58 14 86 8 Q72 34 56 48 M40 58 a3 3 0 1 0 .1 0",
   "M16 58 Q20 40 48 38 L76 42 Q90 48 86 62 L76 62 L72 82 M58 64 L54 82 M32 64 L28 82 M76 42 Q84 30 90 34 M28 50 Q48 44 70 50",
   "M14 84 Q50 10 86 84 M24 84 Q50 24 76 84 M34 84 Q50 38 66 84 M14 66 H86 M22 48 H78 M36 30 H64 M50 14 V84",
   "M18 78 L38 34 L58 58 L82 22 M38 34 L66 78 L82 22 M18 78 H66 M58 58 L88 66"
  ];
  function drawTupiArt(c,ti){
    if(!c||!gArt||!TUPI_ART[ti])return;
    var tr="translate("+c.x+" "+c.y+") scale(1.6) translate(-50 -50)";
    var TUPI_IMG=["homem-velho","potim","canoa","veado","beija-flor","jabuti","ema","siriema","colibri","anta","arapuca","queixada"]; gHi.appendChild(svgEl("image",{href:"https://yanck666.github.io/ATLAS-LAB/tupi/"+TUPI_IMG[ti]+".png",x:c.x-55,y:c.y-40,width:110,height:80,opacity:1,preserveAspectRatio:"xMidYMid meet",style:"filter:drop-shadow(0 0 8px #ffd75e)"}));
    var pts=[[-34,-28],[-12,-38],[16,-34],[36,-18],[28,14],[0,34],[-26,8]];
    gFios.appendChild(svgEl("polyline",{points:pts.map(function(o){return (c.x+o[0])+","+(c.y+o[1]);}).join(" "),fill:"none",stroke:"#ffe9a8","stroke-width":2,"stroke-dasharray":"5 4",style:"filter:drop-shadow(0 0 6px #ffd75e)"}));
    pts.forEach(function(o){
      gHi.appendChild(svgEl("circle",{cx:c.x+o[0],cy:c.y+o[1],r:5,fill:"#fffbe6",style:"filter:drop-shadow(0 0 7px #fff) drop-shadow(0 0 14px #d4af37)"}));
    });
  }
  function schematicArt(p, kind, color, scale, force) {
    if (!p || !state.arte || !gArt || !SCHEMATIC_ART[kind]) return;
    var s = scale || 44;
    var transform = "translate(" + p.x + " " + p.y + ") scale(" +
      (s / 100) + ") translate(-50 -50)";
    if (force) {
      /* Selecionado/tradição ativa: desenho inteiro na cor, preenchido
         e contornado luminoso (Yank 17:36) — não só a voltinha. */
      glowPath(gArt, SCHEMATIC_ART[kind], transform, color, 3.4);
      return;
    }
    /* Arte de fundo opaca/discreta (Yank 17:28): sem seleção, não
       chama atenção nem confunde com o chão. */
    gArt.appendChild(svgEl("path", {
      d: SCHEMATIC_ART[kind], fill: color, "fill-opacity": .10,
      stroke: color,
      "stroke-width": 2.2, "stroke-linecap": "round",
      "stroke-linejoin": "round", opacity: .38,
      transform: transform,
      style: "pointer-events:none;filter:saturate(.45)"
    }));
  }
  function compareChain(names, color, width) {
    var pts = names.map(starPoint).filter(Boolean);
    if (pts.length === 1) { compareRing(pts[0], 6, color); return; }
    /* Asterismo inteiro na cor, contorno seguindo os fios e as
       estrelas — sem anel em cada estrela. */
    glowChain(gCompare, pts, color, width || 2.4);
  }
  /* Ponto geográfico na projeção do próprio Atlas (azimutal
     equidistante, polo norte no centro, R=372): usa o d3 da página
     com os mesmos parâmetros do núcleo. Sem d3, não inventa ponto. */
  var geoProj = null;
  function geoPoint(lat, lon) {
    if (!window.d3 || !window.d3.geoAzimuthalEquidistant) return null;
    if (!geoProj) geoProj = window.d3.geoAzimuthalEquidistant()
      .rotate([0, -90]).scale(372 / Math.PI).translate([400, 400])
      .clipAngle(180).angle(45);
    var p = geoProj([lon, lat]);
    return p && isFinite(p[0]) && isFinite(p[1]) ? { x: p[0], y: p[1] } : null;
  }
  /* Três caminhos: declinação vira raio na projeção polar do Atlas
     (r = 372·(90−dec)/180), então ±17° são círculos concêntricos.
     Anu é a faixa do Equador entre eles; Enlil dentro; Ea fora. */
  function drawThreePaths(target) {
    var keep = gCompare; gCompare = target;
    var rAnuN = 372 * (90 - 17) / 180, rAnuS = 372 * (90 + 17) / 180;
    gCompare.appendChild(svgEl("circle", { cx: 400, cy: 400, r: rAnuS,
      fill: "rgba(45,212,191,.07)", stroke: "none" }));
    gCompare.appendChild(svgEl("circle", { cx: 400, cy: 400, r: rAnuN,
      fill: "rgba(110,203,255,.10)", stroke: "none" }));
    [rAnuN, 372 * 90 / 180, rAnuS].forEach(function (r, i) {
      gCompare.appendChild(svgEl("circle", { cx: 400, cy: 400, r: r,
        fill: "none", stroke: TRAD_COLORS.mesopotamia,
        "stroke-width": i === 1 ? 1.2 : 2.2,
        "stroke-dasharray": i === 1 ? "2 7" : "7 5", opacity: .9,
        style: "filter:drop-shadow(0 0 4px " + TRAD_COLORS.mesopotamia + ")" }));
    });
    gCompare = keep;
  }
  /* Decano n (0..35) sobre a eclíptica desenhada: interpola nos arcos
     do núcleo, 3 decanos de 10° por signo. Anel esquemático. */
  function decanPoint(n) {
    var arcs = document.querySelectorAll("#revbSigns polyline");
    if (arcs.length !== 12) return null;
    var sign = Math.floor(n / 3), f = ((n % 3) + 0.5) / 3;
    var pts = arcs[sign].getAttribute("points").trim().split(/\s+/)
      .map(function (p) { var a = p.split(","); return { x: +a[0], y: +a[1] }; });
    if (!pts.length) return null;
    var pos = f * (pts.length - 1), a = pts[Math.floor(pos)],
      b = pts[Math.min(pts.length - 1, Math.ceil(pos))];
    return { x: a.x + (b.x - a.x) * (pos % 1),
             y: a.y + (b.y - a.y) * (pos % 1) };
  }
  function drawDecans(target, only) {
    var keep = gCompare; gCompare = target;
    for (var n = 0; n < 36; n++) {
      if (only !== null && only !== undefined && n !== only) continue;
      var p = decanPoint(n);
      if (!p) continue;
      var big = only === n;
      if (!state.arte && !big) {
        /* Decano não selecionado e sem camada Desenho: ponto discreto. */
        gCompare.appendChild(svgEl("circle", {
          cx: p.x, cy: p.y, r: 2, fill: TRAD_COLORS.egito,
          opacity: .9,
          style: "filter:drop-shadow(0 0 5px " + TRAD_COLORS.egito + ")"
        }));
        continue;
      }
      /* Losango do decano inteiro na cor, contorno seguindo o desenho
         — selecionado brilha preenchido, sem círculo em volta. */
      var diamond = "M" + p.x + " " + (p.y - (big ? 15 : 7)) + " L" +
        (p.x + (big ? 11 : 5)) + " " + p.y + " L" + p.x + " " +
        (p.y + (big ? 15 : 7)) + " L" + (p.x - (big ? 11 : 5)) + " " +
        p.y + " Z";
      if (big) glowPath(gCompare, diamond, null, TRAD_COLORS.egito, 2.6);
      else gCompare.appendChild(svgEl("path", {
        d: diamond, fill: "rgba(242,193,78,.35)",
        stroke: TRAD_COLORS.egito, "stroke-width": 1.4,
        style: "filter:drop-shadow(0 0 5px " + TRAD_COLORS.egito + ")" }));
    }
    gCompare = keep;
  }
  function drawPlace(target, place, bright) {
    var p = geoPoint(place[3], place[4]);
    if (!p) return;
    var keep = gCompare; gCompare = target;
    /* Lugar é ponto geográfico: marcador discreto; selecionado, o
       desenho do marco e o símbolo entram inteiros na cor. */
    compareRing(p, bright ? 17 : 10, place[5]);
    if (bright) compareGlyph(p, place[6], place[5], -22, true);
    gCompare = keep;
    drawName(p, place[1], place[5], bright ? -30 : -18, 13);
    if (bright) schematicArt({ x: p.x, y: p.y + 30 }, "marco", place[5], 40, true);
  }
  function drawCompare() {
    if (!gCompare) return;
    gCompare.replaceChildren();
    state.compare.forEach(function (trad) {
      var color = TRAD_COLORS[trad];
      if (!color) return;
      if (trad === "zodiaco" || trad === "ocidental" || trad === "hindu") {
        /* Ocidental/Hindu (Yank 17:36): nada de voltinha amarela/
           laranja em volta do signo — os fios da constelação e o
           desenho do bicho (em drawSvg) entram inteiros na cor da
           tradição, preenchidos e contornados luminosos. Glifo
           tropical embaixo do centroide, sideral em cima; sobrepostos,
           os dois desenhos se veem sem um apagar o outro. Corpo sem
           desenho fica marcador discreto. */
        CHAINS.forEach(function (chain) {
          compareChain(chain, color, trad === "hindu" ? 2.2 : 1.9);
        });
        state.signPts.forEach(function (c, i) {
          if (!c) return;
          compareGlyph(c, SIGN_GLYPH[i], color,
            trad === "hindu" ? -30 : trad === "zodiaco" ? 6 : 42, true);
          drawName(c, SIGNS[i], color,
            trad === "hindu" ? -46 : trad === "zodiaco" ? -40 : 60, 13);
        });
        state.bodies.forEach(function (b) {
          compareGlyph(bodyPoint(b.name), b.glyph, color, -10, true);
        });
        if (trad === "ocidental")
          compareGlyph(ascPoint(), "ASC", color, -10, true);
      } else if (trad === "chines") {
        var sun = bodyPoint("Sol"), moon = bodyPoint("Lua");
        if (sun && moon) gCompare.appendChild(svgEl("line", {
          x1: sun.x, y1: sun.y, x2: moon.x, y2: moon.y, stroke: color,
          "stroke-width": 2.2, "stroke-dasharray": "7 5", opacity: .9,
          style: "filter:drop-shadow(0 0 4px " + color + ")"
        }));
        compareGlyph(sun, "☉", color, -12, true); compareGlyph(moon, "☽", color, -12, true);
        compareGlyph(moon, "龍", color, -28, true);
        drawName(moon, "China", color, -46, 15);
        if (moon) schematicArt({ x: moon.x + 52, y: moon.y - 44 },
          "dragao", color, 56, true);
      } else if (trad === "tupi") {
        EXTRA_CHAINS.slice(0, 3).forEach(function (chain) {
          compareChain(chain, color, 2.6);
        });
        var hv = starPoint("Alnilam") || starPoint("Betelgeuse");
        drawName(hv, "Homem Velho", color, 34, 14);
        var ald = starPoint("Aldebaran");
        if (ald) schematicArt({ x: ald.x - 34, y: ald.y - 30 },
          "folha", color, 48, true);
      } else if (trad === "mesopotamia") {
        drawThreePaths(gCompare);
        MESO_ITEMS.slice(1).forEach(function (item) {
          (item[3] || []).forEach(function (chain) {
            compareChain(chain, color, 1.9);
          });
        });
        compareGlyph(bodyPoint("Lua"), "𒀭", color, -30, true);
        drawName(bodyPoint("Lua"), "Enki/Ea", color, -48, 14);
        var luaMeso = bodyPoint("Lua");
        if (luaMeso) schematicArt({ x: luaMeso.x + 50, y: luaMeso.y + 34 },
          "zigurate", color, 52, true);
      } else if (trad === "egito") {
        drawDecans(gCompare, null);
        compareGlyph(bodyPoint("Sol"), "☉", color, -12, true);
        var sirius = starPoint("Sirius");
        if (sirius) {
          compareGlyph(sirius, "☥", color, -20, true);
          drawName(sirius, "Sopdet · Sirius", color, -36, 13);
          schematicArt({ x: sirius.x + 44, y: sirius.y + 30 },
            "piramide", color, 52, true);
        }
      } else if (trad === "lugares") {
        PLACES.forEach(function (place) {
          drawPlace(gCompare, place,
            state.items.has("item:lugar:" + place[0]));
        });
      } else if (trad === "maia") {
        var pts = ["Sol", "Lua", "Vênus", "Marte"].map(bodyPoint).filter(Boolean);
        if (pts.length > 2) gCompare.appendChild(svgEl("polygon", {
          points: pts.map(function (p) { return p.x + "," + p.y; }).join(" "),
          fill: "none", stroke: color, "stroke-width": 2,
          "stroke-dasharray": "3 6", "stroke-linejoin": "round", opacity: .9,
          style: "filter:drop-shadow(0 0 4px " + color + ")"
        }));
        /* Corpos da engrenagem: marcador discreto; quem entra inteiro
           na cor é o polígono dos ciclos e a pirâmide. */
        ["☉", "☽", "♀", "♂"].forEach(function (g, gi) { if (pts[gi]) compareGlyph(pts[gi], g, color, -12, true); });
        compareGlyph(bodyPoint("Lua"), "▲", color, -34, true);
        var myDay = mayaInfo(simulatedDate());
        drawName(bodyPoint("Lua"),
          myDay.number + " " + MAYA_DAYS[myDay.dayIndex], color, -52, 14);
        var luaMaia = bodyPoint("Lua");
        if (luaMaia) schematicArt({ x: luaMaia.x - 52, y: luaMaia.y + 36 },
          "piramide", color, 54, true);
      }
    });
  }

  /* [nome PT, hanzi tradicional, pinyin, hanzi simplificado] —
     busca multilíngue: dragão = long = 龍 = 龙, sem confundir com
     a constelação Draco, que é outro recorte. */
  var CHINESE_ANIMALS = [
    ["Rato", "鼠", "shu", "鼠"], ["Boi", "牛", "niu", "牛"],
    ["Tigre", "虎", "hu", "虎"], ["Coelho", "兔", "tu", "兔"],
    ["Dragão", "龍", "long", "龙"], ["Serpente", "蛇", "she", "蛇"],
    ["Cavalo", "馬", "ma", "马"], ["Cabra", "羊", "yang", "羊"],
    ["Macaco", "猴", "hou", "猴"], ["Galo", "雞", "ji", "鸡"],
    ["Cão", "狗", "gou", "狗"], ["Porco", "豬", "zhu", "猪"]
  ];
  /* Itens individuais sobrepostos, cada um na cor da tradição, sem
     texto interno no mapa. Chinês não ganha constelação inventada:
     o animal fica como selo em volta da Lua (parte lunar do ciclo),
     posição esquemática por animal. Tupi: Homem Velho acende a cadeia
     conferida; os demais ganham selo verde no centroide do signo da
     estação do período (referência sazonal, não desenho inventado —
     desenhar cada constelação segue na fila). */
  function drawItems() {
    if (!gItems) return;
    gItems.replaceChildren();
    var keep = gCompare;
    state.items.forEach(function (id) {
      var parts = id.split(":");
      if (parts[1] === "chines") {
        var ai = CHINESE_ANIMALS.findIndex(function (a) {
          return normText(a[0]) === parts[2];
        });
        var moon = bodyPoint("Lua");
        if (ai < 0 || !moon) return;
        var ang = (ai / 12) * Math.PI * 2 - Math.PI / 2;
        var p = { x: moon.x + Math.cos(ang) * 38,
                  y: moon.y + Math.sin(ang) * 38 };
        gCompare = gItems;
        compareGlyph(p, CHINESE_ANIMALS[ai][1], TRAD_COLORS.chines, -26, true);
        gCompare = keep;
        drawName(p, CHINESE_ANIMALS[ai][0], TRAD_COLORS.chines, -44, 13);
        /* Animal inteiro na cor, no lugar do selo — sem círculo. */
        schematicArt(p,
          CHINESE_ANIMALS[ai][0] === "Dragão" ? "dragao" : "animal",
          TRAD_COLORS.chines, 52, true);
      } else if (parts[1] === "tupi") {
        var ti = +parts[2];
        gCompare = gItems;
        if (ti === 0) {
          EXTRA_CHAINS.slice(0, 3).forEach(function (chain) {
            compareChain(chain, TRAD_COLORS.tupi, 3);
          });
          gCompare = keep;
          var hvP = starPoint("Alnilam") || starPoint("Betelgeuse");
          drawName(hvP, TUPI[0][0], TRAD_COLORS.tupi, 34, 14);
          var aldP = starPoint("Aldebaran");
          if (aldP) drawTupiArt({ x: aldP.x - 34, y: aldP.y - 30 },0);
        } else if (TUPI[ti]) {
          /* Signo da estação: mês do meio do período -> centroide. */
          var midMonth = TUPI[ti][1] % 12;
          var c = state.signPts[midMonth];
          if (c) compareGlyph(c, "❧", TRAD_COLORS.tupi, -30, true);
          gCompare = keep;
          if (c) {
            drawName(c, TUPI[ti][0], TRAD_COLORS.tupi, -48, 13);
            /* Selo sazonal honesto, mas desenho inteiro na cor. */
            drawTupiArt(c,ti);
          }
        } else gCompare = keep;
      } else if (parts[1] === "mesopotamia") {
        var mi = MESO_ITEMS.filter(function (x) {
          return x[0] === parts[2];
        })[0];
        if (!mi) return;
        if (mi[0] === "caminhos") drawThreePaths(gItems);
        else (mi[3] || []).forEach(function (chain) {
          gCompare = gItems;
          compareChain(chain, TRAD_COLORS.mesopotamia, 3);
          gCompare = keep;
        });
        var mesoAnchor = mi[3] && mi[3][0] && mi[3][0][0]
          ? starPoint(mi[3][0][0]) : bodyPoint("Lua");
        drawName(mesoAnchor, mi[1], TRAD_COLORS.mesopotamia, -30, 13);
        if (mesoAnchor) schematicArt(
          { x: mesoAnchor.x + 42, y: mesoAnchor.y + 32 },
          "zigurate", TRAD_COLORS.mesopotamia, 48, true);
      } else if (parts[1] === "egito") {
        drawDecans(gItems, +parts[2]);
        var decP = decanPoint(+parts[2]);
        drawName(decP, DECANS[+parts[2]],
          TRAD_COLORS.egito, -30, 13);
        if (decP) schematicArt({ x: decP.x, y: decP.y + 36 },
          "piramide", TRAD_COLORS.egito, 46, true);
      } else if (parts[1] === "lugar") {
        var place = PLACES.filter(function (x) {
          return x[0] === parts[2];
        })[0];
        if (place) drawPlace(gItems, place, true);
      }
    });
  }

  function drawSvg() {
    pruneOldClock();
    if (!ensureSvg()) return;
    gFios.replaceChildren();
    gArt.replaceChildren(); gArt.style.display=(state.arte||[...state.selected].some(function(x){return x.indexOf("item:tupi:")===0;}))?"":"none"; gNames.replaceChildren();
    gGlyph.replaceChildren();
    gLink.replaceChildren(); gHi.replaceChildren();
    state.signPts = CHAINS.map(function (chain) {
      var pts = chain.map(starPoint).filter(Boolean);
      if (!pts.length) return null;
      return {
        x: pts.reduce(function (s, p) { return s + p.x; }, 0) / pts.length,
        y: pts.reduce(function (s, p) { return s + p.y; }, 0) / pts.length,
        spread: Math.max.apply(null, pts.map(function (p) {
          return Math.hypot(p.x - pts[0].x, p.y - pts[0].y);
        }).concat([24])),
        pts: pts
      };
    });
    drawCompare();
    drawItems();
    {
      /* Fios das 12 zodiacais + complementares, estrela a estrela.
         Todos só com o Asterismo ativado; a cadeia do signo selecionado
         aparece azulzinha mesmo com o toggle desligado, e sai ao
         desselecionar. */
      var fiosTodos = toggleValue("asterismo");
      CHAINS.concat(EXTRA_CHAINS).forEach(function (chain, ci) {
        var signLayerOn = state.compare.has("zodiaco") ||
          state.compare.has("ocidental") || state.compare.has("hindu");
        var selChain = ci < 12 && state.selected.has("sign:" + ci) &&
          !signLayerOn;
        if (!selChain) return; /* Yank: esconder fitinha roxa duplicada */
        var pts = chain.map(starPoint).filter(Boolean);
        if (pts.length < 2) return;
        gFios.appendChild(svgEl("polyline", {
          points: pts.map(function (p) { return p.x + "," + p.y; }).join(" "),
          fill: "none", stroke: selChain ? "#6ecbff" : "#b49bdc",
          "stroke-width": selChain ? 2.4 : 0.7, opacity: selChain ? 1 : 0.85,
          "stroke-linejoin": "round",
          style: "filter:drop-shadow(0 0 2px rgba(180,155,220,.8))"
        }));
      });
    }
    /* Camada Desenho dos signos (Yank 17:36): com Arte ligada, o
       desenho aparece discreto; signo selecionado ou tradição
       Ocidental/Hindu ativa força o desenho INTEIRO na cor da
       seleção/tradição — preenchido e contornado luminoso seguindo
       a arte, não só a voltinha amarela/laranja. Hindu + Ocidental
       sobrepostos desenham os dois: laranja por baixo mais grosso,
       azul por cima. */
    state.signPts.forEach(function (c, i) {
      if (!c) return;
      var sel = state.selected.has("sign:" + i);
      var hindu = state.compare.has("hindu");
      var ocidental = state.compare.has("ocidental");
      var zodiaco = state.compare.has("zodiaco");
      if (!state.arte) return; /* Yank: arte só na aba Arte */
      var s = Math.max(38, Math.min(120, c.spread * 1.5));
      var transform = "translate(" + c.x + " " + c.y + ") scale(" +
        (s / 100) + ") translate(-50 -50)";
      if (hindu || ocidental || zodiaco) {
        /* Desenho inteiro na cor de cada camada ativa, sobreposto
           sem um apagar o outro (grosso embaixo, fino em cima). */
        var layersOn = [];
        if (hindu) layersOn.push(TRAD_COLORS.hindu);
        if (zodiaco) layersOn.push(TRAD_COLORS.zodiaco);
        if (ocidental) layersOn.push(TRAD_COLORS.ocidental);
        layersOn.forEach(function (col, li) {
          var path = glowPath(gArt, ART[i], transform, col,
            li === layersOn.length - 1 ? 2.6 : 4.4);
          path.style.cursor = "pointer";
          path.addEventListener("click", function () {
            toggleSelect("sign:" + i);
          });
        });
      } else if (sel) {
        glowPath(gArt, ART[i], transform, "#6ecbff", 3.2)
          .addEventListener("click", function () {
            toggleSelect("sign:" + i);
          });
      } else {
        var path = svgEl("path", {
          d: ART[i], fill: "#e3adff", "fill-opacity": .12,
          stroke: "#e3adff",
          "stroke-width": 2.2, "stroke-linecap": "round",
          "stroke-linejoin": "round", opacity: 0.55,
          transform: transform,
          style: "pointer-events:stroke;cursor:pointer;" +
            "filter:drop-shadow(0 0 3px #e3adff)"
        });
        path.addEventListener("click", function () {
          toggleSelect("sign:" + i);
        });
        gArt.appendChild(path);
      }
    });
    /* Camada Símbolos dos signos/corpos: só com Símbolos ligado. */
    if (state.glifos) {
      state.signPts.forEach(function (c, i) {
        if (!c) return;
        var t = svgEl("text", {
          x: c.x, y: c.y + 30, "text-anchor": "middle", "font-size": 20,
          fill: state.selected.has("sign:" + i) ? "#6ecbff" : "#f2d8ff",
          style: "font-family:Georgia,serif;filter:drop-shadow(0 0 4px rgba(196,161,240,.95))"
        });
        t.textContent = SIGN_GLYPH[i];
        gGlyph.appendChild(t);
      });
      state.bodies.forEach(function (b) {
        var p = bodyPoint(b.name);
        if (!p) return;
        var t = svgEl("text", {
          x: p.x + 11, y: p.y - 9, "font-size": 17,
          fill: state.selected.has(b.id) ? "#6ecbff" : "#ffe9b8",
          style: "font-family:Georgia,serif;filter:drop-shadow(0 0 4px rgba(255,205,110,.95))"
        });
        t.textContent = b.glyph;
        gGlyph.appendChild(t);
      });
    }
    /* Camada Nomes dos signos/corpos: só com Nomes ligado. Quando uma
       tradição já nomeia os signos (Ocidental/Hindu), não duplica. */
    if (state.nomes) {
      if (!state.compare.has("zodiaco") && !state.compare.has("ocidental") && !state.compare.has("hindu"))
        state.signPts.forEach(function (c, i) {
          drawName(c, SIGNS[i],
            state.selected.has("sign:" + i) ? "#6ecbff" : "#f2d8ff", -34, 13);
        });
      state.bodies.forEach(function (b) {
        drawName(bodyPoint(b.name), b.name,
          state.selected.has(b.id) ? "#6ecbff" : "#ffe9b8", 24, 12);
      });
    }
    if (state.searchGlow) {
      /* Brilhinho da busca: linha ligando + estrelas em destaque, na cor
         do recorte (azul asterismo, dourado Órion, verde Tupi). */
      var glow = state.searchGlow, seen = {};
      glow.chains.forEach(function (chain) {
        var cps = chain.map(function (name) {
          var p = starPoint(name);
          if (p && !seen[name]) { seen[name] = p; }
          return p;
        }).filter(Boolean);
        if (cps.length > 1) {
          gHi.appendChild(svgEl("polyline", {
            points: cps.map(function (p) { return p.x + "," + p.y; }).join(" "),
            fill: "none", stroke: "rgba(255,255,255,.85)", "stroke-width": 7.5,
            "stroke-linejoin": "round", "stroke-linecap": "round"
          }));
          gHi.appendChild(svgEl("polyline", {
            points: cps.map(function (p) { return p.x + "," + p.y; }).join(" "),
            fill: "none", stroke: glow.color, "stroke-width": 4.2,
            "stroke-linejoin": "round", "stroke-linecap": "round",
            style: "filter:drop-shadow(0 0 5px " + glow.color + ")"
          }));
        }
      });
      /* Estrelas do recorte: pontinho luminoso na cor, sem anel —
         quem contorna é o fio do asterismo acima. */
      /* Sem bolinha nas estrelas: só o fio contornando a forma. */
    }
    var pts = selectedPoints();
    var layerAllOn = state.compare.has("zodiaco") ||
      state.compare.has("ocidental") || state.compare.has("hindu");
    for (var i = 0; !layerAllOn && i + 1 < pts.length; i++) {
      /* Halo escuro por baixo + fio claro por cima: a ligação continua
         visível sobre a grade verde e sobre as constelações. */
      gLink.appendChild(svgEl("line", {
        x1: pts[i].x, y1: pts[i].y, x2: pts[i + 1].x, y2: pts[i + 1].y,
        stroke: "rgba(20,10,40,.75)", "stroke-width": 5.5,
        "stroke-linecap": "round"
      }));
      gLink.appendChild(svgEl("line", {
        x1: pts[i].x, y1: pts[i].y, x2: pts[i + 1].x, y2: pts[i + 1].y,
        stroke: "#6ecbff", "stroke-width": 2.6, "stroke-dasharray": "8 4",
        "stroke-linecap": "round", opacity: 1,
        style: "filter:drop-shadow(0 0 4px rgba(110,203,255,1))"
      }));
    }
    pts.forEach(function (p) {
      if (p.id.indexOf("sign:") === 0) {
        /* Signo selecionado sozinho: fios contornados aqui. Com a
           camada inteira ativa, a forma já vem na cor da camada
           (drawCompare/gArt) — sem duplicar azul nem bolinha. */
        if (layerAllOn) return;
        var c = state.signPts[+p.id.slice(5)];
        if (c) glowChain(gHi, c.pts, "#6ecbff", 2.6);
        return;
      }
      /* Corpo/ascendente sem desenho próprio: marcador discreto +
         símbolo inteiro na cor da seleção, contornado luminoso. */
      var body = state.bodies.filter(function (b) {
        return b.id === p.id;
      })[0];
      if (body) {
        var gt = svgEl("text", {
          x: p.x + 11, y: p.y - 9, "font-size": 19, fill: "#6ecbff",
          stroke: "#6ecbff", "stroke-width": 1.1,
          style: "paint-order:stroke;font-family:Georgia,serif;" +
            "filter:drop-shadow(0 0 9px rgba(110,203,255,1))"
        });
        gt.textContent = body.glyph;
        gHi.appendChild(gt);
      }
    });
  }

  /* ---------- Painel ---------- */
  var panel, infoBox, interpBox, infoBoxLunar, interpBoxLunar;
  /* [chave, rótulo curto que cabe no painel, controle nativo, nome completo] */
  var TOGGLES = [
    ["ecliptica", "Eclíptica", "rbSigns",
     "Eclíptica (círculo entre os signos, sem o relógio antigo)"],
    /* Três camadas separadas (Yank 17:25): nome, símbolo e desenho,
       cada uma liga/desliga sozinha, em todas as tradições. */
    ["nomes", "Nomes", null,
     "Nomes (skin/rótulo de cada signo, item e tradição no mapa)"],
    ["glifos", "Símbolos", null,
     "Símbolos/glifos (♈ ♄ 龍 ☥ ▲ e os demais, sem o nome)"],
    ["arte", "Arte do bicho", null,
     "Desenho/arte do bicho (esquemático onde ainda não há arte final)"],
    ["asterismo", "Asterismo", "zLines", "Asterismo (fios entre as estrelas)"],
    ["casas", "Casas iguais", "rbHouses", "Casas iguais a partir do ascendente"],
    ["aspectos", "Aspectos", "rbAspects", "Aspectos entre planetas"]
  ];
  function setNative(id, on) {
    var el = $(id);
    if (el && el.checked !== on) {
      el.checked = on;
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
  function toggleValue(key) {
    var t = TOGGLES.filter(function (x) { return x[0] === key; })[0];
    if (t[2]) { var el = $(t[2]); return !!(el && el.checked); }
    return !!state[key];
  }
  function setToggle(key, on) {
    var t = TOGGLES.filter(function (x) { return x[0] === key; })[0];
    if (t[2]) setNative(t[2], on); else state[key] = on;
    refresh();
  }
  function toggleSelect(id) {
    var on = !state.selected.has(id);
    if (!on) state.selected.delete(id);
    else {
      state.selected.add(id);
      if (id === "axis:ASC") setNative("rbSigns", true);
    }
    refresh();
    consultOnToggle("select", id, on);
  }

  function toggleItem(id) {
    var on = !state.items.has(id);
    if (!on) state.items.delete(id);
    else state.items.add(id);
    refresh();
    consultOnToggle("item", id, on);
  }
  function itemButton(id, label) {
    var on = state.items.has(id);
    var b = document.createElement("button");
    b.type = "button";
    b.className = "zp-info zp-item" + (on ? " zp-sel" : "");
    b.dataset.zpItem = id;
    b.setAttribute("aria-pressed", String(on));
    b.textContent = (on ? "✓ " : "") + label;
    b.title = "Selecionar só este item e deixar ele lá; voltar e somar " +
      "outro de outra tradição não apaga este. Clique de novo para tirar.";
    b.onclick = function () { toggleItem(id); };
    return b;
  }

  /* Física da comparação + sanfona: selecionar/desselecionar (azul)
     é gesto separado de abrir/fechar (barrinha ▸/▾). Selecionar abre
     a camada para mostrar as opções; abrir sozinho NÃO seleciona;
     fechar NÃO desseleciona o que está no céu; desselecionar não
     fecha a camada. Chinês sincroniza a seleção Mapas <-> Lunar. */
  function layerKeys(trad) {
    if (trad === "zodiaco") return ["zodiaco"];
    if (trad === "maia") return ["lunar:maia"];
    if (trad === "chines") return ["chines", "lunar:chines"];
    return [trad];
  }
  function toggleLayerOpen(key) {
    if (state.openLayers.has(key)) state.openLayers.delete(key);
    else state.openLayers.add(key);
    syncPanel(); /* só recolhe/mostra opções: céu intocado */
  }
  /* Camada inteira (Yank 17:38): clicar no nome seleciona TUDO
     daquela camada no céu; clicar de novo desliga tudo dela. A
     seta ▸/▾ só abre/fecha as opções, sem selecionar — item
     específico é abrindo e escolhendo um. Vale para todas:
     Zodíaco/Ocidental/Hindu (12 signos), Chinês (12 animais),
     Tupi (12 períodos), Mesopotâmia (itens MUL.APIN), Egito
     (36 decanos), Lugares (todos os pontos); Maia é a engrenagem
     de ciclos inteira (não tem item individual de céu). */
  function layerAllIds(trad) {
    var sel = [], items = [], i;
    if (trad === "zodiaco" || trad === "ocidental" || trad === "hindu")
      for (i = 0; i < 12; i++) sel.push("sign:" + i);
    else if (trad === "chines")
      CHINESE_ANIMALS.forEach(function (a) {
        items.push("item:chines:" + normText(a[0]));
      });
    else if (trad === "tupi")
      TUPI.forEach(function (t, ti) { items.push("item:tupi:" + ti); });
    else if (trad === "mesopotamia")
      MESO_ITEMS.forEach(function (m) {
        items.push("item:mesopotamia:" + m[0]);
      });
    else if (trad === "egito")
      for (i = 0; i < 36; i++) items.push("item:egito:" + i);
    else if (trad === "lugares")
      PLACES.forEach(function (pl) { items.push("item:lugar:" + pl[0]); });
    return { sel: sel, items: items };
  }
  function toggleTradition(trad) {
    var on = !state.compare.has(trad);
    var all = layerAllIds(trad);
    if (!on) {
      state.compare.delete(trad);
      /* Signos são compartilhados Zodíaco/Ocidental/Hindu: só
         desseleciona se nenhuma outra camada de signos ficar. */
      var signLayerLeft = ["zodiaco", "ocidental", "hindu"].some(
        function (t) { return state.compare.has(t); });
      if (!signLayerLeft)
        all.sel.forEach(function (id) { state.selected.delete(id); });
      all.items.forEach(function (id) { state.items.delete(id); });
    } else {
      state.compare.add(trad);
      state.trad = trad;
      all.sel.forEach(function (id) { state.selected.add(id); });
      all.items.forEach(function (id) { state.items.add(id); });
      layerKeys(trad).forEach(function (k) { state.openLayers.add(k); });
    }
    refresh();
    consultOnToggle("trad", trad, on);
  }

  function infoButton(id, label) {
    var on = state.selected.has(id);
    var b = document.createElement("button");
    b.type = "button";
    b.className = "zp-info zp-item" + (on ? " zp-sel" : "");
    b.dataset.zpItem = id;
    b.setAttribute("aria-pressed", String(on));
    b.textContent = (on ? "✓ " : "") + label;
    b.onclick = function () { toggleSelect(id); };
    return b;
  }
  function note(text) {
    var p = document.createElement("p");
    p.className = "zp-note"; p.textContent = text;
    return p;
  }

  function mod(x, n) { return ((x % n) + n) % n; }
  /* Mesma conta do painel Lunar existente (rcExtras, GMT 584283):
     d=0 -> 4 Ajaw 8 Kumk’u. Haab’: 348 = 17*20+8. */
  function mayaInfo(date) {
    var jdn = Math.floor(date.getTime() / 86400000 + 2440587.5 + 0.5);
    var d = jdn - 584283;
    var haab = mod(d + 348, 365);
    var round = mod(d, 18980);
    var lc = null;
    if (d >= 0) {
      var units = [144000, 7200, 360, 20, 1], rest = d, parts = [];
      units.forEach(function (u) {
        parts.push(Math.floor(rest / u)); rest %= u;
      });
      lc = parts.join(".");
    }
    return {
      d: d, jdn: jdn,
      number: mod(d + 3, 13) + 1,
      dayIndex: mod(d + 19, 20),
      tzolkinPos: mod(d + 159, 260) + 1,
      haabDay: haab % 20,
      haabMonth: Math.floor(haab / 20),
      haabPos: haab + 1,
      roundPos: round + 1,
      roundLeft: 18980 - round,
      longCount: lc
    };
  }
  function nextSeason(date) {
    var A = window.Astronomy;
    if (!A || !A.Seasons) return null;
    var names = [["mar_equinox", "Equinócio de março"],
      ["jun_solstice", "Solstício de junho"],
      ["sep_equinox", "Equinócio de setembro"],
      ["dec_solstice", "Solstício de dezembro"]];
    var found = null;
    [date.getFullYear(), date.getFullYear() + 1].forEach(function (y) {
      try {
        var s = A.Seasons(y);
        names.forEach(function (n) {
          var when = s[n[0]] && s[n[0]].date;
          if (when && when > date && (!found || when < found.when))
            found = { name: n[1], when: when };
        });
      } catch (e) { /* ano fora do alcance do motor */ }
    });
    return found;
  }
  function bodyById(id) {
    return state.bodies.filter(function (b) { return b.id === id; })[0];
  }
  function bodyLabel(b) {
    var i = Math.floor(b.lon / 30);
    return b.glyph + " " + b.name + " em " + SIGNS[i] + " " +
      fmt(b.lon % 30) + "°" + (b.house ? " · Casa " + b.house : "");
  }

  /* Ano Novo Chinês (fronteira lunissolar): antes dele vale o ano
     anterior. Ex.: 01/01/2027 ainda é Cavalo de Fogo (2026), não
     Cabra — a Cabra só entra em 06/02/2027. Tabela de datas
     conhecidas; fora dela, aproximação pelo ano civil rotulada. */
  var CNY = { 2020: "01-25", 2021: "02-12", 2022: "02-01", 2023: "01-22",
    2024: "02-10", 2025: "01-29", 2026: "02-17", 2027: "02-06",
    2028: "01-26", 2029: "02-13", 2030: "02-03", 2031: "01-23",
    2032: "02-11", 2033: "01-31", 2034: "02-19", 2035: "02-08",
    2036: "01-28" };
  function chineseYear(date) {
    var y = date.getFullYear(), cny = CNY[y];
    if (!cny) return { year: y, approx: true, cny: null };
    var md = ("0" + (date.getMonth() + 1)).slice(-2) + "-" +
      ("0" + date.getDate()).slice(-2);
    return { year: md < cny ? y - 1 : y, approx: false,
      cny: cny.split("-").reverse().join("/") + "/" + y };
  }

  function renderInfoInto(infoBox, trad, date) {
    if (!infoBox) return;
    infoBox.replaceChildren();
    if (trad === "ocidental") {
      if (!state.bodies.length) {
        infoBox.appendChild(note("Motor astronômico indisponível nesta data."));
        return;
      }
      if (state.asc !== null) {
        var ai = Math.floor(norm(state.asc) / 30);
        infoBox.appendChild(infoButton("axis:ASC",
          "Ascendente em " + SIGNS[ai] + " " + fmt(norm(state.asc) % 30) + "°"));
      }
      state.bodies.forEach(function (b) {
        var i = Math.floor(b.lon / 30);
        infoBox.appendChild(infoButton(b.id,
          b.glyph + " " + b.name + " em " + SIGNS[i] + " " + fmt(b.lon % 30) + "°" +
          (b.house ? " · Casa " + b.house : "")));
      });
      var grid = document.createElement("div");
      grid.className = "zp-signs";
      SIGNS.forEach(function (name, i) {
        grid.appendChild(infoButton("sign:" + i, SIGN_GLYPH[i] + " " + name));
      });
      infoBox.appendChild(grid);
      infoBox.appendChild(note("Clique para acender no mapa; clique em vários " +
        "para ver a ligação entre eles."));
    } else if (trad === "hindu") {
      var ayan = 24.2 + (date.getFullYear() - 2025) * 0.01397;
      infoBox.appendChild(note("Zodíaco sideral (védico), amarrado nas " +
        "constelações. Ayanamsa de Lahiri aproximado: " + fmt(ayan) + "°."));
      state.bodies.forEach(function (b) {
        var sid = norm(b.lon - ayan), i = Math.floor(sid / 30);
        infoBox.appendChild(infoButton(b.id,
          b.glyph + " " + b.name + " em " + SIGNS[i] + " " + fmt(sid % 30) +
          "° (sideral)"));
      });
      infoBox.appendChild(note("Compare com a aba Ocidental: a diferença é o " +
        "desencontro entre signo tropical e constelação. Nakshatras e dashas: fila."));
    } else if (trad === "chines") {
      var animals = CHINESE_ANIMALS.map(function (a) { return a[0]; });
      var elements = ["Madeira", "Fogo", "Terra", "Metal", "Água"];
      var cy = chineseYear(date), y = cy.year;
      infoBox.appendChild(note("Horóscopo chinês — ano chinês de " + y + ": " +
        animals[((y - 4) % 12 + 12) % 12] + " de " +
        elements[Math.floor((((y - 4) % 10) + 10) % 10 / 2)] + "."));
      infoBox.appendChild(note(cy.approx
        ? "Fora da tabela de Anos Novos Chineses: aproximação pelo ano civil. Pilares de mês, dia e hora (Ba Zi): fila."
        : "Fronteira lunissolar respeitada: o ano chinês vira no Ano Novo Chinês (" + cy.cny + "), não em 1º de janeiro. Pilares de mês, dia e hora (Ba Zi): fila."));
      infoBox.appendChild(note("Calendário lunissolar: parte lunar (meses " +
        "pela Lua, Ano Novo Chinês) e parte solar (termos solares/jieqi, " +
        "solstícios e equinócios). Por isso o Chinês mora em Mapas Astrais " +
        "e também no Lunar, linkado: é o mesmo estado, selecionar num " +
        "lugar acende azulzinho no outro, sem duplicar controle."));
      infoBox.appendChild(note("Fundo da camada: só o dragão chinês, " +
        "opaco/discreto. A juba em chamas lembra o dragão tibetano " +
        "como referência visual vizinha — parentesco de desenho, " +
        "sem misturar tradições nem calendários."));
      infoBox.appendChild(note("Subpasta dos 12 animais: selecione só " +
        "um (ex.: o Dragão) e deixe ele lá; voltar e somar um item Tupi " +
        "ou do Zodíaco não apaga este. O selo do animal fica em volta " +
        "da Lua, parte lunar do ciclo."));
      var animalGrid = document.createElement("div");
      animalGrid.className = "zp-signs";
      CHINESE_ANIMALS.forEach(function (a) {
        var cur = a[0] === animals[((y - 4) % 12 + 12) % 12];
        animalGrid.appendChild(itemButton(
          "item:chines:" + normText(a[0]),
          a[1] + " " + a[0] + (cur ? " · ano atual" : "")));
      });
      infoBox.appendChild(animalGrid);
      ["body:Sun", "body:Moon"].forEach(function (id) {
        var b = bodyById(id);
        if (b) infoBox.appendChild(infoButton(b.id, bodyLabel(b)));
      });
    } else if (trad === "tupi") {
      infoBox.appendChild(note("Constelações Tupi-Guarani — reconstrução " +
        "moderna a partir de Germano Afonso. ★ = âncora sazonal documentada; " +
        "os demais são encaixe calculado. Não é zodíaco tupi histórico."));
      var md = (date.getMonth() + 1) * 100 + date.getDate();
      TUPI.forEach(function (t, i) {
        var next = TUPI[(i + 1) % 12];
        var start = t[1] * 100 + t[2], end = next[1] * 100 + next[2];
        var current = start < end ? (md >= start && md < end)
          : (md >= start || md < end);
        var btn = itemButton("item:tupi:" + i,
          (t[3] ? "★ " : "· ") + t[0] + " — " + t[2] + "/" + t[1] +
          " a " + (next[2] - 1) + "/" + next[1] +
          (current ? "  ← período atual" : ""));
        infoBox.appendChild(btn);
      });
      infoBox.appendChild(note("Subpasta das constelações: selecione só " +
        "uma e deixe ela lá, somando com itens de outras tradições sem " +
        "apagar. Homem Velho acende as linhas conferidas; as demais " +
        "ganham selo verde na estação do período até o desenho de cada " +
        "constelação sair da fila."));
    } else if (trad === "mesopotamia") {
      infoBox.appendChild(note("Mesopotâmia · Enki/Ea — o céu era maior " +
        "que o zodíaco: três caminhos dividiam a abóbada, Enlil ao norte " +
        "(declinação acima de +17°), Anu na faixa do Equador (±17°) e " +
        "Ea, o Enki, ao sul (abaixo de −17°). Os catálogos Three Stars " +
        "Each e MUL.APIN listam dezenas de estrelas e constelações fora " +
        "dos 12 signos; o zodíaco de 12 veio depois, dessa tradição."));
      infoBox.appendChild(note("Enki, depois Ea, era o deus das águas " +
        "doces subterrâneas (Abzu), da sabedoria e dos ofícios, com culto " +
        "em Eridu e depois Babilônia e Assíria. Não é deus egípcio: no " +
        "Egito, águas e sabedoria eram Nun, Ptah e Thoth."));
      MESO_ITEMS.forEach(function (item) {
        infoBox.appendChild(itemButton("item:mesopotamia:" + item[0],
          "𒀭 " + item[1] + " — " + item[2]));
      });
      infoBox.appendChild(note("Selecione um item e deixe ele lá; somar " +
        "outra tradição não apaga. Só desenha estrela que existir no " +
        "céu desenhado."));
    } else if (trad === "egito") {
      infoBox.appendChild(note("Egito · 36 decanos — grupos de estrelas " +
        "que marcavam os 36 períodos de 10 dias do ano civil e as horas " +
        "da noite, nas tabelas diagonais pintadas em tampas de sarcófago " +
        "(c. 2100 a.C.) e nos tetos astronômicos. Sirius era Sopdet, " +
        "cujo nascimento helíaco anunciava a cheia do Nilo."));
      infoBox.appendChild(note("Honesto: qual estrela exata é cada decano " +
        "é proposta de estudiosos, não fato fechado. Por isso o anel no " +
        "mapa é esquemático — 36 marcas de 10° sobre a eclíptica — sem " +
        "constelação inventada. Em Dendera (c. 50 a.C.) decanos e signos " +
        "já aparecem juntos."));
      var decGrid = document.createElement("div");
      decGrid.className = "zp-signs";
      for (var dn = 0; dn < 36; dn++) {
        decGrid.appendChild(itemButton("item:egito:" + dn,
          "☥ " + DECANS[dn] + " · decano " + (dn + 1)));
      }
      infoBox.appendChild(decGrid);
    } else if (trad === "lugares") {
      infoBox.appendChild(note("Lugares de observação do céu — pontos " +
        "reais na projeção do Atlas, cada cultura na sua cor. Selecione " +
        "um para brilhar forte; selecionar a aba mostra todos. " +
        "Alinhamentos são os documentados/propostos na literatura, " +
        "rotulados como tal."));
      PLACES.forEach(function (place) {
        infoBox.appendChild(itemButton("item:lugar:" + place[0],
          place[6] + " " + place[1] + " — " + place[2]));
      });
    } else {
      /* Maia · Tzolk'in: engrenagem de ciclos ao lado do céu, sem bicho
         em constelação e sem texto novo no mapa. */
      var my = mayaInfo(date);
      var big = document.createElement("p");
      big.className = "zp-big";
      big.textContent = my.number + " " + MAYA_DAYS[my.dayIndex] + " · " +
        my.haabDay + " " + MAYA_MONTHS[my.haabMonth];
      infoBox.appendChild(big);
      var arch = MAYA_ARCH[my.dayIndex];
      var card = document.createElement("div");
      card.className = "zp-arch";
      var glyphRow = document.createElement("div");
      glyphRow.className = "zp-glyphrow";
      glyphRow.appendChild(vigesimal(my.number));
      var archTitle = document.createElement("div");
      var archName = document.createElement("p");
      archName.className = "zp-archname";
      archName.textContent = my.number + " " + MAYA_DAYS[my.dayIndex] +
        " — " + arch[0];
      var archSub = document.createElement("p");
      archSub.className = "zp-note";
      archSub.textContent = "Glifo do número em pontos e barras " +
        "(ponto = 1, barra = 5), como os maias contavam. Pesquise outra " +
        "data na Máquina do Tempo e o animal do dia muda junto.";
      archTitle.append(archName, archSub);
      glyphRow.appendChild(archTitle);
      card.appendChild(glyphRow);
      var luz = document.createElement("p");
      luz.className = "zp-luz";
      luz.textContent = "☀ Lado luz — " + arch[1];
      var sombra = document.createElement("p");
      sombra.className = "zp-sombra";
      sombra.textContent = "☾ Lado sombra — " + arch[2];
      card.append(luz, sombra);
      card.appendChild(note("Frases próprias, reinterpretadas das " +
        "características tradicionais dos 20 nahuais na linguagem do " +
        "Protocolo Violeta. Leitura tradicional simbólica, não fato nem " +
        "previsão: luz e sombra são o mesmo arquétipo em dois sentidos."));
      infoBox.appendChild(card);
      infoBox.appendChild(note("Tzolk’in: 13 números × 20 nomes = 260 dias " +
        "(hoje é o dia " + my.tzolkinPos + " de 260). Haab’: ano civil de " +
        "365 dias (dia " + my.haabPos + " de 365" +
        (my.haabMonth === 18 ? ", nos 5 dias Wayeb’" : "") + "). " +
        "Mesma contagem GMT 584283 do painel Lunar do Atlas" +
        (my.longCount ? "; Conta Longa " + my.longCount : "") + "."));
      var gridDays = document.createElement("div");
      gridDays.className = "zp-days";
      MAYA_DAYS.forEach(function (name, i) {
        var s = document.createElement("span");
        s.textContent = name;
        if (i === my.dayIndex) s.className = "zp-current";
        gridDays.appendChild(s);
      });
      infoBox.appendChild(gridDays);
      var season = nextSeason(date);
      var sun = bodyById("body:Sun");
      infoBox.appendChild(note("Sol e estações entram pelo Haab’ e pelo Sol " +
        "de verdade: o Haab’ não tem bissexto e desliza ~1 dia a cada 4 anos " +
        "contra as estações." + (season
          ? " Próximo marco: " + season.name.toLowerCase() + " em " +
            season.when.toLocaleDateString("pt-BR") + "."
          : "")));
      if (sun) infoBox.appendChild(infoButton(sun.id, bodyLabel(sun)));
      var moon = bodyById("body:Moon");
      if (moon) {
        var moonText = bodyLabel(moon);
        try {
          var phase = window.Astronomy.MoonPhase(date);
          var illum = window.Astronomy.Illumination("Moon", date);
          moonText += " · " + ["Nova", "Crescente", "Quarto crescente",
            "Gibosa crescente", "Cheia", "Gibosa minguante",
            "Quarto minguante", "Minguante"][
            Math.floor((phase + 22.5) / 45) % 8] + ", " +
            Math.round(illum.phase_fraction * 100) + "% iluminada, idade ~" +
            fmt(phase / 360 * 29.53) + " dias";
        } catch (e) { /* fase indisponível nesta data */ }
        infoBox.appendChild(infoButton(moon.id, moonText));
      }
      infoBox.appendChild(note("Lua: 46 Tzolk’ins ≈ 405 lunações " +
        "(11.960 dias) — a fase volta quase no mesmo dia Tzolk’in."));
      [["body:Venus", "Vênus: ciclo sinódico de ~584 dias, tabelado no " +
          "Códice de Dresden; 5 ciclos ≈ 8 anos."],
       ["body:Mars", "Marte: ciclo sinódico de ~780 dias = 3 Tzolk’ins; " +
          "oposição quando a elongação chega perto de 180°."]]
        .forEach(function (item) {
          var b = bodyById(item[0]);
          if (!b) return;
          var label = bodyLabel(b);
          try {
            var el = window.Astronomy.Elongation(
              item[0].slice(5), date);
            label += " · elongação " + fmt(el.elongation) + "° (" +
              (el.visibility === "morning" ? "estrela da manhã"
                : el.visibility === "evening" ? "estrela da tarde"
                : el.visibility) + ")";
          } catch (e) { /* elongação indisponível nesta data */ }
          infoBox.appendChild(infoButton(b.id, label));
          infoBox.appendChild(note(item[1]));
        });
      var repeat = new Date(date.getTime() + my.roundLeft * 86400000);
      infoBox.appendChild(note("Calendar Round: Tzolk’in + Haab’ só repetem " +
        "a mesma combinação a cada 18.980 dias (52 anos Haab’). Hoje é o " +
        "dia " + my.roundPos + " de 18.980; esta combinação volta em ~" +
        repeat.getFullYear() + ". Clique em Sol, Lua, Vênus ou Marte para " +
        "acender no mapa e ver a ligação entre eles."));
    }
  }

  function renderInterp() {
    if (!interpBox && !interpBoxLunar) return;
    var lines = [];
    state.selected.forEach(function (id) {
      if (id === "axis:ASC" && state.asc !== null) {
        var ai = Math.floor(norm(state.asc) / 30);
        lines.push("Ascendente em " + SIGNS[ai] + ": leitura tradicional — " +
          THEMES[ai] + ".");
      } else if (id.indexOf("sign:") === 0) {
        var i = +id.slice(5);
        lines.push(SIGN_GLYPH[i] + " " + SIGNS[i] + ": leitura tradicional — " +
          THEMES[i] + ".");
      } else {
        var b = state.bodies.filter(function (x) { return x.id === id; })[0];
        if (b) {
          var si = Math.floor(b.lon / 30);
          lines.push(b.glyph + " " + b.name + " em " + SIGNS[si] +
            (b.house ? ", casa " + b.house : "") +
            ": leitura tradicional — " + THEMES[si] + ".");
        }
      }
    });
    state.items.forEach(function (id) {
      var parts = id.split(":");
      if (parts[1] === "chines") {
        var a = CHINESE_ANIMALS.filter(function (x) {
          return normText(x[0]) === parts[2];
        })[0];
        if (a) lines.push(a[1] + " " + a[0] + " (Chinês) selecionado — " +
          "fica lá ao somar itens de outras tradições.");
      } else if (parts[1] === "tupi" && TUPI[+parts[2]]) {
        lines.push("❧ " + TUPI[+parts[2]][0] + " (Tupi-Guarani) " +
          "selecionada — fica lá ao somar itens de outras tradições.");
      } else if (parts[1] === "mesopotamia") {
        var mi = MESO_ITEMS.filter(function (x) {
          return x[0] === parts[2];
        })[0];
        if (mi) lines.push("𒀭 " + mi[1] + " (Mesopotâmia) — " + mi[2] + ".");
      } else if (parts[1] === "egito") {
        lines.push("☥ Decano " + (+parts[2] + 1) + " de 36 (Egito) — " +
          "anel esquemático de 10°; estrela exata é proposta, não fato.");
      } else if (parts[1] === "lugar") {
        var pl = PLACES.filter(function (x) { return x[0] === parts[2]; })[0];
        if (pl) lines.push(pl[6] + " " + pl[1] + " — " + pl[2] +
          " (" + fmt(pl[3]) + "°, " + fmt(pl[4]) + "°).");
      }
    });
    if (state.searchGlow)
      lines.push("✦ " + state.searchGlow.label + " aceso pela busca — " +
        state.searchGlow.type + ".");
    var text = lines.length
      ? lines.join("\n") + "\nLeitura tradicional simbólica, não previsão factual."
      : "";
    if (interpBox) interpBox.textContent = text;
    if (interpBoxLunar) interpBoxLunar.textContent = text;
  }

  /* ---------- Cartão de consulta (Yank 17:31) ----------
     Na barrinha de consulta: ao buscar, cada resultado já mostra a
     fotinha/desenho esquemático próprio; ao selecionar (busca, item,
     signo/corpo ou tradição), abre o cartão com desenho, nome,
     símbolo, características curtas (luz/sombra quando cabe) e onde
     está no céu — localização honesta, sem posição inventada e sem
     copiar texto/imagem de terceiros. Desclicar fecha o cartão. */
  var MAYA_ART = [
    "M10 70 Q30 58 58 60 L86 52 L94 62 L84 70 Q60 78 34 76 L18 84 M34 76 l-4 10 M62 76 l2 10 M84 58 h.1",
    "M16 34 Q44 20 62 34 Q76 45 62 54 Q50 61 44 50 M14 58 Q40 46 66 56 M20 78 Q48 68 78 76",
    "M24 86 V44 L50 24 L76 44 V86 M40 86 V62 h20 v24 M66 30 a9 9 0 1 0 6 16 a11 11 0 1 1-6-16",
    "M50 88 V52 M50 52 Q30 50 24 28 Q46 30 50 52 Q54 30 76 28 Q70 50 50 52 M38 70 q12 8 24 0",
    "M16 80 C36 72 30 46 52 42 C72 38 78 56 90 44 M90 44 l8-10 M90 44 l12 2 M52 42 q-4-14 8-20",
    "M50 16 a22 20 0 1 1 .1 0 M40 44 h.1 M60 44 h.1 M50 52 v10 M38 78 h24 M44 68 v12 M56 68 v12",
    "M30 88 V52 M30 52 L16 30 M30 52 L44 30 M22 40 L10 34 M38 40 L50 34 M44 66 h34 l10-14 M58 66 l-4 22 M76 66 l6 22",
    "M50 12 L58 40 L88 40 L64 58 L73 88 L50 70 L27 88 L36 58 L12 40 L42 40 Z",
    "M14 36 q12-12 24 0 q12 12 24 0 q12-12 24 0 M14 58 q12-12 24 0 q12 12 24 0 q12-12 24 0 M14 80 q12-12 24 0 q12 12 24 0",
    "M24 62 Q20 40 42 36 L70 34 L86 44 L78 56 L58 56 L56 84 L46 84 L44 62 L34 62 L32 84 L22 84 Z M70 34 l4-14 M78 48 h.1",
    "M38 30 a14 14 0 1 1 .1 0 M24 26 a8 8 0 1 1 .1 0 M52 26 a8 8 0 1 1 .1 0 M38 48 V72 M20 58 Q38 66 62 52 M62 52 q16-4 18-20 M28 88 L38 72 L50 88",
    "M50 90 C34 70 66 58 50 40 C38 27 52 16 62 10 M28 90 h44 M36 74 h28",
    "M50 90 V34 M50 34 Q34 30 30 12 Q48 16 50 34 Q52 16 70 12 Q66 30 50 34 M36 62 h28 M40 90 l-8 0 M60 90 l8 0",
    "M22 66 Q18 42 42 38 L68 36 L86 46 L76 58 L58 56 L56 84 L46 84 L44 60 L32 60 L30 84 L20 84 Z M68 36 l6-14 M76 48 h.1 M22 66 Q8 58 12 42",
    "M50 84 L34 52 Q16 58 12 34 Q32 34 44 44 L50 24 L56 44 Q68 34 88 34 Q84 58 66 52 Z M50 60 v14 M42 88 l8-14 8 14",
    "M50 18 a26 30 0 1 1 .1 0 M38 42 a8 8 0 1 1 .1 0 M62 42 a8 8 0 1 1 .1 0 M44 64 l6 6 6-6 M34 84 l-6 8 M66 84 l6 8",
    "M14 82 Q34 62 50 74 Q66 86 86 66 M14 62 Q34 44 50 54 Q66 64 86 46 M50 20 a10 10 0 1 1 .1 0",
    "M50 10 L78 50 L50 90 L22 50 Z M50 30 L64 50 L50 70 L36 50 Z",
    "M58 14 L34 54 h18 L42 88 L72 42 H52 Z M20 78 q14-8 28 0 M62 84 q12-6 22 0",
    "M50 34 a16 16 0 1 1 .1 0 M50 8 v12 M50 80 v12 M8 50 h12 M80 50 h12 M20 20 l9 9 M71 71 l9 9 M80 20 l-9 9 M29 71 l-9 9"
  ];
  var CHINESE_TRAITS = [
    ["esperto, atento e bom de guardar recursos", "ansiedade e desconfiança quando exagera"],
    ["constante, paciente e trabalhador", "teimosia e lentidão para mudar"],
    ["corajoso, intenso e protetor", "impulsividade e gosto por dominar"],
    ["gentil, diplomático e sensível ao clima", "fuga de conflito e indecisão"],
    ["carismático, enérgico e feito para liderar", "orgulho e excesso de fogo"],
    ["sábio, intuitivo e misterioso", "ciúme e segredo que isola"],
    ["livre, rápido e cheio de movimento", "impaciência e dificuldade de parar"],
    ["criativo, calmo e ligado à arte", "preocupação e dependência de aprovação"],
    ["inventivo, brincalhão e adaptável", "dispersão e deboche sem medida"],
    ["preciso, observador e franco", "crítica dura e vaidade"],
    ["leal, justo e companheiro", "preocupação excessiva e teimosia"],
    ["generoso, prazeroso e de bom coração", "excesso, preguiça e ingenuidade"]
  ];
  var TUPI_TRAITS = [
    "âncora sazonal: o velho no céu, da cabeça nas Plêiades à perna em Rigel",
    "o camarão Potim, dos rios e manguezais da costa",
    "a canoa dos rios amazônicos e do litoral",
    "âncora sazonal: o veado das matas e bordas de campo",
    "o beija-flor Mainamy das flores da mata atlântica e do cerrado",
    "o jabuti das matas e rios da Amazônia; Tembé: Coroa Boreal, Tukano: Cruzeiro do Sul",
    "âncora sazonal: a ema dos campos e do cerrado",
    "a siriema Azim do cerrado e dos campos",
    "o colibri Maino'i das matas floridas",
    "âncora sazonal: a anta das matas e rios do norte",
    "a arapuca, armadilha de caça das aldeias da mata",
    "a queixada da anta das matas, junto do Eixu (Plêiades)"
  ];
  var BODY_TRAITS = {
    Sun: ["centro, vitalidade e direção do ano", "ego que queima quem está perto"],
    Moon: ["ritmo, memória e maré emocional", "humor que muda sem avisar"],
    Mercury: ["palavra, troca e aprendizado", "dispersão e conversa sem pouso"],
    Venus: ["afeto, beleza e valor", "vaidade e apego ao conforto"],
    Mars: ["impulso, coragem e ação", "briga e pressa sem freio"],
    Jupiter: ["expansão, sentido e sorte grande", "excesso e promessa maior que a perna"],
    Saturn: ["tempo, limite e estrutura — a cruz e a foice", "rigidez e medo de errar"],
    Uranus: ["ruptura, invenção e liberdade", "rebeldia só pelo choque"],
    Neptune: ["sonho, imaginação e dissolução", "fuga da realidade"],
    Pluto: ["profundidade, morte e renascimento", "controle e obsessão"]
  };
  var TRAD_INFO = {
    zodiaco: ["Zodíaco", "✦",
      "Os 12 signos/constelações inteiros, forma e fios na cor violeta.",
      "Desenho e asterismo de cada constelação zodiacal onde as estrelas estão."],
    ocidental: ["Ocidental · tropical", "✚",
      "Zodíaco tropical de 12 signos de 30° sobre a eclíptica, com casas e aspectos.",
      "Glifos e anéis nos centroides das constelações; corpos e ascendente onde estão agora."],
    hindu: ["Hindu · védico", "ॐ",
      "Zodíaco sideral amarrado nas constelações reais, com ayanamsa de Lahiri aproximado.",
      "Glifos siderais acima dos centroides, com os fios das constelações."],
    chines: ["China · Chinês", "龍",
      "Calendário lunissolar: animais do ano, parte lunar e parte solar (jieqi).",
      "Selo do animal em volta da Lua e fio Sol–Lua; sem constelação inventada."],
    tupi: ["Tupi-Guarani", "❧",
      "Reconstrução moderna a partir de Germano Afonso: 4 âncoras sazonais documentadas e 8 encaixes calculados.",
      "Homem Velho nas linhas conferidas; demais períodos como selo sazonal honesto."],
    maia: ["Maia · Tzolk’in", "▲",
      "Engrenagem de ciclos: 13 números × 20 nomes = 260 dias, ligada a Lua, Vênus, Marte e ao Haab’ solar.",
      "Polígono Sol–Lua–Vênus–Marte onde os corpos estão; o bicho é do dia, não de uma constelação."],
    mesopotamia: ["Mesopotâmia · Enki/Ea", "𒀭",
      "Três caminhos do céu (Enlil, Anu no Equador, Ea/Enki ao sul) e os catálogos MUL.APIN.",
      "Círculos de declinação ±17° e estrelas dos itens fora do zodíaco."],
    egito: ["Egito · decanos", "☥",
      "36 decanos marcando períodos de 10 dias e horas da noite; Sirius era Sopdet.",
      "Anel esquemático de 36 × 10° sobre a eclíptica; estrela exata de cada decano é proposta."],
    lugares: ["Lugares de observação", "◎",
      "Pontos reais de observação do céu de várias culturas, cada um na sua cor.",
      "Lat/lon na projeção do próprio Atlas."]
  };
  var consultCardEl = null, consultCardId = null;
  function ensureConsultStyle() {
    if ($("zodiacoConsultStyle")) return;
    var style = document.createElement("style");
    style.id = "zodiacoConsultStyle";
    style.textContent =
      ".zp-consult{position:fixed;z-index:9999;width:min(340px,calc(100vw - 24px));" +
      "max-height:72vh;overflow:auto;border:2px solid var(--zp-c,#6ecbff);" +
      "border-radius:14px;padding:12px;color:#eef4ff;" +
      "background:rgba(7,9,20,.96);box-shadow:0 12px 36px rgba(0,0,0,.55)," +
      "0 0 18px color-mix(in srgb,var(--zp-c,#6ecbff) 45%,transparent);" +
      "font-size:13px;line-height:1.45}" +
      ".zp-consult-head{display:flex;gap:10px;align-items:flex-start}" +
      ".zp-consult-art{flex:0 0 92px;width:92px;height:92px;border-radius:12px;" +
      "border:1px solid color-mix(in srgb,var(--zp-c,#6ecbff) 60%,transparent);" +
      "background:radial-gradient(120% 120% at 50% 20%,rgba(110,203,255,.14),rgba(4,6,16,.9));" +
      "display:flex;align-items:center;justify-content:center;color:var(--zp-c,#6ecbff)}" +
      ".zp-consult-art svg{width:84px;height:84px}" +
      ".zp-consult h3{margin:0;font-size:17px;line-height:1.25;color:#fff}" +
      ".zp-consult-sub{margin:3px 0;color:#bfe9ff;font-size:12px}" +
      ".zp-consult-glyph{font-size:22px;color:var(--zp-c,#6ecbff);" +
      "text-shadow:0 0 8px var(--zp-c,#6ecbff)}" +
      ".zp-consult p{margin:7px 0}" +
      ".zp-consult .zp-luz{color:#ffe9b8}.zp-consult .zp-sombra{color:#c9b8f2}" +
      ".zp-consult-loc{border-top:1px solid rgba(255,255,255,.16);padding-top:7px}" +
      ".zp-consult-close{margin-left:auto;flex:0 0 auto;width:34px;height:34px;" +
      "border-radius:50%;border:1px solid var(--zp-c,#6ecbff);cursor:pointer;" +
      "background:rgba(110,203,255,.16);color:#fff;font-size:16px}" +
      ".zp-consult .zp-vigesimal{margin-top:6px}" +
      ".zp-hit-art{flex:0 0 46px;width:46px;height:46px;border-radius:9px;" +
      "display:flex;align-items:center;justify-content:center;" +
      "background:rgba(4,6,16,.75);border:1px solid rgba(255,255,255,.18)}" +
      ".zp-hit-art svg{width:40px;height:40px}";
    document.head.appendChild(style);
  }
  function chainArtInner(chains) {
    var pts = [], seen = {};
    (chains || []).forEach(function (chain) {
      chain.forEach(function (name) {
        var p = starPoint(name);
        if (p && !seen[name]) { seen[name] = true; pts.push(p); }
      });
    });
    if (pts.length < 2)
      return "<path d='M50 12 L58 40 L88 40 L64 58 L73 88 L50 70 L27 88 L36 58 L12 40 L42 40 Z'/>";
    var xs = pts.map(function (p) { return p.x; }),
      ys = pts.map(function (p) { return p.y; });
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs),
      minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    var sx = 76 / Math.max(1, maxX - minX), sy = 76 / Math.max(1, maxY - minY);
    var s = Math.min(sx, sy);
    var proj = function (p) {
      return [12 + (p.x - minX) * s + (76 - (maxX - minX) * s) / 2,
              12 + (p.y - minY) * s + (76 - (maxY - minY) * s) / 2];
    };
    var out = "";
    (chains || []).forEach(function (chain) {
      var cps = chain.map(starPoint).filter(Boolean).map(proj);
      if (cps.length > 1)
        out += "<polyline points='" + cps.map(function (p) {
          return p[0].toFixed(1) + "," + p[1].toFixed(1);
        }).join(" ") + "'/>";
    });
    pts.map(proj).forEach(function (p) {
      out += "<circle cx='" + p[0].toFixed(1) + "' cy='" + p[1].toFixed(1) +
        "' r='3.2' fill='currentColor' stroke='none'/>";
    });
    return out;
  }
  function consultSvg(card) {
    var inner, viewBox = "0 0 100 100";
    if (card.art && card.art.inner) {
      inner = card.art.inner; viewBox = card.art.viewBox || viewBox;
    } else if (card.art && card.art.chains) inner = chainArtInner(card.art.chains);
    else inner = "<path d='" + ((card.art && card.art.path) ||
      SCHEMATIC_ART.animal) + "'/>";
    return "<svg viewBox='" + viewBox + "' fill='none' stroke='currentColor' " +
      "stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round' " +
      "aria-hidden='true'>" + inner + "</svg>";
  }
  function hideConsult(id) {
    if (id && consultCardId !== id) return;
    if (consultCardEl) consultCardEl.remove();
    consultCardEl = null; consultCardId = null;
  }
  function showConsult(card) {
    if (!card) return;
    ensureConsultStyle();
    hideConsult();
    consultCardId = card.id;
    var el = document.createElement("section");
    el.className = "zp-consult";
    el.id = "zodiacoConsultCard";
    el.setAttribute("aria-live", "polite");
    el.setAttribute("aria-label", "Cartão de consulta: " + card.title);
    el.style.setProperty("--zp-c", card.color || "#6ecbff");
    var head = document.createElement("div");
    head.className = "zp-consult-head";
    var art = document.createElement("div");
    art.className = "zp-consult-art";
    art.innerHTML = consultSvg(card);
    var titles = document.createElement("div");
    var h = document.createElement("h3"); h.textContent = card.title;
    var sub = document.createElement("p");
    sub.className = "zp-consult-sub";
    sub.textContent = card.subtitle || "";
    titles.append(h, sub);
    if (card.glyph) {
      var gl = document.createElement("div");
      gl.className = "zp-consult-glyph"; gl.textContent = card.glyph;
      titles.appendChild(gl);
    }
    if (card.number) titles.appendChild(vigesimal(card.number));
    var close = document.createElement("button");
    close.type = "button"; close.className = "zp-consult-close";
    close.textContent = "×";
    close.setAttribute("aria-label", "Fechar cartão de consulta");
    close.onclick = function () { hideConsult(); };
    head.append(art, titles, close);
    el.appendChild(head);
    (card.traits || []).forEach(function (t) {
      var p = document.createElement("p"); p.textContent = t;
      el.appendChild(p);
    });
    if (card.luz) {
      var luz = document.createElement("p");
      luz.className = "zp-luz"; luz.textContent = "☀ Lado luz — " + card.luz;
      el.appendChild(luz);
    }
    if (card.sombra) {
      var sombra = document.createElement("p");
      sombra.className = "zp-sombra";
      sombra.textContent = "☾ Lado sombra — " + card.sombra;
      el.appendChild(sombra);
    }
    if (card.location) {
      var loc = document.createElement("p");
      loc.className = "zp-consult-loc";
      loc.textContent = "📍 Onde está no céu — " + card.location;
      el.appendChild(loc);
    }
    var noteEl = document.createElement("p");
    noteEl.className = "zp-note";
    noteEl.textContent = card.note ||
      "Desenho esquemático próprio do Atlas (fotinha do bicho), sem copiar imagem de terceiros. Leitura tradicional simbólica, não previsão.";
    el.appendChild(noteEl);
    document.body.appendChild(el);
    consultCardEl = el;
    var input = $("atlasQuery"), left = 12, top = 12;
    if (input && input.getBoundingClientRect) {
      var r = input.getBoundingClientRect();
      left = Math.max(12, Math.min(r.left, window.innerWidth - 364));
      top = Math.min(r.bottom + 8, window.innerHeight - 120);
    }
    el.style.left = left + "px";
    el.style.top = Math.max(12, top) + "px";
  }
  function bodiesSummary(ids) {
    return ids.map(function (id) {
      var b = bodyById(id);
      return b ? bodyLabel(b) : null;
    }).filter(Boolean).join(" · ");
  }
  function mayaCard(dayIndex, searched) {
    var date = simulatedDate(), my = mayaInfo(date);
    var isToday = dayIndex === my.dayIndex;
    var arch = MAYA_ARCH[dayIndex];
    if (!state.bodies.length) compute(date);
    return {
      id: "trad:maia", color: TRAD_COLORS.maia, glyph: "▲",
      number: isToday ? my.number : null,
      title: (isToday ? my.number + " " : "") + MAYA_DAYS[dayIndex] +
        " — " + arch[0],
      subtitle: "Maia · Tzolk’in" + (isToday
        ? " · bicho de hoje, dia " + my.tzolkinPos + " de 260 · Haab’ " +
          my.haabDay + " " + MAYA_MONTHS[my.haabMonth]
        : " · nahual buscado; hoje é " + my.number + " " +
          MAYA_DAYS[my.dayIndex]),
      art: { path: MAYA_ART[dayIndex] },
      luz: arch[1], sombra: arch[2],
      location: "o bicho é do dia no calendário, não de uma constelação; " +
        "a engrenagem acende Sol, Lua, Vênus e Marte onde estão: " +
        bodiesSummary(["body:Sun", "body:Moon", "body:Venus", "body:Mars"]) + ".",
      note: "Número em pontos e barras (ponto = 1, barra = 5). Frases próprias a partir das características tradicionais; desenho esquemático próprio."
    };
  }
  function consultForTrad(trad, labelHint) {
    if (trad === "maia") {
      var date = simulatedDate(), my = mayaInfo(date), idx = my.dayIndex;
      if (labelHint) MAYA_DAYS.forEach(function (name, i) {
        if (labelHint.indexOf(name) >= 0) idx = i;
      });
      return mayaCard(idx, true);
    }
    var info = TRAD_INFO[trad];
    if (!info) return null;
    if (!state.bodies.length) compute(simulatedDate());
    var extra = "";
    if (trad === "chines") {
      var cy = chineseYear(simulatedDate());
      var animals = CHINESE_ANIMALS.map(function (a) { return a[0]; });
      extra = " Ano chinês atual: " + cy.year + ", " +
        animals[((cy.year - 4) % 12 + 12) % 12] + ".";
    }
    if (trad === "tupi") {
      var d = simulatedDate(), md = (d.getMonth() + 1) * 100 + d.getDate();
      TUPI.forEach(function (t, i) {
        var next = TUPI[(i + 1) % 12];
        var start = t[1] * 100 + t[2], end = next[1] * 100 + next[2];
        if (start < end ? (md >= start && md < end)
          : (md >= start || md < end))
          extra = " Período atual: " + t[0] + ".";
      });
    }
    return {
      id: "trad:" + trad, color: TRAD_COLORS[trad], glyph: info[1],
      title: info[0], subtitle: "Tradição selecionada · sobreposta no mapa",
      art: { inner: (typeof EGREGORES !== "undefined" && EGREGORES[trad]) ||
        "", viewBox: "0 0 320 180" },
      traits: [info[2] + extra], location: info[3]
    };
  }
  function consultForItem(id) {
    var parts = id.split(":");
    if (!state.bodies.length) compute(simulatedDate());
    if (parts[1] === "chines") {
      var ai = CHINESE_ANIMALS.findIndex(function (a) {
        return normText(a[0]) === parts[2];
      });
      if (ai < 0) return null;
      var a = CHINESE_ANIMALS[ai], cy = chineseYear(simulatedDate());
      var cur = CHINESE_ANIMALS[((cy.year - 4) % 12 + 12) % 12][0];
      return {
        id: id, color: TRAD_COLORS.chines, glyph: a[1] + " · " + a[2],
        title: a[0] + " · Chinês",
        subtitle: "Animal do ciclo de 12" +
          (a[0] === cur ? " · ano atual (" + cy.year + ")" : ""),
        art: { path: a[0] === "Dragão" ? SCHEMATIC_ART.dragao
          : SCHEMATIC_ART.animal },
        luz: CHINESE_TRAITS[ai][0] + ".",
        sombra: CHINESE_TRAITS[ai][1] + ".",
        location: "selo em volta da Lua (parte lunar do ciclo lunissolar), " +
          "posição esquemática por animal — sem constelação inventada. " +
          bodiesSummary(["body:Moon", "body:Sun"]) + "."
      };
    }
    if (parts[1] === "tupi" && TUPI[+parts[2]]) {
      var ti = +parts[2], t = TUPI[ti], next = TUPI[(ti + 1) % 12];
      return {
        id: id, color: TRAD_COLORS.tupi, glyph: "❧",
        title: t[0] + " · Tupi-Guarani",
        subtitle: (t[3] ? "★ âncora sazonal documentada (Germano Afonso)"
          : "encaixe calculado da reconstrução moderna") +
          " · período " + t[2] + "/" + t[1] + " a " + (next[2] - 1) +
          "/" + next[1],
        art: ti === 0 ? { chains: EXTRA_CHAINS.slice(0, 3) }
          : { path: SCHEMATIC_ART.folha },
        traits: [TUPI_TRAITS[ti] + "."],
        location: ti === 0
          ? "cadeia conferida: Plêiades (Alcyone), Aldebaran, Betelgeuse, " +
            "Bellatrix, Três Marias (joelho em Alnilam), Saiph e Rigel."
          : "selo verde no centroide de " + SIGNS[t[1] % 12] +
            ", signo da estação do período; desenho próprio desta " +
            "constelação ainda está na fila, sem inventar estrelas."
      };
    }
    if (parts[1] === "mesopotamia") {
      var mi = MESO_ITEMS.filter(function (x) { return x[0] === parts[2]; })[0];
      if (!mi) return null;
      return {
        id: id, color: TRAD_COLORS.mesopotamia, glyph: "𒀭",
        title: mi[1], subtitle: "Mesopotâmia · Enki/Ea",
        art: mi[3] ? { chains: mi[3] } : { path: SCHEMATIC_ART.zigurate },
        traits: [mi[2] + "."],
        location: mi[3]
          ? "nas estrelas nomeadas: " +
            mi[3].map(function (c) { return c.join(", "); }).join(" · ") + "."
          : "círculos de declinação: Enlil acima de +17°, Anu entre " +
            "−17° e +17° (faixa do Equador), Ea/Enki abaixo de −17°."
      };
    }
    if (parts[1] === "egito") {
      var dn = +parts[2];
      return {
        id: id, color: TRAD_COLORS.egito, glyph: "☥",
        title: DECANS[dn] + " · decano " + (dn + 1) + " de 36",
        subtitle: SIGNS[Math.floor(dn / 3)] + " " + ((dn % 3) * 10) + "°–" + ((dn % 3) * 10 + 10) + "° · faixa de 10°",
        art: { path: SCHEMATIC_ART.piramide },
        traits: ["Um dos 36 grupos de estrelas que marcavam as horas " +
          "da noite e os 36 períodos de 10 dias do ano civil egípcio."],
        location: "marca esquemática de 10° sobre a eclíptica, no trecho " +
          "de " + SIGNS[Math.floor(dn / 3)] + "; qual estrela exata é " +
          "este decano é proposta de estudiosos, não fato fechado."
      };
    }
    if (parts[1] === "lugar") {
      var place = PLACES.filter(function (x) { return x[0] === parts[2]; })[0];
      if (!place) return null;
      return {
        id: id, color: place[5], glyph: place[6],
        title: place[1], subtitle: "Lugar de observação do céu",
        art: { path: SCHEMATIC_ART.marco },
        traits: [place[2] + "."],
        location: "ponto real no mapa em lat " + fmt(place[3]) + "°, lon " +
          fmt(place[4]) + "°, na projeção do próprio Atlas."
      };
    }
    return null;
  }
  function consultForSelect(id) {
    if (!state.bodies.length) compute(simulatedDate());
    if (id.indexOf("sign:") === 0) {
      var i = +id.slice(5), theme = THEMES[i].split(" / ");
      var inSign = state.bodies.filter(function (b) {
        return Math.floor(b.lon / 30) === i;
      }).map(function (b) { return b.glyph + " " + b.name; });
      return {
        id: id, color: "#c4a1f0", glyph: SIGN_GLYPH[i],
        title: SIGNS[i], subtitle: "Constelação zodiacal · signo tropical",
        art: { path: ART[i] },
        luz: theme[0] + ".", sombra: (theme[1] || "") + ".",
        location: "constelação ancorada nas estrelas " +
          CHAINS[i].join(", ") + "; segmento tropical de " + (i * 30) +
          "° a " + ((i + 1) * 30) + "° da eclíptica" +
          (inSign.length ? "; corpos agora neste signo: " +
            inSign.join(", ") : "; nenhum corpo neste signo agora") + "."
      };
    }
    if (id.indexOf("body:") === 0) {
      var b = bodyById(id);
      if (!b) return null;
      var traits = BODY_TRAITS[id.slice(5)] || ["", ""];
      return {
        id: id, color: "#ffe9b8", glyph: b.glyph,
        title: b.name, subtitle: "Astro selecionado no céu",
        art: { path: "M50 34 a16 16 0 1 1 .1 0 M14 78 Q50 58 86 78 " +
          "M22 24 q6-8 14-6 M78 24 q-6-8-14-6" },
        luz: traits[0] + ".", sombra: traits[1] + ".",
        location: bodyLabel(b) + " na data da Máquina do Tempo."
      };
    }
    if (id === "axis:ASC" && state.asc !== null) {
      var ai = Math.floor(norm(state.asc) / 30);
      return {
        id: id, color: "#6ecbff", glyph: "ASC",
        title: "Ascendente em " + SIGNS[ai],
        subtitle: "Eixo do horizonte na data e lugar escolhidos",
        art: { path: ART[ai] },
        traits: ["Leitura tradicional: " + THEMES[ai] + "."],
        location: "ponto da eclíptica nascendo no horizonte, a " +
          fmt(norm(state.asc) % 30) + "° de " + SIGNS[ai] + "."
      };
    }
    return null;
  }
  function consultForEntry(entry) {
    if (!entry) return null;
    if (entry.tradId) return consultForTrad(entry.tradId, entry.label);
    if (entry.itemId) return consultForItem(entry.itemId);
    if (entry.selectId) return consultForSelect(entry.selectId);
    return {
      id: entry.id, color: entry.color || "#6ecbff", glyph: "✦",
      title: entry.label, subtitle: entry.type,
      art: { chains: entry.chains || [] },
      traits: ["Recorte próprio deste termo, brilhando nas estrelas " +
        "nomeadas dele — sem misturar com outro recorte parecido."],
      location: "estrelas ligadas: " +
        (entry.chains || []).map(function (c) {
          return c.join(", ");
        }).join(" · ") + "."
    };
  }
  function consultOnToggle(kind, id, on) {
    if (!on) { hideConsult(kind === "trad" ? "trad:" + id : id); return; }
    showConsult(kind === "trad" ? consultForTrad(id)
      : kind === "item" ? consultForItem(id) : consultForSelect(id));
  }

  /* ---------- Busca com brilhinho ---------- */
  function normText(v) {
    return String(v || "").normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").replace(/[’'`]/g, "")
      .toLowerCase().trim()
      .replace(/\s+/g, " ");
  }
  function searchMatches(query) {
    var q = normText(query);
    /* Hanzi e glifo valem com 1 caractere: 龍, ♈, ☥. */
    if (q.length < 3 && !/[^\x00-\x7F]/.test(q)) return [];
    if (!q) return [];
    var out = [];
    SEARCH_SKY.forEach(function (entry) {
      var names = [entry.label].concat(entry.aliases).map(normText);
      var rank = names.indexOf(q) >= 0 ? 0
        : names.some(function (n) { return n.indexOf(q) === 0; }) ? 1
        : names.some(function (n) { return n.indexOf(q) >= 0; }) ? 2 : -1;
      if (rank >= 0) out.push({ entry: entry, rank: rank });
    });
    /* Signos e corpos pelo nome/apelido: acendem pela seleção azul. */
    var SIGN_EN = ["aries", "taurus", "gemini", "cancer", "leo", "virgo",
      "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
    SIGNS.forEach(function (name, i) {
      if (normText(name).indexOf(q) === 0 || SIGN_EN[i].indexOf(q) === 0 ||
          SIGN_GLYPH[i] === q)
        out.push({ rank: normText(name) === q || SIGN_EN[i] === q ||
          SIGN_GLYPH[i] === q ? 0 : 1, entry: {
          id: "sign:" + i, label: SIGN_GLYPH[i] + " " + name,
          type: "Constelação zodiacal · brilha na seleção",
          selectId: "sign:" + i } });
    });
    BODIES.forEach(function (bd) {
      var names = [bd[1], bd[0]].map(normText);
      if (bd[1] === "Vênus") names.push("estrela dalva", "estrela d'alva",
        "estrela da manha", "estrela da tarde", "morning star",
        "evening star");
      if (names.some(function (n) { return n.indexOf(q) === 0; }))
        out.push({ rank: names.indexOf(q) >= 0 ? 0 : 1, entry: {
          id: "body:" + bd[0], label: bd[2] + " " + bd[1],
          type: "Astro · brilha na seleção", selectId: "body:" + bd[0] } });
    });
    /* Itens individuais das subpastas: animal chinês ou constelação
       Tupi pelo nome acendem como item persistente, sem apagar os
       outros itens já selecionados. */
    CHINESE_ANIMALS.forEach(function (a) {
      var names = [normText(a[0]), a[1], a[2], a[3]];
      /* Dragão/Draco/龍/long: mesmo resultado relacionado, recortes
         distintos — item chinês aqui, constelação Draco no SEARCH_SKY. */
      if (a[0] === "Dragão")
        names = names.concat(["draco", "dragon"]);
      if (names.some(function (n) { return n === q || n.indexOf(q) === 0; }))
        out.push({ rank: names.indexOf(q) >= 0 ? 0 : 1, entry: {
          id: "item:chines:" + normText(a[0]),
          label: a[1] + " " + a[0] + " · Chinês (" + a[2] + ")",
          type: "Animal chinês · item que fica selecionado" +
            (a[0] === "Dragão" ? " (diferente da constelação Draco)" : ""),
          color: TRAD_COLORS.chines,
          itemId: "item:chines:" + normText(a[0]) } });
    });
    if (["draco", "dragon", "long", "龍", "龙"].indexOf(q) >= 0) {
      var draco = SEARCH_SKY.filter(function (e) {
        return e.id === "draco";
      })[0];
      if (draco) out.push({ rank: q === "draco" ? 0 : 1, entry: draco });
    }
    var TUPI_ALIASES = { 1: ["potim", "camarao"], 4: ["mainamy", "beija flor"],
      7: ["azim", "seriema"], 8: ["mainoi", "colibri"],
      11: ["queixada", "eixu", "eichu"] };
    TUPI.forEach(function (t, i) {
      if ((normText(t[0]).indexOf(q) === 0 ||
          (TUPI_ALIASES[i] || []).some(function (n) {
            return n.indexOf(q) === 0;
          })) && i !== 0)
        out.push({ rank: normText(t[0]) === q ? 0 : 1, entry: {
          id: "item:tupi:" + i, label: "❧ " + t[0] + " · Tupi-Guarani",
          type: "Constelação Tupi-Guarani · item que fica selecionado",
          color: TRAD_COLORS.tupi, itemId: "item:tupi:" + i } });
    });
    /* Referências antigas e lugares de observação pelo nome. */
    PLACES.forEach(function (place) {
      if (normText(place[1]).indexOf(q) === 0)
        out.push({ rank: normText(place[1]) === q ? 0 : 1, entry: {
          id: "item:lugar:" + place[0],
          label: place[6] + " " + place[1],
          type: place[2] + " · ponto que brilha no mapa",
          color: place[5], itemId: "item:lugar:" + place[0] } });
    });
    [["enki", "item:mesopotamia:caminhos", "𒀭 Enki/Ea · Mesopotâmia",
      "Três caminhos do céu: Enlil, Anu (Equador) e Ea", "#2dd4bf"],
     ["ea", "item:mesopotamia:caminhos", "𒀭 Ea/Enki · Mesopotâmia",
      "Caminho sul do céu mesopotâmico", "#2dd4bf"],
     ["mesopotamia", "item:mesopotamia:caminhos", "𒀭 Mesopotâmia",
      "Três caminhos do céu e constelações MUL.APIN", "#2dd4bf"],
     ["mul.apin", "item:mesopotamia:caminhos", "𒀭 MUL.APIN",
      "Catálogo mesopotâmico de estrelas", "#2dd4bf"],
     ["egito", "item:egito:0", "☥ Egito · decanos",
      "36 decanos, relógio estelar", "#f2c14e"],
     ["decano", "item:egito:0", "☥ Decanos egípcios",
      "36 grupos de estrelas, períodos de 10 dias", "#f2c14e"],
     ["decanos", "item:egito:0", "☥ Decanos egípcios",
      "36 grupos de estrelas, períodos de 10 dias", "#f2c14e"]]
      .forEach(function (r) {
        if (r[0].indexOf(q) === 0 || q === r[0])
          out.push({ rank: r[0] === q ? 0 : 1, entry: {
            id: r[1], label: r[2], type: r[3], color: r[4],
            itemId: r[1] } });
      });
    MESO_ITEMS.slice(1).forEach(function (item) {
      if (normText(item[1]).indexOf(q) >= 0)
        out.push({ rank: 1, entry: {
          id: "item:mesopotamia:" + item[0],
          label: "𒀭 " + item[1], type: item[2] + " · Mesopotâmia",
          color: TRAD_COLORS.mesopotamia,
          itemId: "item:mesopotamia:" + item[0] } });
    });
    /* Tradições e termos na língua original/EN/PT: selecionar acende
       a tradição inteira sobreposta, desclicar tira. */
    [["ocidental", ["western", "tropical", "ocidente"], "Ocidental · tropical"],
     ["hindu", ["vedico", "vedic", "jyotisha", "nakshatra", "ayanamsa",
       "hinduismo"], "Hindu · védico"],
     ["chines", ["chinese", "zhongguo", "china", "bazi", "ba zi"],
       "Chinês · lunissolar"],
     ["tupi", ["guarani", "tupi-guarani", "indigena"], "Tupi-Guarani"],
     ["maia", ["maya", "tzolkin", "tzolk'in", "haab", "nahual", "nahuais"],
       "Maia · Tzolk'in"],
     ["mesopotamia", ["sumer", "sumeria", "babilonia", "babylon",
       "assiria", "assyria", "enuma"], "Mesopotâmia · Enki/Ea"],
     ["egito", ["egypt", "kemet", "egipcio", "dendera"], "Egito · decanos"],
     ["lugares", ["observatorio", "observatorios", "observatory",
       "arqueoastronomia"], "Lugares de observação"]]
      .forEach(function (r) {
        var names = [r[0]].concat(r[1]);
        if (names.some(function (n) { return n.indexOf(q) === 0; }))
          out.push({ rank: names.indexOf(q) >= 0 ? 0 : 1, entry: {
            id: "trad:" + r[0], label: r[2],
            type: "Tradição · sobrepor no mapa (clique de novo para tirar)",
            color: TRAD_COLORS[r[0]], tradId: r[0] } });
      });
    DECANS.forEach(function(name, dn){ if(normText(name).indexOf(q) === 0) out.push({rank: 0, entry: {id: "trad:egito", label: "☥ " + name + " · decano " + (dn + 1) + " · Egito", type: "Decano do Egito · abre/sobrepõe a tradição Egito", color: TRAD_COLORS.egito, tradId: "egito"}}); }); MAYA_DAYS.forEach(function (name) {
      if (normText(name) === q)
        out.push({ rank: 0, entry: {
          id: "trad:maia", label: "▲ " + name + " · Maia",
          type: "Nahual do Tzolk'in · abre/sobrepõe a tradição Maia",
          color: TRAD_COLORS.maia, tradId: "maia" } });
    });
    [["sopdet", "Sirius", "☥ Sopdet · Sirius", "Egito: nascimento helíaco e a cheia do Nilo"],
     ["sothis", "Sirius", "☥ Sothis · Sirius", "Egito: nascimento helíaco e a cheia do Nilo"],
     ["sah", "Órion", "☥ Sah · Órion", "Egito: Sah no lugar de Órion"]]
      .forEach(function (r) {
        if (r[0].indexOf(q) === 0) {
          var base = SEARCH_SKY.filter(function (e) {
            return e.label === r[1];
          })[0];
          out.push({ rank: r[0] === q ? 0 : 1, entry: {
            id: "alias:" + r[0], label: r[2], type: r[3],
            color: TRAD_COLORS.egito,
            chains: base ? base.chains : [[r[1]]] } });
        }
      });
    /* Qualquer estrela nomeada do céu desenhado, pelo nome exato. */
    document.querySelectorAll("#stars circle[data-atlas-name]")
      .forEach(function (el) {
        var name = el.getAttribute("data-atlas-name");
        if (normText(name) === q && !out.some(function (o) {
          return normText(o.entry.label) === q;
        })) out.push({ rank: 0, entry: {
          id: "star:" + name, label: name, type: "Estrela · brilha no mapa",
          color: "#6ecbff", chains: [[name]] } });
      });
    var seenIds = {};
    return out.sort(function (a, b) { return a.rank - b.rank; })
      .filter(function (o) {
        if (seenIds[o.entry.id]) return false;
        seenIds[o.entry.id] = true;
        return true;
      })
      .slice(0, 8).map(function (o) { return o.entry; });
  }
  function ensureStarsOn() {
    var box = document.querySelector('[data-layer="stars"]');
    if (box && !box.checked) {
      box.checked = true;
      box.dispatchEvent(new Event("change", { bubbles: true }));
      box.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }
  function pickSearch(entry) {
    ensureStarsOn();
    if (entry.tradId) {
      toggleTradition(entry.tradId);
      /* Nahual buscado pelo nome: cartão daquele bicho, não só o de hoje. */
      if (state.compare.has(entry.tradId))
        showConsult(consultForEntry(entry));
    } else if (entry.itemId) {
      toggleItem(entry.itemId);
    } else if (entry.selectId) {
      state.searchGlow = null;
      if (!state.selected.has(entry.selectId)) toggleSelect(entry.selectId);
      else { refresh(); showConsult(consultForEntry(entry)); }
    } else {
      /* Clicar de novo no mesmo termo apaga o brilho e fecha o cartão. */
      var turningOff = state.searchGlow &&
        state.searchGlow.id === entry.id;
      state.searchGlow = turningOff ? null : entry;
      refresh();
      if (turningOff) hideConsult(entry.id);
      else showConsult(consultForEntry(entry));
    }
    var results = $("atlasResults");
    if (results) delete results.dataset.zpSig;
    setTimeout(injectSearchHits, 0);
    /* O céu pode redesenhar ao ligar as estrelas: reacende em seguida. */
    setTimeout(refresh, 80);
    setTimeout(refresh, 400);
    /* Mantém a busca aberta: o mesmo resultado mostra ✓ e o segundo
       clique apaga o brilho (Três Marias/Órion/Homem Velho/Dragão). */
  }
  function injectSearchHits() {
    var input = $("atlasQuery"), results = $("atlasResults");
    if (!input || !results) return;
    var hits = searchMatches(input.value);
    var sig = normText(input.value) + "|" + hits.map(function (h) {
      return h.id + (((h.tradId && state.compare.has(h.tradId)) ||
        (h.itemId && state.items.has(h.itemId)) ||
        (h.selectId && state.selected.has(h.selectId))) ||
        (state.searchGlow && state.searchGlow.id === h.id) ? "*" : "");
    }).join(",");
    if (results.dataset.zpSig === sig &&
        results.querySelector(".zp-search-hit")) return;
    results.dataset.zpSig = sig;
    /* Deduplicar (falha testada v10): resultados e contador não
       podem multiplicar a cada tecla/foco. */
    Array.from(results.querySelectorAll(".zp-search-hit"))
      .forEach(function (b) { b.remove(); });
    if (!hits.length) return;
    /* Remove duplicado nativo do mesmo nome: fica só o com brilhinho. */
    Array.from(results.querySelectorAll("button")).forEach(function (b) {
      var strong = b.querySelector("strong");
      if (strong && hits.some(function (h) {
        return normText(strong.textContent) === normText(h.label) ||
          (h.aliases || []).map(normText)
            .indexOf(normText(strong.textContent)) >= 0;
      })) b.remove();
    });
    hits.slice().reverse().forEach(function (entry) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "zp-search-hit";
      b.style.cssText = "display:flex;gap:9px;align-items:center;" +
        "text-align:left;border-color:" + (entry.color || "#6ecbff") +
        ";box-shadow:0 0 0 1px " + (entry.color || "#6ecbff") + " inset";
      /* Fotinha do bicho já na barrinha de consulta (Yank 17:31):
         desenho esquemático próprio ao lado de cada resultado. */
      ensureConsultStyle();
      var thumb = document.createElement("span");
      thumb.className = "zp-hit-art";
      thumb.style.color = entry.color || "#6ecbff";
      thumb.setAttribute("aria-hidden", "true");
      var thumbCard = consultForEntry(entry);
      thumb.innerHTML = thumbCard ? consultSvg(thumbCard) : "";
      var texts = document.createElement("span");
      var n = document.createElement("strong");
      n.textContent = ((entry.tradId && state.compare.has(entry.tradId)) || (entry.itemId && state.items.has(entry.itemId)) || (state.searchGlow && state.searchGlow.id === entry.id) || (entry.selectId && state.selected.has(entry.selectId)) ? "✓ " : "✦ ") + entry.label;
      var t = document.createElement("small");
      var active = (entry.tradId && state.compare.has(entry.tradId)) ||
        (entry.itemId && state.items.has(entry.itemId)) ||
        (state.searchGlow && state.searchGlow.id === entry.id) ||
        (entry.selectId && state.selected.has(entry.selectId));
      b.setAttribute("aria-pressed", String(!!active));
      t.textContent = entry.type + (active
        ? " · aceso — clique de novo para apagar"
        : " · clique para brilhar e ver o cartão");
      texts.append(n, document.createElement("br"), t);
      b.append(thumb, texts);
      b.onclick = function () { pickSearch(entry); };
      results.prepend(b);
    });
    var status = $("atlasSearchStatus");
    if (status && hits.length) {
      var base = status.textContent
        .replace(/^\d+ (no céu com brilhinho|para acender no céu) · /, "");
      status.textContent = hits.length + " para acender no céu · " + base;
    }
  }
  function hookSearch() {
    var input = $("atlasQuery");
    if (!input || input.dataset.zpGlow) return;
    input.dataset.zpGlow = "1";
    /* Depois do renderSearch nativo (listener registrado antes). */
    ["input", "focus"].forEach(function (ev) {
      input.addEventListener(ev, function () {
        /* A busca nativa pode renderizar depois (assíncrona) e apagar
           o injetado — ex.: "dragao" só mostrava Draco. Reinjeta em
           tempos curtos, sempre deduplicando. */
        [0, 60, 200, 600].forEach(function (ms) {
          setTimeout(injectSearchHits, ms);
        });
      });
    });
    var results = $("atlasResults");
    if (results && window.MutationObserver) {
      var pending = false;
      new MutationObserver(function () {
        if (pending) return;
        pending = true;
        setTimeout(function () { pending = false; injectSearchHits(); }, 30);
      }).observe(results, { childList: true });
    }
  }

  /* Egrégora visual por tradição (2027-01-01 17:05, Yank): cada aba com
     cor e referência própria no fundo da sub-aba, animação coloridinha
     discreta. Desenho próprio em SVG simples (sem copiar imagem de
     terceiro), só no painel — nada disso vai para o mapa, sem poluir e
     sem texto interno no mapa. Seleção continua azulzinha. */
  var EGREGORES = {
    zodiaco:
      "<circle cx='258' cy='58' r='40'/><circle cx='258' cy='58' r='29' " +
      "stroke-dasharray='2 13'/><circle cx='258' cy='58' r='3' fill='currentColor'/>" +
      "<path d='M258 10v14M258 92v14M210 58h14M292 58h14M224 24l10 10M282 82l10 10M292 24L282 34M234 82l-10 10'/>" +
      "<circle cx='196' cy='34' r='2' fill='currentColor'/><circle cx='306' cy='128' r='2' fill='currentColor'/>" +
      "<circle cx='222' cy='140' r='2' fill='currentColor'/><path d='M176 104l3 8 8 3-8 3-3 8-3-8-8-3 8-3z'/>",
    ocidental:
      "<circle cx='262' cy='62' r='42' stroke-dasharray='3 9'/>" +
      "<path d='M262 16v92M234 52h56'/>" +
      "<path d='M262 16l-7-9M262 16l7-9M234 52l-11-5M290 52l11-5'/>" +
      "<path d='M214 122q48-20 96 0M226 140q36-14 72 0'/>",
    hindu:
      "<text x='252' y='58' font-size='38' fill='currentColor' stroke='none'>ॐ</text>" +
      "<path d='M214 138q14-30 34-34-2 22-14 34zM306 138q-14-30-34-34 2 22 14 34z" +
      "M260 146q-16-34 0-52 16 18 0 52zM226 146q34 14 68 0-10 16-34 16t-34-16z'/>" +
      "<circle cx='212' cy='52' r='3' fill='currentColor'/><circle cx='308' cy='40' r='2' fill='currentColor'/>",
    /* Chinês: fundo só com o dragão chinês (Yank 17:28) — sem pérola,
       nuvens ou outros motivos. A juba em chamas/cachos lembra, como
       referência visual vizinha e respeitosa, o dragão tibetano;
       é só parentesco de desenho, sem misturar as tradições nem os
       calendários. */
    chines:
      "<path d='M138 142c34-8 30-44 58-50 24-5 34 22 58 14 20-7 18-34 34-46'/>" +
      "<path d='M288 60q22-14 30 2-8 12-24 10M292 50l-4-16M300 54l8-14'/>" +
      "<circle cx='296' cy='58' r='3' fill='currentColor'/>" +
      "<path d='M310 74q14 4 18 14M306 82q12 10 10 22'/>" +
      "<path d='M282 44q-4-14 8-20M272 52q-12-8-8-20M296 38q2-12 14-14'/>" +
      "<path d='M176 104q10 10 22 4M214 92q10 12 24 8M252 104q12 8 24 0'/>" +
      "<path d='M188 122l-8 16M188 138l-10 2M188 138l-2 10M262 116l2 18M264 134l-10 6M264 134l4 10'/>",
    tupi:
      "<path d='M286 14q26 22 16 52-28-8-30-38 6-12 14-14zM272 66q4-26 14-52'/>" +
      "<path d='M158 128q16-12 30-4l14-16M202 108l10-4-6 10M176 132l-4 22M190 132l6 22'/>" +
      "<path d='M222 150q4-20 24-20t24 20zM232 132v18M246 130v20M260 132v18M214 154h64'/>" +
      "<path d='M118 96q-14-18-6-34 14 10 14 28M126 90q16-16 32-12-6 16-24 18'/>" +
      "<circle cx='140' cy='132' r='3' fill='currentColor'/>" +
      /* veado (galhada), beija-flor e anta: bichos do calendário */
      "<path d='M84 158v-24M84 140l-12-14M84 140l12-14M76 132l-10-4M92 132l10-4'/>" +
      "<path d='M252 96q14-4 20 6-12 8-22 2zM272 102l16-4M258 106q-2 12-12 16M262 104q8 8 6 18'/>" +
      "<path d='M28 150q6-18 30-18h22q14 0 16 12l10 4-4 8H84l-4 10M44 156l-2 10M88 156l4 10'/>" +
      "<path d='M96 168q60-12 120 0t104-4'/>",
    maia:
      "<path d='M228 150h84M238 150v-16h64v16M248 134v-16h44v16M258 118v-16h24v16'/>" +
      "<path d='M270 84l14 18h-28z'/><circle cx='270' cy='96' r='3' fill='currentColor'/>" +
      "<path stroke='#2dd4bf' d='M196 62l16 24h-32z'/><circle cx='196' cy='74' r='3' fill='#2dd4bf' stroke='none'/>" +
      "<path stroke='#f87171' d='M132 116l14 20h-28z'/><circle cx='132' cy='127' r='3' fill='#f87171' stroke='none'/>" +
      "<path stroke='#4ade80' d='M300 34l12 18h-24z'/><circle cx='300' cy='44' r='3' fill='#4ade80' stroke='none'/>" +
      "<path d='M158 30a22 22 0 1 0 14 38 26 26 0 1 1-14-38z'/>" +
      "<circle cx='216' cy='158' r='3' fill='currentColor'/><circle cx='228' cy='158' r='3' fill='currentColor'/>" +
      "<path d='M206 168h44'/>",
    mesopotamia:
      "<path d='M216 150h96M228 150v-18h72v18M240 132v-18h48v18M252 114v-18h24v18'/>" +
      "<path d='M264 96V74M252 84h24'/><circle cx='264' cy='62' r='8'/>" +
      "<path d='M150 138q18-22 40-14l18 10q-6 16-26 16t-32-12zM196 120q10-16 26-18'/>" +
      "<path d='M132 60h56M132 76h56M132 92h56' stroke-dasharray='3 9'/>" +
      "<circle cx='306' cy='44' r='2' fill='currentColor'/>",
    egito:
      "<circle cx='264' cy='52' r='16'/><path d='M264 68v72M240 88h48'/>" +
      "<path d='M150 150l54-64 54 64zM204 86v64'/>" +
      "<circle cx='306' cy='128' r='3' fill='currentColor'/>" +
      "<path d='M118 44l3 8 8 3-8 3-3 8-3-8-8-3 8-3z'/>",
    lugares:
      "<circle cx='258' cy='84' r='46'/><circle cx='258' cy='84' r='30' stroke-dasharray='2 12'/>" +
      "<path d='M258 30v18M258 120v18M204 84h18M294 84h18'/>" +
      "<path d='M150 150v-34M138 150v-24M162 150v-24M132 116h36'/>" +
      "<circle cx='258' cy='84' r='3' fill='currentColor'/>"
  };
  function setEgregore(box, view) {
    if (!box || box.dataset.egre === view) return;
    box.dataset.egre = view;
    var old = box.querySelector(".zp-egre");
    if (old) old.remove();
    var egre = document.createElement("div");
    egre.className = "zp-egre";
    egre.setAttribute("aria-hidden", "true");
    egre.innerHTML = "<svg viewBox='0 0 320 180' " +
      "preserveAspectRatio='xMidYMid slice' fill='none' " +
      "stroke='currentColor' stroke-width='2' stroke-linecap='round' " +
      "stroke-linejoin='round'>" + (EGREGORES[view] || "") + "</svg>";
    box.prepend(egre);
  }

  function buildPanel() {
    var host = $("reZodiac");
    if (!host || $("zodiacoPacotePanel")) return false;
    /* Topo da Máquina do Tempo: Relógio | Mapas Astrais | Lunar |
       Registros. O antigo botão "Zodíaco" vira a aba-mãe; Zodíaco
       passa a ser sub-aba dentro dela, junto das tradições. */
    var topBtn = document.querySelector('#reModes [data-mode="zodiac"]');
    if (topBtn && topBtn.textContent !== "Mapas Astrais") {
      topBtn.textContent = "Mapas Astrais";
      topBtn.title = "Mapas Astrais: Zodíaco, Ocidental, Hindu, Chinês, Tupi-Guarani";
    }
    var style = document.createElement("style");
    style.textContent =
      ".zp-tabs{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}" +
      ".zp-tabs button,.zp-info{font:inherit;font-size:12.5px;cursor:pointer;" +
      "border:1px solid var(--line,#445);border-radius:9px;padding:7px 10px;" +
      "min-height:38px;background:var(--soft,transparent);color:var(--ink,inherit)}" +
      ".zp-tabs button{flex:1 1 auto;white-space:normal;line-height:1.25}" +
      ".zp-tabs button{border-top:3px solid var(--zp-c,#6ecbff);" +
      "background:linear-gradient(160deg,color-mix(in srgb,var(--zp-c,#6ecbff) 24%,transparent),transparent 68%)}" +
      ".zp-dot-tab{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--zp-c,#6ecbff);margin-right:6px;box-shadow:0 0 5px var(--zp-c,#6ecbff)}" +
      ".zp-ico{display:inline-block;margin-right:6px;color:var(--zp-c,#6ecbff);" +
      "font-size:14px;line-height:1;text-shadow:0 0 7px var(--zp-c,#6ecbff)}" +
      ".zp-sub{position:relative;overflow:hidden;border:1px solid var(--zp-c,#445);border-left:4px solid var(--zp-c,#6ecbff);border-radius:10px;padding:8px;margin:6px 0;" +
      "background:radial-gradient(120% 90% at 88% 0%,color-mix(in srgb,var(--zp-c,#6ecbff) 8%,transparent),transparent 62%),rgba(7,9,20,.55)}" +
      ".zp-sub>:not(.zp-egre){position:relative;z-index:1}" +
      /* Egrégora da tradição: arte de fundo opaca/discreta (Yank
         17:28) — bem apagada e dessaturada para não chamar atenção
         nem confundir com o texto/chão (ex.: vermelho chinês).
         Só no painel, não vai para o mapa. */
      ".zp-egre{position:absolute;inset:0;z-index:0;pointer-events:none;" +
      "opacity:.07;filter:saturate(.35) contrast(.8);color:var(--zp-c,#6ecbff)}" +
      ".zp-egre svg{width:100%;height:100%;display:block;" +
      "animation:zpEgreDrift 16s ease-in-out infinite alternate}" +
      "@keyframes zpEgreDrift{from{transform:translate(6px,2px) scale(1.02)}" +
      "to{transform:translate(-8px,-4px) scale(1.07)}}" +
      "@media (prefers-reduced-motion:reduce){.zp-egre svg{animation:none}}" +
      ".zp-tabs button[aria-pressed=true]{border-color:#6ecbff;color:#bfe9ff;" +
      "background:rgba(110,203,255,.18);box-shadow:0 0 0 1px #6ecbff inset}" +
      /* Camadas sanfona: uma embaixo da outra; barrinha de
         abrir/fechar separada do botão de selecionar (azul). */
      ".zp-layers{display:flex;flex-direction:column;gap:6px;margin:8px 0}" +
      ".zp-layer{border:1px solid var(--line,#445);border-radius:10px;overflow:hidden}" +
      ".zp-layer-head{display:flex;align-items:stretch;gap:0}" +
      ".zp-layer-sel{flex:1 1 auto;text-align:left;font:inherit;font-size:13px;" +
      "cursor:pointer;border:0;border-top:3px solid var(--zp-c,#6ecbff);" +
      "padding:9px 10px;min-height:42px;color:#ffffff;" +
      "background:linear-gradient(160deg,color-mix(in srgb,var(--zp-c,#6ecbff) 16%,transparent),transparent 68%),rgba(7,9,20,.72)}" +
      /* Nome da tradição/país (ex.: China) em plaquinha escura com
         letra branca: contraste garantido sobre qualquer fundo
         colorido/opaco, bem nítido (Yank 17:28, todas conferidas). */
      ".zp-layer-name{display:inline-block;background:rgba(4,6,16,.88);" +
      "color:#ffffff;font-weight:800;letter-spacing:.02em;" +
      "padding:2px 9px;border-radius:999px;" +
      "border:1px solid color-mix(in srgb,var(--zp-c,#6ecbff) 65%,transparent);" +
      "text-shadow:0 1px 2px #000}" +
      ".zp-layer-sel.zp-sel{color:#dff3ff!important;font-weight:700;" +
      "background:rgba(110,203,255,.32)!important;" +
      "box-shadow:0 0 0 2px #6ecbff inset,0 0 9px rgba(110,203,255,.55)!important}" +
      ".zp-check{display:inline-block;width:18px;color:#6ecbff;font-weight:700}" +
      ".zp-layer-open{flex:0 0 46px;font:inherit;font-size:16px;cursor:pointer;" +
      "border:0;border-left:1px solid var(--line,#445);border-top:3px solid var(--zp-c,#6ecbff);" +
      "background:var(--soft,transparent);color:var(--ink,inherit);min-height:42px}" +
      ".zp-layer-open:hover{background:rgba(110,203,255,.14)}" +
      ".zp-layer-body{margin:0;border:0;border-top:1px solid var(--line,#445);" +
      "border-radius:0}" +
      ".zp-info{display:block;width:100%;text-align:left;margin:4px 0;" +
      "line-height:1.35;overflow-wrap:break-word}" +
      /* Azulzinho do item selecionado (Tigre, Rato, constelação…):
         especificidade alta + !important porque regras nativas de
         botão do painel venciam a classe simples e o item
         selecionava sem ficar azul (adendo Yank 17:22). */
      "#zodiacoPacotePanel .zp-info.zp-sel,#zodiacoLunarPanel .zp-info.zp-sel," +
      ".zp-info[aria-pressed=true]{border:2px solid #6ecbff!important;" +
      "color:#dff3ff!important;background:rgba(110,203,255,.32)!important;" +
      "box-shadow:0 0 0 1px #6ecbff inset,0 0 9px rgba(110,203,255,.55)!important;" +
      "font-weight:700}" +
      ".zp-search-hit[aria-pressed=true]{background:rgba(110,203,255,.30)!important;" +
      "color:#dff3ff!important}" +
      ".zp-signs{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));" +
      "gap:4px;margin-top:6px}" +
      ".zp-signs .zp-info{margin:0}" +
      ".zp-note{font-size:11.5px;line-height:1.45;color:var(--muted,#99a);margin:6px 0}" +
      ".zp-current{color:#ffe58a}" +
      /* Toggles: 2 colunas só se couber; em painel estreito viram 1 coluna,
         com texto inteiro, sem truncar nem ficar vertical. */
      ".zp-toggles{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:5px}" +
      ".zp-toggle{display:flex;align-items:center;gap:8px;min-height:42px;" +
      "padding:7px 9px;border:1px solid var(--line,#445);border-radius:9px;" +
      "background:var(--bg,transparent);font-size:12.5px;line-height:1.3;cursor:pointer}" +
      ".zp-toggle input{width:18px;height:18px;margin:0;flex:0 0 auto;" +
      "accent-color:#6ecbff;cursor:pointer}" +
      ".zp-toggle span{flex:1 1 auto;min-width:0;overflow-wrap:break-word;" +
      "white-space:normal}" +
      ".zp-toggle:has(input:checked){border-color:#6ecbff;color:#bfe9ff;" +
      "background:rgba(110,203,255,.16);box-shadow:0 0 0 1px #6ecbff inset}" +
      ".zp-big{font-size:18px;margin:6px 0;color:#ffe9b8}" +
      ".zp-days{display:grid;grid-template-columns:repeat(4,1fr);gap:2px;" +
      "font-size:11px;color:var(--muted,#99a);margin:6px 0}" +
      ".zp-arch{border:1px solid var(--line,#445);border-radius:10px;" +
      "padding:8px;margin:6px 0}" +
      ".zp-glyphrow{display:flex;gap:10px;align-items:center}" +
      ".zp-vigesimal{display:flex;flex-direction:column;align-items:center;" +
      "gap:3px;min-width:44px}" +
      ".zp-dots{display:flex;gap:4px;min-height:9px}" +
      ".zp-dot{width:9px;height:9px;border-radius:50%;background:#ffe58a;" +
      "box-shadow:0 0 5px rgba(255,229,138,.9)}" +
      ".zp-bar{width:42px;height:7px;border-radius:4px;background:#ffe58a;" +
      "box-shadow:0 0 5px rgba(255,229,138,.7)}" +
      ".zp-archname{font-size:15px;margin:2px 0;color:#ffe9b8}" +
      ".zp-luz{font-size:12px;margin:6px 0;color:#ffe9b8}" +
      ".zp-sombra{font-size:12px;margin:6px 0;color:#b49bdc}" +
      "#zodiacoInterp,.zp-interp{white-space:pre-wrap;font-size:12px;margin-top:6px}";
    document.head.appendChild(style);

    panel = document.createElement("div");
    panel.id = "zodiacoPacotePanel";
    /* Camadas sanfona (Yank 17:23): tradições uma embaixo da outra,
       por camada. Cada camada tem dois gestos separados:
       - botão do nome (✓/○): selecionar/desselecionar no céu, azul;
       - barrinha ▸/▾: abrir/fechar as opções, sem selecionar nada.
       Fechar não desseleciona; abrir não seleciona. Maia mora no
       Lunar; Chinês aparece nos dois, seleção sincronizada. */
    function layerRow(key, tradId, label, color, icon) {
      var wrap = document.createElement("div");
      wrap.className = "zp-layer";
      wrap.style.setProperty("--zp-c", color);
      var head = document.createElement("div");
      head.className = "zp-layer-head";
      var sel;
      if (tradId) {
        sel = document.createElement("button");
        sel.type = "button";
        sel.className = "zp-layer-sel";
        sel.dataset.layerSelect = tradId;
        sel.setAttribute("aria-pressed", String(state.compare.has(tradId)));
        sel.title = "Selecionar/desselecionar TUDO de " + label +
          " no céu (azul = selecionado). Para um item só, abra na " +
          "seta ▸ e escolha. Sobrepõe sem apagar as outras.";
        sel.onclick = function () { toggleTradition(tradId); };
        var check = document.createElement("span");
        check.className = "zp-check"; check.dataset.check = tradId;
        check.setAttribute("aria-hidden", "true");
        check.textContent = state.compare.has(tradId) ? "✓" : "○";
        sel.appendChild(check);
      } else {
        sel = document.createElement("div");
        sel.className = "zp-layer-sel";
        sel.title = "Opções gerais do Zodíaco (a seleção fica nos " +
          "toggles e signos dentro da camada)";
      }
      var ico = document.createElement("span");
      ico.className = "zp-ico"; ico.setAttribute("aria-hidden", "true");
      ico.textContent = icon;
      var nameEl = document.createElement("span");
      nameEl.className = "zp-layer-name";
      nameEl.textContent = label;
      sel.append(ico, nameEl);
      var open = document.createElement("button");
      open.type = "button";
      open.className = "zp-layer-open";
      open.dataset.layerOpen = key;
      open.setAttribute("aria-expanded",
        String(state.openLayers.has(key)));
      open.setAttribute("aria-label",
        "Abrir/fechar opções de " + label);
      open.title = "Abrir/fechar as opções de " + label +
        " — abrir não seleciona, fechar não desseleciona";
      open.textContent = state.openLayers.has(key) ? "▾" : "▸";
      open.onclick = function () { toggleLayerOpen(key); };
      head.append(sel, open);
      var body = document.createElement("div");
      body.className = "zp-sub zp-layer-body";
      body.dataset.layerBody = key;
      body.style.setProperty("--zp-c", color);
      body.hidden = !state.openLayers.has(key);
      setEgregore(body, tradId);
      wrap.append(head, body);
      return { wrap: wrap, body: body };
    }
    function toggleGrid(keys) {
      var grid = document.createElement("div");
      grid.className = "zp-toggles";
      TOGGLES.filter(function (t) { return keys.indexOf(t[0]) >= 0; })
        .forEach(function (t) {
          var label = document.createElement("label");
          label.className = "zp-toggle";
          label.title = t[3] || t[1];
          var box = document.createElement("input");
          box.type = "checkbox"; box.dataset.zpToggle = t[0];
          box.setAttribute("aria-label", t[3] || t[1]);
          box.checked = toggleValue(t[0]);
          box.onchange = function () { setToggle(t[0], box.checked); };
          var text = document.createElement("span");
          text.textContent = t[1];
          label.append(box, text);
          grid.appendChild(label);
        });
      return grid;
    }

    panel.appendChild(note("Camadas: clicar no nome seleciona TUDO " +
      "daquela camada no céu, desenho inteiro na cor (azulzinho); " +
      "clicar de novo desliga tudo dela. A seta ▸/▾ só abre/fecha as " +
      "opções, sem selecionar — item específico é abrindo e " +
      "escolhendo um. Sobreponha quantas quiser para comparar."));
    var layers = document.createElement("div");
    layers.className = "zp-layers";
    panel.appendChild(layers);

    /* Camada Zodíaco: opções gerais do céu zodiacal. */
    var zLayer = layerRow("zodiaco", "zodiaco", "Zodíaco", "#c4a1f0", "✦");
    var zBox = zLayer.body; zBox.id = "zpZodiacoBox";
    zBox.appendChild(note("Opções do Zodíaco — valem para o céu inteiro. " +
      "Três camadas separadas: Nomes (rótulo), Símbolos (glifo) e Arte " +
      "do bicho (desenho, esquemático onde ainda não há arte final) — " +
      "cada uma liga/desliga sozinha, em todas as tradições. Brilho: " +
      "o desenho inteiro entra na cor da tradição/seleção, preenchido " +
      "e contornado luminoso — sem círculo em volta. Onde só há " +
      "ponto/corpo sem desenho (Sol, Lua, planeta, lugar), fica só " +
      "um marcador discreto e o símbolo na cor."));
    zBox.appendChild(toggleGrid(
      ["ecliptica", "nomes", "glifos", "arte", "asterismo"]));
    zBox.appendChild(note("Subpasta dos 12 signos/constelações: " +
      "selecione só uma e deixe ela lá; somar o Dragão chinês ou uma " +
      "constelação Tupi não apaga esta."));
    var zSigns = document.createElement("div");
    zSigns.className = "zp-signs"; zSigns.id = "zpZodiacoSigns";
    SIGNS.forEach(function (name, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "zp-info";
      b.dataset.zpSign = i;
      b.textContent = SIGN_GLYPH[i] + " " + name;
      b.onclick = function () { toggleSelect("sign:" + i); };
      zSigns.appendChild(b);
    });
    zBox.appendChild(zSigns);
    var actions = document.createElement("div");
    actions.className = "zp-tabs";
    var all = document.createElement("button");
    all.type = "button"; all.textContent = "Selecionar tudo";
    all.onclick = function () {
      TOGGLES.forEach(function (t) {
        if (t[2]) setNative(t[2], true); else state[t[0]] = true;
      });
      refresh();
    };
    var clear = document.createElement("button");
    clear.type = "button"; clear.textContent = "Limpar seleção";
    clear.title = "Apaga seleções do céu; grade/Novas Terras é camada separada e continua como está"; clear.textContent = "Limpar seleção (grade fica)";
    clear.onclick = function () {
      state.selected.clear(); state.searchGlow = null;
      state.compare.clear(); state.items.clear(); hideConsult(); refresh();
    };
    actions.append(all, clear);
    zBox.appendChild(actions);
    layers.appendChild(zLayer.wrap);

    /* Uma camada sanfona por tradição, cada uma com suas opções
       dentro dela (Hindu + Chinês abertos juntos, sem recolher). */
    [["ocidental", "Ocidental · tropical", "#6ecbff", "✚"],
     ["hindu", "Hindu · védico", "#ffb86b", "ॐ"],
     ["chines", "China · Chinês", "#ff8a8a", "龍"],
     ["tupi", "Tupi-Guarani", "#7cfc9a", "❧"],
     ["mesopotamia", "Mesopotâmia · Enki/Ea", "#2dd4bf", "𒀭"],
     ["egito", "Egito · decanos", "#f2c14e", "☥"],
     ["lugares", "Lugares de observação", "#e3adff", "◎"]]
      .forEach(function (t) {
        var layer = layerRow(t[0], t[0], t[1], t[2], t[3]);
        if (t[0] === "ocidental") {
          var ocBox = document.createElement("div");
          ocBox.id = "zpOcidentalBox";
          ocBox.appendChild(note("Opções do Ocidental · tropical:"));
          ocBox.appendChild(toggleGrid(["casas", "aspectos"]));
          layer.body.appendChild(ocBox);
        }
        var info = document.createElement("div");
        info.dataset.layerInfo = t[0];
        layer.body.appendChild(info);
        if (t[0] === "ocidental") {
          infoBox = info;
          interpBox = document.createElement("div");
          interpBox.id = "zodiacoInterp";
          layer.body.appendChild(interpBox);
        }
        layers.appendChild(layer.wrap);
      });

    /* Lunar: tudo que é lunar mora aqui, também em camadas sanfona.
       Maia · Tzolk'in e Chinês lunissolar (linkado com Mapas
       Astrais: mesma seleção azul, abrir/fechar independente). */
    var lunarHost = $("reLunar");
    if (lunarHost && !$("zodiacoLunarPanel")) {
      var lunarPanel = document.createElement("div");
      lunarPanel.id = "zodiacoLunarPanel";
      lunarPanel.appendChild(note("Lunar — ciclos da Lua e calendários " +
        "lunares/lunissolares, em camadas: nome seleciona no céu, " +
        "barrinha ▸/▾ abre/fecha as opções. Maia · Tzolk’in mora aqui; " +
        "o Chinês, lunissolar, também, linkado com Mapas Astrais."));
      var lunarLayers = document.createElement("div");
      lunarLayers.className = "zp-layers";
      lunarPanel.appendChild(lunarLayers);
      [["maia", "Maia · Tzolk’in", "#ffe58a", "▲"],
       ["chines", "China · lunissolar", "#ff8a8a", "龍"]]
        .forEach(function (t) {
          var layer = layerRow("lunar:" + t[0], t[0], t[1], t[2], t[3]);
          var info = document.createElement("div");
          info.dataset.layerInfo = t[0];
          layer.body.appendChild(info);
          if (t[0] === "maia") {
            infoBoxLunar = info;
            interpBoxLunar = document.createElement("div");
            interpBoxLunar.className = "zp-interp";
            layer.body.appendChild(interpBoxLunar);
          }
          lunarLayers.appendChild(layer.wrap);
        });
      var nativeLunar = $("rcLunar");
      if (nativeLunar && nativeLunar.parentNode === lunarHost)
        lunarHost.insertBefore(lunarPanel, nativeLunar);
      else lunarHost.appendChild(lunarPanel);
    }

    var astral = $("rbAstral");
    if (astral && astral.parentNode === host) host.insertBefore(panel, astral);
    else host.appendChild(panel);
    return true;
  }

  function syncPanel() {
    if (!panel) return;
    /* Sanfona: azul/✓ = selecionado no céu; ▾/▸ = opções abertas.
       Os dois estados são independentes, em Mapas e no Lunar. */
    document.querySelectorAll("[data-layer-select]").forEach(function (b) {
      var on = state.compare.has(b.dataset.layerSelect);
      b.classList.toggle("zp-sel", on);
      b.setAttribute("aria-pressed", String(on));
    });
    document.querySelectorAll("[data-check]").forEach(function (c) {
      c.textContent = state.compare.has(c.dataset.check) ? "✓" : "○";
    });
    document.querySelectorAll("[data-layer-open]").forEach(function (b) {
      var open = state.openLayers.has(b.dataset.layerOpen);
      b.setAttribute("aria-expanded", String(open));
      b.textContent = open ? "▾" : "▸";
    });
    document.querySelectorAll("[data-layer-body]").forEach(function (body) {
      body.hidden = !state.openLayers.has(body.dataset.layerBody);
    });
    panel.querySelectorAll("[data-zp-sign]").forEach(function (b) {
      var on = state.selected.has("sign:" + b.dataset.zpSign);
      b.classList.toggle("zp-sel", on);
      b.setAttribute("aria-pressed", String(on));
    });
    panel.querySelectorAll("[data-zp-toggle]").forEach(function (box) {
      box.checked = toggleValue(box.dataset.zpToggle);
    });
    /* Itens individuais (animais, constelações, lugares…): azul e
       aria-pressed sempre sincronizados com o estado, em qualquer
       camada onde o botão estiver. */
    document.querySelectorAll("[data-zp-item]").forEach(function (b) {
      var id = b.dataset.zpItem;
      var on = state.items.has(id) || state.selected.has(id);
      b.classList.toggle("zp-sel", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }

  /* Opções de cada camada renderizadas dentro dela (aberta ou
     fechada): abrir/fechar só mostra/recolhe, sem redesenhar o céu. */
  function renderLayerInfos(date) {
    document.querySelectorAll("[data-layer-info]").forEach(function (info) {
      renderInfoInto(info, info.dataset.layerInfo, date);
    });
  }
  var lastSig = "";
  function refresh() {
    var date = simulatedDate();
    compute(date);
    drawSvg();
    renderLayerInfos(date);
    renderInterp();
    syncPanel();
  }
  function tick() {
    pruneOldClock();
    hookSearch();
    if (!buildPanel()) return;
    var first = document.querySelector("#stars circle");
    var sig = [($("inputFullDate") || {}).value,
      ($("inputExactTime") || {}).value,
      ($("inputYear") || {}).value, ($("inputMonth") || {}).value,
      ($("inputDay") || {}).value, ($("timeSlider") || {}).value,
      ($("observerLat") || {}).value, ($("observerLon") || {}).value,
      first ? first.getAttribute("cx") : "",
      document.querySelectorAll("#planetLayer circle").length, ($("reDateSummary")||{}).textContent||"", ($("rcLunarOut")||{}).textContent||"",
      TOGGLES.map(function (t) { return toggleValue(t[0]) ? 1 : 0; }).join("")
    ].join("|");
    if (sig !== lastSig) { lastSig = sig; refresh(); } else { renderLayerInfos(simulatedDate()); }
  }

  document.addEventListener("change", function () { lastSig = ""; });
  document.addEventListener("input", function (e) {
    if (e.target && /input(FullDate|ExactTime|Year|Month|Day)|timeSlider/
      .test(e.target.id || "")) { lastSig = ""; setTimeout(tick, 0); }
  });
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", tick);
  else tick();
  setInterval(tick, 900);

  window.AtlasZodiaco = {
    refresh: refresh,
    selected: function () { return Array.from(state.selected); },
    select: toggleSelect,
    compare: function () { return Array.from(state.compare); },
    toggleTradition: toggleTradition,
    openLayers: function () { return Array.from(state.openLayers); },
    toggleLayerOpen: toggleLayerOpen,
    items: function () { return Array.from(state.items); },
    toggleItem: toggleItem,
    layers: function () {
      return { nomes: state.nomes, simbolos: state.glifos,
        arte: state.arte };
    },
    setLayer: function (key, on) {
      if (key === "simbolos") key = "glifos";
      if (["nomes", "glifos", "arte"].indexOf(key) >= 0)
        setToggle(key, !!on);
    },
    maya: function (date) { return mayaInfo(date || simulatedDate()); },
    search: function (term) {
      var hits = searchMatches(term);
      if (hits.length) pickSearch(hits[0]);
      return hits.map(function (h) { return h.label; });
    },
    references: function () {
      return { mesopotamia: MESO_ITEMS.map(function (i) { return i[1]; }),
        decanos: DECANS.slice(),
        lugares: PLACES.map(function (i) { return i[1]; }) };
    },
    chineseYear: function (date) { return chineseYear(date || simulatedDate()); },
    searchGlow: function () {
      return state.searchGlow ? state.searchGlow.label : null;
    },
    consult: function () { return consultCardId; },
    consultCard: function (entry) { return consultForEntry(entry); }
  };
})();
