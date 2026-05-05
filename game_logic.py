import copy
import math
import random

class Ship:
    def __init__(self, x, y, owner, ship_id):
        # Constants
        self.max_health = 4
        self.damage = 1
        self.range = 3
        self.movement = 2
        self.fleet_movement = 2
        self.cost = 100
        self.aircraft_storage = 0
        
        # Variables
        self.x = x
        self.y = y
        self.start_x = x
        self.start_y = y
        self.owner = owner
        self.id = ship_id
        self.hp = self.max_health
        self.fleet_num = 1
        self.start_fleet_num = 1
        
        # Status Booleans
        self.has_fired = False
        self.has_moved = False
        self.is_selected = False
        self.is_enemy_selected = False
        self.is_reorganizing = False
        self.is_fleeted = False
        self.is_turn = False
        self.is_charging = False
        self.is_charged = False
        self.shots = 1
        
        self.fleet_list = []

class GameState:
    def __init__(self):
        self.all_ships = []
        self.planets = []
        self.active_player = 1
        self.state_history = []
        self.action_log = []
        self.setup_board()

    def setup_board(self):
        # Spawn 6 planets on top, 6 mirrored on bottom
        for _ in range(6):
            px, py = random.randint(0, 9), random.randint(0, 4)
            self.planets.append((px, py))
            self.planets.append((px, 9 - py))
            
        # Two sets of 3 ship fleets
        for i in range(3):
            self.all_ships.append(Ship(i+3, 0, 1, i))
            self.all_ships.append(Ship(i+3, 9, 2, i+3))

    def save_state(self, tag):
        # Deep copy all ships and active player
        snapshot = {
            "tag": tag,
            "ships": copy.deepcopy(self.all_ships),
            "active_player": self.active_player
        }
        self.state_history.append(snapshot)

    def reset_to_turn_start(self):
        # RRR logic: find last 'Start of Turn'
        for state in reversed(self.state_history):
            if state["tag"] == "Start of Turn":
                self.all_ships = copy.deepcopy(state["ships"])
                self.active_player = state["active_player"]
                break

    def undo_last_action(self):
        # R logic: pop last snapshot
        if self.state_history:
            state = self.state_history.pop()
            self.all_ships = copy.deepcopy(state["ships"])
            self.active_player = state["active_player"]

    def switch_turns(self):
        # X switches turns, changes active player, unselects ships
        self.active_player = 2 if self.active_player == 1 else 1
        for s in self.all_ships:
            s.is_selected = False
            s.is_enemy_selected = False
            s.is_turn = (s.owner == self.active_player)
            if s.is_charging:
                s.is_charged = True
                s.is_charging = False
            s.has_moved = False
            s.has_fired = False
            s.start_x, s.start_y = s.x, s.y
        self.save_state("Start of Turn")

    def select_ship_at(self, x, y, is_enemy_click):
        # Mouse click logic
        target_owner = 2 if self.active_player == 1 else 1
        if not is_enemy_click: target_owner = self.active_player
        
        for ship in self.all_ships:
            if is_enemy_click: ship.is_enemy_selected = False
            else: ship.is_selected = False

        for ship in self.all_ships:
            if ship.x == x and ship.y == y and ship.owner == target_owner:
                if is_enemy_click: ship.is_enemy_selected = True
                else: ship.is_selected = True
                break

    def update_stats(self, ship, target_ship, key, prev_key):
        # Trace logic for the lower right UI box
        self.action_log = []
        self.action_log.append(f"UpdateStats(Ship {ship.id}, Key: {key})")
        self.save_state("Pre-Action")

        # Update Fleet List
        ship.fleet_list = [s for s in self.all_ships if s.x == ship.x and s.y == ship.y and s.id != ship.id and s.owner == ship.owner]
        
        # Determine Reorganization
        ship.fleet_num = 1 + len(ship.fleet_list)
        if ship.fleet_num != ship.start_fleet_num:
            ship.is_reorganizing = True
            for f_ship in ship.fleet_list: f_ship.is_reorganizing = True

        self.action_log.append(f"isTurn: {ship.is_turn} -> isFleeted: {ship.is_fleeted} -> Reorganizing: {ship.is_reorganizing}")

        # Basic movement processor (A Block logic)
        if key in ['w', 'a', 's', 'd'] and not ship.has_moved:
            if key == 'w': ship.y -= 1  
            if key == 'a': ship.x -= 1
            if key == 's': ship.y += 1
            if key == 'd': ship.x += 1
            ship.has_moved = True
            self.action_log.append(f"Action A: Moved {key}")

        # Firing Logic
        if key == 'f' and target_ship:
            dist = math.sqrt((ship.x - target_ship.x)**2 + (ship.y - target_ship.y)**2)
            if dist <= ship.range and ship.shots > 0:
                target_ship.hp -= ship.damage
                ship.has_fired = True
                self.action_log.append("Action: Fired at enemy!")

        # Charge Logic
        if key == 'c' and not ship.is_charging:
            ship.is_charging = True
            for s in ship.fleet_list: s.is_charging = True
            self.action_log.append("Action C: Charging")
            
        # Clean up dead ships
        self.all_ships = [s for s in self.all_ships if s.hp > 0]
