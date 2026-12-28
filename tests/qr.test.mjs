import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {qrMatrix,qrSvg} from '../frontend/qr.js';

// The expected hash is of a code that matched an independent encoder module for module.
test('Vipps QR codes match a known good code and refuse links that do not fit',()=>{
  const link='https://qr.vipps.no/28/2/01/031/4791234567?v=1',cells=qrMatrix(link);
  assert.equal(cells.length,29);assert.ok(cells.flat().every(c=>typeof c==='boolean'));
  assert.equal(createHash('sha256').update(JSON.stringify(cells)).digest('hex'),'353b457f93b3d2071a9eb7180587fd1e801ee49a4d7693e1841d97e3a95b02f8');
  assert.notDeepEqual(qrMatrix(link.replace('4567','4568')),cells);assert.match(qrSvg(link,'Code'),/^<svg [^>]*aria-label="Code"/);
  assert.throws(()=>qrMatrix('x'.repeat(54)),RangeError);
});
