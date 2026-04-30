import { type CSSProperties, useMemo, useState } from "react";
import {
  buildShip,
  canBuild,
  createGame,
  fleetAt,
  GameState,
  getShipStat,
  getShipTypes,
  selectEnemyShipAt,
  selectOwnShipAt,
  toggleIndividualMove,
  updateStats
} from "./gameEngine.js";

export function App() {
  const [state, setState] = useState<GameState>(() => createGame());
  const [selectedPoint, setSelectedPoint] = useState<{ x: number; y: number } | null>(null);
  const [previousKey, setPreviousKey] = useState<string | null>(null);
  const [logicBar, setLogicBar] = useState<string>("Ready.");
  const shipTypes = useMemo(() => getShipTypes(), []);
  const selectedOwn = state.ships.find((s) => s.id === state.selectedOwnShipId) ?? null;
  const selectedEnemy = state.ships.find((s) => s.id === state.selectedEnemyShipId) ?? null;
  const selectedBase =
    selectedPoint &&
    state.bases.find((b) => b.owner === state.turn && b.pos.x === selectedPoint.x && b.pos.y === selectedPoint.y);

  const onKey = (key: string) => {
    const upper = key.toUpperCase();
    if (upper === "G") {
      setState((s) => toggleIndividualMove(s));
      setLogicBar("G -> toggled individual/fleet mode");
      setPreviousKey("G");
      return;
    }
    if (upper === "N") return setState((s) => ({ ...s, ownCycleIndex: s.ownCycleIndex + 1 }));
    if (upper === "M") return setState((s) => ({ ...s, enemyCycleIndex: s.enemyCycleIndex + 1 }));
    if (!["W", "A", "S", "D", "F", "C", "X"].includes(upper)) return;
    setState((s) => {
      if (!s.selectedOwnShipId) {
        setLogicBar("No isSelected ship.");
        return s;
      }
      const result = updateStats(s, s.selectedOwnShipId, s.selectedEnemyShipId, upper, previousKey);
      setLogicBar(result.trace.join(" -> "));
      return result.state;
    });
    setPreviousKey(upper);
  };

  return (
    <main className="layout" onKeyDown={(e) => onKey(e.key)} tabIndex={0}>
      <h1>Starfleet Command</h1>
      <section className="panel game-shell">
        <div className="board-pane">
          <Board
            state={state}
            onTileClick={(x, y) => {
              setSelectedPoint({ x, y });
              setState((s) => {
                const own = fleetAt(s, { x, y }, s.turn);
                if (own.length > 0) return selectOwnShipAt(s, { x, y });
                const hasEnemy = s.ships.some((ship) => ship.owner !== s.turn && ship.pos.x === x && ship.pos.y === y);
                if (hasEnemy) return selectEnemyShipAt(s, { x, y });
                return s;
              });
            }}
          />
          <div className="logic-bar">{logicBar}</div>
        </div>
        <aside className="sidebar">
          <div className="select-popup">{renderShipDetails("isSelected", selectedOwn)}</div>
          <div className="select-popup">{renderShipDetails("isEnemySelected", selectedEnemy)}</div>

          {selectedBase ? (
            <div className="build-popup">
              <strong>
                {selectedBase.id}@({selectedBase.pos.x},{selectedBase.pos.y})
              </strong>
              <span>Scrap:{selectedBase.scrap.toFixed(1)}</span>
              <div className="ship-buttons">
                {shipTypes.map((type) => (
                  <button
                    key={`${selectedBase.id}-${type}`}
                    disabled={!canBuild(state, type, selectedBase.pos)}
                    onClick={() => setState((s) => buildShip(s, type, selectedBase.pos))}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </aside>
      </section>
    </main>
  );
}

function renderShipDetails(
  label: "isSelected" | "isEnemySelected",
  ship: GameState["ships"][number] | null
): JSX.Element {
  if (!ship) {
    return (
      <div>
        <div>{label}: false</div>
      </div>
    );
  }
  const stat = getShipStat(ship.type);
  return (
    <div>
      <div>{label}: true</div>
      <div>ID-{ship.id}</div>
      <div>OWN-{ship.owner}</div>
      <div>TYPE-{ship.type}</div>
      <div>HP-{ship.hp}</div>
      <div>X-{ship.pos.x}</div>
      <div>Y-{ship.pos.y}</div>
      <div>DMG-{stat.damage}</div>
      <div>R-{stat.range}</div>
      <div>M-{stat.movement}</div>
      <div>COST-{stat.cost}</div>
      <div>hasMoved-{String(ship.movedThisTurn)}</div>
      <div>hasFired-{String(ship.attackedThisTurn)}</div>
      <div>charged-{String(ship.charged)}</div>
      <div>builtThisTurn-{String(ship.builtThisTurn)}</div>
    </div>
  );
}

function Board({
  state,
  onTileClick
}: {
  state: GameState;
  onTileClick: (x: number, y: number) => void;
}) {
  const points = [];
  for (let y = 0; y < state.boardSize; y += 1) {
    for (let x = 0; x < state.boardSize; x += 1) {
      const p1Fleet = state.ships.filter((u) => u.owner === "P1" && u.pos.x === x && u.pos.y === y);
      const p2Fleet = state.ships.filter((u) => u.owner === "P2" && u.pos.x === x && u.pos.y === y);
      const base = state.bases.find((b) => b.pos.x === x && b.pos.y === y);
      const isPlanet = state.planets.some((p) => p.pos.x === x && p.pos.y === y);
      const ownSelectedAtPoint = Boolean(selectedOwnShipIdAtPoint(state, x, y));
      const enemySelectedAtPoint = Boolean(selectedEnemyShipIdAtPoint(state, x, y));
      const pointStyle = {
        left: `${(x / (state.boardSize - 1)) * 100}%`,
        top: `${(y / (state.boardSize - 1)) * 100}%`
      };
      points.push(
        <button
          key={`${x}-${y}`}
          type="button"
          className={`grid-point ${isPlanet ? "planet" : ""}`}
          onClick={() => onTileClick(x, y)}
          style={pointStyle}
        >
          {isPlanet ? <span className="planet-dot" /> : null}
          {base ? <span className={`base base-${base.owner}`}>B{base.hp}</span> : null}
          {p1Fleet.length > 0 ? (
            <span className={`ship-stack p1 ${ownSelectedAtPoint ? "selected-own" : ""} ${enemySelectedAtPoint ? "selected-enemy" : ""}`}>
              {p1Fleet.length}
            </span>
          ) : null}
          {p2Fleet.length > 0 ? (
            <span className={`ship-stack p2 ${ownSelectedAtPoint ? "selected-own" : ""} ${enemySelectedAtPoint ? "selected-enemy" : ""}`}>
              {p2Fleet.length}
            </span>
          ) : null}
        </button>
      );
    }
  }
  const boardStyle = {
    "--grid-size": String(state.boardSize)
  } as CSSProperties;
  return <div className="board">{<div className="grid-points" style={boardStyle}>{points}</div>}</div>;
}

function selectedOwnShipIdAtPoint(state: GameState, x: number, y: number): string | null {
  const ship = state.ships.find((s) => s.id === state.selectedOwnShipId);
  if (!ship) return null;
  return ship.pos.x === x && ship.pos.y === y ? ship.id : null;
}

function selectedEnemyShipIdAtPoint(state: GameState, x: number, y: number): string | null {
  const ship = state.ships.find((s) => s.id === state.selectedEnemyShipId);
  if (!ship) return null;
  return ship.pos.x === x && ship.pos.y === y ? ship.id : null;
}
