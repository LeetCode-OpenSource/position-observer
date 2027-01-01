const assert = require('assert');
const { getEventListeners } = require('events');
const { scrollDetector } = require('../dist/methods/scrollDetector');

class Element extends EventTarget {
  constructor(parentElement) {
    super();
    this.parentElement = parentElement;
  }
}

global.HTMLElement = Element;
global.window = new EventTarget();
window.document = { body: new Element(null) };
window.getComputedStyle = () => ({ overflowY: 'auto' });

const detector = scrollDetector();
const outer = new Element(window.document.body);
const inner = new Element(outer);
const first = new Element(inner);
const second = new Element(inner);
const sibling = new Element(outer);
const calls = [];
const record = (element) => calls.push(element);
const extra = () => calls.push('extra');

function scroll(parent, expected) {
  parent.dispatchEvent(new Event('scroll'));
  assert.strictEqual(calls.length, expected.length);
  expected.forEach((element, index) => assert.strictEqual(calls[index], element));
  calls.length = 0;
}

detector.listenTo(first, record);
detector.listenTo(first, extra);
detector.listenTo(second, record);
detector.listenTo(sibling, record);
assert.strictEqual(getEventListeners(inner, 'scroll').length, 1);
assert.strictEqual(getEventListeners(outer, 'scroll').length, 1);
scroll(inner, [first, 'extra', second]);
scroll(outer, [first, 'extra', second, sibling]);

detector.removeListener(first, extra);
scroll(inner, [first, second]);
detector.removeListener(first, record);
scroll(inner, [second]);
scroll(outer, [second, sibling]);
detector.removeListener(second, record);
scroll(inner, []);
assert.strictEqual(getEventListeners(inner, 'scroll').length, 0);
scroll(outer, [sibling]);
detector.removeListener(sibling, record);
scroll(outer, []);
assert.strictEqual(getEventListeners(outer, 'scroll').length, 0);
