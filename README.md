# Sèries setmanals

PWA per veure quantes sèries directes setmanals portes de cada múscul, a partir de l'exportació CSV de Hevy, i planificar l'entrenament d'avui. Tot es desa al dispositiu: no hi ha servidor ni comptes.

## En local

    npm install
    npm run dev      # a l'ordinador
    npm run phone    # també des del mòbil, a la mateixa wifi: http://IP-DE-L-ORDINADOR:5181
    npm test

## Publicar

Cada `push` a `main` passa els tests i publica a GitHub Pages (`.github/workflows/deploy.yml`). Cal activar-ho un cop a **Settings > Pages > Source: GitHub Actions**.

El CSV real i els tests que en depenen són a `.gitignore` i no s'han de pujar mai.
