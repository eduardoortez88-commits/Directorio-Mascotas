import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular/lazy';
import { Servicio } from '../../models/servicio.model';
import { Servicios } from '../../services/servicios';

@Component({
  selector: 'app-servicios',
  templateUrl: './servicios.page.html',
  styleUrls: ['./servicios.page.scss'],
  standalone: false,
})
export class ServiciosPage implements OnInit {

  textoBuscar = '';
  categoriaSeleccionada = '';
  servicios: Servicio[] = [];

  constructor(
    private route: ActivatedRoute,
    private serviciosService: Servicios,
    private alertController: AlertController,
    private toastController: ToastController,
    private changeDetectorRef: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.route.queryParamMap.subscribe(params => {
      this.categoriaSeleccionada = params.get('categoria') ?? '';
      this.cargarServicios();
    });
  }

  ionViewWillEnter() {
    this.categoriaSeleccionada = this.route.snapshot.queryParamMap.get('categoria') ?? '';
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
    const categoriaFiltro = this.categoriaSeleccionada.trim().toLocaleLowerCase();

    return this.servicios.filter(servicio => {
      const categoriaServicio = (servicio.categoria ?? '').toLocaleLowerCase();

      if (categoriaFiltro && categoriaServicio !== categoriaFiltro) {
        return false;
      }

      if (!texto) {
        return true;
      }

      const nombre = (servicio.nombre ?? '').toLocaleLowerCase();
      const descripcion = (servicio.descripcion ?? '').toLocaleLowerCase();

      return nombre.includes(texto) ||
             categoriaServicio.includes(texto) ||
             descripcion.includes(texto);
    });
  }
}
