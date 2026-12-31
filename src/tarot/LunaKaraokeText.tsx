import { karaokeTokens } from '../../shared/luna-karaoke';
import type { LunaKaraokeCaption } from '../../shared/luna-karaoke';

export default function LunaKaraokeText({ text, caption }: { text: string; caption?: LunaKaraokeCaption | null }) {
  const active = caption?.text === text ? caption.wordIndex : -1;
  return <span className="luna-karaoke-text">{karaokeTokens(text).map((token, i) =>
    <span key={i} className={token.wordIndex !== null && active >= 0
      ? token.wordIndex === active ? 'luna-karaoke-current' : token.wordIndex < active ? 'luna-karaoke-read' : undefined
      : undefined}>{token.text}</span>
  )}</span>;
}
