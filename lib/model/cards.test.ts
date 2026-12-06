import { describe, expect, it } from "vitest";
import { projectCards } from "./cards";

describe("projectCards", () => {
  it("over + under = 1", () => {
    const { overUnder } = projectCards({ stage: "group", drawProb: 0.25 });
    expect(overUnder.over + overUnder.under).toBeCloseTo(1, 10);
  });

  it("una fase eliminatoria espera mas tarjetas que la fase de grupos", () => {
    const group = projectCards({ stage: "group", drawProb: 0.25 });
    const knockout = projectCards({ stage: "knockout", drawProb: 0.25 });

    expect(knockout.expectedTotalCards).toBeGreaterThan(group.expectedTotalCards);
  });

  it("una mayor probabilidad de empate sube tarjetas y prob. de roja", () => {
    const tight = projectCards({ stage: "group", drawProb: 0.5 });
    const open = projectCards({ stage: "group", drawProb: 0.1 });

    expect(tight.expectedTotalCards).toBeGreaterThan(open.expectedTotalCards);
    expect(tight.redCardProb).toBeGreaterThan(open.redCardProb);
  });

  it("expectedYellowCards es proporcional al total esperado", () => {
    const { expectedTotalCards, expectedYellowCards } = projectCards({
      stage: "group",
      drawProb: 0.25,
    });

    expect(expectedYellowCards).toBeCloseTo(expectedTotalCards * 0.93, 10);
  });

  it("redCardProb queda acotada en [0, 0.35]", () => {
    const { redCardProb } = projectCards({ stage: "knockout", drawProb: 1 });
    expect(redCardProb).toBeGreaterThanOrEqual(0);
    expect(redCardProb).toBeLessThanOrEqual(0.35);
  });
});
