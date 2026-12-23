
import pygame
from settings import *

class Bullet:

    def __init__(self, start, target):

        self.pos = pygame.Vector2(start)

        direction = pygame.Vector2(target) - self.pos

        if direction.length_squared() == 0:
            direction = pygame.Vector2(1, 0)

        self.velocity = direction.normalize() * BULLET_SPEED

        self.radius = BULLET_RADIUS
        self.alive = True

    def update(self, dt):

        self.pos += self.velocity * dt

        if (
            self.pos.x < -20 or
            self.pos.x > WIDTH + 20 or
            self.pos.y < -20 or
            self.pos.y > HEIGHT + 20
        ):
            self.alive = False

    def draw(self, surface):

        pygame.draw.circle(
            surface, BULLET_COLOR,
            self.pos, self.radius
        )
