import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton, injectLtUnsavedChanges, LtTextField } from '@lenne.tech/ng-base/ui';

/**
 * `/demo/unsaved-changes`: a form that asks before its input is lost (`injectLtUnsavedChanges()`, with
 * `ltUnsavedChangesGuard` on the route). "Saving" only notes the value; the name "Fehler" makes it fail.
 */
@Component({
  imports: [HlmButton, LtTextField, RouterLink],
  selector: 'app-unsaved-changes-demo-page',
  templateUrl: './unsaved-changes-demo-page.html',
})
export class UnsavedChangesDemoPage {
  protected readonly name = signal('');
  protected readonly savedName = signal('');
  protected readonly unsaved = injectLtUnsavedChanges({ save: () => this.save(), state: this.name });

  protected async save(): Promise<void> {
    const sent = this.name();
    await new Promise((resolve) => setTimeout(resolve, 100));
    if (sent === 'Fehler') {
      throw new Error('Speichern im Playground absichtlich fehlgeschlagen');
    }
    this.savedName.set(sent);
    this.unsaved.markSaved(sent);
  }
}
