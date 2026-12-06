import type { Confederation } from "./types";

export interface Team2026Seed {
  name: string;
  code: string;
  confederation: Confederation;
  groupName: string;
  /**
   * Posicion derivada del ranking FIFA real (puntos FIFA/Coca-Cola al 10 de
   * junio de 2026, ver ranking-fifa-junio-2026.json): 1 = mas puntos. Las
   * selecciones que no aparecen en esa lista quedan ordenadas por debajo del
   * minimo (rank 50 = Uzbekistan), conservando su orden relativo previo.
   * Solo se usa para ordenar/sembrar el cuadro de eliminacion directa.
   */
  fifaRank: number;
  /**
   * Puntos del ranking FIFA/Coca-Cola al 10 de junio de 2026 (ver
   * ranking-fifa-junio-2026.json), escala tipo Elo (~1380-1880 en este
   * Mundial). Es el dato que usa el modelo (lib/model/lambda.ts) para
   * calcular la fuerza relativa de cada equipo. Las selecciones que no
   * aparecen en esa lista reciben un valor estimado por debajo del minimo
   * (Uzbekistan, 1458.73), separados por pasos de ~7 puntos.
   */
  fifaPoints: number;
  /**
   * Valor de mercado total de la plantilla segun Transfermarkt (mediados de
   * 2026, ver valores-mercado-plantillas-2026.json), en millones de euros.
   * Solo esta presente para las selecciones que aparecen en esa lista; el
   * resto usa unicamente fifaPoints (lib/model/strength.ts).
   */
  marketValue?: number;
  isHost: boolean;
}

/**
 * Sorteo final del Mundial 2026 (12 grupos de 4, A-L).
 * Sedes: Mexico, Estados Unidos, Canada (los tres con is_host = true).
 */
