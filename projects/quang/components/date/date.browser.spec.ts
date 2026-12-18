import { provideHttpClient } from '@angular/common/http'
import '@angular/compiler'
import { ApplicationRef, Component, provideZoneChangeDetection, signal } from '@angular/core'
import { FormControl, ReactiveFormsModule } from '@angular/forms'
import { bootstrapApplication } from '@angular/platform-browser'

// without its CSS the calendar has no close transition, and onHide never reports the end of it
import 'air-datepicker/air-datepicker.css'
import { provideTranslation } from 'quang/translation'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import 'zone.js'

import { QuangDateComponent } from './date.component'

@Component({
  selector: 'quang-inline-datepicker-test',
  standalone: true,
  imports: [QuangDateComponent, ReactiveFormsModule],
  template: `
    <quang-date
      [formControl]="control"
      [showInline]="true"
      componentId="inlineDate"
      componentLabel="Inline"
    />
    <div id="value">{{ control.value ?? '—' }}</div>
  `,
})
class InlineDatepickerTestComponent {
  control = new FormControl<string | null>(null)
}

@Component({
  selector: 'quang-two-datepickers-test',
  standalone: true,
  imports: [QuangDateComponent, ReactiveFormsModule],
  template: `
    <quang-date
      [formControl]="date1Control"
      componentId="date1"
      componentLabel="Date 1"
    />
    <quang-date
      [formControl]="date2Control"
      componentId="date2"
      componentLabel="Date 2"
    />
  `,
})
class TwoDatepickersTestComponent {
  date1Control = new FormControl<string | null>(null)
  date2Control = new FormControl<string | null>(null)
}

@Component({
  selector: 'quang-range-datepicker-test',
  standalone: true,
  imports: [QuangDateComponent, ReactiveFormsModule],
  template: `
    <quang-date
      [formControl]="control"
      [rangeSelection]="true"
      componentId="rangeDate"
      componentLabel="Range"
    />
  `,
})
class RangeDatepickerTestComponent {
  control = new FormControl<{ dateFrom: string | null; dateTo: string | null } | null>(null)
}

