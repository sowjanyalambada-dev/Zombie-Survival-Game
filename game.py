
import random
import pygame

from settings import *
from player import Player
from zombie import Zombie
from bullet import Bullet


class Game:

    def __init__(self):

        pygame.init()

        pygame.display.set_caption(TITLE)

        self.screen = pygame.display.set_mode((WIDTH, HEIGHT))

        self.clock = pygame.time.Clock()

        self.font = pygame.font.SysFont("arial", 24, bold=True)
        self.small_font = pygame.font.SysFont("arial", 17)
        self.big_font = pygame.font.SysFont("arial", 58, bold=True)

        self.reset()

    def reset(self):

        self.player = Player()
        self.zombies = []
        self.bullets = []

        self.score = 0
        self.elapsed = 0
        self.spawn_timer = 0

        self.game_over = False

    def spawn_zombie(self):

        side = random.randrange(4)

        if side == 0:
            x, y = random.randint(0, WIDTH), 65

        elif side == 1:
            x, y = WIDTH - 5, random.randint(65, HEIGHT)

        elif side == 2:
            x, y = random.randint(0, WIDTH), HEIGHT - 5

        else:
            x, y = 5, random.randint(65, HEIGHT)

        level = 1 + self.score // 100

        self.zombies.append(Zombie(x, y, level))

    def handle_events(self):

        for event in pygame.event.get():

            if event.type == pygame.QUIT:
                return False

            if event.type == pygame.KEYDOWN:

                if event.key == pygame.K_ESCAPE:
                    return False

                if self.game_over and event.key in (
                    pygame.K_r, pygame.K_RETURN
                ):
                    self.reset()

            if (
                event.type == pygame.MOUSEBUTTONDOWN
                and event.button == 1
                and not self.game_over
            ):

                now = pygame.time.get_ticks() / 1000

                if self.player.can_shoot(now):

                    self.bullets.append(
                        Bullet(self.player.pos, event.pos)
                    )

                    self.player.mark_shot(now)

        return True

    def update(self, dt):

        if self.game_over:
            return

        self.elapsed += dt

        keys = pygame.key.get_pressed()

        self.player.update(dt, keys)

        self.spawn_timer += dt

        interval = max(
            0.48,
            SPAWN_INTERVAL - self.elapsed * 0.008
        )

        if self.spawn_timer >= interval:
            self.spawn_timer = 0
            self.spawn_zombie()

        for zombie in self.zombies:

            zombie.update(dt, self.player.pos)

            if zombie.pos.distance_to(self.player.pos) < (
                zombie.radius + self.player.radius
            ):

                zombie.damage_timer -= dt

                if zombie.damage_timer <= 0:

                    self.player.health -= ZOMBIE_DAMAGE
                    zombie.damage_timer = 0.65

                    if self.player.health <= 0:
                        self.player.health = 0
                        self.game_over = True

        for bullet in self.bullets:

            bullet.update(dt)

            for zombie in self.zombies:

                if (
                    bullet.alive and
                    bullet.pos.distance_to(zombie.pos)
                    < bullet.radius + zombie.radius
                ):

                    bullet.alive = False

                    if zombie.hit():
                        zombie.health = 0
                        self.score += 10

                    break

        self.bullets = [
            bullet for bullet in self.bullets
            if bullet.alive
        ]

        self.zombies = [
            zombie for zombie in self.zombies
            if zombie.health > 0
        ]

    def draw_background(self):

        self.screen.fill(BG)

        for x in range(0, WIDTH, 40):
            pygame.draw.line(
                self.screen, GRID,
                (x, 55), (x, HEIGHT)
            )

        for y in range(55, HEIGHT, 40):
            pygame.draw.line(
                self.screen, GRID,
                (0, y), (WIDTH, y)
            )

    def draw_hud(self):

        pygame.draw.rect(
            self.screen, (20, 28, 38),
            (0, 0, WIDTH, 55)
        )

        self.screen.blit(
            self.font.render(
                f"SCORE: {self.score}", True, WHITE
            ), (20, 14)
        )

        level = 1 + self.score // 100

        self.screen.blit(
            self.font.render(
                f"LEVEL: {level}", True, CYAN
            ), (230, 14)
        )

        self.screen.blit(
            self.small_font.render(
                "MOVE: WASD | SHOOT: LEFT CLICK | ESC: QUIT",
                True, WHITE
            ), (430, 19)
        )

        pygame.draw.rect(
            self.screen, (65, 35, 40),
            (20, 64, 205, 15), border_radius=7
        )

        health_width = int(
            205 * self.player.health / PLAYER_MAX_HEALTH
        )

        pygame.draw.rect(
            self.screen,
            GREEN if self.player.health > 35 else RED,
            (20, 64, health_width, 15),
            border_radius=7
        )

        self.screen.blit(
            self.small_font.render(
                f"HEALTH: {self.player.health}/100",
                True, WHITE
            ), (235, 61)
        )

        self.screen.blit(
            self.small_font.render(
                f"SURVIVED: {int(self.elapsed)}s",
                True, YELLOW
            ), (WIDTH - 150, 61)
        )

    def draw(self):

        self.draw_background()

        for bullet in self.bullets:
            bullet.draw(self.screen)

        for zombie in self.zombies:
            zombie.draw(self.screen)

        self.player.draw(
            self.screen, pygame.mouse.get_pos()
        )

        self.draw_hud()

        if self.game_over:

            overlay = pygame.Surface(
                (WIDTH, HEIGHT), pygame.SRCALPHA
            )

            overlay.fill((0, 0, 0, 185))

            self.screen.blit(overlay, (0, 0))

            title = self.big_font.render(
                "GAME OVER", True, RED
            )

            score = self.font.render(
                f"FINAL SCORE: {self.score}",
                True, WHITE
            )

            hint = self.font.render(
                "Press R or ENTER to Restart | ESC to Quit",
                True, YELLOW
            )

            self.screen.blit(
                title,
                title.get_rect(
                    center=(WIDTH // 2, HEIGHT // 2 - 65)
                )
            )

            self.screen.blit(
                score,
                score.get_rect(
                    center=(WIDTH // 2, HEIGHT // 2)
                )
            )

            self.screen.blit(
                hint,
                hint.get_rect(
                    center=(WIDTH // 2, HEIGHT // 2 + 55)
                )
            )

        pygame.display.flip()

    def run(self):

        running = True

        while running:

            dt = min(
                self.clock.tick(FPS) / 1000, 0.05
            )

            running = self.handle_events()

            self.update(dt)

            self.draw()

        pygame.quit()
