import type { TarotReadingResult } from './tarot-types.js';

export const LUNA_GREETING_LINES = ['Chào con, cô Lu Na đây.', 'Mình cùng xem trải bài nhé.'];

// Only used for the active reading greeting route; question is public chat text.
export function lunaGreetingLines(reading: TarotReadingResult): string[] {
  const clean = (text: string) => text.replace(/[\u0000-\u001f\u007f]/gu, ' ').replace(/\s+/gu, ' ').trim();
  return ['Chào ' + clean(reading.displayName) + ', cô Lu Na đây.', 'Câu hỏi của con là: ' + clean(reading.question), 'Mình cùng xem trải bài nhé.'];
}

export const LUNA_SAMPLE_LINES = [
  'Lá đầu tiên là Nữ Tư Tế. Con hãy dành một chút thời gian lắng nghe trực giác của mình.',
  'Lá thứ hai là Ngôi Sao. Hy vọng có thể bắt đầu từ một bước nhỏ.',
  'Lá cuối cùng là Sức Mạnh. Hãy chọn một việc vừa sức và kiên trì thực hiện.',
];

function sentences(text: string): string[] {
  return (text.match(/[^.!?…]+[.!?…]*/gu) ?? []).map(sentence => sentence.trim()).filter(Boolean);
}

export function lunaReadingParts(reading: TarotReadingResult) {
  const cards = reading.cards.flatMap((card, cardIndex) => [
    ...sentences(`${card.positionLabel}, lá ${card.nameVi}, ${card.orientationLabel.toLowerCase()}.`)
      .map(text => ({ text, cardIndex, section: 'intro' as const })),
    ...sentences(card.generalMeaning).map(text => ({ text, cardIndex, section: 'meaning' as const })),
    ...sentences(card.topicInterpretation).map(text => ({ text, cardIndex, section: 'interpretation' as const })),
  ]);
  const summary = reading.summary.includes('→') ? reading.summary.split(/(?<=[.!?])\s+/u).slice(1).join(' ') : reading.summary;
  const lastCard = reading.cards.at(-1);
  const advice = lastCard ? reading.advice.replace(lastCard.topicInterpretation, '').trim() : reading.advice;
  return [
    ...cards,
    ...sentences(summary).map(text => ({ text, cardIndex: null, section: 'summary' as const })),
    ...sentences(advice).map(text => ({ text, cardIndex: null, section: 'advice' as const })),
  ];
}

export function lunaReadingLines(reading: TarotReadingResult): string[] {
  return lunaReadingParts(reading).map(part => part.text);
}
