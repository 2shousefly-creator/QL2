"""Lynx, the rifleman: sun helmet, checked scarf and an old wooden rifle."""
from kc_troops import *

skeleton((.028, -.03, .19), (-.02, -.055, -.085))
torso(cloth)
arms(cloth, skin, bare=skin)
legs(cloth, leather, sole, gaiter=leather)
head()
pith()
leaves(0, 1.47, -.006, [(.07, .04, -.03), (-.072, .035, -.02), (.02, .08, -.06), (-.05, .06, .05), (.085, .01, .03)], leaf, .085, 4)
leaves(0, 1.47, -.006, [(-.03, .08, -.03), (.055, .05, .045), (-.085, .01, .02)], dry, .07, 9)
neckerchief()
bone('chest')
harness(web)
# Chest rig with three magazine pockets.
box(0, .985, .108, .235, .13, .03, web, .012)
for i, x in enumerate((-.075, 0, .075)):
    pouch(x, .98, .134, .066, .145, .038, web, yaw=x * 1.6, strap=leather)
for s in both:
    pouch(s * .135, .985, .085, .042, .085, .05, web, yaw=s * .9)
rucksack()
leaves(0, 1.1, -.16, [(.09, .12, -.05), (-.1, .1, -.03), (.02, .13, -.07)], leaf, .11, 14)
bone('hips')
waistbelt(leather, star)
canteen(-.135, .82, -.04, 1.35)
pouch(.13, .815, -.05, .07, .09, .045, web, yaw=1.7)
pineapple(.115, .845, .055)
pineapple(-.115, .845, .055)
box(-.06, .8, -.125, .05, .16, .03, leather, .008)
kalashnikov()
finish('kc-lynx', 768)
