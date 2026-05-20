import { describe, it, expect } from 'vitest';
import { CreateAccountSchema } from '../../src/schemas/accounts.js';
import { ListBudgetsSchema } from '../../src/schemas/budgets.js';
import { CreateCategorySchema, DeleteCategorySchema } from '../../src/schemas/categories.js';
import {
  CreateCreditCardSchema,
  UpdateCreditCardSchema,
} from '../../src/schemas/credit-cards.js';
import {
  ListCreditCardInvoicesSchema,
} from '../../src/schemas/credit-card-invoices.js';
import {
  CreateTransactionSchema,
  DeleteTransactionSchema,
  ListTransactionsSchema,
  UpdateTransactionSchema,
} from '../../src/schemas/transactions.js';
import { CreateTransferSchema } from '../../src/schemas/transfers.js';

describe('Account schemas', () => {
  it('accepts the documented create body', () => {
    expect(
      CreateAccountSchema.parse({
        name: 'Itaú CC',
        type: 'checking',
        description: 'Minha conta corrente',
        default: true,
      }),
    ).toMatchObject({ name: 'Itaú CC', type: 'checking' });
  });

  it('rejects invalid type enum', () => {
    expect(() =>
      CreateAccountSchema.parse({ name: 'X', type: 'invalid' }),
    ).toThrow();
  });

  it('rejects missing name', () => {
    expect(() => CreateAccountSchema.parse({ type: 'checking' })).toThrow();
  });
});

describe('Budget schemas', () => {
  it('accepts no arguments', () => {
    expect(ListBudgetsSchema.parse({})).toEqual({});
  });

  it('accepts year only and year+month', () => {
    expect(ListBudgetsSchema.parse({ year: 2026 })).toEqual({ year: 2026 });
    expect(ListBudgetsSchema.parse({ year: 2026, month: 4 })).toEqual({
      year: 2026,
      month: 4,
    });
  });

  it('rejects month without year', () => {
    expect(() => ListBudgetsSchema.parse({ month: 4 })).toThrow();
  });

  it('rejects out-of-range month', () => {
    expect(() => ListBudgetsSchema.parse({ year: 2026, month: 13 })).toThrow();
  });
});

describe('Category schemas', () => {
  it('create accepts name only', () => {
    expect(CreateCategorySchema.parse({ name: 'SEO' })).toEqual({ name: 'SEO' });
  });

  it('delete accepts replacement_id', () => {
    expect(DeleteCategorySchema.parse({ id: 6, replacement_id: 18 })).toEqual({
      id: 6,
      replacement_id: 18,
    });
  });

  it('delete works without replacement_id', () => {
    expect(DeleteCategorySchema.parse({ id: 6 })).toEqual({ id: 6 });
  });
});

describe('Credit card schemas', () => {
  it('accepts the documented create body', () => {
    expect(
      CreateCreditCardSchema.parse({
        name: 'Hipercard',
        card_network: 'hipercard',
        due_day: 15,
        closing_day: 2,
        limit_cents: 500000,
      }),
    ).toMatchObject({ name: 'Hipercard', limit_cents: 500000 });
  });

  it('rejects out-of-range due_day', () => {
    expect(() =>
      CreateCreditCardSchema.parse({
        name: 'X',
        card_network: 'visa',
        due_day: 32,
        closing_day: 1,
        limit_cents: 0,
      }),
    ).toThrow();
  });

  it('rejects negative limit_cents', () => {
    expect(() =>
      CreateCreditCardSchema.parse({
        name: 'X',
        card_network: 'visa',
        due_day: 5,
        closing_day: 1,
        limit_cents: -1,
      }),
    ).toThrow();
  });

  it('update accepts update_invoices_since', () => {
    expect(
      UpdateCreditCardSchema.parse({
        id: 3,
        due_day: 17,
        closing_day: 4,
        update_invoices_since: '2026-04-01',
      }),
    ).toMatchObject({ update_invoices_since: '2026-04-01' });
  });
});

