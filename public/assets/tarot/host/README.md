# Madame Luna

`luna-mrs-claus.glb` is adapted from the [rigged Mrs. Claus by Grab3D](https://grab3d.com/models/characters/mrs-claus/). Grab3D generated the source mesh and textures with Meshy and refined them in Blender. The publisher released the model and textures under [CC0 1.0](https://grab3d.com/dl/mrs-claus/LICENSE.txt). Tarot LIVE recolors the atlas and adds a crescent brooch, finger weights and facial shape tracks at load time.

Open `/tarot-host-test` to preview the motions, inspect the face or export `madame-luna.glb`. Select a deal slot before exporting. The export contains 54 bones, seven facial shapes and seven motion clips.

The shuffle clip cuts the prop into two packets and interleaves 12 paper meshes across three passes. In the preview and live scene, a card stays on the felt after the animated placement and turn.

Lu Na uses the VAIS1000 Vietnamese voice provided by Piper, with data credited to [VAIS1000 Vietnamese Speech Synthesis Corpus](https://ieee-dataport.org/documents/vais-1000-vietnamese-speech-synthesis-corpus) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The original [Piper model card](https://huggingface.co/rhasspy/piper-voices/blob/main/vi/vi_VN/vais1000/medium/MODEL_CARD) documents the training base. `npm run setup:luna-voice` downloads the model, lexicon and Vietnamese text normalization from the [Sherpa-ONNX model release](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models) into the ignored `.luna-voice/` directory. The repository distributes the setup and playback code. The audio generated at runtime is separate from the visual GLB export.

To rebuild the adapted GLB, download the publisher's [rigged GLB](https://grab3d.com/dl/mrs-claus-rigged/mrs-claus-rigged.glb) and run the asset script with Pillow installed.

```bash
python3 scripts/build-tarot-mrs-claus.py mrs-claus-rigged.glb public/assets/tarot/host/luna-mrs-claus.glb
```

## Reading room

`reading-room.webp` is an original background plate generated with the built-in ImageGen tool and encoded as WebP for the web stage. The character, candles, table and animation run in Three.js. The character GLB exports separately.

### ImageGen prompt

> Use case: photorealistic-natural. Asset type: background plate behind a real-time 3D tarot host. Create a wide cinematic photographic interior plate for a small old reading room after dark, shot from a fixed eye-level camera directly facing the back wall. Moody but readable tungsten practical light from left and cool late evening window light from right. Dark teal aged limewashed wall and dark walnut, an old out-of-focus bookshelf with a few indistinct volumes at far left, muted sheer curtain and faded cool window light at far right, subtle irregular organic patina, lifted yet deep shadows. Center 55% is an uncluttered softly falling off wall, mid-dark and neutral, for the real-time character. The bottom is low-contrast wall and open space for a rendered desk to cover. Real physical surfaces, subdued deep green, umber, amber, photographic depth of field and gentle lens grain. Background only, no humans, no silhouettes, no hands, no foreground table, no cards, no overlay, no readable text, no logos, no witchcraft graphics, no obvious symmetry. Landscape approximately 3:2, composition also works with a centered square crop.

## Fallback portrait and costume

The built-in ImageGen tool generated two original source images for the character. The runtime reads `luna-portrait.webp`, `luna-portrait-mesh.json`, and `luna-brocade.webp` locally. The 3D portrait is intended for the front-facing virtual camera, including the preview close-up and limited head turns. It was generated from a fictional subject.

`scripts/build-tarot-portrait.py` uses [MediaPipe Face Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker) offline to sample the portrait and build the projection surface. Neither MediaPipe nor the detector runs in the browser. To rebuild, provide an original transparent portrait, the [official face landmarker bundle](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task), and an isolated Python environment with MediaPipe, SciPy and Pillow.

```bash
python scripts/build-tarot-portrait.py original-portrait.png face_landmarker.task public/assets/tarot/host
```

### ImageGen portrait prompt

> Use case: photorealistic-natural. Asset: a single front-view skin and hair reference for a rigged 3D avatar. Make ONE original fictional woman, a Vietnamese tarot reader aged about 57, a poised warmly observant human with softly sculpted cheeks, fine age lines, visible natural skin pores, dark brown eyes and ash-silver long hair. Absolute photographic realism like an unretouched 85mm headshot of a live adult; her age is visible, no anime, no animation rendering, no painted surfaces. Her hair is loosely waved, mostly swept back behind her ears and collarbone, center-left side part with soft individual strands. Two gently swept locks frame the outer edges of the face without covering either brow, either eye, the chin or any part of the mouth. A tiny vintage bronze moon hair pin on her right temple and tiny old gold studs only. No hat, no glasses. Expression neutral and attentive, relaxed lips naturally very slightly parted, centered gaze into lens, eyes normally open. Camera facing the face straight-on, eye-height, zero head roll, almost no yaw or tilt, symmetrical lighting, soft broad frontal window light, neutral colors, very low shadows, no dramatic hot highlights, no color gels. Subject fills about 76 percent image height from crown to neck. Show the complete outer hair silhouette, both sides of the head, whole hairline, both ears where visible, the chin and upper neck, no hands and no shoulders required. Cut below the upper neck as a clean head asset. The whole head must be in frame with margin, no framing graphics, no text. Transparent background with genuine alpha around separate fine hair. Keep it a portrait of a real human for surface projection, not a finished poster.

### ImageGen brocade prompt

> Use case: photorealistic-natural. Asset type: seamless diffuse material tile for a realistic old tarot reader's dark forest green jacket in a 3D web scene. Square 1:1 macro scan of fine worn dark spruce-green jacquard velvet, accurate tightly woven thread, a soft subtle silk nap, an understated tone-on-tone repeating botanical vine brocade with very small faded old-bronze occasional thread accents. Upscale tactile real antique garment material, low contrast so pattern reads as fabric in a scene. The entire square is continuous flat fabric edge to edge. Perfectly uniform soft flat scanning illumination and no cast shadows, no wrinkles, no folds, no edges, no seams, no clothing silhouette, no highlights resembling plastic, no other objects, no text, no logos, no borders. Make the motif repeat naturally across square edges; pattern scale about six to eight small botanical repeats across width.
