import { Component, ChangeDetectorRef } from '@angular/core';
import { AlertController, ToastController } from '@ionic/angular/lazy';
import { Servicio } from '../../models/servicio.model';
import { Servicios } from '../../services/servicios';

@Component({
  selector: 'app-servicios',
  templateUrl: './servicios.page.html',
  styleUrls: ['./servicios.page.scss'],
  standalone: false,
})
export class ServiciosPage {

  textoBuscar = '';
  servicios: Servicio[] = [];

  constructor(
    private serviciosService: Servicios,
    private alertController: AlertController,
    private toastController: ToastController,
    private changeDetectorRef: ChangeDetectorRef
  ) { }

  ionViewWillEnter() {
    this.cargarServicios();
  }

  ionViewDidEnter() {
    this.cargarServicios();
  }

  cargarServicios() {
    this.servicios = this.serviciosService.obtenerServicios() ?? [];
    this.changeDetectorRef.markForCheck();
  }

  get serviciosFiltrados(): Servicio[] {
    const texto = this.textoBuscar.trim().toLocaleLowerCase();

    if (!texto) {
      return this.servicios;
    }

    return this.servicios.filter(servicio => {
      const nombre = (servicio.nombre ?? '').toLocaleLowerCase();
      const categoria = (servicio.categoria ?? '').toLocaleLowerCase();
      const descripcion = (servicio.descripcion ?? '').toLocaleLowerCase();

      return nombre.includes(texto) ||
             categoria.includes(texto) ||
             descripcion.includes(texto);
    });
  }
}