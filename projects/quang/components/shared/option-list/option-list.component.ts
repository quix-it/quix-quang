/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass, NgStyle, NgTemplateOutlet } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  type TemplateRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core'
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop'

import { TranslocoPipe } from '@jsverse/transloco'
import { QUANG_LOGGING_BEHAVIOR } from 'quang'
import { Subscription, fromEvent } from 'rxjs'

export interface QuangSelectOptionTemplateContext {
  $implicit: SelectOption
  selected: boolean
  index: number
}

export interface SelectOption {
  label: string
  value: string | number | null
  renderer?: TemplateRef<QuangSelectOptionTemplateContext>
}

export enum OptionListParentType {
  SELECT = 'select',
  AUTOCOMPLETE = 'autocomplete',
}

@Component({
  selector: 'quang-option-list',
  imports: [NgStyle, NgClass, NgTemplateOutlet, TranslocoPipe],
  templateUrl: './option-list.component.html',
  styleUrl: './option-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuangOptionListComponent {
  logLevel = inject(QUANG_LOGGING_BEHAVIOR, { optional: true })

  selectionMode = input<'single' | 'multiple'>('single')

  optionListMaxHeight = input<string>('201px')

  selectOptions = input<SelectOption[]>([])

  selectButtonRef = input.required<HTMLButtonElement | HTMLInputElement | HTMLDivElement>()

  _value = input<any>()

  _isDisabled = input<boolean>()

  componentClass = input<string | string[]>('')

  componentLabel = input<string>('')

  componentTabIndex = input<number>(0)

  translateValue = input<boolean>(false)

  nullOption = input<boolean>(true)

  elementWidth = signal<string>('0px')

  elementTop = signal<string>('0px')

  elementBottom = signal<string>('0px')

  elementLeft = signal<string>('auto')

  /**
   * Whether the option list position has been computed. The list is kept hidden
   * until this is true so it never paints at the default position first (which
   * caused a top→bottom flicker, most visible when the field is near the page top).
   */
  _positioned = signal<boolean>(false)

  scrollBehaviorOnOpen = input<ScrollBehavior>('smooth')

  changedHandler = output<any>()

  blurHandler = output<any>()

  /** Emitted when user presses Escape - parent should close dropdown and return focus to trigger */
  escapePressed = output<void>()

  /** Emitted when user presses Tab - parent should handle focus transition */
  tabPressed = output<{ shiftKey: boolean }>()

  optionListContainer = viewChild<ElementRef<HTMLDivElement>>('optionListContainer')

  destroyRef = inject(DestroyRef, { self: true })

  // Capture catches the scroll of any ancestor, also one that scrolls only horizontally (a table wrapper), which getScrollParent skips
  private readonly onAncestorScroll = (event: Event) => {
    if (this.optionListContainer()?.nativeElement.contains(event.target as Node)) return
    this.getOptionListWidth()
    this.getOptionListTop()
  }

  _ = this.destroyRef.onDestroy(() => {
    this.resizeObserver?.disconnect()
    document.removeEventListener('scroll', this.onAncestorScroll, { capture: true })
  })

  parentType = input.required<OptionListParentType>()

  parentID = input<string>('')

  searchString = signal<string>('')

  searchResetTimer: ReturnType<typeof setTimeout> | null = null

  private resizeObserver: ResizeObserver | null = null

  selectButtonRef$ = toObservable(this.selectButtonRef)
    .pipe(takeUntilDestroyed())
    .subscribe(() => {
      this.getOptionListWidth()
      document.addEventListener('scroll', this.onAncestorScroll, { capture: true, passive: true })
    })

  selectOptionsList = computed(() => {
    if (this.nullOption() && this.selectionMode() === 'single') {
      return [
        {
          label: '',
          value: null,
        },
        ...this.selectOptions(),
      ]
    }
    return [...this.selectOptions()]
  })

  onKeyDown: Subscription | null = null

  selectedElementIndex = computed<number>(
    () => this.selectOptionsList()?.findIndex((x) => x?.value === this._value()) ?? 0
  )

  /** Signal to track currently focused item index for aria-activedescendant */
  focusedItemIndex = signal<number>(-1)

  /**
   * Returns the ID of the currently focused item for aria-activedescendant
   */
  getActiveDescendantId(): string | null {
    const index = this.focusedItemIndex()
    if (index >= 0 && index < this.selectOptionsList().length) {
      return `item-${index}`
    }
    return null
  }

  optionList$ = effect(() => {
    const optionListContainer = this.optionListContainer()
    const parentType = this.parentType()

    // Focus the option list container when opened (only for SELECT)
    if (optionListContainer && parentType === OptionListParentType.SELECT) {
      optionListContainer?.nativeElement.focus()
    }

    const ul = optionListContainer?.nativeElement?.children[0] as HTMLUListElement | undefined
    const listItems = (ul?.children ?? []) as HTMLLIElement[]
    let currentIndex = this.selectedElementIndex()
    listItems?.[currentIndex]?.classList.add('selected')
    // Initialize focusedItemIndex with current selection
    this.focusedItemIndex.set(currentIndex)

    // Scroll to selected item when option list opens
    const listItem = listItems[currentIndex]
    if (listItem) {
      setTimeout(() => {
        listItem.scrollIntoView({ behavior: this.scrollBehaviorOnOpen(), block: 'nearest' })
      }, 0)
    }

    this.resizeObserver?.disconnect()
    if (optionListContainer) {
      // Compute the position immediately so the list paints in place on first
      // render instead of flashing at the default position first.
      this.getOptionListTop()
      this.resizeObserver = new ResizeObserver(() => this.getOptionListTop())
      this.resizeObserver.observe(optionListContainer.nativeElement)
    }

    if (this.onKeyDown) {
      this.onKeyDown.unsubscribe()
    }

    this.onKeyDown = fromEvent(document, 'keydown', {
      capture: true,
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => {
        switch ((event as KeyboardEvent).key) {
          case 'ArrowDown': {
            if (this.parentType() === OptionListParentType.AUTOCOMPLETE) optionListContainer?.nativeElement.focus()
            if (currentIndex !== this.selectedElementIndex()) listItems[currentIndex]?.classList.remove('selected')
            if (currentIndex === listItems.length - 1) {
              currentIndex = listItems.length - 1
            } else {
              currentIndex += 1
            }
            event.preventDefault()

            listItems[currentIndex]?.classList.add('selected')
            // Scroll item into view if not visible
            listItems[currentIndex]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
            // Update focusedItemIndex for aria-activedescendant
            this.focusedItemIndex.set(currentIndex)
            break
          }
          case 'ArrowUp': {
            if (this.parentType() === OptionListParentType.AUTOCOMPLETE) optionListContainer?.nativeElement.focus()
            if (currentIndex !== this.selectedElementIndex()) listItems[currentIndex]?.classList.remove('selected')
            if (currentIndex !== 0) currentIndex -= 1
            event.preventDefault()

            listItems[currentIndex]?.classList.add('selected')
            // Scroll item into view if not visible
            listItems[currentIndex]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
            // Update focusedItemIndex for aria-activedescendant
            this.focusedItemIndex.set(currentIndex)
            break
          }
          case 'Enter': {
            event.preventDefault()
            this.onSelectItem(this.selectOptionsList()[currentIndex])
            break
          }
          case 'Escape': {
            event.preventDefault()
            this.escapePressed.emit()
            break
          }
          case 'Tab': {
            // Only handle Tab when focus is on the option list itself
            // If focus is on the parent input, let the input's blur handler deal with it
            if (document.activeElement?.id === optionListContainer?.nativeElement?.id) {
              // Allow Tab to close dropdown and move focus naturally
              // Emit event so parent can handle focus transition
              this.tabPressed.emit({ shiftKey: (event as KeyboardEvent).shiftKey })
            }
            break
          }
          default: {
            if (
              ((event as KeyboardEvent)?.key?.length === 1 || (event as KeyboardEvent)?.key === 'Backspace') &&
              this.parentType() === OptionListParentType.AUTOCOMPLETE &&
              document.activeElement?.id === optionListContainer?.nativeElement?.id
            ) {
              currentIndex = 0
              document.getElementById(this.parentID())?.focus()
              document.getElementById(this.parentID())?.click()
            } else if (
              (event as KeyboardEvent)?.key?.length === 1 &&
              this.parentType() === OptionListParentType.SELECT
            ) {
              const key = (event as KeyboardEvent).key
              currentIndex = this.handleSearch(key, listItems, currentIndex)
              event.preventDefault()
            }
            break
          }
        }
      })
  })

  handleSearch(key: string, listItems: HTMLLIElement[], currentIndex: number): number {
    if (this.searchResetTimer) {
      clearTimeout(this.searchResetTimer)
    }

    this.searchString.update((current) => current + key)

    this.searchResetTimer = setTimeout(() => {
      this.searchString.set('')
      this.searchResetTimer = null
    }, 500)

    const searchStr = this.searchString().toLowerCase()
    const matchIndex = this.selectOptionsList().findIndex((option) => option.label.toLowerCase().includes(searchStr))

    if (matchIndex !== -1 && matchIndex !== currentIndex) {
      listItems[currentIndex]?.classList.remove('selected')
      listItems[matchIndex]?.classList.add('selected')
      listItems[matchIndex]?.scrollIntoView({ behavior: this.scrollBehaviorOnOpen() })
      return matchIndex
    }

    return currentIndex
  }

  @HostListener('window:scroll') changePosition() {
    this.getOptionListWidth()
    this.getOptionListTop()
  }

  isScrollable(ele: Element): boolean {
    if (!ele) return false

    let result = false

    try {
      const hasScrollableContent = ele.scrollHeight > ele.clientHeight

      const overflowYStyle = window.getComputedStyle(ele).overflowY
      const isOverflowHidden = overflowYStyle.includes('hidden')

      result = hasScrollableContent && !isOverflowHidden
    } catch (_error) {
      if (this.logLevel === 'verbose') console.error('captured error isScrollable', _error)
    }

    return result
  }

  getScrollParent(node: unknown): Element {
    if (!node || node === document.body || !(node instanceof Element)) return document.body
    return this.isScrollable(node) ? node : this.getScrollParent(node.parentNode)
  }

  onSelectItem(item: SelectOption | null): void {
    if (this.selectionMode() === 'single') {
      this.changedHandler.emit(item?.value ?? null)
    } else {
      let targetValue = this._value()
      if (!Array.isArray(targetValue) && targetValue) {
        targetValue = [targetValue]
      }
      const values: string[] | number[] | null = targetValue as string[] | number[] | null
      if (values) {
        if (values.some((x) => x === item?.value)) {
          this.changedHandler.emit(values.filter((x) => x !== item?.value) as string[] | number[])
        } else if (item) {
          this.changedHandler.emit([...values, item.value] as string[] | number[])
        } else {
          this.changedHandler.emit([...values] as string[] | number[])
        }
      } else if (item?.value) {
        this.changedHandler.emit([item.value] as string[] | number[])
      } else {
        this.changedHandler.emit(null)
      }
    }
    this.getOptionListTop()
  }

  getSelected(item: SelectOption): boolean {
    if (this.selectionMode() === 'single' || !Array.isArray(this._value())) {
      return this._value() === item.value
    }
    return this._value()?.some((x: number | string | null) => x === item?.value)
  }

  onBlurHandler(e: Event): void {
    this.blurHandler.emit(e)
  }

  getOptionListWidth() {
    this.elementWidth.set(`${this.selectButtonRef()?.offsetWidth}px`)
  }

  /**
   * The box that position:fixed offsets resolve against: the viewport, unless an ancestor
   * has transform, filter, contain & co. (e.g. a selected quang-table row with filter: brightness).
   */
  getFixedContainingBlock(): { left: number; top: number; bottom: number } {
    let node = this.optionListContainer()?.nativeElement.parentElement
    while (node && node !== document.documentElement) {
      if (this.createsFixedContainingBlock(window.getComputedStyle(node))) {
        const rect = node.getBoundingClientRect()
        const top = rect.top + node.clientTop
        return { left: rect.left + node.clientLeft, top, bottom: top + node.clientHeight }
      }
      node = node.parentElement
    }
    return { left: 0, top: 0, bottom: window.innerHeight }
  }

  private createsFixedContainingBlock(style: CSSStyleDeclaration): boolean {
    const isSet = (value: string | undefined, unset = 'none') => !!value && value !== unset
    return (
      ['transform', 'translate', 'rotate', 'scale', 'perspective', 'filter', 'backdropFilter'].some((property) =>
        isSet(style[property as keyof CSSStyleDeclaration] as string),
      ) ||
      /transform|translate|rotate|scale|perspective|filter/.test(style.willChange ?? '') ||
      /paint|layout|strict|content/.test(style.contain ?? '') ||
      isSet(style.containerType, 'normal')
    )
  }

  getOptionListTop() {
    const nativeElement = this.optionListContainer()?.nativeElement
    const containingBlock = this.getFixedContainingBlock()
    const diff =
      window.innerHeight -
      (nativeElement?.getBoundingClientRect()?.height ?? 0) -
      (this.selectButtonRef()?.getBoundingClientRect()?.top ?? 0) -
      (this.selectButtonRef()?.getBoundingClientRect()?.height ?? 0)
    let topValue = 'unset'
    let bottomValue = 'unset'
    const isTop = diff >= 0
    if (isTop) {
      topValue = `${(this.selectButtonRef()?.getBoundingClientRect()?.top ?? 0) + (this.selectButtonRef()?.getBoundingClientRect()?.height ?? 0) - containingBlock.top}px`
    } else {
      bottomValue = `${containingBlock.bottom - (this.selectButtonRef()?.getBoundingClientRect()?.bottom ?? 0) + (this.selectButtonRef()?.getBoundingClientRect()?.height ?? 0)}px`
    }
    nativeElement?.classList.toggle('option-list-top', !isTop)
    // left must be explicit: with position:fixed and left:auto the list keeps its static x, which ignores horizontal scroll of ancestors
    this.elementLeft.set(`${(this.selectButtonRef()?.getBoundingClientRect()?.left ?? 0) - containingBlock.left}px`)
    this.elementTop.set(topValue)
    this.elementBottom.set(bottomValue)
    this._positioned.set(true)
  }
}
