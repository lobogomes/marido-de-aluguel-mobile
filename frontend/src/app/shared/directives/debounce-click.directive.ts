import { Directive, HostListener, output } from '@angular/core';
import { Subject, throttleTime } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Directive({
  selector: '[appDebounceClick]',
  standalone: true,
})
export class DebounceClickDirective {
  debounceClick = output<MouseEvent>();
  private clicks = new Subject<MouseEvent>();

  constructor() {
    this.clicks
      .pipe(throttleTime(500), takeUntilDestroyed())
      .subscribe(event => this.debounceClick.emit(event));
  }

  @HostListener('click', ['$event'])
  onClick(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.clicks.next(event);
  }
}
