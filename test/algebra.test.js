import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { num, v, add, mul, pow, parse } from '../src/index.js';

const approx = (a, b) => Math.abs(a - b) < 0.001;

describe('Evaluation', () => {
  it('should evaluate constants', () => assert.equal(num(42).eval(), 42));
  it('should evaluate variables', () => assert.equal(v('x').eval({ x: 5 }), 5));
  it('should evaluate expressions', () => {
    const expr = add(mul(num(2), v('x')), num(3)); // 2x + 3
    assert.equal(expr.eval({ x: 5 }), 13);
  });
  it('should evaluate power', () => {
    assert.equal(pow(v('x'), num(3)).eval({ x: 2 }), 8);
  });
});

describe('Differentiation', () => {
  it('should differentiate constant', () => assert.equal(num(5).diff('x').eval(), 0));
  it('should differentiate variable', () => assert.equal(v('x').diff('x').eval(), 1));
  it('should differentiate x^2 → 2x', () => {
    const expr = pow(v('x'), num(2)); // x^2
    const deriv = expr.diff('x').simplify();
    assert.ok(approx(deriv.eval({ x: 3 }), 6)); // 2*3 = 6
  });
  it('should differentiate 3x + 5 → 3', () => {
    const expr = add(mul(num(3), v('x')), num(5));
    const deriv = expr.diff('x').simplify();
    assert.ok(approx(deriv.eval({ x: 10 }), 3));
  });
  it('should product rule', () => {
    const expr = mul(v('x'), v('x')); // x * x
    const deriv = expr.diff('x').simplify();
    assert.ok(approx(deriv.eval({ x: 5 }), 10)); // 2x = 10
  });
});

describe('Simplification', () => {
  it('should fold constants', () => assert.equal(add(num(2), num(3)).simplify().value, 5));
  it('should eliminate zero addition', () => assert.equal(add(num(0), v('x')).simplify().name, 'x'));
  it('should eliminate multiply by 1', () => assert.equal(mul(num(1), v('x')).simplify().name, 'x'));
  it('should eliminate multiply by 0', () => assert.equal(mul(num(0), v('x')).simplify().value, 0));
  it('should simplify x^1 → x', () => assert.equal(pow(v('x'), num(1)).simplify().name, 'x'));
  it('should simplify x^0 → 1', () => assert.equal(pow(v('x'), num(0)).simplify().value, 1));
});

describe('Parse', () => {
  it('should parse expression', () => {
    const expr = parse('2 * x + 3');
    assert.equal(expr.eval({ x: 5 }), 13);
  });
  it('should parse power', () => {
    assert.equal(parse('x ^ 3').eval({ x: 2 }), 8);
  });
  it('should parse parentheses', () => {
    assert.equal(parse('(2 + 3) * 4').eval(), 20);
  });
});

describe('toString', () => {
  it('should format expression', () => {
    const expr = add(mul(num(2), v('x')), num(3));
    assert.ok(expr.toString().includes('2'));
    assert.ok(expr.toString().includes('x'));
  });
});
