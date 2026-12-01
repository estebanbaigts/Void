# VOID

**🌐 Voir le site en ligne : [https://estebanbaigts.github.io/Void/](https://estebanbaigts.github.io/Void/)**

Expérience web expérimentale d'un studio de creative coding fictif : une sphère de chrome liquide, des shaders GLSL écrits à la main et une narration entièrement pilotée par le scroll.

**Stack** : React 18 · TypeScript · Vite · Three.js · GLSL · GSAP + ScrollTrigger · Lenis

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # vérification TypeScript + build de production dans dist/
npm run preview    # sert le build
```

---

## Le parcours

| Section | Ce qui se passe | Interaction |
| --- | --- | --- |
| **Entry** | Écran noir, compteur, la sphère se condense depuis un point puis se calme. Le mot VOID apparaît. « Enter » plonge à travers la surface (zoom, déformation de lentille, flash). | Clic, molette, flèche bas ou toucher |
| **Form** | L'objet central suit la main. Le scroll le fait passer de la sphère au cube puis à l'octaèdre, avec des satellites et un anneau de lumière. | Survol, vitesse du curseur, clic = onde |
| **Experiments** | Cinq études de shaders, une par écran de scroll (section « sticky »). | Voir ci-dessous |
| **Studio** | Manifeste qui s'éclaire mot à mot au scroll, mot qui se décode en boucle, bandeau qui s'incline avec la vitesse de scroll. L'objet devient un arrière-plan topographique sombre. | Scroll |
| **Contact** | La sphère fait un cycle complet de formes et finit en « fleur » torsadée irisée, entourée de particules. | Survol de l'email = l'objet se charge |

### Les cinq expériences

1. **Liquid distortion** : une lentille liquide en espace écran suit le curseur. Maintenir le clic inonde la surface.
2. **Chrome sphere** : un miroir quasi parfait d'un studio procédural. Les lumières tournent avec la main, chaque clic propage une onde sur le métal.
3. **Particle field** : des dizaines de milliers de points portés par un champ de bruit. Le curseur les écarte ; maintenir les rassemble, relâcher les fait exploser.
4. **Noise displacement** : un relief de bruit « ridged » dessiné en courbes de niveau. X règle la fréquence, Y l'amplitude, le clic génère un nouveau relief.
5. **Morphing geometry** : un seul maillage qui passe par quatre formes analytiques. Le clic passe à la suivante, X tord l'objet.

---

## Architecture

```
src/
├─ main.tsx                  point d'entrée (polices, styles, montage React)
├─ App.tsx                   crée le moteur WebGL, branche le ticker et le scroll
│
├─ gl/                       couche WebGL impérative (aucun React ici)
│  ├─ Engine.ts              renderer, scène, boucle de rendu, couches d'interaction
│  ├─ state.ts               SceneState (objet unique animé par GSAP) + presets par section
│  ├─ Pointer.ts             position du curseur lissée, vitesse, état « pressé »
│  ├─ Quality.ts             niveau de qualité par appareil + résolution adaptative
│  ├─ objects/
│  │  ├─ Blob.ts             l'objet central (icosphère + shader custom)
│  │  ├─ Particles.ts        coquille de points (sphère de Fibonacci)
│  │  ├─ Orbit.ts            satellites chromés + anneau de lumière
│  │  └─ PostPass.ts         passe de composition plein écran
│  └─ shaders/
│     ├─ chunks/noise.glsl   bruit simplex 3D, champ vectoriel, hash
│     ├─ chunks/common.glsl  constantes, rotation 2D, palette cosinus, tone mapping ACES
│     ├─ chunks/env.glsl     studio photo procédural (softboxes) pour les reflets
│     ├─ blob.vert/.frag     morphing + déplacement + normales / chrome, Fresnel, irisation
│     ├─ particles.vert/.frag
│     ├─ ring.vert/.frag
│     ├─ post.vert/.frag     distorsion UV liquide, aberration chromatique, grain
│     └─ index.ts            mini préprocesseur `#include <chunk>`
│
├─ app/
│  ├─ director.ts            timeline GSAP maîtresse liée au scroll
│  ├─ scroll.ts              Lenis ↔ ticker GSAP ↔ ScrollTrigger
│  ├─ store.ts               singletons partagés + petits signaux pour l'UI
│  └─ motion.ts              détection de prefers-reduced-motion
│
├─ components/               HUD, curseur, découpe de texte, effet « scramble »
├─ sections/                 Entry, Form, Experiments, About, Contact
└─ styles/global.css
```

### Flux de données

```
GSAP (intro, timeline de scroll, tweens de clic)
        │ écrit dans
        ▼
   SceneState  ──────────►  Engine.update()  ◄──── Pointer, vitesse de scroll
  (amp, shape, liquid…)       │  calcule les couches d'interaction
                              ▼
                        uniforms des shaders  ──►  rendu
```

- **Un seul objet d'état.** Tout ce qui est visible dépend de `SceneState`. Les animations GSAP ne touchent jamais Three.js directement : elles animent des nombres, et le moteur les recopie dans les uniforms à chaque frame.
- **Les interactions s'ajoutent par-dessus.** L'attraction du curseur, la vitesse, les ondes de clic et le scroll sont calculés dans le moteur et ajoutés à l'état, pas mélangés dedans. Le scroll peut donc être rembobiné sans perdre d'information.
- **React ne re-rend jamais à chaque frame.** Les valeurs qui changent en continu (FPS, coordonnées, télémétrie) sont écrites directement dans le DOM depuis le ticker GSAP.

### Le « director » de scroll

`app/director.ts` construit **une seule** timeline GSAP liée à toute la page, où **1 unité de temps = 1 hauteur d'écran de scroll**. Chaque changement de scène est placé exactement là où sa section se trouve dans le document.

Chaque tween est un `fromTo` construit à partir d'un état cumulé. La timeline est donc déterministe : on peut la reconstruire au redimensionnement sans que les valeurs de départ dérivent.

---

## Les shaders

| Fichier | Techniques |
| --- | --- |
| `blob.vert` | Interpolation entre 4 formes analytiques (sphère, cube, octaèdre, fleur) · bruit simplex avec domain warping · bruit « ridged » · attraction vers le curseur · ondes de clic propagées sur la sphère · torsion · **normales recalculées par différences finies** dans le plan tangent |
| `blob.frag` | Réflexion d'un environnement 100 % procédural (aucune image HDR) · Fresnel · irisation « couche mince » (palette cosinus) · reflet spéculaire qui suit le curseur · courbes de niveau anti-aliasées avec `fwidth` |
| `particles.vert` | Champ vectoriel de bruit · dispersion par particule · répulsion / attraction du curseur · taille selon la profondeur |
| `post.frag` | Distorsion des UV en lentille liquide autour du curseur · traînée selon la vitesse · déformation en barillet pour les transitions · aberration chromatique · tone mapping ACES · vignette · grain |

Les shaders sont des fichiers `.glsl`/`.vert`/`.frag` importés en texte (`?raw`). `shaders/index.ts` résout les `#include <noise>`, `<common>` et `<env>` avant que Three.js ne les compile.

---

## Performance

- **Un seul contexte WebGL**, une passe de scène vers une cible hors écran (half-float, MSAA selon l'appareil), puis une passe de composition. Pas d'EffectComposer.
- **Niveau de qualité au démarrage** (`Quality.ts`) : densité du maillage, nombre de particules, MSAA et résolution max selon le type d'appareil.
- **Résolution adaptative** : les FPS sont mesurés en continu. En dessous de 50 FPS la résolution baisse, et elle remonte prudemment quand il y a de la marge.
- **Pas de travail inutile** : les objets invisibles sont désactivés, et les shaders sont compilés avant l'intro pour éviter les saccades.
- **`prefers-reduced-motion`** : pas de chorégraphie d'intro, pas de scroll fluide, temps ralenti, pas de distorsion liée à la vitesse.
- **Mobile** : maillages plus légers, moins de particules, mise en page adaptée (l'objet remonte, le texte passe en bas).

---

## Personnaliser

- **Contenus** : les textes sont dans `src/sections/*.tsx`. L'adresse, l'email et les réseaux sociaux de `Contact.tsx` sont des exemples à remplacer.
- **Ambiance 3D par section** : les presets dans `src/gl/state.ts`.
- **Emplacement des transitions** : les `steps` dans `src/app/director.ts`.
- **Reflets du chrome** : les softboxes dans `src/gl/shaders/chunks/env.glsl`.
