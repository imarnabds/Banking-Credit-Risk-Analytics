/**
 * Reusable Searchable, Sortable, Paginated Analytical Table with Totals row & CSV export.
 */

import { buildCsvContent, fmtInt } from '../data/metricsEngine.js';
import { debounce, downloadTextFile, escapeHtml } from '../utils/dom.js';

export function createAnalyticalTable(container, initialConfig) {
  let config = {
    title: '',
    subtitle: '',
    rows: [],
    columns: [],
    totalRow: null,
    pageSize: 10,
    searchPlaceholder: 'Search rows...',
    filterContextSummary: '',
    exportFilename: 'analytical_table.csv',
    onRowClick: null,
    defaultSortKey: null,
    defaultSortDir: 'desc',
    compactHeader: false,
    ...initialConfig,
  };

  let searchQuery = '';
  let sortKey = config.defaultSortKey;
  let sortDir = config.defaultSortDir;
  let page = 1;
  let pageSize = config.pageSize;

  function getComparableValue(row, col) {
    if (col.sortValue) return col.sortValue(row);
    const val = col.get ? col.get(row) : row[col.key];
    return val;
  }

  function render() {
    const {
      title,
      subtitle,
      rows,
      columns,
      totalRow,
      searchPlaceholder,
      filterContextSummary,
      exportFilename,
      onRowClick,
      compactHeader,
    } = config;

    const q = searchQuery.trim().toLowerCase();
    const filteredRows = q
      ? rows.filter((r) =>
          columns.some((c) => {
            const raw = c.searchValue ? c.searchValue(r) : c.get ? c.get(r) : r[c.key];
            return raw !== null && raw !== undefined && String(raw).toLowerCase().includes(q);
          }),
        )
      : rows;

    const sortedRows = [...filteredRows];
    if (sortKey) {
      const sortCol = columns.find((c) => c.key === sortKey);
      if (sortCol) {
        sortedRows.sort((a, b) => {
          const va = getComparableValue(a, sortCol);
          const vb = getComparableValue(b, sortCol);
          let cmp = 0;
          if (typeof va === 'number' && typeof vb === 'number') {
            cmp = va - vb;
          } else {
            cmp = String(va ?? '').localeCompare(String(vb ?? ''), undefined, { numeric: true });
          }
          return sortDir === 'asc' ? cmp : -cmp;
        });
      }
    }

    const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
    if (page > totalPages) page = totalPages;
    const startIdx = (page - 1) * pageSize;
    const pageRows = sortedRows.slice(startIdx, startIdx + pageSize);

    container.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
          ${
            !compactHeader && (title || subtitle)
              ? `<div>${title ? `<h4 class="card-title">${escapeHtml(title)}</h4>` : ''}${subtitle ? `<p class="card-sub">${escapeHtml(subtitle)}</p>` : ''}</div>`
              : `<span class="card-sub" style="margin:0;">${fmtInt(sortedRows.length)} row${sortedRows.length === 1 ? '' : 's'}</span>`
          }
          <div class="chart-controls">
            <input
              type="search"
              class="slicer-search"
              style="width:185px;"
              placeholder="${escapeHtml(searchPlaceholder)}"
              value="${escapeHtml(searchQuery)}"
              data-table-search="1"
              aria-label="${escapeHtml(searchPlaceholder)}"
            />
            <select class="slicer-trigger" style="width:auto;padding:5px 8px;" data-table-pagesize="1" aria-label="Rows per page">
              ${[10, 25, 50, 100]
                .map((n) => `<option value="${n}" ${pageSize === n ? 'selected' : ''}>${n} / page</option>`)
                .join('')}
            </select>
            <button type="button" class="btn btn-sm" data-table-csv="1" title="Download visible sorted rows as CSV">
              CSV
            </button>
          </div>
        </div>

        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                ${columns
                  .map((col) => {
                    const isSorted = sortKey === col.key;
                    const arrow = isSorted ? (sortDir === 'asc' ? ' ▲' : ' ▼') : '';
                    return `
                      <th
                        class="${col.numeric ? 'num' : ''} ${col.sortable !== false ? 'sortable' : ''}"
                        data-sort-col="${col.sortable !== false ? escapeHtml(col.key) : ''}"
                      >
                        ${escapeHtml(col.label)}${arrow}
                      </th>
                    `;
                  })
                  .join('')}
              </tr>
            </thead>
            <tbody>
              ${
                pageRows.length === 0
                  ? `<tr><td colspan="${columns.length}" style="text-align:center;color:var(--text-muted);padding:18px;">No rows match the current view.</td></tr>`
                  : pageRows
                      .map(
                        (row, idx) => `
                      <tr class="${onRowClick ? 'clickable' : ''}" data-row-idx="${startIdx + idx}">
                        ${columns
                          .map((col) => {
                            const content = col.render
                              ? col.render(row)
                              : escapeHtml(col.get ? col.get(row) : row[col.key]);
                            return `<td class="${col.numeric ? 'num' : ''}">${content}</td>`;
                          })
                          .join('')}
                      </tr>`,
                      )
                      .join('')
              }
              ${
                totalRow && pageRows.length > 0
                  ? `<tr class="total-row">
                      ${columns
                        .map((col) => {
                          const content = col.renderTotal
                            ? col.renderTotal(totalRow)
                            : escapeHtml(col.get ? col.get(totalRow) : totalRow[col.key] ?? '');
                          return `<td class="${col.numeric ? 'num' : ''}">${content}</td>`;
                        })
                        .join('')}
                    </tr>`
                  : ''
              }
            </tbody>
          </table>
        </div>

        <div class="pagination-bar">
          <span class="tabular">
            Showing ${sortedRows.length === 0 ? 0 : startIdx + 1}–${Math.min(startIdx + pageSize, sortedRows.length)} of ${fmtInt(sortedRows.length)} entries
          </span>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" class="btn btn-sm" data-page-prev="1" ${page <= 1 ? 'disabled style="opacity:0.45;"' : ''}>Prev</button>
            <span class="tabular">Page ${page} of ${totalPages}</span>
            <button type="button" class="btn btn-sm" data-page-next="1" ${page >= totalPages ? 'disabled style="opacity:0.45;"' : ''}>Next</button>
          </div>
        </div>
      </div>
    `;

    const searchEl = container.querySelector('[data-table-search]');
    if (searchEl) {
      const onDebouncedInput = debounce((val, caret) => {
        searchQuery = val;
        page = 1;
        render();
        const nextSearch = container.querySelector('[data-table-search]');
        if (nextSearch) {
          nextSearch.focus();
          if (typeof caret === 'number') nextSearch.setSelectionRange(caret, caret);
        }
      }, 150);
      searchEl.addEventListener('input', () => {
        onDebouncedInput(searchEl.value, searchEl.selectionStart);
      });
    }

    container.querySelector('[data-table-pagesize]')?.addEventListener('change', (e) => {
      pageSize = Number(e.target.value) || 10;
      page = 1;
      render();
    });

    container.querySelectorAll('[data-sort-col]').forEach((th) => {
      const colKey = th.getAttribute('data-sort-col');
      if (!colKey) return;
      th.addEventListener('click', () => {
        if (sortKey === colKey) {
          sortDir = sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          sortKey = colKey;
          const colDef = columns.find((c) => c.key === colKey);
          sortDir = colDef?.numeric ? 'desc' : 'asc';
        }
        page = 1;
        render();
      });
    });

    container.querySelector('[data-page-prev]')?.addEventListener('click', () => {
      if (page > 1) {
        page--;
        render();
      }
    });

    container.querySelector('[data-page-next]')?.addEventListener('click', () => {
      if (page < totalPages) {
        page++;
        render();
      }
    });

    container.querySelector('[data-table-csv]')?.addEventListener('click', () => {
      const csvCols = columns.map((c) => ({
        key: c.key,
        label: c.label,
        get: c.exportGet || c.get || ((r) => r[c.key]),
      }));
      const csv = buildCsvContent(sortedRows, csvCols, filterContextSummary);
      downloadTextFile(exportFilename, csv);
    });

    if (onRowClick) {
      container.querySelectorAll('tbody tr.clickable').forEach((tr) => {
        tr.addEventListener('click', () => {
          const idx = Number(tr.getAttribute('data-row-idx'));
          const row = sortedRows[idx];
          if (row) onRowClick(row);
        });
      });
    }
  }

  render();

  return {
    update(nextConfig) {
      config = { ...config, ...nextConfig };
      page = 1;
      render();
    },
  };
}
