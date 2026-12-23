
import pygame
import os
from settings import WIDTH, HEIGHT


class Player:
    def __init__(self):
        self.pos = pygame.Vector2(WIDTH / 2, HEIGHT / 2)

        self.radius = 20
        self.health = 100
        self.speed = 300

        self.shoot_cooldown = 0.25
        self.last_shot_time = -1.0

        image_path = os.path.join(
            os.path.dirname(__file__),
            "assets",
            "images",
            "player.png"
        )

        self.image = pygame.image.load(image_path).convert_alpha()
        self.image = pygame.transform.smoothscale(
            self.image, (65, 85)
        )

    def can_shoot(self, now):
        return now - self.last_shot_time >= self.shoot_cooldown

    def mark_shot(self, now):
        self.last_shot_time = now

    def update(self, dt, keys):
        movement = pygame.Vector2(0, 0)

        if keys[pygame.K_w] or keys[pygame.K_UP]:
            movement.y -= 1

        if keys[pygame.K_s] or keys[pygame.K_DOWN]:
            movement.y += 1

        if keys[pygame.K_a] or keys[pygame.K_LEFT]:
            movement.x -= 1

        if keys[pygame.K_d] or keys[pygame.K_RIGHT]:
            movement.x += 1

        if movement.length() > 0:
            movement = movement.normalize()

        self.pos += movement * self.speed * dt

        self.pos.x = max(
            self.radius,
            min(WIDTH - self.radius, self.pos.x)
        )

        self.pos.y = max(
            self.radius,
            min(HEIGHT - self.radius, self.pos.y)
        )

    def draw(self, surface, mouse_pos):
        pygame.draw.line(
            surface,
            (255, 255, 255),
            self.pos,
            mouse_pos,
            2
        )

        image_rect = self.image.get_rect(
            center=(int(self.pos.x), int(self.pos.y))
        )

        surface.blit(self.image, image_rect)
