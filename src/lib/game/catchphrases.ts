import type { CatchphraseState } from "./types";

export type PhraseSeed = { id: string; text: string; over: number };

/** Named roster only. Locals and later arrivals start with nothing. */
export const PHRASE_SEEDS: PhraseSeed[] = [
  { id: "hammer-nash", text: "DRIVE IT IN", over: 38 },
  { id: "rio-vane", text: "LIGHTS OUT", over: 22 },
  { id: "doc-crowe", text: "LEARN THE HOLD", over: 58 },
  { id: "riley-dunn", text: "TOO FAST", over: 8 },
  { id: "mara-vale", text: "PRECISION", over: 12 },
  { id: "jonah-pike", text: "ANVIL DOWN", over: 10 },
  { id: "sable-quinn", text: "BLACK ICE", over: 28 },
  { id: "el-sol", text: "SOL AZUL", over: 62 },
  { id: "brick-hollis", text: "SHIFT CHANGE", over: 25 },
  { id: "vesper-kane", text: "VELVET KNIFE", over: 48 },
  { id: "cole-brennan", text: "I DREW THE FINISH", over: 74 },
  { id: "onyx-rhodes", text: "LIGHTS. CAMERA.", over: 66 },
  { id: "dante-crowe", text: "BLOODLINE", over: 40 },
  { id: "kaito-mori", text: "JUNIOR HEAVY", over: 36 },
  { id: "rex-calder", text: "CALDER TIME", over: 58 },
  { id: "nova-finch", text: "SUPERNOVA", over: 51 },
  { id: "lucky-stiles", text: "BAD BEAT", over: 33 },
  { id: "yelena-volk", text: "VOLKOVA", over: 44 },
  { id: "gage-harlan", text: "ONE MORE SONG", over: 68 },
  { id: "mercy-graves", text: "NO MERCY", over: 41 },
  { id: "captain-redd", text: "ANCHOR DOWN", over: 36 },
  { id: "priestess-vale", text: "LAST RITES", over: 47 },
  { id: "iron-mike-foley", text: "PUT IN THE MILES", over: 30 },
  { id: "chris-lane", text: "LOOK AT ME", over: 6 },
  { id: "kit-brennan", text: "WATCH THE HANDS", over: 8 },
  { id: "tess-harlan", text: "HEARTLAND TOUGH", over: 18 },
  { id: "wren-cole", text: "STAY MEAN", over: 16 },
  { id: "dana-rook", text: "ROOK HOUSE", over: 20 },
  { id: "marisol-peck", text: "PECKING ORDER", over: 24 },
  { id: "lila-lang", text: "TERRITORY TOUGH", over: 29 },
  { id: "annie-voss", text: "VOSS IT", over: 21 },
  { id: "rosa-sol", text: "ARRIBA", over: 44 },
  { id: "ivy-sane", text: "GET WELL", over: 19 },
  { id: "thea-quinn", text: "SAY IT", over: 17 },
  { id: "nia-cross", text: "CROSSROADS", over: 26 },
  { id: "celeste-ash", text: "ASHFALL", over: 55 },
  { id: "irina-volk", text: "THE OTHER CREW", over: 42 },
  { id: "atlas-kane", text: "MOVE THE EARTH", over: 62 },
  { id: "king-solomon", text: "BOW TO THE KING", over: 70 },
  { id: "nolan-croft", text: "WORLD TITLE TALK", over: 66 },
  { id: "seraphine-quinn", text: "UNBLINKING", over: 54 },
  { id: "canon-blake", text: "LIGHTS ON", over: 58 },
  { id: "vanessa-gold", text: "GO GOLD", over: 52 },
  { id: "jaguar-oro", text: "ORO", over: 48 },
  { id: "el-terremoto", text: "TERREMOTO", over: 72 },
  { id: "smoked-joe", text: "LIGHT IT", over: 64 },
  { id: "wes-million", text: "PAY ME", over: 76 },
  { id: "mako-sato", text: "FIRST EDITION", over: 60 },
  { id: "goldie-march", text: "GOLD STANDARD", over: 68 },
  { id: "edwin-harrow", text: "SPORTS LIKE", over: 36 },
  { id: "maeve-quinlan", text: "VELVET", over: 40 },
  { id: "cassie-fair", text: "FAIR CATCH", over: 28 },
  { id: "ryo-takeda", text: "STRONG STYLE", over: 44 },
  { id: "dorian-flint", text: "THE APPOINTMENT", over: 58 },
  { id: "iron-otto", text: "THE FOUNDRY", over: 66 },
  { id: "mama-oro", text: "LA MASCARA", over: 70 },
  { id: "silk-harper", text: "STAND UP", over: 62 },
  { id: "bishop-kane", text: "AMEN", over: 64 },
  { id: "dusty-harlan", text: "BOOK IT", over: 68 },
  { id: "rio-plata", text: "PLATA", over: 66 },
  { id: "jackie-march", text: "SPORTS LIKE", over: 54 },
  { id: "dutch-hale", text: "TEXAS FOREVER", over: 60 },
  { id: "boomer-tate", text: "GOAL LINE", over: 48 },
  { id: "wreck-colton", text: "WRECKED", over: 50 },
  { id: "takeo-mori", text: "OLDER BROTHER", over: 52 },
  { id: "hugo-brandt", text: "EUROPEAN HOUR", over: 50 },
  { id: "viktor-volk", text: "THE OTHER CREW", over: 56 },
  { id: "shane-vickers", text: "BETWEEN OFFICES", over: 38 },
  { id: "ocho-loco", text: "OCHO LOCO", over: 80 },
  { id: "grant-hughes", text: "I'M A HUGHES DEAL", over: 76 },
  { id: "travis-black", text: "1-STAR SAVIOR", over: 54 },
  { id: "james-jones", text: "YOU OWE ME", over: 48 },
  { id: "ryan-majors", text: "HIGHEST SPEEDS", over: 36 },
  { id: "kt-edwards", text: "EXCEPTIONAL", over: 40 },
  { id: "gia-west", text: "LAST CALL", over: 58 },
  { id: "holiday-mars", text: "MARS ATTACK", over: 50 },
  { id: "rj-all-day", text: "ALL DAY", over: 14 },
];

const BY_ID = new Map(PHRASE_SEEDS.map((p) => [p.id, p]));

export function phraseFor(id: string): CatchphraseState | null {
  const seed = BY_ID.get(id);
  if (!seed) return null;
  return {
    text: seed.text,
    over: seed.over,
    hits: Math.max(0, Math.round(seed.over / 6)),
  };
}

export function phraseBlurb(over: number): string {
  if (over >= 75) return "The crowd owns this line. They start it before the wrestler does.";
  if (over >= 48) return "Getting over. You'll hear it back on a hot night.";
  if (over >= 25) return "They say it. The building has not decided yet.";
  if (over > 0) return "A line. Not a chant.";
  return "No catchphrase on file.";
}
