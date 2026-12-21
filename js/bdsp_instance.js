/**
 * BDSP Instance Detail Page
 * Reads ?instance=realistic_10_1 from URL and displays full details.
 */

(function () {
  'use strict';

  function getInstanceName() {
    var params = new URLSearchParams(window.location.search);
    return params.get('instance');
  }

  function findInstance(name) {
    var data = window.BDSP_INSTANCES || [];
    for (var i = 0; i < data.length; i++) {
      if (data[i].name === name) return data[i];
    }
    return null;
  }

  function getInstanceIndex(name) {
    var data = window.BDSP_INSTANCES || [];
    for (var i = 0; i < data.length; i++) {
      if (data[i].name === name) return i;
    }
    return -1;
  }

  function formatNum(val, decimals) {
    if (val == null) return '\u2014';
    if (decimals !== undefined) return val.toFixed(decimals);
    if (Number.isInteger(val)) return val.toLocaleString('en-US');
    return val.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }

  function escapeHtml(str) {
    if (str == null) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  function render() {
    var container = document.getElementById('instance-content');
    var name = getInstanceName();

    if (!name) {
      container.innerHTML = '<p>No instance specified. <a href="bdsp_collection.html">Return to collection</a>.</p>';
      return;
    }

    var inst = findInstance(name);
    if (!inst) {
      container.innerHTML = '<p>Instance "' + escapeHtml(name) + '" not found. <a href="bdsp_collection.html">Return to collection</a>.</p>';
      return;
    }

    document.getElementById('page-title').textContent = inst.name + ' - BDSP Instance Details';

    var html = '';

    // Header
    var badgeClass = inst.status === 'optimal' ? 'badge-optimal' : 'badge-open';
    html += '<div class="instance-header">';
    html += '  <h1>' + escapeHtml(inst.name) + '</h1>';
    html += '  <span class="status-badge ' + badgeClass + '">' + escapeHtml(inst.status) + '</span>';
    html += '</div>';

    // Summary cards
    html += '<div class="summary-grid">';
    html += summaryCard('Source', escapeHtml(inst.source || 'unknown'));
    html += summaryCard('Size', inst.size);
    html += summaryCard('Tours', inst.tours);
    html += summaryCard('Legs', inst.legs);
    html += summaryCard('Stations', inst.stations);
    html += summaryCard('BKS', formatNum(inst.bks), inst.status === 'optimal');
    html += summaryCard('Lower Bound', inst.lower_bound != null
      ? formatNum(inst.lower_bound) + (inst.lower_bound_method
        ? ' <span class="lb-method">(' + escapeHtml(inst.lower_bound_method) + ')</span>' : '')
      : '\u2014');
    html += summaryCard('Gap (%)', inst.gap_pct == null ? '\u2014'
      : (inst.gap_pct === 0 && inst.status !== 'optimal') ? '&lt;0.01'
        : formatNum(inst.gap_pct, 2), inst.status === 'optimal');
    html += summaryCard('Best Algorithm', escapeHtml(inst.best_algorithm || '\u2014') + (inst.bks_source === 'community' ? ' (community)' : ''));
    html += '</div>';
    if (inst.bks == null) {
      html += '<p class="community-note">No verified solution is known yet for this instance. ' +
        'The first feasible solution <a href="bdsp_validate.html?instance=' +
        encodeURIComponent(inst.name) + '">validated and submitted</a> becomes its BKS.</p>';
    }
    var archived = inst.solution_breakdown && inst.solution_breakdown.total_objective;
    if (inst.bks != null && archived && archived !== inst.bks) {
      html += '<p class="community-note">This BKS is a value reported by the experiments; the solution ' +
        'that reached it was not archived. The best solution available for download costs ' +
        formatNum(archived) + '.</p>';
    }
    if (inst.bks_source === 'community') {
      html += '<p class="community-note">Best known solution submitted by <strong>' +
        escapeHtml(inst.submitted_by || inst.best_algorithm || 'a contributor') + '</strong>' +
        (inst.submitted_at ? ' on ' + escapeHtml(inst.submitted_at) : '') +
        ' via the <a href="https://github.com/TomManMaz/tommanmaz.github.io/tree/main/submissions">solution submission workflow</a>.</p>';
    }

    // Algorithm comparison
    html += '<h2>Algorithm Comparison</h2>';
    html += renderAlgorithmTable(inst);

    // Solution breakdown (realistic instances with BKS solutions)
    if (inst.solution_breakdown) {
      html += '<h2>Solution Breakdown</h2>';
      html += renderSolutionBreakdown(inst.solution_breakdown);
    }

    // Features section
    html += '<details class="features-details">';
    html += '<summary><h2>Instance Features</h2></summary>';
    html += renderFeatures(inst.features || {});
    html += '</details>';

    // Downloads — split visually into Files and Tools
    html += '<h2>Downloads</h2>';

    html += '<div class="download-section">';
    html += '<div class="download-section-label">Files</div>';
    html += '<div class="download-links">';
    html += '<a class="download-btn" href="downloads/instances/' + encodeURIComponent(inst.name) + '.json" download>Instance JSON</a>';
    if (inst.solution_breakdown) {
      html += '<a class="download-btn" href="sols/' + encodeURIComponent(inst.name) + '.csv" download>Best Solution (CSV)</a>';
    }
    html += '<a class="download-btn" href="https://github.com/TomManMaz/tommanmaz.github.io/releases/download/collection-v1/collection.tar.gz">Full Archive</a>';
    html += '<a class="download-btn" href="docs/bdsp_problem_formulation.pdf">Problem Formulation (PDF)</a>';
    html += '</div>';
    html += '</div>';

    html += '<div class="download-section">';
    html += '<div class="download-section-label">Tools</div>';
    html += '<div class="download-links">';
    html += '<a class="download-btn" href="https://github.com/TomManMaz/bdsp-validator">Validator (GitHub)</a>';
    html += '<a class="download-btn" href="bdsp_validate.html?instance=' + encodeURIComponent(inst.name) + '">Validate online</a>';
    html += '</div>';
    html += '</div>';

    // Nav between instances
    html += renderInstanceNav(inst.name);

    container.innerHTML = html;

    if (window.MathJax && window.MathJax.typesetPromise) {
      window.MathJax.typesetPromise([container]).catch(function () {});
    }
  }

  // ---------------------------------------------------------------------------
  // Summary card
  // ---------------------------------------------------------------------------

  function summaryCard(label, value, isOptimal) {
    var cls = isOptimal ? ' optimal' : '';
    return '<div class="summary-card">' +
      '<div class="label">' + label + '</div>' +
      '<div class="value' + cls + '">' + value + '</div>' +
      '</div>';
  }

  // ---------------------------------------------------------------------------
  // Algorithm table
  // ---------------------------------------------------------------------------

  function renderAlgorithmTable(inst) {
    var bks = inst.bks;
    var html = '';

    // New algorithms (from JAIR experiments)
    var algoKeys = Object.keys(inst.algorithms || {}).sort();
    if (algoKeys.length > 0) {
      html += '<div class="table-scroll">';
      html += '<table class="algo-table">';
      html += '<caption>LNS Variants (JAIR 2026)</caption>';
      html += '<thead><tr>';
      html += '<th>Algorithm</th><th>Best</th><th>Mean</th><th>Std</th><th>Median</th><th>Worst</th><th>Runs</th><th>Best Time (s)</th><th>Gap to BKS (%)</th>';
      html += '</tr></thead><tbody>';
      algoKeys.forEach(function (key) {
        var a = inst.algorithms[key];
        var isBest = bks != null && a.best_value === bks;
        var rowClass = isBest ? ' class="best-row"' : '';
        var gap = bks != null && bks > 0 ? ((a.best_value - bks) / bks * 100) : null;
        html += '<tr' + rowClass + '>';
        html += '<td>' + escapeHtml(key) + '</td>';
        html += '<td>' + formatNum(a.best_value) + '</td>';
        html += '<td>' + formatNum(a.mean_value) + '</td>';
        html += '<td>' + formatNum(a.std_value, 2) + '</td>';
        html += '<td>' + formatNum(a.median_value) + '</td>';
        html += '<td>' + formatNum(a.worst_value) + '</td>';
        html += '<td>' + a.runs + '</td>';
        html += '<td>' + (a.best_time != null ? formatNum(a.best_time, 2) : '\u2014') + '</td>';
        html += '<td>' + (gap != null ? formatNum(gap, 2) : '\u2014') + '</td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
    }

    // Old algorithms (BKS tables + PATAT)
    var oldAlgos = inst.old_algorithms || {};
    var oldKeys = Object.keys(oldAlgos);
    if (oldKeys.length > 0 && inst.old_algorithms_comparable === false) {
      // Synthetic: PATAT 2024 means, computed on a different realization.
      html += '<div class="table-scroll">';
      html += '<table class="algo-table">';
      html += '<caption>PATAT 2024 Results (not comparable, see note)</caption>';
      html += '<thead><tr><th>Algorithm</th><th>Mean of runs</th></tr></thead><tbody>';
      oldKeys.forEach(function (key) {
        html += '<tr><td>' + escapeHtml(key) + '</td><td>' + formatNum(oldAlgos[key]) + '</td></tr>';
      });
      html += '</tbody></table></div>';
      html += '<p class="algo-note">These are the mean costs over several runs reported in the ' +
        'PATAT 2024 paper. They were computed on a different random realization of this ' +
        'instance (same generator settings and name, different legs), so they are neither ' +
        'a solution nor a reference value for the instance published here.</p>';
    } else if (oldKeys.length > 0) {
      var oldLabel = inst.source === 'realistic' ? 'Previous Algorithms' : 'PATAT 2024 Results';
      html += '<div class="table-scroll">';
      html += '<table class="algo-table">';
      html += '<caption>' + oldLabel + '</caption>';
      html += '<thead><tr>';
      html += '<th>Algorithm</th><th>Best</th><th>Gap to BKS (%)</th>';
      html += '</tr></thead><tbody>';
      oldKeys.forEach(function (key) {
        var val = oldAlgos[key];
        var isBest = bks != null && val === bks;
        var rowClass = isBest ? ' class="best-row"' : '';
        var gap = bks != null && bks > 0 ? ((val - bks) / bks * 100) : null;
        html += '<tr' + rowClass + '>';
        html += '<td>' + escapeHtml(key) + '</td>';
        html += '<td>' + formatNum(val) + '</td>';
        html += '<td>' + (gap != null ? formatNum(gap, 2) : '\u2014') + '</td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
    }

    if (!html) {
      html = '<p>No algorithm results available for this instance.</p>';
    }
    return html;
  }

  // ---------------------------------------------------------------------------
  // Solution breakdown
  // ---------------------------------------------------------------------------

  function renderSolutionBreakdown(breakdown) {
    var html = '';

    // Summary
    html += '<div class="breakdown-summary">';
    html += '<span><strong>Employees:</strong> ' + breakdown.num_employees + '</span>';
    html += '<span><strong>Total objective:</strong> ' + formatNum(breakdown.total_objective) + '</span>';
    var feasClass = breakdown.feasible ? 'badge-optimal' : 'badge-open';
    var feasText = breakdown.feasible ? 'Feasible' : 'Infeasible';
    html += '<span class="status-badge ' + feasClass + '">' + feasText + '</span>';
    html += '</div>';

    // Objective formula
    html += '<div class="obj-formula">';
    html += '\\( \\mathrm{Obj}_e = 2 \\cdot W\' + T + \\mathrm{ride} + 30 \\cdot \\mathrm{changes} + 180 \\cdot \\mathrm{splits} \\)';
    html += '<span class="formula-note">where \\( W\' = \\max(\\text{work\\_time}, 390) \\)</span>';
    html += '</div>';

    // Table
    html += '<div class="table-scroll">';
    html += '<table class="algo-table breakdown-table">';
    html += '<thead><tr>';
    html += '<th>Employee</th><th>Obj</th><th>W\u2032</th><th>T</th><th>Ride</th><th>Changes</th><th>Splits</th><th>Drive</th><th>Legs</th><th>Feasible</th>';
    html += '</tr></thead><tbody>';

    var emps = breakdown.employees || [];
    for (var i = 0; i < emps.length; i++) {
      var e = emps[i];
      var rowClass = e.feasible ? '' : ' class="infeasible-row"';
      html += '<tr' + rowClass + '>';
      html += '<td>' + escapeHtml(e.employee) + '</td>';
      html += '<td>' + formatNum(e.objective) + '</td>';
      html += '<td>' + formatNum(e.work_time_paid) + '</td>';
      html += '<td>' + formatNum(e.total_time) + '</td>';
      html += '<td>' + formatNum(e.ride) + '</td>';
      html += '<td>' + e.vehicle_changes + '</td>';
      html += '<td>' + e.split_shifts + '</td>';
      html += '<td>' + formatNum(e.drive_time) + '</td>';
      html += '<td>' + e.num_legs + '</td>';
      var fIcon = e.feasible ? '\u2713' : '\u2717';
      html += '<td class="' + (e.feasible ? 'feasible-icon' : 'infeasible-icon') + '">' + fIcon + '</td>';
      html += '</tr>';
    }

    html += '</tbody></table></div>';
    return html;
  }

  // ---------------------------------------------------------------------------
  // Features
  // ---------------------------------------------------------------------------

  var FEATURE_GROUPS = [
    {
      title: 'Counts',
      keys: ['n_tours', 'n_legs', 'n_position_used']
    },
    {
      title: 'Drive Time Statistics',
      keys: ['drive_min', 'drive_max', 'drive_mean', 'drive_median', 'drive_std', 'drive_first_quantile', 'drive_third_quartile']
    },
    {
      title: 'Inter-leg Gap Statistics',
      keys: ['diff_min', 'diff_max', 'diff_mean', 'diff_median', 'diff_std', 'diff_first_quantile', 'diff_third_quartile']
    },
    {
      title: 'Structure',
      keys: ['max_active_buses', 'average_distance']
    },
    {
      title: 'Leg Size Categories (proportions)',
      keys: ['huge', 'large', 'medium', 'small', 'tiny']
    },
    {
      title: 'Legs per Tour',
      keys: ['num_legs_per_tour_max', 'num_legs_per_tour_min', 'num_legs_per_tour_mean', 'num_legs_per_tour_median', 'num_legs_per_tour_std', 'num_legs_per_tour_q1', 'num_legs_per_tour_q3']
    },
    {
      title: 'Total Time per Tour',
      keys: ['total_time_per_tour_max', 'total_time_per_tour_min', 'total_time_per_tour_mean', 'total_time_per_tour_median', 'total_time_per_tour_std', 'total_time_per_tour_q1', 'total_time_per_tour_q3']
    },
    {
      title: 'Breaks per Tour',
      keys: ['number_breaks_per_tour_max', 'number_breaks_per_tour_min', 'number_breaks_per_tour_mean', 'number_breaks_per_tour_median', 'number_breaks_per_tour_std', 'number_breaks_per_tour_q1', 'number_breaks_per_tour_q3']
    },
    {
      title: 'Proper Breaks per Tour (\u226515 min)',
      keys: ['number_proper_breaks_per_tour_max', 'number_proper_breaks_per_tour_min', 'number_proper_breaks_per_tour_mean', 'number_proper_breaks_per_tour_median', 'number_proper_breaks_per_tour_std', 'number_proper_breaks_per_tour_q1', 'number_proper_breaks_per_tour_q3']
    },
    {
      title: 'Proportion of Large Legs per Tour (>120 min)',
      keys: ['proportion_large_legs_per_tour_max', 'proportion_large_legs_per_tour_min', 'proportion_large_legs_per_tour_mean', 'proportion_large_legs_per_tour_median', 'proportion_large_legs_per_tour_std', 'proportion_large_legs_per_tour_q1', 'proportion_large_legs_per_tour_q3']
    }
  ];

  function prettyFeatureName(key) {
    // Strip group prefix for per-tour stats to show just the stat name
    var shortNames = {
      'n_tours': 'Tours', 'n_legs': 'Legs', 'n_position_used': 'Positions used',
      'max_active_buses': 'Max active buses', 'average_distance': 'Avg distance'
    };
    if (shortNames[key]) return shortNames[key];

    // For per-tour stats, show just the suffix
    var suffixes = ['_max', '_min', '_mean', '_median', '_std', '_q1', '_q3'];
    for (var i = 0; i < suffixes.length; i++) {
      if (key.endsWith(suffixes[i])) {
        return suffixes[i].replace('_', '').toUpperCase();
      }
    }

    return key.replace(/_/g, ' ');
  }

  function formatFeatureValue(val) {
    if (val == null) return '\u2014';
    if (Number.isInteger(val)) return val.toString();
    return val.toFixed(4);
  }

  function renderFeatures(features) {
    if (!features || Object.keys(features).length === 0) {
      return '<p>No features available.</p>';
    }

    var html = '';
    FEATURE_GROUPS.forEach(function (group) {
      html += '<div class="features-group">';
      html += '<h4>' + group.title + '</h4>';
      html += '<div class="features-grid">';
      group.keys.forEach(function (key) {
        if (features[key] !== undefined) {
          html += '<div class="feature-item">';
          html += '<span class="fname">' + prettyFeatureName(key) + '</span>';
          html += '<span class="fval">' + formatFeatureValue(features[key]) + '</span>';
          html += '</div>';
        }
      });
      html += '</div></div>';
    });
    return html;
  }

  // ---------------------------------------------------------------------------
  // Instance navigation (prev/next)
  // ---------------------------------------------------------------------------

  function renderInstanceNav(name) {
    var data = window.BDSP_INSTANCES || [];
    var idx = getInstanceIndex(name);
    var html = '<div class="instance-nav">';

    if (idx > 0) {
      html += '<a href="bdsp_instance.html?instance=' + encodeURIComponent(data[idx - 1].name) + '">&larr; ' + escapeHtml(data[idx - 1].name) + '</a>';
    } else {
      html += '<span></span>';
    }

    if (idx < data.length - 1) {
      html += '<a href="bdsp_instance.html?instance=' + encodeURIComponent(data[idx + 1].name) + '">' + escapeHtml(data[idx + 1].name) + ' &rarr;</a>';
    } else {
      html += '<span></span>';
    }

    html += '</div>';
    return html;
  }

  // ---------------------------------------------------------------------------
  // Init
  // ---------------------------------------------------------------------------

  document.addEventListener('DOMContentLoaded', render);

})();
