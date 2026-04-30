export type PlayerId = "P1" | "P2";

export type ShipType =
  | "Cruiser"
  | "Light Cruiser"
  | "Aircraft Carrier"
  | "Dreadnaught"
  | "Heavy Cruiser"
  | "Super Star Destroyer"
  | "Destroyer"
  | "Light Destroyer"
  | "Fighter"
  | "Bomber";

type Direction = "up" | "down" | "left" | "right";

export type Tile = { x: number; y: number };

export type Planet = {
  id: string;
  pos: Tile;
};

export type Base = {
  id: string;
  owner: PlayerId;
  pos: Tile;
  hp: number;
  scrap: number;
};

export type Ship = {
  id: string;
  owner: PlayerId;
  type: ShipType;
  hp: number;
  pos: Tile;
  startX: number;
  startY: number;
  movedThisTurn: boolean;
  attackedThisTurn: boolean;
  charged: boolean;
  isCharging: boolean;
  isCharged: boolean;
  shots: number;
  reorganizing: boolean;
  isFleeted: boolean;
  fleetList: string[];
  builtThisTurn: boolean;
};

export type GameState = {
  boardSize: number;
  planets: Planet[];
  bases: Base[];
  ships: Ship[];
  turn: PlayerId;
  turnNumber: number;
  winner: PlayerId | null;
  message: string;
  selectedOwnShipId: string | null;
  selectedEnemyShipId: string | null;
  ownCycleIndex: number;
  enemyCycleIndex: number;
  individualMoveMode: boolean;
  logicTrace: string[];
};

type ShipStat = {
  cost: number;
  hp: number;
  damage: number;
  range: number;
  fleetMovement: number;
  individualMovement: number;
};

const STATS: Record<ShipType, ShipStat> = {
  Cruiser: { cost: 2, hp: 6, damage: 2, range: 2, fleetMovement: 1, individualMovement: 0 },
  "Light Cruiser": { cost: 2, hp: 3, damage: 1, range: 2, fleetMovement: 2, individualMovement: 0 },
  "Aircraft Carrier": { cost: 3, hp: 4, damage: 0, range: 0, fleetMovement: 1, individualMovement: 0 },
  Dreadnaught: { cost: 3, hp: 4, damage: 4, range: 2, fleetMovement: 1, individualMovement: 0 },
  "Heavy Cruiser": { cost: 3, hp: 7, damage: 2, range: 1, fleetMovement: 1, individualMovement: 0 },
  "Super Star Destroyer": { cost: 5, hp: 12, damage: 6, range: 1, fleetMovement: 1, individualMovement: 1 },
  Destroyer: { cost: 1, hp: 1, damage: 1, range: 1, fleetMovement: 1, individualMovement: 1 },
  "Light Destroyer": { cost: 0.5, hp: 1, damage: 1, range: 1, fleetMovement: 2, individualMovement: 2 },
  Fighter: { cost: 0.5, hp: 1, damage: 1, range: 1, fleetMovement: 1, individualMovement: 1 },
  Bomber: { cost: 0.5, hp: 1, damage: 1, range: 1, fleetMovement: 1, individualMovement: 1 }
};

let nextShipId = 1;
let nextBaseId = 1;

export function createGame(): GameState {
  const boardSize = 8;
  const planets = createPlanets(boardSize);
  const p1Planet = planets[0];
  const p2Planet = planets[planets.length - 1];

  const bases: Base[] = [
    { id: `B-${nextBaseId++}`, owner: "P1", pos: p1Planet.pos, hp: 2, scrap: 3 },
    { id: `B-${nextBaseId++}`, owner: "P2", pos: p2Planet.pos, hp: 2, scrap: 3 }
  ];

  const ships: Ship[] = [
    createShip("P1", "Destroyer", p1Planet.pos),
    createShip("P1", "Cruiser", p1Planet.pos),
    createShip("P2", "Destroyer", p2Planet.pos),
    createShip("P2", "Cruiser", p2Planet.pos)
  ];

  return {
    boardSize,
    planets,
    bases,
    ships,
    turn: "P1",
    turnNumber: 1,
    winner: null,
    message: "Build fleets, expand to planets, and capture enemy bases.",
    selectedOwnShipId: null,
    selectedEnemyShipId: null,
    ownCycleIndex: 0,
    enemyCycleIndex: 0,
    individualMoveMode: false,
    logicTrace: []
  };
}

