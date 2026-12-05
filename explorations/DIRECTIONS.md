# Monasso · 10 directions de design : tokens

Exploration du 5 décembre 2026. Mêmes 3 écrans (390×844), même contenu, mêmes 10 objets dessinés à la main en SVG. Les pages sont générées à partir de ces tokens.

**Communs à toutes les directions**

- Texte courant 16 px minimum (libellés de ligne 17 px), pastilles de statut 14 px semi-gras, toujours avec un mot et pas seulement une couleur.
- Zones tactiles 44 px minimum (lignes de liste 49 à 52 px, boutons 52 px), un seul bouton plein par écran, au plus un bouton contour à côté.
- Contraste AA vérifié automatiquement sur chaque texte (4,5:1, ou 3:1 au-delà de 24 px).
- Règle des pastilles : Complet (aucun manque), Il manque 1 ou 2 (ambre), Il manque 3 et plus (rouge).
- Pictos 24 à 40 px dans les listes, une seule grande illustration (64 px, le ballon) sur la fiche événement.
- Code des pictos : nourriture = crêpe, frites, sandwich, gâteau ; buvette = gobelet ; jeux = chamboule-tout, ticket de tombola ; événement = ballon ; argent = tirelire ; communication et comptes rendus = mégaphone.
- Structure prête pour Figma : flex partout, sections nommées par `data-name`, aucune position absolue.

## 01 · Craie (fidèle)

- La landing telle quelle, en plus léger : papier écru, vert sapin, Bricolage en graisse moyenne.
- Le trait de craie jaune ne souligne que ce qui manque : créneaux libres, actions en attente.
- Pictos au trait de craie irrégulier, vert sur papier, avec une touche de jaune.

**Polices** : Bricolage Grotesque (titres, graisse 500) + Figtree (texte 400, libellés 500, boutons 600). Google Fonts.

| Rôle | Valeur |
|---|---|
| Fond | `#F6F3EC` |
| Surface (cartes) | `#FBF9F4` |
| Texte | `#14171A` |
| Texte secondaire | `#5E636B` |
| Filets | `#E3DDD1` |
| Bouton principal | `#0E4F43` |
| Texte du bouton principal | `#F6F3EC` |
| Surlignage | `#FFD447` |
| Bandeau d’info (fond) | `#E4EAED` |
| Bandeau d’info (texte) | `#14171A` |
| Créneau choisi | `#DCEBE4` |
| Jauge (fond) | `#E3DDD1` |
| Jauge (rempli) | `#0E4F43` |
| Complet (texte) | `#0E4F43` |
| Complet (fond) | `#DCEBE4` |
| Il manque 1-2 (texte) | `#7A4A00` |
| Il manque 1-2 (fond) | `#FFF1BF` |
| Il manque 3+ (texte) | `#A8221A` |
| Il manque 3+ (fond) | `#FBE3DF` |

**Rayons** : cartes 14 px, boutons 12 px, pastilles 8 px. **Espacements** : marge latérale 20 px, écart entre blocs 18 px.

**Style des pictos** : `craie` ; palette ink `#0E4F43`, chalk `#FFD447`.

## 02 · Gommettes (fidèle)

- Chaque stand a sa gommette ronde à bord blanc, de la même couleur partout dans l'app.
- Titres en Instrument Serif (le serif de la landing v1), texte en Figtree : éditorial et doux.
- Les pastels de la landing servent de code couleur, jamais de décor.

**Polices** : Instrument Serif (titres, graisse 400) + Figtree (texte 400, libellés 500, boutons 600). Google Fonts.

| Rôle | Valeur |
|---|---|
| Fond | `#F6F3EC` |
| Surface (cartes) | `#FCFAF5` |
| Texte | `#14171A` |
| Texte secondaire | `#5E636B` |
| Filets | `#E3DDD1` |
| Bouton principal | `#0E4F43` |
| Texte du bouton principal | `#FFFFFF` |
| Surlignage | `transparent` |
| Bandeau d’info (fond) | `#E3E9EE` |
| Bandeau d’info (texte) | `#14171A` |
| Créneau choisi | `#DCEBE4` |
| Jauge (fond) | `#E3DDD1` |
| Jauge (rempli) | `#0E4F43` |
| Complet (texte) | `#0E4F43` |
| Complet (fond) | `#DCEBE4` |
| Il manque 1-2 (texte) | `#7A4A00` |
| Il manque 1-2 (fond) | `#FFF1BF` |
| Il manque 3+ (texte) | `#A8221A` |
| Il manque 3+ (fond) | `#FBE3DF` |

