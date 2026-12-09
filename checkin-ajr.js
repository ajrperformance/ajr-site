// Partes compartilhadas entre checkin.html e adm/index.html
export const NIVEL = ['Sem dor', 'Leve', 'Moderada', 'Forte'];
export const COR = ['#22252c', '#E3C565', '#E08A3C', '#D9463B'];
export const FLAGS = {
  prova: 'Tenho prova chegando',
  ajuste: 'Quero ajustar o treino',
  aldemir: 'Quero falar com o Aldemir',
  rotina: 'Minha rotina mudou',
  pausa: 'Vou viajar / pausar'
};

// [id, rótulo, forma, ...medidas]  e = elipse(cx,cy,rx,ry) · c = círculo(cx,cy,r) · r = retângulo(x,y,w,h,raio)
// Frente: lado esquerdo da tela = lado DIREITO da pessoa. Costas: lado esquerdo da tela = lado ESQUERDO.
const F = [
  ['f_cab', 'Cabeça', 'e', 100, 34, 21, 25],
  ['f_pesc', 'Pescoço', 'r', 91, 58, 18, 15, 6],
  ['f_peito', 'Peito', 'r', 76, 76, 48, 44, 10],
  ['f_abd', 'Abdômen', 'r', 78, 122, 44, 44, 8],
  ['f_quad', 'Quadril / virilha', 'r', 76, 168, 48, 32, 10],
  ['f_bra_d', 'Braço direito', 'r', 46, 100, 18, 56, 9],
  ['f_bra_e', 'Braço esquerdo', 'r', 136, 100, 18, 56, 9],
  ['f_ant_d', 'Antebraço / punho direito', 'r', 40, 158, 18, 60, 9],
  ['f_ant_e', 'Antebraço / punho esquerdo', 'r', 142, 158, 18, 60, 9],
  ['f_mao_d', 'Mão direita', 'c', 48, 228, 9],
  ['f_mao_e', 'Mão esquerda', 'c', 152, 228, 9],
  ['f_coxa_d', 'Coxa direita (frente)', 'r', 76, 202, 23, 80, 11],
  ['f_coxa_e', 'Coxa esquerda (frente)', 'r', 101, 202, 23, 80, 11],
  ['f_can_d', 'Canela direita', 'r', 78, 307, 19, 72, 9],
  ['f_can_e', 'Canela esquerda', 'r', 103, 307, 19, 72, 9],
  ['f_pe_d', 'Tornozelo / pé direito', 'e', 86, 390, 13, 8],
  ['f_pe_e', 'Tornozelo / pé esquerdo', 'e', 114, 390, 13, 8],
  ['f_omb_d', 'Ombro direito', 'c', 64, 86, 14],
  ['f_omb_e', 'Ombro esquerdo', 'c', 136, 86, 14],
  ['f_joe_d', 'Joelho direito', 'c', 87.5, 294, 11],
  ['f_joe_e', 'Joelho esquerdo', 'c', 112.5, 294, 11]
];
const C = [
  ['c_cab', 'Cabeça / nuca', 'e', 100, 34, 21, 25],
  ['c_cerv', 'Cervical / trapézio', 'r', 84, 58, 32, 16, 6],
  ['c_cost', 'Costas (parte alta)', 'r', 76, 76, 48, 44, 10],
  ['c_lomb', 'Lombar', 'r', 78, 122, 44, 44, 8],
  ['c_glu_e', 'Glúteo esquerdo', 'r', 76, 168, 23, 34, 10],
  ['c_glu_d', 'Glúteo direito', 'r', 101, 168, 23, 34, 10],
  ['c_bra_e', 'Tríceps esquerdo', 'r', 46, 100, 18, 56, 9],
  ['c_bra_d', 'Tríceps direito', 'r', 136, 100, 18, 56, 9],
  ['c_ant_e', 'Cotovelo / antebraço esquerdo', 'r', 40, 158, 18, 60, 9],
  ['c_ant_d', 'Cotovelo / antebraço direito', 'r', 142, 158, 18, 60, 9],
  ['c_mao_e', 'Mão esquerda', 'c', 48, 228, 9],
  ['c_mao_d', 'Mão direita', 'c', 152, 228, 9],
  ['c_post_e', 'Posterior de coxa esquerda', 'r', 76, 204, 23, 78, 11],
  ['c_post_d', 'Posterior de coxa direita', 'r', 101, 204, 23, 78, 11],
  ['c_pant_e', 'Panturrilha esquerda', 'r', 78, 307, 19, 72, 9],
  ['c_pant_d', 'Panturrilha direita', 'r', 103, 307, 19, 72, 9],
  ['c_aqu_e', 'Aquiles / calcanhar esquerdo', 'e', 86, 390, 13, 8],
  ['c_aqu_d', 'Aquiles / calcanhar direito', 'e', 114, 390, 13, 8],
  ['c_omb_e', 'Ombro esquerdo (atrás)', 'c', 64, 86, 14],
  ['c_omb_d', 'Ombro direito (atrás)', 'c', 136, 86, 14],
  ['c_joe_e', 'Atrás do joelho esquerdo', 'c', 87.5, 294, 11],
  ['c_joe_d', 'Atrás do joelho direito', 'c', 112.5, 294, 11]
];
export const REG = Object.fromEntries([...F, ...C].map(x => [x[0], x[1]]));

export function svgCorpo(view, lv = {}, { interactive = true, width = '' } = {}) {
  const L = view === 'c' ? C : F;
  const shape = ([id, lab, t, a, b, c, d, e]) => {
    const n = lv[id] || 0;
    const at = `class="rg" data-r="${id}" fill="${COR[n]}" stroke="${n ? '#08090b' : '#3a3e47'}" stroke-width="1.5"` +
      (interactive ? ` role="button" tabindex="0" aria-label="${lab}: ${NIVEL[n]}"` : '');
    const tt = `<title>${lab}${n ? ' · ' + NIVEL[n] : ''}</title>`;
    if (t === 'e') return `<ellipse ${at} cx="${a}" cy="${b}" rx="${c}" ry="${d}">${tt}</ellipse>`;
    if (t === 'c') return `<circle ${at} cx="${a}" cy="${b}" r="${c}">${tt}</circle>`;
    return `<rect ${at} x="${a}" y="${b}" width="${c}" height="${d}" rx="${e}">${tt}</rect>`;
  };
  const [l, r] = view === 'c' ? ['E', 'D'] : ['D', 'E'];
  const lab = (x, s) => `<text x="${x}" y="20" fill="#6f6a60" font-family="JetBrains Mono,monospace" font-size="12" text-anchor="middle">${s}</text>`;
  return `<svg viewBox="22 0 156 405" ${width ? `width="${width}"` : ''} xmlns="http://www.w3.org/2000/svg" aria-label="Corpo, ${view === 'c' ? 'costas' : 'frente'}">${lab(34, l)}${lab(166, r)}${L.map(shape).join('')}</svg>`;
}

// Bem-estar (Hooper): cada item 1–7, onde 7 é ótimo no formulário. Índice de Hooper = soma de (8 − valor): 4 (ótimo) a 28 (péssimo).
export const hooperOf = w => ['sono', 'energia', 'cabeca', 'corpo'].reduce((s, k) => s + (8 - (w[k] || 4)), 0);
export const bemEstar = h => Math.round((28 - h) / 24 * 100);