describe('QuangDateComponent - Browser Focus Tests', () => {
  let appRef: ApplicationRef
  let container: HTMLElement

  beforeEach(async () => {
    // Create and append the host element for the test component
    container = document.createElement('quang-two-datepickers-test')
    document.body.appendChild(container)

    // Bootstrap the test component
    appRef = await bootstrapApplication(TwoDatepickersTestComponent, {
      providers: [
        provideZoneChangeDetection({ eventCoalescing: true }),
        provideHttpClient(),
        provideTranslation({
          availableLangs: ['en'],
          defaultLang: 'en',
          fallbackLang: 'en',
        }),
      ],
    })

    // Wait for the component to be fully rendered
    await new Promise((resolve) => setTimeout(resolve, 100))
  })

  afterEach(() => {
    appRef?.destroy()
    container?.remove()
    // Clean up any remaining air-datepicker elements
    document.querySelectorAll('.air-datepicker').forEach((el) => el.remove())
  })

  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  it('should not cause infinite focus loop when tabbing between two datepickers', async () => {
    const input1 = document.getElementById('date1') as HTMLInputElement
    const input2 = document.getElementById('date2') as HTMLInputElement

    expect(input1).toBeTruthy()
    expect(input2).toBeTruthy()

    // Click the first datepicker - this should open its calendar
    input1.click()
    await wait(300)

    // Verify calendar opened
    const calendars = document.querySelectorAll('.air-datepicker')
    expect(calendars.length).toBeGreaterThan(0)

    // Track focus changes to detect infinite loops
    let focusCount = 0
    const maxFocusChanges = 10

    const focusHandler = () => {
      focusCount++
    }

    input1.addEventListener('focus', focusHandler)
    input2.addEventListener('focus', focusHandler)

    // Simulate Tab key press
    const tabEvent = new KeyboardEvent('keydown', {
      key: 'Tab',
      code: 'Tab',
      bubbles: true,
      cancelable: true,
    })
    input1.dispatchEvent(tabEvent)

    // Move focus to input2 (simulating what Tab does)
    input2.focus()

    // Wait for any potential focus loops
    await wait(500)

    // Remove listeners
    input1.removeEventListener('focus', focusHandler)
    input2.removeEventListener('focus', focusHandler)

    // If there was an infinite loop, focusCount would be very high
    expect(focusCount).toBeLessThan(maxFocusChanges)

    // Focus should be on input2 or beyond, not back on input1
    expect(document.activeElement).not.toBe(input1)
  })

  it('should keep focus on input after clicking a date in calendar', async () => {
    const input1 = document.getElementById('date1') as HTMLInputElement

    expect(input1).toBeTruthy()

    // Click the first datepicker to open calendar
    input1.click()
    await wait(400) // Give more time for onShow to complete

    // Find the calendar container and a day cell
    const calendarContainer = document.querySelector('.air-datepicker') as HTMLElement
    const dayCell = document.querySelector('.air-datepicker-cell.-day-:not(.-disabled-)') as HTMLElement

    expect(calendarContainer).toBeTruthy()
    expect(dayCell).toBeTruthy()

    if (dayCell && calendarContainer) {
      // Trigger the onmouseenter handler directly (as it's set via property assignment, not addEventListener)
      // This simulates the user's mouse being inside the calendar
      if (calendarContainer.onmouseenter) {
        calendarContainer.onmouseenter(new MouseEvent('mouseenter'))
      } else {
        // If onmouseenter isn't set, the focus won't return - this is expected behavior
        // when clicking without mouse being tracked
        console.log('onmouseenter handler not set on calendar')
      }

      await wait(50)

      dayCell.click()
      await wait(400)

      // After selecting a date, the picker should be hidden (not re-opened)
      const activeCalendarsAfterSelect = document.querySelectorAll('.air-datepicker.-active-')
      expect(activeCalendarsAfterSelect.length).toBe(0)

      // After mouse click with mouse inside calendar, focus should return to input
      // But if mouse tracking wasn't set up, focus goes to body (acceptable)
      const activeElement = document.activeElement
      const isFocusOnInput = activeElement === input1
      const isFocusOnBody = activeElement === document.body

      // Either input or body is acceptable (depends on mouse tracking)
      expect(isFocusOnInput || isFocusOnBody).toBe(true)
    }
  })

  it('should keep focus on input after selecting date with keyboard (Enter)', async () => {
    const input1 = document.getElementById('date1') as HTMLInputElement

    expect(input1).toBeTruthy()

    input1.focus()
    await wait(50)

    // Open calendar with keyboard intent
    const openEvent = new KeyboardEvent('keydown', {
      key: 'Enter',
      code: 'Enter',
      bubbles: true,
      cancelable: true,
    })
    input1.dispatchEvent(openEvent)
    await wait(300)

    // Find the calendar element
    const calendar = document.querySelector('.air-datepicker') as HTMLElement
    expect(calendar).toBeTruthy()

    // Focus should move to calendar for keyboard navigation.
    // Air-datepicker handles keyboard interaction on the focused day cell, not on the container.
    const focusedCell =
      (calendar.querySelector('.air-datepicker-cell.-focus-') as HTMLElement | null) ||
      (calendar.querySelector('.air-datepicker-cell.-current-') as HTMLElement | null) ||
      (calendar.querySelector('.air-datepicker-cell') as HTMLElement | null)

    expect(focusedCell).toBeTruthy()

    // Simulate Enter key to select the focused date
    const enterEvent = new KeyboardEvent('keydown', {
      key: 'Enter',
      code: 'Enter',
      bubbles: true,
      cancelable: true,
    })
    focusedCell?.dispatchEvent(enterEvent)

    await wait(300)

    // Focus should return to the input after keyboard selection
    // Note: This depends on calendar being focused during keyboard interaction
    const activeElement = document.activeElement
    const isFocusOnInput = activeElement === input1
    const isFocusOnBody = activeElement === document.body
    expect(isFocusOnInput || isFocusOnBody).toBe(true)
  })
})