**Rayons** : cartes 18 px, boutons 14 px, pastilles 999 px. **Espacements** : marge latérale 20 px, écart entre blocs 18 px.

**Couleurs des pictos** : `#FFD9C4` crêpe ; `#E2DCFA` ballon, mégaphone ; `#FFD447` cornet de frites ; `#CFE6D9` sandwich, tirelire ; `#D3E2F1` gobelet de buvette ; `#FFC0AA` ticket de tombola ; `#E6DCC8` chamboule-tout ; `#FFEBA6` part de gâteau.

**Style des pictos** : `gommette` ; palette ink `#0E4F43`, chalk `#FFD447`, shadow `#D6CFBF`.

## 03 · Tampon (fidèle)

- Le registre de l'asso : papier kraft clair, une seule encre verte, tamponnée et un peu imparfaite.
- Titres en Bricolage étroit en capitales, texte en Atkinson Hyperlegible, conçue pour les malvoyants.
- Les statuts sont des tampons encadrés : on les lit comme sur un dossier papier.

**Polices** : Bricolage Grotesque (étroit) (titres, graisse 600) + Atkinson Hyperlegible (texte 400, libellés 400, boutons 700). Google Fonts.

| Rôle | Valeur |
|---|---|
| Fond | `#EFE4D0` |
| Surface (cartes) | `#F6EFE2` |
| Texte | `#14171A` |
| Texte secondaire | `#574E40` |
| Filets | `#C9B898` |
| Bouton principal | `#0E4F43` |
| Texte du bouton principal | `#F6EFE2` |
| Surlignage | `transparent` |
| Bandeau d’info (fond) | `#DFE3DF` |
| Bandeau d’info (texte) | `#14171A` |
| Créneau choisi | `#DCE4D6` |
| Jauge (fond) | `#D9C9AB` |
| Jauge (rempli) | `#0E4F43` |
| Complet (texte) | `#0E4F43` |
| Complet (fond) | `transparent` |
| Il manque 1-2 (texte) | `#7A4A00` |
| Il manque 1-2 (fond) | `transparent` |
| Il manque 3+ (texte) | `#A8221A` |
| Il manque 3+ (fond) | `transparent` |

**Rayons** : cartes 4 px, boutons 6 px, pastilles 3 px. **Espacements** : marge latérale 20 px, écart entre blocs 18 px.

**Style des pictos** : `tampon` ; palette ink `#0E4F43`.

## 04 · Signalétique (fidèle)

- Une gare ou un stade : grille stricte de 8 px, filets noirs, bandeaux de section en capitales.
- Chaque catégorie a son carré de couleur et son picto géométrique : nourriture, buvette, jeux, argent, communication.
- Archivo élargi pour les titres, Figtree pour le texte : rien à interpréter.

**Polices** : Archivo (large) (titres, graisse 500) + Figtree (texte 400, libellés 500, boutons 600). Google Fonts.

| Rôle | Valeur |
|---|---|
| Fond | `#EFEAE0` |
| Surface (cartes) | `#F7F4EE` |
| Texte | `#14171A` |
| Texte secondaire | `#52575E` |
| Filets | `#14171A` |
| Bouton principal | `#0E4F43` |
| Texte du bouton principal | `#FFFFFF` |
| Surlignage | `transparent` |
| Bandeau d’info (fond) | `#E1E6EA` |
| Bandeau d’info (texte) | `#14171A` |
| Créneau choisi | `#DCEBE4` |
| Jauge (fond) | `#D4CDBE` |
| Jauge (rempli) | `#0E4F43` |
| Complet (texte) | `#FFFFFF` |
| Complet (fond) | `#0E4F43` |
| Il manque 1-2 (texte) | `#14171A` |
| Il manque 1-2 (fond) | `#FFD447` |
| Il manque 3+ (texte) | `#FFFFFF` |
| Il manque 3+ (fond) | `#A8221A` |

