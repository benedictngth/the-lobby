const RESIDENCE_AREA_ID = 'north-block';
// Lobby filter values: every area, or every area except the current resident's home area.
export const ALL_AREAS = 'all';
export const OTHER_AREAS = 'other-areas';

function pad(value) {
  return String(value).padStart(2, '0');
}

function wallClockIn(minutes, now) {
  const date = new Date(now + minutes * 60_000);
  date.setSeconds(0, 0);
  return [
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  ].join('T');
}

function resident(id, name, areaId, etaMinutes, etaByArea) {
  return { id, name, areaId, etaMinutes, etaByArea };
}

function seedParty(id, areaId, name, place, startsAt, hostId, guestIds = []) {
  return {
    id,
    areaId,
    name,
    place,
    startsAt,
    status: 'Open',
    hostId,
    attendees: [hostId, ...guestIds].map((residentId) => ({ residentId, status: 'In' })),
  };
}

export function createInitialState() {
  const now = Date.now();

  return {
    areas: [
      { id: RESIDENCE_AREA_ID, name: 'North Residence Block' },
      { id: 'student-union', name: 'Student Union' },
      { id: 'east-library', name: 'East Library' },
    ],
    residents: [
      {
        id: 'resident-ada',
        name: 'Ada',
        areaId: RESIDENCE_AREA_ID,
        etaMinutes: 8,
        // Commute to parties in other areas; etaMinutes is the home-area commute.
        etaByArea: { 'student-union': 14, 'east-library': 11 },
      },
      {
        id: 'resident-li',
        name: 'Li',
        areaId: RESIDENCE_AREA_ID,
        etaMinutes: 12,
        etaByArea: { 'student-union': 18, 'east-library': 15 },
      },
      resident('resident-sam', 'Sam', RESIDENCE_AREA_ID, 5, {
        'student-union': 12,
        'east-library': 9,
      }),
      resident('resident-jordan', 'Jordan', RESIDENCE_AREA_ID, 10, {
        'student-union': 16,
        'east-library': 13,
      }),
      resident('resident-priya', 'Priya', 'student-union', 4, {
        [RESIDENCE_AREA_ID]: 13,
        'east-library': 9,
      }),
      resident('resident-noah', 'Noah', 'student-union', 7, {
        [RESIDENCE_AREA_ID]: 15,
        'east-library': 10,
      }),
      resident('resident-marcus', 'Marcus', 'east-library', 3, {
        [RESIDENCE_AREA_ID]: 12,
        'student-union': 8,
      }),
    ],
    parties: [
      {
        id: 'party-seed-study',
        areaId: RESIDENCE_AREA_ID,
        name: 'Study session',
        place: 'Block lounge',
        // Relative so the seeded party is always active; areas, residents, and ETAs stay fixed.
        startsAt: wallClockIn(90, now),
        status: 'Open',
        hostId: 'resident-ada',
        attendees: [{ residentId: 'resident-ada', status: 'In' }],
      },
      // Fixed mid-December sample parties so every area has something to browse.
      seedParty(
        'party-seed-exam-cram',
        RESIDENCE_AREA_ID,
        'Exam cram session',
        'Block lounge',
        '2026-12-12T18:00',
        'resident-sam',
        ['resident-jordan'],
      ),
      seedParty(
        'party-seed-board-games',
        'student-union',
        'Board game night',
        'Games room',
        '2026-12-13T19:00',
        'resident-priya',
        ['resident-noah'],
      ),
      seedParty(
        'party-seed-ramen-run',
        RESIDENCE_AREA_ID,
        'Late-night ramen run',
        'Main entrance',
        '2026-12-14T21:30',
        'resident-jordan',
      ),
      seedParty(
        'party-seed-silent-study',
        'east-library',
        'Silent study block',
        'Level 3 quiet zone',
        '2026-12-15T10:00',
        'resident-marcus',
      ),
      seedParty(
        'party-seed-flashcards',
        'east-library',
        'Coffee and flashcards',
        'Library cafe',
        '2026-12-16T14:30',
        'resident-marcus',
      ),
      seedParty(
        'party-seed-cookies',
        RESIDENCE_AREA_ID,
        'Holiday cookie decorating',
        'Floor 3 kitchen',
        '2026-12-17T16:00',
        'resident-sam',
        ['resident-jordan'],
      ),
      seedParty(
        'party-seed-karaoke',
        'student-union',
        'End-of-exams karaoke',
        'Level 2 lounge',
        '2026-12-18T20:00',
        'resident-noah',
        ['resident-priya'],
      ),
    ],
    selectedAreaId: ALL_AREAS,
    currentResidentId: 'resident-ada',
  };
}
