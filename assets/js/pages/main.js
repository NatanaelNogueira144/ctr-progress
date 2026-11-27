(function () {
  const CATEGORY_TIME_TYPES = ['personalBest', 'worldRecord', 'goal'];
  const GRIND_TIME_TYPES = ['bestCourse', 'bestLap', 'bestLapInCourse', 'bestSL', 'bestPace'];
  
  const SELECTED = readStorage(STORAGE_KEY);
  
  const STATE = {
    selectedMode: SELECTED.mode ?? Mode.TimeTrial,
    selectedTrack: SELECTED.track ?? Track.CrashCove,
    selectedCategory: SELECTED.category ?? Category.AllSkips,
    selectedEngine: SELECTED.engine ?? Engine.AllEngines,
    data: readStorage(DATA_KEY),
    settings: readStorage(SETTINGS_KEY, {
      background: 'static',
      milestonesTable: {
        showPersonalBests: true,
        showGoals: true,
        showWorldRecords: true
      },
      grindTable: {
        showBestCourse: true,
        showBestLap: true,
        showBestLapInCourse: true,
        showBestSL: true,
        showBestPace: true
      }
    })
  };
  
  const DOM = {
    mode: document.getElementById('mode'),
    track: document.getElementById('track'),
    category: document.getElementById('category'),
    engine: document.getElementById('engine'),
    background: document.getElementById('background'),
    milestonesTable: document.getElementById('milestones-table'),
    grindTable: document.getElementById('grind-table'),
    extrasTable: document.getElementById('extras-table'),
    editButton: document.getElementById('edit-button'),
    saveButton: document.getElementById('save-button'),
    cancelButton: document.getElementById('cancel-button'),
    extrasButton: document.getElementById('extras-button')
  };
  
  function saveState() {
    writeStorage(STORAGE_KEY, {
      mode: STATE.selectedMode,
      track: STATE.selectedTrack,
      category: STATE.selectedCategory,
      engine: STATE.selectedEngine,
    });
  }
  
  function commit() {
    saveState();
    render();
  }
  
  function getCurrentModeData() {
    return CHARTS[STATE.selectedMode];
  }
  
  function getCurrentTrackData() {
    return getCurrentModeData()[STATE.selectedTrack];
  }
  
  function getCurrentCategoryData() {
    return getCurrentTrackData()[STATE.selectedCategory];
  }
  
  function getCurrentModes() {
    return Object.keys(CHARTS);
  }
  
  function getCurrentTracks() {
    return Object.keys(getCurrentModeData());
  }
  
  function getCurrentCategories() {
    return Object.keys(getCurrentTrackData());
  }
  
  function getCurrentEngines() {
    return Object.keys(getCurrentCategoryData());
  }
  
  function getCurrentRunTypes() {
    return getCurrentCategoryData()[STATE.selectedEngine];
  }
  
  function getCurrentMetrics() {
    return STATE.data?.[STATE.selectedMode]?.[STATE.selectedTrack]?.[STATE.selectedCategory]?.[STATE.selectedEngine];
  }
  
  function getLastGrind(grinds = []) {
    return grinds.length > 0 ? grinds[grinds.length - 1] : null;
  }
  
  function cycleSelection(key, values) {
    STATE[key] = getNextElement(values, STATE[key]);
  }

  function getAllEditables() {
    const milestonesEditables = DOM.milestonesTable.querySelectorAll('td[editable]');
    const grindEditables = DOM.grindTable.querySelectorAll('td[editable]');
    const extrasEditables = DOM.extrasTable.querySelectorAll('td[editable]');

    return [...milestonesEditables, ...grindEditables, ...extrasEditables];
  }

  function disableSelectors() {
    DOM.mode.parentElement.setAttribute('disabled', 'true');
    DOM.track.parentElement.setAttribute('disabled', 'true');
    DOM.category.parentElement.setAttribute('disabled', 'true');
    DOM.engine.parentElement.setAttribute('disabled', 'true');
  }

  function enableSelectors() {
    DOM.mode.parentElement.removeAttribute('disabled');
    DOM.track.parentElement.removeAttribute('disabled');
    DOM.category.parentElement.removeAttribute('disabled');
    DOM.engine.parentElement.removeAttribute('disabled');
  }

  function startEditMode() {
    DOM.saveButton.classList.remove('d-none');
    DOM.cancelButton.classList.remove('d-none');
    DOM.extrasButton.classList.remove('d-none');
    DOM.editButton.classList.add('d-none');

    disableSelectors();

    const editables = getAllEditables();

    const setEditables = (td) => {
      const span = td.querySelector('span');
      const inputs = td.querySelectorAll('input');
      const editDiv = td.querySelector('div');

      inputs.forEach((input, index) => {
        if (input.getAttribute('type') === 'ctrtime') {
          input.value = formatTimeMask(span.textContent.split(' + ')[index]);
          input.maxLength = input.value[0] === '-' ? 8 : 7;
        } else {
          input.value = span.textContent;
        }
      });
  
      span.style.display = 'none';
      editDiv.style.display = 'flex';
    };

    editables.forEach(setEditables);

    const extrasEditables = DOM.extrasTable.querySelectorAll('td[editable]');
    extrasEditables.forEach((td) => {
      td.parentElement.style.display = null;
      td.style.display = null;
    });

    const extrasActionsTds = DOM.extrasTable.querySelectorAll('tr td:nth-child(3)');
    extrasActionsTds.forEach((td) => {
      td.style.display = null;
    });
  }

  function saveExtraData(data = {
    mode: STATE.selectedMode,
    track: STATE.selectedTrack,
    category: STATE.selectedCategory,
    engine: STATE.selectedEngine,
    pairs
  }) {
    const { mode, track, category, engine, pairs } = data;
    const metrics = ensureMetricsRoot(STATE.data, mode, track, category, engine);

    metrics.extras = pairs;
  
    writeStorage(DATA_KEY, STATE.data);
  }

  function saveEditModeChanges() {
    DOM.saveButton.classList.add('d-none');
    DOM.cancelButton.classList.add('d-none');
    DOM.extrasButton.classList.add('d-none');
    DOM.editButton.classList.remove('d-none');

    enableSelectors();

    const milestonesEditables = DOM.milestonesTable.querySelectorAll('td[editable]');
    const grindEditables = DOM.grindTable.querySelectorAll('td[editable]');
    const extrasEditables = DOM.extrasTable.querySelectorAll('td[editable]');
    const extrasActionsTds = DOM.extrasTable.querySelectorAll('tr td:nth-child(3)');

    milestonesEditables.forEach((td) => {
      const span = td.querySelector('span');
      const inputs = td.querySelectorAll('input');
      const editDiv = td.querySelector('div');
      const type = td.getAttribute('data-type');
      const runType = td.getAttribute('data-run-type');

      const parsedTime = parseTimeInput(inputs[0].value);

      saveTime({
        mode: STATE.selectedMode,
        track: STATE.selectedTrack,
        category: STATE.selectedCategory,
        engine: STATE.selectedEngine,
        runType,
        type,
        time: parsedTime === 0 ? null : parsedTime,
      });

      span.textContent = parsedTime === 0 ? '-:--.--' : inputs[0].value;
      span.style.display = 'block';
      editDiv.style.display = 'none';
    });

    grindEditables.forEach((td) => {
      const span = td.querySelector('span');
      const inputs = td.querySelectorAll('input');
      const editDiv = td.querySelector('div');
      const type = td.getAttribute('data-type');

      const parsedTime = parseTimeInput(inputs[0].value);
      const parsedTime2 = parseTimeInput(inputs[1]?.value);

      saveTime({
        mode: STATE.selectedMode,
        track: STATE.selectedTrack,
        category: STATE.selectedCategory,
        engine: STATE.selectedEngine,
        type,
        time: type === 'bestPace' 
          ? [parsedTime === 0 ? null : parsedTime, parsedTime2 === 0 ? null : parsedTime2] 
          : (parsedTime === 0 ? null : parsedTime),
      });

      span.textContent = type === 'bestPace'
        ? (formatPace([parsedTime === 0 ? null : parsedTime, parsedTime2 === 0 ? null : parsedTime2]))
        : (parsedTime === 0 ? '-:--.--' : inputs[0].value);

      span.style.display = 'block';
      editDiv.style.display = 'none';
    });

    let pairs = [];
    extrasEditables.forEach((td, index) => {
      const span = td.querySelector('span');
      const input = td.querySelector('input');
      const editDiv = td.querySelector('div');
      const isHidden = td.style.opacity == 0.3;

      if (index % 2 === 0) {
        pairs.push({
          key: input.value,
          value: '',
          isHidden: isHidden,
        });
      } else {
        pairs[pairs.length - 1].value = input.value;
      }

      if (isHidden) {
        td.style.display = 'none';
      }

      span.textContent = input.value;
      span.style.display = 'block';
      editDiv.style.display = 'none';
    });

    saveExtraData({
      mode: STATE.selectedMode,
      track: STATE.selectedTrack,
      category: STATE.selectedCategory,
      engine: STATE.selectedEngine,
      pairs: pairs,
    });

    extrasActionsTds.forEach((td) => {
      td.style.display = 'none';
    });
  }

  function quitEditMode() {
    DOM.saveButton.classList.add('d-none');
    DOM.cancelButton.classList.add('d-none');
    DOM.extrasButton.classList.add('d-none');
    DOM.editButton.classList.remove('d-none');

    enableSelectors();

    const editables = getAllEditables();
    const extrasActionsTds = DOM.extrasTable.querySelectorAll('tr td:nth-child(3)');

    const quitEditables = (td) => {
      const span = td.querySelector('span');
      const editDiv = td.querySelector('div');

      span.style.display = 'block';
      editDiv.style.display = 'none';
    };

    editables.forEach(quitEditables);
    extrasActionsTds.forEach((td) => {
      td.style.display = 'none';
    });

    const metrics = getCurrentMetrics();
    renderExtrasTable(metrics?.extras);
  }

  function createExtrasTable(extras = []) {
    const table = document.createElement('table');
    const tbody = document.createElement('tbody');

    if (extras.length != 0) {
      extras.forEach((extra) => tbody.append(createExtraRow(extra)));
    } else {
      table.style.display = 'none';
    }

    table.append(tbody);

    return table;
  }

  function createTextInput(value) {
    const input = document.createElement('input');
    input.setAttribute('type', 'text');
    input.value = value;
  
    return input;
  }

  function createEditableCell({
    displayValue,
    inputValue,
    showEdit = false,
    textAlignment = 'center',
    textColor = 'white'
  }) {
    const td = document.createElement('td');
    const tdSpan = document.createElement('span');
    const editDiv = document.createElement('div');
    const input = createTextInput(inputValue);
  
    td.setAttribute('editable', 'true');
    td.classList = 'text-' + textAlignment;
    tdSpan.textContent = displayValue;
    tdSpan.classList = 'text-' + textColor;
    
    if (showEdit === false) {
      editDiv.style.display = 'none';
    } else {
      tdSpan.style.display = 'none';
    }

    editDiv.style.justifyContent = 'center';
  
    editDiv.append(input);
    td.append(tdSpan, editDiv);
  
    return td;
  }

  function createRowActionButton(text, className, onclick) {
    const button = document.createElement('button');
    const span = createSpan(className, text);
  
    button.onclick = onclick;
    button.appendChild(span);
  
    return button;
  }

  function createExtraRow(data = {
    key: 'Extra Data',
    value: 'Value',
    isHidden: false,
    showEdit: false,
  }) {
    const { key, value, isHidden, showEdit } = data;
    
    const tr = document.createElement('tr');
    const dataTd = createEditableCell({ 
      displayValue: key, 
      inputValue: key,
      showEdit: showEdit,
      textAlignment: 'right',
      textColor: 'orange'
    });
    const dataValueTd = createEditableCell({ 
      displayValue: value, 
      inputValue: value,
      showEdit: showEdit
    });
    const actionsTd = document.createElement('td');

    const showButton = createRowActionButton('S', 'text-white', () => {
      dataTd.style.opacity = 1;
      dataValueTd.style.opacity = 1;

      showButton.style.display = 'none';
      hideButton.style.display = 'inline';
    });

    const hideButton = createRowActionButton('H', 'text-white', () => {
      dataTd.style.opacity = 0.3;
      dataValueTd.style.opacity = 0.3;

      hideButton.style.display = 'none';
      showButton.style.display = 'inline';
    });
    
    const deleteButton = createRowActionButton('D', 'text-red', () => {
      tr.remove();
    });

    if (!isHidden) {
      showButton.style.display = 'none';
    } else {
      hideButton.style.display = 'none';
      tr.style.display = 'none';

      dataTd.style.opacity = 0.3;
      dataValueTd.style.opacity = 0.3;
    }

    if (!showEdit) {
      actionsTd.style.display = 'none';
    }

    actionsTd.style.width = '47px';
    actionsTd.append(showButton, hideButton, deleteButton);
    tr.append(dataTd, dataValueTd, actionsTd);

    return tr;
  }

  function addExtraRow() {
    const table = DOM.extrasTable.querySelector('table');
    table.style.display = null;

    table.querySelector('tbody').append(
      createExtraRow({ 
        key: 'Extra Data',
        value: 'Value',
        isHidden: false,
        showEdit: true 
      })
    );
  }
  
  function loadEvents() {
    DOM.mode.parentElement.onclick = () => {
      if (DOM.mode.parentElement.hasAttribute('disabled')) {
        return;
      }

      cycleSelection('selectedMode', getCurrentModes());
      STATE.selectedCategory = getCurrentCategories()[0];
      STATE.selectedEngine = getCurrentEngines()[0];
      commit();
    };
  
    DOM.track.parentElement.onclick = () => {
      if (DOM.track.parentElement.hasAttribute('disabled')) {
        return;
      }

      cycleSelection('selectedTrack', getCurrentTracks());
      STATE.selectedCategory = getCurrentCategories()[0];
      STATE.selectedEngine = getCurrentEngines()[0];
      commit();
    };
  
    DOM.category.parentElement.onclick = () => {
      if (DOM.category.parentElement.hasAttribute('disabled')) {
        return;
      }

      cycleSelection('selectedCategory', getCurrentCategories())
      STATE.selectedEngine = getCurrentEngines()[0];
      commit();
    };
  
    DOM.engine.parentElement.onclick = () => {
      if (DOM.engine.parentElement.hasAttribute('disabled')) {
        return;
      }

      cycleSelection('selectedEngine', getCurrentEngines());
      commit();
    };

    DOM.extrasButton.onclick = () => {
      addExtraRow();
    };

    DOM.editButton.onclick = () => {
      startEditMode();
    };

    DOM.saveButton.onclick = () => {
      saveEditModeChanges();
    };

    DOM.cancelButton.onclick = () => {
      quitEditMode();
    };
  }
  
  function renderHeader() {
    const hasTrackChanged = !DOM.track.textContent.includes(STATE.selectedTrack);

    DOM.mode.textContent = STATE.selectedMode;
    DOM.track.textContent = STATE.selectedTrack;
    DOM.category.textContent = STATE.selectedCategory;
    DOM.engine.textContent = STATE.selectedEngine;

    if (!hasTrackChanged) {
      return;
    }

    DOM.background.replaceChildren();
    
    if (STATE.settings.background === 'transparent') {
      DOM.background.classList = 'transparent-background-wrapper';
      return;
    } 

    if (STATE.settings.background === 'static') {
      const image = document.createElement('img');
      DOM.background.classList = 'background-wrapper';
  
      image.classList = 'background-image';
      image.setAttribute('src', `../assets/media/tracks/static/${STATE.selectedTrack}.png`);
      DOM.background.appendChild(image);
      return;
    } 

    if (STATE.settings.background === 'animated') {
      const video = document.createElement('video');
      video.muted = true;
      video.autoplay = true;
      video.loop = true;
      video.classList = 'background-image';

      const source = document.createElement('source');
      source.setAttribute('src', `../assets/media/tracks/animated/${STATE.selectedTrack}.mp4`);
      source.setAttribute('type', 'video/mp4');

      video.appendChild(source);
      
      DOM.background.classList = 'background-wrapper';
      DOM.background.appendChild(video);
      return;
    }
  }
  
  function ensureMetricsRoot(data, mode, track, category, engine) {
    if (!data[mode]) {
      data[mode] = {};
    }
  
    if (!data[mode][track]) {
      data[mode][track] = {};
    }
  
    if (!data[mode][track][category]) {
      data[mode][track][category] = {};
    }
  
    if (!data[mode][track][category][engine]) {
      data[mode][track][category][engine] = {
        runTypes: {},
        grinds: [],
        extras: []
      };
    }
  
    return data[mode][track][category][engine];
  }
  
  function ensureLastGrind(metrics) {
    if (!metrics.grinds.at(-1)) {
      metrics.grinds.push({
        bestCourse: null,
        bestLap: null,
        bestLapInCourse: null,
        bestSL: null,
        bestPace: null,
      });
    }
  
    return metrics.grinds.at(-1);
  }
  
  function saveTime(data = {
    mode: STATE.selectedMode,
    track: STATE.selectedTrack,
    category: STATE.selectedCategory,
    engine: STATE.selectedEngine,
    runType: null,
    type,
    time,
  }) {
    const { mode, track, category, engine, runType, type, time } = data;
    const metrics = ensureMetricsRoot(STATE.data, mode, track, category, engine);
  
    if (CATEGORY_TIME_TYPES.includes(type)) {
      if (!metrics.runTypes[runType]) {
        metrics.runTypes[runType] = {};
      }
  
      metrics.runTypes[runType][type] = time;
    }
  
    if (GRIND_TIME_TYPES.includes(type)) {
      const lastGrind = ensureLastGrind(metrics);
      lastGrind[type] = time;
    }
  
    writeStorage(DATA_KEY, STATE.data);
  }
  
  function createSpan(className, text) {
    const span = document.createElement('span');
    span.classList = className;
    span.textContent = text;
    return span;
  }
  
  function createTimeInput(value) {
    const input = document.createElement('input');
    const masked = formatTimeMask(value);
  
    input.setAttribute('type', 'ctrtime');
    input.value = masked;
    input.maxLength = masked[0] === '-' ? 8 : 7;
  
    input.onkeydown = (e) => {
      const nextMasked = formatTimeMask(e.target.value);
      input.value = nextMasked;
      input.maxLength = nextMasked[0] === '-' ? 8 : 7;
    };
  
    return input;
  }
  
  function createEditableTimeCell({
    displayValue,
    inputValues,
    type,
    runType,
    isGoalAchieved = false,
  }) {
    const td = document.createElement('td');
    const tdSpan = document.createElement('span');
    const editDiv = document.createElement('div');
    const inputs = inputValues.map(createTimeInput);
  
    td.setAttribute('editable', 'true');
    td.setAttribute('data-type', type);
    td.setAttribute('data-run-type', runType);
    td.classList = 'text-center';
    tdSpan.textContent = displayValue;
  
    if (isGoalAchieved) {
      tdSpan.classList = 'text-green';
    }
  
    editDiv.style.display = 'none';
    editDiv.style.justifyContent = 'center';
  
    editDiv.append(...inputs);
    td.append(tdSpan, editDiv);
  
    return td;
  }
  
  function renderGrindTable(mode, grind) {
    if (
      !STATE.settings.grindTable || 
      (
        mode === Mode.RelicRace &&
        !STATE.settings.grindTable.showBestCourse
      ) || 
      (
        !STATE.settings.grindTable.showBestCourse &&
        !STATE.settings.grindTable.showBestLap &&
        !STATE.settings.grindTable.showBestLapInCourse &&
        !STATE.settings.grindTable.showBestSL &&
        !STATE.settings.grindTable.showBestPace
      )
    ) {
      return;
    }
  
    function createGrindRow(title, type, time) {
      const formattedTime = type === 'bestPace'
        ? formatPace(time)
        : formatOptionalTime(time);
  
      const tr = document.createElement('tr');
      const titleTd = document.createElement('td');
      const timeTd = createEditableTimeCell({
        displayValue: formattedTime,
        inputValues: type === 'bestPace'
          ? formattedTime.split(' + ')
          : [formattedTime],
        type: type,
        runType: 'grind',
      });
  
      titleTd.classList = 'text-right';
      titleTd.appendChild(createSpan('text-orange', title));
      tr.append(titleTd, timeTd);
  
      return tr;
    }
  
    function createGrindTable() {
      const table = document.createElement('table');
      const thead = document.createElement('thead');
      const headersTr = document.createElement('tr');
      const grindResultsTh = document.createElement('th');
      const grindResultsThSpan = document.createElement('span');
      const timeTh = document.createElement('th');
      const timeThSpan = document.createElement('span');
      const tbody = document.createElement('tbody');
  
      grindResultsTh.classList = 'text-right';
      grindResultsThSpan.classList = 'text-orange';
      grindResultsThSpan.textContent = 'Grind Results';
      timeThSpan.classList = 'text-orange';
      timeThSpan.textContent = 'Time';
  
      if (STATE.settings.grindTable.showBestCourse) {
        tbody.appendChild(
          createGrindRow('Best Course', 'bestCourse', grind?.bestCourse)
        );
      }
  
      if (mode === Mode.TimeTrial) {
        if (STATE.settings.grindTable.showBestLap) {
          tbody.appendChild(
            createGrindRow('Best Lap', 'bestLap', grind?.bestLap)
          );
        }
  
        if (STATE.settings.grindTable.showBestLapInCourse) {
          tbody.appendChild(
            createGrindRow('Best in Course', 'bestLapInCourse', grind?.bestLapInCourse)
          );
        }
  
        if (STATE.settings.grindTable.showBestSL) {
          tbody.appendChild(
            createGrindRow('Best SL', 'bestSL', grind?.bestSL)
          );
        }
  
        if (STATE.settings.grindTable.showBestPace) {
          tbody.appendChild(
            createGrindRow('Best Pace', 'bestPace', grind?.bestPace)
          );
        }
      }
  
      grindResultsTh.appendChild(grindResultsThSpan);
      timeTh.appendChild(timeThSpan);
      headersTr.append(grindResultsTh, timeTh);
      thead.appendChild(headersTr);
      table.append(thead, tbody);
  
      return table;
    }
  
    DOM.grindTable.replaceChildren();
    DOM.grindTable.appendChild(createGrindTable());
  }
  
  function createRunTypeHeaderCell(title) {
    const th = document.createElement('th');
    th.appendChild(createSpan('text-orange', title));
    return th;
  }
  
  function createTypeCell(title) {
    const td = document.createElement('td');
    td.classList = 'text-right';
    td.appendChild(createSpan('text-orange', title));
    return td;
  }
  
  function createRunTypeTimeCell(runType, type, time, isGoalAchieved = false) {
    const formattedTime = formatOptionalTime(time);
  
    return createEditableTimeCell({
      displayValue: formattedTime,
      inputValues: [formattedTime],
      isGoalAchieved: type === 'goal' && isGoalAchieved,
      type: type,
      runType: runType
    });
  }
  
  function renderMilestonesTable(runTypes) {
    if (
      !STATE.settings.milestonesTable || 
      (
        !STATE.settings.milestonesTable.showPersonalBests &&
        !STATE.settings.milestonesTable.showGoals &&
        !STATE.settings.milestonesTable.showWorldRecords
      )
    ) {
      return;
    }
  
    function createMilestonesTable() {
      const table = document.createElement('table');
      const thead = document.createElement('thead');
      const tbody = document.createElement('tbody');
      const pbsTr = document.createElement('tr');
      const goalsTr = document.createElement('tr');
      const wrsTr = document.createElement('tr');
  
      const headerCells = [document.createElement('th')];
  
      const pbCells = [createTypeCell('PB')];
      const wrCells = [createTypeCell('WR')];
      const goalCells = [createTypeCell('Goal')];
  
      getCurrentRunTypes().forEach((runType) => {
        const data = runTypes?.[runType];
        const pbTime = data?.personalBest;
        const wrTime = data?.worldRecord;
        const goalTime = data?.goal;
        const isGoalAchieved = Boolean(pbTime && goalTime && pbTime < goalTime);
  
        headerCells.push(createRunTypeHeaderCell(runType));
        pbCells.push(createRunTypeTimeCell(runType, 'personalBest', pbTime));
        wrCells.push(createRunTypeTimeCell(runType, 'worldRecord', wrTime));
        goalCells.push(createRunTypeTimeCell(runType, 'goal', goalTime, isGoalAchieved));
      });
  
      thead.append(...headerCells);
      if (STATE.settings.milestonesTable.showPersonalBests) {
        pbsTr.append(...pbCells);
        tbody.appendChild(pbsTr);
      }
  
      if (STATE.settings.milestonesTable.showGoals) {
        goalsTr.append(...goalCells);
        tbody.appendChild(goalsTr);
      }
  
      if (STATE.settings.milestonesTable.showWorldRecords) {
        wrsTr.append(...wrCells);
        tbody.appendChild(wrsTr);
      }
  
      table.append(thead, tbody);
      return table;
    }
  
    DOM.milestonesTable.replaceChildren();
    DOM.milestonesTable.appendChild(createMilestonesTable());
  }

  function renderExtrasTable(extras) {
    DOM.extrasTable.replaceChildren();
    DOM.extrasTable.appendChild(createExtrasTable(extras));
  }
  
  function render() {
    const metrics = getCurrentMetrics();
    const grind = metrics ? getLastGrind(metrics.grinds) : null;
  
    renderHeader();
    renderMilestonesTable(metrics?.runTypes);
    renderGrindTable(STATE.selectedMode, grind);
    renderExtrasTable(metrics?.extras);
  }
  
  function loadData() {
    loadEvents();
    render();
  }
  
  loadData();
})();