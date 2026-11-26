import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'
import i18n from '../i18n'

// The first visit to a lazily loaded page transforms a whole charting library
configure({ asyncUtilTimeout: 5000 })

HTMLDialogElement.prototype.showModal = function () {
  this.open = true
}
HTMLDialogElement.prototype.close = function () {
  this.open = false
  this.dispatchEvent(new Event('close'))
}

// jsdom measures nothing; charts then keep the size they are given initially
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// Give chart containers a size, or their contents are never drawn
const measure = Element.prototype.getBoundingClientRect
Element.prototype.getBoundingClientRect = function () {
  return this.classList.contains('recharts-responsive-container')
    ? new DOMRect(0, 0, 600, 260)
    : measure.call(this)
}

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage('tr')
})