function createPlanets(boardSize: number): Planet[] {
  const placements: Tile[] = [
    { x: 0, y: 1 },
    { x: 1, y: 3 },
    { x: 2, y: 5 },
    { x: 3, y: 1 },
    { x: 0, y: 6 },
    { x: 2, y: 2 },
    { x: 3, y: 6 }
  ];
  const planets: Planet[] = [];
  for (let i = 0; i < placements.length; i += 1) {
    const left = placements[i];
    const right = { x: boardSize - 1 - left.x, y: boardSize - 1 - left.y };
    planets.push({ id: `P-${i + 1}`, pos: left });
    planets.push({ id: `P-${i + 8}`, pos: right });
  }
  return planets;
}

function createShip(owner: PlayerId, type: ShipType, pos: Tile): Ship {
  return {
    id: `S-${nextShipId++}`,
    owner,
    type,
    hp: STATS[type].hp,
    pos: { ...pos },
    startX: pos.x,
    startY: pos.y,
    movedThisTurn: false,
    attackedThisTurn: false,
    charged: false,
    isCharging: false,
    isCharged: false,
    shots: 1,
    reorganizing: false,
    isFleeted: false,
    fleetList: [],
    builtThisTurn: true
  };
}

export function getShipTypes(): ShipType[] {
  return Object.keys(STATS) as ShipType[];
}

export function getShipStat(type: ShipType): {
  hp: number;
  range: number;
  movement: number;
  damage: number;
  cost: number;
} {
  const stat = STATS[type];
  return {
    hp: stat.hp,
    range: stat.range,
    movement: Math.max(stat.fleetMovement, stat.individualMovement || 0),
    damage: stat.damage,
    cost: stat.cost
  };
}

export function canBuild(state: GameState, type: ShipType, pos: Tile): boolean {
  const base = state.bases.find((b) => b.owner === state.turn && samePos(b.pos, pos));
  return Boolean(base && base.scrap >= STATS[type].cost);
}

export function buildShip(state: GameState, type: ShipType, pos: Tile): GameState {
  const next = clone(state);
  const base = next.bases.find((b) => b.owner === next.turn && samePos(b.pos, pos));
  if (!base) {
    return withMessage(next, "Build failed: select one of your bases.");
  }
  const cost = STATS[type].cost;
  if (base.scrap < cost) {
    return withMessage(next, `${base.id} lacks scrap for ${type}.`);
  }
  base.scrap -= cost;
  next.ships.push(createShip(next.turn, type, pos));
  return withMessage(next, `${next.turn} built ${type}.`);
}

export function createBase(state: GameState, pos: Tile): GameState {
  const next = clone(state);
  const onPlanet = next.planets.some((p) => samePos(p.pos, pos));
  if (!onPlanet) return withMessage(next, "Base creation requires a planet tile.");
  if (next.bases.some((b) => samePos(b.pos, pos))) return withMessage(next, "A base already exists there.");
  const hasOwnedShip = next.ships.some((s) => s.owner === next.turn && samePos(s.pos, pos));
  if (!hasOwnedShip) return withMessage(next, "Move one of your ships onto a planet to found a base.");
  next.bases.push({ id: `B-${nextBaseId++}`, owner: next.turn, pos: { ...pos }, hp: 2, scrap: 0 });
  return withMessage(next, `${next.turn} founded a new base.`);
}

export function selectOwnShipAt(state: GameState, pos: Tile): GameState {
  const next = clone(state);
  const options = next.ships.filter((s) => s.owner === next.turn && samePos(s.pos, pos));
  if (options.length === 0) return withMessage(next, "No friendly ship on that tile.");
  next.ownCycleIndex = (next.ownCycleIndex + 1) % options.length;
  next.selectedOwnShipId = options[next.ownCycleIndex].id;
  return withMessage(next, `Selected ${options[next.ownCycleIndex].type}.`);
}

export function selectEnemyShipAt(state: GameState, pos: Tile): GameState {
  const next = clone(state);
  const enemy = other(next.turn);
  const options = next.ships.filter((s) => s.owner === enemy && samePos(s.pos, pos));
  if (options.length === 0) return withMessage(next, "No enemy ship on that tile.");
  next.enemyCycleIndex = (next.enemyCycleIndex + 1) % options.length;
  next.selectedEnemyShipId = options[next.enemyCycleIndex].id;
  return withMessage(next, `Targeting ${options[next.enemyCycleIndex].type}.`);
}

export function toggleIndividualMove(state: GameState): GameState {
  const next = clone(state);
  next.individualMoveMode = !next.individualMoveMode;
  return withMessage(next, `Individual movement: ${next.individualMoveMode ? "ON" : "OFF"}.`);
}

