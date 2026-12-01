import { ALL_AREAS, OTHER_AREAS } from './data.js';
import { NEW_AREA, commuteMinutes } from './domain.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function actionButton(action, text, variant) {
  const button = el('button', variant ?? null, text);
  button.type = 'button';
  button.dataset.action = action;
  return button;
}

function labelledField(id, labelText, control) {
  const wrapper = el('div', 'field');
  const label = el('label', null, labelText);
  label.htmlFor = id;
  control.id = id;
  // The empty slot reserves its line so revealing an error cannot move the controls.
  const error = el('p', 'field-error');
  error.id = `${id}-error`;
  wrapper.append(label, control, error);
  return wrapper;
}

// before/after add extra [value, label] options around the real areas.
function selectArea(state, id, action, { before = [], after = [] } = {}) {
  const select = el('select');
  select.id = id;
  select.name = 'area';
  select.required = true;
  if (action) select.dataset.action = action;

  const options = [...before, ...state.areas.map((area) => [area.id, area.name]), ...after];
  const known = options.some(([value]) => value === state.selectedAreaId);
  const selectedId = known ? state.selectedAreaId : state.areas[0]?.id;

  for (const [value, label] of options) {
    const option = el('option', null, label);
    option.value = value;
    option.selected = value === selectedId;
    select.append(option);
  }
  return select;
}

// Keeps the stored wall-clock text; never route it through UTC.
function wallClockParts(value) {
  const [date = '', time = ''] = String(value ?? '').split('T');
  return { date, time };
}

const STATUS_CLASS = {
  Open: 'open',
  In: 'in',
  'On the way': 'on-the-way',
  Here: 'here',
  Ended: 'ended',
};

// The label is the status text; colour only reinforces it.
function statusBadge(status) {
  return el('span', `status-badge status-${STATUS_CLASS[status] ?? 'ended'}`, status);
}

function appendDetail(list, term, description) {
  const detail = el('dd');
  if (description instanceof Node) detail.append(description);
  else detail.textContent = description;
  list.append(el('dt', null, term), detail);
}

function renderPartyCard(state, party, areaName, homeAreaName) {
  const article = el('article', 'party-card');
  article.dataset.partyId = party.id;
  const titleId = `party-${party.id}-title`;
  article.setAttribute('aria-labelledby', titleId);

  const title = el('h2', null, party.name);
  title.id = titleId;

  const details = el('dl', 'party-details');
  const meetup = wallClockParts(party.startsAt);
  appendDetail(details, 'Area', areaName);
  appendDetail(details, 'Place', party.place);
  appendDetail(details, 'Date', meetup.date);
  appendDetail(details, 'Time', meetup.time);
  appendDetail(details, 'Status', statusBadge(party.status));
  appendDetail(
    details,
    'Attendees',
    `${party.attendees.length} ${party.attendees.length === 1 ? 'attendee' : 'attendees'}`,
  );

  const resident = state.residents.find((item) => item.id === state.currentResidentId);
  const eta = commuteMinutes(resident, party.areaId);
  const estimate = eta !== null
    ? `Estimate: ${eta} min commute from ${homeAreaName} (sample, not live location data)`
    : 'Estimate unavailable';
  const route = el('p', 'party-route');
  const destination = areaName === homeAreaName ? party.place : `${areaName} · ${party.place}`;
  route.append(
    el('span', null, `${homeAreaName} `),
    el('span', 'route-arrow', '→'),
    el('strong', null, ` ${destination}`),
  );

  const attendees = el('ul', 'card-attendees');
  attendees.setAttribute('aria-label', 'Current attendees');
  for (const item of party.attendees) {
    const name = state.residents.find((entry) => entry.id === item.residentId)?.name ?? 'Unknown resident';
    const row = el('li');
    row.append(el('span', null, name), statusBadge(item.status));
    attendees.append(row);
  }
  if (party.attendees.length === 0) attendees.append(el('li', null, 'No one has joined yet.'));

  const open = actionButton('open-party', 'View details');
  open.dataset.partyId = party.id;

  const attending = party.attendees.some((item) => item.residentId === state.currentResidentId);
  const attendanceAction = actionButton(
    attending ? 'leave-party' : 'join-party',
    attending ? 'Leave party' : 'Join party',
    attending ? 'danger' : 'primary',
  );
  attendanceAction.dataset.partyId = party.id;

  article.append(
    title,
    details,
    route,
    el('p', 'party-estimate', estimate),
    el('h3', 'card-attendees-heading', 'Who’s in'),
    attendees,
    attendanceAction,
    open,
  );
  return article;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function gearIcon() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '20');
  svg.setAttribute('height', '20');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('fill', 'currentColor');
  path.setAttribute(
    'd',
    'M19.14 12.94a7.07 7.07 0 0 0 0-1.88l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.03 7.03 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 13.9 2.5h-3.8a.5.5 0 0 0-.49.42l-.36 2.54c-.59.24-1.13.56-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.98a.5.5 0 0 0 .12.64l2.03 1.58a7.07 7.07 0 0 0 0 1.88l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .6.22l2.39-.96c.5.38 1.04.7 1.63.94l.36 2.54a.5.5 0 0 0 .49.42h3.8a.5.5 0 0 0 .49-.42l.36-2.54c.59-.24 1.13-.56 1.63-.94l2.39.96a.5.5 0 0 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z',
  );
  svg.append(path);
  return svg;
}

