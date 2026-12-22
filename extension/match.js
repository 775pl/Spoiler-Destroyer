function normalizeTitle(value) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function makeMatcher(titles, extras = {}) {
  const terms = titles.flatMap(title => [
    title, ...relatedTerms(title), ...(extras["@" + normalizeTitle(title)] || [])
  ]).map(normalizeTitle).filter(Boolean);
  const keys = [...new Set(terms)].map(key => " " + key + " ");
  // A first name alone is ambiguous. Require a second name or a plot cue.
  const firstNames = new Set(terms.slice().filter(term =>
    term.includes(" ") && !titles.some(t => normalizeTitle(t) === term)
  ).map(term => term.split(" ")[0]).filter(name =>
    name.length >= 4 && !["lord","the","house","monde","joueur","player","dark","game","front","king","chapeau","attack","titre","star","terre","marcheurs"].includes(name)
  ));
  const cue = /\b(?:spoilers?|meurt|mort|morte|survit|tue|trahit|revient|finale?|saison|episode|dies|death|killed|kills|survives|ending|season|s\d{1,2}e\d{1,3})\b/;
  for (const key of [...keys]) {
    const compact = key.trim().replaceAll(" ", "");
    if (compact.length >= 5 && compact !== key.trim()) keys.push(" " + compact + " ");
  }
  return text => {
    const words = " " + normalizeTitle(text) + " ";
    if (keys.some(key => words.includes(key))) return true;
    const names = new Set(words.split(" ").filter(word => firstNames.has(word)));
    return names.size >= 2 || (names.size === 1 && cue.test(words));
  };
}
// Titres équivalents | noms et expressions associés, sans détails de l’intrigue.
const universes = `
Stranger Things|Hawkins,Vecna,Demogorgon,Démogorgons,Upside Down,Monde à l'envers,Eleven,Onze et Mike,Will Byers,Mike Wheeler,Max Mayfield,Dustin Henderson,Jim Hopper,Steve Harrington,Mind Flayer,Flagelleur mental
Dune|Arrakis,Atreides,Harkonnen,Chani,Fremen,Bene Gesserit,Muad'Dib,Paul Atréides,Shai Hulud
Game of Thrones,Le Trône de fer|Westeros,Jon Snow,Daenerys,Targaryen,Lannister,Winterfell,Arya Stark,Sansa Stark,Tyrion,Marcheurs blancs,King's Landing
House of the Dragon,HOTD|Rhaenyra,Daemon Targaryen,Alicent,Vhagar,Aemond,Viserys,Targaryen,Westeros
The Last of Us,TLOU|Joel Miller,Ellie Williams,Joel et Ellie,Ellie et Joel,Abby Anderson,Fireflies,Cordyceps,FEDRA
One Piece|Luffy,Zoro,Mugiwara,Chapeau de paille,Sanji,Grand Line,Shanks,Kaido,Barbe Noire,Monkey D,Egghead,Joy Boy
L'Attaque des Titans,Attack on Titan,Shingeki no Kyojin,SNK,AOT|Eren,Mikasa,Armin Arlert,Livaï Ackerman,Levi Ackerman,Eldia,Titan colossal
Jujutsu Kaisen,JJK|Gojo,Sukuna,Itadori,Megumi Fushiguro,Nobara,Geto,Yuta Okkotsu
Demon Slayer,Kimetsu no Yaiba|Tanjiro,Nezuko,Muzan,Zenitsu,Inosuke,Rengoku
Naruto,Naruto Shippuden|Uzumaki,Sasuke,Konoha,Kakashi,Akatsuki,Itachi,Uchiha
Harry Potter|Poudlard,Hogwarts,Hermione,Voldemort,Dumbledore,Drago Malefoy,Draco Malfoy,Severus Rogue,Severus Snape,Weasley
Star Wars,La Guerre des étoiles|Skywalker,Dark Vador,Darth Vader,Obi Wan,Jedi,Sith,Grogu,Anakin,Mandalorian,Palpatine
Le Seigneur des anneaux,The Lord of the Rings,LOTR|Frodon,Frodo,Gandalf,Aragorn,Mordor,Sauron,Gollum,Legolas,Terre du Milieu
Breaking Bad|Walter White,Jesse Pinkman,Gus Fring,Saul Goodman,Los Pollos Hermanos
Mercredi,Wednesday|Wednesday Addams,Mercredi Addams,Nevermore,Enid Sinclair,Tyler Galpin
Squid Game|Gi Hun,Joueur 456,Player 456,Front Man,Sae Byeok
Arcane|Jinx,Piltover,Zaun,Viktor et Jayce,Vi et Caitlyn,Silco,Hextech
The Boys|Homelander,Le Protecteur,Billy Butcher,Hughie,Vought,Starlight,Soldier Boy
La Chronique des Bridgerton,Bridgerton|Lady Whistledown,Penelope Featherington,Anthony Bridgerton,Kate Sharma
Severance|Lumon,Helly R,Mark Scout,Kier Eagan,Macrodata
`.trim().split("\n").map(line => line.split("|").map(part => part.split(",")));

function relatedTerms(title) {
  const key = normalizeTitle(title);
  const group = universes.find(([names]) => names.some(name => normalizeTitle(name) === key));
  return group ? group.flat().filter(term => normalizeTitle(term) !== key) : [];
}
