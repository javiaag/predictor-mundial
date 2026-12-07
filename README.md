# Predictor Mundial 2026 — IA

Aplicación web que predijo el Mundial 2026 con un modelo estadístico propio: probabilidades de cada partido, clasificación proyectada de los 12 grupos y probabilidad de campeón de las 48 selecciones.

**El Mundial terminó el 19 de julio de 2026 y la web quedó como archivo:** muestra cada predicción tal como se guardó antes del partido, junto al resultado real, y un balance de cuánto acertó el modelo.

🌐 **Demo pública:** https://predictor-mundial.vercel.app

> Análisis estadístico de entretenimiento. No es asesoría de apuestas.

## Qué hace

- **Por partido:** resultado (1X2), goles totales, ambos marcan, marcadores exactos más probables, tarjetas, córners y goleadores. En los partidos jugados, la predicción previa aparece junto al resultado real, con la marca de acierto.
- **Por grupo:** tabla de clasificación proyectada.
- **Torneo completo:** probabilidad de que cada selección llegue a cada ronda y gane el Mundial.
- **Proyección frente a realidad** (`/proyeccion`): lo que esperaba el modelo antes del torneo, ronda a ronda, frente a la ronda a la que llegó cada selección.
- **Balance** (`/balance`): acierto, Brier score frente a dos referencias simples y gráfica de calibración.

## Resultados del modelo

Evaluados sobre los **72 partidos de la fase de grupos**, los únicos con una predicción guardada antes del pitido inicial, y con el marcador a los 90 minutos.

| Métrica | Modelo | «Gana el mejor del ranking FIFA» | «33 % a cada resultado» |
|---|---|---|---|
| Acierto 1X2 | **61,1 %** (44 de 72) | 59,7 % (43 de 72) | 33,3 % |
| Brier score del 1X2 (menos es mejor) | **0,505** | 0,806 | 0,667 |
| Marcador exacto | 9 de 72 (esperaba unos 8) | – | – |
| Marcador real en su top 5 | 34 de 72 | – | – |

- **Acierta casi lo mismo que el ranking FIFA, pero con probabilidades mucho mejores.** El Brier score castiga estar muy seguro y fallar, y ahí el modelo mejora con claridad a las dos referencias.
- **Torneo:** las cuatro semifinalistas fueron las cuatro favoritas del modelo (Francia, España, Argentina e Inglaterra). Su favorita para el título era Francia (17,8 %); ganó España, su segunda opción (15,5 %), en la final contra Argentina, la tercera (15,0 %).
- **Limitaciones:**
  - El modelo nunca eligió el empate como resultado más probable, y hubo 20 empates en 72 partidos.
  - De las eliminatorias no se guardó ninguna predicción previa, así que no se evalúan.
  - La proyección del torneo es una única foto anterior al primer partido: no hay evolución día a día.

## El modelo

1. **Fuerza de cada selección:** combina los puntos del ranking FIFA (80 %) con el valor de mercado de la plantilla (20 %) en una escala tipo Elo.
2. **Goles esperados (λ):** para cada cruce se calculan los goles esperados de cada equipo a partir de esa fuerza, con un ajuste suave por forma reciente, ataque, defensa y ventaja de anfitrión.
3. **Distribución de Poisson:** con los dos λ se construye la matriz de probabilidad de todos los marcadores, de la que salen el 1X2, el over/under, ambos marcan y los marcadores exactos.
4. **Simulación de Monte Carlo:** el torneo completo (fase de grupos + eliminatorias) se simula **10.000 veces** y se cuentan las frecuencias para obtener la probabilidad de campeón y de cada ronda.

El modelo está separado de la ingesta de datos y de la interfaz, y está cubierto por **tests unitarios con Vitest** (Poisson, λ, Monte Carlo, tarjetas, córners, goleadores…).

## Arquitectura

Durante el torneo:

```
Cron diario (Vercel Cron, protegido con secreto)
  → Ingesta de datos (API-Football)
  → Recalcula el modelo (Poisson + Monte Carlo)
  → Guarda las predicciones en una base de datos SQL en la nube (Turso / libSQL)
  → La web (Next.js) lee y muestra los resultados
```

Como archivo, desde el final del Mundial:

```
SQLite local con las predicciones guardadas + resultados de openfootball
  → pnpm archive:export (valida y congela todo en JSON)
  → lib/data/archive/*.json, versionado en el repositorio
  → La web se genera entera como páginas estáticas, sin base de datos, API ni cron
```

| Carpeta | Contenido |
|---|---|
| `lib/model/` | El modelo matemático (sin llamadas a red, totalmente testeable) |
| `lib/evaluation/` | Evaluación: acierto por partido, Brier, calibración y proyección frente a realidad |
| `lib/data/archive/` | Los datos congelados del Mundial (predicciones, resultados y simulaciones) |
| `lib/data/` | Cliente de API-Football y normalización de datos |
| `lib/db/` | Esquema SQL y repositorios (el de producción lee el archivo JSON) |
| `app/` | Páginas: inicio, grupos, partidos, proyección y balance |
| `scripts/` | Utilidades: carga inicial, recálculo manual y exportación del archivo |

## Tecnologías

Next.js 15 · React · TypeScript · Tailwind CSS · Recharts · SQL (SQLite / Turso durante el torneo) · Vitest · Vercel

## Ejecutarlo en local

1. `pnpm install`
2. `pnpm dev` y abre http://localhost:3000

No hace falta ninguna clave: la web lee el archivo JSON del repositorio. `pnpm test` ejecuta los tests y `pnpm build` genera la web estática.

Los scripts del torneo (`pnpm db:seed`, `pnpm cron:run`, `pnpm archive:export`) se conservan para documentar el proceso. Necesitan la base de datos SQLite local y una clave de API-Football en `.env.local`, que nunca se sube al repositorio (está en `.gitignore`).

Fuente de los resultados: [openfootball/worldcup.json](https://github.com/openfootball/worldcup.json) (dominio público).

## Qué aprendí

- Modelar goles con la distribución de Poisson y simular un torneo entero con Monte Carlo.
- Separar un proyecto en capas (datos, modelo, interfaz) para poder testear el modelo por separado.
- Migrar de un archivo JSON estático a una base de datos SQL en la nube.
- Automatizar procesos con cron jobs y proteger un endpoint con un secreto.
- Gestionar claves de API de forma segura con variables de entorno.
- Evaluar un modelo probabilístico con honestidad: Brier score, calibración y comparación con referencias simples.
- Congelar un proyecto en producción como archivo estático y reproducible.
- Depurar errores reales en producción (por ejemplo, un fallo de zona horaria en las fechas de los partidos).

---

Proyecto de aprendizaje: partí de un tutorial de Juan David Sierra y lo amplié y desplegué en producción con ayuda de herramientas de IA (Claude Code).
