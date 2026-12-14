# ARENA 1v1 V5.43 — Graphics Presets

Settings > Graphics Quality now offers:
- AUTO: adapts mobile render scale based on frame timing.
- PERFORMANCE: low render scale, no shadows.
- BALANCED: 1.0 DPR cap, no shadows.
- HIGH: up to 1.35 DPR, realtime directional shadows (1024 map), improved texture anisotropy.
- ULTRA: up to 1.75 DPR, realtime directional shadows (2048 map), higher texture anisotropy and exposure.

High/Ultra can heat phones, drain battery and reduce FPS. Actual PC-like visual parity depends on device GPU, screen resolution, browser and thermal limits; not guaranteed on every phone. Users can switch back to Auto or Performance if FPS drops. The renderer's antialiasing is still selected at renderer creation, so mobile presets retain the mobile-safe antialias setting.

Preset is stored in local browser storage. Apply it from Settings > Graphics Quality > Apply Graphics.
