# FIELD STUDY — Cel-shaded arena

A browser-playable third-person movement and combat prototype built with Three.js, TypeScript, Vite, and WebGL2. The arena and fallback character geometry are generated procedurally. The player now attempts to load a rigged GLB character from Hugging Face, with the procedural character retained as a fallback.

## Run locally
- Node.js 20.19+ (or 22.12+)
- `npm install`
- `npm run dev`
- Open the local URL printed by Vite.

Production validation/build: `npm run build`. The output is written to `dist/`.

## Controls
- **WASD / arrow keys:** camera-relative movement
- **Mouse:** orbit camera (click the scene to capture pointer; Escape releases/pauses)
- **Space:** jump
- **Left mouse button:** punch / short combo
- **Shift:** crouch
- **Ctrl:** run
- **Escape:** pause/resume
- **Mobile:** left virtual stick moves (up = forward, right = right); drag on the right side to look; buttons provide jump, punch, and crouch.

## Architecture
- `src/main.ts`: renderer, stylized environment, GLB character loading/cel shading, procedural fallback, camera, movement, combat state machine, HUD, and lifecycle.
- `src/style.css`: responsive presentation and HUD.
- `index.html`: application shell.
- `vite.config.ts`: relative-path static build configuration.

## Arena dimensions
The ground plane is exactly 15.24 m × 15.24 m (50 ft × 50 ft). Player horizontal coordinates are clamped to the interior edge of the boundary.

## Known prototype limitations
- The imported player GLB is loaded from Hugging Face at runtime. The repository entry describes it as auto-rigged, but does not document a complete locomotion clip set; the game uses any compatible embedded idle clip and a basic bone-name-driven procedural fallback for movement. Runtime appearance, facing direction, and animation quality still require in-browser validation.
- The punch target uses simple distance/facing hit detection; it is not a full collision or damage system.
- Camera collision uses arena bounds rather than full obstacle raycast resolution.
- The browser pointer-lock API is best supported on desktop; touch devices use on-screen action buttons and keyboard movement where available.
- Google Fonts are optional visual polish; system sans-serif fallbacks remain available offline.
- Audio is intentionally omitted; there are no licensed audio files in the repository.

## Third-party character asset\n- `boss-vernington.glb` from [three-ws/avatars on Hugging Face](https://huggingface.co/three-ws/avatars/blob/main/boss-vernington.glb). The repository declares an MIT license. The game loads the GLB directly from Hugging Face at runtime rather than storing a duplicate binary in this repository.\n\n## Deployment
The included GitHub Actions workflow builds the Vite site and deploys `dist/` to GitHub Pages. Enable GitHub Pages with **GitHub Actions** as the deployment source in repository settings.