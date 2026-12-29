import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import type { ButtonVariants } from '../helm/button';
import { HlmCombobox, HlmComboboxTrigger } from '../helm/combobox';

@Component({
  imports: [HlmCombobox, HlmComboboxTrigger],
  template: `<div hlmCombobox><hlm-combobox-trigger [variant]="variant()">Auswahl</hlm-combobox-trigger></div>`,
})
class Host {
  readonly variant = signal<ButtonVariants['variant']>('outline');
}

describe('hlm-combobox-trigger (lenne.Tech patch of generate-helm.mjs)', () => {
  it.each([
    ['outline', true],
    ['ghost', true],
    ['default', false],
    ['secondary', false],
    ['destructive', false],
    ['link', false],
    [undefined, false],
  ] as const)('variant %s: muted arrow and placeholder = %s', async (variant, muted) => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.variant.set(variant);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button') as HTMLButtonElement;

    expect(button.querySelector('ng-icon')?.classList.contains('text-muted-foreground')).toBe(muted);
    expect(button.classList.contains('data-placeholder:text-muted-foreground')).toBe(muted);
  });
});
