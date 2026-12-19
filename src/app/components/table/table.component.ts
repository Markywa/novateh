import { Component, Input } from '@angular/core';
import { TProductAttributes } from '../../services/products-service/products.service';

@Component({
  selector: 'app-table',
  standalone: true,
  imports: [],
  templateUrl: './table.component.html',
  styleUrl: './table.component.scss'
})
export class TableComponent {
  @Input() tableList: TProductAttributes[] = [];

  get hasUnits(): boolean {
    return this.tableList.some(item => !!item.unit);
  }
}
