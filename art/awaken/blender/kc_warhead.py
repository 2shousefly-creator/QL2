"""Picture of the missile that is bought for the silo, on its own."""
from kc_super import *

if __name__ == '__main__':
    group('part')
    missile()
    models = bake('kc-warhead', 1024)
    # Lying across the card, nose to the upper right.
    models['part'].matrix_world = Matrix.Rotation(-.62, 4, Matrix.Rotation(.5, 3, 'Z') @ Vector((0, 1, 0))) @ models['part'].matrix_world
    portrait('kc-warhead', models, yaw=.5, pitch=.3, fill=1.02)
