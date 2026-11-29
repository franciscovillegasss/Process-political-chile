import { tieOrder } from './ties.js';

export const PACTS = [
  { id: 'ofic', name: 'Contigo Chile Mejor', color: '#DC2626', parties: 'FA, PC, PS, PPD' },
  { id: 'cv', name: 'Chile Vamos', color: '#1D4ED8', parties: 'RN, UDI, Evópoli' },
  { id: 'rep', name: 'Frente Republicano & Libertario', color: '#0F172A', parties: 'PREP, PSC, PNL' },
  { id: 'cent', name: 'Centro Democrático', color: '#D97706', parties: 'DC, Demócratas, Amarillos' },
];

export function allocateSeats(lists, totalSeats, seed = 0) {
  const quotients = lists.flatMap(list => list.votes > 0
    ? Array.from({ length: Math.min(totalSeats, list.capacity ?? totalSeats) }, (_, index) => ({
        listId: list.id, color: list.color, votes: list.votes, divisor: index + 1,
        quotient: list.votes / (index + 1),
      }))
    : []);
  // Break equal quotients by list votes, then by the fixed order of the lists.
  quotients.sort((a, b) => b.votes * a.divisor - a.votes * b.divisor || b.votes - a.votes ||
    (seed ? tieOrder(a.listId, seed) - tieOrder(b.listId, seed) : 0));
  const winners = quotients.slice(0, totalSeats);
  for (const list of lists) list.seats = winners.filter(winner => winner.listId === list.id).length;
  return winners;
}
