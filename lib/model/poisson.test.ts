import { describe, expect, it } from "vitest";
import {
  bttsProbs,
  cleanSheetProbs,
  doubleChanceProbs,
  outcomeProbs,
  overUnderProbs,
  poissonCdf,
  poissonPmf,
  scoreMatrix,
  topScorelines,
} from "./poisson";

describe("poissonPmf / poissonCdf", () => {
  it("poissonPmf(lambda, 0) coincide con e^-lambda", () => {
    expect(poissonPmf(2, 0)).toBeCloseTo(Math.exp(-2), 10);
  });

  it("la suma de la pmf sobre k=0..30 es ~1", () => {
    let total = 0;
    for (let k = 0; k <= 30; k++) total += poissonPmf(2.5, k);
    expect(total).toBeCloseTo(1, 8);
  });

  it("poissonCdf es creciente y tiende a 1", () => {
    expect(poissonCdf(1.5, 30)).toBeCloseTo(1, 8);
    expect(poissonCdf(1.5, 5)).toBeGreaterThan(poissonCdf(1.5, 1));
  });
});

describe("scoreMatrix", () => {
  it("la suma de toda la matriz es ~1", () => {
    const matrix = scoreMatrix(1.4, 1.1);
    const total = matrix.flat().reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(1, 6);
  });
});

describe("outcomeProbs", () => {
  it("homeWin + draw + awayWin ~= 1", () => {
    const matrix = scoreMatrix(1.4, 1.1);
    const { homeWin, draw, awayWin } = outcomeProbs(matrix);
    expect(homeWin + draw + awayWin).toBeCloseTo(1, 6);
  });

  it("un local mas ofensivo tiene mayor prob. de ganar", () => {
    const matrix = scoreMatrix(2.2, 0.8);
    const { homeWin, awayWin } = outcomeProbs(matrix);
    expect(homeWin).toBeGreaterThan(awayWin);
  });
});

describe("doubleChanceProbs", () => {
  it("homeOrDraw + awayWin ~= 1 y drawOrAway + homeWin ~= 1", () => {
    const matrix = scoreMatrix(1.6, 1.2);
    const outcome = outcomeProbs(matrix);
    const dc = doubleChanceProbs(outcome);

    expect(dc.homeOrDraw + outcome.awayWin).toBeCloseTo(1, 5);
    expect(dc.drawOrAway + outcome.homeWin).toBeCloseTo(1, 5);
  });
});

describe("overUnderProbs", () => {
  it("over + under = 1 y over baja al subir la linea", () => {
    const matrix = scoreMatrix(1.35, 1.35);
    const line15 = overUnderProbs(matrix, 1.5);
    const line25 = overUnderProbs(matrix, 2.5);
    const line35 = overUnderProbs(matrix, 3.5);

    expect(line25.over + line25.under).toBeCloseTo(1, 10);
    expect(line15.over).toBeGreaterThan(line25.over);
    expect(line25.over).toBeGreaterThan(line35.over);
  });
});

describe("bttsProbs", () => {
  it("yes + no = 1 y yes es razonable para dos equipos ofensivos", () => {
    const matrix = scoreMatrix(1.5, 1.5);
    const { yes, no } = bttsProbs(matrix);

    expect(yes + no).toBeCloseTo(1, 10);
    expect(yes).toBeGreaterThan(0.5);
  });
});

describe("topScorelines", () => {
  it("devuelve topN marcadores ordenados de mayor a menor probabilidad", () => {
    const matrix = scoreMatrix(1.35, 1.1);
    const top = topScorelines(matrix, 5);

    expect(top).toHaveLength(5);
    for (let i = 1; i < top.length; i++) {
      expect(top[i - 1].prob).toBeGreaterThanOrEqual(top[i].prob);
    }
  });
});

describe("cleanSheetProbs", () => {
  it("un rival con goles esperados muy bajos sube la prob. de clean sheet propio", () => {
    const matrix = scoreMatrix(1.35, 0.2);
    const { home } = cleanSheetProbs(matrix);
    expect(home).toBeGreaterThan(0.7);
  });
});
