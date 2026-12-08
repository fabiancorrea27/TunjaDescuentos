// The closed lists the restaurant form offers. They exist so the directory and
// the public filter never show two spellings of the same place: free text gave
// "Norte", "norte" and "nor-oriental" as three different filters.
//
// Values are stored lowercase, matching what a person types into the filter URL.

// The zones are the coarse buckets the public filter groups by. There are five,
// deliberately: with one value per neighbourhood, a catalogue of 27 restaurants
// renders almost one filter link each and stops filtering anything.
export const TUNJA_ZONES = [
  { value: "centro", label: "Centro" },
  { value: "norte", label: "Norte" },
  { value: "oriente", label: "Oriente" },
  { value: "occidente", label: "Occidente" },
  { value: "sur", label: "Sur" },
] as const;

// The 145 urban neighbourhoods of Tunja, taken from the Alcaldía's open dataset
// (datos.gov.co, 4ryc-k7fx, división político-administrativa de 2022). Each one
// carries the zone it belongs to, so picking a neighbourhood also decides the
// filter bucket and the two can never disagree.
//
// The dataset numbers its sectors 1-10 instead of naming them, so the sector to
// zone mapping below is the one judgement in this file. It was read off the
// centroid of each sector's coordinates: 5 is the centre, 1-2 the south, 3-4 the
// east, 6 the west and 7-10 the north.
//
// Do not reorder by hand. The dropdown groups these by zone, in the order above.
export const TUNJA_NEIGHBOURHOODS = [
  { value: "20-de-julio", label: "20 de Julio", zone: "occidente" },
  { value: "alameda", label: "Alameda", zone: "norte" },
  { value: "alameda-del-bosque", label: "Alameda del Bosque", zone: "norte" },
  { value: "alcala-real", label: "Alcalá Real", zone: "norte" },
  { value: "altagracia", label: "Altagracia", zone: "norte" },
  { value: "altamira", label: "Altamira", zone: "occidente" },
  { value: "altos-de-cooservicios", label: "Altos de Cooservicios", zone: "oriente" },
  { value: "altos-de-la-maria", label: "Altos de La María", zone: "occidente" },
  { value: "altos-de-san-martin", label: "Altos de San Martín", zone: "norte" },
  { value: "altos-de-suamox", label: "Altos de Suamox", zone: "norte" },
  { value: "altos-del-triunfo", label: "Altos del Triunfo", zone: "sur" },
  { value: "antonia-santos", label: "Antonia Santos", zone: "sur" },
  { value: "aquimin", label: "Aquimin", zone: "centro" },
  { value: "arboleda", label: "Arboleda", zone: "norte" },
  { value: "asis-boyacense", label: "Asís Boyacense", zone: "norte" },
  { value: "avenida-circunvalar", label: "Avenida Circunvalar", zone: "oriente" },
  { value: "belalcazar", label: "Belalcázar", zone: "occidente" },
  { value: "bello-horizonte", label: "Bello Horizonte", zone: "occidente" },
  { value: "bochica", label: "Bochica", zone: "oriente" },
  { value: "bolivar", label: "Bolívar", zone: "sur" },
  { value: "buenavista", label: "Buenavista", zone: "norte" },
  { value: "caminitos-de-oicata", label: "Caminitos de Oicatá", zone: "norte" },
  { value: "canapro", label: "Canapro", zone: "norte" },
  { value: "capitolio", label: "Capitolio", zone: "norte" },
  { value: "centenario", label: "Centenario", zone: "sur" },
  { value: "centro", label: "Centro", zone: "centro" },
  { value: "ciudad-jardin", label: "Ciudad Jardín", zone: "sur" },
  { value: "ciudadela-comfaboy", label: "Ciudadela Comfaboy", zone: "norte" },
  { value: "coeducadores", label: "Coeducadores", zone: "norte" },
  { value: "colinas-del-norte", label: "Colinas del Norte", zone: "norte" },
  { value: "colinas-del-zue", label: "Colinas del Zue", zone: "norte" },
  { value: "compes", label: "Compes", zone: "norte" },
  {
    value: "condominio-seminario-parque",
    label: "Condominio Seminario Parque",
    zone: "norte",
  },
  { value: "cooservicios", label: "Cooservicios", zone: "oriente" },
  { value: "curubal", label: "Curubal", zone: "oriente" },
  { value: "dona-eva", label: "Doña Eva", zone: "oriente" },
  { value: "dona-leonilde", label: "Doña Leonilde", zone: "sur" },
  { value: "el-bosque", label: "El Bosque", zone: "centro" },
  { value: "el-carmen", label: "El Carmen", zone: "occidente" },
  { value: "el-consuelo", label: "El Consuelo", zone: "centro" },
  { value: "el-dorado", label: "El Dorado", zone: "oriente" },
  { value: "el-milagro", label: "El Milagro", zone: "occidente" },
  { value: "el-poblado", label: "El Poblado", zone: "norte" },
  { value: "el-rodeo", label: "El Rodeo", zone: "oriente" },
  { value: "el-topo", label: "El Topo", zone: "sur" },
  { value: "el-triunfo", label: "El Triunfo", zone: "sur" },
  { value: "estancia-el-roble", label: "Estancia El Roble", zone: "norte" },
  { value: "florencia", label: "Florencia", zone: "norte" },
  { value: "fuente-higueras", label: "Fuente Higueras", zone: "oriente" },
  { value: "hunza", label: "Hunza", zone: "oriente" },
  { value: "jordan", label: "Jordán", zone: "oriente" },
  { value: "jorge-eliecer-gaitan", label: "Jorge Eliécer Gaitán", zone: "occidente" },
  { value: "jose-antonio-galan", label: "José Antonio Galán", zone: "norte" },
  { value: "jose-joaquin-camacho", label: "José Joaquín Camacho", zone: "norte" },
  { value: "kennedy", label: "Kennedy", zone: "occidente" },
  { value: "la-calleja", label: "La Calleja", zone: "occidente" },
  { value: "la-colina", label: "La Colina", zone: "norte" },
  { value: "la-esmeralda", label: "La Esmeralda", zone: "norte" },
  { value: "la-florida", label: "La Florida", zone: "sur" },
  { value: "la-fuente", label: "La Fuente", zone: "occidente" },
  { value: "la-gran-reserva", label: "La Gran Reserva", zone: "norte" },
  { value: "la-granja", label: "La Granja", zone: "norte" },
  { value: "la-maria", label: "La María", zone: "occidente" },
  { value: "la-perla", label: "La Perla", zone: "sur" },
  { value: "la-sierra", label: "La Sierra", zone: "sur" },
  { value: "las-americas", label: "Las Américas", zone: "sur" },
  { value: "las-nieves", label: "Las Nieves", zone: "centro" },
  { value: "las-quintas", label: "Las Quintas", zone: "norte" },
  { value: "libertador", label: "Libertador", zone: "sur" },
  { value: "liduena", label: "Lidueña", zone: "centro" },
  { value: "lirio-real", label: "Lirio Real", zone: "norte" },
  { value: "lombardia", label: "Lombardía", zone: "norte" },
  { value: "los-cojines", label: "Los Cojines", zone: "occidente" },
  { value: "los-cristales", label: "Los Cristales", zone: "norte" },
  { value: "los-lanceros", label: "Los Lanceros", zone: "oriente" },
  { value: "los-muiscas", label: "Los Muiscas", zone: "norte" },
  { value: "los-patriotas", label: "Los Patriotas", zone: "oriente" },
  { value: "los-rosales", label: "Los Rosales", zone: "norte" },
  { value: "los-trigales", label: "Los Trigales", zone: "occidente" },
  { value: "los-urapanes", label: "Los Urapanes", zone: "norte" },
  { value: "maldonado", label: "Maldonado", zone: "centro" },
  { value: "manantial", label: "Manantial", zone: "norte" },
  { value: "manantial-del-norte", label: "Manantial del Norte", zone: "norte" },
  { value: "manzanarez", label: "Manzanarez", zone: "oriente" },
  { value: "mesopotamia", label: "Mesopotamia", zone: "norte" },
  { value: "mirador-de-oriente", label: "Mirador de Oriente", zone: "oriente" },
  { value: "mirador-escandinavo", label: "Mirador Escandinavo", zone: "sur" },
  { value: "montecarlo", label: "Montecarlo", zone: "norte" },
  { value: "nazareth", label: "Nazareth", zone: "sur" },
  { value: "nueva-santa-barbara", label: "Nueva Santa Bárbara", zone: "centro" },
  { value: "nueva-santa-catalina", label: "Nueva Santa Catalina", zone: "norte" },
  { value: "obrero", label: "Obrero", zone: "sur" },
  { value: "paraiso", label: "Paraíso", zone: "sur" },
  { value: "parque-de-los-martires", label: "Parque de los Mártires", zone: "centro" },
  { value: "parques-del-nogal", label: "Parques del Nogal", zone: "norte" },
  { value: "penitas", label: "Peñitas", zone: "oriente" },
  { value: "popular", label: "Popular", zone: "centro" },
  { value: "portal-de-hunzahua", label: "Portal de Hunzahua", zone: "norte" },
  { value: "portal-de-otono", label: "Portal de Otoño", zone: "oriente" },
  { value: "portales-de-mamore", label: "Portales de Mamoré", zone: "norte" },
  { value: "pozo-de-donato", label: "Pozo de Donato", zone: "norte" },
  { value: "prado-de-san-luis", label: "Prado de San Luis", zone: "oriente" },
  { value: "prados-de-alcala", label: "Prados de Alcalá", zone: "oriente" },
  { value: "prados-del-norte", label: "Prados del Norte", zone: "norte" },
  { value: "quince-de-mayo", label: "Quince de Mayo", zone: "norte" },
  { value: "reina-cecilia", label: "Reina Cecilia", zone: "norte" },
  { value: "remansos-de-santa-ines", label: "Remansos de Santa Inés", zone: "norte" },
  { value: "reserva-campestre", label: "Reserva Campestre", zone: "norte" },
  { value: "ricaurte", label: "Ricaurte", zone: "sur" },
  { value: "rincon-de-la-pradera", label: "Rincón de la Pradera", zone: "norte" },
  { value: "san-antonio", label: "San Antonio", zone: "oriente" },
  { value: "san-carlos", label: "San Carlos", zone: "sur" },
  { value: "san-francisco", label: "San Francisco", zone: "sur" },
  { value: "san-ignacio", label: "San Ignacio", zone: "centro" },
  { value: "san-laureano", label: "San Laureano", zone: "centro" },
  { value: "san-lazaro", label: "San Lázaro", zone: "occidente" },
  { value: "san-rafael", label: "San Rafael", zone: "norte" },
  { value: "santa-ana", label: "Santa Ana", zone: "norte" },
  { value: "santa-barbara", label: "Santa Bárbara", zone: "centro" },
  { value: "santa-catalina", label: "Santa Catalina", zone: "norte" },
  { value: "santa-elena", label: "Santa Elena", zone: "norte" },
  { value: "santa-ines", label: "Santa Inés", zone: "norte" },
  { value: "santa-lucia", label: "Santa Lucía", zone: "occidente" },
  { value: "santa-marta", label: "Santa Marta", zone: "oriente" },
  { value: "santa-rita", label: "Santa Rita", zone: "norte" },
  { value: "seminario-parque", label: "Seminario Parque", zone: "norte" },
  { value: "sol-de-oriente", label: "Sol de Oriente", zone: "oriente" },
  { value: "suamox", label: "Suamox", zone: "norte" },
  { value: "suarez", label: "Suárez", zone: "centro" },
  { value: "surinama", label: "Surinama", zone: "sur" },
  { value: "tejares-del-norte", label: "Tejares del Norte", zone: "norte" },
  { value: "terrazas-de-santa-ines", label: "Terrazas de Santa Inés", zone: "norte" },
  { value: "torres-de-neuchatel", label: "Torres de Neuchâtel", zone: "norte" },
  { value: "trinidad", label: "Trinidad", zone: "sur" },
  { value: "tunjuelito", label: "Tunjuelito", zone: "sur" },
  { value: "urazandy", label: "Urazandy", zone: "sur" },
  { value: "ventus", label: "Ventus", zone: "norte" },
  { value: "villa-bachue", label: "Villa Bachué", zone: "oriente" },
  { value: "villa-luz", label: "Villa Luz", zone: "norte" },
  { value: "villa-toledo", label: "Villa Toledo", zone: "norte" },
  { value: "villa-universitaria", label: "Villa Universitaria", zone: "norte" },
  { value: "villas-del-lago", label: "Villas del Lago", zone: "norte" },
  { value: "villas-del-norte", label: "Villas del Norte", zone: "norte" },
  { value: "villita", label: "Villita", zone: "norte" },
  { value: "xativilla", label: "Xativilla", zone: "oriente" },
] as const;