describe('Credit card invoices schemas', () => {
  it('rejects bad date format', () => {
    expect(() =>
      ListCreditCardInvoicesSchema.parse({ credit_card_id: 3, start_date: '2026/01/01' }),
    ).toThrow();
  });

  it('accepts ISO date period', () => {
    expect(
      ListCreditCardInvoicesSchema.parse({
        credit_card_id: 3,
        start_date: '2026-01-01',
        end_date: '2026-12-31',
      }),
    ).toMatchObject({ credit_card_id: 3 });
  });
});

describe('Transaction schemas', () => {
  it('list accepts no args', () => {
    expect(ListTransactionsSchema.parse({})).toEqual({});
  });

  it('list rejects invalid date format', () => {
    expect(() => ListTransactionsSchema.parse({ end_date: 'today' })).toThrow();
  });

  it('create accepts the documented simple transaction', () => {
    expect(
      CreateTransactionSchema.parse({
        description: 'Computador',
        notes: 'Pagamento via boleto',
        date: '2026-04-16',
        tags: [{ name: 'homeoffice' }],
      }),
    ).toMatchObject({ description: 'Computador' });
  });

  it('create accepts recurrence_attributes', () => {
    expect(
      CreateTransactionSchema.parse({
        description: 'Despesa fixa',
        date: '2026-04-16',
        recurrence_attributes: { periodicity: 'monthly' },
      }),
    ).toMatchObject({ recurrence_attributes: { periodicity: 'monthly' } });
  });

  it('create accepts installments_attributes', () => {
    expect(
      CreateTransactionSchema.parse({
        description: 'Despesa parcelada',
        date: '2026-04-16',
        installments_attributes: { periodicity: 'monthly', total: 12 },
      }),
    ).toMatchObject({ installments_attributes: { periodicity: 'monthly', total: 12 } });
  });

  it('create accepts credit_card_id for a credit-card purchase', () => {
    expect(
      CreateTransactionSchema.parse({
        description: 'Compra cartão',
        date: '2026-04-16',
        amount_cents: -5000,
        credit_card_id: 3,
      }),
    ).toMatchObject({ credit_card_id: 3 });
  });

  it('update accepts credit_card_id and credit_card_invoice_id', () => {
    expect(
      UpdateTransactionSchema.parse({
        id: 15,
        credit_card_id: 3,
        credit_card_invoice_id: 189,
      }),
    ).toMatchObject({ credit_card_id: 3, credit_card_invoice_id: 189 });
  });

  it('create rejects unknown periodicity', () => {
    expect(() =>
      CreateTransactionSchema.parse({
        description: 'X',
        date: '2026-04-16',
        recurrence_attributes: { periodicity: 'daily' },
      }),
    ).toThrow();
  });

  it('create rejects both recurrence and installments together', () => {
    expect(() =>
      CreateTransactionSchema.parse({
        description: 'X',
        date: '2026-04-16',
        recurrence_attributes: { periodicity: 'monthly' },
        installments_attributes: { periodicity: 'monthly', total: 2 },
      }),
    ).toThrow(/mutually exclusive/);
  });

  it('update rejects both update_future and update_all', () => {
    expect(() =>
      UpdateTransactionSchema.parse({ id: 1, update_future: true, update_all: true }),
    ).toThrow(/mutually exclusive/);
  });

  it('delete rejects both update_future and update_all', () => {
    expect(() =>
      DeleteTransactionSchema.parse({ id: 1, update_future: true, update_all: true }),
    ).toThrow(/mutually exclusive/);
  });

  it('delete works with no flags', () => {
    expect(DeleteTransactionSchema.parse({ id: 1 })).toEqual({ id: 1 });
  });
});

describe('Transfer schemas', () => {
  it('accepts the documented create body', () => {
    expect(
      CreateTransferSchema.parse({
        credit_account_id: 3,
        debit_account_id: 4,
        amount_cents: 10000,
        date: '2026-04-01',
        paid: true,
      }),
    ).toMatchObject({ credit_account_id: 3, debit_account_id: 4 });
  });

  it('rejects same source and destination', () => {
    expect(() =>
      CreateTransferSchema.parse({
        credit_account_id: 3,
        debit_account_id: 3,
        amount_cents: 1,
        date: '2026-04-01',
      }),
    ).toThrow(/differ/);
  });
});
