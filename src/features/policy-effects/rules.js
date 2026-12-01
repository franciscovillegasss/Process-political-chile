import { applyElectoralReform } from '../elections/participation.js';
import { publishBulletin } from '../newsroom/rules.js';
import { improveService, serviceTerritory } from '../career/public-services.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { partyPosition } from '../electorate/positions.js';
import { civicWeek, recordPolicyLegacy, recordFiscalTradeoff } from '../electorate/legacy.js';
import { personalTerms } from '../career/negotiation.js';

export const POLICY_OUTCOMES = {
  'Seguridad': { delay: 13, groups: [0.3,1,1.2], benefit: 'Mejor seguridad y actividad barrial', cost: 'Más controles y uso de recursos públicos' },
  'Salud': { delay: 26, groups: [1.4,1,0.2], benefit: 'Acceso sanitario y menor carga de cuidados', cost: 'Financiamiento y personal sostenidos' },
  'Educación': { delay: 52, groups: [1.3,1,0.4], benefit: 'Formación y acceso al empleo a largo plazo', cost: 'Gasto presente; resultados laborales después de un año' },
  'Vivienda y ciudad': { delay: 26, groups: [1.4,0.9,0.1], benefit: 'Mejor vivienda y construcción local', cost: 'Obras, suelo y molestias de construcción' },
  'Medioambiente': { delay: 39, groups: [1.1,0.7,-0.2], benefit: 'Calidad ambiental y salud territorial', cost: 'Adaptación de actividades y demoras de inversión' },
  'Trabajo y transporte': { delay: 26, groups: [1,1.2,0.5], benefit: 'Conectividad y acceso a puestos de trabajo', cost: 'Obras y mantenimiento' },
  'Economía': { delay: 26, groups: [0.2,1,1.4], benefit: 'Actividad y oportunidades productivas', cost: 'Costo fiscal y distribución desigual de beneficios' },
  'Instituciones y derechos': { delay: 13, groups: [1.1,0.8,-0.1], benefit: 'Confianza y garantías institucionales', cost: 'Adaptación administrativa y desacuerdo de sectores' },
  'Pensiones': { delay: 26, groups: [1.4,1,0.1], benefit: 'Protección e ingresos de personas mayores', cost: 'Financiamiento que compite con otras áreas' },
};

export function outcomePreview(project) {
  const config = POLICY_OUTCOMES[project.issue];
  const fidelity = project.government ? personalTerms(project).fidelity : 1;
  return { ...config, fidelity, detail: `${config.benefit}. Costo: ${config.cost}. Efectos adicionales ${config.delay} semanas después de la entrega; alcance comprometido ${(fidelity * 100).toFixed(0)} %.` };
}

export function trackInvestment(state, project, terms) {
  if (project.investmentId) return state.policyEffects.projects.find(row => row.id === project.investmentId);
  const now = civicWeek(state);
  const policy = POLICIES_CATALOG.find(policy => policy.id === project.policyId);
  const preview = outcomePreview(project);
  const row = { id: ++state.policyEffects.sequence, owner: state.player.name, party: state.player.partyId,
    office: state.player.officeId, term: state.mandate?.term ?? now, territory: serviceTerritory(state), region: state.player.region,
    policyId: project.policyId || '', issue: project.issue, name: project.name, cost: terms.cost,
    started: now, due: project.due, benefitAt: project.due + preview.delay, delivered: false, matured: false,
    coverage: terms.impact ?? 4, fidelity: preview.fidelity,
    priorityRegions: [...new Set((project.personDeals ?? []).filter(deal=>deal.amendment==='regional').map(deal=>state.world?.people[deal.person]?.region || state.player.region))],
    position: policy ? { economy: policy.economy, authority: policy.authority } : partyPosition(state.player.partyId, state.party.custom) };
  state.policyEffects.projects.push(row);
  recordFiscalTradeoff(state,row);
  project.investmentId = row.id;
  return row;
}

function logEffect(state, row, detail) {
  state.policyEffects.history.unshift({ id: row.id, week: civicWeek(state), owner: row.owner, detail });
  state.policyEffects.history.length = Math.min(64, state.policyEffects.history.length);
  state.newsFeed.unshift({ date: `Semana ${state.week}, ${state.year}`, source: 'Seguimiento de políticas', title: detail });
  state.newsFeed.length = Math.min(36, state.newsFeed.length);
}

function applyCoverage(state,row,amount) {
  if (row.territory==='Chile' && row.priorityRegions.length) {
    improveService(state,row.issue,amount*0.65,'Chile');
    for(const region of row.priorityRegions) improveService(state,row.issue,amount*0.35/row.priorityRegions.length,region);
  } else improveService(state,row.issue,amount,row.territory);
}