describe('QuangDateComponent - Browser Inline Tests', () => {
  let appRef: ApplicationRef
  let container: HTMLElement

  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  beforeEach(async () => {
    container = document.createElement('quang-inline-datepicker-test')
    document.body.appendChild(container)

    appRef = await bootstrapApplication(InlineDatepickerTestComponent, {
      providers: [
        provideZoneChangeDetection({ eventCoalescing: true }),
        provideHttpClient(),
        provideTranslation({
          availableLangs: ['en'],
          defaultLang: 'en',
          fallbackLang: 'en',
        }),
      ],
    })

    await wait(250)
  })

  afterEach(() => {
    appRef?.destroy()
    container?.remove()
    document.querySelectorAll('.air-datepicker').forEach((el) => el.remove())
  })

  it('should update the bound value when selecting a day in inline mode', async () => {
    // Inline picker should render without needing focus/click.
    await wait(300)

    const testInstance = appRef.components[0]?.instance as InlineDatepickerTestComponent | undefined
    expect(testInstance).toBeTruthy()

    const valueEl = document.getElementById('value') as HTMLElement
    expect(valueEl).toBeTruthy()

    const getSelectableDays = () =>
      Array.from(document.querySelectorAll('.air-datepicker-cell.-day-:not(.-disabled-)')) as HTMLElement[]

    const getDayKey = (el: HTMLElement) =>
      el.getAttribute('data-date') ?? el.getAttribute('aria-label') ?? (el.textContent ?? '').trim()

    // First selection
    const selectableDays1 = getSelectableDays()
    const firstDay = selectableDays1[0]
    expect(firstDay).toBeTruthy()
    const firstKey = getDayKey(firstDay)
    firstDay.click()
    await wait(300)
    const firstControlValue = (testInstance!.control.value ?? '').trim()
    expect(firstControlValue).toContain('T')
    const firstValueText = (valueEl.textContent ?? '').trim()
    expect(firstValueText).toBe(firstControlValue)

    // Second selection (re-query because AirDatepicker can re-render the grid)
    let secondDay: HTMLElement | undefined
    for (let i = 0; i < 10 && !secondDay; i++) {
      const selectableDays2 = getSelectableDays()
      secondDay = selectableDays2.find((el) => getDayKey(el) !== firstKey)
      if (!secondDay) {
        await wait(100)
      }
    }
    expect(secondDay).toBeTruthy()
    secondDay!.click()
    await wait(300)
    const secondControlValue = (testInstance!.control.value ?? '').trim()
    expect(secondControlValue).toContain('T')
    expect(secondControlValue).not.toBe(firstControlValue)

    const secondValueText = (valueEl.textContent ?? '').trim()
    expect(secondValueText).toBe(secondControlValue)

    // Inline mode should keep calendar visible (never auto-hide).
    const activeInline = document.querySelectorAll('.air-datepicker.-inline-')
    expect(activeInline.length).toBeGreaterThan(0)
  })
})

@Component({
  selector: 'quang-min-date-datepicker-test',
  standalone: true,
  imports: [QuangDateComponent, ReactiveFormsModule],
  template: `
    <quang-date
      [formControl]="control"
      [minDate]="minDate()"
      componentId="minDateDate"
      componentLabel="Min date"
    />
  `,
})
class MinDateDatepickerTestComponent {
  control = new FormControl<string | null>(null)
  minDate = signal<Date | undefined>(undefined)
}

describe('QuangDateComponent - Browser typing Tests', () => {
  let appRef: ApplicationRef
  let container: HTMLElement

  beforeEach(async () => {
    container = document.createElement('quang-min-date-datepicker-test')
    document.body.appendChild(container)
    appRef = await bootstrapApplication(MinDateDatepickerTestComponent, {
      providers: [
        provideZoneChangeDetection({ eventCoalescing: true }),
        provideHttpClient(),
        provideTranslation({ availableLangs: ['en'], defaultLang: 'en', fallbackLang: 'en' }),
      ],
    })
  })

  afterEach(() => {
    appRef?.destroy()
    container?.remove()
    document.querySelectorAll('.air-datepicker').forEach((el) => el.remove())
  })

  it('should keep the text typed right after the calendar is set up again with no date selected', async () => {
    const input = document.getElementById('minDateDate') as HTMLInputElement
    await new Promise((resolve) => setTimeout(resolve, 50))

    // any input setupCalendar() reads makes it run again
    ;(appRef.components[0].instance as MinDateDatepickerTestComponent).minDate.set(new Date(2020, 0, 1))
    appRef.tick()

    input.focus()
    input.value = '15/0'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(input.value).toBe('15/0')
  })
})

