import { describe, it, expect } from 'vitest';
import { buildBaselineReading } from './baseline';
import { buildCommunityActionPlan } from './community';

describe('buildCommunityActionPlan', () => {
  it('generates severe-alert community plan and WhatsApp summary', () => {
    const delhi = buildBaselineReading('New Delhi');
    const plan = buildCommunityActionPlan(
      {
        groupName: 'Greenwood School PTA',
        city: 'New Delhi',
        households: 45,
        carTripsReplaced: 20,
      },
      delhi,
    );
    expect(plan.co2SavedKgDay).toBe(13.7);
    expect(plan.triggers[1]).toContain('RED ALERT');
    expect(plan.whatsappSummary).toContain('Greenwood School PTA');
    expect(plan.sources.length).toBeGreaterThanOrEqual(3);
  });

  it('generates moderate-alert community plan for lower AQI cities', () => {
    const london = buildBaselineReading('London');
    const plan = buildCommunityActionPlan(
      { groupName: 'Camden Walkers', city: 'London', households: 15, carTripsReplaced: 10 },
      london,
    );
    expect(plan.triggers[1]).toContain('ORANGE/MODERATE');
  });

  it('rounds fractional inputs and clamps negative car trips consistently across card and summary', () => {
    const delhi = buildBaselineReading('Delhi');
    const fractional = buildCommunityActionPlan(
      { groupName: 'Fraction Group', city: 'Delhi', households: 15.4, carTripsReplaced: 2.5 },
      delhi,
    );
    expect(fractional.households).toBe(15);
    expect(fractional.carTripsReplaced).toBe(3);
    expect(fractional.co2SavedKgDay).toBe(2.1);
    expect(fractional.whatsappSummary).toContain(
      '3 fewer car trips across 15 households -> 2.1 kg CO2e/day saved',
    );

    const negative = buildCommunityActionPlan(
      { groupName: 'Negative Trips', city: 'Delhi', households: 0.2, carTripsReplaced: -5 },
      delhi,
    );
    expect(negative.carTripsReplaced).toBe(0);
    expect(negative.co2SavedKgDay).toBe(0);
  });
});
