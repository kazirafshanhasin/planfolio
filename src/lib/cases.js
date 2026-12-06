// Original case studies for DP Business management and Economics demo assessments.
// Figures are invented for classroom use; every calculated answer comes from the data below.

export const BUSINESS_CASE = {
  name: 'Rupa Textiles',
  revenue: { 2024: 42_000_000, 2025: 48_000_000 },
  costs: { 2025: 41_000_000 },
};

export const ECON_CASE = { p0: 120, p1: 132, q0: 500, q1: 470 };

const taka = (n) => `BDT ${(n / 1e6).toLocaleString('en-GB', { maximumFractionDigits: 1 })} million`;
const pct = (x) => Number(x.toFixed(1));

export function caseSource(subject) {
  if (/Business/.test(subject)) {
    const b = BUSINESS_CASE;
    return `## Source material\n**${b.name}** is a family-owned garment workshop near Dhaka that makes block-printed cotton scarves for local shops and two export buyers. Its owner, Mitu Rahman, wants to open a second workshop to meet rising export orders, but she worries about quality control, training new staff and the cost of borrowing. Most workers are paid piece rates; some long-serving staff have asked for fixed monthly salaries.\n\n| Year | Revenue | Total costs |\n| --- | --- | --- |\n| 2024 | ${taka(b.revenue[2024])} | Not given |\n| 2025 | ${taka(b.revenue[2025])} | ${taka(b.costs[2025])} |\n\n_Original case written for classroom use. Names and figures are invented._\n`;
  }
  const e = ECON_CASE;
  return `## Source material\nIn March, bus operators on a busy commuter route raised the fare from ${e.p0} to ${e.p1} taka after fuel prices increased. Over the following month, the average number of daily tickets sold fell from ${e.q0} to ${e.q1}. Commuters' groups asked the city government to set a maximum fare, while operators argued that a price ceiling would lead to fewer buses.\n\n_Original case written for classroom use. Figures are invented._\n`;
}

/** Case-study question i. Calculated answers are computed from the case data. */
export function caseQ(i, subject) {
  const k = i % 5;
  if (/Business/.test(subject)) {
    const b = BUSINESS_CASE;
    const profit = b.revenue[2025] - b.costs[2025];
    const margin = pct((profit / b.revenue[2025]) * 100);
    const growth = pct(((b.revenue[2025] - b.revenue[2024]) / b.revenue[2024]) * 100);
    return [
      { q: 'Define the term stakeholder.', a: 'An individual or group with an interest in, or affected by, the activities of a business (1 mark for interest, 1 for affected).', m: 2, lvl: 'Retrieval', ao: 'AO1' },
      { q: `Using the source, calculate ${b.name}'s net profit margin for 2025.`, a: `Profit = ${taka(b.revenue[2025])} − ${taka(b.costs[2025])} = ${taka(profit)} (M1); margin = ${margin}% (A1).`, m: 2, lvl: 'Practice', ao: 'AO4', value: margin },
      { q: `Calculate the percentage change in ${b.name}'s revenue from 2024 to 2025.`, a: `(${b.revenue[2025] / 1e6} − ${b.revenue[2024] / 1e6}) ÷ ${b.revenue[2024] / 1e6} × 100 (M1) = ${growth}% (A1).`, m: 2, lvl: 'Practice', ao: 'AO4', value: growth },
      { q: `Explain two advantages to ${b.name} of paying long-serving staff a fixed monthly salary.`, a: 'Two advantages, each explained in context (for example retention of skilled printers; more predictable costs for planning). 2 marks each.', m: 4, lvl: 'Reasoning', ao: 'AO2' },
      { q: `Discuss whether ${b.name} should open a second workshop.`, a: 'Balanced argument using the case (export demand, growth figures, quality control, borrowing costs, training) with a justified conclusion. Use your school-approved levels descriptors; confirm in your guide.', m: 10, lvl: 'Extension', ao: 'AO3' },
    ][k];
  }
  const e = ECON_CASE;
  const dq = pct(((e.q1 - e.q0) / e.q0) * 100), dp = pct(((e.p1 - e.p0) / e.p0) * 100);
  const ped = Number((dq / dp).toFixed(2));
  const tr0 = e.p0 * e.q0, tr1 = e.p1 * e.q1;
  return [
    { q: 'Define price elasticity of demand.', a: 'The responsiveness of quantity demanded to a change in price (1), measured as %Δ quantity demanded ÷ %Δ price (1).', m: 2, lvl: 'Retrieval', ao: 'AO1' },
    { q: 'Using the source, calculate the price elasticity of demand for bus tickets.', a: `%ΔQd = ${dq}%, %ΔP = ${dp}% (M1); PED = ${ped} (A1), so demand is price inelastic.`, m: 2, lvl: 'Practice', ao: 'AO4', value: ped },
    { q: 'Calculate the change in daily total revenue for bus operators after the fare rise.', a: `${e.p0} × ${e.q0} = ${tr0} taka; ${e.p1} × ${e.q1} = ${tr1} taka (M1); change = ${tr1 - tr0 > 0 ? '+' : ''}${tr1 - tr0} taka (A1).`, m: 2, lvl: 'Practice', ao: 'AO4', value: tr1 - tr0 },
    { q: 'Using a diagram, explain why the fare rise increased the operators\' total revenue.', a: 'Correct inelastic demand diagram with labelled fares and quantities (2); explanation that the % fall in quantity is smaller than the % rise in price (2).', m: 4, lvl: 'Reasoning', ao: 'AO2' },
    { q: 'Evaluate the likely effects of a maximum fare set by the city government.', a: 'Price ceiling diagram; shortage of seats, possible fall in service; benefits to low-income commuters; stakeholders; justified judgement. Use your school-approved levels descriptors; confirm in your guide.', m: 10, lvl: 'Extension', ao: 'AO3' },
  ][k];
}
