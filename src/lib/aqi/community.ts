/**
 * Community action plan calculator generating quantified CO2e reductions and WhatsApp briefs.
 */
import { classifyAqi } from '@/lib/aqi/bands';
import { estimateTripCo2SavedKg } from '@/lib/aqi/commuteImpact';
import { estimateCommunityImpact } from '@/lib/aqi/impact';
import type { AqiReading, CommunityActionPlan } from '@/lib/types';

export interface CommunityPlanParams {
  groupName: string;
  city: string;
  households: number;
  carTripsReplaced: number;
}

const AVG_TRIP_KM = 4;

const PLAN_SOURCES = [
  'content/impact-data/05-school-dropoff-anti-idling.md',
  'content/health-guidance/11-school-recess-pe-aqi-policy.md',
  'content/indoor-hacks/15-classroom-clean-air-placement.md',
];

function formatWhatsappPlan(input: {
  params: CommunityPlanParams;
  reading: AqiReading;
  shortLabel: string;
  triggers: readonly string[];
  checklist: readonly string[];
  headline: string;
}): string {
  const { params, reading, shortLabel, triggers, checklist, headline } = input;
  return [
    `*${params.groupName} — Smog Action Plan (${reading.city})*`,
    `Live AQI: *${reading.aqi} (${shortLabel})* · PM2.5: ${reading.pollutants.pm25} µg/m³`,
    '',
    ...triggers.map((t) => `• ${t}`),
    '',
    `*Today's Collective Actions (${params.households} households):*`,
    ...checklist.map((c) => `✓ ${c}`),
    '',
    `Impact: ${headline}`,
    'Sources: US EPA School Flag & Idle-Free Schools; WHO 2021 AQG; UK DEFRA Factors.',
  ].join('\n');
}

/** Generates a printable and WhatsApp-shareable community smog-action plan with collective math. */
export function buildCommunityActionPlan(
  params: CommunityPlanParams,
  reading: AqiReading,
): CommunityActionPlan {
  const households = Math.max(1, Math.round(params.households));
  const carTripsReplaced = Math.max(0, Math.round(params.carTripsReplaced));
  const normalized = { ...params, households, carTripsReplaced };
  const bandInfo = classifyAqi(reading.aqi);
  const impact = estimateCommunityImpact(households, carTripsReplaced, AVG_TRIP_KM);
  const co2SavedKgDay = estimateTripCo2SavedKg(carTripsReplaced, AVG_TRIP_KM);
  const triggers = [
    `Current ${reading.city} AQI: ${reading.aqi} (${bandInfo.label}) — PM2.5 ${reading.pollutants.pm25} µg/m³ (${reading.whoRatio}x WHO 24h guideline).`,
    reading.aqi > 150
      ? 'RED ALERT (>150): Move all school recess & sports indoors; activate classroom HEPA/Corsi-Rosenthal filters.'
      : 'ORANGE/MODERATE PROTOCOL: Shift kids play to 13:30–16:00 afternoon mixing window.',
  ];
  const checklist = [
    'Turn engines off at school gates (>30 sec wait) -> ~60–80% lower curbside PM2.5/NO2 spikes.',
    `Coordinate ${carTripsReplaced} shared carpool or walking-bus trips -> ${co2SavedKgDay} kg CO2e/day saved.`,
    `Pause recreational wood/solid-fuel burning across ${households} participating households tonight.`,
  ];

  return {
    groupName: normalized.groupName,
    city: reading.city,
    aqi: reading.aqi,
    bandLabel: bandInfo.label,
    households,
    carTripsReplaced,
    co2SavedKgDay,
    pm25DropEstimate: '60–80% curbside / 50–70% classroom drop',
    triggers,
    checklist,
    whatsappSummary: formatWhatsappPlan({
      params: normalized,
      reading,
      shortLabel: bandInfo.shortLabel,
      triggers,
      checklist,
      headline: impact.headline,
    }),
    sources: PLAN_SOURCES,
  };
}