**Rayons** : cartes 2 px, boutons 2 px, pastilles 2 px. **Espacements** : marge latérale 16 px, écart entre blocs 16 px.

**Couleurs des pictos** : `#0E4F43` crêpe, cornet de frites, sandwich, part de gâteau ; `#1F57C3` gobelet de buvette ; `#A8221A` chamboule-tout, ticket de tombola ; `#14171A` ballon ; `#8A5300` tirelire ; `#5B3E96` mégaphone.

**Style des pictos** : `signal` ; palette paper `#F7F4EE`, chalk `#FFD447`.

## 05 · Grand vert (fidèle)

- Le tableau de l'école en haut, la feuille en dessous : un grand aplat vert sapin, texte crème.
- Le résumé tient dans l'en-tête ; le bas de l'écran reste clair et aéré pour les listes.
- Icônes plates deux tons, vert et craie, et un bouton principal jaune craie.

**Polices** : Bricolage Grotesque (titres, graisse 500) + Instrument Sans (texte 400, libellés 500, boutons 600). Google Fonts.

| Rôle | Valeur |
|---|---|
| Fond | `#F6F3EC` |
| Surface (cartes) | `#FBF9F4` |
| Texte | `#14171A` |
| Texte secondaire | `#5E636B` |
| Filets | `#E3DDD1` |
| Bouton principal | `#FFD447` |
| Texte du bouton principal | `#14171A` |
| Surlignage | `transparent` |
| Bandeau d’info (fond) | `#E4EAED` |
| Bandeau d’info (texte) | `#14171A` |
| Créneau choisi | `#DCEBE4` |
| Jauge (fond) | `#E3DDD1` |
| Jauge (rempli) | `#0E4F43` |
| Complet (texte) | `#0E4F43` |
| Complet (fond) | `#DCEBE4` |
| Il manque 1-2 (texte) | `#7A4A00` |
| Il manque 1-2 (fond) | `#FFF1BF` |
| Il manque 3+ (texte) | `#A8221A` |
| Il manque 3+ (fond) | `#FBE3DF` |

**Rayons** : cartes 14 px, boutons 12 px, pastilles 8 px. **Espacements** : marge latérale 20 px, écart entre blocs 16 px.

**Style des pictos** : `plat2` ; palette ink `#0E4F43`, chalk `#FFD447`.

## 06 · Riso (rupture)

- Une affiche de kermesse imprimée en atelier : deux encres, bleu et rose fluo, et un léger décalage.
- Le texte reste en bleu nuit ; le rose ne sert qu'aux aplats et aux pictos tramés, jamais au texte.
- Gloock pour les titres, Karla pour le texte : un ton de fanzine d'école, chaleureux.

**Polices** : Gloock (titres, graisse 400) + Karla (texte 400, libellés 500, boutons 600). Google Fonts.

| Rôle | Valeur |
|---|---|
| Fond | `#F7F1E8` |
| Surface (cartes) | `#FBF7F0` |
| Texte | `#1F2E5C` |
| Texte secondaire | `#4A557D` |
| Filets | `#D9D3E3` |
| Bouton principal | `#2B4FA0` |
| Texte du bouton principal | `#FFFFFF` |
| Surlignage | `#FF5FA2` |
| Bandeau d’info (fond) | `#E6EAF3` |
| Bandeau d’info (texte) | `#1F2E5C` |
| Créneau choisi | `#FFE1EE` |
| Jauge (fond) | `#E8E2EE` |
| Jauge (rempli) | `#FF5FA2` |
| Complet (texte) | `#1F2E5C` |
| Complet (fond) | `#DCE4F5` |
| Il manque 1-2 (texte) | `#8A1450` |
| Il manque 1-2 (fond) | `#FFE1EE` |
| Il manque 3+ (texte) | `#1F2E5C` |
| Il manque 3+ (fond) | `#FF7DB4` |

