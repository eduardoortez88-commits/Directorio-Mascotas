import { Component, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Servicio } from '../../models/servicio.model';
import { Servicios } from '../../services/servicios';

@Component({
  selector: 'app-detalles',
  templateUrl: './detalles.page.html',
  styleUrls: ['./detalles.page.scss'],
  standalone: false,
})
export class DetallesPage {

  servicio: Servicio | undefined;
  noEncontrado: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private serviciosService: Servicios,
    private changeDetectorRef: ChangeDetectorRef
  ) { }

  ionViewWillEnter() {
    this.cargarDetalle();
  }

  cargarDetalle() {
    const idParam = this.route.snapshot.queryParamMap.get('id');
    const id = idParam ? Number(idParam) : NaN;

    if (!idParam || Number.isNaN(id)) {
      this.servicio = undefined;
      this.noEncontrado = true;
      this.changeDetectorRef.markForCheck();
      return;
    }

    this.servicio = this.serviciosService.obtenerServicioPorId(id);
    this.noEncontrado = !this.servicio;
    this.changeDetectorRef.markForCheck();
  }

  verEnMapa() {
    if (!this.servicio) {
      return;
    }
    this.router.navigate(['/mapa'], { queryParams: { id: this.servicio.id } });
  }

  editarServicio() {
    if (!this.servicio) {
      return;
    }
    this.router.navigate(['/editar'], { queryParams: { id: this.servicio.id } });
  }

  volverAServicios() {
    this.router.navigate(['/servicios']);
  }

}