// shortcut: the persistence step is instructional only because the in-memory `ui` cannot survive a reload; upgrade when walkthrough progress must resume after refresh.
export const GUIDED_STEPS = [
  'Start a party: choose an area, name, place, and future time, then create it.',
  'Open the demo settings (gear icon, top right) and switch the demo role to Li to act as another resident.',
  'Open the party you created and join it.',
  'Check persistence: the party and your join are saved in this browser, so they survive a refresh.',
  'From the party page, set your status to On the way.',
  'Complete the party: mark yourself and the host Here.',
];

export function renderGuidedPrompt(ui) {
  const fragment = document.createDocumentFragment();
  if (ui.mode !== 'guided') return fragment;

  const section = el('section', 'guided-prompt');
  section.setAttribute('aria-label', 'Guided walkthrough');
  section.tabIndex = -1;

  if (ui.guidedStep >= GUIDED_STEPS.length) {
    section.append(
      el('h2', null, 'Quick Pairing walkthrough complete'),
      el('p', null, 'Explore freely or reset the sample data to run the demo again.'),
    );
    fragment.append(section);
    return fragment;
  }

  section.append(
    el('h2', null, `Step ${ui.guidedStep + 1} of ${GUIDED_STEPS.length}`),
    el('p', null, GUIDED_STEPS[ui.guidedStep]),
    actionButton('guided-next', 'Skip this step'),
  );
  fragment.append(section);
  return fragment;
}

export function renderDemoStart() {
  const fragment = document.createDocumentFragment();
  fragment.append(
    el('h1', null, 'The Lobby'),
    el(
      'p',
      null,
      'Quick Pairing demo: start a meetup in your area, or explore at your own pace.',
    ),
  );

  const actions = el('div', 'demo-start-actions');
  actions.append(
    actionButton('guided', 'Guided walkthrough', 'primary'),
    actionButton('explore', 'Explore freely'),
  );
  fragment.append(actions);
  return fragment;
}

