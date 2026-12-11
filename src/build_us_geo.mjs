import fs from 'node:fs';
import { resolve } from 'node:path';
import * as topo from 'topojson-client';
import * as d3geo from 'd3-geo';

const root = process.cwd();
const us = JSON.parse(fs.readFileSync(resolve(root, 'node_modules/us-atlas/states-albers-10m.json'), 'utf8'));
const features = topo.feature(us, us.objects.states).features;
const pathGen = d3geo.geoPath();

const fipsToAbbr = {
  '01': 'AL', '02': 'AK', '04': 'AZ', '05': 'AR', '06': 'CA', '08': 'CO', '09': 'CT', '10': 'DE', '11': 'DC',
  '12': 'FL', '13': 'GA', '15': 'HI', '16': 'ID', '17': 'IL', '18': 'IN', '19': 'IA', '20': 'KS', '21': 'KY',
  '22': 'LA', '23': 'ME', '24': 'MD', '25': 'MA', '26': 'MI', '27': 'MN', '28': 'MS', '29': 'MO', '30': 'MT',
  '31': 'NE', '32': 'NV', '33': 'NH', '34': 'NJ', '35': 'NM', '36': 'NY', '37': 'NC', '38': 'ND', '39': 'OH',
  '40': 'OK', '41': 'OR', '42': 'PA', '44': 'RI', '45': 'SC', '46': 'SD', '47': 'TN', '48': 'TX', '49': 'UT',
  '50': 'VT', '51': 'VA', '53': 'WA', '54': 'WV', '55': 'WI', '56': 'WY',
};

const out = [];
for (const f of features) {
  const abbr = fipsToAbbr[String(f.id).padStart(2, '0')];
  if (!abbr) continue;
  const d = pathGen(f).replace(/(\.\d)\d+/g, '$1');
  const c = pathGen.centroid(f);
  out.push({
    id: abbr,
    name: f.properties.name,
    d,
    cx: Number.isFinite(c[0]) ? Math.round(c[0]) : 0,
    cy: Number.isFinite(c[1]) ? Math.round(c[1]) : 0,
  });
}

out.sort((a, b) => a.id.localeCompare(b.id));
fs.mkdirSync(resolve(root, 'web/src/data'), { recursive: true });
fs.writeFileSync(
  resolve(root, 'web/src/data/usStatesGeo.js'),
  `export const US_STATES_VIEWBOX = "0 0 975 610";\nexport const US_STATES_GEO = ${JSON.stringify(out)};\n`,
  'utf8',
);
console.log('Generated usStatesGeo.js with', out.length, 'states, bytes:', fs.statSync(resolve(root, 'web/src/data/usStatesGeo.js')).size);
