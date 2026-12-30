import test from 'node:test';
import assert from 'node:assert/strict';
import {parseAmount} from '../frontend/amount.js';
import {money} from '../backend/domain.mjs';

test('amounts are read the way people write them',()=>{
  for(const [typed,ore] of [['1234,50',123450],['1234.5',123450],['1 234,50',123450],['1\u00a0234,50',123450],['1\u202f234,50',123450],['1.234,50',123450],['1,234.50',123450],['12 345 678',1234567800],[' 99 kr ',9900],['kr 99,-',9900],['0',0]])assert.equal(parseAmount(typed),ore,typed);
  assert.equal(money('1 234,50'),123450);
});
test('unclear amounts are refused instead of guessed',()=>{
  for(const typed of ['','abc','12abc','1.234','1,234','1 23','12 34,50','1.23.4','-5','1,234,5','1e3','123456789',null,5])assert.equal(parseAmount(typed),null,String(typed));
  assert.throws(()=>money('1.234'));assert.throws(()=>money('0'));
});
