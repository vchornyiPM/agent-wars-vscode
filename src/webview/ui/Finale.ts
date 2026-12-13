import { Match, names } from '../core/StateMachine';
import { portrait as sprite } from './Pixel';

function portrait(side: number) {
  return sprite(side ? 'claude' : 'codex');
}

export function updateFinale(match: Match, playing: boolean) {
  const panel = document.querySelector<HTMLElement>('#finale');
  const s = match.s;
  if (!playing || s.phase !== 'end') {
    panel.hidden = true;
    return;
  }
  if (!panel.hidden) return;
  const left = s.mode === 'watch' ? 0 : s.team;
  const survivor = s.units.find(u => u.hp > 0 && u.y < s.lava);
  const winner = survivor?.side ?? left;
  panel.classList.toggle('draw', !survivor);
  panel.querySelector('.cast').classList.toggle('reverse', winner !== left);
  panel.querySelector('.champion').replaceChildren(portrait(winner));
  panel.querySelector('.rival').replaceChildren(portrait(1 - winner));
  panel.querySelector('strong').textContent = survivor ? names[winner] + ' wins!' : 'Draw!';
  const heroes = s.units.filter(u => u.side === winner && u.hp > 0 && u.y < s.lava).map(u => u.name).join(', ');
  panel.querySelector('p').textContent = (survivor ? 'Survivors: ' + heroes + ' · ' : '') + 'Destruction points · ' +
    [left, 1 - left].map(side => names[side] + ' ' + s.points[side]).join(' : ');
  panel.hidden = false;
}
