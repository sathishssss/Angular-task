import { Component, OnInit, AfterViewInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatCardModule } from '@angular/material/card';
import { provideNativeDateAdapter } from '@angular/material/core';
import * as XLSX from 'xlsx';

interface MaterialMock {
  name: string;
  description: string;
  unit: string;
  stockQty: number;
}

@Component({
  selector: 'app-component1',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
    MatCardModule
  ],
  providers: [provideNativeDateAdapter()],
  templateUrl: './component1.component.html',
  styleUrl: './component1.component.css'
})
export class Component1Component implements OnInit, AfterViewInit {
  requestForm!: FormGroup;
  itemForm!: FormGroup;

  // Mock Dropdown Lists
  requestTypes = ['General Items', 'Special Items', 'Consumables', 'Capital Goods'];
  projects = ['Project Alpha', 'Project Beta', 'Project Gamma', 'Project Delta'];
  sites = ['Site A - North Wing', 'Site B - South Block', 'Site C - East Plaza', 'Site D - West Site'];
  subHeads = ['Sub Head A - Foundation', 'Sub Head B - Structural', 'Sub Head C - Finishing'];

  mockMaterials: MaterialMock[] = [
    { name: 'Portland Cement Grade 53', description: 'Onyx Brand Portland Cement', unit: 'Bags', stockQty: 450.00 },
    { name: 'TMT Steel Bars 12mm', description: 'Fe500 High Strength Steel Rebars', unit: 'Tons', stockQty: 18.50 },
    { name: 'Fine River Sand', description: 'Double washed building sand', unit: 'Cu.M', stockQty: 95.00 },
    { name: 'Red Clay Bricks Class I', description: 'Standard size burnt clay bricks', unit: 'Nos', stockQty: 8500.00 },
    { name: 'Coarse Aggregate 20mm', description: 'Crushed stone aggregate for concrete', unit: 'Cu.M', stockQty: 150.00 },
    { name: 'Electrical PVC Conduit 25mm', description: 'Heavy duty fire retardant conduits', unit: 'Mtrs', stockQty: 320.00 },
    { name: 'Copper Wire 2.5 Sq.mm', description: 'Single core insulated copper wire', unit: 'Coils', stockQty: 45.00 },
    { name: 'PVC Pipe 4 Inch', description: 'Drainage pipe class III', unit: 'Mtrs', stockQty: 110.00 }
  ];

  displayedColumns: string[] = ['sNo', 'itemName', 'unit', 'description', 'stockQty', 'qty', 'remarks', 'action'];
  dataSource = new MatTableDataSource<any>([]);

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  constructor(private fb: FormBuilder) { }

  ngOnInit(): void {
    const today = new Date();

    this.requestForm = this.fb.group({
      requestNo: [{ value: 'REQ/26-27/XXXXX', disabled: false }, Validators.required],
      requestType: ['', Validators.required],
      projectName: ['', Validators.required],
      siteName: ['', Validators.required],
      requestDate: [today, Validators.required],
      dueDate: [today, Validators.required],
      subHeadName: [''],
      remarks: [''],
      preparedBy: [{ value: 'Admin', disabled: true }, Validators.required],
      items: this.fb.array([])
    });

    this.itemForm = this.fb.group({
      materialName: ['', Validators.required],
      description: [{ value: '-', disabled: true }],
      unit: [{ value: '-', disabled: true }],
      stockQty: [{ value: 0.00, disabled: true }],
      qty: [0.00, [Validators.required, Validators.min(0.01)]],
      remarks: ['-']
    });

    this.updateTableData();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
  }

  get items(): FormArray {
    return this.requestForm.get('items') as FormArray;
  }

  get pageIndex(): number {
    return this.paginator ? this.paginator.pageIndex : 0;
  }

  get pageSize(): number {
    return this.paginator ? this.paginator.pageSize : 5;
  }

  onMaterialSelected(event: any): void {
    const selectedName = event.value;
    const material = this.mockMaterials.find(m => m.name === selectedName);
    if (material) {
      this.itemForm.patchValue({
        description: material.description,
        unit: material.unit,
        stockQty: material.stockQty,
        qty: 1.00
      });
    } else {
      this.itemForm.patchValue({
        description: '-',
        unit: '-',
        stockQty: 0.00,
        qty: 0.00
      });
    }
  }

