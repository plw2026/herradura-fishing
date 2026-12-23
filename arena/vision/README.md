# Person tracking for the Real World mode
- `movenet.json`, `movenet-lightning.bin`: MoveNet Lightning by Google (Apache 2.0), as packaged in @vladmandic/human-models 3.0.4 (MIT).
- `worker.js`, `tfjs-backend-wasm*.wasm`: TensorFlow.js 4.22.0 core, converter and WebAssembly backend (Apache 2.0), bundled with esbuild. It runs in its own thread, so it never competes with the 3D picture for the graphics chip.
Everything runs on the phone. Camera frames are never stored or sent.
