"""Create Luna's projection mesh and WebP from the original generated portrait."""
import argparse
import json
from pathlib import Path

import mediapipe as mp
import numpy as np
from PIL import Image
from scipy.spatial import Delaunay, cKDTree


def landmarks(image, model):
    rgb = Image.new('RGB', image.size, (105, 100, 94))
    rgb.paste(image, mask=image.getchannel('A'))
    options = mp.tasks.vision.FaceLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(model)),
        running_mode=mp.tasks.vision.RunningMode.IMAGE,
        num_faces=1,
    )
    frame = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(rgb))
    with mp.tasks.vision.FaceLandmarker.create_from_options(options) as detector:
        result = detector.detect(frame)
    if len(result.face_landmarks) != 1:
        raise ValueError('Expected one front-facing portrait')
    return np.array([(p.x, p.y, p.z) for p in result.face_landmarks[0]])


def projection(points, aspect):
    width = .585 / (points[454, 0] - points[234, 0])
    origin = np.array([np.mean(points[[234, 454], 0]), np.mean(points[[10, 152], 1])])
    face_depth = .155 - .90 * width * (points[:, 2] - np.mean(points[[234, 454], 2]))
    face = Delaunay(points[:, :2])
    distances, neighbors = cKDTree(points[:, :2]).query(points[:, :2], k=6)
    weights = np.exp(-(distances / .023) ** 2)
    smooth = (face_depth[neighbors] * weights).sum(axis=1) / weights.sum(axis=1)
    face_depth += .54 * np.clip(smooth - face_depth, -.027, .027)

    # Extend the photo mesh over the hair and neck with a curved silhouette.
    # Interior camera-depth samples come from the original portrait.
    u, v = np.meshgrid(np.linspace(0, 1, 45), np.linspace(0, 1, 49))
    outer = np.column_stack((u.ravel(), v.ravel()))
    outer = outer[face.find_simplex(outer) < 0]
    nearest_distance, nearest_index = cKDTree(points[:, :2]).query(outer)
    hair_x = (outer[:, 0] - origin[0]) / .54
    crown_y = (outer[:, 1] - .42) / .55
    hair = -.005 + .158 * np.sqrt(np.maximum(0, 1 - hair_x ** 2 - .64 * crown_y ** 2))
    neck = .082 + .064 * np.exp(-(hair_x / .53) ** 2)
    behind_collar = np.clip((outer[:, 1] - points[152, 1]) / .17, 0, 1)
    outer_depth = hair * (1 - behind_collar) + neck * behind_collar
    attach = np.exp(-nearest_distance / .062)
    outer_depth = attach * face_depth[nearest_index] + (1 - attach) * outer_depth
    planar = np.vstack((points[:, :2], outer))
    depth = np.concatenate((face_depth, outer_depth))
    coordinates = np.column_stack((
        width * (planar[:, 0] - origin[0]),
        width * aspect * (origin[1] - planar[:, 1]),
        depth,
    ))
    triangulation = Delaunay(planar)
    uv = np.column_stack((planar[:, 0], 1 - planar[:, 1]))
    def feature(ids):
        return coordinates[ids, :2].round(5).tolist()

    return {
        'positions': coordinates.round(5).ravel().tolist(),
        'uvs': uv.round(6).ravel().tolist(),
        'indices': triangulation.simplices[:, [0, 2, 1]].ravel().tolist(),
        'eyes': [feature([33, 133, 159, 145]), feature([362, 263, 386, 374])],
        'mouth': feature([61, 291, 13, 14]),
        'chin': feature([152])[0],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('portrait', type=Path)
    parser.add_argument('landmarker', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    image = Image.open(args.portrait).convert('RGBA')
    if image.getchannel('A').getextrema()[0] == 255:
        raise ValueError('The portrait must have a transparent background')
    points = landmarks(image, args.landmarker)
    data = projection(points, image.height / image.width)
    args.output.mkdir(parents=True, exist_ok=True)
    mesh_file = args.output / 'luna-portrait-mesh.json'
    mesh_file.write_text(json.dumps(data, separators=(',', ':')) + '\n')
    image.thumbnail((1024, 1248), Image.Resampling.LANCZOS)
    image.save(args.output / 'luna-portrait.webp', quality=94, method=6)


if __name__ == '__main__':
    main()
