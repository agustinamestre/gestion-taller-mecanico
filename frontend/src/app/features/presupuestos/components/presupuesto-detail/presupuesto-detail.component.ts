import { Component, inject, output, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { PresupuestoService } from '../../services/presupuesto.service';
import { ItemPresupuestoResponse } from '../../models/presupuesto.model';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { PresupuestoVehiculoFormComponent } from '../presupuesto-vehiculo-form/presupuesto-vehiculo-form.component';
import { ItemFormComponent, ItemFormResultado } from '../../../../shared/components/item-form/item-form.component';

type Vista = 'detalle' | 'item-form' | 'vehiculo-form';

@Component({
  selector: 'app-presupuesto-detail',
  standalone: true,
  imports: [
    CurrencyPipe, DatePipe, ButtonModule, TableModule,
    PresupuestoVehiculoFormComponent, ItemFormComponent, ConfirmDialogComponent,
  ],
  templateUrl: './presupuesto-detail.component.html',
  styleUrl: './presupuesto-detail.component.scss',
})
export class PresupuestoDetailComponent {
  readonly presupuestoService = inject(PresupuestoService);

  readonly volver = output<void>();
  readonly vista = signal<Vista>('detalle');

  readonly mostrarConfirmEliminar = signal(false);
  readonly itemAEliminar = signal<ItemPresupuestoResponse | null>(null);

  get presupuesto() {
    return this.presupuestoService.seleccionado();
  }

  get esEditable(): boolean {
    return this.presupuesto?.estado === 'PENDIENTE';
  }

  imprimir() {
    window.print();
  }

  private refrescar() {
    const id = this.presupuesto?.id;
    if (id) this.presupuestoService.obtener(id).subscribe();
  }

  irADetalle() {
    this.presupuestoService.seleccionarItem(null);
    this.vista.set('detalle');
  }

  abrirNuevoItem() {
    this.presupuestoService.seleccionarItem(null);
    this.vista.set('item-form');
  }

  abrirEditarItem(item: ItemPresupuestoResponse) {
    this.presupuestoService.seleccionarItem(item);
    this.vista.set('item-form');
  }

  onGuardarItem(datos: ItemFormResultado) {
    const presupuesto = this.presupuesto;
    if (!presupuesto) return;

    const item = this.presupuestoService.itemEnEdicion();
    const request$ = item
      ? this.presupuestoService.modificarItem(presupuesto.id, item.id, datos)
      : this.presupuestoService.agregarItem(presupuesto.id, datos);

    request$.subscribe({ next: () => this.onItemGuardado() });
  }

  onItemGuardado() {
    this.refrescar();
    this.irADetalle();
  }

  formatearTipo(tipo: string): string {
    return tipo === 'MANO_DE_OBRA' ? 'Mano de obra' : 'Repuesto';
  }

  abrirAsociarVehiculo() {
    this.vista.set('vehiculo-form');
  }

  onVehiculoAsociado() {
    this.refrescar();
    this.irADetalle();
  }

  pedirEliminarItem(item: ItemPresupuestoResponse) {
    this.itemAEliminar.set(item);
    this.mostrarConfirmEliminar.set(true);
  }

  confirmarEliminarItem() {
    const presupuestoId = this.presupuesto?.id;
    const item = this.itemAEliminar();
    if (!presupuestoId || !item) return;
    this.presupuestoService.eliminarItem(presupuestoId, item.id).subscribe({
      next: () => {
        this.refrescar();
        this.cancelarEliminarItem();
      },
    });
  }

  cancelarEliminarItem() {
    this.mostrarConfirmEliminar.set(false);
    this.itemAEliminar.set(null);
  }
}