import { describe, expect, it } from "vitest";
import { computeLambdas } from "./lambda";

describe("computeLambdas", () => {
  it("dos equipos con los mismos puntos FIFA producen lambdas iguales (~1.35)", () => {
    const { lambdaHome, lambdaAway } = computeLambdas(
      { fifaRank: 50, strengthRating: 1500 },
      { fifaRank: 50, strengthRating: 1500 }
    );

    expect(lambdaHome).toBeCloseTo(1.35, 6);
    expect(lambdaAway).toBeCloseTo(1.35, 6);
  });

  it("el equipo con mas puntos FIFA recibe un lambda mayor", () => {
    const { lambdaHome, lambdaAway } = computeLambdas(
      { fifaRank: 1, strengthRating: 1876 },
      { fifaRank: 100, strengthRating: 1450 }
    );

    expect(lambdaHome).toBeGreaterThan(lambdaAway);
  });

  it("una diferencia de puntos FIFA mas grande mueve mas el ratio de goles esperados", () => {
    const close = computeLambdas(
      { fifaRank: 1, strengthRating: 1700 },
      { fifaRank: 2, strengthRating: 1690 }
    );
    const wide = computeLambdas(
      { fifaRank: 1, strengthRating: 1800 },
      { fifaRank: 50, strengthRating: 1650 }
    );

    const closeRatio = close.lambdaHome / close.lambdaAway;
    const wideRatio = wide.lambdaHome / wide.lambdaAway;

    expect(wideRatio).toBeGreaterThan(closeRatio * 1.2);
  });

  it("la ventaja de localia (isHost) sube el lambda del local en torno a un 4%", () => {
    const withoutHost = computeLambdas(
      { fifaRank: 30, strengthRating: 1550 },
      { fifaRank: 30, strengthRating: 1550 }
    );
    const withHost = computeLambdas(
      { fifaRank: 30, strengthRating: 1550, isHost: true },
      { fifaRank: 30, strengthRating: 1550 }
    );

    expect(withHost.lambdaHome).toBeGreaterThan(withoutHost.lambdaHome);
    expect(withHost.lambdaHome / withoutHost.lambdaHome).toBeCloseTo(1.04, 5);
  });

  it("una defensa rival solida reduce el lambda propio", () => {
    const vsWeakDefense = computeLambdas(
      { fifaRank: 30, strengthRating: 1550 },
      { fifaRank: 30, strengthRating: 1550, defenseRating: 1.2 }
    );
    const vsStrongDefense = computeLambdas(
      { fifaRank: 30, strengthRating: 1550 },
      { fifaRank: 30, strengthRating: 1550, defenseRating: 0.8 }
    );

    expect(vsStrongDefense.lambdaHome).toBeLessThan(vsWeakDefense.lambdaHome);
  });

  it("una buena forma reciente sube el lambda propio", () => {
    const neutral = computeLambdas(
      { fifaRank: 30, strengthRating: 1550 },
      { fifaRank: 30, strengthRating: 1550 }
    );
    const goodForm = computeLambdas(
      { fifaRank: 30, strengthRating: 1550, formRating: 1 },
      { fifaRank: 30, strengthRating: 1550 }
    );

    expect(goodForm.lambdaHome).toBeGreaterThan(neutral.lambdaHome);
  });

  it("los lambdas siempre quedan dentro de [0.2, 5] aun en extremos", () => {
    const extreme = computeLambdas(
      { fifaRank: 1, strengthRating: 1950 },
      { fifaRank: 210, strengthRating: 1000 }
    );

    expect(extreme.lambdaHome).toBeLessThanOrEqual(5);
    expect(extreme.lambdaHome).toBeGreaterThanOrEqual(0.2);
    expect(extreme.lambdaAway).toBeLessThanOrEqual(5);
    expect(extreme.lambdaAway).toBeGreaterThanOrEqual(0.2);
  });
});
