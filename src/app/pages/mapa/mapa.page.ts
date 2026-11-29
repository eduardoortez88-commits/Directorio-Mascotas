import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, LoadingController, ToastController } from '@ionic/angular/lazy';
import { ChangeDetectorRef } from '@angular/core';

import { Geolocation } from '@capacitor/geolocation';
import * as L from 'leaflet';

import { Servicio } from '../../models/servicio.model';
import { Servicios } from '../../services/servicios';

@Component({
  selector: 'app-mapa',
  templateUrl: './mapa.page.html',
  styleUrls: ['./mapa.page.scss'],
  standalone: false,
})
export class MapaPage implements OnInit, OnDestroy {

  // Mapa de Leaflet (se crea una sola vez)
  private mapa: L.Map | null = null;

  // Capa que contiene los marcadores de los establecimientos
  private capaServicios: L.LayerGroup = L.layerGroup();

  // Capa de la ubicacion actual del dispositivo
  private capaUbicacion: L.LayerGroup = L.layerGroup();

  // Observa el tamaño del contenedor para que el mapa se recalcule solo
  private observador: ResizeObserver | null = null;

  servicios: Servicio[] = [];

  // Si llegamos desde la pagina de detalles, aqui viene el id a enfocar
  private idEnfocar: number | null = null;

