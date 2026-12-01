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

  // Variables auxiliares para armar el horario fácilmente
  diasHorario: string = 'Lunes a sábado';
  horaApertura: string = '08:00';
  horaCierre: string = '17:00';
  horarioPersonalizado: string = '';
  errorHorario: string = '';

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
    private loadingController: LoadingController,
    private changeDetectorRef: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.actualizarHorario();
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
    this.errorHorario = '';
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
    await this.agregarFoto(CameraSource.Camera);
  }

  // Elegir una fotografía existente de la galería
  async elegirDeGaleria() {
    await this.agregarFoto(CameraSource.Photos);
  }

  // Lógica común para cámara y galería
  private async agregarFoto(origen: CameraSource) {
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
        source: origen
      });

      if (imagen.dataUrl) {
        this.fotografias = [...this.fotografias, imagen.dataUrl];
        this.changeDetectorRef.markForCheck();
        await this.mostrarToast(
          origen === CameraSource.Camera ? 'Fotografía tomada correctamente.' : 'Fotografía agregada desde la galería.',
          'success'
        );
      }

      this.changeDetectorRef.markForCheck();

    } catch (error: any) {
      console.error(error);
      const mensaje = String(error?.message ?? error).toLowerCase();

      if (mensaje.includes('cancel')) {
        // El usuario cerró la cámara/galería: no es un error
        await this.mostrarToast('No se seleccionó ninguna fotografía.', 'medium');
      } else if (mensaje.includes('permission') || mensaje.includes('denied')) {
        await this.mostrarAlerta('Permiso requerido', 'Debes permitir el acceso a la cámara o a las fotos para agregar imágenes. Puedes activarlo en los ajustes del dispositivo.');
      } else {
        await this.mostrarAlerta('No se pudo obtener la fotografía', 'Ocurrió un problema al acceder a la cámara o a la galería. Inténtalo de nuevo.');
      }
    }
  }

  // Quitar una fotografia
  quitarFoto(indice: number) {
    this.fotografias.splice(indice, 1);
    this.changeDetectorRef.markForCheck(); // Forzar la actualización de la vista
  }

  // Formatea automáticamente el teléfono como 9999-9999 y limpia letras
  formatearTelefono() {
    const soloDigitos = this.telefono.replace(/\D/g, '').slice(0, 8);
    if (soloDigitos.length > 4) {
      this.telefono = `${soloDigitos.slice(0, 4)}-${soloDigitos.slice(4)}`;
    } else {
      this.telefono = soloDigitos;
    }
  }

  // Verifica que el texto contenga al menos una letra (no solo números o símbolos)
  private contieneLetras(texto: string): boolean {
    return /[\p{L}]/u.test(texto.trim());
  }

  // Convierte "HH:MM" a minutos desde medianoche para comparar horas fácil
  private horaAMinutos(hora24: string): number {
    if (!hora24 || !hora24.includes(':')) return NaN;
    const [h, m] = hora24.split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return NaN;
    return h * 60 + m;
  }

  // Convierte "HH:MM" (24h) a formato legible tipo "8:00 a.m." o "5:00 p.m."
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

  // Construye y valida el horario en tiempo real cada vez que cambian días u horas
  actualizarHorario() {
    this.errorHorario = '';

    if (this.diasHorario === '24 horas') {
      this.horario = '24 horas';
      return;
    }

    if (this.diasHorario === 'Personalizado') {
      this.horario = this.horarioPersonalizado.trim();
      return;
    }

    const minutosAbre = this.horaAMinutos(this.horaApertura);
    const minutosCierra = this.horaAMinutos(this.horaCierre);

    if (Number.isNaN(minutosAbre) || Number.isNaN(minutosCierra)) {
      this.horario = '';
      return;
    }

    if (minutosCierra <= minutosAbre) {
      this.horario = '';
      this.errorHorario = minutosCierra === minutosAbre
        ? 'La hora de cierre no puede ser igual a la de apertura.'
        : 'La hora de cierre debe ser después de la hora de apertura.';
      this.mostrarToast(this.errorHorario, 'warning');
      return;
    }

    const aperturaTexto = this.formatearHora12(this.horaApertura);
    const cierreTexto = this.formatearHora12(this.horaCierre);
    this.horario = `${this.diasHorario}, ${aperturaTexto} - ${cierreTexto}`;
  }

  // Validar campos obligatorios
  validarFormulario(): string {
    if (this.nombre.trim() === '') {
      return 'Ingresa el nombre del establecimiento.';
    }
    if (!this.contieneLetras(this.nombre)) {
      return 'El nombre del establecimiento no puede contener solo números.';
    }

    if (this.categoria === '') {
      return 'Selecciona la categoría del negocio.';
    }

    if (this.descripcion.trim() === '') {
      return 'Describe los servicios que ofreces.';
    }
    if (!this.contieneLetras(this.descripcion)) {
      return 'La descripción no puede contener solo números.';
    }

    if (this.direccion.trim() === '') {
      return 'Ingresa la dirección del establecimiento.';
    }
    if (!this.contieneLetras(this.direccion)) {
      return 'La dirección no puede contener solo números.';
    }

    // Validación estricta de teléfono (8 dígitos reales de Honduras)
    const digitosTelefono = this.telefono.replace(/\D/g, '');
    if (digitosTelefono.length !== 8) {
      return 'El número de teléfono debe tener exactamente 8 dígitos (ej. 9999-9999).';
    }
    if (!/^[23789]\d{7}$/.test(digitosTelefono)) {
      return 'Ingresa un número de teléfono válido (debe iniciar con 2, 3, 7, 8 o 9).';
    }
    if (/^(\d)\1{7}$/.test(digitosTelefono)) {
      return 'El número de teléfono no puede tener todos los dígitos iguales.';
    }

    // Validación de horario
    if (this.diasHorario === 'Personalizado') {
      if (this.horarioPersonalizado.trim() === '') {
        return 'Escribe el horario personalizado de atención.';
      }
      if (!this.contieneLetras(this.horarioPersonalizado)) {
        return 'El horario personalizado no puede contener solo números.';
      }
    } else if (this.diasHorario !== '24 horas') {
      if (!this.horaApertura || !this.horaCierre) {
        return 'Selecciona tanto la hora de apertura como la hora de cierre.';
      }

      const minutosAbre = this.horaAMinutos(this.horaApertura);
      const minutosCierra = this.horaAMinutos(this.horaCierre);

      if (minutosAbre === minutosCierra) {
        return 'La hora de apertura y la de cierre no pueden ser iguales.';
      }
      if (minutosCierra < minutosAbre) {
        return 'La hora de cierre debe ser posterior a la hora de apertura.';
      }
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
    this.errorHorario = '';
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
      color: color,
      position: 'bottom'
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