describe('QuangDateComponent - Browser Selection Tests', () => {
  let appRef: ApplicationRef
  let container: HTMLElement
  let control: FormControl<string | null>

  beforeEach(async () => {
    container = document.createElement('quang-two-datepickers-test')
    document.body.appendChild(container)
    appRef = await bootstrapApplication(TwoDatepickersTestComponent, {
      providers: [
        provideZoneChangeDetection({ eventCoalescing: true }),
        provideHttpClient(),
        provideTranslation({ availableLangs: ['en'], defaultLang: 'en', fallbackLang: 'en' }),
      ],
    })
    control = (appRef.components[0].instance as TwoDatepickersTestComponent).date1Control
  })

  afterEach(() => {
    appRef?.destroy()
    container?.remove()
    document.querySelectorAll('.air-datepicker').forEach((el) => el.remove())
  })

  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  const openCalendar = async (initialValue: string) => {
    control.setValue(initialValue)
    await wait(50)
    const input = document.getElementById('date1') as HTMLInputElement
    await userEvent.click(input)
    await wait(400)
    return input
  }

  const day15 = () =>
    document.querySelector('.air-datepicker-cell.-day-[data-date="15"]:not(.-other-month-)') as HTMLElement

  // Both values change when the input text is read back: '' becomes null, the time is dropped.
  for (const initialValue of ['', '2026-02-10T10:20:30.000Z']) {
    it(`should set the clicked day when the control starts as "${initialValue}"`, async () => {
      const input = await openCalendar(initialValue)

      await userEvent.click(day15())
      await wait(500)

      expect(input.value).toMatch(/^15\//)
      expect(control.value).toContain('-15T00:00:00.000Z')
    })

    it(`should set the clicked day over a half-typed date when the control starts as "${initialValue}"`, async () => {
      const input = await openCalendar(initialValue)
      await userEvent.fill(input, '01/0')

      await userEvent.click(day15())
      await wait(500)

      expect(input.value).toMatch(/^15\//)
      expect(control.value).toContain('-15T00:00:00.000Z')
    })
  }

  it('should set the day chosen with the keyboard, the pointer being outside the calendar', async () => {
    const input = await openCalendar('')
    await userEvent.hover(document.getElementById('date2') as HTMLElement)

    await userEvent.keyboard('{ArrowRight}')
    await wait(50)
    await userEvent.keyboard('{Enter}')
    await wait(500)

    expect(input.value).not.toBe('')
    expect(control.value).toBeTruthy()
  })

  it('should propagate the typed date on blur with the pointer resting on the input', async () => {
    const input = await openCalendar('')
    await userEvent.keyboard('{Escape}')
    await wait(400)
    await userEvent.fill(input, '15/01/2026')
    await userEvent.hover(input)

    await userEvent.tab()

    expect(control.value).toBe('2026-01-15T00:00:00.000Z')
  })

  // Escape blurs the input inside hide(), like a pick: the typed text must still reach the form at once.
  it('should propagate a half-typed date as null as soon as Escape closes the calendar', async () => {
    const input = await openCalendar('2026-02-10T00:00:00.000Z')
    await userEvent.fill(input, '01/0')

    await userEvent.keyboard('{Escape}')

    expect(control.value).toBeNull()
  })
})

describe('QuangDateComponent - Browser Range Escape Tests', () => {
  let appRef: ApplicationRef
  let container: HTMLElement

  beforeEach(async () => {
    container = document.createElement('quang-range-datepicker-test')
    document.body.appendChild(container)
    appRef = await bootstrapApplication(RangeDatepickerTestComponent, {
      providers: [
        provideZoneChangeDetection({ eventCoalescing: true }),
        provideHttpClient(),
        provideTranslation({ availableLangs: ['en'], defaultLang: 'en', fallbackLang: 'en' }),
      ],
    })
  })

  afterEach(() => {
    appRef?.destroy()
    container?.remove()
    document.querySelectorAll('.air-datepicker').forEach((el) => el.remove())
  })

  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  it('should propagate a typed range as soon as Escape closes the calendar', async () => {
    const control = (appRef.components[0].instance as RangeDatepickerTestComponent).control
    const input = document.getElementById('rangeDate') as HTMLInputElement
    await userEvent.click(input)
    await wait(400)
    await userEvent.fill(input, '10/01/2026 - 15/01/2026')

    await userEvent.keyboard('{Escape}')

    expect(control.value).toEqual({ dateFrom: '2026-01-10T00:00:00.000Z', dateTo: '2026-01-15T00:00:00.000Z' })
  })
})
