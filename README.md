# 🏎️ Race Track Simulator (3D car game)

A small 3D racing game made with **TypeScript** and **WebGL 2**. You drive a red car around a D-shaped track (half circle + half square) and race a blue computer car.

### ▶️ [Play it in your browser](https://yashpatel-trent.github.io/Project-Car-game/)

Made for COIS-4480H Computer Graphics at Trent University (Fall 2026).

| Chase camera | Overhead camera |
|:---:|:---:|
| <img src="https://github.com/user-attachments/assets/37ad2871-88bb-49e5-bc8e-2d35c32b4be5" width="400" alt="Chase camera: red car on the track behind the blue computer car"> | <img src="https://github.com/user-attachments/assets/47c18c64-be3e-4eba-92f9-0694350269fa" width="400" alt="Overhead camera: the whole half-circle, half-square track"> |

🎥 Demo video: [docs/YashPatel-A4-demo.mp4](docs/YashPatel-A4-demo.mp4)

## Controls

| Key | Action |
|-----|--------|
| ↑ / W | Accelerate |
| ↓ / S | Brake / reverse |
| ← → / A D | Steer |
| C | Change camera |
| R | Restart |

You can also turn the blue computer car on or off, or put your own car on autopilot.

## Features

- **Track from a Catmull-Rom spline**: the road is built around a smooth curve that goes through the control points
- **Car physics (bicycle model)**: engine, brakes, air drag and friction; grass slows you down and shows an OFF ROAD warning
- **Computer car**: follows a point ahead on the track (pure pursuit) and slows down for tight corners
- **Lap timer**: current lap time and best lap
- **Two cameras**: chase camera and top-down view
- **Blinn-Phong lighting** and a fragment shader that draws the road lines and the checkered start line
- **Hierarchical modelling**: wheels steer and spin with the car

## Run it yourself

```bash
npm install
npm run dev
```

Then open the link Vite prints (usually http://localhost:5173).

## Files

| Path | What it does |
|------|--------------|
| `src/main.ts` | Sets up WebGL, reads the keyboard, moves the cameras and draws everything |
| `src/track.ts` | The spline track and the road mesh |
| `src/car.ts` | Car physics, autopilot and lap counting |
| `src/cube.ts` | Cube mesh used to build the cars |
| `src/shaders/` | Vertex and fragment shaders (lighting and road markings) |
| `docs/` | Report, project summary and demo video |

## Report

- [Full report (PDF)](docs/yashpatel-A4-report.pdf)
- [Project summary (PDF)](docs/yashpatel-A4-summary.pdf)

## Author

Yash Patel
