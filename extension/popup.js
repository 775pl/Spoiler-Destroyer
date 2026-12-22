const get = id => document.getElementById(id);
const field = get("title");
const list = document.querySelector("ul");
const error = get("error");
let state;

function render() {
  const { titles, enabled, hover } = state;
  get("enabled").checked = enabled;
  get("hover").checked = hover;
  get("status").textContent = enabled ? "Protection active" : "Protection en pause";
  get("help").textContent = hover ? "Survole pendant 1 seconde pour lire, ou clique pour garder le contenu visible." : "Clique sur un masque pour lire le contenu.";
  get("count").textContent = titles.length;
  get("empty").hidden = !!titles.length;
  list.replaceChildren();
  titles.forEach(title => {
    const row = document.createElement("li");
    const key = "@" + normalizeTitle(title);
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    const count = relatedTerms(title).length;
    const custom = state.extras[key] || [];
    summary.textContent = title;
    const hint = document.createElement("p");
    hint.textContent = count + custom.length ? (count + custom.length) + " termes associés · Modifier" : "Ajouter des personnages ou lieux";
    summary.append(hint);
    const input = document.createElement("textarea");
    input.placeholder = "Personnages, lieux, surnoms…";
    input.setAttribute("aria-label","Termes supplémentaires séparés par des virgules");
    input.value = custom.join(", ");
    const submit = document.createElement("button");
    submit.className = "save";
    submit.textContent = "Enregistrer";
    submit.onclick = () => {
      const terms = input.value.split(/[,;\n]/).map(t => t.trim()).filter(normalizeTitle);
      save({extras:{...state.extras,[key]:[...new Set(terms)]}});
    };
    const guide = document.createElement("p");
    guide.textContent = "Sépare tes ajouts par des virgules.";
    details.append(summary);
    addSearch(details,title,input);
    details.append(guide,input,submit);
    row.append(details);
    const remove = document.createElement("button");
    remove.textContent = "×";
    remove.setAttribute("aria-label", "Retirer " + title);
    remove.onclick = () => {
      const extras = {...state.extras};
      delete extras[key];
      save({extras,titles: titles.filter(t => t !== title)});
    };
    row.append(remove);
    list.append(row);
  });
}

async function save(change) {
  try {
    await chrome.storage.local.set(change);
    Object.assign(state, change);
    error.textContent = "";
    render();
  } catch {
    render();
    error.textContent = "Enregistrement impossible.";
  }
}

chrome.storage.local.get({titles:[], extras:{}, enabled:true, hover:true}).then(data => {
  state = data;
  render();
  for (const id of ["enabled","hover"]) {
    get(id).onchange = () => save({[id]: get(id).checked});
  }
  field.oninput = () => error.textContent = "";
  document.querySelector("form").onsubmit = event => {
    event.preventDefault();
    const title = field.value.trim();
    const key = normalizeTitle(title);
    if (!key) return error.textContent = "Saisis un titre avec des lettres ou des chiffres.";
    if (state.titles.some(t => normalizeTitle(t) === key))
      return error.textContent = "Ce titre est déjà protégé.";
    save({titles:[title, ...state.titles]});
    field.value = "";
    field.focus();
    list.scrollTop = 0;
  };
});
function addSearch(details, title, input) {
  const box = document.createElement("div");
  box.innerHTML = '<p>Cette recherche envoie le titre à <a href="https://www.tvmaze.com/" target="_blank" rel="noreferrer">TVmaze</a> (séries, CC BY-SA).</p><button class="save">Chercher les personnages</button><p role="status"></p><div></div>';
  details.append(box);
  const [,search,status,choices] = box.children;
  async function run(path,done) {
    choices.replaceChildren();
    search.disabled = true;
    status.textContent = "Recherche en cours…";
    try {
      const response = await fetch("https://api.tvmaze.com/" + path, {credentials:"omit",signal:AbortSignal.timeout(10000)});
      if (!response.ok) throw new Error();
      done(await response.json());
    } catch { status.textContent = "TVmaze indisponible. Réessaie plus tard."; }
    finally { search.disabled = false; }
  }
  search.onclick = () => run("search/shows?q=" + encodeURIComponent(title), shows => {
    status.textContent = shows.length ? "Choisis la série à importer." : "Aucune série trouvée. Essaie le titre original.";
    for (const {show} of shows.slice(0,6)) {
      const pick = document.createElement("button");
      pick.className = "save";
      pick.textContent = [show.name,show.premiered?.slice(0,4),show.language].filter(Boolean).join(" · ");
      pick.onclick = () => run("shows/" + Number(show.id) + "/cast", cast => {
        const names = cast.map(item => item.character?.name).filter(name => name && name.length >= 3 && !/^(self|host|narrator|himself|herself|unknown)$/i.test(name));
        const values = input.value.split(/[,;\n]/).map(s => s.trim()).filter(Boolean);
        if (names.length) input.value = [...new Set([...values,show.name,...names])].join(", ");
        status.textContent = names.length ? "Vérifie les noms puis clique sur Enregistrer." : "Aucun personnage trouvé.";
        input.scrollIntoView({block:"nearest"});
      });
      choices.append(pick);
    }
  });
}

