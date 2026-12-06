import { describe, expect, it } from "vitest";
import { computeStrengthRatings } from "./strength";

describe("computeStrengthRatings", () => {
  it("un equipo sin valor de mercado conserva exactamente sus puntos FIFA", () => {
    const ratings = computeStrengthRatings([
      { fifaPoints: 1800, marketValue: 1000 },
      { fifaPoints: 1500 },
      { fifaPoints: 1400, marketValue: 100 },
    ]);

    expect(ratings[1]).toBeCloseTo(1500, 10);
  });

  it("mas valor de mercado sube la fuerza combinada para puntos FIFA empatados", () => {
    const ratings = computeStrengthRatings([
      { fifaPoints: 1700, marketValue: 1000 },
      { fifaPoints: 1700, marketValue: 100 },
      { fifaPoints: 1400, marketValue: 500 },
    ]);

    expect(ratings[0]).toBeGreaterThan(ratings[1]);
  });

  it("la fuerza combinada queda dentro del rango de puntos FIFA del conjunto", () => {
    const teams = [
      { fifaPoints: 1876.11, marketValue: 820.7 },
      { fifaPoints: 1827.05, marketValue: 1345 },
      { fifaPoints: 1381.73 },
      { fifaPoints: 1451.73, marketValue: 14.275 },
    ];
    const ratings = computeStrengthRatings(teams);

    const fifaMin = Math.min(...teams.map((t) => t.fifaPoints));
    const fifaMax = Math.max(...teams.map((t) => t.fifaPoints));

    for (const rating of ratings) {
      expect(rating).toBeGreaterThanOrEqual(fifaMin);
      expect(rating).toBeLessThanOrEqual(fifaMax);
    }
  });

  it("mezcla 80% FIFA / 20% valor de mercado normalizados", () => {
    const ratings = computeStrengthRatings([
      { fifaPoints: 1900, marketValue: 100 },
      { fifaPoints: 1900, marketValue: 1100 },
      { fifaPoints: 1400, marketValue: 100 },
      { fifaPoints: 1400, marketValue: 1100 },
    ]);

    // Ambos equipos con fifaPoints=1900 estan en normFifa=1; el de mas
    // valor de mercado (normMarket=1) llega al tope del rango FIFA (1900),
    // el otro (normMarket=0) queda 20% por debajo de ese tope.
    expect(ratings[1]).toBeCloseTo(1900, 10);
    expect(ratings[0]).toBeCloseTo(1900 - 0.2 * (1900 - 1400), 10);
  });
});