export function deliverInvestment(state, row) {
  if (!row || row.delivered || row.due > civicWeek(state)) return false;
  row.delivered = true;
  applyCoverage(state,row,row.coverage);
  for (const promise of state.promises) {
    const policy = POLICIES_CATALOG.find(policy => policy.id === promise.policyId);
    if (promise.term === row.term && promise.name === row.owner &&
        (row.policyId ? promise.policyId === row.policyId : policy?.issue === row.issue)) {
      promise.status = row.fidelity >= 0.9 ? 'fulfilled' : 'partial';
      promise.fulfillment = row.fidelity;
    }
  }
  recordPolicyLegacy(state, row, POLICY_OUTCOMES[row.issue].groups, 0.35 * row.fidelity);
  for (const region of row.priorityRegions) recordPolicyLegacy(state,{...row,territory:region},POLICY_OUTCOMES[row.issue].groups,0.2*row.fidelity);
  logEffect(state, row, `${row.name} entregado en ${row.territory}. Autoría: ${row.owner}; alcance ${(row.fidelity * 100).toFixed(0)} %. Beneficios posteriores en ${Math.max(0,row.benefitAt - civicWeek(state))} semanas.`);
  return true;
}

export function advancePolicyEffects(state) {
  const effects = state.policyEffects;
  const now = civicWeek(state);
  if (effects.lastTick === now) return;
  effects.lastTick = now;
  for (const row of effects.projects) {
    // The current mandate delivers its own project through completeProject.
    // An already funded investment also survives a lost election or succession.
    if (!row.delivered && row.due <= now && state.mandate?.project?.investmentId !== row.id) {
      deliverInvestment(state, row);
      if (['diputado','senador','presidente'].includes(row.office)) {
        const reform = applyElectoralReform(state,{ office:row.office,policyId:row.policyId,government:true,status:'executing',approvals:['Cámara de Diputados','Senado'] });
        if (reform) state.career.unshift({ date:`Semana ${state.week}, ${state.year}`,name:row.owner,office:row.office,type:'Reforma electoral',title:`Reforma financiada por ${row.owner}: voto ${state.electoralRules.compulsory ? 'obligatorio' : 'voluntario'}.` });
        publishBulletin(state,{ id:`investment/${row.id}/delivery`,kind:'law',headline:`Entrega de una ley financiada: ${row.name}`,body:`El proyecto aprobado durante el mandato de ${row.owner} completó su ejecución.`,impact:reform ? `El voto pasa a ser ${state.electoralRules.compulsory ? 'obligatorio' : 'voluntario'}.` : `Alcance ${(row.fidelity*100).toFixed(0)} % en ${row.territory}; los resultados posteriores mantienen su calendario.` });
      }
      state.career.unshift({ date: `Semana ${state.week}, ${state.year}`, name: row.owner, office: row.office, type: 'Gestión', title: `${row.name} ejecutado tras finalizar el mandato; entrega financiada y conservada.` });
    }
    if (!row.delivered || row.matured || row.benefitAt > now) continue;
    row.matured = true;
    const config = POLICY_OUTCOMES[row.issue];
    const value = row.fidelity;
    applyCoverage(state,row,2*value);
    if (row.territory === 'Chile') {
      if (['Educación','Trabajo y transporte','Vivienda y ciudad'].includes(row.issue)) state.macroMetrics.unemployment = Math.max(3, state.macroMetrics.unemployment - 0.12 * value);
      if (['Educación','Salud','Economía'].includes(row.issue)) state.macroMetrics.gdpGrowth = Math.min(8, state.macroMetrics.gdpGrowth + 0.08 * value);
    }
    recordPolicyLegacy(state, row, config.groups, value);
    const recognition = state.player.name === row.owner ? 0.6 : state.player.officeId && serviceTerritory(state) === row.territory ? 0.25 : 0;
    state.player.nameRecognition = Math.min(100, state.player.nameRecognition + recognition);
    logEffect(state, row, `${row.name}: ${config.benefit} en ${row.territory}. Inversión de ${row.owner}; ${state.player.name !== row.owner && recognition ? `la gestión actual de ${state.player.name} comparte parte de la visibilidad.` : 'el historial conserva la autoría.'}`);
  }
  // Never discard work waiting for delivery, even when its mandate has ended.
  effects.projects = [...effects.projects.filter(row => !row.matured), ...effects.projects.filter(row => row.matured).slice(-32)];
}