**Rayons** : cartes 10 px, boutons 10 px, pastilles 6 px. **Espacements** : marge latérale 20 px, écart entre blocs 18 px.

**Style des pictos** : `riso` ; palette blue `#2B4FA0`, pink `#FF5FA2`.

## 07 · Papier découpé (rupture)

- Des formes de papier coloré collées les unes sur les autres, avec des ombres nettes, sans flou.
- Couleurs franches (tomate, moutarde, canard), chacune attachée à une famille de stands.
- Fraunces doux pour les titres, Work Sans pour le texte : un bricolage de maternelle, mais propre.

**Polices** : Fraunces (titres, graisse 500) + Work Sans (texte 400, libellés 500, boutons 600). Google Fonts.

| Rôle | Valeur |
|---|---|
| Fond | `#FBF4E6` |
| Surface (cartes) | `#FFF9EE` |
| Texte | `#2A1E16` |
| Texte secondaire | `#5E5048` |
| Filets | `#E6D8C0` |
| Bouton principal | `#B23A22` |
| Texte du bouton principal | `#FFF9EE` |
| Surlignage | `transparent` |
| Bandeau d’info (fond) | `#E3EAEC` |
| Bandeau d’info (texte) | `#2A1E16` |
| Créneau choisi | `#FCE3C2` |
| Jauge (fond) | `#EADCC4` |
| Jauge (rempli) | `#1E6E7E` |
| Complet (texte) | `#0F4A55` |
| Complet (fond) | `#CDE8EC` |
| Il manque 1-2 (texte) | `#6E4500` |
| Il manque 1-2 (fond) | `#FBDFA2` |
| Il manque 3+ (texte) | `#FFF9EE` |
| Il manque 3+ (fond) | `#B23A22` |

**Rayons** : cartes 8 px, boutons 8 px, pastilles 6 px. **Espacements** : marge latérale 20 px, écart entre blocs 18 px.

**Couleurs des pictos** : `#F2B33D` crêpe, cornet de frites ; `#D9472F` ballon, ticket de tombola ; `#7FB069` sandwich ; `#3B8EA0` gobelet de buvette, chamboule-tout, mégaphone ; `#F4A6B7` part de gâteau, tirelire.

**Style des pictos** : `decoupe` ; palette ink `#2A1E16`, acc2 `#FFF9EE`.

## 08 · Point de croix (rupture)

- Un torchon brodé de kermesse : fond de lin tissé, coutures en pointillé, pictos en points de croix.
- Trois fils seulement, rouge, bleu et vert, qui codent nourriture, buvette et jeux.
- Young Serif pour les titres, Source Sans 3 pour le texte : rassurant comme la maison.

**Polices** : Young Serif (titres, graisse 400) + Source Sans 3 (texte 400, libellés 500, boutons 600). Google Fonts.

| Rôle | Valeur |
|---|---|
| Fond | `#EDE6D8` |
| Surface (cartes) | `#F5F0E6` |
| Texte | `#2B2620` |
| Texte secondaire | `#5A5247` |
| Filets | `#D3C8B4` |
| Bouton principal | `#23447A` |
| Texte du bouton principal | `#F5F0E6` |
| Surlignage | `transparent` |
| Bandeau d’info (fond) | `#E1E4E6` |
| Bandeau d’info (texte) | `#2B2620` |
| Créneau choisi | `#DDE3EE` |
| Jauge (fond) | `#DCD2C0` |
| Jauge (rempli) | `#A8281F` |
| Complet (texte) | `#2F5A2C` |
| Complet (fond) | `#DCE8D6` |
| Il manque 1-2 (texte) | `#7A4A00` |
| Il manque 1-2 (fond) | `#F6E7C4` |
| Il manque 3+ (texte) | `#9B2219` |
| Il manque 3+ (fond) | `#F5DCD8` |

**Rayons** : cartes 10 px, boutons 10 px, pastilles 999 px. **Espacements** : marge latérale 20 px, écart entre blocs 18 px.

**Couleurs des pictos** : `#A8281F` crêpe, cornet de frites, sandwich, part de gâteau, ballon ; `#23447A` gobelet de buvette, mégaphone ; `#3D6B3A` chamboule-tout, ticket de tombola, tirelire.

