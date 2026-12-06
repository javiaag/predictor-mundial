# Predictor Mundial 2026 — IA

Aplicación web que predice el Mundial 2026 con un modelo estadístico propio: probabilidades de cada partido, clasificación proyectada de los 12 grupos y probabilidad de campeón de las 48 selecciones.

🌐 **Demo pública:** https://predictor-mundial.vercel.app

> Análisis estadístico de entretenimiento. No es asesoría de apuestas.

## Qué hace

- **Por partido:** resultado (1X2), goles totales, ambos marcan, marcadores exactos más probables, tarjetas, córners y goleadores.
- **Por grupo:** tabla de clasificación proyectada.
- **Torneo completo:** probabilidad de que cada selección llegue a cada ronda y gane el Mundial, más la Bota de Oro.
- **Datos reales y actualización automática:** un proceso diario descarga los resultados nuevos, recalcula el modelo y publica las predicciones.

## El modelo

1. **Fuerza de cada selección:** combina los puntos del ranking FIFA (80 %) con el valor de mercado de la plantilla (20 %) en una escala tipo Elo.
2. **Goles esperados (λ):** para cada cruce se calculan los goles esperados de cada equipo a partir de esa fuerza, con un ajuste suave por forma reciente, ataque, defensa y ventaja de anfitrión.
3. **Distribución de Poisson:** con los dos λ se construye la matriz de probabilidad de todos los marcadores, de la que salen el 1X2, el over/under, ambos marcan y los marcadores exactos.
4. **Simulación de Monte Carlo:** el torneo completo (fase de grupos + eliminatorias) se simula **10.000 veces** y se cuentan las frecuencias para obtener la probabilidad de campeón y de cada ronda.

El modelo está separado de la ingesta de datos y de la interfaz, y está cubierto por **tests unitarios con Vitest** (Poisson, λ, Monte Carlo, tarjetas, córners, goleadores…).

## Arquitectura

```
Cron diario (Vercel Cron, protegido con secreto)
  → Ingesta de datos (API-Football)
  → Recalcula el modelo (Poisson + Monte Carlo)
  → Guarda las predicciones en una base de datos SQL en la nube (Turso / libSQL)
  → La web (Next.js) lee y muestra los resultados
```

| Carpeta | Contenido |
|---|---|
| `lib/model/` | El modelo matemático (sin llamadas a red, totalmente testeable) |
| `lib/data/` | Cliente de API-Football y normalización de datos |
| `lib/db/` | Esquema SQL y repositorios (SQLite en local, Turso en producción) |
| `app/` | Páginas (inicio, grupos, partidos) y endpoint `/api/cron` |
| `scripts/` | Utilidades: carga inicial, recálculo manual, sincronización con Turso |

## Tecnologías

Next.js 15 · React · TypeScript · Tailwind CSS · SQL (SQLite / Turso) · Vitest · Vercel

## Ejecutarlo en local

1. `pnpm install`
2. Copia `.env.example` como `.env.local` y rellena tus claves (API-Football y, opcionalmente, Turso).
3. `pnpm db:seed` para crear la base de datos local y `pnpm cron:run` para calcular las predicciones.
4. `pnpm dev` y abre http://localhost:3000

Las claves nunca se suben al repositorio: `.env.local` está en `.gitignore` y en producción se configuran como variables de entorno en Vercel.

## Qué aprendí

- Modelar goles con la distribución de Poisson y simular un torneo entero con Monte Carlo.
- Separar un proyecto en capas (datos, modelo, interfaz) para poder testear el modelo por separado.
- Migrar de un archivo JSON estático a una base de datos SQL en la nube.
- Automatizar procesos con cron jobs y proteger un endpoint con un secreto.
- Gestionar claves de API de forma segura con variables de entorno.
- Depurar errores reales en producción (por ejemplo, un fallo de zona horaria en las fechas de los partidos).

---

Proyecto de aprendizaje: partí de un tutorial de Juan David Sierra y lo amplié y desplegué en producción con ayuda de herramientas de IA (Claude Code).
