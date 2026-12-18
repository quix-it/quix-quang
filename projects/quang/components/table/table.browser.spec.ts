import { provideHttpClient } from '@angular/common/http'
import '@angular/compiler'
import { ApplicationRef, Component, provideZoneChangeDetection } from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'

import { provideTranslation } from 'quang/translation'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import 'zone.js'

import { QuangTableComponent, TableConfiguration } from './table.component'

@Component({
  selector: 'quang-table-filter-test',
  standalone: true,
  imports: [QuangTableComponent],
  template: `
    <quang-table
      [tableConfigurations]="config"
      [selectedRows]="[1]"
    />
  `,
})
class TableFilterTestComponent {
  config: TableConfiguration<unknown> = {
    headers: [{ text: 'Name' }, { text: 'Gender' }],
    rows: [{ rowId: 1, cellData: [{ text: 'Ada' }, { text: 'F' }] }],
  }
}

describe('QuangTableComponent - selected row brightness', () => {
  let appRef: ApplicationRef
  let container: HTMLElement

  beforeEach(async () => {
    container = document.createElement('quang-table-filter-test')
    document.body.appendChild(container)
    appRef = await bootstrapApplication(TableFilterTestComponent, {
      providers: [
        provideZoneChangeDetection({ eventCoalescing: true }),
        provideHttpClient(),
        provideTranslation({ availableLangs: ['en'], defaultLang: 'en', fallbackLang: 'en' }),
      ],
    })
    await new Promise((resolve) => setTimeout(resolve, 100))
  })

  afterEach(() => {
    appRef?.destroy()
    container?.remove()
  })

  it('darkens the cells, not the row, and skips the cell holding an open dropdown', () => {
    const row = document.querySelector('#table-content tbody tr.selectedRow') as HTMLTableRowElement
    expect(row).toBeTruthy()
    const [plainCell, selectCell] = Array.from(row.cells)
    // stands in for the open list of a quang-select rendered in the cell
    selectCell.appendChild(document.createElement('quang-option-list'))

    // a filter on the row would become the containing block of the open dropdown
    expect(getComputedStyle(row).filter).toBe('none')
    expect(getComputedStyle(plainCell).filter).toBe('brightness(0.95)')
    expect(getComputedStyle(selectCell).filter).toBe('none')
  })
})
