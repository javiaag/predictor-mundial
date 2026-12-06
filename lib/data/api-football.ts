import { getDb } from "@/lib/db/client";

const BASE_URL = "https://v3.football.api-sports.io";

const DEFAULT_TTL_SECONDS = 6 * 60 * 60;
const DEFAULT_RETRIES = 3;

export class ApiFootballError extends Error {}

interface FetchOptions {
  /** Tiempo de vida del cache en segundos. Default: 6 horas. */
  ttlSeconds?: number;
  /** Si es true, ignora el cache y fuerza una llamada a la API. */
  force?: boolean;
}

interface CacheRow {
  response: string;
  fetched_at: string;
}

function getCacheKey(endpoint: string, params: Record<string, string>): string {
  const sorted = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return `${endpoint}?${sorted}`;
}

function readCache(key: string, ttlSeconds: number): unknown | null {
  const db = getDb();
  const row = db
    .prepare("SELECT response, fetched_at FROM api_cache WHERE cache_key = ?")
    .get(key) as CacheRow | undefined;
  if (!row) return null;

  const ageSeconds = (Date.now() - new Date(row.fetched_at).getTime()) / 1000;
  if (ageSeconds > ttlSeconds) return null;

  return JSON.parse(row.response);
}

function writeCache(key: string, response: unknown): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO api_cache (cache_key, response, fetched_at) VALUES (?, ?, ?)
     ON CONFLICT(cache_key) DO UPDATE SET response = excluded.response, fetched_at = excluded.fetched_at`
  ).run(key, JSON.stringify(response), new Date().toISOString());
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  retries = DEFAULT_RETRIES
): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, init);
      if (res.status === 429 || res.status >= 500) {
        throw new ApiFootballError(`API-Football respondio ${res.status}`);
      }
      return res;
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        const delayMs = 500 * 2 ** attempt;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new ApiFootballError("Fallo desconocido llamando a API-Football");
}

/**
 * GET generico contra API-Football via API-Sports (acceso directo, sin
 * RapidAPI) con cache en SQLite y reintentos con backoff exponencial. El
 * plan free permite 100 requests/dia, por lo que el cron diario debe
 * apoyarse en este cache para no agotarlo.
 */
export async function apiFootballGet<T>(
  endpoint: string,
  params: Record<string, string> = {},
  options: FetchOptions = {}
): Promise<T> {
  const { ttlSeconds = DEFAULT_TTL_SECONDS, force = false } = options;
  const cacheKey = getCacheKey(endpoint, params);

  if (!force) {
    const cached = readCache(cacheKey, ttlSeconds);
    if (cached !== null) return cached as T;
  }

  const apiKey = process.env.APISPORTS_KEY;
  if (!apiKey) {
    throw new ApiFootballError(
      "APISPORTS_KEY no esta configurada. Define la variable en .env.local"
    );
  }

  const url = new URL(`${BASE_URL}${endpoint}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const res = await fetchWithRetry(url.toString(), {
    headers: {
      "x-apisports-key": apiKey,
    },
  });

  if (!res.ok) {
    throw new ApiFootballError(
      `API-Football respondio ${res.status}: ${res.statusText}`
    );
  }

  const data = (await res.json()) as T;
  writeCache(cacheKey, data);
  return data;
}
