# Page de tri libre – notice

## Contenu du dossier

| Fichier | Rôle |
| --- | --- |
| `index.html` | La page que voient les participantes |
| `experiment.js` | Le déroulé : accueil, tri (partie A), description des groupes (partie B), questionnaire (partie C), envoi des données |
| `style.css` | La mise en forme |
| `config.js` | **Le seul fichier à modifier** : identifiant DataPipe, liste des 24 flacons et de leurs codes |
| `images/branded/` | Les 24 photos avec marques |
| `images/blinded/` | Les 24 mêmes photos sans marques, avec **exactement les mêmes noms de fichiers** |

Les photos actuelles sont des photos factices (« PLACEHOLDER ») pour tester.

## 1. Tester sur ton ordinateur (sans rien mettre en ligne)

1. Ouvre un terminal dans ce dossier et tape : `python3 -m http.server 8000`
2. Va sur http://localhost:8000 dans ton navigateur.
3. Fais l'étude en entier. À la fin, comme `DATAPIPE_ID` est vide, la page propose de **télécharger le fichier de données** pour le vérifier.

Pour forcer un set pendant les tests : http://localhost:8000/?set=branded ou http://localhost:8000/?set=blinded

## 2. Remplacer les photos (seulement après l'accord de Coty)

- Mets les 24 photos avec marques dans `images/branded/` et les 24 sans marques dans `images/blinded/`.
- Une même bouteille doit avoir **le même nom de fichier** dans les deux dossiers.
- Les noms de fichiers ne doivent **contenir aucun nom de marque** (ex. `bottle01.jpg` … `bottle24.jpg`).
- Si les noms changent, mets-les à jour dans `config.js` (champ `file`).
- Le code à trois chiffres de chaque flacon est dans `config.js` (champ `code`). C'est lui qui apparaît dans les données.

## 3. Relier la page à DataPipe

1. Sur pipe.jspsych.org, crée l'expérience avec **Google Drive** comme stockage.
2. Active **Enable data collection** et **Enable condition assignment** avec **2 conditions** (0 = Branded, 1 = Blinded).
3. Copie l'**Experiment ID** et colle-le dans `config.js` : `DATAPIPE_ID: "TON_ID",`

Chaque participante produit un fichier `set_identifiant.csv` dans le dossier Google Drive.

## 4. Mettre en ligne sur GitHub Pages

1. Sur github.com, crée un nouveau dépôt (repository) avec un nom neutre, sans « Coty ».
2. Clique sur **Add file → Upload files** et glisse tout le contenu du dossier (pas le dossier lui-même).
3. Va dans **Settings → Pages**, choisis **Deploy from a branch**, branche `main`, dossier `/ (root)`, puis **Save**.
4. Après une ou deux minutes, GitHub affiche l'adresse : `https://<ton-compte>.github.io/<nom-du-depot>/`. C'est le lien à envoyer.

⚠️ Avec un compte gratuit, le dépôt est **public** : les photos seraient visibles sur github.com. Ne mets les vraies photos en ligne qu'après l'accord de Coty, et de préférence avec un dépôt privé (GitHub Pro).

## 5. Le fichier de données

Une ligne par flacon (24 lignes par participante) :

| Colonne | Contenu |
| --- | --- |
| `participant_id` | Identifiant aléatoire de la participante |
| `set` | `branded` ou `blinded` |
| `condition_source` | `datapipe` (normal), `url` (test) ou `random` (si DataPipe n'a pas répondu) |
| `total_duration_s`, `sort_duration_s` | Durée totale et durée du tri, en secondes |
| `n_groups` | Nombre de groupes formés |
| `bottle_code` | Code à trois chiffres du flacon |
| `screen_position` | Position du flacon à l'écran au départ (1 à 24) |
| `group` | Numéro du groupe dans lequel la participante a mis le flacon |
| `group_size` | Nombre de flacons dans ce groupe |
| `group_description` | Description du groupe écrite par la participante |
| `q1_age` … `q11_recognised` | Réponses au questionnaire |
| `screen_width`, `screen_height` | Taille de l'écran, pour vérifier l'affichage |

Pour le tableau « une ligne par flacon, une colonne par participante » de l'analyse, il suffit de garder `participant_id`, `bottle_code` et `group`.
