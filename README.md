# SKYPORT 2049 · 360° Interactive Panorama Explorer

一个基于原生 WebGL 构建的 **4K 360° 未来云港全景交互探索网站**，支持中英文双语、3D 球面地标探索、小行星投影、空间雷达扫描波、实时着色器滤镜以及本地无损 4K/8K 原图导入。

An interactive **4K 360° equirectangular panorama explorer** built with vanilla WebGL, featuring bilingual ZH/EN UI, 3D-projected landmarks, Little Planet stereographic projection, 3D spatial radar scan waves, real-time shader filters, and local uncompressed HD image loading.

## ✨ Features / 核心特性

- **4K 360° WebGL Engine**: Custom zero-dependency WebGL renderer with 16-tap Bicubic Catmull-Rom interpolation + Contrast-Adaptive Sharpening (CAS) and smooth inertia navigation (drag, scroll/pinch zoom, double-click zoom, `WASD` / Arrow keys).
- **3D Landmarks & Discovery Progress**: 8 curated spherical hotspots with smooth `flyTo` camera transitions, telemetry drawer, discovery progress tracker, and automated Guided Tour.
- **Little Planet Mode**: Smooth real-time transition between standard 360° rectilinear perspective and stereographic Little Planet projection (hotspots remain aligned in both modes).
- **3D Spatial Radar Scan & Shader Filters**: Interactive 3D spherical scan wave (`Space`), plus 4 real-time filters: Dusk Original, Cyber Neon, Thermal Scan, and Architectural Blueprint (Sobel edge detection).
- **360° Compass & Interactive Radar Minimap**: Live heading/pitch compass bar and clickable equirectangular minimap with live viewport frustum.
- **Custom Pins & Local HD Loader**: Place your own custom 360° notes (`localStorage`), drag-and-drop local uncompressed 4K/8K/16K panoramas (`IndexedDB`), toggle procedural Web Audio ambient soundscape, Cinema Mode (`H`), and instant **中文 / EN** switching.

## 🚀 Local Preview / 本地运行

```bash
python3 -m http.server 8765
# Open http://localhost:8765
```