export function chargeFleet(state: GameState): GameState {
  const next = clone(state);
  const ship = getSelectedOwn(next);
  if (!ship) return withMessage(next, "Select one of your ships first.");
  if (ship.movedThisTurn || ship.attackedThisTurn) {
    return withMessage(next, "Cannot charge after moving or attacking.");
  }
  getFleet(next, ship).forEach((s) => {
    if (!s.movedThisTurn && !s.attackedThisTurn) s.charged = true;
  });
  return withMessage(next, "Fleet charged for hyperdrive next turn.");
}

export function moveSelected(state: GameState, dir: Direction): GameState {
  const next = clone(state);
  const ship = getSelectedOwn(next);
  if (!ship) return withMessage(next, "Select one of your ships first.");
  if (ship.movedThisTurn) return withMessage(next, "Selected ship has already moved.");

  const fleet = getFleet(next, ship);
  const useFleetRules = !next.individualMoveMode && hasDestroyer(fleet);
  const distance = maxMovement(fleet, useFleetRules);
  const offset = offsetFor(dir, distance);
  const target = { x: ship.pos.x + offset.x, y: ship.pos.y + offset.y };
  if (!inBounds(next.boardSize, target)) return withMessage(next, "Move is out of bounds.");

  if (useFleetRules) {
    const occupiedByEnemy = next.ships.some((s) => s.owner !== next.turn && samePos(s.pos, target));
    if (occupiedByEnemy) return withMessage(next, "Cannot move fleet onto enemy ship.");
    fleet.forEach((s) => {
      s.pos = { ...target };
      s.movedThisTurn = true;
      s.charged = false;
    });
    return withMessage(next, `Fleet moved ${distance} tile(s).`);
  }

  ship.pos = target;
  ship.movedThisTurn = true;
  ship.charged = false;
  return withMessage(next, `${ship.type} moved.`);
}

export function hyperdriveTo(state: GameState, target: Tile): GameState {
  const next = clone(state);
  const ship = getSelectedOwn(next);
  if (!ship) return withMessage(next, "Select one of your ships first.");
  const fleet = getFleet(next, ship);
  const canHyper = fleet.every((s) => s.charged && !s.movedThisTurn && !s.attackedThisTurn);
  if (!canHyper) return withMessage(next, "Fleet must be charged and idle to hyperdrive.");

  const distance = manhattan(ship.pos, target);
  if (distance > 8) return withMessage(next, "Hyperdrive range is 8 tiles.");
  if (!inBounds(next.boardSize, target)) return withMessage(next, "Target out of bounds.");
  const occupiedByEnemy = next.ships.some((s) => s.owner !== next.turn && samePos(s.pos, target));
  if (occupiedByEnemy) return withMessage(next, "Cannot hyperdrive onto enemy ship.");

  fleet.forEach((s) => {
    s.pos = { ...target };
    s.movedThisTurn = true;
    s.attackedThisTurn = true;
    s.charged = false;
  });
  return withMessage(next, "Fleet hyperdrived and cannot attack this turn.");
}

export function fireSelected(state: GameState): GameState {
  const next = clone(state);
  const attacker = getSelectedOwn(next);
  const target = getSelectedEnemy(next);
  if (!attacker || !target) return withMessage(next, "Select one friendly and one enemy ship.");

  const fleet = getFleet(next, attacker);
  const canUseFleet = hasDestroyer(fleet) && !next.individualMoveMode;
  const shooters = canUseFleet ? fleet : [attacker];
  const reorganizing = shooters.some((s) => s.movedThisTurn && !samePos(s.pos, attacker.pos));
  if (reorganizing) return withMessage(next, "Ships that reorganized this turn cannot attack.");
  if (shooters.some((s) => s.attackedThisTurn || s.builtThisTurn)) {
    return withMessage(next, "Newly built or already-fired ships cannot attack.");
  }

  let totalDamage = 0;
  for (const ship of shooters) {
    const stat = STATS[ship.type];
    if (stat.damage <= 0) continue;
    if (manhattan(ship.pos, target.pos) <= stat.range) {
      totalDamage += stat.damage;
      ship.attackedThisTurn = true;
    }
  }
  if (totalDamage <= 0) return withMessage(next, "No weapon in range.");

  target.hp -= totalDamage;
  if (target.hp <= 0) {
    next.ships = next.ships.filter((s) => s.id !== target.id);
    const base = next.bases.find((b) => samePos(b.pos, target.pos) && b.owner === target.owner);
    if (base) {
      base.hp -= 1;
    }
  }

  const defendingBase = next.bases.find((b) => b.owner !== next.turn && samePos(b.pos, target.pos));
  if (defendingBase && !next.ships.some((s) => s.owner === defendingBase.owner && samePos(s.pos, defendingBase.pos))) {
    defendingBase.hp -= 1;
  }

  for (const base of next.bases) {
    if (base.hp <= 0) {
      next.winner = next.turn;
    }
  }
  if (next.winner) return withMessage(next, `${next.winner} wins by capturing an enemy base.`);
  return withMessage(next, `${attacker.type} group dealt ${totalDamage} damage.`);
}

