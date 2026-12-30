# Tarot LIVE host model asset contract

The current repository does not contain a 3D Tarot host model. The file `69/Hero_69.json` is a Spine 3.8.75 2D skeleton and is used only as a temporary visual fallback.

When a suitable owned/licensed 3D character is ready, place it here:

`public/assets/tarot/host/tarot-reader.glb`

Recommended model requirements:

- Rigged humanoid character, upright portrait-friendly framing.
- Rest/idle pose with hands visible.
- Separate animation clips (or retargetable equivalents): `Idle`, `Shuffle`, `Draw`, `Deal`, `Reveal`.
- A hand attachment/anchor for the deck and a stable table/card placement reference.
- Neutral materials and textures packed into the GLB where possible.
- Reasonable polygon count for a browser-based 9:16 overlay; optimize textures for live capture.
- Confirm license and redistribution rights before committing the asset.

Do not rename or overwrite the existing Spine assets. The future 3D loader should be an implementation detail of `TarotHostStage`; QueueManager, ReadingEngine and TarotSession must remain unchanged.