  // Centro por defecto (Tegucigalpa), se usa si no hay registros
  private centroDefecto: L.LatLngTuple = [14.0723, -87.1921];

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private serviciosService: Servicios,
    private alertController: AlertController,
    private toastController: ToastController,
    private loadingController: LoadingController,
    private changeDetectorRef: ChangeDetectorRef
  ) { }

  ngOnInit() {
  }

  // Se ejecuta cada vez que la pagina ya es visible (el contenedor ya tiene tamaño)
  ionViewDidEnter() {
    const id = this.route.snapshot.queryParamMap.get('id');
    this.idEnfocar = id ? Number(id) : null;

    this.crearMapa();
    this.cargarServicios();
    this.changeDetectorRef.markForCheck(); // Forzar la actualización de la vista
  }

  ngOnDestroy() {
    if (this.observador) {
      this.observador.disconnect();
      this.observador = null;
    }

    if (this.mapa) {
      this.mapa.remove();
      this.mapa = null;
    }
  }

  // Crear el mapa
  crearMapa() {
    if (this.mapa) {
      // Si ya existe solo recalculamos el tamaño
      this.mapa.invalidateSize();
      return;
    }

    this.mapa = L.map('mapa-servicios', {
      center: this.centroDefecto,
      zoom: 12,
      // Sin animaciones: dentro de Ionic las animaciones de Leaflet se quedan
      // a medias y dejan los mosaicos desacomodados
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false
    });

    // Teselas del mapa (solo imagenes de fondo, no se usa ninguna API ni llave)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(this.mapa);

    this.capaServicios.addTo(this.mapa);
    this.capaUbicacion.addTo(this.mapa);

    // Cada vez que el contenedor cambie de tamaño (animacion de la pagina,
    // rotacion, teclado, etc.) le decimos a Leaflet que recalcule
    const contenedor = document.getElementById('mapa-servicios');
    if (contenedor && typeof ResizeObserver !== 'undefined') {
      this.observador = new ResizeObserver(() => this.mapa?.invalidateSize({ animate: false }));
      this.observador.observe(contenedor);
    }
  }

  // Cargar los establecimientos guardados localmente y dibujar los marcadores
  cargarServicios() {
    if (!this.mapa) {
      return;
    }

    // Asegurar que el mapa conoce su tamaño real antes de centrar
    this.mapa.invalidateSize({ animate: false });

    this.servicios = this.serviciosService.obtenerServicios();
    this.capaServicios.clearLayers();

    const puntos: L.LatLngTuple[] = [];
    let marcadorEnfocado: L.Marker | null = null;

    for (const servicio of this.servicios) {
      // Si por alguna razon no tiene coordenadas lo saltamos
      if (servicio.latitud === null || servicio.longitud === null) {
        continue;
      }

      const marcador = L.marker([servicio.latitud, servicio.longitud], {
        icon: this.crearIcono(servicio.recomendado),
        title: servicio.nombre
      });

      marcador.bindPopup(this.crearPopup(servicio));
      marcador.addTo(this.capaServicios);
      puntos.push([servicio.latitud, servicio.longitud]);

      if (servicio.id === this.idEnfocar) {
        marcadorEnfocado = marcador;
      }
    }

    // Ajustar la vista
    if (marcadorEnfocado) {
      this.mapa.setView(marcadorEnfocado.getLatLng(), 17, { animate: false });
      marcadorEnfocado.openPopup();
    } else if (puntos.length === 1) {
      this.mapa.setView(puntos[0], 16, { animate: false });
    } else if (puntos.length > 1) {
      this.mapa.fitBounds(L.latLngBounds(puntos), { padding: [40, 40], animate: false });
    }
 
    // Respaldo: recalcular de nuevo cuando termine la animacion de la pagina
    setTimeout(() => this.mapa?.invalidateSize({ animate: false }), 300);
  }

  // Icono del marcador (verde normal, coral si es recomendado)
  crearIcono(recomendado: boolean): L.DivIcon {
    const clase = recomendado ? 'pin pin-recomendado' : 'pin';

    return L.divIcon({
      className: 'pin-contenedor',
      html: '<div class="' + clase + '"><span>🐾</span></div>',
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -32]
    });
  }

  // Contenido del popup al seleccionar un marcador
  // Se crea con DOM (textContent) para que los datos del usuario no se interpreten como HTML
  crearPopup(servicio: Servicio): HTMLElement {
    const contenedor = document.createElement('div');
    contenedor.className = 'popup-servicio';

    const nombre = document.createElement('strong');
    nombre.textContent = servicio.nombre;

    const categoria = document.createElement('span');
    categoria.textContent = servicio.categoria;

    const direccion = document.createElement('p');
    direccion.textContent = servicio.direccion;

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.textContent = 'Ver detalles';
    boton.addEventListener('click', () => this.verDetalles(servicio.id));

    contenedor.append(nombre, categoria, direccion, boton);
    return contenedor;
  }

  // Ir a la pagina de detalles del establecimiento
  verDetalles(id: number) {
    this.router.navigate(['/detalles'], { queryParams: { id: id } });
  }

  // Obtener Ubicacion actual del dispositivo
  async miUbicacion() {
    if (!this.mapa) {
      return;
    }

    const loading = await this.loadingController.create({ message: 'Obteniendo ubicación...' });
    await loading.present();

    try {
      // Revisar los permisos
      let permisos = await Geolocation.checkPermissions();

      // Si no tiene permiso lo solicitamos
      if (permisos.location !== 'granted') {
        permisos = await Geolocation.requestPermissions();
      }

      // Validamos nuevamente
      if (permisos.location !== 'granted' && permisos.coarseLocation !== 'granted') {
        await loading.dismiss();
        await this.mostrarAlerta('Permiso requerido', 'Debes permitir el acceso a la ubicación para ver dónde estás en el mapa.');
        return;
      }

      const posicion = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      });

      const latlng: L.LatLngTuple = [posicion.coords.latitude, posicion.coords.longitude];

      // Dibujar el punto azul y el circulo de precision
      this.capaUbicacion.clearLayers();

      L.circle(latlng, {
        radius: posicion.coords.accuracy,
        color: '#2b7de9',
        weight: 1,
        fillOpacity: 0.12
      }).addTo(this.capaUbicacion);

      L.circleMarker(latlng, {
        radius: 8,
        color: '#fff',
        weight: 3,
        fillColor: '#2b7de9',
        fillOpacity: 1
      }).bindTooltip('Estás aquí').addTo(this.capaUbicacion);

      this.mapa.setView(latlng, 16, { animate: false });

      await loading.dismiss();
      await this.mostrarToast('Ubicación obtenida correctamente.', 'success');
    } catch (error) {
      await loading.dismiss();
      console.error(error);

      await this.mostrarAlerta('Error Fatal', 'No se pudo obtener la ubicación. Verifica que el GPS esté activado y que hayas concedido los permisos.');
    }
  }

  // Ver todos los establecimientos
  verTodos() {
    this.idEnfocar = null;
    this.cargarServicios();
  }

  // Funcion Toast
  async mostrarToast(
    message: string,
    color: string
  ) {
    const toast = await this.toastController.create({
      message: message,
      duration: 5000,
      color: color, position: 'bottom'
    });
    await toast.present();
  }

  // Funcion Alert
  async mostrarAlerta(
    titulo: string,
    mensaje: string
  ) {
    const alert = await this.alertController.create({ header: titulo, message: mensaje, buttons: ['Aceptar'] });
    await alert.present();
  }

}