**Style des pictos** : `croix` ; palette thread1 `#A8281F`, thread2 `#23447A`.

## 09 · Ticket (rupture)

- La fête foraine délavée : chaque stand et chaque créneau est un ticket cranté et prédécoupé.
- Tons brique, ardoise et moutarde passés ; titres condensés en capitales comme sur un manège.
- Big Shoulders pour les titres, Public Sans pour le texte : festif sans être criard.

**Polices** : Big Shoulders Display (titres, graisse 700) + Public Sans (texte 400, libellés 500, boutons 600). Google Fonts.

| Rôle | Valeur |
|---|---|
| Fond | `#F3EBDD` |
| Surface (cartes) | `#FBF5EA` |
| Texte | `#2E2A26` |
| Texte secondaire | `#5D564E` |
| Filets | `#DCCFB9` |
| Bouton principal | `#A8473A` |
| Texte du bouton principal | `#FBF5EA` |
| Surlignage | `transparent` |
| Bandeau d’info (fond) | `#E1E6EA` |
| Bandeau d’info (texte) | `#2E2A26` |
| Créneau choisi | `#F6DCD5` |
| Jauge (fond) | `#E2D6C2` |
| Jauge (rempli) | `#3E5A73` |
| Complet (texte) | `#2D4A61` |
| Complet (fond) | `#DCE5EE` |
| Il manque 1-2 (texte) | `#6E4500` |
| Il manque 1-2 (fond) | `#F5E1B5` |
| Il manque 3+ (texte) | `#FBF5EA` |
| Il manque 3+ (fond) | `#A8473A` |

**Rayons** : cartes 6 px, boutons 6 px, pastilles 3 px. **Espacements** : marge latérale 18 px, écart entre blocs 16 px.

**Couleurs des pictos** : `#E2B866` crêpe, cornet de frites, sandwich, part de gâteau, tirelire ; `#A9BED0` gobelet de buvette, mégaphone ; `#E4A496` chamboule-tout, ticket de tombola, ballon.

**Style des pictos** : `ticket` ; palette ink `#2E2A26`.

## 10 · Posca (rupture)

- L'ardoise de la buvette au marqueur : carton sombre, trait épais crème, couleurs pop.
- Le marqueur sert aux titres seulement ; tout le reste est en Lexend, très lisible, contraste AA vérifié.
- Chaque couleur pop code une famille de stands, et les statuts restent écrits en toutes lettres.

**Polices** : Permanent Marker (titres, graisse 400) + Lexend (texte 300, libellés 400, boutons 600). Google Fonts.

| Rôle | Valeur |
|---|---|
| Fond | `#2B2622` |
| Surface (cartes) | `#36302B` |
| Texte | `#F4EEE3` |
| Texte secondaire | `#CFC6B8` |
| Filets | `#5A5049` |
| Bouton principal | `#FFD23F` |
| Texte du bouton principal | `#231F1C` |
| Surlignage | `#FFD23F` |
| Bandeau d’info (fond) | `#3A4148` |
| Bandeau d’info (texte) | `#F4EEE3` |
| Créneau choisi | `#4A4238` |
| Jauge (fond) | `#4A423C` |
| Jauge (rempli) | `#7BDC6A` |
| Complet (texte) | `#1E1A17` |
| Complet (fond) | `#7BDC6A` |
| Il manque 1-2 (texte) | `#1E1A17` |
| Il manque 1-2 (fond) | `#FFD23F` |
| Il manque 3+ (texte) | `#1E1A17` |
| Il manque 3+ (fond) | `#FF8BC0` |

**Rayons** : cartes 12 px, boutons 12 px, pastilles 8 px. **Espacements** : marge latérale 20 px, écart entre blocs 18 px.

**Couleurs des pictos** : `#FFD23F` crêpe, cornet de frites ; `#FF8BC0` ballon, ticket de tombola, part de gâteau ; `#7BDC6A` sandwich, tirelire ; `#5ED6E3` gobelet de buvette, chamboule-tout, mégaphone.

**Style des pictos** : `posca` ; palette cream `#F4EEE3`.
