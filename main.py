import pygame
import sys
from game_logic import GameState
from game_graphics import Renderer

def main():
    game = GameState()
    renderer = Renderer()
    clock = pygame.time.Clock()
    
    prev_key = None
    r_press_count = 0
    r_timer = 0

    game.save_state("Start of Turn") # Initial state

    # Start Main Game Loop (Repeat Forever)
    while True:
        current_time = pygame.time.get_ticks()
        
        # Reset RRR counter if too much time passes
        if current_time - r_timer > 500:
            r_press_count = 0

        # 1. Processing time Input
        # 1. Processing time Input
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                pygame.quit()
                sys.exit()
                
            if event.type == pygame.MOUSEBUTTONDOWN:
                if event.button == 1: # Left click
                    x, y = event.pos[0] // 50, event.pos[1] // 50
                    
                    # Find if there is a ship at the clicked location
                    clicked_ship = next((s for s in game.all_ships if s.x == x and s.y == y), None)
                    
                    if clicked_ship:
                        # Determine if we clicked a friendly or enemy ship
                        is_enemy_click = (clicked_ship.owner != game.active_player)
                        game.select_ship_at(x, y, is_enemy_click)
                    # Clicking empty space does nothing (ignored)

            if event.type == pygame.KEYDOWN:
                char = event.unicode.lower()
                
                if char == 'x':
                    game.switch_turns()
                elif char == 'r':
                    r_press_count += 1
                    r_timer = current_time
                    if r_press_count == 3:
                        game.reset_to_turn_start()
                        r_press_count = 0
                    else:
                        game.undo_last_action()
                        
                elif char == 'm':
                    # Cycle through Player fleet
                    ship = next((s for s in game.all_ships if s.is_selected), None)
                    if ship:
                        fleet = [s for s in game.all_ships if s.x == ship.x and s.y == ship.y and s.owner == ship.owner]
                        if len(fleet) > 1:
                            idx = fleet.index(ship)
                            ship.is_selected = False
                            fleet[(idx + 1) % len(fleet)].is_selected = True
                            
                elif char == 'n':
                    # Cycle through Enemy fleet
                    target = next((s for s in game.all_ships if s.is_enemy_selected), None)
                    if target:
                        fleet = [s for s in game.all_ships if s.x == target.x and s.y == target.y and s.owner == target.owner]
                        if len(fleet) > 1:
                            idx = fleet.index(target)
                            target.is_enemy_selected = False
                            fleet[(idx + 1) % len(fleet)].is_enemy_selected = True

                elif char in ['w', 'a', 's', 'd', 'f', 'c']:
                    ship = next((s for s in game.all_ships if s.is_selected), None)
                    target = next((s for s in game.all_ships if s.is_enemy_selected), None)
                    if ship:
                        game.update_stats(ship, target, char, prev_key)
                
                prev_key = char
        renderer.draw(game)
        clock.tick(30)

if __name__ == "__main__":
    main()