  addItem(): void {
    if (this.itemForm.invalid) {
      this.itemForm.markAllAsTouched();
      return;
    }

    const val = this.itemForm.getRawValue();

    //  if item already  FormArray
    const existingIndex = this.items.controls.findIndex(
      ctrl => ctrl.get('itemName')?.value === val.materialName
    );

    if (existingIndex !== -1) {
      // If it exists, update
      const existingGroup = this.items.at(existingIndex);
      const currentQty = Number(existingGroup.get('qty')?.value || 0);
      existingGroup.patchValue({
        qty: currentQty + Number(val.qty),
        remarks: val.remarks !== '-' ? val.remarks : existingGroup.get('remarks')?.value
      });
    } else {
      // Otherwise, add a new row group
      const itemGroup = this.fb.group({
        itemName: [val.materialName, Validators.required],
        unit: [val.unit],
        description: [val.description],
        stockQty: [val.stockQty],
        qty: [val.qty, [Validators.required, Validators.min(0.01)]],
        remarks: [val.remarks]
      });
      this.items.push(itemGroup);
    }

    this.updateTableData();
    this.clearItemForm();
  }

  deleteItem(index: number): void {

    const globalIndex = (this.paginator?.pageIndex || 0) * (this.paginator?.pageSize || 5) + index;
    this.items.removeAt(globalIndex);
    this.updateTableData();
  }

  clearItemForm(): void {
    this.itemForm.reset({
      materialName: '',
      description: '-',
      unit: '-',
      stockQty: 0.00,
      qty: 0.00,
      remarks: '-'
    });
    this.itemForm.markAsPristine();
    this.itemForm.markAsUntouched();
  }

  updateTableData(): void {
    this.dataSource.data = this.items.controls;

    if (this.paginator) {
      this.dataSource.paginator = this.paginator;
    }
  }

  formatDate(dateVal: any): string {
    if (!dateVal) return '';
    const date = new Date(dateVal);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  clearAll(): void {
    if (confirm('Are you sure you want to clear the entire form?')) {
      const today = new Date();
      this.requestForm.reset({
        requestNo: 'REQ/26-27/00137',
        requestType: '',
        projectName: '',
        siteName: '',
        requestDate: today,
        dueDate: today,
        subHeadName: '',
        remarks: '',
        preparedBy: 'Admin'
      });

      // Clear FormArray
      while (this.items.length !== 0) {
        this.items.removeAt(0);
      }

      this.updateTableData();
      this.clearItemForm();
    }
  }

  saveForm(): void {
    if (this.requestForm.invalid) {
      this.requestForm.markAllAsTouched();
      alert('Please fill out all required fields marked with *');
      return;
    }

    if (this.items.length === 0) {
      alert('Please add at least one material to the table before saving.');
      return;
    }

    // Generate Excel
    const formVal = this.requestForm.getRawValue();

    const excelData: any[][] = [
      ['MATERIAL REQUEST SHEET'],
      [],
      ['Request No:', formVal.requestNo, '', 'Request Date:', this.formatDate(formVal.requestDate)],
      ['Request Type:', formVal.requestType, '', 'Due Date:', this.formatDate(formVal.dueDate)],
      ['Project Name:', formVal.projectName, '', 'Sub Head Name:', formVal.subHeadName || '-'],
      ['Site Name:', formVal.siteName, '', 'Prepared By:', 'Admin'],
      [],
      ['S.No', 'Item Name', 'Unit', 'Description', 'Stock Qty', 'Qty', 'Remarks']
    ];


    this.items.controls.forEach((ctrl, index) => {
      const itemVal = ctrl.value;
      excelData.push([
        index + 1,
        itemVal.itemName,
        itemVal.unit,
        itemVal.description,
        itemVal.stockQty,
        itemVal.qty,
        itemVal.remarks
      ]);
    });

    excelData.push([]);
    excelData.push(['Remarks:', formVal.remarks || '-']);


    const ws = XLSX.utils.aoa_to_sheet(excelData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Material Request');


    ws['!cols'] = [
      { wch: 8 },
      { wch: 28 },
      { wch: 10 },
      { wch: 32 },
      { wch: 12 },
      { wch: 12 },
      { wch: 25 }
    ];

    // Trigger Download
    const fileName = `Material_Request_${formVal.requestNo.replace(/[\/\s]/g, '_')}.xlsx`;
    XLSX.writeFile(wb, fileName);
    alert('Material Request saved successfully and Excel generated!');
  }

  onListClick(): void {
    alert('Navigating to Material Request List screen...');
  }

  onMaterialBtnClick(): void {
    alert('Opening Material Management / Catalog panel...');
  }

  onAddNewMaterialOption(): void {
    alert('Opening panel to define new Material options...');
  }
}