export function endTurn(state: GameState): GameState {
  const next = clone(state);
  for (const base of next.bases) {
    if (base.owner === next.turn) base.scrap += 1;
  }
  next.turn = other(next.turn);
  next.turnNumber += 1;
  next.selectedOwnShipId = null;
  next.selectedEnemyShipId = null;
  next.ownCycleIndex = 0;
  next.enemyCycleIndex = 0;
  next.individualMoveMode = false;
  next.ships.forEach((ship) => {
    if (ship.owner === next.turn) {
      ship.movedThisTurn = false;
      ship.attackedThisTurn = false;
      ship.builtThisTurn = false;
    }
  });
  return withMessage(next, `${next.turn}'s turn.`);
}

export function fleetAt(state: GameState, pos: Tile, owner: PlayerId): Ship[] {
  return state.ships.filter((s) => s.owner === owner && samePos(s.pos, pos));
}

export function updateStats(
  state: GameState,
  shipId: string,
  enemyShipId: string | null,
  key: string,
  previousKey: string | null
): { state: GameState; trace: string[] } {
  const next = clone(state);
  const trace: string[] = ["SaveState(Pre-Action)"];
  refreshFleetLists(next);

  const a = next.ships.find((s) => s.id === shipId && s.owner === next.turn);
  if (!a) {
    trace.push("No isSelected ship");
    next.logicTrace = trace;
    return { state: next, trace };
  }
  const b = enemyShipId ? next.ships.find((s) => s.id === enemyShipId) ?? null : null;
  const upperKey = key.toUpperCase();
  const gPrevKey = previousKey?.toUpperCase() === "G";
  trace.push(`isFleeted=${String(a.isFleeted)}`);
  trace.push(`isCharged=${String(a.isCharged)}`);

  if (upperKey === "C") {
    a.isCharging = true;
    for (const mate of getFleet(next, a)) mate.isCharging = true;
    trace.push("C -> isCharging=true");
  }

  if ("WASD".includes(upperKey)) {
    if (a.reorganizing && a.movedThisTurn) {
      applyReturnMove(next, a, upperKey);
      trace.push("Reorganizing -> R");
    } else if (a.isCharged) {
      applyHyperMove(next, a, upperKey);
      trace.push("isCharged -> H");
    } else if (a.isFleeted && !next.individualMoveMode) {
      if (a.movedThisTurn && gPrevKey) {
        applyReturnMove(next, a, upperKey);
        trace.push("GPrevKey+hasMoved -> R");
      } else {
        applyFleetMove(next, a, upperKey);
        trace.push("isFleeted -> FA");
      }
    } else {
      if (a.movedThisTurn && gPrevKey) {
        applyReturnMove(next, a, upperKey);
        trace.push("notFleeted+GPrevKey+hasMoved -> R");
      } else {
        applySingleMove(next, a, upperKey);
        trace.push("notFleeted -> A");
      }
    }
  }

  if (upperKey === "F" && b) {
    applyFire(next, a, b, trace);
  }
  if (upperKey === "X") {
    const turned = endTurn(next);
    turned.logicTrace = [...trace, "X -> endTurn"];
    return { state: turned, trace: turned.logicTrace };
  }

  refreshFleetLists(next);
  next.logicTrace = trace;
  return { state: next, trace };
}

function withMessage(state: GameState, message: string): GameState {
  state.message = message;
  return state;
}

function refreshFleetLists(state: GameState): void {
  for (const ship of state.ships) {
    const previousCount = ship.fleetList.length;
    const fleet = state.ships.filter(
      (s) => s.owner === ship.owner && s.id !== ship.id && s.pos.x === ship.pos.x && s.pos.y === ship.pos.y
    );
    ship.fleetList = fleet.map((s) => s.id);
    ship.isFleeted = ship.fleetList.length > 0;
    ship.reorganizing = previousCount !== ship.fleetList.length;
    if (!ship.movedThisTurn) {
      ship.startX = ship.pos.x;
      ship.startY = ship.pos.y;
    }
    ship.isCharged = ship.charged;
  }
}

