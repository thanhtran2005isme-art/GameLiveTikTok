"""Adapt the Grab3D Mrs. Claus rigged GLB for Tarot LIVE. Requires Pillow."""

import argparse
import io
import json
import struct
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter


def read_glb(path):
    source = path.read_bytes()
    magic, version, length, json_size, chunk = struct.unpack_from('<4sIII4s', source)
    if (magic, version, length, chunk) != (b'glTF', 2, len(source), b'JSON'):
        raise ValueError('Expected a glTF 2 binary file')
    binary_offset = 20 + json_size
    return json.loads(source[20:binary_offset]), source[binary_offset + 8:]


def write_glb(path, model, binary):
    model['buffers'][0]['byteLength'] = len(binary)
    manifest = json.dumps(model, separators=(',', ':')).encode()
    manifest += b' ' * (-len(manifest) % 4)
    path.write_bytes(struct.pack('<4sIII4s', b'glTF', 2, 28 + len(manifest) + len(binary), len(manifest), b'JSON')
                     + manifest + struct.pack('<I4s', len(binary), b'BIN\0') + binary)


def accessor(model, binary, index, fmt):
    item = model['accessors'][index]
    view = model['bufferViews'][item['bufferView']]
    start = view.get('byteOffset', 0) + item.get('byteOffset', 0)
    stride = view.get('byteStride', struct.calcsize(fmt))
    return [struct.unpack_from(fmt, binary, start + stride * row) for row in range(item['count'])]


def costume_texture(model, binary, pixels):
    primitive = model['meshes'][0]['primitives'][0]
    attributes = primitive['attributes']
    positions = accessor(model, binary, attributes['POSITION'], '<3f')
    uvs = accessor(model, binary, attributes['TEXCOORD_0'], '<2f')
    indices = accessor(model, binary, primitive['indices'], '<I')
    image = Image.open(io.BytesIO(pixels)).convert('RGB')
    width, height = image.size
    garment = Image.new('L', image.size)
    mask = ImageDraw.Draw(garment)
    for i in range(0, len(indices), 3):
        ids = [indices[j][0] for j in range(i, i + 3)]
        if all(y < 1.295 for _, y, _ in (positions[j] for j in ids)):
            mask.polygon([(uvs[j][0] * width, uvs[j][1] * height) for j in ids], fill=255)
    garment = garment.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(.75))

    def recolor(rgb):
        r, g, b = rgb
        # Keep the velvet's luminance variation and move its burgundy color to plum.
        velvet = max(0, min(1, (r - g * 1.65 - 9) / 17, (r - b - 13) / 17))
        trim = max(0, min(1, (b - 112) / 40, (44 - r + b) / 24, (g - 134) / 40))
        plum = (r * .67 + 19, r * .46 + 14, r * .85 + 25)
        bronze = (r * .73 + 13, g * .61 + 10, b * .46 + 8)
        return tuple(round(c + velvet * (p - c) + trim * (t - c)) for c, p, t in zip(rgb, plum, bronze))

    recolored = Image.new('RGB', image.size)
    recolored.putdata([recolor(pixel) if inside else pixel for pixel, inside in zip(image.getdata(), garment.getdata())])
    result = io.BytesIO()
    Image.composite(recolored, image, garment).save(result, 'JPEG', quality=92, subsampling=0, optimize=True)
    return result.getvalue()


def build(source, output):
    model, source_binary = read_glb(source)
    color_view = next(image['bufferView'] for image in model['images'] if image['name'] == 'rig_basecolor')
    # Geometry and skin use the original joint indices, weights and inverse bind matrices.
    # Source animation buffers are left out because the app supplies its own motions.
    del model['animations']
    model['accessors'] = model['accessors'][:7]
    model['bufferViews'] = model['bufferViews'][:6]
    binary = bytearray()
    for index, view in enumerate(model['bufferViews']):
        start = view.get('byteOffset', 0)
        pixels = source_binary[start:start + view['byteLength']]
        if index == color_view:
            pixels = costume_texture(model, source_binary, pixels)
        view['byteOffset'] = len(binary)
        view['byteLength'] = len(pixels)
        binary.extend(pixels)
        binary.extend(b'\0' * (-len(binary) % 4))

    model['asset'].update(copyright='Grab3D, CC0 1.0', extras={
        'source': 'https://grab3d.com/models/characters/mrs-claus/',
        'license': 'CC0-1.0',
        'adaptation': 'Tarot LIVE, plum velvet and bronze trim',
    })
    write_glb(output, model, binary)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    build(args.source, args.output)