export const TEAMS_2026: Team2026Seed[] = [
  // Grupo A
  { name: "Mexico", code: "MEX", confederation: "CONCACAF", groupName: "A", fifaRank: 14, fifaPoints: 1687.48, marketValue: 164.6, isHost: true },
  { name: "Sudafrica", code: "RSA", confederation: "CAF", groupName: "A", fifaRank: 54, fifaPoints: 1430.73, isHost: false },
  { name: "Corea del Sur", code: "KOR", confederation: "AFC", groupName: "A", fifaRank: 25, fifaPoints: 1591.63, marketValue: 184.3, isHost: false },
  { name: "Chequia", code: "CZE", confederation: "UEFA", groupName: "A", fifaRank: 39, fifaPoints: 1505.74, isHost: false },

  // Grupo B
  { name: "Canada", code: "CAN", confederation: "CONCACAF", groupName: "B", fifaRank: 30, fifaPoints: 1559.48, marketValue: 185, isHost: true },
  { name: "Bosnia y Herzegovina", code: "BIH", confederation: "UEFA", groupName: "B", fifaRank: 53, fifaPoints: 1437.73, isHost: false },
  { name: "Catar", code: "QAT", confederation: "AFC", groupName: "B", fifaRank: 51, fifaPoints: 1451.73, marketValue: 14.275, isHost: false },
  { name: "Suiza", code: "SUI", confederation: "UEFA", groupName: "B", fifaRank: 19, fifaPoints: 1650.07, marketValue: 281.7, isHost: false },

  // Grupo C
  { name: "Brasil", code: "BRA", confederation: "CONMEBOL", groupName: "C", fifaRank: 6, fifaPoints: 1765.86, marketValue: 1135, isHost: false },
  { name: "Marruecos", code: "MAR", confederation: "CAF", groupName: "C", fifaRank: 7, fifaPoints: 1755.44, marketValue: 318.1, isHost: false },
  { name: "Haiti", code: "HAI", confederation: "CONCACAF", groupName: "C", fifaRank: 60, fifaPoints: 1388.73, isHost: false },
  { name: "Escocia", code: "SCO", confederation: "UEFA", groupName: "C", fifaRank: 42, fifaPoints: 1503.34, isHost: false },

  // Grupo D
  { name: "Estados Unidos", code: "USA", confederation: "CONCACAF", groupName: "D", fifaRank: 17, fifaPoints: 1671.24, marketValue: 270.2, isHost: true },
  { name: "Paraguay", code: "PAR", confederation: "CONMEBOL", groupName: "D", fifaRank: 40, fifaPoints: 1505.35, isHost: false },
  { name: "Australia", code: "AUS", confederation: "AFC", groupName: "D", fifaRank: 27, fifaPoints: 1579.34, marketValue: 41.25, isHost: false },
  { name: "Turquia", code: "TUR", confederation: "UEFA", groupName: "D", fifaRank: 22, fifaPoints: 1605.73, isHost: false },

  // Grupo E
  { name: "Alemania", code: "GER", confederation: "UEFA", groupName: "E", fifaRank: 10, fifaPoints: 1735.77, marketValue: 775, isHost: false },
  { name: "Curazao", code: "CUW", confederation: "CONCACAF", groupName: "E", fifaRank: 59, fifaPoints: 1395.73, isHost: false },
  { name: "Costa de Marfil", code: "CIV", confederation: "CAF", groupName: "E", fifaRank: 33, fifaPoints: 1540.87, isHost: false },
  { name: "Ecuador", code: "ECU", confederation: "CONMEBOL", groupName: "E", fifaRank: 23, fifaPoints: 1598.51, marketValue: 236.35, isHost: false },

  // Grupo F
  { name: "Paises Bajos", code: "NED", confederation: "UEFA", groupName: "F", fifaRank: 8, fifaPoints: 1753.57, marketValue: 671.7, isHost: false },
  { name: "Japon", code: "JPN", confederation: "AFC", groupName: "F", fifaRank: 18, fifaPoints: 1661.58, marketValue: 284.75, isHost: false },
  { name: "Suecia", code: "SWE", confederation: "UEFA", groupName: "F", fifaRank: 38, fifaPoints: 1509.79, isHost: false },
  { name: "Tunez", code: "TUN", confederation: "CAF", groupName: "F", fifaRank: 46, fifaPoints: 1476.40, marketValue: 54.1, isHost: false },

  // Grupo G
  { name: "Belgica", code: "BEL", confederation: "UEFA", groupName: "G", fifaRank: 9, fifaPoints: 1742.23, marketValue: 549.4, isHost: false },
  { name: "Egipto", code: "EGY", confederation: "CAF", groupName: "G", fifaRank: 29, fifaPoints: 1562.37, isHost: false },
  { name: "Iran", code: "IRN", confederation: "AFC", groupName: "G", fifaRank: 21, fifaPoints: 1619.58, marketValue: 51.375, isHost: false },
  { name: "Nueva Zelanda", code: "NZL", confederation: "OFC", groupName: "G", fifaRank: 61, fifaPoints: 1381.73, isHost: false },

  // Grupo H
  { name: "Espana", code: "ESP", confederation: "UEFA", groupName: "H", fifaRank: 2, fifaPoints: 1873.87, marketValue: 861, isHost: false },
  { name: "Cabo Verde", code: "CPV", confederation: "CAF", groupName: "H", fifaRank: 57, fifaPoints: 1409.73, isHost: false },
  { name: "Arabia Saudita", code: "KSA", confederation: "AFC", groupName: "H", fifaRank: 52, fifaPoints: 1444.73, marketValue: 14.5, isHost: false },
  { name: "Uruguay", code: "URU", confederation: "CONMEBOL", groupName: "H", fifaRank: 16, fifaPoints: 1673.07, marketValue: 423.95, isHost: false },

  // Grupo I
  { name: "Francia", code: "FRA", confederation: "UEFA", groupName: "I", fifaRank: 3, fifaPoints: 1870.69, marketValue: 1195, isHost: false },
  { name: "Senegal", code: "SEN", confederation: "CAF", groupName: "I", fifaRank: 15, fifaPoints: 1685.24, marketValue: 211.8, isHost: false },
  { name: "Irak", code: "IRQ", confederation: "AFC", groupName: "I", fifaRank: 56, fifaPoints: 1416.73, isHost: false },
  { name: "Noruega", code: "NOR", confederation: "UEFA", groupName: "I", fifaRank: 31, fifaPoints: 1557.44, isHost: false },

  // Grupo J
  { name: "Argentina", code: "ARG", confederation: "CONMEBOL", groupName: "J", fifaRank: 1, fifaPoints: 1876.11, marketValue: 820.7, isHost: false },
  { name: "Argelia", code: "ALG", confederation: "CAF", groupName: "J", fifaRank: 28, fifaPoints: 1571.04, isHost: false },
  { name: "Austria", code: "AUT", confederation: "UEFA", groupName: "J", fifaRank: 24, fifaPoints: 1597.41, isHost: false },
  { name: "Jordania", code: "JOR", confederation: "AFC", groupName: "J", fifaRank: 58, fifaPoints: 1402.73, isHost: false },

  // Grupo K
  { name: "Portugal", code: "POR", confederation: "UEFA", groupName: "K", fifaRank: 5, fifaPoints: 1766.17, marketValue: 1000, isHost: false },
  { name: "RD Congo", code: "COD", confederation: "CAF", groupName: "K", fifaRank: 45, fifaPoints: 1477.06, isHost: false },
  { name: "Uzbekistan", code: "UZB", confederation: "AFC", groupName: "K", fifaRank: 50, fifaPoints: 1458.73, isHost: false },
  { name: "Colombia", code: "COL", confederation: "CONMEBOL", groupName: "K", fifaRank: 13, fifaPoints: 1698.35, isHost: false },

  // Grupo L
  { name: "Inglaterra", code: "ENG", confederation: "UEFA", groupName: "L", fifaRank: 4, fifaPoints: 1827.05, marketValue: 1345, isHost: false },
  { name: "Croacia", code: "CRO", confederation: "UEFA", groupName: "L", fifaRank: 11, fifaPoints: 1714.87, marketValue: 325.5, isHost: false },
  { name: "Ghana", code: "GHA", confederation: "CAF", groupName: "L", fifaRank: 55, fifaPoints: 1423.73, marketValue: 242.2, isHost: false },
  { name: "Panama", code: "PAN", confederation: "CONCACAF", groupName: "L", fifaRank: 34, fifaPoints: 1539.15, isHost: false },
];