export function renderAreaLobby(state, ui) {
  const fragment = document.createDocumentFragment();
  const heading = el('h1', 'lobby-heading', 'Area lobby');
  heading.tabIndex = -1;
  fragment.append(heading);

  const showAll = state.selectedAreaId === ALL_AREAS;
  const showOther = state.selectedAreaId === OTHER_AREAS;
  const selectedArea =
    showAll || showOther
      ? null
      : (state.areas.find((area) => area.id === state.selectedAreaId) ?? state.areas[0]);
  const areaNameOf = (id) => state.areas.find((area) => area.id === id)?.name ?? 'Unknown area';
  const me = state.residents.find((item) => item.id === state.currentResidentId);
  const homeAreaName = areaNameOf(me?.areaId);

  const controls = el('div', 'area-controls');
  const areaLabel = el('label', null, 'Area');
  areaLabel.htmlFor = 'area-select';
  const areaSelect = selectArea(state, 'area-select', 'filter-area', {
    before: [[ALL_AREAS, 'All areas']],
    after: [[OTHER_AREAS, 'Other areas']],
  });
  controls.append(areaLabel, areaSelect);

  // Demo-only controls sit behind a small gear so participants are not drawn to them.
  // Switching who you are must not touch the party data.
  const demoMenu = el('details', 'demo-menu');
  demoMenu.open = Boolean(ui?.demoOpen);
  const summary = el('summary', 'demo-menu-toggle');
  summary.append(gearIcon(), el('span', 'visually-hidden', 'Demo settings'));
  const demoControls = el('div', 'demo-controls');
  const roleLabel = el('label', null, 'Demo role');
  roleLabel.htmlFor = 'role-select';
  const roleSelect = el('select');
  roleSelect.id = 'role-select';
  roleSelect.name = 'role';
  roleSelect.dataset.action = 'switch-role';
  roleSelect.setAttribute('aria-describedby', 'role-hint');
  for (const resident of state.residents) {
    const option = el('option', null, resident.name);
    option.value = resident.id;
    option.selected = resident.id === state.currentResidentId;
    roleSelect.append(option);
  }
  const roleHint = el(
    'p',
    'demo-hint',
    'Demo control: switches which resident you are on this device. Party data does not change.',
  );
  roleHint.id = 'role-hint';

  const reset = actionButton('reset-demo', 'Reset sample data');
  reset.setAttribute('aria-describedby', 'reset-hint');
  const resetHint = el(
    'p',
    'demo-hint',
    'Demo control: restores the original sample parties and roles.',
  );
  resetHint.id = 'reset-hint';

  demoControls.append(roleLabel, roleSelect, roleHint, reset, resetHint);
  demoMenu.append(summary, demoControls);

  // Wall-clock strings share one fixed format, so text order is time order.
  const parties = state.parties
    .filter((party) => {
      if (party.status !== 'Open') return false;
      if (showAll) return true;
      if (showOther) return party.areaId !== me?.areaId;
      return party.areaId === selectedArea?.id;
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  const list = el('section', 'party-list');
  let listLabel = `Open parties in ${selectedArea?.name ?? 'Unknown area'}`;
  let emptyText = 'No open parties in this area yet.';
  if (showAll) {
    listLabel = 'Open parties in all areas';
    emptyText = 'No open parties yet.';
  } else if (showOther) {
    listLabel = `Open parties outside ${homeAreaName}`;
    emptyText = `No open parties outside ${homeAreaName} yet.`;
  }
  list.setAttribute('aria-label', listLabel);
  if (parties.length === 0) {
    list.append(el('p', 'empty-state', emptyText));
  } else {
    for (const party of parties) {
      list.append(renderPartyCard(state, party, areaNameOf(party.areaId), homeAreaName));
    }
  }

  const listHint = showOther
    ? el('p', 'demo-hint', `Showing parties outside your home area, ${homeAreaName}.`)
    : null;
  fragment.append(controls, actionButton('start-party', 'Start a Party', 'primary'));
  if (listHint) fragment.append(listHint);
  fragment.append(list, demoMenu);
  return fragment;
}

export function renderPartySetup(state, ui) {
  const fragment = document.createDocumentFragment();
  const heading = el('h1', null, 'Start a party');
  heading.id = 'party-setup-heading';
  fragment.append(
    heading,
    el('p', null, 'Choose where and when to meet. Times use your device time zone.'),
  );

  const form = el('form', 'party-setup');
  form.dataset.form = 'party-setup';
  form.setAttribute('aria-labelledby', heading.id);

  const nameInput = el('input');
  nameInput.type = 'text';
  nameInput.name = 'name';
  nameInput.required = true;
  nameInput.maxLength = 60;
  nameInput.autocomplete = 'off';

  const placeInput = el('input');
  placeInput.type = 'text';
  placeInput.name = 'place';
  placeInput.required = true;
  placeInput.maxLength = 80;
  placeInput.autocomplete = 'off';

  const dateInput = el('input');
  dateInput.type = 'date';
  dateInput.name = 'date';
  dateInput.required = true;

  const timeInput = el('input');
  timeInput.type = 'time';
  timeInput.name = 'time';
  timeInput.required = true;

  const otherAreaInput = el('input');
  otherAreaInput.type = 'text';
  otherAreaInput.name = 'otherArea';
  otherAreaInput.maxLength = 40;
  otherAreaInput.autocomplete = 'off';
  const otherAreaField = labelledField('setup-other-area', 'New area name', otherAreaInput);
  otherAreaField.classList.add('other-area-field');
  // Shown only while "Other…" is chosen; main.js toggles it without re-rendering the form.
  otherAreaField.hidden = true;

  form.append(
    labelledField(
      'setup-area',
      'Area',
      selectArea(state, 'setup-area', 'setup-area', { after: [[NEW_AREA, 'Other…']] }),
    ),
    otherAreaField,
    labelledField('setup-name', 'Party name', nameInput),
    labelledField('setup-place', 'Place to meet', placeInput),
    labelledField('setup-date', 'Meetup date', dateInput),
    labelledField('setup-time', 'Meetup time', timeInput),
  );

  const actions = el('div', 'form-actions');
  const submit = el('button', 'primary', 'Create party');
  submit.type = 'submit';
  actions.append(submit, actionButton('back-to-lobby', 'Back to lobby'));
  form.append(actions);

  fragment.append(form);
  return fragment;
}

export function renderPartyDetails(state, partyId, ui) {
  const fragment = document.createDocumentFragment();
  const party = state.parties.find((item) => item.id === partyId);
  const heading = el('h1', null, party ? party.name : 'Party unavailable');
  heading.tabIndex = -1;
  fragment.append(heading);

  if (!party) {
    fragment.append(
      el('p', null, 'This party is no longer available.'),
      actionButton('back-to-lobby', 'Back to lobby'),
    );
    return fragment;
  }

  const areaName = state.areas.find((area) => area.id === party.areaId)?.name ?? 'Unknown area';
  const host = state.residents.find((resident) => resident.id === party.hostId);
  const resident = state.residents.find((item) => item.id === state.currentResidentId);
  const attendee = party.attendees.find((item) => item.residentId === state.currentResidentId);
  const meetup = wallClockParts(party.startsAt);

  const details = el('dl', 'party-details');
  appendDetail(details, 'Area', areaName);
  appendDetail(details, 'Place', party.place);
  appendDetail(details, 'Date', meetup.date);
  appendDetail(details, 'Time', meetup.time);
  appendDetail(details, 'Status', statusBadge(party.status));
  appendDetail(details, 'Host', host?.name ?? (party.hostId ? 'Unknown resident' : 'No host'));
  fragment.append(details);

  if (party.status === 'Ended') {
    fragment.append(el('p', 'party-ended', 'This party has ended.'));
  } else if (attendee) {
    fragment.append(el('p', null, "You're attending this party."));
  } else {
    const eta = commuteMinutes(resident, party.areaId);
    const estimate = eta !== null
      ? `Estimate: ${eta} min commute to ${areaName}`
      : 'Estimate unavailable';
    fragment.append(el('p', 'party-estimate', estimate));

    const join = actionButton('join-party', 'Join party', 'primary');
    join.dataset.partyId = party.id;
    fragment.append(join);
  }

  if (party.status === 'Open' && attendee) {
    const controls = el('div', 'status-controls');
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', 'Your status');
    controls.append(el('p', null, 'Your status'));
    for (const value of ['In', 'On the way', 'Here']) {
      const button = actionButton('set-status', value);
      button.dataset.status = value;
      button.setAttribute('aria-pressed', String(attendee.status === value));
      if (attendee.status === value) button.classList.add('is-selected');
      controls.append(button);
    }
    fragment.append(controls, actionButton('leave-party', 'Leave party', 'danger'));
  }

  const list = el('ul', 'attendee-list');
  list.setAttribute('aria-label', 'Attendees');
  for (const item of party.attendees) {
    const name = state.residents.find((entry) => entry.id === item.residentId)?.name ?? 'Unknown resident';
    // The ETA only exists while a resident is On the way, and stays readable in text.
    const eta =
      item.status === 'On the way' && Number.isFinite(item.etaMinutes)
        ? ` — ETA ${item.etaMinutes} min`
        : '';
    const entry = el('li');
    entry.append(`${name} — `, statusBadge(item.status), eta);
    list.append(entry);
  }

  fragment.append(el('h2', null, 'Attendees'), list, actionButton('back-to-lobby', 'Back to lobby'));
  return fragment;
}