export const RESTAURANT_CATEGORIES = [
  { value: "hamburguesas", label: "Hamburguesas" },
  { value: "pizza", label: "Pizza" },
  { value: "comida rápida", label: "Comida rápida" },
  { value: "parrilla", label: "Parrilla" },
  { value: "carnes", label: "Carnes" },
  { value: "sushi", label: "Sushi" },
  { value: "mariscos", label: "Mariscos" },
  { value: "italiana", label: "Italiana" },
  { value: "cafetería", label: "Cafetería" },
  { value: "postres", label: "Postres" },
  { value: "panadería", label: "Panadería" },
  { value: "comida saludable", label: "Comida saludable" },
  { value: "restaurante", label: "Restaurante" },
] as const;

export type TunjaZone = (typeof TUNJA_ZONES)[number]["value"];
export type TunjaNeighbourhood = (typeof TUNJA_NEIGHBOURHOODS)[number]["value"];
export type RestaurantCategory = (typeof RESTAURANT_CATEGORIES)[number]["value"];

export function findNeighbourhood(
  value: string | null,
): (typeof TUNJA_NEIGHBOURHOODS)[number] | undefined {
  if (value === null) {
    return undefined;
  }
  return TUNJA_NEIGHBOURHOODS.find((option) => option.value === value);
}

// The stored slug is what the filter URL carries; a card has to show "Peñitas",
// not "penitas". An unknown value (a row saved before the list existed) falls
// back to the raw string rather than disappearing.
export function neighbourhoodLabel(value: string | null): string | null {
  if (value === null) {
    return null;
  }
  return findNeighbourhood(value)?.label ?? value;
}

// The dropdown is grouped by zone, so it reads as a map instead of an
// alphabetical wall of 145 names.
export function neighbourhoodsByZone(): {
  zone: (typeof TUNJA_ZONES)[number];
  options: { value: string; label: string }[];
}[] {
  return TUNJA_ZONES.map((zone) => ({
    zone,
    options: TUNJA_NEIGHBOURHOODS.filter((option) => option.zone === zone.value),
  }));
}
