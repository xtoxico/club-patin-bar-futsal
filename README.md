# Club Patín Bar F.S. · Super Futsal 16-bit

Juego arcade 2D **pixel-art 16-bit estilo Captain Tsubasa** basado en el equipo de fútbol sala **Club Patín Bar F.S.** de Torredonjimeno, con **Eduardo #10** como capitán y toda la plantilla.

🌐 **URL del juego:** https://patinfc.antoniotirado.com

## Características
- **Equipaciones reales del Club Patín Bar F.S.:** 1ª equipación a franjas horizontales verdiblancas (espalda verde lisa con dorsal blanco, pantalón negro y medias verdes), 2ª equipación blanca, y equipaciones de portero en rojo y azul celeste.
- **Pabellón de Torredonjimeno:** pista de parqué de madera natural, escudo del club en el centro, porterías rojiblancas, vallas con patrocinadores y guiños locales (*Tesoro de Torredonjimeno, GM Dra. Gracia Moreno, Cafetería 57, Rest. Los Arcos, Gráficas La Paz, Ska Logística, Casa Palacio*) y los **3 entrenadores** en el banquillo.
- **Plantilla completa (11 jugadores):** Eduardo ★ #10 (Capitán), Iker, Guillermo, Martina, Marcos, Pablo, Iker M., Bruno, Mario, Gabriel y Pablo M. Cada uno con su aspecto personalizado y **Supertiro estilo Captain Tsubasa** con escena anime 16-bit.
- **Modos de juego:** Torneo **Copa de Jaén** (Torredelcampo, Martos, Porcuna, Mengíbar y Gran Final contra Jaén Paraíso Jr.) y **Partido Rápido**, con 3 niveles de dificultad (*Peque*, *Benjamín* y *Leyenda*).
- **Multiplataforma:** Jugable con teclado en PC y con **joystick virtual + botones arcade táctiles** en móvil y tablet.
- **Audio 16-bit:** Efectos retro y música chiptune generados con Web Audio API (sin archivos externos).

## Controles (PC)
- **Mover:** `WASD` o Flechas
- **Pase / Cambiar jugador:** `Z`, `J` o `Enter`
- **Tiro / Robar balón:** `X` o `K`
- **Regate relámpago / Sprint:** `C` o `Shift`
- **★ SUPERTIRO (al 100% Espíritu):** `Espacio` o `L`
- **Pausa:** `P` o `Esc`

## Ejecutar en local
Es 100% estático (HTML5 Canvas + ES Modules, sin paso de build):

```bash
python3 -m http.server 8080
# Abrir http://localhost:8080
```

## Despliegue con Docker
```bash
docker build -t club-patin-bar-futsal .
docker run -d -p 8080:80 --name patinfc club-patin-bar-futsal
```

## Personalizar la plantilla
Todos los nombres, dorsales, posiciones, aspectos y supertiros se editan fácilmente en [`src/data/roster.js`](src/data/roster.js).
