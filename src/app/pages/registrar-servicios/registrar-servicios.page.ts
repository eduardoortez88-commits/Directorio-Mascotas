import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, LoadingController, ToastController } from '@ionic/angular/lazy';
import { ChangeDetectorRef } from '@angular/core';

import { Geolocation } from '@capacitor/geolocation';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

import { Servicio } from '../../models/servicio.model';
import { Servicios } from '../../services/servicios';

@Component({
  selector: 'app-registrar-servicios',
  templateUrl: './registrar-servicios.page.html',
  styleUrls: ['./registrar-servicios.page.scss'],
  standalone: false,
})
export class RegistrarServiciosPage implements OnInit {

  esEdicion = false;
  private idServicioEditado: number | null = null;
  private fechaRegistro = '';

  // Variables del Formulario
  nombre: string = '';
  categoria: string = '';
  descripcion: string = '';
  direccion: string = '';
  telefono: string = '';
  horario: string = '';
  recomendado: boolean = false;
 
  // Variables de GPS
  latitud: number | null = null;
  longitud: number | null = null;
  precision: number | null = null;

  // Variables de Fotos
  fotografias: string[] = [];
  maxFotos: number = 3;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private serviciosService: Servicios,
    private alertController: AlertController,
    private toastController: ToastController,
    private loadingController: LoadingController
    , private changeDetectorRef: ChangeDetectorRef
  ) { }

  ngOnInit() {
  }

  // Cuando se abre desde Detalles, se carga el establecimiento indicado.
  // En el acceso normal de registro el formulario inicia limpio.
  ionViewWillEnter() {
    const idParam = this.route.snapshot.queryParamMap.get('id');
    const id = idParam ? Number(idParam) : NaN;

    if (this.router.url.startsWith('/editar')) {
      if (!idParam || Number.isNaN(id)) {
        this.router.navigate(['/servicios']);
        return;
      }

      const servicio = this.serviciosService.obtenerServicioPorId(id);
      if (servicio) {
        this.cargarServicioParaEditar(servicio);
        return;
      }

      this.router.navigate(['/servicios']);
      return;
    }

    this.esEdicion = false;
    this.idServicioEditado = null;
    this.fechaRegistro = '';
    this.limpiarFormulario();
  }

  private cargarServicioParaEditar(servicio: Servicio) {
    this.esEdicion = true;
    this.idServicioEditado = servicio.id;
    this.fechaRegistro = servicio.fecha;
    this.nombre = servicio.nombre;
    this.categoria = servicio.categoria;
    this.descripcion = servicio.descripcion;
    this.direccion = servicio.direccion;
    this.telefono = servicio.telefono;
    this.horario = servicio.horario;
    this.recomendado = servicio.recomendado;
    this.latitud = servicio.latitud;
    this.longitud = servicio.longitud;
    this.precision = servicio.precision;
    this.fotografias = [...(servicio.fotografias ?? [servicio.foto])];
    this.changeDetectorRef.markForCheck();
  }

  // Obtener Ubicacion
  async obtenerUbicacion() {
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
        await this.mostrarAlerta('Permiso requerido', 'Debes permitir el acceso a la ubicación para obtener las coordenadas.');
        return;
      }

      // Obtener coordenadas
      const posicion = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      });

      // Asignamos los valores
      this.latitud = posicion.coords.latitude;
      this.longitud = posicion.coords.longitude;
      this.precision = posicion.coords.accuracy;

      this.changeDetectorRef.markForCheck();

      await loading.dismiss();
      await this.mostrarToast('Ubicación obtenida correctamente.', 'success');
    } catch (error) {

      await loading.dismiss();
      console.error(error);

      await this.mostrarAlerta('Error Fatal', 'No se pudo obtener la ubicación. Verifica que el GPS esté activado y que hayas concedido los permisos.');
    }
  }

  // Tomar Fotografia
  async tomarFoto() {
    if (this.fotografias.length >= this.maxFotos) {
      await this.mostrarToast('Solo puedes agregar hasta ' + this.maxFotos + ' fotografías.', 'warning');
      return;
    }

    try {
      const imagen = await Camera.getPhoto({
        quality: 60,
        width: 800,
        height: 800,
        correctOrientation: true,
        saveToGallery: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera
      });

      // Con DataUrl la imagen ya viene lista para guardarse y mostrarse
      if (imagen.dataUrl) {
        this.fotografias = [...this.fotografias, imagen.dataUrl];
        this.changeDetectorRef.markForCheck();
        await this.mostrarToast('Fotografía tomada correctamente.', 'success');
      }

    } catch (error) {
      console.error(error);
      await this.mostrarToast('No se tomó la fotografía.', 'warning');
    }
  }

  // Quitar una fotografia
  quitarFoto(indice: number) {
    this.fotografias.splice(indice, 1);
    this.changeDetectorRef.markForCheck(); // Forzar la actualización de la vista
  }

  // Validar campos obligatorios
  // Devuelve el mensaje del primer error o una cadena vacia si todo esta bien
  validarFormulario(): string {
    if (this.nombre.trim() === '') {
      return 'Ingresa el nombre del establecimiento.';
    }
    if (this.categoria === '') {
      return 'Selecciona la categoría del negocio.';
    }
    if (this.descripcion.trim() === '') {
      return 'Describe los servicios que ofreces.';
    }
    if (this.direccion.trim() === '') {
      return 'Ingresa la dirección del establecimiento.';
    }
    if (this.telefono.replace(/\D/g, '').length < 8) {
      return 'Ingresa un número de teléfono válido (mínimo 8 dígitos).';
    }
    if (this.horario.trim() === '') {
      return 'Ingresa el horario de atención.';
    }
    if (this.latitud === null || this.longitud === null) {
      return 'Presiona "Obtener coordenadas" para registrar la ubicación GPS.';
    }
    if (this.fotografias.length === 0) {
      return 'Toma al menos una fotografía del establecimiento.';
    }
    return '';
  }

  // Guardar el establecimiento
  async guardarServicio() {
    const error = this.validarFormulario();

    if (error !== '') {
      await this.mostrarAlerta('Datos incompletos', error);
      return;
    }

    const servicio: Servicio = {
      id: this.idServicioEditado ?? Date.now(),
      nombre: this.nombre.trim(),
      categoria: this.categoria,
      descripcion: this.descripcion.trim(),
      direccion: this.direccion.trim(),
      telefono: this.telefono.trim(),
      horario: this.horario.trim(),
      latitud: this.latitud as number,
      longitud: this.longitud as number,
      precision: this.precision,
      foto: this.fotografias[0],
      fotografias: this.fotografias,
      recomendado: this.recomendado,
      fecha: this.fechaRegistro || new Date().toISOString()
    };

    try {
      if (this.esEdicion) {
        this.serviciosService.actualizarServicio(servicio);
      } else {
        this.serviciosService.guardarServicio(servicio);
      }
    } catch (error) {
      // Normalmente ocurre si se llena el almacenamiento local
      console.error(error);
      await this.mostrarAlerta('Error al guardar', 'No se pudo guardar el establecimiento. Es posible que el almacenamiento del dispositivo esté lleno.');
      return;
    }

    const mensaje = this.esEdicion
      ? 'Establecimiento actualizado correctamente.'
      : 'Establecimiento registrado correctamente.';
    await this.mostrarToast(mensaje, 'success');
    this.router.navigate(this.esEdicion ? ['/detalles'] : ['/servicios'], {
      queryParams: this.esEdicion ? { id: servicio.id } : undefined
    });
  }

  // Variables auxiliares para armar el horario fácilmente
  diasHorario: string = 'Lunes a sábado';
  horaApertura: string = '08:00';
  horaCierre: string = '17:00';
  horarioPersonalizado: string = '';

  // Construye el texto final de `this.horario` a partir de días y horas
  actualizarHorario() {
    if (this.diasHorario === '24 horas') {
      this.horario = '24 horas';
      return;
    }

    if (this.diasHorario === 'Personalizado') {
      this.horario = this.horarioPersonalizado.trim();
      return;
    }

    const aperturaTexto = this.formatearHora12(this.horaApertura);
    const cierreTexto = this.formatearHora12(this.horaCierre);
    this.horario = `${this.diasHorario}, ${aperturaTexto} - ${cierreTexto}`;
  }

  private formatearHora12(hora24: string): string {
    if (!hora24) return '';
    const [hStr, mStr] = hora24.split(':');
    let horas = Number(hStr);
    const minutos = mStr ?? '00';
    if (Number.isNaN(horas)) return hora24;

    const periodo = horas >= 12 ? 'p.m.' : 'a.m.';
    horas = horas % 12;
    if (horas === 0) horas = 12;

    return `${horas}:${minutos} ${periodo}`;
  }

  // Limpiar el formulario
  limpiarFormulario() {
    this.nombre = '';
    this.categoria = '';
    this.descripcion = '';
    this.direccion = '';
    this.telefono = '';
    this.diasHorario = 'Lunes a sábado';
    this.horaApertura = '08:00';
    this.horaCierre = '17:00';
    this.horarioPersonalizado = '';
    this.actualizarHorario();
    this.recomendado = false;
    this.latitud = null;
    this.longitud = null;
    this.precision = null;
    this.fotografias = [];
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
