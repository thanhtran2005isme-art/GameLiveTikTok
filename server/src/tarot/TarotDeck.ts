import { randomInt as cryptoRandomInt } from 'node:crypto';
import type { TarotCardDefinition, TarotCardOrientation } from '../../../shared/tarot-types.js';
import { RWS_MEANINGS } from './RiderWaiteSmith.js';

type RandomInt = (maxExclusive: number) => number;

const MAJOR_CARDS = [
  ['the-fool', 'The Fool', 'Kẻ Khờ'],
  ['the-magician', 'The Magician', 'Nhà Ảo Thuật'],
  ['the-high-priestess', 'The High Priestess', 'Nữ Tư Tế'],
  ['the-empress', 'The Empress', 'Hoàng Hậu'],
  ['the-emperor', 'The Emperor', 'Hoàng Đế'],
  ['the-hierophant', 'The Hierophant', 'Giáo Hoàng'],
  ['the-lovers', 'The Lovers', 'Tình Nhân'],
  ['the-chariot', 'The Chariot', 'Cỗ Xe'],
  ['strength', 'Strength', 'Sức Mạnh'],
  ['the-hermit', 'The Hermit', 'Ẩn Sĩ'],
  ['wheel-of-fortune', 'Wheel of Fortune', 'Bánh Xe Số Phận'],
  ['justice', 'Justice', 'Công Lý'],
  ['the-hanged-man', 'The Hanged Man', 'Người Treo Ngược'],
  ['death', 'Death', 'Cái Chết'],
  ['temperance', 'Temperance', 'Tiết Chế'],
  ['the-devil', 'The Devil', 'Ác Quỷ'],
  ['the-tower', 'The Tower', 'Tòa Tháp'],
  ['the-star', 'The Star', 'Ngôi Sao'],
  ['the-moon', 'The Moon', 'Mặt Trăng'],
  ['the-sun', 'The Sun', 'Mặt Trời'],
  ['judgement', 'Judgement', 'Phán Xét'],
  ['the-world', 'The World', 'Thế Giới'],
] as const;

const RANKS = [
  ['ace', 'Ace', 'Át', '1'],
  ['two', 'Two', 'Hai', '2'],
  ['three', 'Three', 'Ba', '3'],
  ['four', 'Four', 'Bốn', '4'],
  ['five', 'Five', 'Năm', '5'],
  ['six', 'Six', 'Sáu', '6'],
  ['seven', 'Seven', 'Bảy', '7'],
  ['eight', 'Eight', 'Tám', '8'],
  ['nine', 'Nine', 'Chín', '9'],
  ['ten', 'Ten', 'Mười', '10'],
  ['page', 'Page', 'Tiểu Đồng', '11'],
  ['knight', 'Knight', 'Kỵ Sĩ', '12'],
  ['queen', 'Queen', 'Hoàng Hậu', '13'],
  ['king', 'King', 'Vua', '14'],
] as const;

const SUITS = [
  ['wands', 'WANDS', 'Gậy', 'Wands'],
  ['cups', 'CUPS', 'Cốc', 'Cups'],
  ['swords', 'SWORDS', 'Kiếm', 'Swords'],
  ['pentacles', 'PENTACLES', 'Đồng Xu', 'Pentacles'],
] as const;

function defineCard(
  id: keyof typeof RWS_MEANINGS,
  metadata: Pick<TarotCardDefinition, 'nameEn' | 'nameVi' | 'arcana' | 'suit' | 'rank'>,
): TarotCardDefinition {
  const { UPRIGHT: [uprightKeywords, uprightMeaning], REVERSED: [reversedKeywords, reversedMeaning] } = RWS_MEANINGS[id];
  return {
    ...metadata,
    id,
    slug: id,
    imagePath: '/assets/tarot/cards/' + id + '.webp',
    keywords: { UPRIGHT: uprightKeywords.split(';'), REVERSED: reversedKeywords.split(';') },
    meanings: { UPRIGHT: uprightMeaning, REVERSED: reversedMeaning },
  };
}

export const TAROT_DECK: readonly TarotCardDefinition[] = Object.freeze([
  ...MAJOR_CARDS.map(([id, nameEn, nameVi]) =>
    defineCard(id, { nameEn, nameVi, arcana: 'MAJOR', suit: 'MAJOR', rank: id })),
  ...SUITS.flatMap(([suitId, suit, suitVi, suitEn]) =>
    RANKS.map(([rankId, rankEn, rankVi, rank]) =>
      defineCard(`${rankId}-of-${suitId}`, {
        nameEn: rankEn + ' of ' + suitEn,
        nameVi: rankVi + ' ' + suitVi,
        arcana: 'MINOR',
        suit,
        rank,
      }))),
]);

export function getTarotCardById(id:string):TarotCardDefinition|undefined{return TAROT_DECK.find(card=>card.id===id);}
export interface TarotDraw{card:TarotCardDefinition;orientation:TarotCardOrientation;}
export interface TarotDeckOptions{cards?:readonly TarotCardDefinition[];randomInt?:RandomInt;}
export class TarotDeck{
 private readonly cards:readonly TarotCardDefinition[];private readonly randomInt:RandomInt;
 constructor(options:TarotDeckOptions={}){this.cards=options.cards??TAROT_DECK;this.randomInt=options.randomInt??cryptoRandomInt;
  if(this.cards.length<5)throw new Error('Tarot deck must contain at least five cards.');
  const ids=new Set(this.cards.map(card=>card.id));
  if(ids.size!==this.cards.length||this.cards.some(card=>!card.id||!card.imagePath))throw new Error('Tarot deck contains duplicate IDs or invalid card metadata.');
 }
 get size():number{return this.cards.length;}
 getCards():readonly TarotCardDefinition[]{return this.cards;}
 draw(count:number):TarotDraw[]{
  if(!Number.isSafeInteger(count)||count<1||count>this.cards.length)throw new RangeError('Draw count must be between 1 and the deck size.');
  const pool=[...this.cards],result:TarotDraw[]=[];
  for(let index=0;index<count;index+=1){const selectedIndex=index+this.nextRandomInt(pool.length-index);[pool[index],pool[selectedIndex]]=[pool[selectedIndex]!,pool[index]!];
   result.push({card:pool[index]!,orientation:this.nextRandomInt(2)===0?'UPRIGHT':'REVERSED'});}
  return result;
 }
 private nextRandomInt(maxExclusive:number):number{const value=this.randomInt(maxExclusive);if(!Number.isSafeInteger(value)||value<0||value>=maxExclusive)throw new Error('Random source returned a value outside its requested range.');return value;}
}
