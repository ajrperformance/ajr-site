/**
 * AJR Performance — Agenda dos pacotes de personal (ao vivo)
 * ===========================================================
 * Web app do Google Apps Script que lê a Google Agenda do Aldemir e devolve,
 * para cada link /personal/<slug>/ do site, os dados do pacote do aluno.
 * A página do aluno chama:  <URL do web app>?slug=<slug>
 *
 * A lista de alunos NÃO fica aqui: é lida do _personal/alunos.json do
 * repositório público ajrperformance/ajr-site (o mesmo do gerador Python).
 * Para trocar horário, renovar pacote ou incluir aluno, edite o alunos.json
 * e publique o site — este script não precisa ser mexido.
 *
 * As regras são as mesmas de scripts/agenda_personal.py. Se mudar uma, mude a outra.
 *
 * Instalação (uma vez): veja _personal/COMO-USAR.md, seção "Conexão com a agenda".
 * Precisa do serviço avançado "Google Calendar API" (Serviços → +).
 */

var CONFIG_URL = 'https://raw.githubusercontent.com/ajrperformance/ajr-site/main/_personal/alunos.json';
var CACHE_SEG = 300; // guarda a resposta por 5 minutos
var DIAS = { dom: 0, seg: 1, ter: 2, qua: 3, qui: 4, sex: 5, sab: 6 }; // getUTCDay()

function doGet(e) {
  var slug = String((e && e.parameter && e.parameter.slug) || '').toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*-[a-z0-9]{8}$/.test(slug)) return json_({ erro: 'link inválido' });

  var cache = CacheService.getScriptCache();
  var guardado = cache.get('p:' + slug);
  if (guardado && !(e.parameter.novo)) return ContentService.createTextOutput(guardado).setMimeType(ContentService.MimeType.JSON);

  var cfg = lerConfig_();
  var aluno = (cfg.alunos || []).filter(function (a) { return a.slug === slug; })[0];
  if (!aluno) return json_({ erro: 'não encontrado' });

  var agora = new Date();
  var fim = new Date(agora.getTime() + (cfg.dias_a_frente || 21) * 864e5);
  var eventos = buscarEventos_(cfg.agenda, new Date(aluno.pacote_inicio + 'T00:00:00-03:00'), fim, cfg.fuso || 'America/Sao_Paulo');
  var dados = processarAluno_(aluno, eventos, agora);
  dados.atualizado = Utilities.formatDate(agora, 'America/Sao_Paulo', "yyyy-MM-dd'T'HH:mm:ss") + '-03:00';

  var txt = JSON.stringify(dados);
  cache.put('p:' + slug, txt, CACHE_SEG);
  return ContentService.createTextOutput(txt).setMimeType(ContentService.MimeType.JSON);
}

