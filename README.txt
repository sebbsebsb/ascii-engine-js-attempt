CCONSTROLS:
WASD or arrow keys move
shift + e: chamber a round, also clears a jam
shift + f: fire
shift + r: reload
shift + v: vats, pick your target (sniper only)
f: pick up item
esc or tilde (~): open menu
e: open inventory
r (when dead): restart from the beginning, your saves are kept
a and d (in the inventory): switch between all, ranged, melee, mags, bullets, mods and meds

FIGHTING:
a fight starts when a zombie or cow is on your tile, one at a time. next to you it can still be shot
every round you and your enemy both pick one, use 1, 2 and 3 or the menu:
1 attack: needs a charge. 1 extra charge does double damage, 2 extra do triple damage or break its defense
2 block: takes damage off its attack, how many you have depends on your weapon
3 charge: needed to attack
select a brick, scissors or knife in the inventory to fight with it. scissors and the knife also heal you when you block an attack

NOISE:
louder guns are heard from further away, and some zombies hear better than others
a silencer makes a gun much quieter until it breaks, put it on in the gun's menu

HEALING:
select a bandage or med kit in the inventory to use it
a bandage gives back 50% of your full health, a med kit all of it

1: debug mode
v: freecam
4: super speed

HOW TO RUN:
Mac: double-click play-mac.command (needs Python 3)
     if macOS blocks it: System Settings > Privacy & Security > Open Anyway
Windows: double-click play-windows.bat (keep windows-server.ps1 next to it)
keep the window that opens running while you play

SAVES:
you can have as many as you want and name them, see the main menu
they are kept in your browser, so another browser has its own saves

MAKING MAPS:
open MapStuff/MapImporter.xlsm and allow macros
paint cells: the color is the type and the number says which one (see the Spawn Guide sheet)
portals (purple): two cells with the same number take you to each other
run the macro ExportMap on your map sheet, then refresh the game

CREDITS:
see CREDITS.txt for things made by other people

TESTS:
needs Node.js 22 or newer, nothing else to install
npm test
