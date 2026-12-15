
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  contentChild,
  input,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-sidebar-button',
  standalone: true,
  imports: [
    NgTemplateOutlet,
    RouterLink,
    RouterLinkActive,
  ],
  templateUrl: './sidebar-button.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarButton {
  readonly title = input.required<string>();
  readonly route = input<string | null>(null);

  // Retrieves the icon template provided by the parent component.
  readonly iconTemplate = contentChild<TemplateRef<unknown>>('sidebarIcon');
}