/** Rode uma vez no editor para autorizar e conferir (veja o resultado em "Execução"). */
function testar() {
  var cfg = lerConfig_();
  cfg.alunos.forEach(function (a) {
    var r = doGet({ parameter: { slug: a.slug, novo: 1 } }).getContent();
    Logger.log(a.nome + ': ' + r);
  });
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function lerConfig_() {
  var cache = CacheService.getScriptCache();
  var c = cache.get('config');
  if (c) return JSON.parse(c);
  var txt = UrlFetchApp.fetch(CONFIG_URL + '?t=' + Date.now(), { muteHttpExceptions: true }).getContentText();
  var cfg = JSON.parse(txt);
  cache.put('config', txt, CACHE_SEG);
  return cfg;
}

function buscarEventos_(agenda, inicio, fim, fuso) {
  var itens = [], token;
  do {
    var r = Calendar.Events.list(agenda, {
      timeMin: inicio.toISOString(), timeMax: fim.toISOString(),
      singleEvents: true, orderBy: 'startTime', timeZone: fuso, maxResults: 2500, pageToken: token
    });
    itens = itens.concat(r.items || []);
    token = r.nextPageToken;
  } while (token);
  return itens;
}

// ───────────── Regras (iguais às do agenda_personal.py) ─────────────
function norm_(t) {
  return String(t || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}

/** {dia:'AAAA-MM-DD', hora:'HH:MM'|null, ms} no fuso de Brasília. */
function quando_(campo) {
  if (!campo) return null;
  if (campo.dateTime) {
    var ms = new Date(campo.dateTime).getTime();
    var s = Utilities.formatDate(new Date(ms), 'America/Sao_Paulo', 'yyyy-MM-dd HH:mm');
    return { dia: s.slice(0, 10), hora: s.slice(11, 16), ms: ms };
  }
  if (campo.date) return { dia: campo.date, hora: null, ms: new Date(campo.date + 'T00:00:00-03:00').getTime() };
  return null;
}

function diaSemana_(iso) { var p = iso.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay(); }

function lerCheckin_(descricao) {
  var texto = String(descricao || '').replace(/<[^>]+>/g, '\n');
  var linhas = texto.split(/\r?\n/);
  for (var i = 0; i < linhas.length; i++) {
    var n = norm_(linhas[i]);
    if (n.indexOf('[check-in]') < 0) continue;
    var partes = n.split('[check-in]')[1].split(/[·•|]/).map(function (p) { return p.trim(); });
    if (partes[0].indexOf('realizada') === 0) return ['realizada', null];
    if (partes[0].indexOf('nao aconteceu') === 0) return ['nao', partes[1] || ''];
  }
  return [null, null];
}

function motivoPublico_(motivo, titulo) {
  var m = norm_(motivo + ' ' + titulo);
  if (m.indexOf('feriado') >= 0 || m.indexOf('finados') >= 0) return 'feriado';
  if (/\b(professor|prof|aldemir|minha falha|falha minha|imprevisto meu)\b/.test(m)) return 'imprevisto do professor';
  if (/\b(aluna|aluno|desmarc|cancelou|nao veio|faltou|nao pode)/.test(m)) return 'desmarcada pela aluna';
  return 'remarcada';
}

function processarAluno_(aluno, eventos, agora) {
  var total = +aluno.total;
  var hist = aluno.historico || {};
  var corte = hist.conferido_ate || aluno.pacote_inicio;
  var inicio = aluno.pacote_inicio;
  var fixos = (aluno.dias_fixos || []).map(function (d) { return DIAS[norm_(d).slice(0, 3)]; });
  var filtro = norm_(aluno.filtro);
  var aulas = {}, remarcadas = {}, movidas = {};

  (hist.aulas || []).forEach(function (a) { aulas[a.data] = { data: a.data, status: 'feita', hora: a.hora, obs: a.obs }; });
  (hist.remarcadas || []).forEach(function (r) { remarcadas[r.data] = { data: r.data, motivo: r.motivo || 'remarcada' }; });

  eventos.forEach(function (ev) {
    var titulo = ev.summary || '';
    if (ev.status === 'cancelled' || norm_(titulo).indexOf(filtro) < 0) return;
    var ini = quando_(ev.start), fim = quando_(ev.end);
    if (!ini) return;
    var dia = ini.dia;
    if (dia <= corte || dia < inicio) return;

    var ck = lerCheckin_(ev.description);
    if (ck[0] === 'nao' || titulo.trim().toUpperCase().indexOf('X ') === 0) {
      if (!aulas[dia] && !remarcadas[dia]) remarcadas[dia] = { data: dia, motivo: motivoPublico_(ck[1] || '', titulo) };
      return;
    }

    var orig = quando_(ev.originalStartTime);
    var movido = !!orig && orig.ms !== ini.ms;
    if (movido && orig.dia !== dia && fixos.indexOf(diaSemana_(orig.dia)) >= 0 && orig.dia > corte && orig.dia >= inicio) {
      movidas[orig.dia] = motivoPublico_(String(ev.description || '').replace(/\[check-in\][^\n<]*/g, ' '), '');
    }
    var obs = (fixos.length && fixos.indexOf(diaSemana_(dia)) < 0 && (movido || !ev.recurringEventId)) ? 'reposição' : null;

    var passou = (fim || ini).ms <= agora.getTime();
    var status = (ck[0] === 'realizada' || passou) ? 'feita' : 'agendada';
    if (aulas[dia] && aulas[dia].status === 'feita') return;
    aulas[dia] = { data: dia, status: status, hora: ini.hora, obs: obs };
    delete remarcadas[dia];
  });

  Object.keys(movidas).forEach(function (d) {
    if (!aulas[d] && !remarcadas[d]) remarcadas[d] = { data: d, motivo: movidas[d] };
  });

  var lista = Object.keys(aulas).sort().map(function (k) { return aulas[k]; }).slice(0, total);
  lista.forEach(function (a, i) { a.n = i + 1; });
  var feitas = lista.filter(function (a) { return a.status === 'feita'; }).length;
  var vence = lista.length === total ? lista[lista.length - 1].data : null;
  var limite = vence || '9999-12-31';
  var remarc = Object.keys(remarcadas).sort().filter(function (d) { return d <= limite; }).map(function (d) { return remarcadas[d]; });

  if (aluno.sexo === 'm') remarc.forEach(function (r) { r.motivo = String(r.motivo).replace('pela aluna', 'pelo aluno'); });

  return {
    nome: aluno.nome, local: aluno.local || '', horarios: aluno.horarios || '',
    pacote_inicio: inicio, total: total, feitas: feitas, faltam: total - feitas,
    vence: vence, concluido: feitas >= total,
    aulas: lista.map(function (a) { var o = {}; for (var k in a) if (a[k] != null) o[k] = a[k]; return o; }),
    remarcadas: remarc
  };
}
