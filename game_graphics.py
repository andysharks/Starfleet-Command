import pygame

class Renderer:
    def __init__(self):
        pygame.init()
        # Pixelated retro look
        self.cell_size = 50
        self.width = self.cell_size * 10
        self.height = (self.cell_size * 10) + 200 # Extra space for textboxes
        self.screen = pygame.display.set_mode((self.width, self.height))
        pygame.display.set_caption("Starfleet Command")
        self.font = pygame.font.SysFont("courier", 14, bold=True) # Monospace retro font

    def draw(self, game_state):
        self.screen.fill((10, 10, 20)) # Dark space background

        # Draw Grid & Planets
        for x in range(10):
            for y in range(10):
                rect = pygame.Rect(x * self.cell_size, y * self.cell_size, self.cell_size, self.cell_size)
                pygame.draw.rect(self.screen, (40, 40, 60), rect, 1)
        
        for px, py in game_state.planets:
            pygame.draw.circle(self.screen, (50, 200, 100), (px * self.cell_size + 25, py * self.cell_size + 25), 15)

        # Draw Ships
        for ship in game_state.all_ships:
            color = (50, 100, 255) if ship.owner == 1 else (255, 50, 50)
            if ship.is_selected: color = (100, 255, 255)
            if ship.is_enemy_selected: color = (255, 255, 100)
            
            px, py = ship.x * self.cell_size + 10, ship.y * self.cell_size + 10
            pygame.draw.rect(self.screen, color, (px, py, 30, 30))
            
            # Health indicator
            hp_text = self.font.render(str(ship.hp), True, (255, 255, 255))
            self.screen.blit(hp_text, (px + 10, py + 5))

        self.draw_ui(game_state)
        pygame.display.flip()

    def draw_ui(self, game_state):
        # Draw UI Backgrounds
        pygame.draw.rect(self.screen, (20, 20, 20), (0, 500, 250, 200)) # Left Box
        pygame.draw.rect(self.screen, (30, 30, 30), (250, 500, 250, 200)) # Right Box
        pygame.draw.line(self.screen, (255, 255, 255), (0, 500), (500, 500), 2)
        pygame.draw.line(self.screen, (255, 255, 255), (250, 500), (250, 700), 2)

        # Lower Left text box (Stats)
        selected_ship = next((s for s in game_state.all_ships if s.is_selected), None)
        enemy_ship = next((s for s in game_state.all_ships if s.is_enemy_selected), None)
        
        y_offset = 510
        if selected_ship:
            stats = [
                f"Player Ship ID: {selected_ship.id}",
                f"Health-{selected_ship.hp} Dmg-{selected_ship.damage} Shots-{selected_ship.shots}",
                f"Selected=True",
            ]
            for line in stats:
                self.screen.blit(self.font.render(line, True, (100, 255, 255)), (10, y_offset))
                y_offset += 20
                
        y_offset += 10
        if enemy_ship:
            stats = [
                f"Enemy Ship ID: {enemy_ship.id}",
                f"Health-{enemy_ship.hp}",
                f"EnemySelected=True"
            ]
            for line in stats:
                self.screen.blit(self.font.render(line, True, (255, 255, 100)), (10, y_offset))
                y_offset += 20

        # Lower Right text box (Log)
        y_offset = 510
        for log_line in game_state.action_log[-8:]: # Keep last 8 lines to fit in box
            self.screen.blit(self.font.render(log_line, True, (200, 200, 200)), (260, y_offset))
            y_offset += 20
