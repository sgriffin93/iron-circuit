/** Fixed company history. Years are the years they worked that building. */

export interface AlumRun {
  promo: string;
  from: number;
  to: number;
}

export interface Alum {
  id: string;
  name: string;
  gender: "man" | "woman";
  /** A file exists at /portraits/{portraitId}.jpg */
  portraitId?: string;
  note: string;
  runs: AlumRun[];
}

const WOMEN_FROM: Record<string, number> = {
  wwa: 1972,
  lucha: 1970,
  hwa: 1978,
  ccw: 1984,
  aaw: 1995,
  nexus: 2002,
  pacific: 2008,
  steel: 2006,
  frontier: 2012,
  jsw: 2023,
  saloon: 2023,
  iva: 1982,
};

const FALLBACK_MEN = ["Walt", "Sonny", "Marv", "Dale", "Hank", "Reed", "Marco", "Ellis", "Arthur", "Lewis", "Sloan", "Ned", "Holt", "Russ", "Otis"];
const FALLBACK_WOMEN = ["Etta", "Ruthie", "Paula", "Leona", "Nora", "Dina", "Camila", "Donna", "Fran", "Faye", "Ada", "Cora", "Nia", "Hattie", "Perla"];
const FALLBACK_LAST = ["Briggs", "Calder", "Quinn", "Rourke", "Malloy", "Voss", "Park", "Greer", "Nash", "Shaw", "Solano", "Keene", "Crowe", "Paz", "Abe"];

function a(
  id: string,
  name: string,
  gender: "man" | "woman",
  note: string,
  runs: AlumRun[],
  portraitId?: string,
): Alum {
  return { id, name, gender, note, runs, portraitId };
}

