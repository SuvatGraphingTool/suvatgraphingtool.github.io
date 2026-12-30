# 3D models

Every model here is by Kenney (www.kenney.nl), released under Creative Commons Zero (CC0):
free to use, no credit required, credited anyway. Each kit's own licence is beside its files.

| folder    | kit                  | used for                                             |
|-----------|----------------------|------------------------------------------------------|
| `nature/` | Nature Kit 2.1       | trees, pines, bushes, grass, rocks, cliff blocks     |
| `train/`  | Train Kit            | the locomotive, the flat wagon, the track            |
| `roads/`  | City Kit (Roads)     | the road and its lamps                               |
| `../cars/`| Car Kit              | the car (already here for the braking stage)         |

Only the files the scenes use are copied. They are read by `js/render/assets3d.js` and loaded
behind the veil when a scene asks for them; a model that fails to load is drawn in code instead.
