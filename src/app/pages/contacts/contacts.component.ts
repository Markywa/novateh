import { SeoService } from '../../services/seo/seo.service';
import { Component, inject, OnInit } from '@angular/core';
import { LayoutPageComponent } from '../layout-page/layout-page.component';
import { BreadCrumbsService } from '../../services/bread-crumbs/bread-crumbs.service';
import { BreadCrumbsComponent } from '../../shared/bread-crumbs/bread-crumbs.component';
import { RequestService } from '../../services/request/request.service';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HtmlContentsService } from '../../services/html-contents/html-contents.service';
import { AsyncPipe, CommonModule } from '@angular/common';
import { SafeHtmlPipe } from '../../services/pipes/safe-html/safe-html.pipe';

@Component({
  selector: 'app-contacts',
  standalone: true,
  imports: [
    LayoutPageComponent,
    BreadCrumbsComponent,
    ReactiveFormsModule,
    FormsModule,
    AsyncPipe,
    SafeHtmlPipe,
    CommonModule
  ],
  templateUrl: './contacts.component.html',
  styleUrl: './contacts.component.scss'
})
export class ContactsComponent implements OnInit {
  private seoService = inject(SeoService);
  private htmlContentsService = inject(HtmlContentsService);
  private breadCrumbsService = inject(BreadCrumbsService);

  public htmlContent$ =  this.htmlContentsService.getHtmlContent$();

  constructor() {
      this.seoService.staticPage('/contacts');
    }

ngOnInit(): void {
  this.breadCrumbsService.setBreadcrumbs([
    { label: 'Главная', url: '/', isClickable: true },
    { label: 'Контакты', url: '', isClickable: false },
  ]);

}
    private requestService = inject(RequestService);

    public formData = {
      name: '',
      phone: '',
      email: '',
      message: '',
      consent: false
    };


    onSubmit() {
      this.requestService.sendRequest(this.formData).subscribe({
        complete: () => {
          this.showSuccessMessage = true;

          this.formData = {
            name: '',
            phone: '',
            email: '',
            message: '',
            consent: false
          };

          setTimeout(() => {
            this.closeSuccessMessage();
          }, 5000);
        }
      })
    }

    showSuccessMessage: boolean = false;

    closeSuccessMessage(): void {
      this.showSuccessMessage = false;
    }
}
