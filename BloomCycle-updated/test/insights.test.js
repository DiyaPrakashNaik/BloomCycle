import test from 'node:test';
import assert from 'node:assert/strict';
import { dayNumber, dateFromDay, forecast, screening, answerQuestion } from '../src/insights.js';

test('calendar dates reject invalid inputs and round trip',()=>{
  assert.ok(Number.isNaN(dayNumber('2026-02-30')));
  assert.ok(Number.isNaN(dayNumber('not a date')));
  assert.equal(dateFromDay(dayNumber('2024-02-29')),'2024-02-29');
});
test('forecast handles empty and single-entry journals',()=>{
  assert.equal(forecast([],'2026-02-01'),null);
  const f=forecast([{type:'period',date:'2026-01-01'}],'2026-01-10');
  assert.equal(f.length,28);
  assert.equal(f.next,'2026-01-29');
  assert.equal(f.day,10);
});
test('forecast learns intervals and flags past estimates',()=>{
  const entries=['2026-01-01','2026-01-29','2026-02-26','2026-03-26','2026-04-23']
    .map(date=>({type:'period',date}));
  const f=forecast(entries,'2026-06-01');
  assert.equal(f.length,28);
  assert.equal(f.samples,4);
  assert.equal(f.next,'2026-05-21');
  assert.equal(f.overdue,true);
});
test('warning signs take priority over routine symptoms',()=>{
  assert.equal(screening(['fatigue','chest pain']).level,'urgent');
  assert.equal(screening(['fever']).level,'review');
  assert.equal(screening([]).level,'routine');
});
test('assistant retrieves relevant educational topics',()=>{
  assert.equal(answerQuestion('What is antenatal care?','menstrual').title,'Pregnancy care');
  assert.equal(answerQuestion('government scheme','menstrual').title,'Government support');
  assert.equal(answerQuestion('something unknown','postpartum').matched,false);
  assert.equal(answerQuestion('antenatal care','pregnancy').method,'TF-IDF cosine retrieval');
  assert.ok(answerQuestion('antenatal care','pregnancy').similarity>0);
});
