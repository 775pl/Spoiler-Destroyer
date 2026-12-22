# Spoiler Destroyer

![Fantôme violet](extension/48.png)

Extension Chrome en français pour masquer les publications, titres de vidéos et passages qui risquent de révéler une intrigue.

## Installer ou mettre à jour

1. Décompresse **Spoiler-Destroyer.zip** et conserve le dossier sur ton ordinateur.
2. Ouvre `chrome://extensions` et active le **Mode développeur**.
3. Clique sur **Charger l’extension non empaquetée** et choisis le sous-dossier `extension` qui contient `manifest.json`.
4. Si tu as déjà installé l’extension, remplace les fichiers du même dossier et clique sur **Recharger** dans sa fiche Chrome. Garde le même chemin pour conserver tes réglages.
5. Actualise les onglets ouverts. Épingle le fantôme depuis le menu Extensions.

La version 1.3 utilise le positionnement par ancre CSS pour Reddit. Utilise une version récente de Chrome.

## Protéger une série ou un film

Ajoute un titre avec **+** ou Entrée. Les accents, la ponctuation et la casse sont ignorés. Le filtre reconnaît aussi les formes accolées des expressions longues, par exemple `#StrangerThings`.

Clique sur le titre enregistré pour ajouter des personnages, lieux, surnoms ou traductions séparés par des virgules. Pour les séries, **Chercher les personnages** permet de choisir une série sur TVmaze. Vérifie les noms proposés avant de cliquer sur **Enregistrer**. Tu peux enlever les prénoms trop courants dans ce champ.

Survole le masque pendant une seconde pour lire temporairement ou clique pour révéler le contenu. Désactive **Révéler au survol** pour éviter les ouvertures accidentelles.

## Ce que le filtre reconnaît

- **Reddit** — le filtre examine le texte des cartes, les titres et les liens de publication, ainsi que le nom de la communauté quand il est disponible. Sur une page de discussion reconnue, le titre ou le chemin du fil peut déclencher le masquage des commentaires, même sans répétition du titre. Les nouvelles cartes sont examinées au défilement.
- **YouTube et réseaux sociaux** — les cartes vidéo et publications reconnues sont masquées en entier, miniature comprise.
- **Articles** — un titre correspondant peut protéger les paragraphes directement sous ce titre.
- **Contexte** — 20 univers disposent de termes intégrés. Certains prénoms extraits des noms composés déclenchent le filtre en présence d’un deuxième prénom reconnu ou d’un indice narratif français ou anglais, comme « saison », « finale » ou « S02E03 ».

Ce sont des règles locales. Une mention anodine peut être masquée et une allusion sans indice connu peut passer. Les images, le son et les vidéos ne sont pas analysés. Les variantes de mise en page, les composants fermés et les pages internes de Chrome peuvent limiter la détection.

## Données et permissions

Chrome autorise la lecture et la modification des pages HTTP et HTTPS pour appliquer les masques. La liste et les réglages restent dans le stockage local du profil Chrome. Le filtre ne transmet pas les pages consultées.

La recherche facultative envoie le titre à [TVmaze](https://www.tvmaze.com/api), puis le numéro de la série choisie pour obtenir sa distribution. Les données de distribution sont fournies par [TVmaze](https://www.tvmaze.com/) sous licence CC BY-SA. Aucune clé API à configurer.
