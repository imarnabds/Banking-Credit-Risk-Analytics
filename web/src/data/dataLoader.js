/**
 * Loads dictionary-encoded loan shards and hydrates 10,000 immutable records.
 */

export const PURPOSE_LABELS = {
  debt_consolidation: 'Debt Consolidation',
  credit_card: 'Credit Card',
  home_improvement: 'Home Improvement',
  major_purchase: 'Major Purchase',
  small_business: 'Small Business',
  renewable_energy: 'Renewable Energy',
  car: 'Auto / Car',
  medical: 'Medical',
  moving: 'Moving',
  house: 'House',
  vacation: 'Vacation',
  other: 'Other',
};

export const ORDER_MAPS = {
  grade: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
  fico_band: ['Poor', 'Fair', 'Good', 'Very Good', 'Exceptional'],
  dti_band: ['0-10', '10-20', '20-30', '30-40', '40+'],
  emp_length: [
    '< 1 year', '1 year', '2 years', '3 years', '4 years', '5 years',
    '6 years', '7 years', '8 years', '9 years', '10+ years', 'Unknown',
  ],
  loan_status: [
    'Fully Paid',
    'Current',
    'In Grace Period',
    'Late (16-30 days)',
    'Late (31-120 days)',
    'Charged Off',
  ],
};

export function formatPurpose(raw) {
  return PURPOSE_LABELS[raw] || raw;
}

export function hydratePayload(meta, shardArrays) {
  const { catCols, numCols, dicts } = meta;
  const catLen = catCols.length;
  const records = [];

  for (const chunk of shardArrays) {
    for (const row of chunk) {
      const rec = {};
      for (let i = 0; i < catLen; i++) {
        const col = catCols[i];
        rec[col] = dicts[col][row[i]];
      }
      for (let j = 0; j < numCols.length; j++) {
        rec[numCols[j]] = row[catLen + j];
      }
      rec.purpose_label = PURPOSE_LABELS[rec.purpose] || rec.purpose;
      rec.term_label = `${rec.term_months} months`;
      rec.estimated_loss =
        rec.loan_status === 'Charged Off'
          ? rec.funded_amnt - rec.total_rec_prncp - rec.recoveries
          : 0;
      records.push(Object.freeze(rec));
    }
  }

  return {
    meta,
    records: Object.freeze(records),
  };
}

export async function loadPortfolioDataset(basePath = '/data') {
  const metaRes = await fetch(`${basePath}/meta.json`);
  if (!metaRes.ok) {
    throw new Error(`Failed to load dataset metadata (${metaRes.status})`);
  }
  const meta = await metaRes.json();

  const shardArrays = await Promise.all(
    meta.shards.map(async (shardName) => {
      const res = await fetch(`${basePath}/${shardName}`);
      if (!res.ok) {
        throw new Error(`Failed to load data shard ${shardName} (${res.status})`);
      }
      return res.json();
    }),
  );

  return hydratePayload(meta, shardArrays);
}
