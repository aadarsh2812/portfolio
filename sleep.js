(() => {
  const panel = document.querySelector('#project-lab [data-pl-panel="sleep"]');
  if (!panel) return;

  const stages = ['Wake', 'N1', 'N2', 'N3', 'REM'];
  // Pooled held-out counts from the consolidated report, checked against test_metrics.json.
  // Rows are reference labels and columns are model predictions.
  const datasets = {
    isruc: {
      name: 'ISRUC-Sleep',
      folds: 10,
      note: 'CNN results cover 3 of 10 unseen folds (80.00% accuracy, 76.14% macro-F1). The CNN evaluations over all subjects include training and validation data. SNN v3 with HMM completed 10 folds (70.10% accuracy, 67.57% macro-F1).',
      matrices: {
        GRU: [[1357,152,134,4,26],[339,302,301,2,272],[263,123,1818,218,194],[14,0,238,1756,8],[33,124,181,5,714]],
        Transformer: [[1288,283,90,5,7],[208,560,277,3,168],[78,195,1867,348,128],[5,1,206,1794,10],[6,137,219,7,688]]
      }
    },
    sleepedf: {
      name: 'Sleep-EDF-39',
      folds: 20,
      note: 'These GRU and Transformer runs limit wake to 30 minutes before and after scored sleep and use class-balanced training. SNN v3 with HMM completed 20 folds on a different test pool (75.96% accuracy, 69.37% macro-F1). The Sleep-EDF CNN queue has no completed result in the report.',
      matrices: {
        GRU: [[6344,759,313,66,803],[291,934,640,11,928],[702,561,14663,766,1111],[156,2,476,5073,0],[323,678,1127,5,5587]],
        Transformer: [[6626,726,245,94,594],[333,1083,571,19,798],[630,688,14317,1023,1145],[216,44,339,5100,8],[362,663,1067,9,5619]]
      }
    }
  };

  const studies = {
    signal: ['EEG and annotations', 'A single EEG channel is split into 30-second epochs. Reference annotations map each scored epoch to Wake, N1, N2, N3 or REM, with legacy stages S3 and S4 merged as N3. The explorer below shows pooled classification errors. Individual recordings are omitted.'],
    data: ['Dataset preprocessing', 'The GRU and Transformer loader reads ISRUC-Sleep at 200 Hz and Sleep-EDF-39 at 100 Hz. It aligns epochs to annotations, excludes unscored or invalid epochs and extracts time-domain features. CAP is a research dataset without a verified run in this comparison.'],
    models: ['Model comparison', 'CNNs learn local patterns, GRUs use recurrent state, Transformers use attention, and SNNs represent activity with spikes. The detailed comparison uses the GRU and Transformer runs that have complete matrices under matching dataset settings.'],
    eval: ['Evaluation', 'Accuracy counts correct predictions. Macro-F1 gives each stage equal weight. Cohen’s kappa adjusts agreement for chance. Select a model to inspect its errors and switch to percentages to compare stages with different counts.'],
    hardware: ['Hardware considerations', 'The project studies time-domain EEG features for hardware-friendly inference. Mapping a classifier to an ASIC would require measured precision, memory use, compute cost and latency. The evaluation below reports classification results.']
  };

  function element(tag, content, parent) {
    const node = document.createElement(tag);
    if (content) node.textContent = content;
    if (parent) parent.append(node);
    return node;
  }

  const intro = panel.querySelector(':scope > p');
  intro.textContent = 'Explore how labeled EEG epochs are classified and compare cross-validation results by model and dataset.';
  const study = panel.querySelector('#pl-study');
  const studyButtons = [...panel.querySelectorAll('[data-study]')];
  for (const button of studyButtons) {
    button.onclick = () => {
      const [title, description] = studies[button.dataset.study];
      for (const tab of studyButtons) tab.setAttribute('aria-pressed', String(tab === button));
      study.replaceChildren(element('strong', title), element('p', description));
    };
  }
  studyButtons[0].click();

  const explorer = element('section', '', panel);
  const title = element('h4', 'Cross-validation results', explorer);
  title.id = 'pl-sleep-title';
  title.style.color = 'inherit';
  title.style.font = '1.3rem Georgia, serif';
  explorer.setAttribute('aria-labelledby', title.id);
  const controls = element('div', '', explorer);
  controls.className = 'pl-row';

  function select(label, options) {
    const group = element('label', label + ' ', controls);
    const input = element('select', '', group);
    for (const [value, label] of options) element('option', label, input).value = value;
    input.addEventListener('change', render);
    return input;
  }

  const dataset = select('Dataset', Object.entries(datasets).map(([key, value]) => [key, value.name]));
  const model = select('Matrix model', [['GRU', 'GRU'], ['Transformer', 'Transformer']]);
  const units = select('Matrix values', [['count', 'Epoch counts'], ['percent', '% of reference stage']]);
  const status = element('p', '', explorer);
  status.className = 'pl-note';
  status.setAttribute('role', 'status');
  const output = element('div', '', explorer);
  const number = new Intl.NumberFormat('en-US');
  const percent = (fraction) => (fraction * 100).toFixed(2) + '%';
  const sum = (values) => values.reduce((total, value) => total + value, 0);

  function scores(matrix) {
    const rows = matrix.map(sum);
    const columns = stages.map((_, i) => sum(matrix.map(row => row[i])));
    const diagonal = matrix.map((row, i) => row[i]);
    const epochs = sum(rows);
    const accuracy = sum(diagonal) / epochs;
    const chance = sum(rows.map((count, i) => count * columns[i])) / epochs ** 2;
    const perStage = diagonal.map((hits, i) => ({
      precision: hits / columns[i],
      recall: hits / rows[i],
      f1: 2 * hits / (rows[i] + columns[i]),
      count: rows[i]
    }));
    return {epochs, accuracy, kappa: (accuracy - chance) / (1 - chance),
      macroF1: sum(perStage.map(stage => stage.f1)) / stages.length, perStage};
  }

  function table(caption, columns, rows) {
    const wrapper = element('div', '', output);
    wrapper.style.overflowX = 'auto';
    wrapper.tabIndex = 0;
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('aria-label', caption);
    const grid = element('table', '', wrapper);
    const heading = element('caption', caption, grid);
    heading.style.cssText = 'caption-side:top;color:inherit;font-weight:700;padding-bottom:.25rem';
    const header = element('tr', '', element('thead', '', grid));
    for (const label of columns) element('th', label, header).scope = 'col';
    const body = element('tbody', '', grid);
    for (const [label, ...values] of rows) {
      const row = element('tr', '', body);
      element('th', label, row).scope = 'row';
      for (const value of values) element('td', value, row);
    }
    return grid;
  }

  function render() {
    const selected = datasets[dataset.value];
    const matrix = selected.matrices[model.value];
    const result = scores(matrix);
    status.textContent = selected.name + ' · ' + selected.folds + ' of ' + selected.folds +
      ' folds complete · ' + number.format(result.epochs) + ' held-out epochs per model · ' + model.value +
      ' matrix in ' + (units.value === 'count' ? 'epoch counts' : 'row percentages');
    output.replaceChildren();

    table('Pooled test scores', ['Model', 'Accuracy', 'Macro-F1', 'Cohen’s kappa'],
      Object.entries(selected.matrices).map(([name, counts]) => {
        const overall = scores(counts);
        return [name, percent(overall.accuracy), percent(overall.macroF1), overall.kappa.toFixed(4)];
      }));

    const grid = table(model.value + ' confusion matrix', ['Reference ↓ / Predicted →', ...stages],
      matrix.map((row, i) => [stages[i], ...row.map(count => units.value === 'count'
        ? number.format(count) : percent(count / result.perStage[i].count))]));
    for (const [i, row] of Array.from(grid.tBodies[0].rows).entries()) {
      for (const [j, cell] of Array.from(row.cells).slice(1).entries()) {
        const weight = matrix[i][j] / result.perStage[i].count;
        cell.style.backgroundColor = 'rgba(239, 188, 103, ' + (weight * 0.26) + ')';
        if (i === j) cell.style.fontWeight = '700';
      }
    }

    table(model.value + ' per-stage scores', ['Stage', 'Precision', 'Recall', 'F1', 'Epochs'],
      result.perStage.map((stage, i) => [stages[i], percent(stage.precision), percent(stage.recall),
        percent(stage.f1), number.format(stage.count)]));

    const context = element('details', '', output);
    context.className = 'pl-box';
    element('summary', 'Other experiments and limitations', context);
    element('p', selected.note, context);
    element('p', 'Results are pooled across test folds within each selected run. Dataset preprocessing, fold coverage and test populations vary across experiments and affect how the scores can be compared.', context);
  }

  render();
})();
