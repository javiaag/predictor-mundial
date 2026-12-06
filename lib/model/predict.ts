import { computeLambdas, type TeamStrengthInput } from "./lambda";
import {
  bttsProbs,
  cleanSheetProbs,
  doubleChanceProbs,
  outcomeProbs,
  overUnderProbs,
  scoreMatrix,
  topScorelines,
  type BttsProbs,
  type CleanSheetProbs,
  type DoubleChanceProbs,
  type MatchOutcomeProbs,
  type OverUnderProbs,
  type Scoreline,
} from "./poisson";
import { projectCards, type CardsProjection, type MatchStage } from "./cards";
import { projectCorners, type CornersProjection } from "./corners";
import {
  projectScorers,
  type PlayerGoalInput,
  type PlayerScorerProjection,
} from "./scorers";

export interface MatchPredictionInput {
  home: TeamStrengthInput;
  away: TeamStrengthInput;
  stage: MatchStage;
  homePlayers?: PlayerGoalInput[];
  awayPlayers?: PlayerGoalInput[];
}

export interface MatchPrediction {
  lambdaHome: number;
  lambdaAway: number;
  outcome: MatchOutcomeProbs;
  doubleChance: DoubleChanceProbs;
  overUnder: {
    line15: OverUnderProbs;
    line25: OverUnderProbs;
    line35: OverUnderProbs;
  };
  btts: BttsProbs;
  topScorelines: Scoreline[];
  cleanSheet: CleanSheetProbs;
  cards: CardsProjection;
  corners: CornersProjection;
  scorers: {
    home: PlayerScorerProjection[];
    away: PlayerScorerProjection[];
  };
}

/**
 * Punto de entrada unico del modelo: dado el estado de dos equipos y la fase
 * del partido, calcula todos los mercados de PLAN.md. Es la unica funcion
 * que el cron y el dashboard necesitan llamar.
 */
export function predictMatch(input: MatchPredictionInput): MatchPrediction {
  const { lambdaHome, lambdaAway } = computeLambdas(input.home, input.away);
  const matrix = scoreMatrix(lambdaHome, lambdaAway);
  const outcome = outcomeProbs(matrix);

  return {
    lambdaHome,
    lambdaAway,
    outcome,
    doubleChance: doubleChanceProbs(outcome),
    overUnder: {
      line15: overUnderProbs(matrix, 1.5),
      line25: overUnderProbs(matrix, 2.5),
      line35: overUnderProbs(matrix, 3.5),
    },
    btts: bttsProbs(matrix),
    topScorelines: topScorelines(matrix, 5),
    cleanSheet: cleanSheetProbs(matrix),
    cards: projectCards({ stage: input.stage, drawProb: outcome.draw }),
    corners: projectCorners(lambdaHome, lambdaAway),
    scorers: {
      home: projectScorers(lambdaHome, lambdaAway, input.homePlayers ?? []),
      away: projectScorers(lambdaAway, lambdaHome, input.awayPlayers ?? []),
    },
  };
}
