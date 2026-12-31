import type { TarotReadingResult } from './tarot-types.js';

export const LUNA_GREETING_LINES = ['Chào con, cô Lu Na đây.', 'Mình cùng xem trải bài nhé.'];

export const LUNA_SAMPLE_LINES = [
  'Lá đầu tiên là Nữ Tư Tế. Con hãy dành một chút thời gian lắng nghe trực giác của mình.',
  'Lá thứ hai là Ngôi Sao. Hy vọng có thể bắt đầu từ một bước nhỏ.',
  'Lá cuối cùng là Sức Mạnh. Hãy chọn một việc vừa sức và kiên trì thực hiện.',
];

function sentences(text: string): string[] {
  return (text.match(/[^.!?…]+[.!?…]*/gu) ?? []).map(sentence => sentence.trim()).filter(Boolean);
}

export function lunaReadingParts(reading: TarotReadingResult) {
  const cards = reading.cards.flatMap((card, cardIndex) =>
    sentences(`${card.positionLabel}, lá ${card.nameVi}, ${card.orientationLabel.toLowerCase()}. ${card.generalMeaning} ${card.topicInterpretation}`)
      .map(text => ({ text, cardIndex })));
  const summary = reading.summary.includes('→') ? reading.summary.split(/(?<=[.!?])\s+/u).slice(1).join(' ') : reading.summary;
  const lastCard = reading.cards.at(-1);
  const advice = lastCard ? reading.advice.replace(lastCard.topicInterpretation, '').trim() : reading.advice;
  return [...cards, ...[summary, advice].flatMap(sentences).map(text => ({ text, cardIndex: null }))];
}

export function lunaReadingLines(reading: TarotReadingResult): string[] {
  return lunaReadingParts(reading).map(part => part.text);
}
