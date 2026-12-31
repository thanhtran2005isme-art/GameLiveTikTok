# Third-party notices

## Spine Runtimes — spine-ts WebGL Player (3.8)

- Upstream repository: https://github.com/EsotericSoftware/spine-runtimes
- Pinned upstream branch commit: 8b4844bd4b193ba9e54487ed397a777993cbad56
- Vendored runtime: src/vendor/spine-player-3.8.js
- Vendored stylesheet: src/vendor/spine-player-3.8.css
- License text: src/vendor/SPINE_RUNTIME_LICENSE.txt
- The upstream Spine 3.8 README states that users of software containing the Spine Runtimes must have their own Spine license unless the integration qualifies under Section 2 of the Spine Editor License Agreement. Review the official terms before distributing this application.

The Hero 69 skeleton, atlas and textures are project assets in 69/. This notice covers the vendored runtime only. Confirm that the character art and exported data are licensed for the intended livestream and distribution use separately.

Official references:
- https://github.com/EsotericSoftware/spine-runtimes/tree/3.8/spine-ts
- https://esotericsoftware.com/spine-runtimes-license

## Asset compatibility caveat — Hero 69 export

Hero_69.json declares Spine Editor 3.8.75. The vendored runtime JSON parser contains a narrow, asset-specific exception for this export; the upstream runtime's binary 3.8.75 rejection remains intact. The exception is not a general compatibility guarantee. Prefer re-exporting the original Spine project with Spine 3.8.76 or later and restore the unmodified upstream runtime guard.

## TikTok Live Connector — P4.1

- Package: `tiktok-live-connector@2.4.0`
- Upstream tag: https://github.com/zerodytrash/TikTok-Live-Connector/tree/v2.4.0
- License: MIT; include the upstream MIT license when redistributing the package.
- The dependency is pinned exactly because later releases changed license terms. Review the upstream package and its transitive dependency notices before redistributing a packaged application.
- This is an unofficial reverse-engineering client for TikTok Webcast, not an official TikTok SDK/API. The connector may depend on a separate signing provider; review that provider's terms and availability.
