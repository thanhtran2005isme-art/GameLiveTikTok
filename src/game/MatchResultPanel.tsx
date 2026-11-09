import type { GameSnapshot } from '../types';
import { getMatchMvp, summarizeFaction } from './matchSummary';

export default function MatchResultPanel({ snapshot }: { snapshot: GameSnapshot }) {
  const player=summarizeFaction(snapshot,'PLAYER');
  const boss=summarizeFaction(snapshot,'BOSS');
  const mvp=getMatchMvp(snapshot);
  const winner=snapshot.winner;
  const resultTitle=winner==='PLAYER'?'PHE XANH CHIẾN THẮNG':
    winner==='BOSS'?'PHE ĐỎ CHIẾN THẮNG':'HAI PHE HÒA NHAU';

  return (
    <section
      className={'match-result-panel match-result-'+(winner?.toLowerCase()??'draw')}
      role="status"
      aria-label={'Kết quả trận đấu: '+resultTitle}
    >
      <div className="match-result-kicker">⚔ KẾT THÚC VÒNG #{String(snapshot.round).padStart(3,'0')}</div>
      <strong className="match-result-title">{resultTitle}</strong>
      <div className="match-result-scoreboard">
        {[player,boss].map(group=>(
          <div className={'match-result-side match-result-side-'+group.faction.toLowerCase()} key={group.faction}>
            <span>{group.faction==='PLAYER'?'🛡 PHE XANH':'⚔ PHE ĐỎ'}</span>
            <strong>{group.hpPercent}% HP</strong>
            <small>{group.alive}/{group.fighters} còn sống · {group.currentHp}/{group.maxHp} HP</small>
            <small>⚔ {group.damage} sát thương · ✚ {group.healing} hồi máu</small>
            <small>🎁 {group.contribution} điểm quà · 🛡 {group.shield} khiên còn lại</small>
          </div>
        ))}
      </div>
      {mvp&&<div className="match-result-mvp">
        <span>★ CHIẾN BINH NỔI BẬT</span>
        <strong>{mvp.displayName}</strong>
        <small>{mvp.faction==='PLAYER'?'PHE XANH':'PHE ĐỎ'} · {mvp.damage} sát thương</small>
      </div>}
      <div className="match-result-next">VÒNG ĐẤU ĐÃ KẾT THÚC · STREAMER NHẤN RESET ĐỂ TIẾP TỤC</div>
    </section>
  );
}
