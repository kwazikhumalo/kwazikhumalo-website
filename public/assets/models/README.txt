Put the Project A28 3D model here as a28.glb (glTF binary).
When this file exists, a "3D" mode appears in the A28 studio and a "View in 3D" button in the atelier.
For live colour changes in the atelier, name these materials in the model:
  KH_Paint    body paint
  KH_Accent   pinstripes and wheel accents
  KH_Leather  seats and trim leather
  KH_Carbon   exposed carbon
Keep the file small for phones: aim for under 15 MB, with textures at 2048 px or less and Draco or Meshopt compression.

Then open public/js/data.js and set:  model3d: 'assets/models/a28.glb',
