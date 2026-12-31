export function normalize(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/gi,'d').toLowerCase().trim().replace(/\s+/g,' ');
}
export function words(value: string): string {
  return normalize(value).replace(/[^a-z0-9]+/g,' ').trim()
    .replace(/\b(?:ko|hong|hok|k|kh)\b/g,'khong')
    .replace(/\b(?:nyc|ny cu)\b/g,'nguoi yeu cu').replace(/\bny\b/g,'nguoi yeu')
    .replace(/\b(?:tc|tcam)\b/g,'tinh cam').replace(/\bhc tap\b/g,'hoc tap')
    .replace(/\bcv\b/g,'cong viec').replace(/\bmqh\b/g,'moi quan he').replace(/\bnt\b/g,'nhan tin')
    .replace(/\b(?:chtay|ch tay|chiatay|chia tay|ctay|ct nhau)\b/g, match => match === 'ct nhau' ? 'chia tay nhau' : 'chia tay')
    .replace(/\b(?:qlai|q lai|quaylai)\b/g,'quay lai')
    .replace(/\b(?:nyc|nguoi iu cu)\b/g,'nguoi yeu cu')
    .replace(/\b(?:nguoi iu|nguoi iuu)\b/g,'nguoi yeu')
    .replace(/\b(?:thik|thichh)\b/g,'thich')
    .replace(/\b(?:yeunhau|iunhau|iu nhau)\b/g,'yeu nhau')
    .replace(/\b(?:quen nhau|quen dc bao lau)\b/g, match => match === 'quen nhau' ? 'quen nhau' : 'quen duoc bao lau');
}
