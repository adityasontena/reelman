# Hydrilla AI 3D Reel Studio

A Next.js App Router workspace for composing 3D scenes, comparison reels, and posters. Preview and render projects in the browser.

## Run locally

```sh
pnpm install
pnpm dev
```

Open [Hydrilla Studio](http://localhost:5173). On Windows, you can also run `start.bat`. For a production check, run `pnpm build` followed by `pnpm start`.

| Studio | Route | Workflow |
| --- | --- | --- |
| Showcase | `/` | Build a reel from reference images and 3D models |
| Model Showcase | `/models` | Compose and film up to nine models in one 3D scene |
| Split | `/split` | Compare a reference image with a 3D turntable |
| Poster | `/poster` | Compose and export branded posters |
| Ben 10 | `/ben-10` | Edit and preview the existing reel template |

## Model Showcase

1. Use **Add models** or drop GLB, glTF, or 3DS files in the asset panel. For models with external textures or buffers, import those files with the model. Remove the demo models to free their slots.
2. Choose **Automatic**, **3 × 2**, or **3 × 3** to arrange and frame the models. The **Scene** tab also controls the stage, lighting, and backdrop. Use the **Model** sliders to move, resize, tilt, or spin each asset.
3. Drag the canvas to orbit, right-drag to pan, or scroll to zoom. The **Camera** tab has view presets and sliders for framing. Choose landscape, portrait, or square framing in the viewport.
4. Play or scrub the timeline to check motion. **Export video** renders the scene from the selected camera in Full HD or 4K. The rendered video opens in the viewport for playback and download. The MP4 option uses WebM if a compatible MP4 encoder is unavailable. Export renders every frame at the selected resolution and frame rate.

Press **H** to toggle the focused preview and **Esc** to close it. In Split, **Space** toggles turntable rotation. Model Showcase automatically saves uploaded models and their referenced files, the backdrop, scene settings, and camera in the current browser. The project reopens when you return to the editor or reload the page. Download completed videos before leaving the route.

Route entry points are in `app/`. Studio implementations and their feature-specific components are in `src/templates/`. Shared layout and navigation live in `src/studio/`.
