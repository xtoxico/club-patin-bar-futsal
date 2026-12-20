# Club Patín Bar F.S. · Super Futsal 16-bit

Juego arcade 2D **pixel-art 16-bit estilo Captain Tsubasa** basado en el equipo **Benjamín del Club Patín Bar F.S.** de Torredonjimeno (**3ª Andaluza Benjamín F.S. Jaén · Temporada 2026-2027**), con **Eduardo ★ #10** como capitán y toda la plantilla oficial.

🌐 **URL del juego:** https://patinfc.antoniotirado.com

## Características
- **Liga real 3ª Andaluza Benjamín F.S. (Jaén) 2026-27:** incluye los **9 rivales oficiales** de la RFAF con sus colores reales de equipación, pabellones y clasificación: *C.D. U.D. San Felipe, C.D. Andújar F.S. "B", C.D. Atlético Mengíbar "B", Jaén Paraíso Interior F.S. "B", C.P. Maristas Jaén "B", C.D. Bailén 2008 F.S., C.D. Armisa Santa Ana F.S., C.D. Avanza Jaén* y el líder *A.C.D. Aeduja*.
- **Plantilla oficial (10 jugadores):** **Eduardo ★ #10** (Capitán), **Iker (#1)**, **Guillermo (#2)**, **Martina (#11)**, **Marcos (#9)**, **Pablo C. (#4)**, **Pablo S. (#5)**, **Mario (#6)**, **Bruno (#8)** y **Gabriel (#13)**. Cuerpo técnico en el banquillo: **Antonio Javier**, **Alejandro** y **Raúl**.
- **Pabellón Municipal Matías Prats (Torredonjimeno):** pista de parqué, escudo oficial del club (fundado en 1995, +30 años de historia), porterías rojiblancas y vallas con patrocinadores reales (*Tesoro de Torredonjimeno, GM Dra. Gracia Moreno, Cafetería 57, Rest. Los Arcos, Gráficas La Paz, Ska Logística, Casa Palacio, patinfs.es*).
- **Equipaciones reales:** 1ª Verdiblanca a franjas horizontales (espalda verde con dorsal blanco, pantalón negro y medias verdes), 2ª Blanca y porteros en rojo o celeste.
- **Estilo Captain Tsubasa:** barra de Espíritu, regate relámpago, **escenas anime 16-bit** de Supertiros y Superparadas, y audio chiptune Web Audio.
- **PC, Móvil y Tablet:** teclado en ordenador y **joystick virtual + botones táctiles** en móvil y tablet.

## Controles (PC)
- **Mover:** `WASD` o Flechas
- **Pase / Cambiar jugador:** `Z`, `J` o `Enter`
- **Tiro / Robar balón:** `X` o `K`
- **Regate relámpago / Sprint:** `C` o `Shift`
- **★ SUPERTIRO (al 100% Espíritu):** `Espacio` o `L`
- **Pausa:** `P` o `Esc`

## Despliegue rápido con Docker
```bash
docker build -t patinfc:latest .
docker run -d -p 8080:80 --name patinfc patinfc:latest
```
