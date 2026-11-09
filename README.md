# Hydrilla AI — 3D Reel & Video Studio 🎬✨

A dedicated, standalone studio for creating viral 2-column Image-to-3D comparison Reels (9:16 vertical video format) for Instagram, TikTok, and YouTube Shorts.

---

## 🌟 Key Features

1. **Exact 2-Column Split Reel Layout**:
   - **Column 1 (Left)**: Reference 2D Input Image with glowing border and "Input 2D" badge.
   - **Column 2 (Right)**: Interactive 3D Turntable with real-time continuous 360° rotation, realistic shadows, and studio lighting.
2. **Hydrilla AI Branding**:
   - Official Hydrilla AI logo prominently centered at the top.
   - Sleek subtitle pill: `"Image-to-3D Generation"`.
   - Bottom watermark: `"hydrilla.ai | 360° SPIN"`.
3. **Only 2 Inputs Needed**:
   - **Upload 2D Image** (drag & drop PNG/JPG or click to upload).
   - **Upload 3D Model** (drag & drop `.glb` / `.gltf` or click to upload).
   - Pre-loaded with demo assets on start, so it looks great immediately.
4. **Recording Options**:
   - **Clean Mode (H or Space)**: Completely hides all toolbars and settings for clean screen recording (OBS, phone camera, QuickTime, Game Bar). Press `ESC` or `H` to return.
   - **1-Click Record Video**: Direct browser video recording (`MediaRecorder`) that records one full 360° turn and automatically downloads the video file!
5. **Customizable Reel Themes**:
   - Backgrounds: **Hydrilla Teal Glow**, **Dark Studio Void**, **Obsidian Glow**, **Cyber Slate**, **OLED Black**, and **Silver Studio**.
   - Turntable Speed Slider (0.2x to 3.0x), reverse direction, wireframe mesh overlay, and shadows toggle.
   - Aspect Ratio Switcher: **9:16 Reel** (default), **1:1 Square**, and **16:9 Landscape**.

---

## 🚀 How to Run

From this folder (`D:\hydilla M`):

```bash
pnpm dev
```

Or simply double-click **`start.bat`**.

Then open **[http://localhost:5173](http://localhost:5173)** in your browser.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `H` or `ESC` | Toggle Clean Presentation Mode (hides all UI for screen recording) |
| `Space` | Pause / Resume 360° Turntable Rotation |
| Drag & Drop | Drop any Image or `.glb` file anywhere on screen to load |
