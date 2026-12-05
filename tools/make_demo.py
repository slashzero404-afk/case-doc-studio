"""The demo case: a short, entirely FICTIONAL story ("Elena Marsh", "Harrow Falls") that shows
every motion-graphic type. Copy this file to start your own case.
usage: python tools/make_demo.py   (after tools/demo_assets.py)"""
from edl import sh, L, key, save

# no voiceover in the demo, so times are just seconds; with a real VO use W('word', after) from edl.py
sh(0.0, 'map', 'cut', keys=[key(0, 1500, 1200, 0.42, tilt=0), key(3, 1300, 1100, 0.65, tilt=26), key(6.5, 1780, 1640, 1.25, tilt=46)],
   labels=[{'k': 'city', 's': 'CALDER', 'at': 0.8}, {'k': 'town', 's': 'HARROW FALLS', 'at': 3.4, 'red': True}], ring=4.6,
   center='town', ringMeters=1609.3, ringLabel='1 MILE', lines=[L('MARCH 1994', 0.6, red=True), L('A FICTIONAL TOWN', 1.6)])
sh(7.0, 'photo', 'glide', src='street', move='l', lines=[L('ELENA WALKED HOME THIS WAY', 7.6)])
sh(10.5, 'carton', 'glide', photo='victim', info=['ELENA', 'MARSH', '', 'AGE', '15', '', 'MISSING', '03-08-1994'], details=['HARROW FALLS', 'HAIR: BROWN · EYES: GREEN'])
sh(14.0, 'title', 'dip', bg='victim_wide', a=14.8, b=16.4, name='ELENA MARSH', channel='CASE DOC STUDIO')
sh(18.5, 'calendar', 'focus', month='MARCH 1994', firstDow=2, days=31, goneDay=8, reportDay=11,
   strikes=[{'day': 9, 'at': 19.8}, {'day': 10, 'at': 20.6}], gone=19.0, report=21.4)
sh(22.5, 'profile', 'push', src='suspect', box=[0.55, 0.12, 0.76, 0.62], side='l',
   rows=[{'k': 'NAME', 'v': 'DANIEL ROOK', 'at': 23.4}, {'k': 'ROLE', 'v': 'NEIGHBOUR', 'at': 24.4}, {'k': 'ALIBI', 'v': 'UNCONFIRMED', 'at': 25.4, 'red': True}])
sh(27.0, 'pair', 'dissolve', a='victim', b='friend', la=L('ELENA · 15', 27.6), lb=L('MAYA · BEST FRIEND', 28.4, red=True))
sh(30.5, 'board', 'focus', keys=[key(30.5, 1300, 900, 0.62), key(34.5, 1450, 950, 0.8)], redId='rook',
   cards=[{'id': 'elena', 'x': 900, 'y': 700, 'name': 'ELENA MARSH', 'role': 'MISSING, 15', 'photo': 'victim', 'at': 31.0},
          {'id': 'rook', 'x': 1700, 'y': 1000, 'name': 'DANIEL ROOK', 'role': 'NEIGHBOUR', 'photo': 'suspect', 'at': 31.8},
          {'id': 'maya', 'x': 1900, 'y': 500, 'name': 'MAYA', 'role': 'LAST TO SEE HER', 'photo': 'friend', 'at': 32.6}],
   links=[{'a': 'elena', 'b': 'rook', 's': 'NEXT DOOR', 'at': 33.0}, {'a': 'elena', 'b': 'maya', 's': '6:40 PM', 'at': 33.8}])
sh(35.0, 'house', 'dissolve', keys=[key(35, 960, 500, 0.92), key(39, 760, 420, 1.3)], bed=36.0, family=35.2,
   rooms=['ATTIC ROOM', 'BATHROOM', 'GROUND FLOOR', 'GARAGE'], rules=[{'s': 'ILLUSTRATIVE ONLY', 'at': 36.4}])
sh(39.5, 'tally', 'rise', days=1200, lines=[L('1,200 DAYS', 40.0, red=True)])
sh(43.0, 'timeline', 'glide', keys=[{'t': 43.0, 'y': 1979}, {'t': 47.0, 'y': 1998}],
   events=[{'y': 1979, 's': 'BORN', 'img': 'victim'}, {'y': 1994, 's': 'VANISHES'}, {'y': 1997, 's': 'FOUND ALIVE', 'img': 'victim_now'}])
sh(47.5, 'poster', 'focus', keys=[key(47.5, 0.5, 0.5, 0.62), key(50.5, 0.62, 0.22, 1.1)], marks=[{'at': 49.0, 'b': [0.5, 0.165, 0.92, 0.2]}])
sh(51.0, 'charges', 'push', head='DANIEL ROOK · 1997', rows=[{'s': 'KIDNAPPING', 'at': 51.6}, {'s': 'FALSE IMPRISONMENT', 'at': 52.4}, {'s': 'OBSTRUCTION', 'at': 53.2, 'x': True, 'red': True}])
sh(55.0, 'bars', 'dissolve', max=180, bars=[{'s': 'SENTENCE', 'lo': 96, 'hi': 180, 'at': 55.6, 'red': True, 'note': '8-15 YRS'}, {'s': 'TIME MISSING', 'lo': 40, 'hi': 40, 'at': 56.6, 'note': '3.3 YRS'}])
sh(59.0, 'word', 'dissolve', bg='rain', video=True, lines=[L('SHE CAME HOME', 59.6, red=True), L('THIS STORY IS FICTIONAL', 60.6)])
sh(62.5, 'next', 'dip', show=63.0, photo='victim_now', name='YOUR NEXT CASE', blurb='An end card linking your next video.')
save(vo_end=63.5, vo_off=4.0, tail=4.0)