function applySingleMove(state: GameState, ship: Ship, key: string): void {
  const offset = keyOffset(key);
  if (!offset) return;
  const target = { x: ship.pos.x + offset.x, y: ship.pos.y + offset.y };
  if (!inBounds(state.boardSize, target)) return;
  ship.pos = target;
  ship.movedThisTurn = true;
}

function applyFleetMove(state: GameState, ship: Ship, key: string): void {
  const offset = keyOffset(key);
  if (!offset) return;
  const target = { x: ship.pos.x + offset.x, y: ship.pos.y + offset.y };
  if (!inBounds(state.boardSize, target)) return;
  const mates = getFleet(state, ship);
  for (const mate of mates) {
    mate.pos = target;
    mate.movedThisTurn = true;
  }
  ship.pos = target;
  ship.movedThisTurn = true;
}

function applyReturnMove(state: GameState, ship: Ship, key: string): void {
  const offset = keyOffset(key);
  if (!offset) return;
  const target = { x: ship.pos.x + offset.x, y: ship.pos.y + offset.y };
  if (!inBounds(state.boardSize, target)) return;
  if (target.x === ship.startX && target.y === ship.startY) {
    ship.pos = target;
    ship.movedThisTurn = false;
  }
}

function applyHyperMove(state: GameState, ship: Ship, key: string): void {
  const offset = keyOffset(key);
  if (!offset) return;
  const target = { x: ship.pos.x + offset.x, y: ship.pos.y + offset.y };
  if (!inBounds(state.boardSize, target)) return;
  const distanceFromStart = Math.abs(target.x - ship.startX) + Math.abs(target.y - ship.startY);
  if (distanceFromStart <= 8) {
    ship.pos = target;
    ship.movedThisTurn = true;
    ship.attackedThisTurn = true;
  }
}

function applyFire(state: GameState, attacker: Ship, target: Ship, trace: string[]): void {
  const stat = STATS[attacker.type];
  if (attacker.shots <= 0) {
    trace.push("X blocked -> shots=0");
    return;
  }
  if (manhattan(attacker.pos, target.pos) > stat.range) {
    trace.push("X blocked -> out of range");
    return;
  }
  target.hp -= stat.damage;
  attacker.shots -= 1;
  attacker.attackedThisTurn = true;
  trace.push(`X -> target.hp=${target.hp}`);
  if (target.hp <= 0) {
    state.ships = state.ships.filter((s) => s.id !== target.id);
    trace.push("target destroyed");
  }
}

function keyOffset(key: string): Tile | null {
  const k = key.toUpperCase();
  if (k === "W") return { x: 0, y: -1 };
  if (k === "A") return { x: -1, y: 0 };
  if (k === "S") return { x: 0, y: 1 };
  if (k === "D") return { x: 1, y: 0 };
  return null;
}

function getSelectedOwn(state: GameState): Ship | undefined {
  return state.ships.find((s) => s.id === state.selectedOwnShipId && s.owner === state.turn);
}

function getSelectedEnemy(state: GameState): Ship | undefined {
  return state.ships.find((s) => s.id === state.selectedEnemyShipId && s.owner === other(state.turn));
}

function getFleet(state: GameState, ship: Ship): Ship[] {
  return state.ships.filter((s) => s.owner === ship.owner && samePos(s.pos, ship.pos));
}

function hasDestroyer(fleet: Ship[]): boolean {
  return fleet.some((s) => s.type === "Destroyer" || s.type === "Light Destroyer" || s.type === "Super Star Destroyer");
}

function maxMovement(fleet: Ship[], fleetMode: boolean): number {
  if (!fleetMode) {
    return STATS[fleet[0].type].individualMovement || 1;
  }
  return Math.max(...fleet.map((s) => STATS[s.type].fleetMovement));
}

function other(player: PlayerId): PlayerId {
  return player === "P1" ? "P2" : "P1";
}

function inBounds(size: number, pos: Tile): boolean {
  return pos.x >= 0 && pos.y >= 0 && pos.x < size && pos.y < size;
}

function manhattan(a: Tile, b: Tile): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function samePos(a: Tile, b: Tile): boolean {
  return a.x === b.x && a.y === b.y;
}

function offsetFor(dir: Direction, amount: number): Tile {
  if (dir === "up") return { x: 0, y: -amount };
  if (dir === "down") return { x: 0, y: amount };
  if (dir === "left") return { x: -amount, y: 0 };
  return { x: amount, y: 0 };
}

function clone(state: GameState): GameState {
  return structuredClone(state);
}
