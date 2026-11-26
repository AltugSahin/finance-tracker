import { describe, expect, it } from 'vitest'
import { parseAmountInput, toAmountInput } from './amountInput'
import { compareNames } from './compareNames'

describe('amount input', () => {
  it.each([
    ['1.234,56', '1234.56'],
    ['1234,5', '1234.5'],
    [' -250 ', '-250'],
    ['1.250', '1250'],
    ['0', '0'],
  ])('reads %s', (text, expected) => {
    expect(parseAmountInput(text, 'tr')).toBe(expected)
  })

  it.each(['12.50', '1,234.56', '1,005', 'abc', '', '12 TL', '1234567890123456'])(
    'rejects %s',
    (text) => {
      expect(parseAmountInput(text, 'tr')).toBeNull()
    },
  )

  it('fills a form from an API value', () => {
    expect(toAmountInput('-1234.50', 'tr')).toBe('-1234,50')
    expect(toAmountInput('-1234.50', 'en')).toBe('-1234.50')
  })
})

describe('amount input in English', () => {
  it('reads English notation and rejects Turkish', () => {
    expect(parseAmountInput('1,234.56', 'en')).toBe('1234.56')
    expect(parseAmountInput('12.50', 'en')).toBe('12.50')
    expect(parseAmountInput('1.234,56', 'en')).toBeNull()
    expect(parseAmountInput('12,50', 'en')).toBeNull()
  })
})

describe('Turkish sorting', () => {
  it('puts Ç, Ğ, İ, Ö, Ş and Ü in their places', () => {
    const names = [
      'Ütü',
      'Un',
      'Şeker',
      'Su',
      'Ödeme',
      'Oda',
      'İş',
      'Isı',
      'Ğ',
      'Gaz',
      'Dere',
      'Çanta',
      'Cam',
    ].map((name) => ({ name }))

    expect(names.sort(compareNames).map((item) => item.name)).toEqual([
      'Cam',
      'Çanta',
      'Dere',
      'Gaz',
      'Ğ',
      'Isı',
      'İş',
      'Oda',
      'Ödeme',
      'Su',
      'Şeker',
      'Un',
      'Ütü',
    ])
  })
})
