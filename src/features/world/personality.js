export const PERSONALITIES = ['Pragmático', 'Leal', 'Competitivo', 'Doctrinario'];
export const PERSONALITY_RULES = {
  'Pragmático': { conditions: ['gradual','oversight'], share: 0.6, detail: 'Busca viabilidad: implementación gradual o evaluación de costos.' },
  'Leal': { conditions: ['expand','oversight'], share: 0.5, detail: 'Prioriza beneficiarios y compromisos verificables.' },
  'Competitivo': { conditions: ['regional'], share: 0.45, detail: 'Pide prioridad territorial y reconocimiento de su trabajo; puede disputar el liderazgo.' },
  'Doctrinario': { conditions: ['coherence'], share: 0.65, detail: 'Exige cercanía programática; una buena relación no elimina sus convicciones.' },
};
export const personalityRules = person => PERSONALITY_RULES[person.personality] ?? PERSONALITY_RULES['Pragmático'];

export function politicalFriction(person, delta, reason) {
  person.dynamics ??= { grievance: 0, reason: '', lastChallenge: -100, brokenSeen: 0 };
  person.dynamics.grievance = Math.max(0, Math.min(100, person.dynamics.grievance + delta));
  person.dynamics.reason = reason;
}
