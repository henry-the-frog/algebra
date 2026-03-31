// algebra.js — Symbolic algebra: expression trees, simplification, differentiation

export class Num {
  constructor(value) { this.value = value; this.type = 'num'; }
  toString() { return String(this.value); }
  eval(env = {}) { return this.value; }
  diff(variable) { return num(0); }
  simplify() { return this; }
}

export class Var {
  constructor(name) { this.name = name; this.type = 'var'; }
  toString() { return this.name; }
  eval(env = {}) { return env[this.name] ?? NaN; }
  diff(variable) { return this.name === variable ? num(1) : num(0); }
  simplify() { return this; }
}

export class BinOp {
  constructor(op, left, right) { this.op = op; this.left = left; this.right = right; this.type = 'binop'; }
  toString() { return `(${this.left} ${this.op} ${this.right})`; }

  eval(env = {}) {
    const l = this.left.eval(env), r = this.right.eval(env);
    switch (this.op) {
      case '+': return l + r;
      case '-': return l - r;
      case '*': return l * r;
      case '/': return l / r;
      case '^': return l ** r;
    }
  }

  diff(variable) {
    const l = this.left, r = this.right;
    switch (this.op) {
      case '+': return add(l.diff(variable), r.diff(variable));
      case '-': return sub(l.diff(variable), r.diff(variable));
      case '*': return add(mul(l.diff(variable), r), mul(l, r.diff(variable))); // Product rule
      case '/': return div(sub(mul(l.diff(variable), r), mul(l, r.diff(variable))), mul(r, r)); // Quotient rule
      case '^':
        if (r.type === 'num') return mul(mul(r, pow(l, num(r.value - 1))), l.diff(variable)); // Power rule
        return this; // General case not implemented
    }
  }

  simplify() {
    const l = this.left.simplify(), r = this.right.simplify();

    // Constant folding
    if (l.type === 'num' && r.type === 'num') return num(new BinOp(this.op, l, r).eval());

    switch (this.op) {
      case '+':
        if (l.type === 'num' && l.value === 0) return r;
        if (r.type === 'num' && r.value === 0) return l;
        return add(l, r);
      case '-':
        if (r.type === 'num' && r.value === 0) return l;
        return sub(l, r);
      case '*':
        if (l.type === 'num' && l.value === 0) return num(0);
        if (r.type === 'num' && r.value === 0) return num(0);
        if (l.type === 'num' && l.value === 1) return r;
        if (r.type === 'num' && r.value === 1) return l;
        return mul(l, r);
      case '/':
        if (l.type === 'num' && l.value === 0) return num(0);
        if (r.type === 'num' && r.value === 1) return l;
        return div(l, r);
      case '^':
        if (r.type === 'num' && r.value === 0) return num(1);
        if (r.type === 'num' && r.value === 1) return l;
        return pow(l, r);
    }
    return new BinOp(this.op, l, r);
  }
}

// Constructors
export const num = (v) => new Num(v);
export const v = (name) => new Var(name);
export const add = (a, b) => new BinOp('+', a, b);
export const sub = (a, b) => new BinOp('-', a, b);
export const mul = (a, b) => new BinOp('*', a, b);
export const div = (a, b) => new BinOp('/', a, b);
export const pow = (a, b) => new BinOp('^', a, b);

// Parse simple expressions
export function parse(input) {
  const tokens = input.match(/\d+(\.\d+)?|[a-z]+|[+\-*/^()]|\S/g) || [];
  let pos = 0;

  function peek() { return tokens[pos]; }
  function consume() { return tokens[pos++]; }

  function expr() {
    let left = term();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      left = new BinOp(op, left, term());
    }
    return left;
  }

  function term() {
    let left = power();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      left = new BinOp(op, left, power());
    }
    return left;
  }

  function power() {
    let base = atom();
    if (peek() === '^') { consume(); return new BinOp('^', base, power()); }
    return base;
  }

  function atom() {
    if (peek() === '(') { consume(); const e = expr(); consume(); return e; }
    const tok = consume();
    if (/^\d/.test(tok)) return new Num(parseFloat(tok));
    return new Var(tok);
  }

  return expr();
}
