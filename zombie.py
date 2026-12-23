
import pygame
import os


class Zombie:
    def __init__(self, x, y, level=1):
        self.pos = pygame.Vector2(x, y)

        self.radius = 22
        self.speed = 75 + (level * 8)
        self.health = 2 + (level // 3)

        self.damage_timer = 0.0

        image_path = os.path.join(
            os.path.dirname(__file__),
            "assets",
            "images",
            "zombie.png"
        )

        self.image = pygame.image.load(image_path).convert_alpha()
        self.image = pygame.transform.smoothscale(
            self.image, (60, 75)
        )

    def update(self, dt, player_pos):
        direction = pygame.Vector2(player_pos) - self.pos

        if direction.length() > 0:
            direction = direction.normalize()
            self.pos += direction * self.speed * dt

    def hit(self):
        self.health -= 1

        if self.health <= 0:
            return True

        return False

    def draw(self, surface):
        image_rect = self.image.get_rect(
            center=(int(self.pos.x), int(self.pos.y))
        )

        surface.blit(self.image, image_rect)