export const ALUMNI: Alum[] = [
  a("red-calhoun", "Red Calhoun", "man", "First WWA champion, 1964-1972.", [{ promo: "wwa", from: 1963, to: 1976 }], "red-calhoun"),
  a("walt-briggs", "Walt Briggs", "man", "Tag man in the 1960s.", [{ promo: "wwa", from: 1964, to: 1974 }]),
  a("sonny-calder", "Sonny Calder", "man", "Mid-card heel, 1966-1978.", [{ promo: "wwa", from: 1966, to: 1979 }]),
  a("tom-pell", "Big Tom Pell", "man", "Drew the houses, 1969-1979.", [{ promo: "wwa", from: 1968, to: 1982 }], "tom-pell"),
  a("earl-nash", "Earl Voss", "man", "Four world title reigns.", [{ promo: "wwa", from: 1975, to: 1988 }]),
  a("lorraine-voss", "Lorraine Voss", "woman", "Women's champion, 1974-1982.", [{ promo: "wwa", from: 1972, to: 1986 }], "lorraine-voss"),
  a("etta-shaw", "Etta Shaw", "woman", "Women's tag, 1970s.", [{ promo: "wwa", from: 1974, to: 1984 }]),
  a("dutch-hale", "Dutch Hale", "man", "World champion in the 1980s.", [{ promo: "wwa", from: 1978, to: 1998 }], "dutch-hale"),
  a("iron-otto", "Iron Otto", "man", "Main event, 1982-1994.", [{ promo: "wwa", from: 1980, to: 1998 }], "iron-otto"),
  a("bishop-kane", "Bishop Kane", "man", "Heel, 1984-1998.", [{ promo: "wwa", from: 1982, to: 2001 }], "bishop-kane"),
  a("marv-quinn", "Marv Quinn", "man", "Tag title, three reigns.", [{ promo: "wwa", from: 1981, to: 1994 }]),
  a("dale-rourke", "Dale Rourke", "man", "Upper card through the 1980s.", [{ promo: "wwa", from: 1984, to: 1997 }]),
  a("tommy-chair", "Chair Rourke", "man", "Brought the furniture. Still on the tape.", [
    { promo: "wwa", from: 1984, to: 2004 },
    { promo: "steel", from: 2006, to: 2018 },
  ], "tommy-chair"),
  a("titus-silver", "Silverback Titus", "man", "Power match. Held gold in two companies.", [
    { promo: "wwa", from: 1986, to: 1997 },
    { promo: "aaw", from: 1998, to: 2016 },
  ], "titus-silver"),
  a("wes-million", "Million Dollar Wes", "man", "The grin sold tickets.", [
    { promo: "wwa", from: 1990, to: 1995 },
    { promo: "aaw", from: 1996, to: 2015 },
  ], "wes-million"),
  a("ruthie-park", "Ruthie Park", "woman", "Women's title, late 1980s.", [{ promo: "wwa", from: 1986, to: 1999 }]),
  a("magda-volk", "Magda Volk", "woman", "Women's champion in the 1990s.", [{ promo: "wwa", from: 1988, to: 2008 }], "magda-volk"),
  a("chris-voss", "Chris Voss", "man", "Television main event, 1996-2006.", [{ promo: "wwa", from: 1992, to: 2008 }]),
  a("paula-greer", "Paula Greer", "woman", "Women's tag, 1990s.", [{ promo: "wwa", from: 1994, to: 2009 }]),
  a("hank-malloy", "Hank Malloy", "man", "Upper card, 1998-2010.", [{ promo: "wwa", from: 1996, to: 2011 }]),
  a("leona-briggs", "Leona Briggs", "woman", "Women's champion, 2006-2012.", [{ promo: "wwa", from: 2004, to: 2018 }]),
  a("ward-nash", "Ward Nash", "man", "Last long reign before the current office.", [{ promo: "wwa", from: 2006, to: 2021 }]),
  a("greta-voss", "Greta Voss", "woman", "Women's title, 2014-2020.", [{ promo: "wwa", from: 2012, to: 2024 }]),

  a("beau-stiles", "Beau Stiles", "man", "Main event the year AAW opened.", [{ promo: "aaw", from: 1995, to: 2008 }], "beau-stiles"),
  a("glenn-ashford", "Glenn Ashford", "man", "Brother of Million Dollar Wes. One reign.", [{ promo: "aaw", from: 1995, to: 2006 }]),
  a("goldie-march", "Lady Gold", "woman", "Women's champion, 1998-2009.", [{ promo: "aaw", from: 1995, to: 2016 }], "goldie-march"),
  a("nora-hale", "Nora Hale", "woman", "Women's tag at the start.", [{ promo: "aaw", from: 1995, to: 2006 }]),
  a("lewis-croft", "Lewis Croft", "man", "Tag champion, 1999-2006.", [{ promo: "aaw", from: 1997, to: 2010 }]),
  a("dina-solano", "Dina Solano", "woman", "Upper card, 2003-2012.", [{ promo: "aaw", from: 2001, to: 2014 }]),
  a("eddie-park", "Eddie Park", "man", "Television heel, 2006-2016.", [{ promo: "aaw", from: 2004, to: 2018 }]),
  a("sloan-briggs", "Sloan Briggs", "man", "World title, 2011-2014.", [{ promo: "aaw", from: 2008, to: 2021 }]),
  a("cora-stiles", "Cora Stiles", "woman", "Women's champion, 2015-2019.", [{ promo: "aaw", from: 2012, to: 2023 }]),

  a("ren-abe", "Ren Abe", "man", "Dojo ace. Long matches.", [{ promo: "nexus", from: 2002, to: 2015 }], "ren-abe"),
  a("lena-abe", "Lena Abe", "woman", "Women's title the first year.", [{ promo: "nexus", from: 2002, to: 2012 }]),
  a("mako-sato", "Mako Sato", "woman", "Women's champion, 2006-2014.", [{ promo: "nexus", from: 2003, to: 2019 }], "mako-sato"),
  a("felix-brandt", "Felix Brandt", "man", "Tag title, 2007-2013.", [{ promo: "nexus", from: 2005, to: 2017 }]),
  a("evan-croft", "Evan Croft", "man", "Main event, 2010-2017.", [{ promo: "nexus", from: 2006, to: 2019 }]),
  a("mina-voss", "Mina Voss", "woman", "Long matches, 2011-2018.", [{ promo: "nexus", from: 2008, to: 2020 }]),
  a("ivan-croft", "Ivan Croft", "man", "Held the title twice.", [{ promo: "nexus", from: 2012, to: 2024 }]),
  a("sera-quinn", "Sera Quinn", "woman", "Women's title, 2016-2021.", [{ promo: "nexus", from: 2014, to: 2024 }]),

  a("mascara-antigua", "Máscara Antigua", "man", "First mask on the cards, 1966-1978.", [{ promo: "lucha", from: 1966, to: 1984 }], "mascara-antigua"),
  a("dona-paz", "Doña Paz", "woman", "Women's champion, 1972-1981.", [{ promo: "lucha", from: 1970, to: 1985 }]),
  a("tigre-de-oro", "Tigre de Oro", "man", "Held the title in the 1970s.", [{ promo: "lucha", from: 1972, to: 1988 }]),
  a("perla-soto", "Perla Soto", "woman", "Women's tag, 1970s.", [{ promo: "lucha", from: 1974, to: 1988 }]),
  a("rayo-negro", "Rayo Negro", "man", "Rival mask, 1981-1994.", [{ promo: "lucha", from: 1980, to: 1996 }]),
  a("rio-plata", "Río de Plata", "man", "Champion, 1986-2001.", [{ promo: "lucha", from: 1983, to: 2010 }], "rio-plata"),
  a("mama-oro", "Mama Oro", "woman", "Women's champion, 1990-2004.", [{ promo: "lucha", from: 1986, to: 2012 }], "mama-oro"),
  a("el-terremoto", "El Terremoto", "man", "Champion, 1992-2008.", [{ promo: "lucha", from: 1987, to: 2014 }], "el-terremoto"),
  a("flor-de-sal", "Flor de Sal", "woman", "Upper card, 1992-2004.", [{ promo: "lucha", from: 1990, to: 2006 }]),
  a("ciclon-sur", "Ciclón Sur", "man", "Title reign, 1998-2004.", [{ promo: "lucha", from: 1994, to: 2012 }]),
  a("estrella-roja", "Estrella Roja", "woman", "Women's champion, 2004-2012.", [{ promo: "lucha", from: 2000, to: 2016 }]),
  a("leon-plata", "León Plata", "man", "Champion, 2010-2018.", [{ promo: "lucha", from: 2006, to: 2022 }]),
  a("luna-paz", "Luna Paz", "woman", "Women's title, 2014-2021.", [{ promo: "lucha", from: 2010, to: 2023 }]),

  a("cal-harlan", "Cal Harlan", "man", "Opened the fairgrounds loop. Held the title.", [{ promo: "hwa", from: 1972, to: 1988 }], "cal-harlan"),
  a("red-malloy", "Red Malloy", "man", "Tag man, 1970s.", [{ promo: "hwa", from: 1973, to: 1985 }]),
  a("boone-adler", "Boone Adler", "man", "Heel, 1978-1988.", [{ promo: "hwa", from: 1976, to: 1990 }]),
  a("hattie-shaw", "Hattie Shaw", "woman", "Women's champion, 1980-1988.", [{ promo: "hwa", from: 1978, to: 1992 }]),
  a("etta-calder", "Etta Calder", "woman", "Women's tag, 1980s.", [{ promo: "hwa", from: 1979, to: 1993 }]),
  a("dusty-harlan", "Dusty Harlan", "man", "Booked the territory. Held the title.", [{ promo: "hwa", from: 1981, to: 2006 }], "dusty-harlan"),
  a("deacon-bell", "Deacon Bell", "man", "Main event, 1984-1998.", [{ promo: "hwa", from: 1981, to: 2004 }], "deacon-bell"),
  a("smoked-joe", "Smoked Joe", "man", "Main event, 1986-2004.", [{ promo: "hwa", from: 1983, to: 2008 }], "smoked-joe"),
  a("vic-solano", "Vic Solano", "man", "Tag title, 1990s.", [{ promo: "hwa", from: 1988, to: 2002 }]),
  a("silk-harper", "Silk Harper", "woman", "Women's champion, 1992-2002.", [{ promo: "hwa", from: 1989, to: 2010 }], "silk-harper"),
  a("queenie-dunn", "Queenie Dunn", "woman", "Worked the fairgrounds, then the armories.", [
    { promo: "hwa", from: 1990, to: 2011 },
    { promo: "frontier", from: 2012, to: 2020 },
  ], "queenie-dunn"),
  a("otto-briggs", "Otto Briggs", "man", "Upper card, 1998-2010.", [{ promo: "hwa", from: 1996, to: 2012 }]),
  a("pearl-soto", "Pearl Soto", "woman", "Women's title, 2004-2012.", [{ promo: "hwa", from: 2002, to: 2016 }]),
  a("hank-shaw", "Hank Shaw", "man", "Title reign, 2012-2016.", [{ promo: "hwa", from: 2008, to: 2022 }]),
  a("lark-shaw", "Lark Shaw", "woman", "Women's champion, 2014-2020.", [{ promo: "hwa", from: 2010, to: 2023 }]),

  a("arthur-crowe", "Arthur Crowe", "man", "First Commonwealth champion.", [{ promo: "ccw", from: 1984, to: 1998 }]),
  a("ruth-calder", "Ruth Calder", "woman", "Women's champion, 1988-1996.", [{ promo: "ccw", from: 1986, to: 2001 }]),
  a("nicky-paper", "Paper Champ Nicky", "man", "Held the crown. The paper still says so.", [{ promo: "ccw", from: 1989, to: 2008 }], "nicky-paper"),
  a("jackie-march", "Jackie March", "woman", "Women's champion, 1994-2006.", [{ promo: "ccw", from: 1990, to: 2014 }], "jackie-march"),
  a("ellis-park", "Ellis Park", "man", "Upper card, 1994-2006.", [{ promo: "ccw", from: 1992, to: 2008 }]),
  a("yolanda-paz", "Yolanda Paz", "woman", "Women's tag, 2000s.", [{ promo: "ccw", from: 1998, to: 2014 }]),
  a("leo-solano", "Leo Solano", "man", "Crown, 2006-2010.", [{ promo: "ccw", from: 2002, to: 2018 }]),
  a("ada-calder", "Ada Calder", "woman", "Women's title, 2012-2018.", [{ promo: "ccw", from: 2008, to: 2022 }]),
  a("miles-croft", "Miles Croft", "man", "Last long reign before this office.", [{ promo: "ccw", from: 2010, to: 2023 }]),

  a("marco-sol", "Marco Sol", "man", "Opened the coast cards.", [{ promo: "pacific", from: 2008, to: 2017 }]),
  a("camila-paz", "Camila Paz", "woman", "Women's champion, 2009-2015.", [{ promo: "pacific", from: 2008, to: 2018 }]),
  a("reed-solano", "Reed Solano", "man", "Title reign, 2013-2017.", [{ promo: "pacific", from: 2011, to: 2021 }]),
  a("nora-sol", "Nora Sol", "woman", "Women's title, 2016-2021.", [{ promo: "pacific", from: 2014, to: 2024 }]),
  a("theo-paz", "Theo Paz", "man", "Main event, 2018-2023.", [{ promo: "pacific", from: 2016, to: 2024 }]),

  a("donna-keene", "Donna Keene", "woman", "Women's champion, 2007-2013.", [{ promo: "steel", from: 2006, to: 2017 }]),
  a("russ-malloy", "Russ Malloy", "man", "Upper card, 2011-2018.", [{ promo: "steel", from: 2009, to: 2020 }]),
  a("faye-hobbs", "Faye Hobbs", "woman", "Women's title, 2013-2019.", [{ promo: "steel", from: 2010, to: 2022 }]),
  a("bill-elwood", "Bill Elwood", "man", "Steel City, 2008-2021. Jet Set in 2023.", [{ promo: "steel", from: 2006, to: 2022 }], "bill-elwood"),
  a("nell-keene", "Nell Keene", "woman", "Women's title, 2018-2022.", [{ promo: "steel", from: 2016, to: 2024 }]),

  a("gus-crane", "Gus Crane", "man", "Armory main event, 2013-2017.", [{ promo: "frontier", from: 2012, to: 2019 }]),
  a("ned-dobbs", "Ned Dobbs", "man", "Tag title, 2012-2016.", [{ promo: "frontier", from: 2012, to: 2018 }]),
  a("fran-voss", "Fran Voss", "woman", "Women's champion, 2014-2019.", [{ promo: "frontier", from: 2013, to: 2021 }]),
  a("paul-briggs", "Paul Briggs", "man", "Title reign, 2017-2021.", [{ promo: "frontier", from: 2015, to: 2023 }]),
  a("ida-keene", "Ida Keene", "woman", "Women's title, 2018-2022.", [{ promo: "frontier", from: 2016, to: 2024 }]),

  a("harlan-voss", "Harlan Voss", "man", "First name on the gym wall.", [{ promo: "iva", from: 1978, to: 1994 }]),
  a("etta-crowe", "Etta Crowe", "woman", "Caught the holds, 1980s.", [{ promo: "iva", from: 1982, to: 1996 }]),
  a("anita-crowe", "Anita Crowe", "woman", "Ran the class, 1988-2008.", [{ promo: "iva", from: 1985, to: 2012 }], "anita-crowe"),
  a("nia-voss", "Nia Voss", "woman", "Taught the holds, 1990-2002.", [{ promo: "iva", from: 1988, to: 2004 }]),
  a("ellis-crowe", "Ellis Crowe", "man", "Held the gym title, 1998-2006.", [{ promo: "iva", from: 1996, to: 2014 }]),
  a("bo-pike", "Bo Pike", "man", "Gym champion, 2006-2012.", [{ promo: "iva", from: 2002, to: 2018 }]),
  a("ruth-crowe", "Ruth Crowe", "woman", "Taught the class, 2008-2018.", [{ promo: "iva", from: 2006, to: 2020 }]),
  a("ned-crowe", "Ned Crowe", "man", "Last long gym reign.", [{ promo: "iva", from: 2012, to: 2024 }]),

  a("holt-vickers", "Holt Vickers", "man", "Worked the first TV taping. Gone by 2025.", [{ promo: "jsw", from: 2023, to: 2024 }]),
  a("ada-ruiz", "Ada Ruiz", "woman", "Women's match on the first taping. Gone by 2025.", [{ promo: "jsw", from: 2023, to: 2024 }]),

  a("ned-briggs", "Ned Briggs", "man", "Ran the ring in the back, 2023-2025.", [{ promo: "saloon", from: 2023, to: 2025 }]),
  a("cora-lang", "Cora Lang", "woman", "Worked the back room, 2023-2025.", [{ promo: "saloon", from: 2023, to: 2025 }]),
];

export function womenFrom(promoId: string, founded: number) {
  return WOMEN_FROM[promoId] ?? founded;
}

export function runsAt(promoId: string) {
  const rows: { alum: Alum; from: number; to: number }[] = [];
  for (const alum of ALUMNI) {
    for (const run of alum.runs) {
      if (run.promo === promoId) rows.push({ alum, from: run.from, to: run.to });
    }
  }
  rows.sort((a, b) => a.from - b.from || a.to - b.to || a.alum.name.localeCompare(b.alum.name));
  return rows;
}

export function activeAt(promoId: string, year: number, women: boolean) {
  return runsAt(promoId).filter((row) => {
    if (year < row.from || year > row.to) return false;
    return women ? row.alum.gender === "woman" : row.alum.gender === "man";
  });
}

export function fallbackName(promoId: string, year: number, women: boolean, salt = 0) {
  let h = 2166136261;
  const text = `${promoId}|${year}|${women ? "w" : "m"}|${salt}`;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h >>>= 0;
  const firsts = women ? FALLBACK_WOMEN : FALLBACK_MEN;
  const first = firsts[h % firsts.length]!;
  const last = FALLBACK_LAST[(h >>> 8) % FALLBACK_LAST.length]!;
  return `${first} ${last}`;
}
