import { describe, expect, it } from "vitest";
import { projectCorners } from "./corners";

describe("projectCorners", () => {
  it("over + under = 1", () => {
    const { over, under } = projectCorners(1.35, 1.35);
    expect(over + under).toBeCloseTo(1, 10);
  });

  it("la linea siempre termina en .5", () => {
    const { line } = projectCorners(1.35, 1.35);
    expect(line - Math.floor(line)).toBeCloseTo(0.5, 10);
  });

  it("partidos con mas goles esperados generan mas corners esperados", () => {
    const lowScoring = projectCorners(0.8, 0.6);
    const highScoring = projectCorners(2.5, 2.0);

    expect(highScoring.expectedTotalCorners).toBeGreaterThan(
      lowScoring.expectedTotalCorners
    );
  });

  it("over queda dentro de [0, 1]", () => {
    const { over } = projectCorners(2.5, 2.0);
    expect(over).toBeGreaterThanOrEqual(0);
    expect(over).toBeLessThanOrEqual(1);
  });
});
